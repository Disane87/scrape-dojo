import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { ConfirmService } from '../../services/confirm.service';
import {
  AlertComponent,
  ButtonComponent,
  CopyButtonComponent,
  FormFieldComponent,
  InputComponent,
  SpinnerComponent,
} from '../shared';

interface UserApiKeyListItem {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt?: number | null;
  revokedAt?: number | null;
  createdAt: number;
}

interface CreateUserApiKeyResponse {
  apiKey: string;
  item: UserApiKeyListItem;
}

/** Eigene API-Schlüssel anlegen und widerrufen */
@Component({
  selector: 'app-api-keys',
  imports: [
    AlertComponent,
    ButtonComponent,
    CopyButtonComponent,
    DatePipe,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    SpinnerComponent,
    TranslocoModule,
  ],
  host: { class: 'block' },
  template: `
    @if (error()) {
      <app-alert class="block mb-4">{{ error() }}</app-alert>
    }
    @if (createdKey(); as key) {
      <app-alert
        variant="success"
        class="block mb-4"
        [title]="'settings.security.api_keys.copy_prompt' | transloco"
        [dismissible]="true"
        (dismissed)="createdKey.set('')"
      >
        <div class="flex items-center gap-2">
          <code class="break-all">{{ key }}</code>
          <app-copy-button [value]="key" />
        </div>
      </app-alert>
    }

    <form (ngSubmit)="createApiKey()" class="flex items-end gap-2 mb-1">
      <app-form-field
        class="flex-1"
        [label]="'settings.security.api_keys.name_label' | transloco"
      >
        <app-input
          name="apiKeyName"
          [placeholder]="
            'settings.security.api_keys.name_placeholder' | transloco
          "
          [(ngModel)]="apiKeyName"
        />
      </app-form-field>
      <app-button
        type="submit"
        icon="Plus"
        class="pb-0.5"
        [loading]="creating()"
        [disabled]="!apiKeyName().trim()"
        >{{ 'settings.security.api_keys.create' | transloco }}</app-button
      >
    </form>
    <p class="text-xs text-dojo-text-muted mb-4">
      {{ 'settings.security.api_keys.one_time_notice' | transloco }}
    </p>

    @if (loadingKeys()) {
      <div class="flex justify-center py-6"><app-spinner /></div>
    } @else {
      <ul class="divide-y divide-dojo-border border-y border-dojo-border">
        @for (key of apiKeys(); track key.id) {
          <li class="flex items-center justify-between gap-4 py-3">
            <div class="min-w-0">
              <div class="font-medium">{{ key.name }}</div>
              <div class="text-xs text-dojo-text-muted">
                <code>{{ key.keyPrefix }}…</code> ·
                {{ 'settings.security.api_keys.created' | transloco }}:
                {{ key.createdAt | date: 'dd.MM.yyyy HH:mm' }} ·
                {{ 'settings.security.api_keys.last_used' | transloco }}:
                {{
                  key.lastUsedAt
                    ? (key.lastUsedAt | date: 'dd.MM.yyyy HH:mm')
                    : ('settings.security.api_keys.never' | transloco)
                }}
              </div>
            </div>
            <app-button
              size="sm"
              variant="ghost"
              icon="Trash2"
              [loading]="revokingId() === key.id"
              (clicked)="revokeApiKey(key.id)"
              >{{ 'settings.security.api_keys.revoke' | transloco }}</app-button
            >
          </li>
        } @empty {
          <li class="py-6 text-center text-sm text-dojo-text-muted">
            {{ 'settings.security.api_keys.no_keys' | transloco }}
          </li>
        }
      </ul>
    }
  `,
})
export class ApiKeysComponent implements OnInit {
  private http = inject(HttpClient);
  private transloco = inject(TranslocoService);
  private confirm = inject(ConfirmService);

  error = signal('');
  apiKeys = signal<UserApiKeyListItem[]>([]);
  apiKeyName = signal('');
  createdKey = signal('');
  loadingKeys = signal(false);
  creating = signal(false);
  revokingId = signal<string | null>(null);

  ngOnInit(): void {
    this.loadApiKeys();
  }

  loadApiKeys(): void {
    this.loadingKeys.set(true);
    this.http.get<UserApiKeyListItem[]>('/api/users/me/api-keys').subscribe({
      next: (keys) => {
        this.apiKeys.set((keys ?? []).filter((k) => !k.revokedAt));
        this.loadingKeys.set(false);
      },
      error: (err) => {
        this.loadingKeys.set(false);
        this.fail(err, 'common.load_failed');
      },
    });
  }

  createApiKey(): void {
    const name = this.apiKeyName().trim();
    if (!name) return;

    this.creating.set(true);
    this.error.set('');
    this.http
      .post<CreateUserApiKeyResponse>('/api/users/me/api-keys', { name })
      .subscribe({
        next: (res) => {
          this.creating.set(false);
          this.apiKeyName.set('');
          this.createdKey.set(res.apiKey);
          this.loadApiKeys();
        },
        error: (err) => {
          this.creating.set(false);
          this.fail(err, 'common.save_failed');
        },
      });
  }

  async revokeApiKey(id: string): Promise<void> {
    const question = this.transloco.translate(
      'settings.security.api_keys.confirm_revoke',
    );
    if (!(await this.confirm.ask(question))) return;

    this.revokingId.set(id);
    this.error.set('');
    this.http.delete(`/api/users/me/api-keys/${id}`).subscribe({
      next: () => {
        this.revokingId.set(null);
        this.apiKeys.update((keys) => keys.filter((k) => k.id !== id));
      },
      error: (err) => {
        this.revokingId.set(null);
        this.fail(err, 'common.delete_failed');
      },
    });
  }

  private fail(err: any, fallbackKey: string): void {
    this.error.set(
      err?.error?.message || this.transloco.translate(fallbackKey),
    );
  }
}
