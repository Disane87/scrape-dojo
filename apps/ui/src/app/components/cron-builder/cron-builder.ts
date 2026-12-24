import { Component, computed, inject, model, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import {
  ButtonComponent,
  FormFieldComponent,
  InputComponent,
  SelectComponent,
  TabComponent,
  TabsComponent,
} from '../shared';

export type ScheduleType =
  | 'every_minute'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'custom';

const isNumber = (part: string) => /^\d+$/.test(part);

/** Welcher einfache Zeitplan steckt in dem Ausdruck? */
export function scheduleType(expression: string): ScheduleType {
  const [min, hour, dom, month, dow] = expression.trim().split(/\s+/);
  if (month !== '*') return 'custom';
  if ([min, hour, dom, dow].every((p) => p === '*')) return 'every_minute';
  if (!isNumber(min)) return 'custom';
  if (hour === '*') return dom === '*' && dow === '*' ? 'hourly' : 'custom';
  if (!isNumber(hour)) return 'custom';
  if (dom === '*' && dow === '*') return 'daily';
  if (dom === '*') return /^[\d,-]+$/.test(dow) ? 'weekly' : 'custom';
  return dow === '*' && isNumber(dom) ? 'monthly' : 'custom';
}

/** "1-3,5" → [1, 2, 3, 5]; die 7 steht in Cron ebenfalls für Sonntag */
export function parseDays(dow: string): number[] {
  const days = dow.split(',').flatMap((part) => {
    const [from, to = from] = part.split('-').map(Number);
    return Array.from({ length: to - from + 1 }, (_, i) => (from + i) % 7);
  });
  return [...new Set(days)].sort((a, b) => a - b);
}

const range = (from: number, to: number, label: (n: string) => string) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    value: `${from + i}`,
    label: label(`${from + i}`.padStart(2, '0')),
  }));

@Component({
  selector: 'app-cron-builder',
  standalone: true,
  imports: [
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    SelectComponent,
    TabComponent,
    TabsComponent,
    TranslocoModule,
  ],
  templateUrl: './cron-builder.html',
})
export class CronBuilderComponent {
  private transloco = inject(TranslocoService);
  private lang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  expression = model.required<string>();

  protected mode = signal('simple');
  private parts = computed(() => {
    const parts = this.expression().trim().split(/\s+/);
    return Array.from({ length: 5 }, (_, i) => parts[i] || '*');
  });
  protected type = computed(() => scheduleType(this.parts().join(' ')));
  protected selectedDays = computed(() => parseDays(this.part(4)));

  protected readonly presets = [
    { key: 'every_minute', expression: '* * * * *' },
    { key: 'hourly', expression: '0 * * * *' },
    { key: 'daily_9', expression: '0 9 * * *' },
    { key: 'daily_18', expression: '0 18 * * *' },
    { key: 'workdays_9', expression: '0 9 * * 1-5' },
    { key: 'weekly', expression: '0 9 * * 1' },
    { key: 'monthly', expression: '0 9 1 * *' },
  ];
  protected readonly fields = [
    { key: 'minute', range: '0-59' },
    { key: 'hour', range: '0-23' },
    { key: 'day_of_month', range: '1-31' },
    { key: 'month', range: '1-12' },
    { key: 'day_of_week', range: '0-6' },
  ];
  protected readonly hours = range(0, 23, (n) => `${n}:00`);
  protected readonly minutes = range(0, 59, (n) => `:${n}`);
  protected readonly days = range(1, 31, (n) => `${Number(n)}.`);

  /** Montag zuerst, Namen kommen vom Browser */
  protected weekdays = computed(() =>
    [1, 2, 3, 4, 5, 6, 0].map((value) => ({
      value,
      short: this.dayName(value, 'short'),
      long: this.dayName(value, 'long'),
    })),
  );

  protected description = computed(() => {
    this.lang();
    const [min, hour, dom, , dow] = this.parts();
    const type = this.type();
    const time = `${hour.padStart(2, '0')}:${min.padStart(2, '0')}`;
    const days =
      type === 'weekly'
        ? parseDays(dow)
            .map((day) => this.dayName(day, 'long'))
            .join(', ')
        : '';
    return this.transloco.translate(`cron.describe.${type}`, {
      time,
      days,
      minute: min,
      day: dom,
    });
  });

  protected part(index: number): string {
    return this.parts()[index];
  }

  protected setPart(index: number, value: string): void {
    // Ein Leerzeichen im Feld würde alle folgenden Felder verschieben
    const part = `${value}`.replace(/\s/g, '') || '*';
    this.expression.set(
      this.parts()
        .map((old, i) => (i === index ? part : old))
        .join(' '),
    );
  }

  protected setType(type: ScheduleType): void {
    if (type === 'custom') {
      this.mode.set('advanced');
      return;
    }
    const keep = (index: number, fallback: string) =>
      isNumber(this.part(index)) ? this.part(index) : fallback;
    const time = `${keep(0, '0')} ${keep(1, '9')}`;
    const expressions: Record<Exclude<ScheduleType, 'custom'>, string> = {
      every_minute: '* * * * *',
      hourly: `${keep(0, '0')} * * * *`,
      daily: `${time} * * *`,
      weekly: `${time} * * 1-5`,
      monthly: `${time} ${keep(2, '1')} * *`,
    };
    this.expression.set(expressions[type]);
  }

  protected toggleDay(day: number): void {
    const days = this.selectedDays();
    const next = days.includes(day)
      ? days.filter((d) => d !== day)
      : [...days, day].sort((a, b) => a - b);
    // Ohne Tag wäre es kein wöchentlicher Plan mehr
    if (next.length > 0) this.setPart(4, next.join(','));
  }

  private dayName(day: number, weekday: 'short' | 'long'): string {
    // Der 1.1.2023 war ein Sonntag
    return new Date(2023, 0, 1 + day).toLocaleDateString(this.lang(), {
      weekday,
    });
  }
}
