import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { NEVER, of, throwError } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';
import { ActionMetadataService } from '../services/action-metadata.service';
import { ScrapeEventsService } from '../services/scrape-events.service';
import { WorkflowsService } from '../services/workflows.service';
import { StoreService } from '../store/store.service';
import { WorkflowEditorStore } from './workflow-editor.store';

describe('WorkflowEditorStore', () => {
  it('has unsaved changes only after an edit, not when loading fails', async () => {
    const definition = { id: 'shop', steps: [] };
    const api = {
      get: vi.fn().mockReturnValue(of({ definition, revision: '1' })),
      validate: vi.fn().mockReturnValue(of({ issues: [] })),
    };
    TestBed.configureTestingModule({
      providers: [
        WorkflowEditorStore,
        { provide: WorkflowsService, useValue: api },
        { provide: StoreService, useValue: {} },
        { provide: TranslocoService, useValue: { translate: String } },
        { provide: AuthService, useValue: { user: signal(null) } },
        { provide: ActionMetadataService, useValue: { metadata: signal([]) } },
        { provide: ScrapeEventsService, useValue: { events$: NEVER } },
      ],
    });
    const editor = TestBed.inject(WorkflowEditorStore);
    expect(editor.dirty()).toBe(false);

    await editor.load('shop');
    expect(editor.dirty()).toBe(false);
    editor.change({ ...definition, steps: [] } as any, 'code');
    expect(editor.dirty()).toBe(true);

    api.get.mockReturnValue(throwError(() => new Error('401')));
    await editor.load('other');
    expect(editor.dirty()).toBe(false);
  });
});
