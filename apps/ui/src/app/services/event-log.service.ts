import { Injectable, inject, signal } from '@angular/core';
import { ScrapeEvent } from '@scrape-dojo/shared';
import { ScrapeEventsService } from './scrape-events.service';
import { ScrapeService } from './scrape.service';

const LIMIT = 2000;

/** Sammelt, was der Server meldet, unabhängig von der geöffneten Seite */
@Injectable({ providedIn: 'root' })
export class EventLogService {
  private scrapeService = inject(ScrapeService);

  /** Protokoll des Servers */
  readonly logs = signal<ScrapeEvent[]>([]);
  /** Ablauf der Läufe seit dem Öffnen der Oberfläche */
  readonly runEvents = signal<ScrapeEvent[]>([]);

  constructor() {
    inject(ScrapeEventsService).events$.subscribe((event) => {
      const target = event.type === 'log' ? this.logs : this.runEvents;
      target.update((events) => [...events, event].slice(-LIMIT));
    });
    this.scrapeService.getLogs().subscribe({
      next: (stored) => this.logs.update((live) => [...stored, ...live]),
      error: (err) => console.warn('Failed to load stored logs:', err),
    });
  }

  clearLogs(): void {
    this.logs.set([]);
    this.scrapeService.clearLogs().subscribe({
      error: (err) => console.warn('Failed to clear server logs:', err),
    });
  }

  clearRun(runId: string): void {
    this.runEvents.update((events) => events.filter((e) => e.runId !== runId));
  }
}
