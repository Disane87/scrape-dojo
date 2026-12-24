import { describe, it, expect, beforeEach } from 'vitest';
import { clock } from '../utils/clock';
import { DurationPipe } from './duration.pipe';

describe('DurationPipe', () => {
  let pipe: DurationPipe;

  beforeEach(() => {
    pipe = new DurationPipe();
  });

  it('should format milliseconds for durations under 1 second', () => {
    expect(pipe.transform(1000, 1500)).toBe('500ms');
  });

  it('should format seconds for durations of 1 second or more', () => {
    expect(pipe.transform(1000, 3500)).toBe('2.5s');
  });

  it('should format minutes and hours', () => {
    expect(pipe.transform(0, 125_000)).toBe('2m 5s');
    expect(pipe.transform(0, 3_900_000)).toBe('1h 5m');
  });

  it('should handle zero duration', () => {
    expect(pipe.transform(1000, 1000)).toBe('0ms');
  });

  it('should use the clock while there is no end, but never go below zero', () => {
    expect(pipe.transform(clock() - 5000)).toBe('5.0s');
    expect(pipe.transform(clock() + 300)).toBe('0ms');
  });
});
