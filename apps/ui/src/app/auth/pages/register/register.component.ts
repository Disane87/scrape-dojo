import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { AccountFormComponent } from '../../components/account-form/account-form.component';
import { AuthShellComponent } from '../../components/auth-shell/auth-shell.component';
import { RegisterRequest } from '../../models';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    AccountFormComponent,
    AuthShellComponent,
    RouterLink,
    TranslocoModule,
  ],
  template: `
    <app-auth-shell
      [title]="'auth.register.title' | transloco"
      [subtitle]="'auth.register.subtitle' | transloco"
      [error]="authService.error()"
      (errorDismissed)="authService.clearError()"
    >
      <app-account-form
        [submitLabel]="'auth.register.submit' | transloco"
        (submitted)="register($event)"
      />
      <p class="text-center text-sm text-dojo-text-muted mt-6">
        {{ 'auth.register.hasAccount' | transloco }}
        <a
          routerLink="/login"
          class="text-dojo-accent font-medium hover:underline"
          >{{ 'auth.register.login' | transloco }}</a
        >
      </p>
    </app-auth-shell>
  `,
})
export class RegisterComponent implements OnInit {
  authService = inject(AuthService);
  private router = inject(Router);

  async ngOnInit(): Promise<void> {
    const { allowRegistration } = await this.authService.loadOidcConfig();
    if (!allowRegistration) this.router.navigate(['/login']);
  }

  register(account: RegisterRequest): void {
    this.authService.register(account).subscribe({
      next: (result) => this.authService.continueTo(result),
      // Die Meldung steht in authService.error()
      error: () => undefined,
    });
  }
}
