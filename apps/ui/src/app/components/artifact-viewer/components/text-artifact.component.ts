import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseArtifactComponent } from './base-artifact.component';

@Component({
  selector: 'app-text-artifact',
  standalone: true,
  imports: [CommonModule],
  template: ` <p class="text-dojo-text">{{ artifact().data }}</p> `,
})
export class TextArtifactComponent extends BaseArtifactComponent {}
