import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import {
  ButtonComponent,
  FormFieldComponent,
  InputComponent,
  SectionLabelComponent,
  SpinnerComponent,
} from '../../../components/shared';
import { AuthShellComponent } from '../../components/auth-shell/auth-shell.component';
import { AuthService } from '../../services/auth.service';
import { MfaSetupResponse, TokenResponse } from '../../models';
import { timeout, catchError, finalize } from 'rxjs/operators';
import { EMPTY } from 'rxjs';
import { generateDeviceFingerprint } from '../../utils/device-fingerprint';

@Component({
  selector: 'app-mfa',
  standalone: true,
  imports: [
    AuthShellComponent,
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    SectionLabelComponent,
    SpinnerComponent,
    TranslocoModule,
  ],
  template: `
    <app-auth-shell
      [title]="
        (setupRequired ? 'auth.mfa.title_setup' : 'auth.mfa.title_verify')
          | transloco
      "
      [subtitle]="
        (setupRequired ? 'auth.mfa.subtitle_setup' : 'auth.mfa.subtitle_verify')
          | transloco
      "
      [error]="errorMessage"
      (errorDismissed)="errorMessage = ''"
    >
      @if (setupRequired) {
        @if (qrCodeDataUrl) {
          <img
            [src]="qrCodeDataUrl"
            alt="MFA QR"
            class="w-48 h-48 mx-auto mb-4 bg-white p-2 rounded-md"
          />
        } @else if (isLoading) {
          <p
            class="flex items-center justify-center gap-2 py-6 text-sm text-dojo-text-muted"
          >
            <app-spinner size="sm" />
            {{ 'auth.mfa.loading_qr' | transloco }}
          </p>
        }
        @if (secret) {
          <div class="mb-4 text-center">
            <app-section-label>{{
              'auth.mfa.secret_label' | transloco
            }}</app-section-label>
            <code class="text-sm break-all">{{ secret }}</code>
          </div>
        }
      }

      @if (!setupRequired || qrCodeDataUrl || secret) {
        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <app-form-field [label]="'auth.mfa.code_label' | transloco">
            <app-input
              size="lg"
              name="code"
              placeholder="123456"
              autocomplete="one-time-code"
              inputmode="numeric"
              [mono]="true"
              [centered]="true"
              [disabled]="isLoading"
              [(ngModel)]="code"
              (valueChange)="errorMessage = ''"
            />
          </app-form-field>
          <app-button
            class="block"
            type="submit"
            variant="primary"
            size="lg"
            icon="Check"
            [fullWidth]="true"
            [loading]="isLoading"
            [disabled]="!isCodeValid()"
            >{{ 'auth.mfa.submit' | transloco }}</app-button
          >
        </form>
      }

      <app-button
        class="block mt-3"
        variant="ghost"
        [fullWidth]="true"
        (clicked)="backToLogin()"
        >{{ 'auth.mfa.back_to_login' | transloco }}</app-button
      >
    </app-auth-shell>
  `,
})
export class MfaComponent implements OnInit {
  private authService = inject(AuthService);
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private transloco = inject(TranslocoService);
  private cdr = inject(ChangeDetectorRef);

  mfaChallengeToken = '';
  setupRequired = false;
  returnUrl = '/';

  isLoading = false;
  errorMessage = '';

  qrCodeDataUrl = '';
  secret = '';

  code = '';

  constructor() {
    const params = this.route.snapshot.queryParams ?? {};

    this.mfaChallengeToken =
      params['mfa_challenge_token'] || params['mfaChallengeToken'] || '';
    this.setupRequired =
      params['mfa_setup_required'] === 'true' ||
      params['mfa_setup_required'] === '1' ||
      params['mfaSetupRequired'] === 'true' ||
      params['mfaSetupRequired'] === '1';

    this.returnUrl =
      params['returnUrl'] ||
      (params['return_url'] ? decodeURIComponent(params['return_url']) : '/') ||
      '/';

    if (!this.mfaChallengeToken) {
      this.errorMessage = this.transloco.translate(
        'auth.oidc_callback.invalid_response',
      );
    }
  }

  ngOnInit(): void {
    if (!this.mfaChallengeToken) {
      return;
    }

    if (this.setupRequired) {
      this.loadSetup();
    }
  }

  isCodeValid(): boolean {
    const normalized = (this.code || '').replace(/\s+/g, '');
    return normalized.length === 6 && /^\d{6}$/.test(normalized);
  }

  private loadSetup(): void {
    this.isLoading = true;
    this.errorMessage = '';
    // Ensure the loading indicator renders even if the HTTP callback runs outside Angular change detection.
    this.cdr.detectChanges();

    this.http
      .post<MfaSetupResponse>('/api/auth/mfa/setup', {
        mfaChallengeToken: this.mfaChallengeToken,
      })
      .pipe(
        timeout({ first: 15000 }),
        catchError((err) => {
          if (err?.name === 'TimeoutError') {
            this.errorMessage = this.transloco.translate(
              'auth.mfa.setup_failed',
            );
            return EMPTY;
          }

          this.errorMessage =
            err?.error?.message ||
            err?.message ||
            this.transloco.translate('auth.mfa.setup_failed');
          return EMPTY;
        }),
        finalize(() => {
          this.isLoading = false;
          // Ensure UI updates even when running outside Zone.
          Promise.resolve().then(() => this.cdr.detectChanges());
        }),
      )
      .subscribe({
        next: (resp) => {
          this.qrCodeDataUrl = resp?.qrCodeDataUrl ?? '';
          this.secret = resp?.secret ?? '';

          if (!this.qrCodeDataUrl && !this.secret) {
            this.errorMessage = this.transloco.translate(
              'auth.mfa.setup_failed',
            );
          }

          // Immediately reflect QR/secret in the view.
          this.cdr.detectChanges();
        },
      });
  }

  onSubmit(): void {
    if (!this.isCodeValid() || !this.mfaChallengeToken) return;

    const normalized = (this.code || '').replace(/\s+/g, '');

    this.isLoading = true;
    this.errorMessage = '';

    this.http
      .post<TokenResponse>('/api/auth/mfa/complete', {
        mfaChallengeToken: this.mfaChallengeToken,
        code: normalized,
        deviceFingerprint: generateDeviceFingerprint(),
      })
      .subscribe({
        next: (tokens) => {
          this.authService.storeTokens(tokens);
          this.authService.loadUserProfile().subscribe({
            next: () => {
              this.isLoading = false;
              this.router.navigateByUrl(this.returnUrl);
            },
            error: () => {
              this.isLoading = false;
              this.router.navigateByUrl(this.returnUrl);
            },
          });
        },
        error: (err) => {
          const message = err?.error?.message || err?.message;

          // If the backend says setup is required, switch to setup mode and load the QR.
          if (
            typeof message === 'string' &&
            message.toLowerCase().includes('mfa setup required')
          ) {
            this.setupRequired = true;
            this.code = '';
            this.loadSetup();
            return;
          }

          this.errorMessage = this.getDetailedErrorMessage(err);
          this.isLoading = false;
          this.code = ''; // Clear the code on error
        },
      });
  }

  private getDetailedErrorMessage(err: any): string {
    const message = err?.error?.message || err?.message || '';
    const statusCode = err?.status;

    // Map specific error messages to user-friendly translations
    if (message.toLowerCase().includes('invalid mfa code')) {
      return this.transloco.translate('auth.mfa.error_invalid_code');
    }
    if (message.toLowerCase().includes('expired')) {
      return this.transloco.translate('auth.mfa.error_expired');
    }
    if (message.toLowerCase().includes('mfa setup required')) {
      return this.transloco.translate('auth.mfa.error_setup_required');
    }
    if (statusCode === 401) {
      return this.transloco.translate('auth.mfa.error_unauthorized');
    }
    if (statusCode === 429) {
      return this.transloco.translate('auth.mfa.error_rate_limit');
    }

    // Fallback to generic error message
    return message || this.transloco.translate('auth.mfa.verify_failed');
  }

  backToLogin(): void {
    this.router.navigate(['/login'], {
      queryParams: { returnUrl: this.returnUrl },
    });
  }
}
