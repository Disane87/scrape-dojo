import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { WorkflowsService } from '../../services/workflows.service';
import { StoreService } from '../../store/store.service';
import {
  AlertComponent,
  ButtonComponent,
  FormFieldComponent,
  InputComponent,
  ModalComponent,
} from '../shared';

/** Name eintippen, danach geht es im Editor weiter */
@Component({
  selector: 'app-new-workflow',
  imports: [
    AlertComponent,
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    ModalComponent,
    TranslocoModule,
  ],
  template: `
    <app-modal
      icon="Workflow"
      size="sm"
      [isOpen]="true"
      [showFooter]="false"
      [title]="'workflows.create' | transloco"
      (closed)="close()"
    >
      <form class="space-y-4" (ngSubmit)="create()">
        @if (error()) {
          <app-alert class="block">{{ error() }}</app-alert>
        }
        <app-form-field
          [label]="'workflows.name' | transloco"
          [hint]="
            id() ? ('workflows.id_hint' | transloco: { id: id() }) : undefined
          "
          [error]="taken() ? ('workflows.taken' | transloco) : undefined"
        >
          <app-input
            name="name"
            autocomplete="off"
            [focused]="true"
            [placeholder]="'workflows.name_placeholder' | transloco"
            [(ngModel)]="name"
          />
        </app-form-field>
        <app-form-field [label]="'editor.settings.description' | transloco">
          <app-input name="description" [(ngModel)]="description" />
        </app-form-field>
        <app-button
          class="block"
          type="submit"
          variant="primary"
          icon="Plus"
          [loading]="saving()"
          [disabled]="!id() || taken()"
          >{{ 'common.create' | transloco }}</app-button
        >
      </form>
    </app-modal>
  `,
})
export class NewWorkflowComponent {
  private api = inject(WorkflowsService);
  private store = inject(StoreService);
  private transloco = inject(TranslocoService);
  private router = inject(Router);

  protected name = signal('');
  protected description = signal('');
  protected saving = signal(false);
  protected error = signal('');

  protected id = computed(() => toWorkflowId(this.name()));
  protected taken = computed(() =>
    this.store.scrapes.entities().some((s) => s.id === this.id()),
  );

  protected async create(): Promise<void> {
    const id = this.id();
    if (!id || this.taken() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.api.create({
          id,
          metadata: {
            ...(this.description().trim() && {
              description: this.description().trim(),
            }),
            triggers: [{ type: 'manual' }],
          },
          steps: [
            {
              name: this.transloco.translate('editor.step', { number: 1 }),
              actions: [],
            },
          ],
        }),
      );
      await this.store.scrapes.load();
      await this.router.navigate([
        '/',
        { outlets: { primary: ['jobs', id, 'editor'], modal: null } },
      ]);
    } catch (err: any) {
      this.error.set(
        err?.error?.message ?? this.transloco.translate('common.save_failed'),
      );
    } finally {
      this.saving.set(false);
    }
  }

  protected close(): void {
    void this.router.navigate([{ outlets: { modal: null } }]);
  }
}

/** Kennung in Adresse und Dateiname: „Preise prüfen" wird zu `preise-pruefen` */
export function toWorkflowId(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
