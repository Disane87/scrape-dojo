import {
  Component,
  computed,
  input,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { toIconify } from '../../../utils/icon.utils';
import 'iconify-icon';

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'accent';
export type BadgeSize = 'xs' | 'sm' | 'md';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './badge.html',
})
export class BadgeComponent {
  protected readonly toIconify = toIconify;

  /** Badge variant/color */
  variant = input<BadgeVariant>('default');

  /** Badge size */
  size = input<BadgeSize>('sm');

  /** Show a dot indicator */
  dot = input<boolean>(false);

  /** Animate the dot (pulse) */
  pulse = input<boolean>(false);

  /** Lucide icon name */
  icon = input<string>();

  /** Use outline style instead of filled */
  outline = input<boolean>(false);

  /** Use pill (rounded-full) style */
  pill = input<boolean>(false);

  /** Use monospace font */
  mono = input<boolean>(false);

  badgeClasses = computed(() => {
    const base = 'inline-flex items-center gap-1 font-medium';

    const sizes: Record<BadgeSize, string> = {
      xs: 'px-1.5 py-0.5 text-[10px]',
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-1 text-sm',
    };

    const filledVariants: Record<BadgeVariant, string> = {
      default: 'bg-dojo-surface-2 text-dojo-text-muted',
      success:
        'bg-dojo-success-strong/20 text-dojo-success border border-dojo-success-strong/30',
      warning:
        'bg-dojo-warning/20 text-dojo-warning border border-dojo-warning/30',
      danger: 'bg-dojo-danger/20 text-dojo-danger border border-dojo-danger/30',
      info: 'bg-dojo-info/20 text-dojo-info border border-dojo-info/30',
      purple: 'bg-dojo-purple/20 text-dojo-purple border border-dojo-purple/30',
      accent: 'bg-dojo-surface-2 text-dojo-accent',
    };

    const outlineVariants: Record<BadgeVariant, string> = {
      default: 'border border-dojo-border text-dojo-text-muted',
      success: 'border border-dojo-success-strong/50 text-dojo-success',
      warning: 'border border-dojo-warning-strong/50 text-dojo-warning',
      danger: 'border border-dojo-danger/50 text-dojo-danger',
      info: 'border border-dojo-info/50 text-dojo-info',
      purple: 'border border-dojo-purple/50 text-dojo-purple',
      accent: 'border border-dojo-accent/50 text-dojo-accent',
    };

    const variants = this.outline() ? outlineVariants : filledVariants;
    const rounded = this.pill() ? 'rounded-full' : 'rounded';
    const mono = this.mono() ? 'font-mono' : '';

    return `${base} ${sizes[this.size()]} ${variants[this.variant()]} ${rounded} ${mono}`;
  });

  dotClasses = computed(() => {
    const base = 'w-2 h-2 rounded-full';
    const pulse = this.pulse() ? 'animate-pulse' : '';

    const colors: Record<BadgeVariant, string> = {
      default: 'bg-dojo-text-muted',
      success: 'bg-dojo-success',
      warning: 'bg-dojo-warning',
      danger: 'bg-dojo-danger',
      info: 'bg-dojo-info',
      purple: 'bg-dojo-purple',
      accent: 'bg-dojo-accent',
    };

    return `${base} ${colors[this.variant()]} ${pulse}`;
  });
}
