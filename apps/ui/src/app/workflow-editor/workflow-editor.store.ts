import { Injectable, computed, inject, signal } from '@angular/core';
import {
  takeUntilDestroyed,
  toObservable,
  toSignal,
} from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import {
  RunActionItem,
  RunHistoryItem,
  WorkflowDefinition,
  WorkflowDocument,
  WorkflowIssue,
} from '@scrape-dojo/shared';
import {
  catchError,
  debounceTime,
  filter,
  firstValueFrom,
  map,
  of,
  switchMap,
} from 'rxjs';
import { AuthService } from '../auth/services/auth.service';
import { ActionMetadataService } from '../services/action-metadata.service';
import { ScrapeEventsService } from '../services/scrape-events.service';
import { WorkflowsService } from '../services/workflows.service';
import { StoreService } from '../store/store.service';
import {
  Path,
  availableData,
  copyAction,
  getAt,
  insertAt,
  moveAt,
  removeAt,
  renameAction,
  runActionAt,
  setAt,
  uniqueName,
} from './workflow-tree';

/** Was gerade gezogen wird: eine vorhandene oder eine neue Aktion */
type Dragged = { path: Path } | { action: string };

const HISTORY_LIMIT = 100;

/** Entwurf eines Workflows, den Editor und Code-Ansicht gemeinsam bearbeiten */
@Injectable()
export class WorkflowEditorStore {
  private api = inject(WorkflowsService);
  private store = inject(StoreService);
  private transloco = inject(TranslocoService);
  private auth = inject(AuthService);
  readonly catalogue = inject(ActionMetadataService).metadata;

  readonly id = signal('');
  readonly document = signal<WorkflowDocument | null>(null);
  readonly draft = signal<WorkflowDefinition | null>(null);
  readonly error = signal('');
  readonly saving = signal(false);
  /** Jemand anderes hat gespeichert, während hier Änderungen offen sind */
  readonly outdated = signal(false);

  /** Ausgewählter Knoten; ein leerer Pfad steht für den Workflow selbst */
  readonly selection = signal<Path | null>(null);
  /** Stelle, an der die nächste Aktion eingefügt wird */
  readonly insertion = signal<{ list: Path; index: number } | null>(null);
  readonly dragged = signal<Dragged | null>(null);

  private readonly past = signal<WorkflowDefinition[]>([]);
  private readonly future = signal<WorkflowDefinition[]>([]);
  private lastEdit = '';

  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
  /** Ohne geladenen Workflow gibt es nichts zu speichern */
  readonly dirty = computed(
    () => !!this.draft() && this.draft() !== this.document()?.definition,
  );
  readonly canEdit = computed(() => {
    const user = this.auth.user();
    return !user || user.role === 'admin';
  });

  /** Letzter Lauf, sein Verlauf erscheint an den Knoten */
  readonly run = computed(() =>
    this.store.runs
      .entities()
      .filter((run) => run.scrapeId === this.id())
      .reduce<RunHistoryItem | undefined>(
        (last, run) => (last && last.startTime > run.startTime ? last : run),
        undefined,
      ),
  );

  /** Ergebnisse des letzten Laufs nach Name, bei Schleifen aus dem letzten Durchlauf */
  readonly lastResults = computed(() => {
    const results = new Map<string, unknown>();
    const collect = (actions: RunActionItem[] = []) => {
      for (const action of actions) {
        if (action.result !== undefined)
          results.set(action.name, action.result);
        action.loopIterations?.forEach((pass) => collect(pass.childActions));
      }
    };
    this.run()?.steps?.forEach((step) => collect(step.actions));
    return results;
  });

  readonly issues = toSignal(
    toObservable(this.draft).pipe(
      filter((draft) => !!draft),
      debounceTime(300),
      switchMap((draft) =>
        this.api.validate(draft).pipe(
          map(({ issues }) => issues),
          catchError(() => of<WorkflowIssue[]>([])),
        ),
      ),
    ),
    { initialValue: [] as WorkflowIssue[] },
  );

  constructor() {
    inject(ScrapeEventsService)
      .events$.pipe(
        filter((event) => event.type === 'config-reload'),
        takeUntilDestroyed(),
      )
      .subscribe(() => void this.refresh());
  }

  async load(id: string): Promise<void> {
    this.id.set(id);
    this.selection.set(null);
    this.insertion.set(null);
    this.draft.set(null);
    this.error.set('');
    try {
      const document = await firstValueFrom(this.api.get(id));
      if (this.id() === id) this.open(document);
    } catch (error) {
      this.error.set(this.reason(error, 'common.load_failed'));
    }
  }

  /** Übernimmt Änderungen von außen, etwa von einem KI-Assistenten */
  private async refresh(): Promise<void> {
    const current = this.document();
    if (!current || this.saving()) return;
    const latest = await firstValueFrom(
      this.api.get(this.id()).pipe(catchError(() => of(null))),
    );
    if (!latest || latest.revision === this.document()?.revision) return;
    if (this.dirty()) {
      this.outdated.set(true);
      return;
    }
    const before = this.draft()!;
    this.document.set(latest);
    this.draft.set(latest.definition);
    this.past.update((past) => [...past, before].slice(-HISTORY_LIMIT));
    this.future.set([]);
    this.clearLostSelection();
  }

  private open(document: WorkflowDocument): void {
    this.document.set(document);
    this.draft.set(document.definition);
    this.past.set([]);
    this.future.set([]);
    this.outdated.set(false);
    this.lastEdit = '';
  }

  /** `false`, wenn nicht gespeichert wurde */
  async save(overwrite = false): Promise<boolean> {
    const draft = this.draft();
    const document = this.document();
    if (!draft || !document || this.saving()) return false;
    if (!this.dirty()) return true;

    this.saving.set(true);
    this.error.set('');
    try {
      const saved = await firstValueFrom(
        this.api.update(draft, overwrite ? undefined : document.revision),
      );
      // Während des Speicherns kann weitergearbeitet worden sein
      this.document.set({ ...saved, definition: draft });
      this.outdated.set(false);
      await this.store.reload();
      void this.store.variables.load();
      return true;
    } catch (error: any) {
      if (error?.status === 409) this.outdated.set(true);
      else this.error.set(this.reason(error, 'common.save_failed'));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  /** Zurück zum gespeicherten Stand */
  discardChanges(): void {
    const document = this.document();
    if (document) this.open(document);
    this.clearLostSelection();
  }

  /** `field` fasst Eingaben in dasselbe Feld zu einem Schritt zusammen */
  change(next: WorkflowDefinition, field = ''): void {
    const draft = this.draft();
    if (!draft || next === draft || !this.canEdit()) return;
    if (!field || field !== this.lastEdit) {
      this.past.update((past) => [...past, draft].slice(-HISTORY_LIMIT));
    }
    this.lastEdit = field;
    this.future.set([]);
    this.draft.set(next);
  }

  undo(): void {
    this.step(this.past, this.future);
  }

  redo(): void {
    this.step(this.future, this.past);
  }

  private step(from: typeof this.past, to: typeof this.past): void {
    const target = from().at(-1);
    const draft = this.draft();
    if (!target || !draft) return;
    from.update((entries) => entries.slice(0, -1));
    to.update((entries) => [...entries, draft]);
    this.lastEdit = '';
    this.draft.set(target);
    this.clearLostSelection();
  }

  private clearLostSelection(): void {
    const path = this.selection();
    if (path && getAt(this.draft(), path) === undefined) {
      this.selection.set(null);
    }
    this.insertion.set(null);
  }

  select(path: Path | null): void {
    this.lastEdit = '';
    this.insertion.set(null);
    this.selection.set(path);
  }

  openPalette(list: Path, index: number): void {
    this.selection.set(null);
    this.insertion.set({ list, index });
  }

  set(path: Path, value: unknown): void {
    this.change(setAt(this.draft()!, path, value), path.join('.'));
  }

  add(type: string, list: Path, index: number): void {
    const draft = this.draft()!;
    const loop = this.catalogue()[type]?.params.some(
      (param) => param.type === 'actions',
    );
    const action = {
      name: uniqueName(draft, type),
      action: type,
      params: loop ? { actions: [] } : {},
    };
    this.change(insertAt(draft, list, index, action));
    this.select([...list, index]);
  }

  addStep(index: number): void {
    const draft = this.draft()!;
    const name = this.transloco.translate('editor.step', {
      number: draft.steps.length + 1,
    });
    this.change(insertAt(draft, ['steps'], index, { name, actions: [] }));
    this.openPalette(['steps', index, 'actions'], 0);
  }

  /** Lässt das Gezogene an dieser Stelle los */
  drop(list: Path, index: number): void {
    const dragged = this.dragged();
    this.dragged.set(null);
    if (!dragged) return;
    if ('action' in dragged) this.add(dragged.action, list, index);
    else this.move(dragged.path, list, index);
  }

  move(from: Path, list: Path, index: number): void {
    const moved = moveAt(this.draft()!, from, list, index);
    if (!moved) return;
    this.change(moved.root);
    this.select(moved.path);
  }

  /** Einen Platz nach vorn (-1) oder hinten (1) */
  shift(path: Path, by: -1 | 1): void {
    const list = path.slice(0, -1);
    const index = (path.at(-1) as number) + by;
    if (index < 0 || index >= getAt(this.draft(), list).length) return;
    this.move(path, list, by > 0 ? index + 1 : index);
  }

  remove(path: Path): void {
    this.change(removeAt(this.draft()!, path));
    this.select(null);
  }

  duplicate(path: Path): void {
    const draft = this.draft()!;
    const list = path.slice(0, -1);
    const index = (path.at(-1) as number) + 1;
    const copy = copyAction(draft, getAt(draft, path));
    this.change(insertAt(draft, list, index, copy));
    this.select([...list, index]);
  }

  rename(path: Path, name: string): void {
    this.change(renameAction(this.draft()!, path, name, this.catalogue()));
  }

  dataAt(path: Path) {
    const draft = this.draft();
    return draft ? availableData(draft, path, this.catalogue()) : [];
  }

  runAction(path: Path) {
    const draft = this.draft();
    return draft ? runActionAt(this.run(), draft, path) : undefined;
  }

  private reason(error: any, fallback: string): string {
    const detail = error?.error?.message;
    return typeof detail === 'string'
      ? detail
      : this.transloco.translate(fallback);
  }
}
