import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { map } from 'rxjs';
import { ConfirmService } from '../../services/confirm.service';
import { EventLogService } from '../../services/event-log.service';
import { ScrapeService } from '../../services/scrape.service';
import { StoreService } from '../../store/store.service';
import { LogViewerComponent } from '../log-viewer/log-viewer';
import { RunDebugViewComponent } from '../run-debug-view/run-debug-view';
import { TabComponent, TabsComponent } from '../shared';
import {
  StatusFilter,
  WorkflowHistoryComponent,
} from '../workflow-history/workflow-history';

/** Läufe mit Ergebnissen und Ablauf, für einen Workflow oder für alle */
@Component({
  selector: 'app-runs-view',
  imports: [
    LogViewerComponent,
    RunDebugViewComponent,
    TabComponent,
    TabsComponent,
    TranslocoModule,
    WorkflowHistoryComponent,
  ],
  host: {
    class:
      'flex flex-col lg:flex-row gap-6 h-full overflow-auto lg:overflow-hidden',
  },
  template: `
    <div class="lg:w-3/5 lg:h-full lg:overflow-auto">
      <app-workflow-history
        [history]="runs()"
        [showWorkflow]="!scrapeId()"
        [selectedRunId]="runId()"
        [(statusFilter)]="statusFilter"
        (runSelected)="select($event)"
        (deleteRun)="remove($event)"
        (deleteAllRuns)="removeAll()"
      />
    </div>
    <section
      class="lg:w-2/5 h-[28rem] lg:h-full shrink-0 lg:shrink flex flex-col rounded-md border border-dojo-border bg-dojo-surface overflow-hidden"
    >
      <app-tabs
        class="px-3"
        [activeTab]="tab()"
        (activeTabChange)="tab.set($event)"
      >
        <app-tab
          id="results"
          icon="PackageOpen"
          [label]="'artifacts.title' | transloco"
        />
        <app-tab
          id="log"
          icon="FileText"
          [label]="'workflow.tabs.logs' | transloco"
        />
      </app-tabs>
      <div class="flex-1 min-h-0">
        @if (tab() === 'results') {
          <app-run-debug-view [run]="run()" />
        } @else {
          <app-log-viewer
            class="block h-full"
            displayMode="all-events"
            filterMode="workflow"
            [title]="'workflow.tabs.logs' | transloco"
            [logs]="run() ? events.runEvents() : []"
            [runId]="run()?.id"
            [collapsible]="false"
            [isLive]="run()?.status === 'running'"
            (clear)="events.clearRun(run()!.id)"
          />
        }
      </div>
    </section>
  `,
})
export class RunsViewComponent {
  protected events = inject(EventLogService);
  private store = inject(StoreService);
  private scrapeService = inject(ScrapeService);
  private confirm = inject(ConfirmService);
  private transloco = inject(TranslocoService);
  private router = inject(Router);

  scrapeId = input<string>();

  protected statusFilter = signal<StatusFilter>('all');
  protected tab = signal('results');
  protected runId = toSignal(
    inject(ActivatedRoute).queryParams.pipe(
      map((params) => (params['runId'] as string) ?? null),
    ),
    { initialValue: null },
  );

  protected runs = computed(() => {
    const id = this.scrapeId();
    const status = this.statusFilter();
    return this.store.runs
      .entities()
      .filter(
        (run) =>
          (!id || run.scrapeId === id) &&
          (status === 'all' || run.status === status),
      );
  });
  protected run = computed(
    () => this.runs().find((run) => run.id === this.runId()) ?? null,
  );

  protected select(runId: string): void {
    void this.router.navigate([], {
      queryParams: { runId: this.runId() === runId ? null : runId },
      queryParamsHandling: 'merge',
    });
  }

  protected async remove(runId: string): Promise<void> {
    const question = this.transloco.translate('history.confirm_delete_run');
    if (!(await this.confirm.ask(question))) return;
    this.scrapeService.deleteRun(runId).subscribe({
      next: () => {
        this.store.runs.remove(runId);
        if (this.runId() === runId) this.select(runId);
      },
      error: (err) => console.error('Failed to delete run:', err),
    });
  }

  protected async removeAll(): Promise<void> {
    const id = this.scrapeId();
    if (!id) return;
    const question = this.transloco.translate('history.confirm_delete_all', {
      name: id,
    });
    if (!(await this.confirm.ask(question))) return;
    this.scrapeService.deleteRunsByScrapeId(id).subscribe({
      next: () =>
        this.store.runs
          .entities()
          .filter((run) => run.scrapeId === id)
          .forEach((run) => this.store.runs.remove(run.id)),
      error: (err) => console.error('Failed to delete runs:', err),
    });
  }
}
