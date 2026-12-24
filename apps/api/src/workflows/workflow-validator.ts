import { CronExpressionParser } from 'cron-parser';
import jsonata from 'jsonata';
import Handlebars from '../action-handler/actions/_helpers/handlebars.helper';
import { getAllActionMetadata } from '../action-handler/_decorators/action.decorator';
import { ActionParam } from '../action-handler/types/action-metadata.types';
import '../action-handler/actions/actions.mapping';
import {
  WorkflowAction,
  WorkflowDefinition,
  WorkflowIssue,
} from './workflow.types';

type Path = (string | number)[];

export const WORKFLOW_ID = /^[a-zA-Z0-9][\w.-]*$/;

/** Issues that make a definition unusable, even as a draft */
export const BLOCKING_CODES = ['structure', 'id'];

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const isTemplate = (value: unknown): value is string =>
  typeof value === 'string' && value.includes('{{');

const label = (action: WorkflowAction): string => action.name || action.action;

/** Checks a workflow without running it. An empty list means: ready to run. */
export function validateWorkflow(
  definition: unknown,
  storedVariables: string[] = [],
): WorkflowIssue[] {
  const issues = checkStructure(definition);
  if (issues.length > 0) return issues;
  return new WorkflowCheck(
    definition as WorkflowDefinition,
    storedVariables,
  ).run();
}

function checkStructure(definition: unknown): WorkflowIssue[] {
  const issues: WorkflowIssue[] = [];
  const fail = (path: Path, message: string, code = 'structure') =>
    issues.push({ severity: 'error', code, path, message });

  if (!isObject(definition)) {
    fail([], 'The workflow must be an object with "id" and "steps".');
    return issues;
  }
  if (typeof definition.id !== 'string' || !WORKFLOW_ID.test(definition.id)) {
    fail(
      ['id'],
      '"id" is required and may only contain letters, digits, ".", "-" and "_".',
      'id',
    );
  }
  if (definition.metadata !== undefined && !isObject(definition.metadata)) {
    fail(['metadata'], '"metadata" must be an object.');
  }
  for (const key of ['triggers', 'variables']) {
    const list = (definition.metadata as Record<string, unknown>)?.[key];
    if (list === undefined) continue;
    if (!Array.isArray(list) || !list.every(isObject)) {
      fail(['metadata', key], `"metadata.${key}" must be a list of objects.`);
    }
  }

  const checkActions = (actions: unknown, path: Path) => {
    if (!Array.isArray(actions)) {
      fail(path, `"${path.join('.')}" must be a list of actions.`);
      return;
    }
    actions.forEach((action, index) => {
      const at = [...path, index];
      if (!isObject(action)) {
        fail(at, `"${at.join('.')}" must be an object.`);
      } else if (action.params !== undefined && !isObject(action.params)) {
        fail([...at, 'params'], `"${at.join('.')}.params" must be an object.`);
      } else if (action.action === 'loop' && action.params) {
        const children = (action.params as Record<string, unknown>).actions;
        if (children !== undefined) {
          checkActions(children, [...at, 'params', 'actions']);
        }
      }
    });
  };

  if (!Array.isArray(definition.steps)) {
    fail(['steps'], '"steps" must be a list.');
  } else {
    definition.steps.forEach((step, index) => {
      if (!isObject(step)) {
        fail(['steps', index], `"steps.${index}" must be an object.`);
      } else {
        checkActions(step.actions, ['steps', index, 'actions']);
      }
    });
  }
  return issues;
}

class WorkflowCheck {
  private readonly issues: WorkflowIssue[] = [];
  private readonly catalogue = getAllActionMetadata();
  /** Results that exist at the current position */
  private readonly known = new Set<string>(['firstRun']);
  private readonly variables: Set<string>;

  constructor(
    private readonly workflow: WorkflowDefinition,
    storedVariables: string[],
  ) {
    const declared = (workflow.metadata?.variables ?? []).map((v) => v.name);
    this.variables = new Set(
      [...declared, ...storedVariables].map((name) =>
        String(name).toLowerCase(),
      ),
    );
  }

  run(): WorkflowIssue[] {
    this.checkTriggers();
    (this.workflow.metadata?.variables ?? []).forEach((variable, index) => {
      if (variable.name) return;
      this.error(
        'missingName',
        ['metadata', 'variables', index, 'name'],
        `Variable ${index + 1} needs a name.`,
      );
    });
    if (this.workflow.steps.length === 0) {
      this.warn('noSteps', ['steps'], 'The workflow has no steps.');
    }
    this.workflow.steps.forEach((step, index) => {
      if (!step.name) {
        this.warn(
          'missingName',
          ['steps', index, 'name'],
          `Step ${index + 1} has no name.`,
        );
      }
      this.checkActions(step.actions, ['steps', index, 'actions'], []);
    });
    return this.issues;
  }

  private checkTriggers(): void {
    const triggers = this.workflow.metadata?.triggers ?? [];
    if (triggers.length === 0) {
      this.warn(
        'noTrigger',
        ['metadata', 'triggers'],
        'The workflow cannot be started: add a trigger, for example { "type": "manual" }.',
      );
    }
    triggers.forEach((trigger, index) => {
      if (trigger.type !== 'cron' || !trigger.expression) return;
      try {
        CronExpressionParser.parse(trigger.expression, {
          tz: trigger.timezone,
        }).next();
      } catch (error) {
        this.error(
          'cron',
          ['metadata', 'triggers', index, 'expression'],
          `"${trigger.expression}" is not a valid schedule: ${error.message}`,
          { value: trigger.expression, reason: error.message },
        );
      }
    });
  }

  private checkActions(
    actions: WorkflowAction[],
    path: Path,
    loops: string[],
  ): void {
    actions.forEach((action, index) => {
      const at = [...path, index];
      const meta = this.catalogue[action.action];
      if (!action.name) {
        // Ohne Namen läuft die Aktion, nur ihr Ergebnis ist nicht erreichbar
        if (meta?.result) {
          this.warn(
            'missingName',
            [...at, 'name'],
            `The ${action.action} action at ${at.join('.')} has no name, so its result cannot be used.`,
            { name: action.action },
          );
        }
      } else if (this.known.has(action.name) && !loops.length) {
        this.warn(
          'duplicateName',
          [...at, 'name'],
          `"${label(action)}" is used more than once. The later result replaces the earlier one.`,
          { name: label(action) },
        );
      }

      if (!meta) {
        this.error(
          'unknownAction',
          [...at, 'action'],
          `"${label(action)}": there is no action "${action.action}". Available: ${Object.keys(this.catalogue).join(', ')}.`,
          { name: label(action), action: String(action.action) },
        );
      } else {
        this.checkParams(action, meta.params, [...at, 'params'], loops);
      }
      if (action.name) this.known.add(action.name);
    });
  }

  private checkParams(
    action: WorkflowAction,
    definitions: ActionParam[],
    path: Path,
    loops: string[],
  ): void {
    const params = action.params ?? {};

    for (const key of Object.keys(params)) {
      if (definitions.some((definition) => definition.name === key)) continue;
      this.warn(
        'unknownParam',
        [...path, key],
        `"${label(action)}": ${action.action} has no parameter "${key}".`,
        { name: label(action), param: key },
      );
    }

    for (const definition of definitions) {
      const value = params[definition.name];
      const at = [...path, definition.name];
      if (this.isMissing(value, definition)) {
        const required =
          definition.required ||
          (definition.requiredUnless && !params[definition.requiredUnless]);
        if (required) {
          this.error(
            'missingParam',
            at,
            `"${label(action)}": "${definition.name}" is required.`,
            { name: label(action), param: definition.name },
          );
        }
        continue;
      }
      if (definition.type === 'actions') {
        const children = value as WorkflowAction[];
        // Ab dem zweiten Durchlauf kennt die Schleife auch spätere Ergebnisse
        this.collectNames(children).forEach((name) => this.known.add(name));
        this.checkActions(children, at, [...loops, action.name]);
        continue;
      }
      this.checkValue(action, definition, value, at, loops);
    }
  }

  private isMissing(value: unknown, definition: ActionParam): boolean {
    if (value === undefined || value === null) return true;
    return value === '' && definition.type !== 'any';
  }

  private collectNames(actions: WorkflowAction[]): string[] {
    return actions.flatMap((action) => [
      action.name,
      ...this.collectNames((action.params?.actions as WorkflowAction[]) ?? []),
    ]);
  }

  private checkValue(
    action: WorkflowAction,
    definition: ActionParam,
    value: unknown,
    path: Path,
    loops: string[],
  ): void {
    const values = { name: label(action), param: definition.name };
    if (!this.hasRightType(definition, value)) {
      const expected =
        definition.type === 'select'
          ? `one of ${definition.options.join(', ')}`
          : definition.type;
      this.error(
        'wrongType',
        path,
        `"${label(action)}": "${definition.name}" must be ${expected}.`,
        { ...values, expected },
      );
      return;
    }

    if (definition.type === 'expression' && !isTemplate(value)) {
      try {
        jsonata(String(value));
      } catch (error) {
        this.error(
          'expression',
          path,
          `"${label(action)}": the expression in "${definition.name}" is not valid: ${error.message}`,
          { ...values, reason: error.message },
        );
      }
    }

    if (definition.type === 'result' || definition.type === 'results') {
      for (const name of [value].flat().map(String)) {
        if (!name.includes('.') && !isTemplate(name)) {
          this.checkReference(name, action, path);
        }
      }
      return;
    }
    if (
      definition.name === 'element' &&
      value !== '$loopItem' &&
      /^[\w-]+$/.test(String(value))
    ) {
      this.checkReference(String(value), action, path);
    }

    this.checkTexts(value, action, definition, path, loops);
  }

  private hasRightType(definition: ActionParam, value: unknown): boolean {
    if (isTemplate(value)) return definition.type !== 'result';
    switch (definition.type) {
      case 'number':
        return value !== true && value !== false && Number.isFinite(+value);
      case 'boolean':
        return typeof value === 'boolean';
      case 'select':
        return definition.options.includes(value as string);
      case 'results':
        return Array.isArray(value);
      case 'object':
        return isObject(value);
      case 'any':
        return true;
      case 'string':
        return typeof value === 'string' || typeof value === 'number';
      default:
        return typeof value === 'string';
    }
  }

  /** Checks templates and references in a value, however deep it is nested */
  private checkTexts(
    value: unknown,
    action: WorkflowAction,
    definition: ActionParam,
    path: Path,
    loops: string[],
  ): void {
    if (Array.isArray(value) || isObject(value)) {
      for (const [key, entry] of Object.entries(value)) {
        this.checkTexts(entry, action, definition, [...path, key], loops);
      }
      return;
    }
    if (typeof value !== 'string') return;
    if (isTemplate(value)) this.checkTemplate(value, action, path);
    if (!isTemplate(value) && definition.type !== 'expression') return;
    // Das Karten-Template sieht nur die eigenen Daten
    if (definition.name === 'template') return;

    for (const [, name] of value.matchAll(/previousData\.([\w-]+)/g)) {
      this.checkReference(name, action, path);
    }
    for (const [, name] of value.matchAll(/currentData\.([\w-]+)/g)) {
      if (loops.includes(name)) continue;
      this.warn(
        'unknownLoop',
        path,
        `"${label(action)}" uses currentData.${name}, but is not inside a loop named "${name}".`,
        { name: label(action), reference: name },
      );
    }
    for (const [, name] of value.matchAll(/\bvariables\.([\w-]+)/g)) {
      if (this.variables.has(name.toLowerCase())) continue;
      this.warn(
        'unknownVariable',
        path,
        `"${label(action)}" uses variables.${name}, which is neither declared in metadata.variables nor stored.`,
        { name: label(action), reference: name },
      );
    }
  }

  private checkReference(
    name: string,
    action: WorkflowAction,
    path: Path,
  ): void {
    if (this.known.has(name) || name.startsWith('var_')) return;
    this.warn(
      'unknownReference',
      path,
      `"${label(action)}" uses the result of "${name}", but no earlier action has this name.`,
      { name: label(action), reference: name },
    );
  }

  private checkTemplate(
    template: string,
    action: WorkflowAction,
    path: Path,
  ): void {
    const report = (reason: string) =>
      this.error(
        'template',
        path,
        `"${label(action)}": the template "${template}" is not valid: ${reason}`,
        { name: label(action), reason },
      );

    const visit = (node: any): void => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(visit);
      // Nur mit Argumenten ist es ein Helfer, sonst ein Wert
      if (node.path?.original && node.params?.length > 0) {
        const helper = String(node.path.original);
        if (!(helper in Handlebars.helpers)) {
          report(`there is no helper "${helper}"`);
        }
      }
      Object.values(node).forEach(visit);
    };

    try {
      visit(Handlebars.parse(template).body);
    } catch (error) {
      report(String(error.message).split('\n')[0]);
    }
  }

  private error(
    code: string,
    path: Path,
    message: string,
    values?: Record<string, string>,
  ): void {
    this.issues.push({ severity: 'error', code, path, message, values });
  }

  private warn(
    code: string,
    path: Path,
    message: string,
    values?: Record<string, string>,
  ): void {
    this.issues.push({ severity: 'warning', code, path, message, values });
  }
}
