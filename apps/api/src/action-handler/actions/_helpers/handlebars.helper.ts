import Handlebars from 'handlebars';
import jsonata from 'jsonata';

// Register the "year" helper
Handlebars.registerHelper('year', () => {
  // Return the current year dynamically
  return new Date().getFullYear();
});

// Register the "subtract" helper
Handlebars.registerHelper(
  'subtract',
  (value: number, number: number): number => {
    return value - number;
  },
);

Handlebars.registerHelper('add', (value: number, number: number): number => {
  return value + number;
});

Handlebars.registerHelper('hasValue', (value: any): boolean => {
  return !!(value !== undefined && value !== null);
});

Handlebars.registerHelper('hasNoValue', (value: any): boolean => {
  return !!(value === undefined || value === null);
});

// Register the "subtract" helper
Handlebars.registerHelper(
  'multiply',
  (value: number, number: number): number => {
    return value * number;
  },
);

// Register the "subtract" helper
Handlebars.registerHelper('not', (value: boolean): boolean => {
  return !value;
});

// Register comparison helpers
Handlebars.registerHelper('eq', (a: any, b: any): boolean => {
  return a === b;
});

Handlebars.registerHelper('ne', (a: any, b: any): boolean => {
  return a !== b;
});

Handlebars.registerHelper('isUndefined', (value: any): boolean => {
  return value === undefined;
});

Handlebars.registerHelper('isDefined', (value: any): boolean => {
  return value !== undefined;
});

// Register typeof helper
Handlebars.registerHelper('typeof', (value: any): string => {
  return typeof value;
});

/** Context key under which an action collects the pending `jsonata` helper results. */
export const PENDING_JSONATA = Symbol('pendingJsonata');

const JSONATA_TOKEN = /@@jsonata:(\d+)@@/g;

// JSONata evaluates asynchronously but Handlebars renders synchronously. The helper
// therefore leaves a token behind that BaseAction.resolveAsyncParams() fills in.
Handlebars.registerHelper(
  'jsonata',
  (data: any, expression: string, options: Handlebars.HelperOptions) => {
    const pending: Promise<string>[] = options?.data?.root?.[PENDING_JSONATA];
    if (!pending) return 'Error: jsonata is only available in action params';

    pending.push(evaluateToString(data, expression));
    return `@@jsonata:${pending.length - 1}@@`;
  },
);

async function evaluateToString(
  data: any,
  expression: string,
): Promise<string> {
  try {
    return JSON.stringify(await jsonata(expression).evaluate(data)) ?? '';
  } catch (error) {
    return `Error: ${error.message}`;
  }
}

/** Replaces the tokens left by the `jsonata` helper, recursing into plain objects and arrays. */
export function replaceJsonataTokens(
  value: unknown,
  results: string[],
): unknown {
  if (typeof value === 'string') {
    return value.replace(JSONATA_TOKEN, (_, index) => results[Number(index)]);
  }
  if (Array.isArray(value)) {
    return value.map((item) => replaceJsonataTokens(item, results));
  }
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        replaceJsonataTokens(v, results),
      ]),
    );
  }
  return value;
}

const JSONATA_ESCAPES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '\\u0022',
  '#x27': '\\u0027',
  '#x60': '`',
  '#x3D': '=',
};

/** Turns the HTML escapes Handlebars adds into ones that are valid inside a JSONata string. */
export function htmlEscapesToJsonata(rendered: string): string {
  return rendered.replace(
    /&(amp|lt|gt|quot|#x27|#x60|#x3D);/g,
    (_, name) => JSONATA_ESCAPES[name],
  );
}

// Export Handlebars for use in other files
export default Handlebars;
