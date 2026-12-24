import { Component, input } from '@angular/core';
import { DisplayArtifact } from './models/display-artifact.model';
import { CardArtifactComponent } from './components/card-artifact.component';
import { TableArtifactComponent } from './components/table-artifact.component';
import { JsonArtifactComponent } from './components/json-artifact.component';
import { FileArtifactComponent } from './components/file-artifact.component';
import { ImageArtifactComponent } from './components/image-artifact.component';
import { LinkArtifactComponent } from './components/link-artifact.component';
import { TextArtifactComponent } from './components/text-artifact.component';

@Component({
  selector: 'app-artifact-viewer',
  standalone: true,
  imports: [
    CardArtifactComponent,
    TableArtifactComponent,
    JsonArtifactComponent,
    FileArtifactComponent,
    ImageArtifactComponent,
    LinkArtifactComponent,
    TextArtifactComponent,
  ],
  template: `
    @if (artifact().type === 'card') {
      <app-card-artifact [artifact]="artifact()" />
    } @else {
      <section class="bg-dojo-surface border border-dojo-border rounded-md p-4">
        @if (artifact().title; as title) {
          <h3 class="font-semibold">{{ title }}</h3>
        }
        @if (artifact().description; as description) {
          <p class="text-sm text-dojo-text-muted">{{ description }}</p>
        }
        <div [class.mt-3]="artifact().title || artifact().description">
          @switch (artifact().type) {
            @case ('table') {
              <app-table-artifact [artifact]="artifact()" />
            }
            @case ('json') {
              <app-json-artifact [artifact]="artifact()" />
            }
            @case ('file') {
              <app-file-artifact [artifact]="artifact()" />
            }
            @case ('image') {
              <app-image-artifact [artifact]="artifact()" />
            }
            @case ('link') {
              <app-link-artifact [artifact]="artifact()" />
            }
            @default {
              <app-text-artifact [artifact]="artifact()" />
            }
          }
        </div>
      </section>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class ArtifactViewerComponent {
  artifact = input.required<DisplayArtifact>();
}
