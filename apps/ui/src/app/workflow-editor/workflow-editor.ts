import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { WorkflowIssue } from '@scrape-dojo/shared';
import { ActionIconComponent } from '../components/action-icon/action-icon.component';
import {
  ButtonComponent,
  FormFieldComponent,
  IconButtonComponent,
  InputComponent,
} from '../components/shared';
import { ActionTextService } from '../services/action-text.service';
import { ActionPaletteComponent } from './action-palette';
import { ActionSettingsComponent } from './action-settings';
import { IssueTextPipe } from './issue-text.pipe';
import { WorkflowCanvasComponent } from './workflow-canvas';
import { WorkflowEditorStore } from './workflow-editor.store';
import { WorkflowSettingsComponent } from './workflow-settings';
import { Path, getAt } from './workflow-tree';
import 'iconify-icon';

/** Zeichenfläche und daneben die Einstellungen des gewählten Knotens */
@Component({
  selector: 'app-workflow-editor',
  imports: [
    ActionIconComponent,
    ActionPaletteComponent,
    ActionSettingsComponent,
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    IconButtonComponent,
    InputComponent,
    IssueTextPipe,
    TranslocoModule,
    WorkflowCanvasComponent,
    WorkflowSettingsComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './workflow-editor.html',
  host: {
    class: 'relative flex h-full overflow-hidden',
    '(document:keydown)': 'onKey($event)',
  },
})
export class WorkflowEditorComponent {
  protected editor = inject(WorkflowEditorStore);
  protected texts = inject(ActionTextService);

  protected issuesOpen = signal(false);

  protected kind = computed(() => {
    if (this.editor.insertion()) return 'palette';
    const path = this.editor.selection();
    if (!path) return null;
    if (path.length === 0) return 'workflow';
    return path.length === 2 ? 'step' : 'action';
  });
  protected selected = computed(() => {
    const path = this.editor.selection();
    return path && getAt(this.editor.draft(), path);
  });
  protected issues = computed(() =>
    [...this.editor.issues()].sort((a, b) =>
      a.severity.localeCompare(b.severity),
    ),
  );
  protected errors = computed(
    () => this.issues().filter((issue) => issue.severity === 'error').length,
  );

  protected close(): void {
    this.editor.select(null);
  }

  /** Springt zum Knoten, zu dem das Problem gehört */
  protected show(issue: WorkflowIssue): void {
    this.issuesOpen.set(false);
    const [root, step, list] = issue.path;
    if (root !== 'steps') return this.editor.select([]);
    if (list !== 'actions') return this.editor.select([root, step]);
    let path: Path = issue.path.slice(0, 4);
    for (
      let i = 4;
      issue.path[i] === 'params' &&
      issue.path[i + 1] === 'actions' &&
      i + 2 < issue.path.length;
      i += 3
    ) {
      path = issue.path.slice(0, i + 3);
    }
    this.editor.select(path);
  }

  protected onKey(event: KeyboardEvent): void {
    // Offene Dialoge haben ihre eigenen Tasten
    if (document.querySelector('[role=dialog]')) return;
    if (event.key === 'Escape' && this.kind()) return this.close();
    if (!event.ctrlKey && !event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 's') {
      event.preventDefault();
      void this.editor.save();
      return;
    }
    // In Textfeldern gehört das Rückgängigmachen dem Browser
    const target = event.target as HTMLElement;
    if (target.matches?.('input, textarea, select')) return;
    if (key === 'y' || (key === 'z' && event.shiftKey)) this.editor.redo();
    else if (key === 'z') this.editor.undo();
    else return;
    event.preventDefault();
  }
}
