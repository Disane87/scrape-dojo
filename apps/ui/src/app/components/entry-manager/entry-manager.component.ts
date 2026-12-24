import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { LocaleDatePipe } from '../../pipes/locale-date.pipe';
import { ConfirmService } from '../../services/confirm.service';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  IconButtonComponent,
  InputComponent,
  ModalComponent,
  TextareaComponent,
} from '../shared';
import 'iconify-icon';

export interface Entry {
  id: string;
  name: string;
  value: string;
  description?: string;
  updatedAt: number;
  /** Secret, aus dem der Wert kommt */
  secretRef?: string;
  workflows?: string[];
}

export interface EntryForm {
  name: string;
  value: string;
  description: string;
}

/** Tabelle mit Anlegen, Bearbeiten und Löschen für Secrets und Variablen. */
@Component({
  selector: 'app-entry-manager',
  standalone: true,
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    FormFieldComponent,
    FormsModule,
    IconButtonComponent,
    InputComponent,
    LocaleDatePipe,
    ModalComponent,
    TextareaComponent,
    TranslocoModule,
  ],
  templateUrl: './entry-manager.component.html',
})
export class EntryManagerComponent {
  private transloco = inject(TranslocoService);
  private confirm = inject(ConfirmService);

  /** Übersetzungsbereich, zugleich die Art der Einträge */
  kind = input.required<'secrets' | 'variables'>();
  entries = input.required<Entry[]>();
  save = input.required<(form: EntryForm, id?: string) => Promise<unknown>>();
  remove = input.required<(id: string) => Promise<unknown>>();

  protected editing = signal<Entry | null>(null);
  protected form = signal<EntryForm | null>(null);
  protected formError = signal('');
  protected listError = signal('');
  protected saving = signal(false);

  create(form: Partial<EntryForm> = {}): void {
    this.open(null, { name: '', value: '', description: '', ...form });
  }

  protected edit(entry: Entry): void {
    this.open(entry, {
      name: entry.name,
      // Der Server gibt Secrets nie heraus, leer heißt "unverändert"
      value: this.kind() === 'secrets' ? '' : entry.value,
      description: entry.description ?? '',
    });
  }

  private open(entry: Entry | null, form: EntryForm): void {
    this.editing.set(entry);
    this.formError.set('');
    this.form.set(form);
  }

  protected patch(change: Partial<EntryForm>): void {
    this.form.update((form) => form && { ...form, ...change });
  }

  protected valueRequired(): boolean {
    return this.kind() === 'variables' || !this.editing();
  }

  protected async submit(): Promise<void> {
    const form = this.form();
    if (!form || this.saving()) return;
    const name = form.name.trim();
    if (!name) return this.fail('validation.name_required');
    if (this.valueRequired() && !form.value.trim()) {
      return this.fail('validation.value_required');
    }

    this.saving.set(true);
    this.formError.set('');
    try {
      await this.save()(
        { name, value: form.value, description: form.description.trim() },
        this.editing()?.id,
      );
      this.form.set(null);
    } catch (error) {
      this.formError.set(this.message(error, 'common.save_failed'));
    } finally {
      this.saving.set(false);
    }
  }

  protected async delete(entry: Entry): Promise<void> {
    const question = this.transloco.translate(`${this.kind()}.delete_confirm`, {
      name: entry.name,
    });
    if (!(await this.confirm.ask(question))) return;

    this.listError.set('');
    try {
      await this.remove()(entry.id);
    } catch (error) {
      this.listError.set(this.message(error, 'common.delete_failed'));
    }
  }

  private fail(key: string): void {
    this.formError.set(this.transloco.translate(key));
  }

  private message(error: any, fallback: string): string {
    const detail = error?.error?.message;
    return Array.isArray(detail)
      ? detail.join(', ')
      : (detail ?? this.transloco.translate(fallback));
  }
}
