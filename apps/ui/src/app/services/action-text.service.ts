import { Injectable, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { ActionParam } from '@scrape-dojo/shared';
import { ActionMetadataService } from './action-metadata.service';

/** Texte der Aktionen: übersetzt, sonst so, wie sie die API auf Englisch liefert */
@Injectable({ providedIn: 'root' })
export class ActionTextService {
  private transloco = inject(TranslocoService);
  private metadata = inject(ActionMetadataService);

  title(type: string): string {
    return (
      this.text(`${type}.title`) ?? this.metadata.getMetadata(type).displayName
    );
  }

  description(type: string): string {
    return (
      this.text(`${type}.description`) ??
      this.metadata.getMetadata(type).description
    );
  }

  result(type: string): string {
    return (
      this.text(`${type}.result`) ??
      this.metadata.getMetadata(type).result ??
      ''
    );
  }

  label(type: string, param: ActionParam): string {
    return this.text(`${type}.params.${param.name}.label`) ?? param.label;
  }

  hint(type: string, param: ActionParam): string {
    return (
      this.text(`${type}.params.${param.name}.description`) ?? param.description
    );
  }

  private text(key: string): string | undefined {
    const texts = this.transloco.getTranslation(this.transloco.getActiveLang());
    return texts[`catalogue.${key}`];
  }
}
