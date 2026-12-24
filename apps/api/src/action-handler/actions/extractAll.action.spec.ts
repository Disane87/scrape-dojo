import { vi } from 'vitest';
import { ExtractAllAction } from './extractAll.action';
import { createActionInstance } from 'src/_test/test-utils';

describe('ExtractAllAction', () => {
  let action: ExtractAllAction;

  beforeEach(() => {
    action = createActionInstance(ExtractAllAction);
  });

  /** Führt die Funktion für den Browser gegen einfache Objekte aus */
  const extract = (elements: object[], property = '') => {
    action.params = { selector: '.item', element: '', property };
    (action as any).page.$$eval = vi.fn(
      async (_selector: string, read: (...args: any[]) => any, name: string) =>
        read(elements, name),
    );
    return action.run();
  };

  it('reads the trimmed text of every element without empty ones', async () => {
    expect(
      await extract([
        { textContent: ' Text 1 ' },
        { textContent: '   ' },
        { textContent: null },
        { textContent: 'Text 2' },
      ]),
    ).toEqual(['Text 1', 'Text 2']);
  });

  it('reads properties of any type, keeping 0', async () => {
    expect(await extract([{ tabIndex: 0 }, {}], 'tabIndex')).toEqual(['0']);
  });

  it('reads data-* as attribute', async () => {
    const getAttribute = vi.fn().mockReturnValue('attr-value');
    expect(await extract([{ getAttribute }], 'data-id')).toEqual([
      'attr-value',
    ]);
    expect(getAttribute).toHaveBeenCalledWith('data-id');
  });

  it('returns null when nothing matches', async () => {
    expect(await extract([])).toBeNull();
    expect((action as any).logger.warn).toHaveBeenCalled();
  });

  it('returns null on an error', async () => {
    action.params = { selector: '.item', element: '', property: '' };
    (action as any).page.$$eval = vi
      .fn()
      .mockRejectedValue(new Error('DOM error'));

    expect(await action.run()).toBeNull();
    expect((action as any).logger.error).toHaveBeenCalled();
  });
});
