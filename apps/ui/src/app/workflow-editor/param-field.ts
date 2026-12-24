import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { ActionParam } from '@scrape-dojo/shared';
import {
  FormFieldComponent,
  IconButtonComponent,
  InputComponent,
  SelectComponent,
  TextareaComponent,
  ToggleComponent,
} from '../components/shared';
import { ActionTextService } from '../services/action-text.service';
import { AvailableData } from './workflow-tree';
import 'iconify-icon';

const MULTILINE = ['text', 'expression', 'object', 'any', 'list'];

const toText = (value: unknown): string =>
  value === undefined || value === null
    ? ''
    : typeof value === 'object'
      ? JSON.stringify(value, null, 2)
      : `${value}`;

function parseJson(text: string): unknown {
  try {
    const value = JSON.parse(text);
    return typeof value === 'object' ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Eingabe für einen Parameter; jeder Wert darf auch ein Ausdruck sein */
@Component({
  selector: 'app-param-field',
  imports: [
    FormFieldComponent,
    FormsModule,
    IconButtonComponent,
    InputComponent,
    SelectComponent,
    TextareaComponent,
    ToggleComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './param-field.html',
  host: { class: 'block' },
})
export class ParamFieldComponent {
  protected texts = inject(ActionTextService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Aktion, zu der der Parameter gehört */
  action = input.required<string>();
  param = input.required<ActionParam>();
  value = input<unknown>();
  data = input<AvailableData[]>([]);
  /** Ergebnisse des letzten Laufs nach Name */
  results = input<ReadonlyMap<string, unknown>>(new Map());
  error = input<string>();
  disabled = input(false);

  valueChange = output<unknown>();

  protected text = signal('');
  protected invalidJson = signal(false);
  protected pickerOpen = signal(false);
  private expressionMode = signal(false);
  private emitted: unknown = Symbol();

  protected label = computed(() =>
    this.texts.label(this.action(), this.param()),
  );
  protected hint = computed(() => this.texts.hint(this.action(), this.param()));
  protected placeholder = computed(
    () => this.param().placeholder ?? toText(this.param().default),
  );
  protected multiline = computed(
    () =>
      MULTILINE.includes(this.param().type) ||
      this.text().includes('\n') ||
      this.text().length > 60,
  );
  protected mono = computed(
    () => !['string', 'text', 'number'].includes(this.param().type),
  );

  /** Schalter und Auswahl zeigen bei einem Ausdruck ein Textfeld */
  protected isFixed = computed(() => {
    const { type, options } = this.param();
    if (type !== 'boolean' && type !== 'select') return false;
    const value = this.value();
    const known =
      value === undefined ||
      (type === 'boolean'
        ? typeof value === 'boolean'
        : !`${value}`.includes('{{') || !!options?.includes(`${value}`));
    return known && !this.expressionMode();
  });

  protected options = computed(() => {
    const { type, options, required } = this.param();
    if (type === 'select') {
      return [
        {
          value: '',
          label: `${toText(this.param().default)}`,
        },
        ...(options ?? [])
          .filter((option) => option !== this.param().default)
          .map((value) => ({ value, label: value })),
      ];
    }
    const names = this.resultNames();
    const current = toText(this.value());
    if (current && !names.includes(current)) names.push(current);
    return [
      ...(required ? [] : [{ value: '', label: '–' }]),
      ...names.map((value) => ({ value, label: value })),
    ];
  });

  protected resultNames = computed(() => [
    ...new Set(
      this.data()
        .filter(({ source }) => source === 'result')
        .map(({ name }) => name),
    ),
  ]);

  protected pickable = computed(() => {
    const { type, name } = this.param();
    if (type === 'result' || type === 'results' || this.isFixed()) return [];
    return name === 'element'
      ? this.data().filter(
          (d) =>
            (d.source === 'loop' && d.name.endsWith('.value')) ||
            d.action === 'get',
        )
      : this.data();
  });

  constructor() {
    effect(() => {
      const value = this.value();
      if (value === this.emitted) return;
      this.text.set(toText(value));
      this.invalidJson.set(false);
    });
  }

  protected emit(value: unknown): void {
    this.emitted = value;
    this.valueChange.emit(value);
  }

  protected setText(text: string): void {
    this.text.set(text);
    this.invalidJson.set(false);
    if (text === '') return this.emit(undefined);
    switch (this.param().type) {
      case 'number':
        return this.emit(Number.isFinite(+text) ? +text : text);
      case 'object':
      case 'list': {
        const parsed = parseJson(text);
        if (parsed === undefined && !text.includes('{{')) {
          this.invalidJson.set(true);
          return;
        }
        return this.emit(parsed ?? text);
      }
      case 'any':
        return this.emit(parseJson(text) ?? text);
      default:
        return this.emit(text);
    }
  }

  protected setMode(expression: boolean): void {
    this.expressionMode.set(expression);
    this.text.set('');
    this.emit(undefined);
  }

  protected toggleResult(name: string, on: boolean): void {
    const names = [this.value() ?? []].flat() as string[];
    const next = on ? [...names, name] : names.filter((n) => n !== name);
    this.emit(next.length ? next : undefined);
  }

  protected includes(name: string): boolean {
    return [this.value() ?? []].flat().includes(name);
  }

  /** Setzt den Ausdruck an der Schreibmarke ein */
  protected insert(item: AvailableData): void {
    this.pickerOpen.set(false);
    const { type, name } = this.param();
    if (name === 'element') {
      // $loopItem meint immer die innerste Schleife
      const innermost = this.pickable()
        .filter((d) => d.source === 'loop')
        .at(-1);
      this.setText(
        item.source !== 'loop'
          ? item.name
          : item === innermost
            ? '$loopItem'
            : item.expression,
      );
      return;
    }
    const field = this.host.querySelector<HTMLInputElement>('input, textarea');
    const text = this.text();
    const start = field?.selectionStart ?? text.length;
    const end = field?.selectionEnd ?? start;
    const insertion =
      type === 'expression' ? item.expression : `{{${item.expression}}}`;
    this.setText(text.slice(0, start) + insertion + text.slice(end));
    field?.focus();
  }

  protected preview(item: AvailableData): string {
    if (item.source !== 'result') return '';
    return toText(this.results().get(item.name)).slice(0, 80);
  }
}
