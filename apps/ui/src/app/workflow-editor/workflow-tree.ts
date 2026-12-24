import {
  ActionMetadataMap,
  RunActionItem,
  RunHistoryItem,
  WorkflowAction,
  WorkflowDefinition,
} from '@scrape-dojo/shared';

/** Position in der Definition, wie sie auch die Prüfung der API meldet */
export type Path = readonly (string | number)[];

export const samePath = (a: Path | null, b: Path | null): boolean =>
  !!a && !!b && a.length === b.length && a.every((key, i) => key === b[i]);

const startsWith = (path: Path, start: Path): boolean =>
  samePath(path.slice(0, start.length), start);

export function getAt(root: unknown, path: Path): any {
  return path.reduce<any>((value, key) => value?.[key], root);
}

/** Kopie mit neuem Wert; `undefined` entfernt den Schlüssel */
export function setAt<T>(root: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const [key, ...rest] = path;
  const copy: any = Array.isArray(root) ? [...root] : { ...root };
  const next = setAt(copy[key], rest, value);
  if (next === undefined) delete copy[key];
  else copy[key] = next;
  return copy;
}

export function insertAt<T>(
  root: T,
  list: Path,
  index: number,
  item: unknown,
): T {
  const items = getAt(root, list) ?? [];
  return setAt(root, list, items.toSpliced(index, 0, item));
}

export function removeAt<T>(root: T, path: Path): T {
  const list = path.slice(0, -1);
  return setAt(root, list, getAt(root, list).toSpliced(path.at(-1), 1));
}

/** Verschiebt ein Listenelement; `null`, wenn es in sich selbst landen würde */
export function moveAt<T>(
  root: T,
  from: Path,
  list: Path,
  index: number,
): { root: T; path: Path } | null {
  if (startsWith(list, from)) return null;
  const source = from.slice(0, -1);
  const position = from.at(-1) as number;
  // Das Entfernen verschiebt alles, was in derselben Liste dahinter liegt
  const target = [...list];
  if (samePath(source, list)) {
    if (index > position) index--;
  } else if (startsWith(list, source)) {
    const parent = list[source.length] as number;
    if (parent > position) target[source.length] = parent - 1;
  }
  return {
    root: insertAt(removeAt(root, from), target, index, getAt(root, from)),
    path: [...target, index],
  };
}

export interface ActionAt {
  action: WorkflowAction;
  path: Path;
  /** Namen der umgebenden Schleifen, die innerste zuletzt */
  loops: string[];
}

/** Alle Aktionen in der Reihenfolge, in der sie laufen */
export function listActions(definition: WorkflowDefinition): ActionAt[] {
  const walk = (
    actions: WorkflowAction[],
    list: Path,
    loops: string[],
  ): ActionAt[] =>
    actions.flatMap((action, i) => {
      const path = [...list, i];
      const children = action.params?.['actions'];
      return [
        { action, path, loops },
        ...(Array.isArray(children)
          ? walk(
              children,
              [...path, 'params', 'actions'],
              [...loops, action.name],
            )
          : []),
      ];
    });
  return definition.steps.flatMap((step, i) =>
    walk(step.actions, ['steps', i, 'actions'], []),
  );
}

export function uniqueName(definition: WorkflowDefinition, base: string) {
  const names = new Set(listActions(definition).map((a) => a.action.name));
  let name = base;
  for (let i = 2; names.has(name); i++) name = `${base}${i}`;
  return name;
}

/** Vergibt neue Namen, auch in verschachtelten Aktionen */
export function copyAction(
  definition: WorkflowDefinition,
  action: WorkflowAction,
): WorkflowAction {
  let known = definition;
  const rename = (original: WorkflowAction): WorkflowAction => {
    const copy = { ...original, name: uniqueName(known, original.name) };
    known = insertAt(known, ['steps', 0, 'actions'], 0, {
      ...copy,
      params: {},
    });
    const children = original.params?.['actions'];
    if (!Array.isArray(children)) return copy;
    return {
      ...copy,
      params: { ...original.params, actions: children.map(rename) },
    };
  };
  return rename(structuredClone(action));
}

export interface AvailableData {
  /** Zum Einsetzen in ein Feld */
  expression: string;
  name: string;
  source: 'result' | 'loop' | 'variable';
  /** Aktion, von der das Ergebnis stammt */
  action?: string;
}

/** Was an dieser Stelle schon bekannt ist */
export function availableData(
  definition: WorkflowDefinition,
  path: Path,
  catalogue: ActionMetadataMap,
): AvailableData[] {
  const actions = listActions(definition);
  const position = actions.findIndex((entry) => samePath(entry.path, path));
  if (position < 0) return [];

  const loops = actions[position].loops.flatMap((name) =>
    ['value', 'index'].map((key) => ({
      expression: `currentData.${name}.${key}`,
      name: `${name}.${key}`,
      source: 'loop' as const,
    })),
  );
  const results = actions
    .slice(0, position)
    .filter(({ action }) => action.name && catalogue[action.action]?.result)
    .map(({ action }) => ({
      expression: `previousData.${action.name}`,
      name: action.name,
      source: 'result' as const,
      action: action.action,
    }))
    .reverse();
  const variables = (definition.metadata?.variables ?? []).map(({ name }) => ({
    expression: `variables.${name}`,
    name,
    source: 'variable' as const,
  }));
  return [...loops, ...results, ...variables];
}

/** Benennt eine Aktion um und zieht alle Verweise auf ihr Ergebnis nach */
export function renameAction(
  definition: WorkflowDefinition,
  path: Path,
  name: string,
  catalogue: ActionMetadataMap,
): WorkflowDefinition {
  const old = getAt(definition, path).name;
  let next = setAt(definition, [...path, 'name'], name);
  const actions = listActions(next);
  if (!old || !name || actions.some((a) => a.action.name === old)) return next;

  const reference = new RegExp(
    `\\b(previousData|currentData)\\.${old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`,
    'g',
  );
  const replace = (value: unknown): unknown => {
    if (typeof value === 'string')
      return value.replace(reference, `$1.${name}`);
    if (Array.isArray(value)) return value.map(replace);
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, entry]) => [key, replace(entry)]),
      );
    }
    return value;
  };

  for (const { action, path: at } of actions) {
    for (const [key, value] of Object.entries(action.params ?? {})) {
      const param = catalogue[action.action]?.params?.find(
        (p) => p.name === key,
      );
      if (param?.type === 'actions') continue;
      const named =
        param?.type === 'result' ||
        param?.type === 'results' ||
        key === 'element';
      const updated = !named
        ? replace(value)
        : Array.isArray(value)
          ? value.map((entry) => (entry === old ? name : replace(entry)))
          : value === old
            ? name
            : replace(value);
      if (JSON.stringify(updated) !== JSON.stringify(value)) {
        next = setAt(next, [...at, 'params', key], updated);
      }
    }
  }
  return next;
}

/** Passende Aktion eines Laufs, sofern sich der Workflow seitdem nicht geändert hat */
export function runActionAt(
  run: RunHistoryItem | undefined,
  definition: WorkflowDefinition,
  path: Path,
): RunActionItem | undefined {
  const [, step, , index, ...nested] = path as number[];
  const same = (item: RunActionItem | undefined, at: Path) => {
    const action = getAt(definition, at);
    return item?.actionType === action?.action &&
      (!action?.name || item?.name === action.name)
      ? item
      : undefined;
  };
  let at: Path = path.slice(0, 4);
  let item = same(run?.steps?.[step]?.actions?.[index], at);
  for (let i = 0; item && i < nested.length; i += 3) {
    at = [...at, ...nested.slice(i, i + 3)];
    const passes = item.loopIterations?.filter((p) => p.status !== 'pending');
    const children = passes?.at(-1)?.childActions ?? item.nestedActions;
    item = same(children?.[nested[i + 2]], at);
  }
  return item;
}
