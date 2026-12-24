import { describe, expect, it } from 'vitest';
import { disabledReason, hasTrigger } from './workflow.utils';

describe('workflow utils', () => {
  const manual = { triggers: [{ type: 'manual' }] } as any;

  it('knows which triggers a workflow has', () => {
    expect(hasTrigger(manual)).toBe(true);
    expect(hasTrigger(manual, 'manual')).toBe(true);
    expect(hasTrigger(manual, 'cron')).toBe(false);
    expect(hasTrigger(undefined)).toBe(false);
    expect(hasTrigger({ ...manual, disabled: true })).toBe(false);
  });

  it('explains why a workflow cannot run', () => {
    expect(disabledReason(manual)).toBeNull();
    expect(disabledReason({ ...manual, disabled: true })).toBe(
      'workflow.hints.disabled',
    );
    expect(disabledReason({ triggers: [] } as any)).toBe(
      'workflow.hints.no_trigger',
    );
  });
});
