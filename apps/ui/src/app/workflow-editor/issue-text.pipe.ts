import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { WorkflowIssue } from '@scrape-dojo/shared';

/** Problem in der Sprache der Oberfläche, sonst der englische Text der API */
@Pipe({ name: 'issueText', pure: false })
export class IssueTextPipe implements PipeTransform {
  private transloco = inject(TranslocoService);

  /** `atField`: steht direkt am Feld, dessen Name muss dann nicht dabei sein */
  transform(issue: WorkflowIssue, atField = false): string {
    const key =
      atField && issue.code === 'missingParam'
        ? 'editor.missing'
        : `editor.issues.${issue.code}`;
    const texts = this.transloco.getTranslation(this.transloco.getActiveLang());
    return texts[key]
      ? this.transloco.translate(key, issue.values ?? {})
      : issue.message;
  }
}
