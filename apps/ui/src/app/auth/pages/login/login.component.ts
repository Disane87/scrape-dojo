import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import {
  ButtonComponent,
  FormFieldComponent,
  InputComponent,
} from '../../../components/shared';
import { AuthShellComponent } from '../../components/auth-shell/auth-shell.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    AuthShellComponent,
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    RouterLink,
    TranslocoModule,
  ],
  template: `
    <app-auth-shell
      [title]="'auth.login.title' | transloco"
      [subtitle]="'auth.login.subtitle' | transloco"
      [error]="authService.error()"
      (errorDismissed)="authService.clearError()"
    >
      @if (authService.oidcConfig(); as config) {
        @if (config.allowLocalLogin) {
          <form (ngSubmit)="onSubmit()" class="space-y-4">
            <app-form-field [label]="'auth.login.email' | transloco">
              <app-input
                type="email"
                size="lg"
                icon="Mail"
                name="email"
                autocomplete="email"
                [placeholder]="'auth.login.emailPlaceholder' | transloco"
                [(ngModel)]="email"
              />
            </app-form-field>
            <app-form-field [label]="'auth.login.password' | transloco">
              <app-input
                type="password"
                size="lg"
                icon="Lock"
                name="password"
                autocomplete="current-password"
                [placeholder]="'auth.login.passwordPlaceholder' | transloco"
                [(ngModel)]="password"
              />
            </app-form-field>
            <app-button
              class="block pt-2"
              type="submit"
              variant="primary"
              size="lg"
              icon="LogIn"
              [fullWidth]="true"
              [loading]="authService.isLoading()"
              [disabled]="!isValid()"
              >{{ 'auth.login.submit' | transloco }}</app-button
            >
          </form>
        }

        @if (config.enabled) {
          @if (config.allowLocalLogin) {
            <div
              class="flex items-center gap-4 my-5 text-sm text-dojo-text-subtle"
            >
              <span class="flex-1 h-px bg-dojo-border"></span>
              {{ 'auth.login.or' | transloco }}
              <span class="flex-1 h-px bg-dojo-border"></span>
            </div>
          }
          <app-button
            size="lg"
            icon="ShieldCheck"
            [variant]="config.allowLocalLogin ? 'outline' : 'primary'"
            [fullWidth]="true"
            (clicked)="loginWithOidc()"
            >{{
              'auth.login.oidc' | transloco: { provider: config.name }
            }}</app-button
          >
        } @else if (!config.allowLocalLogin) {
          <p class="text-center text-sm text-dojo-text-muted">
            {{ 'auth.login.unavailable' | transloco }}
          </p>
        }

        @if (config.allowRegistration) {
          <p class="text-center text-sm text-dojo-text-muted mt-6">
            {{ 'auth.login.noAccount' | transloco }}
            <a
              routerLink="/register"
              class="text-dojo-accent font-medium hover:underline"
              >{{ 'auth.login.register' | transloco }}</a
            >
          </p>
        }
      }
    </app-auth-shell>
  `,
})
export class LoginComponent implements OnInit {
  authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  email = '';
  password = '';
  private returnUrl = '/';

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';

    // Redirect to setup page if no admin exists yet (fresh install)
    this.authService.checkSetupRequired().subscribe({
      next: (status) => {
        if (status.required) {
          this.router.navigate(['/setup']);
        }
      },
    });
  }

  isValid(): boolean {
    return this.email.length > 0 && this.password.length >= 8;
  }

  onSubmit(): void {
    if (!this.isValid()) return;

    this.authService
      .login({ email: this.email, password: this.password })
      .subscribe({
        next: (result) => this.authService.continueTo(result, this.returnUrl),
        // Die Meldung steht in authService.error()
        error: () => undefined,
      });
  }

  loginWithOidc(): void {
    this.authService.loginWithOidc(this.returnUrl);
  }
}
