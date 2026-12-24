import { describe, expect, it } from 'vitest';
import { ConfirmService } from './confirm.service';

describe('ConfirmService', () => {
  it('resolves with the answer and closes the dialog', async () => {
    const service = new ConfirmService();
    const answer = service.ask('Delete?');
    expect(service.request()?.message).toBe('Delete?');

    service.answer(true);

    expect(await answer).toBe(true);
    expect(service.request()).toBeNull();
  });

  it('declines a question that is replaced by a newer one', async () => {
    const service = new ConfirmService();
    const first = service.ask('one');
    service.ask('two');

    expect(await first).toBe(false);
    expect(service.request()?.message).toBe('two');
  });
});
