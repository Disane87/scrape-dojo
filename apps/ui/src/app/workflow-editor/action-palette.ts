import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { ActionCategory } from '@scrape-dojo/shared';
import { ActionIconComponent } from '../components/action-icon/action-icon.component';
import { InputComponent } from '../components/shared';
import { ActionTextService } from '../services/action-text.service';
import { WorkflowEditorStore } from './workflow-editor.store';

const CATEGORIES: ActionCategory[] = [
  'navigation',
  'interaction',
  'extraction',
  'flow',
  'data',
  'utility',
];

/** Auswahl der nächsten Aktion, zum Anklicken oder Ziehen */
@Component({
  selector: 'app-action-palette',
  imports: [ActionIconComponent, InputComponent, TranslocoModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block' },
  template: `
    <div *transloco="let t; prefix: 'editor'">
      <app-input
        type="search"
        icon="Search"
        [focused]="true"
        [placeholder]="t('search_action')"
        [ariaLabel]="t('search_action')"
        (valueChange)="search.set($event)"
        (keydown.enter)="addFirst()"
      />
      @for (group of groups(); track group.category) {
        @if (group.category) {
          <h3
            class="mt-5 mb-1 text-xs font-semibold uppercase tracking-wide text-dojo-text-muted"
          >
            {{ t('categories.' + group.category) }}
          </h3>
        }
        <ul class="mt-2">
          @for (action of group.actions; track action.name) {
            <li>
              <button
                type="button"
                draggable="true"
                class="w-full flex items-center gap-3 px-2 py-2 -mx-2 rounded-md text-left hover:bg-dojo-surface-2 focus-visible:outline-none focus-visible:ring-2 ring-dojo-accent transition-colors"
                (click)="add(action.name)"
                (dragstart)="drag($event, action.name)"
                (dragend)="editor.dragged.set(null)"
              >
                <app-action-icon [type]="action.name" />
                <span class="min-w-0">
                  <span class="block text-sm font-medium">{{
                    texts.title(action.name)
                  }}</span>
                  <span class="block text-xs text-dojo-text-muted">{{
                    texts.description(action.name)
                  }}</span>
                </span>
              </button>
            </li>
          }
        </ul>
      } @empty {
        <p class="py-8 text-center text-sm text-dojo-text-muted">
          {{ t('no_action') }}
        </p>
      }
    </div>
  `,
})
export class ActionPaletteComponent {
  protected editor = inject(WorkflowEditorStore);
  protected texts = inject(ActionTextService);
  protected search = signal('');

  protected groups = computed(() => {
    const search = this.search().trim().toLowerCase();
    const words = search.split(/\s+/);
    const actions = Object.values(this.editor.catalogue()).filter((action) => {
      const text =
        `${action.name} ${action.displayName} ${this.texts.title(action.name)} ${this.texts.description(action.name)}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
    if (search) {
      // Je genauer der Name passt, desto weiter oben; Enter nimmt den obersten
      const rank = (type: string) => {
        const title = this.texts.title(type).toLowerCase();
        return title === search ? 2 : Number(title.includes(search));
      };
      actions.sort((a, b) => rank(b.name) - rank(a.name));
      return actions.length ? [{ category: null, actions }] : [];
    }
    return CATEGORIES.map((category) => ({
      category,
      actions: actions.filter((action) => action.category === category),
    })).filter((group) => group.actions.length > 0);
  });

  protected add(type: string): void {
    const insertion = this.editor.insertion();
    if (insertion) this.editor.add(type, insertion.list, insertion.index);
  }

  protected addFirst(): void {
    const first = this.groups()[0]?.actions[0];
    if (first && this.search().trim()) this.add(first.name);
  }

  protected drag(event: DragEvent, action: string): void {
    event.dataTransfer?.setData('text/plain', action);
    this.editor.dragged.set({ action });
  }
}
