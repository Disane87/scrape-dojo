import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { RunHistoryItem, ScrapeListItem } from '@scrape-dojo/shared';
import { EMPTY, catchError, merge, of, switchMap } from 'rxjs';
import { AuthService } from '../../auth/services/auth.service';
import { PageHeaderComponent } from '../../components/page-header/page-header';
import { ScrapeIconComponent } from '../../components/scrape-icon/scrape-icon.component';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  IconButtonComponent,
  InputComponent,
  SpinnerComponent,
  StatusIconComponent,
} from '../../components/shared';
import { LocaleDatePipe } from '../../pipes/locale-date.pipe';
import { RelativeTimePipe } from '../../pipes/relative-time.pipe';
import { ScrapeService } from '../../services/scrape.service';
import { WorkflowRunnerService } from '../../services/workflow-runner.service';
import { StoreService } from '../../store/store.service';
import { disabledReason, hasTrigger } from '../../utils/workflow.utils';
import 'iconify-icon';

const FILTERS = ['all', 'running', 'failed', 'scheduled'] as const;
type Filter = (typeof FILTERS)[number];

interface Row {
  workflow: ScrapeListItem;
  status?: 'running' | 'completed' | 'success' | 'failed';
  lastRunAt?: number;
  /** `null`: Zeitplan aus */
  nextRun?: number | null;
  reason: string | null;
  startable: boolean;
}

/** Startseite: alle Workflows mit Zustand und nächstem Lauf */
@Component({
  selector: 'app-workflows-page',
  imports: [
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    IconButtonComponent,
    InputComponent,
    LocaleDatePipe,
    PageHeaderComponent,
    RelativeTimePipe,
    RouterLink,
    ScrapeIconComponent,
    SpinnerComponent,
    StatusIconComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './workflows.page.html',
  host: { class: 'block h-full overflow-auto' },
})
export class WorkflowsPage {
  private store = inject(StoreService);
  private router = inject(Router);
  private auth = inject(AuthService);
  private scrapeService = inject(ScrapeService);
  protected runner = inject(WorkflowRunnerService);

  protected readonly filters = FILTERS;
  protected search = signal('');
  protected filter = signal<Filter>('all');
  protected loading = this.store.scrapes.loading;
  protected canEdit = computed(() => this.auth.user()?.role !== 'user');

  private schedules = toSignal(
    merge(of(null), this.scrapeService.scheduleSaved$).pipe(
      switchMap(() =>
        this.scrapeService.getAllSchedules().pipe(catchError(() => EMPTY)),
      ),
      takeUntilDestroyed(),
    ),
    { initialValue: [] },
  );

  private rows = computed<Row[]>(() => {
    const last = new Map<string, RunHistoryItem>();
    for (const run of this.store.runs.entities()) {
      const known = last.get(run.scrapeId);
      if (!known || known.startTime < run.startTime) {
        last.set(run.scrapeId, run);
      }
    }
    const schedules = new Map(this.schedules().map((s) => [s.scrapeId, s]));
    return this.store.scrapes.entities().map((workflow) => {
      const run = last.get(workflow.id) ?? workflow.lastRun;
      const schedule = schedules.get(workflow.id);
      return {
        workflow,
        status: run?.status,
        lastRunAt: run?.startTime,
        nextRun: hasTrigger(workflow.metadata, 'cron')
          ? schedule?.scheduleEnabled
            ? schedule.nextScheduledRun
            : null
          : undefined,
        reason: disabledReason(workflow.metadata),
        startable: hasTrigger(workflow.metadata, 'manual'),
      };
    });
  });

  protected counts = computed(() =>
    Object.fromEntries(
      FILTERS.map((filter) => [
        filter,
        this.rows().filter((row) => matches(row, filter)).length,
      ]),
    ),
  );

  protected groups = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/);
    const groups = new Map<string, Row[]>();
    for (const row of this.rows()) {
      const { id, metadata } = row.workflow;
      const text = [id, metadata?.description, metadata?.category]
        .concat(metadata?.tags)
        .join(' ')
        .toLowerCase();
      if (!matches(row, this.filter())) continue;
      if (!words.every((word) => text.includes(word))) continue;
      const category = metadata?.category ?? '';
      groups.set(category, [...(groups.get(category) ?? []), row]);
    }
    return [...groups]
      .map(([category, rows]) => ({ category, rows }))
      .sort(
        (a, b) =>
          Number(!a.category) - Number(!b.category) ||
          a.category.localeCompare(b.category),
      );
  });

  protected create(): void {
    void this.router.navigate([{ outlets: { modal: ['new'] } }]);
  }

  protected run(id: string): void {
    const runId = this.runner.start(id);
    if (runId) {
      void this.router.navigate(['/jobs', id, 'runs'], {
        queryParams: { runId },
      });
    }
  }
}

function matches(row: Row, filter: Filter): boolean {
  return (
    filter === 'all' ||
    (filter === 'scheduled' ? !!row.nextRun : row.status === filter)
  );
}
