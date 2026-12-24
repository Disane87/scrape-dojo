import * as fs from 'fs';
import { parse } from 'jsonc-parser';
import * as path from 'path';
import { actionsMapping } from '../action-handler/actions/actions.mapping';
import { getAllActionMetadata } from '../action-handler/_decorators/action.decorator';
import { workflowSchema } from './workflow-schema';
import { validateWorkflow } from './workflow-validator';

const manual = { triggers: [{ type: 'manual' }] };
const workflow = (actions: unknown[], metadata: object = manual) => ({
  id: 'test',
  metadata,
  steps: [{ name: 'Step', actions }],
});
const codes = (definition: unknown, stored?: string[]) =>
  validateWorkflow(definition, stored).map((issue) => issue.code);
const log = (message: string, name = 'log') => ({
  name,
  action: 'logger',
  params: { message },
});

describe('validateWorkflow', () => {
  it('describes the parameters of every action', () => {
    const catalogue = getAllActionMetadata();
    for (const name of Object.keys(actionsMapping)) {
      expect(catalogue[name]?.params, name).toBeDefined();
      if (name !== 'screenshot') {
        expect(catalogue[name].params.length, name).toBeGreaterThan(0);
      }
    }
  });

  it('matches the schema file for editors (pnpm create:schema)', () => {
    const file = path.join(__dirname, '../../../../config/scrapes.schema.json');
    expect(JSON.parse(fs.readFileSync(file, 'utf-8'))).toEqual(
      workflowSchema('file'),
    );
  });

  it('accepts the bundled workflows', () => {
    const sites = path.join(__dirname, '../../../../config/sites');
    const files = fs
      .readdirSync(sites, { recursive: true })
      .map(String)
      .filter((file) => file.endsWith('.jsonc'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const content = parse(fs.readFileSync(path.join(sites, file), 'utf-8'));
      for (const definition of content.scrapes ?? content) {
        const errors = validateWorkflow(definition).filter(
          (issue) => issue.severity === 'error',
        );
        expect(errors, file).toEqual([]);
      }
    }
  });

  it.each([
    [null, ['structure']],
    [{ id: '../evil', steps: [] }, ['id']],
    [{ id: 'a' }, ['structure']],
    [{ id: 'a', steps: [null] }, ['structure']],
    [{ id: 'a', steps: [{ name: 's', actions: {} }] }, ['structure']],
    [{ id: 'a', metadata: { triggers: 'manual' }, steps: [] }, ['structure']],
    [
      workflow([{ name: 'l', action: 'loop', params: { actions: [1] } }]),
      ['structure'],
    ],
  ])('reports a broken structure: %j', (definition, expected) => {
    expect(codes(definition)).toEqual(expected);
  });

  it('checks names, actions, required parameters and types', () => {
    expect(
      codes(
        workflow([
          { name: 'a', action: 'fly' },
          { name: 'b', action: 'navigate' },
          { name: 'c', action: 'delay', params: { time: 'soon' } },
          { name: 'd', action: 'delay', params: { time: '{{variables.t}}' } },
          { action: 'screenshot' },
          { name: 'e', action: 'logger', params: { message: 'x', lvl: 1 } },
          { name: 'f', action: 'logger', params: { message: 'x', level: 'y' } },
          { name: 'g', action: 'click', params: {} },
          { name: 'h', action: 'click', params: { element: '$loopItem' } },
        ]),
        ['T'],
      ),
    ).toEqual([
      'unknownAction',
      'missingParam',
      'wrongType',
      'missingName',
      'unknownParam',
      'wrongType',
      'missingParam',
    ]);
  });

  it('checks templates and expressions', () => {
    expect(
      codes(
        workflow([
          log('{{firstRun'),
          log('{{shout firstRun}}', 'b'),
          { name: 'c', action: 'transform', params: { expression: '[1' } },
          log('{{#if (eq 1 1)}}yes{{/if}} {{add 1 2}}', 'd'),
        ]),
      ),
    ).toEqual(['template', 'template', 'expression']);
  });

  it('follows references through loops', () => {
    const loop = {
      name: 'each',
      action: 'loop',
      params: {
        elementKey: 'items',
        actions: [
          log('{{previousData.later}} {{currentData.each.value}}', 'first'),
          { name: 'later', action: 'screenshot' },
        ],
      },
    };
    const items = {
      name: 'items',
      action: 'getAll',
      params: { selector: 'li' },
    };
    expect(codes(workflow([items, loop]))).toEqual([]);
    expect(codes(workflow([loop, items]))).toEqual(['unknownReference']);
    expect(
      codes(workflow([log('{{currentData.each.value}} {{previousData.no}}')])),
    ).toEqual(['unknownReference', 'unknownLoop']);
  });

  it('warns about unknown variables, missing triggers and double names', () => {
    expect(
      codes(workflow([log('{{variables.who}}'), log('again')], {})),
    ).toEqual(['noTrigger', 'unknownVariable', 'duplicateName']);
  });

  it('checks the schedule', () => {
    const cron = (expression: string) =>
      workflow([log('x')], { triggers: [{ type: 'cron', expression }] });
    expect(codes(cron('0 9 * * 1-5'))).toEqual([]);
    expect(codes(cron('every day'))).toEqual(['cron']);
  });
});
