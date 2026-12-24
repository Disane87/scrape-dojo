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
import { AlertComponent, ModalComponent } from '../shared';

@Component({
  selector: 'app-secrets-manager',
  standalone: true,
  imports: [
    AlertComponent,
    EntryManagerComponent,
    ModalComponent,
    TranslocoModule,
  ],
  template: `
    <app-modal
      icon="Lock"
      size="xl"
      [isOpen]="true"
      [showFooter]="false"
      [title]="'secrets.title' | transloco"
      (closed)="close()"
    >
      @if (secretsService.error(); as error) {
        <app-alert class="block mb-3">{{ error }}</app-alert>
      }
      <app-entry-manager
        kind="secrets"
        [entries]="entries()"
        [save]="save"
        [remove]="remove"
      />
    </app-modal>
  `,
})
export class SecretsManagerComponent implements AfterViewInit {
  protected secretsService = inject(SecretsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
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
    if (id) {
      await this.secretsService.updateSecret(id, {
        name,
        description,
        ...(value && { value }),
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
