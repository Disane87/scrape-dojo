import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { HealthService } from '../../services/health.service';
import { LanguageService } from '../../services/language.service';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  ModalComponent,
} from '../shared';

@Component({
  selector: 'app-status-modal',
  standalone: true,
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    ModalComponent,
    TranslocoModule,
  ],
  templateUrl: './status-modal.html',
})
export class StatusModalComponent {
  private healthService = inject(HealthService);
  private router = inject(Router);
  protected readonly docsUrl = inject(LanguageService).docsUrl();

  protected status = this.healthService.systemStatus;

  protected services = computed(() => {
    const { api, sse, frontend } = this.status();
    return [
      {
        name: 'status_modal.api',
        detail: api.health ? `v${api.health.version}` : '–',
        ok: api.online,
        state: api.online ? 'status_modal.online' : 'status_modal.offline',
      },
      {
        name: 'status_modal.ui',
        detail: `v${frontend.version}`,
        ok: true,
        state: 'status_modal.active',
      },
      {
        name: 'status_modal.sse',
        detail: 'SSE',
        ok: sse.connected,
        state: sse.connected ? 'status.connected' : 'status.reconnecting',
      },
    ];
  });

  protected sections = computed(() => {
    const health = this.status().api.health;
    if (!health) return [];
    const { environment, memory, uptime } = health;
    return [
      {
        title: 'status_modal.environment',
        mono: false,
        rows: [
          { label: 'status_modal.nodejs', value: environment.nodeVersion },
          {
            label: 'status_modal.platform',
            value: `${environment.platform}/${environment.arch}`,
          },
          { label: 'status_modal.mode', value: environment.nodeEnv },
          {
            label: 'status_modal.container',
            value: environment.isDocker ? 'Docker' : '–',
          },
          {
            label: 'status_modal.uptime',
            value: this.healthService.formatUptime(uptime),
          },
          {
            label: 'status_modal.heap',
            value: `${memory.heapUsed} / ${memory.heapTotal} MB`,
          },
        ],
      },
      {
        title: 'status_modal.environment_variables',
        mono: true,
        rows: Object.entries(environment.variables ?? {})
          .map(([label, value]) => ({ label, value: `${value}` }))
          .sort((a, b) => a.label.localeCompare(b.label)),
      },
    ].filter(({ rows }) => rows.length > 0);
  });

  protected close(): void {
    this.router.navigate([{ outlets: { modal: null } }], {
      queryParamsHandling: 'preserve',
    });
  }
}
