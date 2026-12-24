import { Component, computed, inject, input, viewChild } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { WorkflowVariable } from '@scrape-dojo/shared';
import { StoreService } from '../../store/store.service';
import {
  EntryForm,
  EntryManagerComponent,
} from '../entry-manager/entry-manager.component';
import { BadgeComponent, ButtonComponent } from '../shared';

@Component({
  selector: 'app-workflow-variables',
  standalone: true,
  imports: [
    BadgeComponent,
    ButtonComponent,
    EntryManagerComponent,
    TranslocoModule,
  ],
  template: `
    <ng-container *transloco="let t">
      <p class="text-sm text-dojo-text-muted mb-4">
        {{ t('workflow.variables.override_info') }}
      </p>
      <app-entry-manager
        kind="variables"
        [entries]="entries()"
        [save]="save"
        [remove]="remove"
      />

      @if (definitions().length > 0) {
        <h3 class="mt-8 mb-1 font-medium">
          {{ t('workflow.variables.definitions_title') }}
        </h3>
        <p class="text-sm text-dojo-text-muted mb-3">
          {{ t('workflow.variables.definitions_info') }}
        </p>
        <ul
          class="border border-dojo-border rounded-md divide-y divide-dojo-border"
        >
          @for (definition of definitions(); track definition.name) {
            <li class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div class="flex-1 min-w-48">
                <div class="flex flex-wrap items-center gap-2 text-sm">
                  <span class="font-mono">{{ definition.name }}</span>
                  <app-badge>{{ definition.type }}</app-badge>
                  @if (definition.secretRef) {
                    <app-badge variant="accent" icon="KeyRound">{{
                      definition.secretRef
                    }}</app-badge>
                  }
                </div>
                <p class="text-sm text-dojo-text-muted">
                  {{ definition.description || definition.label }}
                </p>
              </div>
              @if (definition.default !== undefined) {
                <span class="text-sm text-dojo-text-muted">
                  {{ t('workflow.variables.default') }}:
                  <code>{{
                    definition.type === 'password'
                      ? '••••••'
                      : definition.default
                  }}</code>
                </span>
              }
              @if (hasValue(definition.name)) {
                <app-badge variant="success" icon="Check">{{
                  t('workflow.variables.value_set')
                }}</app-badge>
              } @else if (!definition.secretRef) {
                <app-button
                  size="sm"
                  icon="Plus"
                  (clicked)="setValue(definition)"
                  >{{ t('workflow.variables.set_value') }}</app-button
                >
              }
            </li>
          }
        </ul>
      }
    </ng-container>
  `,
})
export class WorkflowVariablesComponent {
  private store = inject(StoreService);
  private manager = viewChild.required(EntryManagerComponent);

  workflowId = input.required<string>();

  protected definitions = computed(() =>
    this.store.variables.getWorkflowDefinitions(this.workflowId()),
  );
  protected entries = computed(() =>
    this.store.variables.getByWorkflow(this.workflowId()).map((variable) => ({
      ...variable,
      secretRef: this.definitions().find((d) => d.name === variable.name)
        ?.secretRef,
    })),
  );

  protected hasValue(name: string): boolean {
    return this.entries().some((entry) => entry.name === name);
  }

  protected setValue(definition: WorkflowVariable): void {
    this.manager().create({
      name: definition.name,
      value: `${definition.default ?? ''}`,
      description: definition.description ?? '',
    });
  }

  protected save = (form: EntryForm, id?: string) =>
    this.store.variables.save(form, id, {
      scope: 'workflow',
      workflowId: this.workflowId(),
    });

  protected remove = (id: string) => this.store.variables.deleteVariable(id);
}
