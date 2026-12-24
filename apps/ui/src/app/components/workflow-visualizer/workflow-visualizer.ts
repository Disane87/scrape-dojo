import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  input,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Scrape, ScrapeAction } from '@scrape-dojo/shared';
import { TranslocoModule } from '@jsverse/transloco';
import { ActionIconComponent } from '../action-icon/action-icon.component';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  IconButtonComponent,
} from '../shared';
import 'iconify-icon';

interface VisualNode {
  id: string;
  name: string;
  type: string;
  params: Array<{ key: string; value: string }>;
  children: VisualNode[];
}

@Component({
  selector: 'app-workflow-visualizer',
  standalone: true,
  imports: [
    ActionIconComponent,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    IconButtonComponent,
    NgTemplateOutlet,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './workflow-visualizer.html',
  host: { class: 'block h-full' },
})
export class WorkflowVisualizerComponent {
  definition = input<Scrape | null | undefined>();

  /** IDs der zugeklappten Knoten */
  collapsed = signal<string[]>([]);

  nodes = computed<VisualNode[]>(() =>
    (this.definition()?.steps ?? []).map((step, i) => ({
      id: `${i}`,
      name: step.name || `Step ${i + 1}`,
      type: 'step',
      params: [],
      children: this.toNodes(step.actions, `${i}`),
    })),
  );

  toggle(id: string): void {
    this.collapsed.update((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
    );
  }

  collapseAll(): void {
    this.collapsed.set(this.nodes().map((step) => step.id));
  }

  private toNodes(actions: ScrapeAction[], parent: string): VisualNode[] {
    return actions.map((action, i) => {
      const id = `${parent}-${i}`;
      const { actions: nested, ...params } = (action.params ?? {}) as Record<
        string,
        unknown
      >;
      return {
        id,
        name: action.name || action.action,
        type: action.action,
        params: Object.entries(params).map(([key, value]) => ({
          key,
          value: typeof value === 'string' ? value : JSON.stringify(value),
        })),
        children: Array.isArray(nested) ? this.toNodes(nested, id) : [],
      };
    });
  }
}
