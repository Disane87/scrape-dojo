import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SecretListItem } from '@scrape-dojo/shared';
import { TranslocoModule } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { ScrapeService } from '../../services/scrape.service';
import { SecretsService } from '../../services/secrets.service';
import { StoreService } from '../../store/store.service';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  InputComponent,
  InputType,
  ModalComponent,
  SelectComponent,
  ToggleComponent,
} from '../shared';

interface WorkflowVariable {
  name: string;
  label: string;
  type:
    | 'string'
    | 'password'
    | 'number'
    | 'boolean'
    | 'email'
    | 'url'
    | 'select';
  required?: boolean;
  default?: any;
  defaultValue?: any; // Alias für default (verwendet in Workflow-Definitionen)
  description?: string;
  secretRef?: string;
  options?: { value: string; label: string }[];
}

const EMPTY_VALUES: Partial<Record<WorkflowVariable['type'], unknown>> = {
  boolean: false,
  number: 0,
};

@Component({
  selector: 'app-run-dialog',
  standalone: true,
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    ModalComponent,
    SelectComponent,
    ToggleComponent,
    TranslocoModule,
  ],
  templateUrl: './run-dialog.html',
})
export class RunDialogComponent implements OnInit {
  private secretsService = inject(SecretsService);
  private scrapeService = inject(ScrapeService);
  private store = inject(StoreService);
  private router = inject(Router);

  readonly workflowId = signal<string>(
    inject(ActivatedRoute).snapshot.params['workflowId'],
  );
  variables = signal<WorkflowVariable[]>([]);
  variableValues = signal<Record<string, any>>({});
  private secrets = signal<SecretListItem[] | null>(null);
  loaded = signal(false);

  /** Fehlende oder leere Pflicht-Secrets */
  missingSecrets = computed(() =>
    this.variables()
      .filter((v) => v.required && this.isSecretMissing(v))
      .map((v) => v.secretRef!),
  );

  canSubmit = computed(
    () =>
      this.loaded() &&
      this.missingSecrets().length === 0 &&
      this.variables()
        .filter((v) => v.required && !v.secretRef)
        .every((v) => !this.isBlank(this.variableValues()[v.name])),
  );

  async ngOnInit(): Promise<void> {
    const [definition] = await Promise.all([
      firstValueFrom(this.scrapeService.getScrapeDefinition(this.workflowId())),
      this.secretsService.getSecrets().then(
        (secrets) => this.secrets.set(secrets),
        // Ohne Liste lässt sich nichts als fehlend melden, der Server prüft selbst
        (err) => console.error('Failed to load secrets:', err),
      ),
    ]);
    const variables = (definition.metadata?.variables ??
      []) as WorkflowVariable[];
    this.variables.set(variables);
    this.variableValues.set(
      Object.fromEntries(variables.map((v) => [v.name, this.initialValue(v)])),
    );
    this.loaded.set(true);
  }

  /** Gespeicherter Wert vor dem Standardwert aus der Definition */
  private initialValue(variable: WorkflowVariable): unknown {
    const stored = this.store.variables
      .getByWorkflow(this.workflowId())
      .find((v) => v.name === variable.name)?.value;

    if (stored !== undefined) {
      if (variable.type === 'boolean') return stored.toLowerCase() === 'true';
      // Leer heißt nicht gesetzt: Number('') wäre 0
      return variable.type === 'number' && !this.isBlank(stored)
        ? Number(stored)
        : stored;
    }
    return (
      variable.defaultValue ??
      variable.default ??
      EMPTY_VALUES[variable.type] ??
      ''
    );
  }

  isSecretMissing(variable: WorkflowVariable): boolean {
    const secrets = this.secrets();
    if (!variable.secretRef || !secrets) return false;
    const secret = secrets.find((s) => s.name === variable.secretRef);
    return !secret || !!secret.isEmpty;
  }

  inputType(type: WorkflowVariable['type']): InputType {
    return type === 'password' ||
      type === 'email' ||
      type === 'url' ||
      type === 'number'
      ? type
      : 'text';
  }

  updateValue(variable: WorkflowVariable, value: unknown): void {
    const converted =
      variable.type === 'number'
        ? this.isBlank(value)
          ? undefined
          : Number(value)
        : value;
    this.variableValues.update((v) => ({ ...v, [variable.name]: converted }));
  }

  submit(): void {
    if (!this.canSubmit()) return;

    // Secrets löst der Server auf, für leere Felder gelten seine Standardwerte
    const values = Object.fromEntries(
      this.variables()
        .filter((v) => !v.secretRef)
        .map((v) => [v.name, this.variableValues()[v.name]])
        .filter(([, value]) => !this.isBlank(value)),
    );
    const runId = this.store.runs.start(this.workflowId(), values);
    this.router.navigate([{ outlets: { modal: null } }], {
      queryParams: { runId },
    });
  }

  cancel(): void {
    this.router.navigate([{ outlets: { modal: null } }], {
      queryParamsHandling: 'preserve',
    });
  }

  openSecrets(name?: string): void {
    this.router.navigate(
      [
        {
          outlets: { modal: name ? ['secrets', 'create', name] : ['secrets'] },
        },
      ],
      { state: { runWorkflow: this.workflowId() } },
    );
  }

  private isBlank(value: unknown): boolean {
    return value === undefined || value === null || value === '';
  }
}
