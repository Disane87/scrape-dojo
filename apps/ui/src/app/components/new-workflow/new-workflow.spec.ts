import { describe, expect, it } from 'vitest';
import { toWorkflowId } from './new-workflow';

describe('toWorkflowId', () => {
  it.each([
    ['Preise prüfen', 'preise-pruefen'],
    ['  Shop: täglich! ', 'shop-taeglich'],
    ['???', ''],
  ])('%s', (name, id) => expect(toWorkflowId(name)).toBe(id));
});
