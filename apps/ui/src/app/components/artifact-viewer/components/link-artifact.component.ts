import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseArtifactComponent } from './base-artifact.component';

@Component({
  selector: 'app-link-artifact',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <a
      [href]="artifact().data"
      target="_blank"
      class="flex items-center gap-2 text-dojo-accent hover:text-dojo-accent-muted transition-colors"
    >
      <iconify-icon icon="lucide:link" class="w-4 h-4"></iconify-icon>
      {{ artifact().data }}
      <iconify-icon icon="lucide:external-link" class="w-3 h-3"></iconify-icon>
    </a>
  `,
})
export class LinkArtifactComponent extends BaseArtifactComponent {}
