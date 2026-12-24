import { getAllActionMetadata } from '../action-handler/_decorators/action.decorator';
import { ActionParam } from '../action-handler/types/action-metadata.types';
import '../action-handler/actions/actions.mapping';

type Schema = Record<string, unknown>;

const TEMPLATE = { type: 'string', pattern: '\\{\\{' };

function paramSchema(param: ActionParam): Schema {
  const types: Partial<Record<ActionParam['type'], Schema>> = {
    string: { type: ['string', 'number'] },
    number: { anyOf: [{ type: 'number' }, TEMPLATE] },
    boolean: { anyOf: [{ type: 'boolean' }, TEMPLATE] },
    select: { anyOf: [{ enum: param.options }, TEMPLATE] },
    results: { type: 'array', items: { type: 'string' } },
    object: { anyOf: [{ type: 'object' }, TEMPLATE] },
    any: {},
    actions: { type: 'array', items: { $ref: '#/definitions/action' } },
  };
  return {
    ...(types[param.type] ?? { type: 'string' }),
    title: param.label,
    description: param.description,
    ...(param.default !== undefined && { default: param.default }),
  };
}

/** JSON schema for one workflow or a whole file in config/sites */
export function workflowSchema(root: 'workflow' | 'file'): Schema {
  const actions = Object.values(getAllActionMetadata());

  const definitions = {
    action: {
      type: 'object',
      required: ['name', 'action'],
      properties: {
        name: {
          type: 'string',
          description:
            'Unique name. Later actions read the result as {{previousData.<name>}}.',
        },
        action: {
          description: 'What to do.',
          oneOf: actions.map(({ name, description }) => ({
            const: name,
            description,
          })),
        },
        params: { type: 'object' },
      },
      allOf: actions.map(({ name, params }) => {
        const required = params.filter((p) => p.required).map((p) => p.name);
        return {
          if: { properties: { action: { const: name } } },
          then: {
            ...(required.length > 0 && { required: ['params'] }),
            properties: {
              params: {
                type: 'object',
                ...(required.length > 0 && { required }),
                properties: Object.fromEntries(
                  params.map((param) => [param.name, paramSchema(param)]),
                ),
              },
            },
          },
        };
      }),
    },
    step: {
      type: 'object',
      required: ['name', 'actions'],
      properties: {
        name: { type: 'string' },
        actions: { type: 'array', items: { $ref: '#/definitions/action' } },
      },
    },
    trigger: {
      type: 'object',
      required: ['type'],
      properties: {
        type: { enum: ['manual', 'cron', 'startup', 'api', 'webhook'] },
        enabled: { type: 'boolean', default: true },
        expression: {
          type: 'string',
          description: 'Schedule for "cron", for example "0 9 * * 1-5".',
        },
        timezone: { type: 'string', default: 'Europe/Berlin' },
        delay: {
          type: 'number',
          default: 5000,
          description: 'Wait time in ms for "startup".',
        },
      },
    },
    variable: {
      type: 'object',
      required: ['name', 'type'],
      properties: {
        name: {
          type: 'string',
          description: 'Available as {{variables.<name>}}.',
        },
        label: { type: 'string' },
        type: {
          enum: [
            'string',
            'password',
            'number',
            'boolean',
            'email',
            'url',
            'select',
          ],
        },
        description: { type: 'string' },
        required: { type: 'boolean', default: false },
        default: { type: ['string', 'number', 'boolean'] },
        placeholder: { type: 'string' },
        pattern: { type: 'string' },
        options: {
          type: 'array',
          items: {
            type: 'object',
            required: ['value', 'label'],
            properties: {
              value: { type: ['string', 'number', 'boolean'] },
              label: { type: 'string' },
            },
          },
        },
        optionsExpression: {
          type: 'string',
          description: 'JSONata expression that returns the options.',
        },
        secretRef: {
          type: 'string',
          description: 'Name of the secret that provides the value.',
        },
      },
    },
    workflow: {
      type: 'object',
      required: ['id', 'steps'],
      properties: {
        id: { type: 'string', pattern: '^[a-zA-Z0-9][\\w.-]*$' },
        metadata: {
          type: 'object',
          properties: {
            description: { type: 'string' },
            version: { type: 'string' },
            author: { type: 'string' },
            email: { type: 'string' },
            icon: {
              type: 'string',
              description:
                'For example "lucide:globe", "selfhst:amazon" or an image URL.',
            },
            category: { type: 'string' },
            tags: { type: 'array', items: { type: 'string' } },
            disabled: { type: 'boolean', default: false },
            triggers: {
              type: 'array',
              items: { $ref: '#/definitions/trigger' },
            },
            variables: {
              type: 'array',
              items: { $ref: '#/definitions/variable' },
            },
          },
        },
        steps: { type: 'array', items: { $ref: '#/definitions/step' } },
      },
    },
  };

  const list = { type: 'array', items: { $ref: '#/definitions/workflow' } };
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    definitions,
    ...(root === 'workflow'
      ? { allOf: [{ $ref: '#/definitions/workflow' }] }
      : {
          anyOf: [
            list,
            {
              type: 'object',
              required: ['scrapes'],
              properties: { $schema: { type: 'string' }, scrapes: list },
            },
          ],
        }),
  };
}
