import { Component, input } from '@angular/core';

/** Kopf jeder Seite; Knöpfe kommen als Inhalt */
@Component({
  selector: 'app-page-header',
  host: {
    class:
      'flex flex-wrap items-center gap-x-6 gap-y-3 px-4 md:px-8 pt-6 pb-4 shrink-0',
  },
  template: `
    <div class="flex-1 min-w-60">
      <h1 class="text-2xl font-semibold">{{ title() }}</h1>
      @if (description()) {
        <p class="text-sm text-dojo-text-muted mt-1">{{ description() }}</p>
      }
    </div>
    <div class="flex items-center gap-2"><ng-content /></div>
  `,
})
export class PageHeaderComponent {
  title = input.required<string>();
  description = input<string>();
}
