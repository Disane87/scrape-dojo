/**
 * Column in milliseconds. SQLite fills create and update dates itself, as UTC
 * text like "2026-01-31 12:00:00".
 */
export const epochMs = {
  to: (value: unknown) => value,
  from: (value: unknown): number => {
    const ms = Number(value);
    return Number.isFinite(ms)
      ? ms
      : Date.parse(`${String(value).replace(' ', 'T')}Z`);
  },
};
