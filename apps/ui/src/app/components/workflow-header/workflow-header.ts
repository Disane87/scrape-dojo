import { Component, computed, inject, input, output } from '@angular/core';
import { ScrapeMetadataResolved } from '@scrape-dojo/shared';
import { TranslocoModule } from '@jsverse/transloco';
import { DateLocalizationService } from '../../services/date-localization.service';
import { disabledReason, hasTrigger } from '../../utils/workflow.utils';
import { ScrapeIconComponent } from '../scrape-icon/scrape-icon.component';
import {
  BadgeComponent,
  ButtonComponent,
  TabComponent,
  TabsComponent,
} from '../shared';

export const WORKFLOW_TABS = [
  'history',
  'definition',
  'visual',
  'output',
  'variables',
] as const;
export type TabType = (typeof WORKFLOW_TABS)[number];

@Component({
  selector: 'app-workflow-header',
  standalone: true,
  imports: [
    BadgeComponent,
    ButtonComponent,
    ScrapeIconComponent,
    TabComponent,
    TabsComponent,
    TranslocoModule,
  ],
  templateUrl: './workflow-header.html',
})
export class WorkflowHeaderComponent {
  private dates = inject(DateLocalizationService);
  protected readonly hasTrigger = hasTrigger;

  scrapeId = input.required<string>();
  metadata = input<ScrapeMetadataResolved | undefined>();
  isRunning = input<boolean>(false);
  activeTab = input.required<TabType>();
  historyCount = input<number>(0);
  liveOutputCount = input<number>(0);
  scheduleEnabled = input<boolean>(false);
  nextScheduledRun = input<number | null>(null);

  activeTabChange = output<TabType>();
  run = output<void>();
  stop = output<void>();
  openSchedule = output<void>();

  protected reason = computed(() => disabledReason(this.metadata()));

  protected nextRun = computed(() => {
    const next = this.nextScheduledRun();
    return this.scheduleEnabled() && next
      ? this.dates.formatDate(next, {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
  });
}
