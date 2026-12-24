import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  input,
} from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import 'iconify-icon';

export type RunStatus =
  | 'pending'
  | 'running'
  | 'success'
  | 'completed'
  | 'failed';

const LOOK: Record<string, { icon: string; classes: string }> = {
  pending: { icon: 'lucide:circle-dashed', classes: 'text-dojo-text-subtle' },
  running: {
    icon: 'lucide:loader-circle',
    classes: 'text-dojo-warning animate-spin',
  },
  success: { icon: 'lucide:circle-check', classes: 'text-dojo-success' },
  failed: { icon: 'lucide:circle-x', classes: 'text-dojo-danger' },
};

/** Einheitliche Statusanzeige für Runs, Steps, Actions und Loop-Durchläufe */
@Component({
  selector: 'app-status-icon',
  standalone: true,
  imports: [TranslocoModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'inline-flex shrink-0' },
  template: `
    <iconify-icon
      role="img"
      [icon]="LOOK[key()].icon"
      [class]="LOOK[key()].classes"
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.aria-label]="'status.' + key() | transloco"
      [title]="'status.' + key() | transloco"
    ></iconify-icon>
  `,
})
export class StatusIconComponent {
  protected readonly LOOK = LOOK;

  status = input.required<RunStatus>();
  size = input(16);

  key = computed(() =>
    this.status() === 'completed' ? 'success' : this.status(),
  );
}
