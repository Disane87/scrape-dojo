import {
  Component,
  input,
  output,
  model,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OtpRequest, OtpAlternative } from '@scrape-dojo/shared';
import { ButtonComponent, InputComponent, ModalComponent } from '../shared';
import { TranslocoModule } from '@jsverse/transloco';
import 'iconify-icon';

@Component({
  selector: 'app-otp-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ModalComponent,
    ButtonComponent,
    InputComponent,
    TranslocoModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './otp-modal.html',
})
export class OtpModalComponent {
  otpRequest = input<OtpRequest | null>(null);
  otpCode = model<string>('');

  submit = output<{ requestId: string; code: string }>();
  alternativeClicked = output<{ requestId: string; selector: string }>();
  close = output<void>();

  isOpen = computed(() => this.otpRequest() !== null);
  canSubmit = computed(() => this.otpCode().length >= 4);
  alternatives = computed(() => this.otpRequest()?.alternatives ?? []);

  submitOtp(): void {
    const request = this.otpRequest();
    const code = this.otpCode();
    if (!request || !code || code.length < 4) return;

    this.submit.emit({ requestId: request.requestId, code });
    this.otpCode.set('');
  }

  onAlternativeClick(alt: OtpAlternative): void {
    const request = this.otpRequest();
    if (!request) return;
    this.alternativeClicked.emit({
      requestId: request.requestId,
      selector: alt.selector,
    });
  }

  closeModal(): void {
    this.otpCode.set('');
    this.close.emit();
  }
}
