import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseArtifactComponent } from './base-artifact.component';

@Component({
  selector: 'app-image-artifact',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-full overflow-hidden rounded">
      <img
        [src]="artifact().data"
        [alt]="artifact().title || 'Image'"
        class="max-w-full h-auto"
      />
    </div>
  `,
})
export class ImageArtifactComponent extends BaseArtifactComponent {}
