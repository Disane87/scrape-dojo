import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { OtpRequest, ScrapeEvent } from '@scrape-dojo/shared';
import { UserMenuComponent } from '../auth/components/user-menu/user-menu.component';
import { NotificationModalComponent } from '../components/notification-modal/notification-modal';
import { OtpModalComponent } from '../components/otp-modal/otp-modal';
import { EventLogService } from '../services/event-log.service';
import { NotificationService } from '../services/notification.service';
import { ScrapeEventsService } from '../services/scrape-events.service';
import { ScrapeService } from '../services/scrape.service';
import { StoreService } from '../store/store.service';
import 'iconify-icon';

/** Rahmen aller Seiten: Navigation und was überall auftauchen kann */
@Component({
  selector: 'app-shell',
  imports: [
    NotificationModalComponent,
    OtpModalComponent,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TranslocoModule,
    UserMenuComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './shell.html',
  host: { class: 'flex flex-col-reverse md:flex-row h-dvh' },
})
export class ShellComponent {
  private store = inject(StoreService);
  private scrapeService = inject(ScrapeService);
  private notifications = inject(NotificationService);

  protected readonly pages = [
    { path: '/', icon: 'lucide:workflow', label: 'nav.workflows' },
    { path: '/runs', icon: 'lucide:history', label: 'nav.runs' },
    { path: '/secrets', icon: 'lucide:lock', label: 'secrets.title' },
    { path: '/variables', icon: 'lucide:variable', label: 'variables.title' },
    { path: '/connect', icon: 'lucide:plug', label: 'nav.connect' },
    { path: '/logs', icon: 'lucide:scroll-text', label: 'nav.logs' },
  ];

  protected running = computed(
    () =>
      this.store.runs.entities().filter((run) => run.status === 'running')
        .length,
  );

  /** Mehrere Läufe können nacheinander nach einem Code fragen */
  private otpRequests = signal<OtpRequest[]>([]);
  protected otpRequest = computed(() => this.otpRequests()[0] ?? null);
  protected otpCode = signal('');

  constructor() {
    // Ab hier mitschreiben, nicht erst beim Öffnen des Protokolls
    inject(EventLogService);
    inject(ScrapeEventsService)
      .events$.pipe(takeUntilDestroyed())
      .subscribe((event) => this.handleEvent(event));
  }

  private handleEvent(event: ScrapeEvent): void {
    if (event.type === 'otp-required' && event.message) {
      try {
        const request = JSON.parse(event.message) as OtpRequest;
        this.otpRequests.update((requests) => [
          ...requests.filter((r) => r.requestId !== request.requestId),
          { ...request, message: `${event.scrapeId}: ${request.message}` },
        ]);
      } catch (e) {
        console.error('Failed to parse OTP request:', e);
      }
      return;
    }

    const notification = (event as any).notification;
    if (event.type === 'notification' && notification) {
      this.notifications.showFromBackend({
        ...notification,
        scrapeId: event.scrapeId || 'unknown',
        runId: event.runId,
      });
      return;
    }

    if (event.type === 'config-reload') void this.store.reload();
  }

  protected submitOtp({
    requestId,
    code,
  }: {
    requestId: string;
    code: string;
  }) {
    this.scrapeService.submitOtp(requestId, code).subscribe({
      next: () => this.closeOtp(requestId),
      error: (err) => console.error('Failed to submit OTP:', err),
    });
  }

  protected useAlternative(data: { requestId: string; selector: string }) {
    this.scrapeService
      .executeOtpAction(data.requestId, data.selector)
      .subscribe({
        error: (err) => console.error('Failed to execute OTP action:', err),
      });
  }

  protected closeOtp(requestId = this.otpRequest()?.requestId): void {
    this.otpRequests.update((requests) =>
      requests.filter((request) => request.requestId !== requestId),
    );
    this.otpCode.set('');
  }
}
