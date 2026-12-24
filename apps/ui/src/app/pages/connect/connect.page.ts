import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { AuthService } from '../../auth/services/auth.service';
import { ApiKeysComponent } from '../../components/api-keys/api-keys';
import { PageHeaderComponent } from '../../components/page-header/page-header';
import {
  AlertComponent,
  ButtonComponent,
  CopyButtonComponent,
  TabComponent,
  TabsComponent,
} from '../../components/shared';

/** Zugang für KI-Assistenten (MCP) und eigene Programme (REST) */
@Component({
  selector: 'app-connect-page',
  imports: [
    AlertComponent,
    ApiKeysComponent,
    ButtonComponent,
    CopyButtonComponent,
    PageHeaderComponent,
    RouterLink,
    TabComponent,
    TabsComponent,
    TranslocoModule,
  ],
  templateUrl: './connect.page.html',
  host: { class: 'block h-full overflow-auto' },
})
export class ConnectPage {
  private auth = inject(AuthService);
  protected needsKey = computed(() => !!this.auth.user());

  protected readonly url = `${location.origin}/api/mcp`;
  protected client = signal('claude');

  protected snippet = computed(() => {
    const key = this.needsKey() ? 'sdj_…' : null;
    switch (this.client()) {
      case 'claude':
        return [
          `claude mcp add --transport http scrape-dojo ${this.url}`,
          ...(key ? [`--header "Authorization: Bearer ${key}"`] : []),
        ].join(' \\\n  ');
      case 'json':
        return JSON.stringify(
          {
            mcpServers: {
              'scrape-dojo': {
                type: 'http',
                url: this.url,
                ...(key && { headers: { Authorization: `Bearer ${key}` } }),
              },
            },
          },
          null,
          2,
        );
      default:
        return [
          `curl -X POST ${location.origin}/api/workflows/<id>/runs`,
          ...(key ? [`-H "Authorization: Bearer ${key}"`] : []),
          `-H "Content-Type: application/json"`,
          `-d '{"variables": {}}'`,
        ].join(' \\\n  ');
    }
  });
}
