import { applyEdits, modify } from 'jsonc-parser';
import { isDeepStrictEqual } from 'util';

type Path = (string | number)[];

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

function set(text: string, path: Path, value: unknown, insert = false): string {
  return applyEdits(
    text,
    modify(text, path, value, {
      isArrayInsertion: insert,
      formattingOptions: {
        insertSpaces: true,
        tabSize: 2,
        eol: text.includes('\r\n') ? '\r\n' : '\n',
      },
    }),
  );
}

/**
 * Changes only what differs, so comments and formatting of everything else in
 * the file stay as they are.
 */
export function updateJsonc(
  text: string,
  path: Path,
  before: unknown,
  after: unknown,
): string {
  if (isDeepStrictEqual(before, after)) return text;

  if (isObject(before) && isObject(after)) {
    for (const key of Object.keys({ ...before, ...after })) {
      text = updateJsonc(text, [...path, key], before[key], after[key]);
    }
    return text;
  }

  if (Array.isArray(before) && Array.isArray(after) && before.length > 0) {
    let start = 0;
    while (
      start < Math.min(before.length, after.length) &&
      isDeepStrictEqual(before[start], after[start])
    ) {
      start++;
    }
    let end = 0;
    while (
      end < Math.min(before.length, after.length) - start &&
      isDeepStrictEqual(before.at(-1 - end), after.at(-1 - end))
    ) {
      end++;
    }
    const removed = before.length - end - start;
    const added = after.length - end - start;
    const shared = Math.min(removed, added);
    for (let i = start; i < start + shared; i++) {
      text = updateJsonc(text, [...path, i], before[i], after[i]);
    }
    for (let i = start + removed - 1; i >= start + shared; i--) {
      text = set(text, [...path, i], undefined);
    }
    for (let i = start + shared; i < start + added; i++) {
      text = set(text, [...path, i], after[i], true);
    }
    return text;
  }

  return set(text, path, after);
}
