import {
  Component,
  input,
  output,
  signal,
  computed,
  ViewChild,
  ElementRef,
  effect,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ScrapeEvent, LogLevel, ScrapeEventType } from '@scrape-dojo/shared';
import { TranslocoModule } from '@jsverse/transloco';
import {
  BadgeComponent,
  ButtonComponent,
  IconButtonComponent,
  SpinnerComponent,
} from '../shared';
import 'iconify-icon';

export type LogFilterMode = 'all' | 'workflow';
export type LogDisplayMode = 'logs-only' | 'all-events';

const MUTED = 'text-dojo-text-muted';

const LEVEL_COLORS: Record<LogLevel, string> = {
  error: 'text-dojo-danger',
  warn: 'text-dojo-warning',
  log: 'text-dojo-accent',
  debug: MUTED,
  verbose: MUTED,
};

interface EventStyle {
  icon: string;
  color: string;
}

const EVENT_STYLES: Partial<Record<ScrapeEventType, EventStyle>> = {
  'scrape-start': { icon: 'lucide:play', color: 'text-dojo-accent' },
  'scrape-complete': { icon: 'lucide:flag', color: 'text-dojo-success' },
  'scrape-end': { icon: 'lucide:flag', color: 'text-dojo-success' },
  'step-start': { icon: 'lucide:layers', color: 'text-dojo-accent' },
  'step-complete': { icon: 'lucide:layers', color: 'text-dojo-success' },
  'step-status': { icon: 'lucide:layers', color: 'text-dojo-accent' },
  'action-start': { icon: 'lucide:zap', color: 'text-dojo-purple' },
  'action-complete': { icon: 'lucide:zap', color: 'text-dojo-success' },
  'action-status': { icon: 'lucide:zap', color: 'text-dojo-purple' },
  'loop-iteration': { icon: 'lucide:repeat', color: 'text-dojo-purple' },
  error: { icon: 'lucide:circle-x', color: 'text-dojo-danger' },
};

@Component({
  selector: 'app-log-viewer',
  standalone: true,
  imports: [
    BadgeComponent,
    ButtonComponent,
    CommonModule,
    IconButtonComponent,
    SpinnerComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './log-viewer.html',
  styleUrl: './log-viewer.scss',
})
export class LogViewerComponent {
  // Signal Inputs
  logs = input<ScrapeEvent[]>([]);
  title = input.required<string>();
  filterMode = input<LogFilterMode>('all');
  /** 'logs-only' zeigt nur log-Events, 'all-events' zeigt alle Event-Typen (step-start, action-complete, etc.) */
  displayMode = input<LogDisplayMode>('logs-only');
  scrapeId = input<string | undefined>(undefined);
  runId = input<string | undefined>(undefined);
  height = input(200);
  showHeader = input(true);
  collapsible = input(true);
  initiallyExpanded = input(true);
  autoScroll = input(true);
  /** Zeigt "Live" Badge wenn true */
  isLive = input(false);

  // Outputs
  heightChange = output<number>();
  expandedChange = output<boolean>();
  clear = output<void>();

  @ViewChild('logsContainer') logsContainer?: ElementRef<HTMLDivElement>;

  // State
  isExpanded = signal(true);
  isResizing = signal(false);
  selectedLevels = signal<Set<LogLevel>>(
    new Set(['log', 'error', 'warn', 'debug', 'verbose']),
  );
  currentHeight = signal(200); // Internal height for resize
  autoScrollPaused = signal(false); // User can manually pause auto-scroll
  private shouldAutoScroll = true;

  // Grouping State
  groupByContext = signal(false); // Toggle für Gruppierung nach Context
  collapsedGroups = signal<Set<string>>(new Set()); // Collapsed context groups

  // Available log levels
  readonly logLevels: LogLevel[] = ['error', 'warn', 'log', 'debug', 'verbose'];

  // Filtered logs - computed based on signal inputs
  filteredLogs = computed(() => {
    let filtered = this.logs();

    // Filter by scrapeId if in workflow mode
    if (this.filterMode() === 'workflow' && this.scrapeId()) {
      filtered = filtered.filter((log) => log.scrapeId === this.scrapeId());
    }

    // Filter by runId if provided
    if (this.runId()) {
      filtered = filtered.filter((log) => log.runId === this.runId());
    }

    // In logs-only mode, only show log events
    if (this.displayMode() === 'logs-only') {
      filtered = filtered.filter((log) => log.type === 'log');
    }

    // Filter by selected log levels (nur für log-Events)
    const levels = this.selectedLevels();
    if (levels.size < this.logLevels.length) {
      filtered = filtered.filter((log) => {
        // Nur log-type Events haben logLevel
        if (log.type !== 'log') return true;
        return levels.has(log.logLevel || 'log');
      });
    }

    return filtered;
  });

  // Grouped logs - gruppiert nach logContext in zeitlichen Blöcken
  // Logs werden nur gruppiert wenn sie zeitlich nah beieinander sind (max 5 Sekunden Abstand)
  groupedLogs = computed(() => {
    if (!this.groupByContext()) {
      return null; // Keine Gruppierung
    }

    const logs = this.filteredLogs();
    const groups: Array<{
      id: string;
      context: string;
      logs: ScrapeEvent[];
      hasErrors: boolean;
      hasWarnings: boolean;
      startTime: number;
    }> = [];

    // Maximaler Zeitabstand in ms für eine Gruppe (5 Sekunden)
    const MAX_TIME_GAP = 5000;

    let currentGroup: {
      id: string;
      context: string;
      logs: ScrapeEvent[];
      startTime: number;
    } | null = null;

    for (const log of logs) {
      const context = log.logContext || log.scrapeId || 'System';
      const timestamp = log.timestamp || 0;

      // Prüfe ob wir eine neue Gruppe starten müssen
      const shouldStartNewGroup =
        !currentGroup ||
        currentGroup.context !== context ||
        timestamp -
          (currentGroup.logs[currentGroup.logs.length - 1]?.timestamp || 0) >
          MAX_TIME_GAP;

      if (shouldStartNewGroup) {
        // Starte neue Gruppe
        currentGroup = {
          id: `${context}-${timestamp}`,
          context,
          logs: [log],
          startTime: timestamp,
        };
        groups.push({
          ...currentGroup,
          hasErrors: log.logLevel === 'error',
          hasWarnings: log.logLevel === 'warn',
        });
      } else {
        // Füge zur aktuellen Gruppe hinzu
        currentGroup!.logs.push(log);
        // Update Fehler/Warn-Status der Gruppe
        const lastGroup = groups[groups.length - 1];
        if (log.logLevel === 'error') lastGroup.hasErrors = true;
        if (log.logLevel === 'warn') lastGroup.hasWarnings = true;
      }
    }

    return groups;
  });

  constructor() {
    // Initialize isExpanded from initiallyExpanded
    effect(() => this.isExpanded.set(this.initiallyExpanded()));

    // Sync height input to internal currentHeight
    effect(() => this.currentHeight.set(this.height()));

    // Auto-scroll when logs change
    effect(() => {
      const logs = this.logs();
      const paused = this.autoScrollPaused();
      // Aktiviere auto-scroll wieder bei neuen Logs (außer wenn manuell pausiert)
      if (logs.length > 0 && this.autoScroll() && !paused) {
        this.shouldAutoScroll = true;
        this.scrollToBottom();
      }
    });
  }

  toggleAutoScroll(): void {
    this.autoScrollPaused.update((v) => !v);
    // Wenn wieder aktiviert, sofort nach unten scrollen
    if (!this.autoScrollPaused()) {
      this.shouldAutoScroll = true;
      this.scrollToBottom();
    }
  }

  toggleExpanded(): void {
    if (!this.collapsible()) return;
    this.isExpanded.update((v) => !v);
    this.expandedChange.emit(this.isExpanded());
  }

  toggleGrouping(): void {
    this.groupByContext.update((v) => !v);
    // Collapse-Zustand zurücksetzen wenn Gruppierung deaktiviert wird
    if (!this.groupByContext()) {
      this.collapsedGroups.set(new Set());
    }
  }

  toggleGroup(groupId: string): void {
    this.collapsedGroups.update((groups) => {
      const newGroups = new Set(groups);
      if (newGroups.has(groupId)) {
        newGroups.delete(groupId);
      } else {
        newGroups.add(groupId);
      }
      return newGroups;
    });
  }

  isGroupCollapsed(groupId: string): boolean {
    return this.collapsedGroups().has(groupId);
  }

  collapseAllGroups(): void {
    const groups = this.groupedLogs();
    if (groups) {
      this.collapsedGroups.set(new Set(groups.map((g) => g.id)));
    }
  }

  expandAllGroups(): void {
    this.collapsedGroups.set(new Set());
  }

  toggleLevel(level: LogLevel): void {
    this.selectedLevels.update((levels) => {
      const newLevels = new Set(levels);
      if (newLevels.has(level)) {
        newLevels.delete(level);
      } else {
        newLevels.add(level);
      }
      return newLevels;
    });
  }

  onScroll(event: Event): void {
    const container = event.target as HTMLElement;
    const isAtBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight <
      50;
    this.shouldAutoScroll = isAtBottom;
  }

  scrollToBottom(): void {
    if (!this.shouldAutoScroll || this.autoScrollPaused()) return;

    setTimeout(() => {
      const container = this.logsContainer?.nativeElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 0);
  }

  startResize(event: MouseEvent): void {
    event.preventDefault();
    this.isResizing.set(true);

    const startY = event.clientY;
    const startHeight = this.currentHeight();

    const onMouseMove = (e: MouseEvent) => {
      const delta = startY - e.clientY;
      const newHeight = Math.min(
        Math.max(100, startHeight + delta),
        window.innerHeight - 100,
      );
      this.currentHeight.set(newHeight);
      this.heightChange.emit(newHeight);
    };

    const onMouseUp = () => {
      this.isResizing.set(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  onClear(): void {
    this.clear.emit();
  }

  protected levelColor(level?: LogLevel): string {
    return LEVEL_COLORS[level ?? 'log'];
  }

  protected eventStyle(type: ScrapeEventType): EventStyle {
    return EVENT_STYLES[type] ?? { icon: 'lucide:circle', color: MUTED };
  }

  /** Farbe von Rand und Symbol einer Zeile */
  protected rowColor(event: ScrapeEvent): string {
    return event.type === 'log'
      ? this.levelColor(event.logLevel)
      : this.eventStyle(event.type).color;
  }

  /** Variablen beim Start, in der Reihenfolge, in der sie zusammengeführt werden */
  protected variableGroups(event: ScrapeEvent) {
    const { runtime, database, final } = event.variables ?? {};
    return [
      { key: 'run_variables', values: runtime },
      { key: 'db_variables', values: database },
      { key: 'final_variables', values: final },
    ]
      .map((group) => ({
        ...group,
        count: Object.keys(group.values ?? {}).length,
      }))
      .filter(({ count }) => count > 0);
  }
}
