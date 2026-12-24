import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseArtifactComponent } from './base-artifact.component';

@Component({
  selector: 'app-json-artifact',
  standalone: true,
  imports: [CommonModule],
  template: `
    <pre
      class="bg-dojo-surface p-3 rounded text-sm overflow-x-auto text-dojo-text"
      >{{ formatJson(artifact().data) }}</pre
    >
  `,
})
export class JsonArtifactComponent extends BaseArtifactComponent {}
