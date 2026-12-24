import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { ButtonComponent, SpinnerComponent } from '../../../components/shared';
import { AuthShellComponent } from '../../components/auth-shell/auth-shell.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-oidc-callback',
  standalone: true,
  imports: [
    AuthShellComponent,
    ButtonComponent,
    SpinnerComponent,
    TranslocoModule,
  ],
  template: `
    <app-auth-shell
      [title]="
        (errorMessage()
          ? 'auth.oidc_callback.failed_title'
          : 'auth.oidc_callback.processing_title'
        ) | transloco
      "
      [subtitle]="
        errorMessage()
          ? undefined
          : ('auth.oidc_callback.processing_subtitle' | transloco)
      "
      [error]="errorMessage()"
      (errorDismissed)="backToLogin()"
    >
      @if (isProcessing()) {
        <div class="flex justify-center"><app-spinner size="lg" /></div>
      } @else {
        <app-button
          variant="primary"
          size="lg"
          [fullWidth]="true"
          (clicked)="backToLogin()"
          >{{ 'auth.oidc_callback.back_to_login' | transloco }}</app-button
        >
      }
    </app-auth-shell>
  `,
})
export class OidcCallbackComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private transloco = inject(TranslocoService);

  isProcessing = signal(true);
  errorMessage = signal('');

  ngOnInit(): void {
    this.processCallback();
  }

  private processCallback(): void {
    // Get query parameters
    const params = this.route.snapshot.queryParams;
    const accessToken = params['access_token'];
    const refreshToken = params['refresh_token'];
    const expiresIn = params['expires_in'];
    const mfaChallengeToken = params['mfa_challenge_token'];
    const mfaSetupRequired = params['mfa_setup_required'];
    const error = params['auth_error'];

    if (error) {
      this.errorMessage.set(decodeURIComponent(error));
      this.isProcessing.set(false);
      return;
    }

    if (mfaChallengeToken) {
      const returnUrl = params['return_url']
        ? decodeURIComponent(params['return_url'])
        : '/';
      this.router.navigate(['/mfa'], {
        queryParams: {
          mfa_challenge_token: mfaChallengeToken,
          mfa_setup_required: mfaSetupRequired ?? '0',
          return_url: encodeURIComponent(returnUrl),
        },
      });
      return;
    }

    if (accessToken && refreshToken) {
      // Store tokens and load user profile
      const tokenResponse = {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresIn: parseInt(expiresIn || '900', 10),
      };

      // Store tokens in AuthService
      this.authService.storeTokens(tokenResponse);

      // Load user profile
      this.authService.loadUserProfile().subscribe({
        next: () => {
          // Get return URL from query parameter
          const returnUrl = params['return_url']
            ? decodeURIComponent(params['return_url'])
            : '/';
          this.router.navigateByUrl(returnUrl);
        },
        error: (err) => {
          console.error('Failed to load user profile:', err);
          this.errorMessage.set(
            this.transloco.translate('auth.oidc_callback.profile_load_failed'),
          );
          this.isProcessing.set(false);
        },
      });
    } else {
      this.errorMessage.set(
        this.transloco.translate('auth.oidc_callback.invalid_response'),
      );
      this.isProcessing.set(false);
    }
  }

  backToLogin(): void {
    this.router.navigate(['/login']);
  }
}
