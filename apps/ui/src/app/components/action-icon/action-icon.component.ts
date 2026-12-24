import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  inject,
  input,
} from '@angular/core';
import { ActionMetadataService } from '../../services/action-metadata.service';
import { toIconify } from '../../utils/icon.utils';
import 'iconify-icon';

/** Symbol einer Action; Icon, Farbe und Beschreibung kommen aus den API-Metadaten */
@Component({
  selector: 'app-action-icon',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'inline-flex shrink-0' },
  template: `
    <span
      class="inline-flex items-center justify-center w-7 h-7 rounded-md bg-current/15"
      [class]="'text-' + meta().color + '-500'"
      [title]="meta().description"
    >
      <iconify-icon [icon]="icon()" width="16" height="16"></iconify-icon>
    </span>
  `,
})
export class ActionIconComponent {
  private metadata = inject(ActionMetadataService);

  type = input.required<string>();

  meta = computed(() => this.metadata.getMetadata(this.type()));
  icon = computed(() => toIconify(this.meta().icon));
}
