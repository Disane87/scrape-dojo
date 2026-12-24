import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  input,
  signal,
} from '@angular/core';
import { RunActionItem } from '@scrape-dojo/shared';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { DurationPipe } from '../../pipes/duration.pipe';
import { ActionIconComponent } from '../action-icon/action-icon.component';
import {
  BadgeComponent,
  ProgressBarComponent,
  StatusIconComponent,
} from '../shared';
import 'iconify-icon';

/** Actions eines Steps; Loops zeigen ihre Durchläufe rekursiv */
@Component({
  selector: 'app-action-tree',
  standalone: true,
  imports: [
    ActionIconComponent,
    BadgeComponent,
    DurationPipe,
    ProgressBarComponent,
    StatusIconComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './action-tree.html',
})
export class ActionTreeComponent {
  private transloco = inject(TranslocoService);

  actions = input.required<RunActionItem[]>();
  /** Ergebnisse ohne Klick zeigen */
  openResults = input(false);

  /** Zeilen, die vom Standardzustand abweichen */
  private toggled = signal<ReadonlySet<string>>(new Set());

  isOpen(key: string, openByDefault: boolean): boolean {
    return this.toggled().has(key) !== openByDefault;
  }

  toggle(key: string): void {
    const next = new Set(this.toggled());
    if (!next.delete(key)) next.add(key);
    this.toggled.set(next);
  }

  isLoop(action: RunActionItem): boolean {
    return action.actionType === 'loop';
  }

  isActive(status: RunActionItem['status']): boolean {
    return status === 'running' || status === 'failed';
  }

  /** The API wraps what an action returned: `{ result: … }` */
  resultOf(action: RunActionItem): unknown {
    const value = action.result as { result?: unknown } | undefined;
    return typeof value === 'object' && value && 'result' in value
      ? value.result
      : value;
  }

  hasResult(action: RunActionItem): boolean {
    const value = this.resultOf(action);
    return (
      value !== undefined &&
      value !== null &&
      !(typeof value === 'object' && !Object.keys(value).length)
    );
  }

  asText(result: unknown): string {
    return typeof result === 'string'
      ? result
      : JSON.stringify(result, null, 2);
  }

  preview(result: unknown): string {
    if (Array.isArray(result)) {
      return this.transloco.translate('common.preview.array', {
        count: result.length,
      });
    }
    if (typeof result === 'object' && result !== null) {
      const keys = Object.keys(result);
      return this.transloco.translate('common.preview.object', {
        keys: keys.slice(0, 3).join(', ') + (keys.length > 3 ? '…' : ''),
      });
    }
    return String(result);
  }
}
