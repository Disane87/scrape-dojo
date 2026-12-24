import { DatePipe } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { HealthService } from '../../services/health.service';
import { AlertComponent, SpinnerComponent } from '../shared';
import 'iconify-icon';

@Component({
  selector: 'app-api-offline-overlay',
  standalone: true,
  imports: [AlertComponent, DatePipe, SpinnerComponent, TranslocoModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './api-offline-overlay.component.html',
})
export class ApiOfflineOverlayComponent {
  private healthService = inject(HealthService);

  protected isOffline = this.healthService.isApiOffline;
  protected status = this.healthService.systemStatus;
}
