import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import {
  TriggerType,
  WorkflowTrigger,
  WorkflowVariable,
} from '@scrape-dojo/shared';
import { firstValueFrom } from 'rxjs';
import { CronBuilderComponent } from '../components/cron-builder/cron-builder';
import {
  AlertComponent,
  ButtonComponent,
  FormFieldComponent,
  IconButtonComponent,
  InputComponent,
  SelectComponent,
  TabComponent,
  TabsComponent,
  TextareaComponent,
  ToggleComponent,
} from '../components/shared';
import { ConfirmService } from '../services/confirm.service';
import { SecretsService } from '../services/secrets.service';
import { WorkflowsService } from '../services/workflows.service';
import { StoreService } from '../store/store.service';
import { WorkflowEditorStore } from './workflow-editor.store';

const TRIGGERS = [
  { type: 'manual', icon: 'lucide:mouse-pointer-click' },
  { type: 'cron', icon: 'lucide:clock' },
  { type: 'startup', icon: 'lucide:power' },
] as const;

const TYPES = [
  'string',
  'password',
  'number',
  'boolean',
  'email',
  'url',
  'select',
] as const;

/** Angaben, Startarten und Variablen des Workflows */
@Component({
  selector: 'app-workflow-settings',
  imports: [
    AlertComponent,
    ButtonComponent,
    CronBuilderComponent,
    FormFieldComponent,
    FormsModule,
    IconButtonComponent,
    InputComponent,
    SelectComponent,
    TabComponent,
    TabsComponent,
    TextareaComponent,
    ToggleComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './workflow-settings.html',
  host: { class: 'block' },
})
export class WorkflowSettingsComponent {
  protected editor = inject(WorkflowEditorStore);
  private api = inject(WorkflowsService);
  private store = inject(StoreService);
  private secrets = inject(SecretsService);
  private confirm = inject(ConfirmService);
  private transloco = inject(TranslocoService);
  private router = inject(Router);

  protected readonly triggerTypes = TRIGGERS;
  protected readonly fields = [
    'description',
    'category',
    'icon',
    'version',
  ] as const;

  protected tab = signal('start');
  protected openVariable = signal<number | null>(null);
  protected removeError = signal('');

  protected metadata = computed(() => this.editor.draft()?.metadata ?? {});
  protected variables = computed(() => this.metadata().variables ?? []);
  private triggers = computed(() => this.metadata().triggers ?? []);

  protected variableTypes = computed(() =>
    TYPES.map((value) => ({
      value,
      label: this.transloco.translate(`editor.variable_types.${value}`),
    })),
  );
  protected secretOptions = computed(() => [
    { value: '', label: '–' },
    ...this.secrets.secrets().map(({ name }) => ({ value: name, label: name })),
  ]);

  constructor() {
    this.secrets.loadSecrets().catch(() => undefined);
  }

  protected set(key: string, value: unknown): void {
    this.editor.set(['metadata', key], value);
  }

  // ---------- Start ----------

  protected trigger(type: TriggerType): any {
    return this.triggers().find((t) => t.type === type && t.enabled !== false);
  }

  protected toggleTrigger(type: TriggerType, on: boolean): void {
    const existing = this.triggers().some((t) => t.type === type);
    const created: Record<string, object> = {
      cron: {
        expression: '0 9 * * *',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    };
    this.set(
      'triggers',
      !on
        ? this.triggers().filter((t) => t.type !== type)
        : existing
          ? this.patchTriggers(type, { enabled: undefined })
          : [...this.triggers(), { type, ...created[type] }],
    );
  }

  protected setTrigger(type: TriggerType, change: object): void {
    this.set('triggers', this.patchTriggers(type, change));
  }

  private patchTriggers(type: TriggerType, change: object) {
    return this.triggers().map((t) =>
      t.type === type ? ({ ...t, ...change } as WorkflowTrigger) : t,
    );
  }

  // ---------- Variablen ----------

  protected addVariable(): void {
    const names = this.variables().map((v) => v.name);
    let name = 'variable';
    for (let i = 2; names.includes(name); i++) name = `variable${i}`;
    this.set('variables', [
      ...this.variables(),
      { name, label: name, type: 'string' },
    ]);
    this.openVariable.set(names.length);
  }

  protected setVariable(index: number, change: Partial<WorkflowVariable>) {
    this.set(
      'variables',
      this.variables().map((v, i) => (i === index ? { ...v, ...change } : v)),
    );
  }

  protected removeVariable(index: number): void {
    const rest = this.variables().filter((_, i) => i !== index);
    this.openVariable.set(null);
    this.set('variables', rest.length ? rest : undefined);
  }

  /** Eine Auswahl je Zeile: `wert` oder `wert = Beschriftung` */
  protected optionsText(variable: WorkflowVariable): string {
    return (variable.options ?? [])
      .map(({ value, label }) =>
        value === label ? value : `${value} = ${label}`,
      )
      .join('\n');
  }

  protected setOptions(index: number, event: Event): void {
    const lines = (event.target as HTMLTextAreaElement).value.split('\n');
    const options = lines
      .filter((line) => line.trim())
      .map((line) => {
        const [value, ...label] = line.split('=');
        return {
          value: value.trim(),
          label: label.join('=').trim() || value.trim(),
        };
      });
    this.setVariable(index, { options });
  }

  // ---------- Löschen ----------

  protected async remove(): Promise<void> {
    const id = this.editor.id();
    const question = this.transloco.translate('editor.confirm_delete', { id });
    if (!(await this.confirm.ask(question))) return;
    try {
      await firstValueFrom(this.api.remove(id));
      this.editor.discardChanges();
      await this.store.scrapes.load();
      await this.router.navigate(['/']);
    } catch (error: any) {
      this.removeError.set(
        error?.error?.message ??
          this.transloco.translate('common.delete_failed'),
      );
    }
  }
}
