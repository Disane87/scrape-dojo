import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../auth/services/auth.service';
import { ApiKeysComponent } from '../../components/api-keys/api-keys';
import {
  AlertComponent,
  ButtonComponent,
  FormFieldComponent,
  InputComponent,
} from '../../components/shared';

@Component({
  selector: 'app-security-settings',
  standalone: true,
  imports: [
    AlertComponent,
    ApiKeysComponent,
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

    <h3 class="font-semibold mb-3">
      {{ 'settings.security.change_password' | transloco }}
    </h3>
    @if (isLocalAccount()) {
      <form (ngSubmit)="changePassword()" class="space-y-4">
        <app-form-field
          [label]="'settings.security.current_password' | transloco"
        >
          <app-input
            type="password"
            name="currentPassword"
            autocomplete="current-password"
            [(ngModel)]="currentPassword"
          />
        </app-form-field>
        <app-form-field
          [label]="'settings.security.new_password' | transloco"
          [error]="
            newPassword() && newPassword().length < 8
              ? ('settings.security.password_min_length' | transloco)
              : undefined
          "
        >
          <app-input
            type="password"
            name="newPassword"
            autocomplete="new-password"
            [(ngModel)]="newPassword"
          />
        </app-form-field>
        <app-form-field
          [label]="'settings.security.confirm_password' | transloco"
          [error]="
            confirmPassword() && newPassword() !== confirmPassword()
              ? ('settings.security.password_mismatch' | transloco)
              : undefined
          "
        >
          <app-input
            type="password"
            name="confirmPassword"
            autocomplete="new-password"
            [(ngModel)]="confirmPassword"
          />
        </app-form-field>
        <app-button
          class="block"
          type="submit"
          variant="primary"
          icon="LockKeyhole"
          [loading]="saving()"
          [disabled]="!isPasswordFormValid()"
          >{{ 'settings.security.update_password' | transloco }}</app-button
        >
      </form>
    } @else {
      <app-alert variant="info">{{
        'settings.security.password_change_local_only'
          | transloco: { provider: 'SSO / OIDC' }
      }}</app-alert>
    }

    <section class="mt-8 pt-6 border-t border-dojo-border">
      <h3 class="font-semibold">
        {{ 'settings.security.api_keys.title' | transloco }}
      </h3>
      <p class="text-sm text-dojo-text-muted mb-4">
        {{ 'settings.security.api_keys.subtitle' | transloco }}
      </p>

      <app-api-keys />
    </section>
  `,
})
export class SecuritySettingsComponent {
  private http = inject(HttpClient);
  private transloco = inject(TranslocoService);
  private authService = inject(AuthService);

  isLocalAccount = computed(() => this.authService.user()?.provider !== 'oidc');

  currentPassword = signal('');
  newPassword = signal('');
  confirmPassword = signal('');
  saving = signal(false);
  success = signal('');
  error = signal('');

  isPasswordFormValid(): boolean {
    return (
      this.currentPassword().length > 0 &&
      this.newPassword().length >= 8 &&
      this.newPassword() === this.confirmPassword()
    );
  }

  changePassword(): void {
    if (!this.isPasswordFormValid()) return;

    this.saving.set(true);
    this.resetMessages();
    this.http
      .put('/api/users/me/password', {
        currentPassword: this.currentPassword(),
        newPassword: this.newPassword(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.currentPassword.set('');
          this.newPassword.set('');
          this.confirmPassword.set('');
          this.success.set(
            this.transloco.translate('settings.security.password_changed'),
          );
        },
        error: (err) => {
          this.saving.set(false);
          this.fail(err, 'settings.security.password_error');
        },
      });
  }

  private resetMessages(): void {
    this.success.set('');
    this.error.set('');
  }

  private fail(err: any, fallbackKey: string): void {
    this.error.set(
      err?.error?.message || this.transloco.translate(fallbackKey),
    );
  }
}
