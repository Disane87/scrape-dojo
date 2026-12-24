import { NgTemplateOutlet } from '@angular/common';
import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { WorkflowAction } from '@scrape-dojo/shared';
import { IconButtonComponent, StatusIconComponent } from '../components/shared';
import { ActionMetadataService } from '../services/action-metadata.service';
import { ActionTextService } from '../services/action-text.service';
import { toIconify } from '../utils/icon.utils';
import { WorkflowEditorStore } from './workflow-editor.store';
import { Path, samePath } from './workflow-tree';
import 'iconify-icon';

/** Parameter, die auf einen Blick zeigen, was ein Knoten tut */
const SUMMARY = [
  'url',
  'selector',
  'elementKey',
  'expression',
  'condition',
  'key',
  'message',
  'title',
  'time',
  'path',
];
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 1.5;

/**
 * Zeichenfläche. Die Reihenfolge der Aktionen legt die Anordnung fest, deshalb
 * ordnet das Layout des Browsers die Knoten an und nicht der Benutzer.
 */
@Component({
  selector: 'app-workflow-canvas',
  imports: [
    IconButtonComponent,
    NgTemplateOutlet,
    StatusIconComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './workflow-canvas.html',
  styleUrl: './workflow-canvas.scss',
  host: { class: 'relative block min-w-0' },
})
export class WorkflowCanvasComponent {
  protected editor = inject(WorkflowEditorStore);
  protected metadata = inject(ActionMetadataService);
  protected texts = inject(ActionTextService);
  protected readonly toIconify = toIconify;
  protected readonly samePath = samePath;

  private viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private content = viewChild.required<ElementRef<HTMLElement>>('content');
  protected zoom = signal(1);
  protected panning = signal(false);

  protected triggers = computed(() =>
    (this.editor.draft()?.metadata?.triggers ?? []).filter(
      (trigger) => trigger.enabled !== false,
    ),
  );

  constructor() {
    afterNextRender(() => this.fit());
  }

  protected icon(type: string): string {
    return toIconify(this.metadata.getMetadata(type).icon);
  }

  protected children(action: WorkflowAction): WorkflowAction[] {
    return (action.params?.['actions'] as WorkflowAction[]) ?? [];
  }

  protected isContainer(action: WorkflowAction): boolean {
    return this.metadata
      .getMetadata(action.action)
      .params.some((param) => param.type === 'actions');
  }

  protected summary(action: WorkflowAction): string {
    const key = SUMMARY.find((name) => action.params?.[name]);
    return key ? `${action.params![key]}` : '';
  }

  /** Schwerstes Problem an diesem Knoten, ohne die Aktionen darin */
  protected severity(path: Path): 'error' | 'warning' | null {
    const own = this.editor
      .issues()
      .filter(
        (issue) =>
          samePath(issue.path.slice(0, path.length), path) &&
          !issue.path.slice(path.length).includes('actions'),
      );
    if (own.length === 0) return null;
    return own.some((issue) => issue.severity === 'error')
      ? 'error'
      : 'warning';
  }

  protected isInsertion(list: Path, index: number): boolean {
    const insertion = this.editor.insertion();
    return insertion?.index === index && samePath(insertion.list, list);
  }

  // ---------- Ziehen und Ablegen ----------

  protected dragStart(event: DragEvent, path: Path): void {
    event.stopPropagation();
    // Firefox zieht nur mit Daten
    event.dataTransfer?.setData('text/plain', path.join('.'));
    this.editor.dragged.set({ path });
  }

  protected dragOver(event: DragEvent): void {
    if (this.editor.dragged()) event.preventDefault();
  }

  protected drop(event: DragEvent, list: Path, index: number): void {
    event.preventDefault();
    this.editor.drop(list, index);
  }

  // ---------- Tastatur ----------

  protected onNodeKey(event: KeyboardEvent, path: Path): void {
    if (!this.editor.canEdit()) return;
    const actions: Record<string, () => void> = {
      Delete: () => this.editor.remove(path),
      ...(event.altKey && {
        ArrowLeft: () => this.editor.shift(path, -1),
        ArrowRight: () => this.editor.shift(path, 1),
      }),
      ...((event.ctrlKey || event.metaKey) && {
        d: () => this.editor.duplicate(path),
      }),
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    event.stopPropagation();
    actions[event.key]();
  }

  // ---------- Verschieben und Zoomen ----------

  protected startPan(event: PointerEvent): void {
    // Auf Touchscreens verschiebt der Browser selbst
    const target = event.target as HTMLElement;
    if (event.pointerType === 'touch' || target.closest('button')) return;
    this.viewport().nativeElement.setPointerCapture(event.pointerId);
    this.panning.set(true);
  }

  protected pan(event: PointerEvent): void {
    if (!this.panning()) return;
    this.viewport().nativeElement.scrollBy(-event.movementX, -event.movementY);
  }

  protected onWheel(event: WheelEvent): void {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    this.zoomTo(this.zoom() * Math.exp(-event.deltaY / 400), event);
  }

  /** Der Punkt unter dem Mauszeiger bleibt an seinem Platz */
  protected zoomTo(zoom: number, at?: { clientX: number; clientY: number }) {
    const viewport = this.viewport().nativeElement;
    const box = viewport.getBoundingClientRect();
    const x = at ? at.clientX - box.left : box.width / 2;
    const y = at ? at.clientY - box.top : box.height / 2;
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
    const ratio = next / this.zoom();
    const left = (viewport.scrollLeft + x) * ratio - x;
    const top = (viewport.scrollTop + y) * ratio - y;
    this.zoom.set(next);
    this.content().nativeElement.style.setProperty('zoom', `${next}`);
    viewport.scrollTo(left, top);
  }

  protected fit(): void {
    const viewport = this.viewport().nativeElement;
    const { width, height } =
      this.content().nativeElement.getBoundingClientRect();
    const zoom = Math.min(
      1,
      (viewport.clientWidth * this.zoom()) / width,
      (viewport.clientHeight * this.zoom()) / height,
    );
    // Kleiner wäre nichts mehr lesbar, dann lieber oben links beginnen
    this.zoomTo(Math.max(0.75, zoom));
    viewport.scrollTo(0, 0);
  }
}
