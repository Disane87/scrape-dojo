import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { ActionParam } from '@scrape-dojo/shared';
import { ActionTreeComponent } from '../components/action-tree/action-tree';
import {
  AlertComponent,
  EmptyStateComponent,
  FormFieldComponent,
  IconButtonComponent,
  InputComponent,
  TabComponent,
  TabsComponent,
} from '../components/shared';
import { ActionMetadataService } from '../services/action-metadata.service';
import { ActionTextService } from '../services/action-text.service';
import { IssueTextPipe } from './issue-text.pipe';
import { ParamFieldComponent } from './param-field';
import { WorkflowEditorStore } from './workflow-editor.store';
import { Path, getAt, samePath } from './workflow-tree';

/** Parameter und letztes Ergebnis der gewählten Aktion */
@Component({
  selector: 'app-action-settings',
  imports: [
    ActionTreeComponent,
    AlertComponent,
    EmptyStateComponent,
    FormFieldComponent,
    FormsModule,
    IconButtonComponent,
    InputComponent,
    IssueTextPipe,
    ParamFieldComponent,
    TabComponent,
    TabsComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './action-settings.html',
  host: { class: 'block' },
})
export class ActionSettingsComponent {
  protected editor = inject(WorkflowEditorStore);
  protected texts = inject(ActionTextService);
  private metadata = inject(ActionMetadataService);

  path = input.required<Path>();

  protected tab = signal('params');
  protected showMore = signal(false);

  protected action = computed(() => getAt(this.editor.draft(), this.path()));
  protected meta = computed(() =>
    this.metadata.getMetadata(this.action().action),
  );
  protected run = computed(() => this.editor.runAction(this.path()));
  protected data = computed(() => this.editor.dataAt(this.path()));

  /** Pflichtfelder und Gesetztes zuerst, der Rest auf Wunsch */
  protected main = computed(() => this.split().main);
  protected more = computed(() => this.split().more);
  private split = computed(() => {
    const params = this.meta().params.filter((p) => p.type !== 'actions');
    const main = params.filter(
      (p) => p.required || p.requiredUnless || this.initiallySet().has(p.name),
    );
    // Nur Optionales, dann wäre ein zugeklapptes Formular leer
    if (main.length === 0) return { main: params, more: [] };
    return { main, more: params.filter((p) => !main.includes(p)) };
  });
  /** Beim Leeren eines Felds soll es nicht unter der Hand verschwinden */
  private initiallySet = computed(() => {
    const document = this.editor.document();
    const saved = document && getAt(document.definition, this.path());
    return new Set(
      saved?.name === this.action().name ? Object.keys(saved.params ?? {}) : [],
    );
  });

  protected unknown = computed(() => {
    const known = this.meta().params.map((param) => param.name);
    return Object.entries(this.action().params ?? {})
      .filter(([key]) => !known.includes(key))
      .map(([key, value]) => ({ key, value: JSON.stringify(value) }));
  });

  protected issueAt(...keys: string[]) {
    const at = [...this.path(), ...keys];
    return this.editor
      .issues()
      .find((issue) => samePath(issue.path.slice(0, at.length), at));
  }

  protected set(param: ActionParam, value: unknown): void {
    this.setParam(param.name, value);
  }

  protected setParam(name: string, value: unknown): void {
    this.editor.set([...this.path(), 'params', name], value);
  }

  protected rename(event: Event): void {
    const field = event.target as HTMLInputElement;
    if (field.value.trim() !== (this.action().name ?? '')) {
      this.editor.rename(this.path(), field.value.trim());
    }
  }
}
