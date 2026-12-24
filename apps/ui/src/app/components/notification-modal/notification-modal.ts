import { Component, inject, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { IconButtonComponent } from '../shared';
import { NotificationService } from '../../services/notification.service';
import { ScrapeIconComponent } from '../scrape-icon/scrape-icon.component';
import 'iconify-icon';

interface NotificationStyle {
  icon: string;
  /** Border, icon and progress bar all take the text color */
  color: string;
}

const STYLES: Record<string, NotificationStyle> = {
  success: { icon: 'lucide:circle-check', color: 'text-dojo-success' },
  warning: { icon: 'lucide:triangle-alert', color: 'text-dojo-warning' },
  error: { icon: 'lucide:circle-x', color: 'text-dojo-danger' },
  info: { icon: 'lucide:info', color: 'text-dojo-accent' },
};

@Component({
  selector: 'app-notification-modal',
  standalone: true,
  imports: [IconButtonComponent, ScrapeIconComponent, TranslocoModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (notification(); as notif) {
      <div
        class="fixed inset-0 z-[60] flex items-end justify-end p-4 pointer-events-none"
      >
        <div
          class="pointer-events-auto w-full max-w-sm bg-dojo-surface border border-current/50 rounded-lg shadow-xl overflow-hidden animate-slide-in"
          role="status"
          [class]="style(notif.type).color"
        >
          <!-- Header -->
          <div class="flex items-start gap-3 p-4">
            <!-- Icon -->
            <div
              class="shrink-0 w-10 h-10 rounded-lg flex items-center justify-center bg-current/15"
            >
              @if (notif.iconUrl && isImageUrl(notif.iconUrl)) {
                <img
                  [src]="notif.iconUrl"
                  [alt]="notif.title"
                  class="w-6 h-6 rounded object-cover"
                />
              } @else if (notif.iconUrl) {
                <app-scrape-icon
                  [icon]="notif.iconUrl"
                  [alt]="notif.title"
                  imgClass="w-6 h-6 rounded"
                  svgClass="w-5 h-5 text-dojo-text"
                />
              } @else {
                <iconify-icon
                  [icon]="style(notif.type).icon"
                  class="w-5 h-5"
                ></iconify-icon>
              }
            </div>

            <!-- Content -->
            <div class="flex-1 min-w-0">
              <h4 class="text-sm font-semibold text-dojo-text truncate">
                {{ notif.title }}
              </h4>
              <p class="text-sm text-dojo-text-muted mt-1">
                {{ notif.message }}
              </p>

              <!-- System messages belong to no workflow -->
              @if (notif.scrapeId !== '__system__') {
                <p class="text-xs text-dojo-text-muted mt-2">
                  {{ notif.scrapeId }}
                </p>
              }
            </div>

            <!-- Close Button -->
            <app-icon-button
              icon="X"
              size="xs"
              [title]="'common.close' | transloco"
              (click)="dismiss(notif.notificationId)"
            />
          </div>

          <!-- Progress bar for auto-dismiss -->
          @if (notif.autoDismiss && notif.autoDismiss > 0) {
            <div class="h-1 bg-dojo-surface-2">
              <div
                class="h-full bg-current transition-all ease-linear"
                [style.animation]="
                  'shrink ' + notif.autoDismiss + 'ms linear forwards'
                "
              ></div>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      @keyframes slide-in {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes shrink {
        from {
          width: 100%;
        }
        to {
          width: 0%;
        }
      }

      .animate-slide-in {
        animation: slide-in 0.3s ease-out;
      }
    `,
  ],
})
export class NotificationModalComponent {
  private notificationService = inject(NotificationService);

  notification = this.notificationService.currentNotification;

  dismiss(id: string): void {
    this.notificationService.dismiss(id);
  }

  /** Check if the URL is a real image URL (http/https/data) */
  isImageUrl(url: string): boolean {
    return (
      url.startsWith('http://') ||
      url.startsWith('https://') ||
      url.startsWith('data:')
    );
  }

  protected style(type: string): NotificationStyle {
    return STYLES[type] ?? STYLES['info'];
  }
}
