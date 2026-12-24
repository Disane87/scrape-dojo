import { Component, OnInit, inject, signal } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { generateDeviceFingerprint } from '../../auth/utils/device-fingerprint';
import {
  AlertComponent,
  ButtonComponent,
  EmptyStateComponent,
  IconButtonComponent,
  SpinnerComponent,
} from '../../components/shared';
import { ConfirmService } from '../../services/confirm.service';
import { DateLocalizationService } from '../../services/date-localization.service';

interface TrustedDevice {
  id: string;
  deviceName: string;
  lastIpAddress: string;
  lastUsedAt: number;
  createdAt: number;
}

/** Erster Treffer gewinnt: Betriebssystem vor Browser */
const DEVICE_ICONS: Array<[RegExp, string]> = [
  [/windows/i, 'mdi:microsoft-windows'],
  [/iphone|ipad|ios/i, 'mdi:apple-ios'],
  [/mac/i, 'mdi:apple'],
  [/android/i, 'mdi:android'],
  [/linux/i, 'mdi:linux'],
];

@Component({
  selector: 'app-device-settings',
  standalone: true,
  imports: [
    AlertComponent,
    ButtonComponent,
    EmptyStateComponent,
    IconButtonComponent,
    SpinnerComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="flex items-start justify-between gap-4 mb-4">
      <p class="text-sm text-dojo-text-muted">
        {{ 'settings.devices.subtitle' | transloco }}
      </p>
      @if (devices().length > 1) {
        <app-button
          size="sm"
          icon="Trash2"
          [loading]="removing()"
          (clicked)="removeAll()"
          >{{ 'settings.devices.remove_all' | transloco }}</app-button
        >
      }
    </div>

    @if (success()) {
      <app-alert variant="success" class="block mb-4">{{
        success()
      }}</app-alert>
    }
    @if (error()) {
      <app-alert class="block mb-4">{{ error() }}</app-alert>
    }

    @if (loading()) {
      <div class="flex justify-center py-12"><app-spinner size="lg" /></div>
    } @else {
      <ul class="divide-y divide-dojo-border">
        @for (device of devices(); track device.id) {
          <li class="flex items-center gap-4 py-3">
            <iconify-icon
              [icon]="iconFor(device.deviceName)"
              class="text-2xl text-dojo-text-muted"
            ></iconify-icon>
            <div class="flex-1 min-w-0">
              <div class="font-medium">{{ device.deviceName }}</div>
              <div class="text-xs text-dojo-text-muted">
                {{ device.lastIpAddress }} ·
                {{ 'settings.devices.last_used' | transloco }}:
                {{ dates.formatRelativeTime(device.lastUsedAt) }} ·
                {{ 'settings.devices.added' | transloco }}:
                {{ dates.formatRelativeTime(device.createdAt) }}
              </div>
            </div>
            <app-icon-button
              icon="Trash2"
              variant="danger"
              [title]="'settings.devices.remove' | transloco"
              [disabled]="removing()"
              (click)="remove(device.id)"
            />
          </li>
        } @empty {
          <app-empty-state
            icon="MonitorSmartphone"
            size="sm"
            [title]="'settings.devices.no_devices' | transloco"
          />
        }
      </ul>
    }
  `,
})
export class DeviceSettingsComponent implements OnInit {
  private http = inject(HttpClient);
  private transloco = inject(TranslocoService);
  private confirm = inject(ConfirmService);
  protected dates = inject(DateLocalizationService);

  devices = signal<TrustedDevice[]>([]);
  loading = signal(false);
  removing = signal(false);
  success = signal('');
  error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.http.get<TrustedDevice[]>('/api/users/me/devices').subscribe({
      next: (devices) => {
        this.devices.set(devices);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.fail(err, 'settings.devices.load_error');
      },
    });
  }

  remove(id: string): Promise<void> {
    return this.delete(`/${id}`, 'remove');
  }

  removeAll(): Promise<void> {
    return this.delete('', 'remove_all');
  }

  iconFor(deviceName: string): string {
    return (
      DEVICE_ICONS.find(([pattern]) => pattern.test(deviceName))?.[1] ??
      'mdi:devices'
    );
  }

  private async delete(
    path: string,
    key: 'remove' | 'remove_all',
  ): Promise<void> {
    const question = this.transloco.translate(
      `settings.devices.confirm_${key}`,
    );
    if (!(await this.confirm.ask(question))) return;

    this.removing.set(true);
    this.success.set('');
    this.error.set('');
    this.http
      .delete(`/api/users/me/devices${path}`, {
        // "Alle entfernen" behält das aktuelle Gerät
        headers: { 'X-Device-Fingerprint': generateDeviceFingerprint() },
      })
      .subscribe({
        next: () => {
          this.removing.set(false);
          this.success.set(
            this.transloco.translate(`settings.devices.${key}_success`),
          );
          this.load();
        },
        error: (err) => {
          this.removing.set(false);
          this.fail(err, `settings.devices.${key}_error`);
        },
      });
  }

  private fail(err: any, fallbackKey: string): void {
    this.error.set(
      err?.error?.message || this.transloco.translate(fallbackKey),
    );
  }
}
