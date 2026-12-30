import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrapeService } from '../../services/scrape.service';
import { SecretsService } from '../../services/secrets.service';
import { StoreService } from '../../store/store.service';
import { RunDialogComponent } from './run-dialog';

describe('RunDialogComponent', () => {
  const start = vi.fn().mockReturnValue('run-1');

  const openDialog = async (stored: string, required = false) => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { params: { workflowId: 'shop' } } },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: SecretsService,
          useValue: { getSecrets: vi.fn().mockResolvedValue([]) },
        },
        {
          provide: ScrapeService,
          useValue: {
            getScrapeDefinition: () =>
              of({
                metadata: {
                  variables: [
                    {
                      name: 'maxPages',
                      label: 'Max pages',
                      type: 'number',
                      required,
                    },
                  ],
                },
              }),
          },
        },
        {
          provide: StoreService,
          useValue: {
            variables: {
              getByWorkflow: () => [{ name: 'maxPages', value: stored }],
            },
            runs: { start },
          },
        },
      ],
    });
    const dialog = TestBed.runInInjectionContext(
      () => new RunDialogComponent(),
    );
    await dialog.ngOnInit();
    return dialog;
  };

  beforeEach(() => {
    start.mockClear();
    TestBed.resetTestingModule();
  });

  it('should keep an empty number empty and not send it', async () => {
    const dialog = await openDialog('');
    expect(dialog.variableValues()['maxPages']).toBe('');

    dialog.submit();
    expect(start).toHaveBeenCalledWith('shop', {});
  });

  it.each([
    ['0', 0],
    ['5', 5],
  ])('should send the stored number %s', async (stored, expected) => {
    const dialog = await openDialog(stored);

    dialog.submit();
    expect(start).toHaveBeenCalledWith('shop', { maxPages: expected });
  });

  it('should ask for a required number that is empty', async () => {
    const dialog = await openDialog('', true);
    expect(dialog.canSubmit()).toBe(false);
  });
});
