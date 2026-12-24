import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { StoreService } from '../../store/store.service';
import {
  EntryForm,
  EntryManagerComponent,
} from '../entry-manager/entry-manager.component';
import { ModalComponent } from '../shared';

@Component({
  selector: 'app-variables-manager',
  standalone: true,
  imports: [EntryManagerComponent, ModalComponent, TranslocoModule],
  template: `
    <app-modal
      icon="Variable"
      size="xl"
      [isOpen]="true"
      [showFooter]="false"
      [title]="'variables.title' | transloco"
      (closed)="close()"
    >
      <app-entry-manager
        kind="variables"
        [entries]="entries()"
        [save]="save"
        [remove]="remove"
      />
    </app-modal>
  `,
})
export class VariablesManagerComponent {
  private store = inject(StoreService);
  private router = inject(Router);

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

  protected close(): void {
    this.router.navigate([{ outlets: { modal: null } }], {
      queryParamsHandling: 'preserve',
    });
  }
}
