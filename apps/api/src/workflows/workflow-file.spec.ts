import { parse } from 'jsonc-parser';
import { updateJsonc } from './workflow-file';

const text = `[
  // Login
  {
    "id": "a", // stays
    "steps": [
      // first
      { "name": "one", "n": 1 },
      // second
      { "name": "two", "n": 2 },
      // third
      { "name": "three", "n": 3 }
    ]
  }
]
`;
const [before] = parse(text);
const change = (edit: (copy: any) => void) => {
  const after = structuredClone(before);
  edit(after);
  const result = updateJsonc(text, [0], before, after);
  expect(parse(result)[0]).toEqual(after);
  return result;
};

describe('updateJsonc', () => {
  it('leaves the text alone when nothing changed', () => {
    expect(change(() => undefined)).toBe(text);
  });

  it('changes a single value only', () => {
    expect(change((w) => (w.steps[1].n = 5))).toBe(
      text.replace('"n": 2', '"n": 5'),
    );
  });

  it('keeps comments when entries are added, removed or moved', () => {
    const added = change((w) => w.steps.splice(1, 0, { name: 'new' }));
    const removed = change((w) => w.steps.splice(0, 1));
    const moved = change((w) => w.steps.reverse());
    change((w) => (w.steps = []));
    change((w) => w.steps.push({ name: 'four' }, { name: 'five' }));
    for (const result of [added, removed, moved]) {
      expect(result).toContain('// Login');
      expect(result).toContain('// stays');
      expect(result).toContain('// third');
    }
  });

  it('adds and removes keys', () => {
    change((w) => (w.metadata = { triggers: [{ type: 'manual' }] }));
    change((w) => delete w.steps[0].n);
  });

  it('removes a whole workflow from a file', () => {
    const two = '{ "scrapes": [{ "id": "a" }, /* b */ { "id": "b" }] }';
    const result = updateJsonc(two, ['scrapes', 0], { id: 'a' }, undefined);
    expect(parse(result)).toEqual({ scrapes: [{ id: 'b' }] });
  });
});
