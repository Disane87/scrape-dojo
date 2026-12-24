import {
  Component,
  input,
  signal,
  effect,
  computed,
  inject,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RunHistoryItem } from '@scrape-dojo/shared';
import { ScrapeService } from '../../services/scrape.service';
import { ArtifactViewerComponent, DisplayArtifact } from '../artifact-viewer';
import { StoreService } from '../../store/store.service';
import { TranslocoModule } from '@jsverse/transloco';
import {
  BadgeComponent,
  EmptyStateComponent,
  SpinnerComponent,
} from '../shared';

@Component({
  selector: 'app-run-debug-view',
  standalone: true,
  imports: [
    ArtifactViewerComponent,
    BadgeComponent,
    EmptyStateComponent,
    SpinnerComponent,
    TranslocoModule,
  ],
  template: `
    <section
      class="h-full flex flex-col bg-dojo-surface border border-dojo-border rounded-md overflow-hidden"
    >
      <h2
        class="flex items-center gap-2 px-4 py-2 border-b border-dojo-border text-sm font-medium"
      >
        {{ 'artifacts.title' | transloco }}
        @if (artifacts().length > 0) {
          <app-badge size="xs">{{ artifacts().length }}</app-badge>
        }
      </h2>
      <div class="flex-1 overflow-y-auto p-4 space-y-4">
        @if (isLoading()) {
          <div class="flex justify-center py-8"><app-spinner size="lg" /></div>
        } @else {
          @for (artifact of artifacts(); track $index) {
            <app-artifact-viewer [artifact]="artifact" />
          } @empty {
            <app-empty-state
              size="sm"
              icon="PackageOpen"
              [title]="
                (run() ? 'artifacts.empty' : 'artifacts.select_run') | transloco
              "
            />
          }
        }
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }
    `,
  ],
})
export class RunDebugViewComponent {
  run = input<RunHistoryItem | null>(null);

  private scrapeService = inject(ScrapeService);
  private store = inject(StoreService);
  private destroyRef = inject(DestroyRef);
  isLoading = signal(false);
  private lastLoadedRunId: string | null = null;

  // Reaktives Signal für Artifacts - liest direkt aus dem Store entities Signal
  artifacts = computed(() => {
    const currentRun = this.run();
    if (!currentRun?.id) return [];

    // Greife direkt auf das entities Signal zu für korrekte Reaktivität
    const allRuns = this.store.runs.entities();
    const storeRun = allRuns.find((r) => r.id === currentRun.id);
    return (storeRun?.artifacts || []) as DisplayArtifact[];
  });

  constructor() {
    effect(() => {
      const currentRun = this.run();
      if (currentRun && this.lastLoadedRunId !== currentRun.id) {
        this.lastLoadedRunId = currentRun.id;
        this.loadArtifacts(currentRun.id);
      }
    });
  }

  private loadArtifacts(runId: string) {
    // Prüfe ob bereits Artifacts im Store gecacht sind
    const cachedArtifacts = this.store.runs.getArtifacts(runId);
    if (cachedArtifacts.length > 0) {
      return;
    }

    this.isLoading.set(true);

    this.scrapeService
      .getRunArtifacts(runId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (artifacts) => {
          if (artifacts && artifacts.length > 0) {
            this.store.runs.cacheArtifacts(runId, artifacts);
          }
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load artifacts:', err);
          this.isLoading.set(false);
        },
      });
  }
}
