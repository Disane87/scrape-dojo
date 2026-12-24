import { Component, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { LogViewerComponent } from '../../components/log-viewer/log-viewer';
import { PageHeaderComponent } from '../../components/page-header/page-header';
import { EventLogService } from '../../services/event-log.service';

@Component({
  selector: 'app-logs-page',
  imports: [LogViewerComponent, PageHeaderComponent, TranslocoModule],
  host: { class: 'flex flex-col h-full' },
  template: `
    <app-page-header
      [title]="'nav.logs' | transloco"
      [description]="'pages.logs' | transloco"
    />
    <div class="flex-1 min-h-0 px-4 md:px-8 pb-6">
      <app-log-viewer
        class="block h-full"
        [title]="'dashboard.server_logs' | transloco"
        [logs]="events.logs()"
        [collapsible]="false"
        (clear)="events.clearLogs()"
      />
    </div>
  `,
})
export class LogsPage {
  protected events = inject(EventLogService);
}
