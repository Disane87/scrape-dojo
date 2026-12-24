import { Component, input, output } from '@angular/core';
import { AlertComponent } from '../../../components/shared';

/** Gemeinsamer Rahmen aller Seiten vor dem Login */
@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [AlertComponent],
  template: `
    <main
      class="h-screen overflow-y-auto bg-dojo-bg text-dojo-text px-4 py-8 flex"
    >
      <div
        class="m-auto w-full max-w-md bg-dojo-surface border border-dojo-border rounded-xl shadow-xl p-8"
      >
        <img
          src="/logos/scrape-dojo-readme-logo.png"
          alt="Scrape Dojo"
          class="h-24 mx-auto mb-6"
        />
        <h1 class="text-center text-2xl font-semibold">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="text-center text-sm text-dojo-text-muted mt-1">
            {{ subtitle() }}
          </p>
        }
        @if (error()) {
          <app-alert
            class="block mt-6"
            [dismissible]="true"
            (dismissed)="errorDismissed.emit()"
            >{{ error() }}</app-alert
          >
        }
        <div class="mt-6"><ng-content /></div>
      </div>
    </main>
  `,
})
export class AuthShellComponent {
  title = input.required<string>();
  subtitle = input<string>();
  error = input<string | null>();
  errorDismissed = output<void>();
}
