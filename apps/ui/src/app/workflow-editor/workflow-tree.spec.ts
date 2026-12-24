import { describe, expect, it } from 'vitest';
import { ActionMetadataMap, WorkflowDefinition } from '@scrape-dojo/shared';
import {
  availableData,
  copyAction,
  getAt,
  moveAt,
  removeAt,
  renameAction,
  runActionAt,
  setAt,
} from './workflow-tree';

const definition: WorkflowDefinition = {
  id: 'shop',
  metadata: { variables: [{ name: 'limit', label: 'Limit', type: 'number' }] },
  steps: [
    {
      name: 'Read',
      actions: [
        { name: 'open', action: 'navigate', params: { url: 'x' } },
        { name: 'items', action: 'getAll', params: { selector: 'li' } },
        {
          name: 'each',
          action: 'loop',
          params: {
            elementKey: 'items',
            actions: [
              {
                name: 'price',
                action: 'extract',
                params: { element: 'items' },
              },
              {
                name: 'log',
                action: 'logger',
                params: {
                  message: '{{previousData.items}} {{previousData.items-2}}',
                },
              },
            ],
          },
        },
      ],
    },
  ],
};
const LIST = ['steps', 0, 'actions'];
const LOOP = [...LIST, 2, 'params', 'actions'];
const catalogue = {
  getAll: { result: 'list', params: [] },
  extract: { result: 'text', params: [] },
  loop: {
    result: 'passes',
    params: [
      { name: 'elementKey', type: 'result' },
      { name: 'actions', type: 'actions' },
    ],
  },
} as unknown as ActionMetadataMap;
const names = (root: WorkflowDefinition, list = LIST) =>
  getAt(root, list).map((a: any) => a.name);

describe('workflow tree', () => {
  it('changes a copy and removes keys', () => {
    const next = setAt(definition, [...LIST, 0, 'params', 'url'], undefined);
    expect(getAt(next, [...LIST, 0]).params).toEqual({});
    expect(getAt(definition, [...LIST, 0]).params).toEqual({ url: 'x' });
  });

  it('moves within a list', () => {
    expect(names(moveAt(definition, [...LIST, 0], LIST, 2)!.root)).toEqual([
      'items',
      'open',
      'each',
    ]);
    const back = moveAt(definition, [...LIST, 2], LIST, 0)!;
    expect(names(back.root)).toEqual(['each', 'open', 'items']);
    expect(back.path).toEqual([...LIST, 0]);
  });

  it('moves into and out of a loop, but never into itself', () => {
    const into = moveAt(definition, [...LIST, 0], LOOP, 1)!;
    expect(into.path).toEqual([...LIST, 1, 'params', 'actions', 1]);
    expect(names(into.root, into.path.slice(0, -1) as any)).toEqual([
      'price',
      'open',
      'log',
    ]);
    const out = moveAt(definition, [...LOOP, 0], LIST, 0)!;
    expect(names(out.root)).toEqual(['price', 'open', 'items', 'each']);
    expect(moveAt(definition, [...LIST, 2], LOOP, 0)).toBeNull();
  });

  it('offers only data that already exists', () => {
    const inside = availableData(definition, [...LOOP, 1], catalogue);
    expect(inside.map((d) => d.expression)).toEqual([
      'currentData.each.value',
      'currentData.each.index',
      'previousData.price',
      'previousData.each',
      'previousData.items',
      'variables.limit',
    ]);
    expect(
      availableData(definition, [...LIST, 0], catalogue).map((d) => d.name),
    ).toEqual(['limit']);
  });

  it('renames references along with an action', () => {
    const next = renameAction(definition, [...LIST, 1], 'products', catalogue);
    expect(getAt(next, [...LIST, 2]).params.elementKey).toBe('products');
    expect(getAt(next, [...LOOP, 0]).params.element).toBe('products');
    expect(getAt(next, [...LOOP, 1]).params.message).toBe(
      '{{previousData.products}} {{previousData.items-2}}',
    );
  });

  it('gives copies new names, also inside', () => {
    const copy = copyAction(definition, getAt(definition, [...LIST, 2]));
    expect(copy.name).toBe('each2');
    expect((copy.params!['actions'] as any[]).map((a) => a.name)).toEqual([
      'price2',
      'log2',
    ]);
  });

  it('finds the last pass of a loop in a run', () => {
    const child = (status: string) => ({
      name: 'price',
      actionType: 'extract',
      status,
    });
    const run: any = {
      steps: [
        {
          actions: [
            { name: 'open', actionType: 'navigate' },
            { name: 'items', actionType: 'getAll' },
            {
              name: 'each',
              actionType: 'loop',
              loopIterations: [
                { status: 'success', childActions: [child('success')] },
                { status: 'running', childActions: [child('running')] },
                { status: 'pending', childActions: [child('pending')] },
              ],
            },
          ],
        },
      ],
    };
    expect(runActionAt(run, definition, [...LOOP, 0])?.status).toBe('running');
    const changed = removeAt(definition, [...LIST, 0]);
    expect(runActionAt(run, changed, [...LIST, 0])).toBeUndefined();
  });
});
