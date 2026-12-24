import { Injectable, signal } from '@angular/core';

export interface ConfirmRequest {
  message: string;
  resolve: (confirmed: boolean) => void;
}

/** Ersatz für window.confirm() im Look der App, siehe ConfirmDialogComponent */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<ConfirmRequest | null>(null);

  ask(message: string): Promise<boolean> {
    this.answer(false);
    return new Promise((resolve) => this.request.set({ message, resolve }));
  }

  answer(confirmed: boolean): void {
    this.request()?.resolve(confirmed);
    this.request.set(null);
  }
}
