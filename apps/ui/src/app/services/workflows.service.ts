import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  WorkflowDefinition,
  WorkflowDocument,
  WorkflowIssue,
} from '@scrape-dojo/shared';
import { Observable } from 'rxjs';

/** Workflows lesen, prüfen und speichern */
@Injectable({ providedIn: 'root' })
export class WorkflowsService {
  private http = inject(HttpClient);

  get(id: string): Observable<WorkflowDocument> {
    return this.http.get<WorkflowDocument>(this.url(id));
  }

  validate(definition: unknown) {
    return this.http.post<{ valid: boolean; issues: WorkflowIssue[] }>(
      '/api/workflows/validate',
      { definition },
    );
  }

  /** Halbfertiges darf gespeichert werden, der Editor zeigt die Probleme */
  create(definition: WorkflowDefinition): Observable<WorkflowDocument> {
    return this.http.post<WorkflowDocument>('/api/workflows', {
      definition,
      allowErrors: true,
    });
  }

  update(
    definition: WorkflowDefinition,
    revision?: string,
  ): Observable<WorkflowDocument> {
    return this.http.put<WorkflowDocument>(this.url(definition.id), {
      definition,
      revision,
      allowErrors: true,
    });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(this.url(id));
  }

  private url(id: string): string {
    return `/api/workflows/${encodeURIComponent(id)}`;
  }
}
