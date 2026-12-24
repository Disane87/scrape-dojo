import { Component, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { ConfirmService } from '../../services/confirm.service';
import { ButtonComponent, ModalComponent } from '../shared';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ButtonComponent, ModalComponent, TranslocoModule],
  template: `
    @if (confirm.request(); as request) {
      <app-modal
        size="sm"
        icon="TriangleAlert"
        [isOpen]="true"
        [title]="'common.confirm' | transloco"
        (closed)="confirm.answer(false)"
      >
        <p class="text-sm text-dojo-text">{{ request.message }}</p>
        <ng-container modal-footer>
          <app-button (clicked)="confirm.answer(false)">{{
            'common.cancel' | transloco
          }}</app-button>
          <app-button variant="danger" (clicked)="confirm.answer(true)">{{
            'common.confirm' | transloco
          }}</app-button>
        </ng-container>
      </app-modal>
    }
  `,
})
export class ConfirmDialogComponent {
  protected confirm = inject(ConfirmService);
}
