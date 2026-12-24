import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { IconButtonComponent } from '../../shared';
import { BaseArtifactComponent } from './base-artifact.component';
import { FilesService } from '../../../services/files.service';

@Component({
  selector: 'app-file-artifact',
  standalone: true,
  imports: [IconButtonComponent, TranslocoModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="flex items-center gap-3 p-3 bg-dojo-surface rounded">
      <iconify-icon
        icon="lucide:file-text"
        class="w-8 h-8 text-dojo-accent"
      ></iconify-icon>
      <div class="flex-1">
        <p class="text-sm font-medium text-dojo-text">{{ getFileName() }}</p>
        <p class="text-xs text-dojo-text-muted">{{ artifact().data }}</p>
      </div>
      <app-icon-button
        icon="Download"
        [title]="'common.download' | transloco"
        (click)="downloadFile()"
      />
    </div>
  `,
})
export class FileArtifactComponent extends BaseArtifactComponent {
  private filesService = inject(FilesService);

  getFileName(): string {
    const path = this.artifact().data;
    return path.split(/[/\\]/).pop() || path;
  }

  downloadFile(): void {
    this.filesService.downloadFile(this.artifact().data);
  }
}
