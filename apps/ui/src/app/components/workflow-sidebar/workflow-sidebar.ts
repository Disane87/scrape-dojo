import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ScrapeListItem } from '@scrape-dojo/shared';
import { TranslocoModule } from '@jsverse/transloco';
import { RelativeTimePipe } from '../../pipes/relative-time.pipe';
import { LanguageService } from '../../services/language.service';
import { disabledReason } from '../../utils/workflow.utils';
import { ScrapeIconComponent } from '../scrape-icon/scrape-icon.component';
import { BadgeComponent, InputComponent, StatusIconComponent } from '../shared';
import 'iconify-icon';

interface WorkflowGroup {
  /** Leer für Workflows ohne Kategorie */
  category: string;
  scrapes: ScrapeListItem[];
}

@Component({
  selector: 'app-workflow-sidebar',
  standalone: true,
  imports: [
    BadgeComponent,
    InputComponent,
    RelativeTimePipe,
    ScrapeIconComponent,
    StatusIconComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './workflow-sidebar.html',
})
export class WorkflowSidebarComponent {
  private languageService = inject(LanguageService);
  protected readonly disabledReason = disabledReason;

  scrapes = input.required<ScrapeListItem[]>();
  selectedScrape = input<string | null>(null);
  appVersion = input<string>('');

  scrapeSelected = output<string>();

  protected search = signal('');
  protected collapsed = signal<ReadonlySet<string>>(new Set());

  /** Gefiltert und nach Kategorie sortiert, ohne Kategorie zuletzt */
  groups = computed<WorkflowGroup[]>(() => {
    const search = this.search().trim().toLowerCase();
    const groups = new Map<string, ScrapeListItem[]>();

    for (const scrape of this.scrapes()) {
      const category = scrape.metadata?.category || '';
      const text = `${scrape.id} ${scrape.metadata?.description ?? ''} ${category}`;
      if (!text.toLowerCase().includes(search)) continue;
      groups.set(category, [...(groups.get(category) ?? []), scrape]);
    }

    return [...groups]
      .map(([category, scrapes]) => ({ category, scrapes }))
      .sort((a, b) =>
        a.category && b.category
          ? a.category.localeCompare(b.category)
          : b.category.length - a.category.length,
      );
  });

  toggleCategory(category: string): void {
    const next = new Set(this.collapsed());
    if (!next.delete(category)) next.add(category);
    this.collapsed.set(next);
  }

  docsUrl(): string {
    return `https://scrape-dojo.com/${this.languageService.getLanguage()}/user-guide/`;
  }
}
