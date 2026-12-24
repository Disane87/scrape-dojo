import { Component, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { AlertComponent } from '../../../components/shared';
import { AccountFormComponent } from '../../components/account-form/account-form.component';
import { AuthShellComponent } from '../../components/auth-shell/auth-shell.component';
import { RegisterRequest } from '../../models';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-setup',
  standalone: true,
  imports: [
    AccountFormComponent,
    AlertComponent,
    AuthShellComponent,
    TranslocoModule,
  ],
  template: `
    <app-auth-shell
      [title]="'auth.setup.title' | transloco"
      [subtitle]="'auth.setup.description' | transloco"
      [error]="authService.error()"
      (errorDismissed)="authService.clearError()"
    >
      <app-account-form
        [submitLabel]="'auth.setup.submit' | transloco"
        (submitted)="setup($event)"
      />
      <app-alert variant="info" class="block mt-6">{{
        'auth.setup.info' | transloco
      }}</app-alert>
    </app-auth-shell>
  `,
})
export class SetupComponent {
  authService = inject(AuthService);

  setup(account: RegisterRequest): void {
    this.authService
      .setup({
        ...account,
        displayName: account.displayName || 'Administrator',
      })
      .subscribe({
        next: (result) => this.authService.continueTo(result),
        // Die Meldung steht in authService.error()
        error: () => undefined,
      });
  }
}
