import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { CanDeactivateFn, Router, RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { WorkflowDefinition } from '@scrape-dojo/shared';
import { catchError, filter, map, merge, of, switchMap } from 'rxjs';
import { JsonEditorComponent } from '../../components/json-editor/json-editor';
import { RunsViewComponent } from '../../components/runs-view/runs-view';
import { ScrapeIconComponent } from '../../components/scrape-icon/scrape-icon.component';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  IconButtonComponent,
  SpinnerComponent,
  TabComponent,
  TabsComponent,
} from '../../components/shared';
import { WorkflowVariablesComponent } from '../../components/workflow-variables/workflow-variables.component';
import { LocaleDatePipe } from '../../pipes/locale-date.pipe';
import { ConfirmService } from '../../services/confirm.service';
import { ScrapeService } from '../../services/scrape.service';
import { WorkflowRunnerService } from '../../services/workflow-runner.service';
import { StoreService } from '../../store/store.service';
import { disabledReason, hasTrigger } from '../../utils/workflow.utils';
import { WorkflowEditorComponent } from '../../workflow-editor/workflow-editor';
import { WorkflowEditorStore } from '../../workflow-editor/workflow-editor.store';
import 'iconify-icon';

/** Ein Workflow: Editor, Läufe, Variablen und Code auf demselben Entwurf */
@Component({
  selector: 'app-workflow-page',
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    IconButtonComponent,
    JsonEditorComponent,
    LocaleDatePipe,
    RouterLink,
    RunsViewComponent,
    ScrapeIconComponent,
    SpinnerComponent,
    TabComponent,
    TabsComponent,
    TranslocoModule,
    WorkflowEditorComponent,
    WorkflowVariablesComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [WorkflowEditorStore],
  templateUrl: './workflow.page.html',
  host: {
    class: 'flex flex-col h-full',
    '(window:beforeunload)': 'onUnload($event)',
  },
})
export class WorkflowPage {
  protected editor = inject(WorkflowEditorStore);
  private store = inject(StoreService);
  private runner = inject(WorkflowRunnerService);
  private scrapeService = inject(ScrapeService);
  private confirm = inject(ConfirmService);
  private transloco = inject(TranslocoService);
  private router = inject(Router);

  /** Aus der Adresse */
  jobId = input.required<string>();
  tab = input.required<string>();

  protected workflow = computed(() =>
    this.store.scrapes.entities().find((s) => s.id === this.jobId()),
  );
  /** Der Entwurf zählt, sonst fehlte der Startknopf bis zum Speichern */
  protected metadata = computed(
    () => this.editor.draft()?.metadata ?? this.workflow()?.metadata,
  );
  protected reason = computed(() => disabledReason(this.metadata() as any));
  protected hasCron = computed(() =>
    hasTrigger(this.metadata() as any, 'cron'),
  );
  protected startable = computed(() =>
    hasTrigger(this.metadata() as any, 'manual'),
  );
  protected isRunning = computed(() => this.runner.isRunning(this.jobId()));
  protected runCount = computed(
    () =>
      this.store.runs.entities().filter((r) => r.scrapeId === this.jobId())
        .length,
  );

  protected schedule = toSignal(
    merge(
      // Speichern kann den Zeitplan ändern
      toObservable(computed(() => [this.jobId(), this.editor.document()])),
      this.scrapeService.scheduleSaved$.pipe(
        filter((schedule) => schedule.scrapeId === this.jobId()),
      ),
    ).pipe(
      map(() => this.jobId()),
      switchMap((id) =>
        this.scrapeService.getSchedule(id).pipe(catchError(() => of(null))),
      ),
    ),
    { initialValue: null },
  );

  constructor() {
    effect(() => {
      const id = this.jobId();
      untracked(() => void this.editor.load(id));
    });
  }

  protected open(tab: string): void {
    void this.router.navigate(['/jobs', this.jobId(), tab], {
      queryParamsHandling: 'preserve',
    });
  }

  protected openSchedule(): void {
    void this.router.navigate([
      { outlets: { modal: ['schedule', this.jobId()] } },
    ]);
  }

  protected async run(): Promise<void> {
    if (this.editor.canEdit() && !(await this.editor.save())) return;
    const runId = this.runner.start(this.jobId());
    if (!runId) return;
    // Im Editor bleiben, dort zeigen die Knoten den Verlauf
    void this.router.navigate(
      ['/jobs', this.jobId(), this.tab() === 'editor' ? 'editor' : 'runs'],
      { queryParams: { runId } },
    );
  }

  protected stop(): void {
    this.runner.stop(this.jobId());
  }

  protected setCode(value: unknown): void {
    this.editor.change(value as WorkflowDefinition, 'code');
  }

  protected onUnload(event: BeforeUnloadEvent): void {
    if (this.editor.dirty()) event.preventDefault();
  }

  async canLeave(): Promise<boolean> {
    if (!this.editor.dirty()) return true;
    return this.confirm.ask(this.transloco.translate('editor.confirm_leave'));
  }
}

/** Fragt nach, bevor ungespeicherte Änderungen verloren gehen */
export const keepsChanges: CanDeactivateFn<WorkflowPage> = (
  page,
  route,
  _state,
  next,
) =>
  next.url.startsWith(`/jobs/${encodeURIComponent(route.params['jobId'])}/`) ||
  page.canLeave();
