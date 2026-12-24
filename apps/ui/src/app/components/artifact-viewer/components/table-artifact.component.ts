import { Component, computed, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { IconButtonComponent } from '../../shared';
import { BaseArtifactComponent } from './base-artifact.component';
import { FilesService } from '../../../services/files.service';

@Component({
  selector: 'app-table-artifact',
  standalone: true,
  imports: [IconButtonComponent, TranslocoModule],
  template: `
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-dojo-border">
        <thead class="bg-dojo-surface">
          <tr>
            @for (header of getTableHeaders(); track header) {
              <th
                class="px-4 py-2 text-left text-xs font-medium text-dojo-text-muted"
              >
                {{ header }}
              </th>
            }
          </tr>
        </thead>
        <tbody class="divide-y divide-dojo-border">
          @for (row of rows(); track $index) {
            <tr class="hover:bg-dojo-surface transition-colors">
              @for (header of getTableHeaders(); track header) {
                <td class="px-4 py-2 text-sm text-dojo-text whitespace-nowrap">
                  @if (isFilePath(row?.[header])) {
                    <div class="flex items-center gap-2">
                      <span class="flex-1">{{
                        formatCellValue(row?.[header])
                      }}</span>
                      <app-icon-button
                        icon="Download"
                        size="xs"
                        [title]="'common.download' | transloco"
                        (click)="downloadFileFromPath(row?.[header])"
                      />
                    </div>
                  } @else {
                    {{ formatCellValue(row?.[header]) }}
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TableArtifactComponent extends BaseArtifactComponent {
  private filesService = inject(FilesService);

  /** Ein einzelnes Objekt ist eine Tabelle mit einer Zeile */
  protected rows = computed<any[]>(() => {
    const data = this.artifact().data;
    if (data === null || data === undefined) return [];
    return Array.isArray(data) ? data : [data];
  });

  getTableHeaders(): string[] {
    const data = this.rows();
    // Nicht jede Zeile hat jede Spalte
    return [...new Set<string>(data.flatMap((row) => Object.keys(row ?? {})))];
  }

  isFilePath(value: any): boolean {
    if (typeof value !== 'string') return false;
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(value);
    const isPath = /[\/\\]/.test(value) || /^[a-zA-Z]:[\/\\]/.test(value);
    return hasExtension && isPath;
  }

  downloadFileFromPath(path: string): void {
    this.filesService.downloadFile(path);
  }
}
