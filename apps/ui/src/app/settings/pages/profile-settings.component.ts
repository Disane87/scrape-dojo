import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { User } from '../../auth/models';
import { AuthService } from '../../auth/services/auth.service';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  FormFieldComponent,
  InputComponent,
} from '../../components/shared';

@Component({
  selector: 'app-profile-settings',
  standalone: true,
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    TranslocoModule,
  ],
  template: `
    @if (success()) {
      <app-alert variant="success" class="block mb-4">{{
        success()
      }}</app-alert>
    }
    @if (error()) {
      <app-alert class="block mb-4">{{ error() }}</app-alert>
    }

    <form (ngSubmit)="save()" class="space-y-4">
      <app-form-field
        [label]="'settings.profile.email' | transloco"
        [hint]="'settings.profile.email_readonly' | transloco"
      >
        <app-input
          type="email"
          name="email"
          [disabled]="true"
          [ngModel]="profile()?.email"
        />
      </app-form-field>
      <app-form-field [label]="'settings.profile.username' | transloco">
        <app-input
          name="username"
          autocomplete="username"
          [(ngModel)]="username"
        />
      </app-form-field>
      <app-form-field [label]="'settings.profile.display_name' | transloco">
        <app-input
          name="displayName"
          autocomplete="name"
          [(ngModel)]="displayName"
        />
      </app-form-field>

      @if (profile(); as p) {
        <dl class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt class="text-dojo-text-muted mb-1">
              {{ 'settings.profile.role' | transloco }}
            </dt>
            <dd>
              <app-badge
                [variant]="p.role === 'admin' ? 'accent' : 'default'"
                [icon]="p.role === 'admin' ? 'Crown' : 'User'"
                >{{ p.role }}</app-badge
              >
            </dd>
          </div>
          <div>
            <dt class="text-dojo-text-muted mb-1">
              {{ 'settings.profile.provider' | transloco }}
            </dt>
            <dd>
              <app-badge
                [icon]="p.provider === 'oidc' ? 'CloudCog' : 'KeyRound'"
                >{{
                  p.provider === 'oidc'
                    ? 'SSO / OIDC'
                    : ('settings.profile.provider_local' | transloco)
                }}</app-badge
              >
            </dd>
          </div>
        </dl>
      }

      <app-button
        class="block"
        type="submit"
        variant="primary"
        icon="Save"
        [loading]="saving()"
        [disabled]="!profile()"
        >{{ 'settings.profile.save' | transloco }}</app-button
      >
    </form>
  `,
})
export class ProfileSettingsComponent implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private transloco = inject(TranslocoService);

  profile = signal<User | null>(null);
  username = signal('');
  displayName = signal('');
  saving = signal(false);
  success = signal('');
  error = signal('');

  ngOnInit(): void {
    this.http.get<User>('/api/users/me/profile').subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.username.set(profile.username || '');
        this.displayName.set(profile.displayName || '');
      },
      error: (err) => this.fail(err, 'settings.profile.load_error'),
    });
  }

  save(): void {
    this.saving.set(true);
    this.success.set('');
    this.error.set('');

    this.http
      .put('/api/users/me/profile', {
        username: this.username() || null,
        displayName: this.displayName() || null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.success.set(
            this.transloco.translate('settings.profile.save_success'),
          );
          // Reload user profile in auth service
          this.authService.loadUserProfile().subscribe();
        },
        error: (err) => this.fail(err, 'settings.profile.save_error'),
      });
  }

  private fail(err: any, fallbackKey: string): void {
    this.saving.set(false);
    this.error.set(
      err?.error?.message || this.transloco.translate(fallbackKey),
    );
  }
}
