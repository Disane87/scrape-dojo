import { Component, computed, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import {
  EntryForm,
  EntryManagerComponent,
} from '../../components/entry-manager/entry-manager.component';
import { PageHeaderComponent } from '../../components/page-header/page-header';
import { StoreService } from '../../store/store.service';

@Component({
  selector: 'app-variables-page',
  imports: [EntryManagerComponent, PageHeaderComponent, TranslocoModule],
  host: { class: 'block h-full overflow-auto' },
  template: `
    <app-page-header
      [title]="'variables.title' | transloco"
      [description]="'pages.variables' | transloco"
    />
    <app-entry-manager
      class="block px-4 md:px-8 pb-6"
      kind="variables"
      [entries]="entries()"
      [save]="save"
      [remove]="remove"
    />
  `,
})
export class VariablesPage {
  private store = inject(StoreService);

  protected entries = computed(() => {
    const definitions = this.store.variables
      .workflowDefinitions()
      .flatMap(({ variables }) => variables);
    return this.store.variables.global().map((variable) => ({
      ...variable,
      secretRef: definitions.find(
        (d) => d.name === variable.name && d.secretRef,
      )?.secretRef,
    }));
  });

  constructor() {
    this.store.variables.load();
  }

  protected save = (form: EntryForm, id?: string) =>
    this.store.variables.save(form, id, { scope: 'global' });

  protected remove = (id: string) => this.store.variables.deleteVariable(id);
}
