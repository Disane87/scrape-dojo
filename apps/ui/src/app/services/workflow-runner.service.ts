import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { StoreService } from '../store/store.service';
import { ScrapeService } from './scrape.service';

/** Startet und stoppt Workflows, überall auf dieselbe Weise */
@Injectable({ providedIn: 'root' })
export class WorkflowRunnerService {
  private store = inject(StoreService);
  private scrapeService = inject(ScrapeService);
  private transloco = inject(TranslocoService);
  private router = inject(Router);

  isRunning(id: string): boolean {
    return this.store.runs
      .entities()
      .some((run) => run.scrapeId === id && run.status === 'running');
  }

  /** ID des Laufs; `null`, wenn erst der Dialog nach Werten fragt */
  start(id: string): string | null {
    if (this.isRunning(id)) return null;
    const workflow = this.store.scrapes.entities().find((s) => s.id === id);
    if (workflow?.metadata?.variables?.length) {
      void this.router.navigate([{ outlets: { modal: ['run', id] } }]);
      return null;
    }
    return this.store.runs.start(id);
  }

  stop(id: string): void {
    this.scrapeService.stopScrape().subscribe({
      next: () => {
        const run = this.store.runs
          .entities()
          .find((r) => r.scrapeId === id && r.status === 'running');
        if (!run) return;
        this.store.runs.update(run.id, {
          status: 'failed' as const,
          endTime: Date.now(),
          error: this.transloco.translate('history.stopped'),
        });
      },
      error: (err) => console.error('Failed to stop scrape:', err),
    });
  }
}
