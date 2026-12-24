import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RunHistoryItem, RunStepItem } from '@scrape-dojo/shared';
import { TranslocoModule } from '@jsverse/transloco';
import { DurationPipe } from '../../pipes/duration.pipe';
import { RelativeTimePipe } from '../../pipes/relative-time.pipe';
import { ActionTreeComponent } from '../action-tree/action-tree';
import {
  AlertComponent,
  ButtonComponent,
  EmptyStateComponent,
  IconButtonComponent,
  SelectComponent,
  StatusIconComponent,
} from '../shared';
import 'iconify-icon';

export type StatusFilter = 'all' | 'running' | 'success' | 'failed';

@Component({
  selector: 'app-workflow-history',
  standalone: true,
  imports: [
    ActionTreeComponent,
    AlertComponent,
    ButtonComponent,
    DatePipe,
    DurationPipe,
    EmptyStateComponent,
    FormsModule,
    IconButtonComponent,
    RelativeTimePipe,
    SelectComponent,
    StatusIconComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './workflow-history.html',
})
export class WorkflowHistoryComponent {
  history = input.required<RunHistoryItem[]>();
  selectedRunId = input<string | null>(null);
  /** Bei Läufen aller Workflows: Name statt Sammellöschen */
  showWorkflow = input(false);
  statusFilter = model<StatusFilter>('all');

  runSelected = output<string>();
  deleteRun = output<string>();
  deleteAllRuns = output<void>();

  /** Steps, die vom Standardzustand abweichen */
  private toggledSteps = signal<ReadonlySet<string>>(new Set());

  /** Alles, was schon lief, ist offen; noch ausstehende Steps sind zu */
  isStepOpen(key: string, status: RunStepItem['status']): boolean {
    return this.toggledSteps().has(key) !== (status !== 'pending');
  }

  toggleStep(key: string): void {
    const next = new Set(this.toggledSteps());
    if (!next.delete(key)) next.add(key);
    this.toggledSteps.set(next);
  }
}
