import { describe, expect, it } from 'vitest';
import { parseDays, scheduleType } from './cron-builder';

describe('cron builder', () => {
  it.each([
    ['* * * * *', 'every_minute'],
    ['0 * * * *', 'hourly'],
    ['30 9 * * *', 'daily'],
    ['0 9 * * 1-5', 'weekly'],
    ['0 9 1 * *', 'monthly'],
    ['*/5 * * * *', 'custom'],
    ['0 */2 * * *', 'custom'],
    ['0 9 1 6 *', 'custom'],
    ['0 9 1 * 1', 'custom'],
    ['0 9 * * MON', 'custom'],
  ])('recognizes %s as %s', (expression, type) => {
    expect(scheduleType(expression)).toBe(type);
  });

  it('expands day ranges and treats 7 as sunday', () => {
    expect(parseDays('1-3,5')).toEqual([1, 2, 3, 5]);
    expect(parseDays('6-7')).toEqual([0, 6]);
  });
});
