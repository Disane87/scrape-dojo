import { NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit,
  Component,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { SecretsService } from '../../services/secrets.service';
import {
  Entry,
  EntryForm,
  EntryManagerComponent,
} from '../entry-manager/entry-manager.component';
import { PageHeaderComponent } from '../page-header/page-header';
import { AlertComponent, ModalComponent } from '../shared';

/** Eigene Seite; der Startdialog öffnet sie für fehlende Secrets als Dialog */
@Component({
  selector: 'app-secrets-manager',
  standalone: true,
  host: { class: 'block h-full overflow-auto' },
  imports: [
    AlertComponent,
    EntryManagerComponent,
    ModalComponent,
    NgTemplateOutlet,
    PageHeaderComponent,
    TranslocoModule,
  ],
  template: `
    @if (isDialog) {
      <app-modal
        icon="Lock"
        size="xl"
        [isOpen]="true"
        [showFooter]="false"
        [title]="'secrets.title' | transloco"
        (closed)="close()"
      >
        <ng-container *ngTemplateOutlet="content" />
      </app-modal>
    } @else {
      <app-page-header
        [title]="'secrets.title' | transloco"
        [description]="'pages.secrets' | transloco"
      />
      <div class="px-4 md:px-8 pb-6">
        <ng-container *ngTemplateOutlet="content" />
      </div>
    }
    <ng-template #content>
      @if (secretsService.error(); as error) {
        <app-alert class="block mb-3">{{ error }}</app-alert>
      }
      <app-entry-manager
        kind="secrets"
        [entries]="entries()"
        [save]="save"
        [remove]="remove"
      />
    </ng-template>
  `,
})
export class SecretsManagerComponent implements AfterViewInit {
  protected secretsService = inject(SecretsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  protected readonly isDialog = this.route.outlet === 'modal';
  private manager = viewChild.required(EntryManagerComponent);
  /** Der Startdialog schickt den Benutzer hierher und will ihn zurück */
  private readonly runWorkflow = history.state?.runWorkflow as
    | string
    | undefined;

  protected entries = computed<Entry[]>(() =>
    this.secretsService.secrets().map((secret) => ({
      ...secret,
      value: secret.isEmpty ? '' : secret.maskedValue || '••••••••',
      workflows: secret.linkedWorkflows,
    })),
  );

  constructor() {
    // Den Fehler zeigt das Signal des Service
    this.secretsService.loadSecrets().catch(() => undefined);
  }

  ngAfterViewInit(): void {
    const name = this.route.snapshot.params['secretName'];
    if (name) queueMicrotask(() => this.manager().create({ name }));
  }

  protected save = async (
    { name, value, description }: EntryForm,
    id?: string,
  ): Promise<void> => {
    // Der Server legt Secrets, die ein Workflow nennt, leer an
    const placeholder = this.secretsService
      .secrets()
      .find((secret) => secret.name === name && secret.isEmpty);
    if (id) {
      await this.secretsService.updateSecret(id, {
        name,
        description,
        ...(value && { value }),
      });
    } else if (placeholder) {
      await this.secretsService.updateSecret(placeholder.id, {
        value,
        ...(description && { description }),
      });
    } else {
      await this.secretsService.createSecret(name, value, description);
    }
    if (this.runWorkflow) this.close();
  };

  protected remove = (id: string) => this.secretsService.deleteSecret(id);

  protected close(): void {
    const modal = this.runWorkflow ? ['run', this.runWorkflow] : null;
    this.router.navigate([{ outlets: { modal } }], {
      queryParamsHandling: 'preserve',
    });
  }
}
