import { Component } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { PageHeaderComponent } from '../../components/page-header/page-header';
import { RunsViewComponent } from '../../components/runs-view/runs-view';

@Component({
  selector: 'app-runs-page',
  imports: [PageHeaderComponent, RunsViewComponent, TranslocoModule],
  host: { class: 'flex flex-col h-full' },
  template: `
    <app-page-header
      [title]="'nav.runs' | transloco"
      [description]="'pages.runs' | transloco"
    />
    <app-runs-view class="flex-1 min-h-0 px-4 md:px-8 pb-6" />
  `,
})
export class RunsPage {}
