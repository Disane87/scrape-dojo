import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import {
  ButtonComponent,
  FormFieldComponent,
  InputComponent,
} from '../../../components/shared';
import { RegisterRequest } from '../../models';
import { AuthService } from '../../services/auth.service';

/** Neues lokales Konto: identisch für Registrierung und Ersteinrichtung */
@Component({
  selector: 'app-account-form',
  standalone: true,
  imports: [
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    TranslocoModule,
  ],
  template: `
    <form (ngSubmit)="submit()" class="space-y-4">
      <app-form-field [label]="'auth.register.email' | transloco">
        <app-input
          type="email"
          size="lg"
          icon="Mail"
          name="email"
          autocomplete="email"
          [placeholder]="'auth.register.emailPlaceholder' | transloco"
          [(ngModel)]="email"
        />
      </app-form-field>
      <app-form-field [label]="'auth.register.displayName' | transloco">
        <app-input
          size="lg"
          icon="User"
          name="displayName"
          autocomplete="name"
          [placeholder]="'auth.register.displayNamePlaceholder' | transloco"
          [(ngModel)]="displayName"
        />
      </app-form-field>
      <app-form-field
        [label]="'auth.register.password' | transloco"
        [hint]="'auth.register.passwordHint' | transloco"
      >
        <app-input
          type="password"
          size="lg"
          icon="Lock"
          name="password"
          autocomplete="new-password"
          [placeholder]="'auth.register.passwordPlaceholder' | transloco"
          [(ngModel)]="password"
        />
      </app-form-field>
      <app-form-field
        [label]="'auth.register.confirmPassword' | transloco"
        [error]="
          confirmPassword() && password() !== confirmPassword()
            ? ('auth.register.passwordMismatch' | transloco)
            : undefined
        "
      >
        <app-input
          type="password"
          size="lg"
          icon="Lock"
          name="confirmPassword"
          autocomplete="new-password"
          [placeholder]="'auth.register.confirmPasswordPlaceholder' | transloco"
          [(ngModel)]="confirmPassword"
        />
      </app-form-field>
      <app-button
        class="block pt-2"
        type="submit"
        variant="primary"
        size="lg"
        icon="UserPlus"
        [fullWidth]="true"
        [loading]="authService.isLoading()"
        [disabled]="!isValid()"
        >{{ submitLabel() }}</app-button
      >
    </form>
  `,
})
export class AccountFormComponent {
  protected authService = inject(AuthService);

  submitLabel = input.required<string>();
  submitted = output<RegisterRequest>();

  protected email = signal('');
  protected displayName = signal('');
  protected password = signal('');
  protected confirmPassword = signal('');

  isValid(): boolean {
    return (
      this.email().length > 0 &&
      this.password().length >= 8 &&
      this.password() === this.confirmPassword()
    );
  }

  submit(): void {
    if (!this.isValid()) return;
    this.submitted.emit({
      email: this.email(),
      password: this.password(),
      displayName: this.displayName() || undefined,
    });
  }
}
