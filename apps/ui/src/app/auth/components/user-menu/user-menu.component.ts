import {
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import {
  IconButtonComponent,
  SelectComponent,
  ToggleComponent,
} from '../../../components/shared';
import { LanguageService } from '../../../services/language.service';
import { NotificationService } from '../../../services/notification.service';
import { ThemeService } from '../../../services/theme.service';
import { AuthService } from '../../services/auth.service';
import 'iconify-icon';

const ENTRY =
  'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-left hover:bg-dojo-surface-2 transition-colors';

/** Einstellungen und Links; ohne Anmeldung fehlen nur Konto und Abmelden. */
@Component({
  selector: 'app-user-menu',
  standalone: true,
  imports: [
    FormsModule,
    IconButtonComponent,
    SelectComponent,
    ToggleComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <details #menu class="relative">
      <summary
        class="list-none cursor-pointer select-none rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-dojo-accent"
        [attr.aria-label]="'common.user_menu' | transloco"
      >
        @if (auth.user()?.avatarUrl; as avatar) {
          <img class="size-8 rounded-full object-cover" alt="" [src]="avatar" />
        } @else {
          <span
            class="size-8 rounded-full bg-dojo-accent-muted text-white flex items-center justify-center font-semibold text-sm"
          >
            @if (auth.user()) {
              {{ initials() }}
            } @else {
              <iconify-icon icon="lucide:menu"></iconify-icon>
            }
          </span>
        }
      </summary>

      <div
        class="absolute bottom-full right-0 md:right-auto md:left-0 mb-2 w-72 rounded-lg bg-dojo-surface border border-dojo-border shadow-xl p-2 z-50"
      >
        @if (auth.user(); as user) {
          <div class="px-3 py-2 border-b border-dojo-border mb-1">
            <div class="font-medium truncate">{{ auth.displayName() }}</div>
            <div class="text-sm text-dojo-text-muted truncate">
              {{ user.email }}
            </div>
          </div>
        }

        <div class="flex items-center justify-between gap-3 px-3 py-2 text-sm">
          {{ 'language.select' | transloco }}
          <app-select
            size="sm"
            [ariaLabel]="'language.select' | transloco"
            [options]="languages"
            [ngModel]="language()"
            (ngModelChange)="setLanguage($event)"
          />
        </div>
        <div class="flex items-center justify-between gap-3 px-3 py-2 text-sm">
          {{ 'common.theme' | transloco }}
          <span class="flex gap-1">
            @for (theme of themes; track theme.id) {
              <app-icon-button
                size="sm"
                [icon]="theme.icon"
                [active]="themeService.theme() === theme.id"
                [title]="'common.theme_' + theme.id | transloco"
                (click)="themeService.setTheme(theme.id)"
              />
            }
          </span>
        </div>
        @if (notifications.isSupported()) {
          <div
            class="flex items-center justify-between gap-3 px-3 py-2 text-sm"
          >
            {{ 'common.notifications' | transloco }}
            <app-toggle
              color="orange"
              [label]="'common.notifications' | transloco"
              [checked]="notificationsEnabled()"
              (changed)="setNotifications($event)"
            />
          </div>
        }

        <div class="border-t border-dojo-border my-1"></div>
        @for (dialog of dialogs(); track dialog.route) {
          <button
            type="button"
            [class]="entryClass"
            (click)="open(dialog.route)"
          >
            <iconify-icon
              class="text-dojo-text-muted"
              [icon]="dialog.icon"
            ></iconify-icon>
            {{ dialog.label | transloco }}
          </button>
        }
        @for (link of links(); track link.href) {
          <a
            target="_blank"
            rel="noopener noreferrer"
            [class]="entryClass"
            [href]="link.href"
            (click)="close()"
          >
            <iconify-icon
              class="text-dojo-text-muted"
              [icon]="link.icon"
            ></iconify-icon>
            {{ link.label | transloco }}
          </a>
        }

        @if (auth.user()) {
          <div class="border-t border-dojo-border my-1"></div>
          <button
            type="button"
            class="text-dojo-danger"
            [class]="entryClass"
            (click)="logout()"
          >
            <iconify-icon icon="lucide:log-out"></iconify-icon>
            {{ 'auth.menu.logout' | transloco }}
          </button>
        }
      </div>
    </details>
  `,
})
export class UserMenuComponent {
  protected auth = inject(AuthService);
  protected themeService = inject(ThemeService);
  protected notifications = inject(NotificationService);
  private languageService = inject(LanguageService);
  private router = inject(Router);
  private host = inject(ElementRef);
  private menu = viewChild.required<ElementRef<HTMLDetailsElement>>('menu');

  protected readonly entryClass = ENTRY;
  protected readonly languages = [
    { value: 'de', label: 'Deutsch' },
    { value: 'en', label: 'English' },
  ];
  protected readonly themes = [
    { id: 'light', icon: 'Sun' },
    { id: 'dark', icon: 'Moon' },
    { id: 'system', icon: 'Monitor' },
  ] as const;
  protected dialogs = computed(() => [
    ...(this.auth.user()
      ? [
          {
            route: 'settings-modal',
            icon: 'lucide:settings',
            label: 'auth.menu.settings',
          },
        ]
      : []),
    { route: 'status', icon: 'lucide:activity', label: 'common.status' },
    { route: 'api-docs', icon: 'lucide:braces', label: 'common.api_docs' },
    {
      route: 'changelog',
      icon: 'lucide:file-text',
      label: 'common.changelog',
    },
  ]);
  protected language = signal(this.languageService.getLanguage());
  protected links = computed(() => {
    this.language();
    return [
      {
        href: this.languageService.docsUrl(),
        icon: 'lucide:book-open',
        label: 'common.docs',
      },
      {
        href: 'https://github.com/disane87/scrape-dojo',
        icon: 'lucide:github',
        label: 'common.github',
      },
    ];
  });
  protected notificationsEnabled = signal(this.notifications.isEnabled());

  protected initials = computed(() => {
    const parts = this.auth.displayName().split(/[\s@.]+/);
    return parts
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  });

  protected setLanguage(language: string): void {
    this.languageService.setLanguage(language);
    this.language.set(language);
  }

  protected setNotifications(enabled: boolean): void {
    this.notificationsEnabled.set(enabled);
    this.notifications.setEnabled(enabled);
    if (enabled) this.notifications.requestPermission();
  }

  protected open(route: string): void {
    this.close();
    this.router.navigate([{ outlets: { modal: [route] } }], {
      queryParamsHandling: 'preserve',
    });
  }

  protected logout(): void {
    this.close();
    this.auth.logout();
  }

  protected close(): void {
    this.menu().nativeElement.open = false;
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget): void {
    if (!this.host.nativeElement.contains(target as Node)) this.close();
  }

  @HostListener('keydown.escape')
  protected onEscape(): void {
    this.close();
  }
}
