import { ActionParam } from './types/action-metadata.types';

const element: ActionParam = {
  name: 'element',
  type: 'string',
  label: 'Search in element',
  description:
    'Element to search in instead of the whole page: the name of an earlier "get" action, "$loopItem" for the current loop element, or a path such as "currentData.myLoop.value".',
  placeholder: '$loopItem',
};

const property: ActionParam = {
  name: 'property',
  type: 'string',
  label: 'Property',
  description:
    'What to read from the element: textContent, innerHTML, outerHTML, href, src, value or any attribute such as data-id.',
  default: 'textContent',
};

const condition: ActionParam = {
  name: 'condition',
  type: 'string',
  label: 'Only if',
  description:
    'Handlebars template. The action only runs when the result is "true".',
  placeholder: '{{hasValue previousData.title}}',
};

const selector = (description: string): ActionParam => ({
  name: 'selector',
  type: 'selector',
  label: 'CSS selector',
  description,
  required: true,
  placeholder: 'h1.title',
});

const timeout = (value: number, description: string): ActionParam => ({
  name: 'timeout',
  type: 'number',
  label: 'Timeout (ms)',
  description,
  default: value,
});

const retries: ActionParam = {
  name: 'retries',
  type: 'number',
  label: 'Retries',
  description: 'How often to try again after a temporary error.',
  default: 2,
};

const failOnError: ActionParam = {
  name: 'failOnError',
  type: 'boolean',
  label: 'Stop on error',
  description: 'Stop the whole workflow when this finally fails.',
  default: false,
};

/**
 * Describes the `params` of every action. The editor, the validation, the REST
 * and MCP interfaces and the JSON schema are all built from this list.
 */
export const actionParams: Record<string, ActionParam[]> = {
  navigate: [
    {
      name: 'url',
      type: 'string',
      label: 'URL',
      description: 'Address of the page to open.',
      required: true,
      placeholder: 'https://example.com',
    },
    {
      name: 'waitUntil',
      type: 'select',
      label: 'Loaded when',
      description: 'When the page counts as loaded.',
      default: 'domcontentloaded',
      options: ['domcontentloaded', 'load', 'networkidle2', 'networkidle0'],
    },
    timeout(30000, 'How long to wait for the page.'),
  ],

  click: [
    {
      ...selector('Element to click.'),
      required: false,
      requiredUnless: 'element',
    },
    {
      ...element,
      label: 'Element',
      description:
        'Click this element instead: the name of an earlier "get" action or "$loopItem" for the current loop element.',
    },
    {
      name: 'optional',
      type: 'boolean',
      label: 'Optional',
      description: 'Continue without an error when the element is missing.',
      default: false,
    },
    timeout(30000, 'How long to wait for the element.'),
  ],

  type: [
    selector('Input field to type into.'),
    {
      name: 'text',
      type: 'string',
      label: 'Text',
      description: 'Text to type.',
      required: true,
      placeholder: '{{variables.email}}',
    },
    {
      name: 'pressEnter',
      type: 'boolean',
      label: 'Press Enter',
      description: 'Press Enter afterwards and wait for the next page.',
      default: false,
    },
    timeout(
      30000,
      'How long to wait for the next page after Enter. If none loads, the workflow continues.',
    ),
    condition,
  ],

  keyboardPress: [
    {
      name: 'key',
      type: 'string',
      label: 'Key',
      description:
        'Key to press, for example Enter, Escape, Tab, Backspace, ArrowDown, PageDown or Space.',
      required: true,
      placeholder: 'Enter',
    },
  ],

  waitForOtp: [
    selector('Input field for the code.'),
    {
      name: 'detectSelector',
      type: 'selector',
      label: 'Only if this is visible',
      description:
        'The code is only requested when this element exists. Otherwise the action is skipped.',
    },
    {
      name: 'message',
      type: 'string',
      label: 'Message',
      description: 'Text shown to the person who enters the code.',
    },
    timeout(120000, 'How long to wait for the code.'),
    {
      name: 'pressEnter',
      type: 'boolean',
      label: 'Press Enter',
      description: 'Press Enter after the code.',
      default: true,
    },
    condition,
    {
      name: 'alternatives',
      type: 'any',
      label: 'Other methods',
      description:
        'List of buttons that offer another verification method: [{ "id", "label", "selector", "icon"? }].',
    },
  ],

  waitForSelector: [
    selector('Element to wait for.'),
    timeout(30000, 'How long to wait for the element.'),
    {
      name: 'optional',
      type: 'boolean',
      label: 'Optional',
      description: 'Continue without an error when the element is missing.',
      default: false,
    },
    {
      name: 'hidden',
      type: 'boolean',
      label: 'Wait until it is gone',
      description: 'Wait until the element disappears instead of appears.',
      default: false,
    },
    condition,
  ],

  delay: [
    {
      name: 'time',
      type: 'number',
      label: 'Duration (ms)',
      description: 'How long to wait.',
      required: true,
      placeholder: '1000',
    },
    condition,
  ],

  extract: [selector('Element to read.'), property, element],
  extractAll: [selector('All matching elements are read.'), property, element],
  get: [selector('Element to remember for later actions.'), element],
  getAll: [
    selector('All matching elements are remembered, for example for a loop.'),
    element,
  ],

  loop: [
    {
      name: 'elementKey',
      type: 'result',
      label: 'Repeat for each',
      description: 'Name of an earlier action whose result is a list.',
      required: true,
    },
    {
      name: 'reverse',
      type: 'boolean',
      label: 'Reverse order',
      description: 'Start with the last entry.',
      default: false,
    },
    {
      name: 'actions',
      type: 'actions',
      label: 'Actions',
      description:
        'Actions that run for each entry. The entry is available as {{currentData.<loop name>.value}}, its position as {{currentData.<loop name>.index}}.',
      required: true,
    },
  ],

  break: [
    {
      name: 'condition',
      type: 'expression',
      label: 'Stop when',
      description:
        'JSONata expression on previousData, currentData and storedData. The loop ends when it is true.',
      required: true,
      placeholder: 'previousData.count > 10',
    },
  ],

  skipIf: [
    {
      name: 'condition',
      type: 'result',
      label: 'Check result of',
      description: 'Name of the earlier action whose result is checked.',
      required: true,
    },
    {
      name: 'skipIfTrue',
      type: 'boolean',
      label: 'Skip when true',
      description: 'Skip when the result is true or not empty.',
      default: true,
    },
    {
      name: 'skipIfFalse',
      type: 'boolean',
      label: 'Skip when false',
      description: 'Skip when the result is false or empty.',
      default: false,
    },
    {
      name: 'breakLoop',
      type: 'boolean',
      label: 'End the loop',
      description: 'End the whole loop instead of skipping only this entry.',
      default: false,
    },
    {
      name: 'breakLevels',
      type: 'number',
      label: 'Loop levels',
      description: 'How many nested loops to end.',
      default: 1,
    },
    {
      name: 'message',
      type: 'string',
      label: 'Log message',
      description: 'Written to the log when skipping.',
    },
  ],

  transform: [
    {
      name: 'expression',
      type: 'expression',
      label: 'JSONata expression',
      description:
        'Calculates the result. Without an input below, previousData, currentData, storedData and variables are available.',
      required: true,
      placeholder: 'previousData.items[price > 100]',
    },
    {
      name: 'previousDataKey',
      type: 'result',
      label: 'Input',
      description: 'Result of this earlier action becomes the input ($).',
    },
    {
      name: 'previousDataKeys',
      type: 'results',
      label: 'Several inputs',
      description: 'Merges the results of several actions into one object.',
    },
    {
      name: 'data',
      type: 'object',
      label: 'Extra data',
      description: 'Additional values by name.',
    },
  ],

  storeData: [
    {
      name: 'key',
      type: 'string',
      label: 'Name',
      description: 'The value is later available as {{storedData.<name>}}.',
      required: true,
    },
    {
      name: 'value',
      type: 'any',
      label: 'Value',
      description: 'Value to store.',
      required: true,
      placeholder: '{{previousData.title}}',
    },
    {
      name: 'persist',
      type: 'boolean',
      label: 'Keep for later runs',
      description: 'Keep the value in the database for all later runs.',
      default: false,
    },
    {
      name: 'attachToRun',
      type: 'boolean',
      label: 'Show in run',
      description: 'Attach the value to this run and show it in the details.',
      default: true,
    },
  ],

  download: [
    {
      name: 'url',
      type: 'string',
      label: 'File URL',
      description: 'Address of the file, absolute or relative to the page.',
      required: true,
    },
    {
      name: 'path',
      type: 'string',
      label: 'Folder',
      description: 'Target folder. The workflow ID is added to it.',
      required: true,
      placeholder: './downloads',
    },
    {
      name: 'filename',
      type: 'string',
      label: 'File name',
      description: 'Name of the saved file.',
      required: true,
      placeholder: 'invoice-{{currentData.invoices.index}}.pdf',
    },
    {
      name: 'expectMagic',
      type: 'string',
      label: 'Must start with',
      description:
        'Signature the file has to start with. If it does not, nothing is saved.',
      placeholder: '%PDF',
    },
  ],

  fileExists: [
    {
      name: 'path',
      type: 'string',
      label: 'Path',
      description: 'File or folder to check.',
      required: true,
      placeholder: './downloads',
    },
    {
      name: 'pattern',
      type: 'string',
      label: 'File pattern',
      description: 'Pattern for files in the folder.',
      placeholder: 'invoice-*.pdf',
    },
  ],

  screenshot: [],

  artifacts: [
    {
      name: 'data',
      type: 'any',
      label: 'Data',
      description: 'What to show as the result of the run.',
      required: true,
      placeholder: '{{previousData.title}}',
    },
    {
      name: 'type',
      type: 'select',
      label: 'Show as',
      description: 'How to show the data.',
      default: 'auto',
      options: [
        'auto',
        'json',
        'table',
        'text',
        'file',
        'image',
        'link',
        'card',
      ],
    },
    {
      name: 'title',
      type: 'string',
      label: 'Title',
      description: 'Heading above the result.',
    },
    {
      name: 'description',
      type: 'string',
      label: 'Description',
      description: 'Text below the heading.',
    },
    {
      name: 'template',
      type: 'text',
      label: 'Card template',
      description: 'Handlebars template with HTML for the type "card".',
    },
    {
      name: 'flush',
      type: 'boolean',
      label: 'Compact list',
      description: 'Show cards without gaps.',
      default: false,
    },
  ],

  logger: [
    {
      name: 'message',
      type: 'text',
      label: 'Message',
      description: 'Text for the log.',
      required: true,
      placeholder: 'Found: {{previousData.title}}',
    },
    {
      name: 'level',
      type: 'select',
      label: 'Level',
      description: 'Importance of the message.',
      default: 'log',
      options: ['log', 'error', 'warn', 'debug', 'verbose'],
    },
  ],

  notify: [
    {
      name: 'title',
      type: 'string',
      label: 'Title',
      description: 'Heading of the notification.',
      required: true,
    },
    {
      name: 'message',
      type: 'text',
      label: 'Message',
      description: 'Text of the notification.',
      required: true,
    },
    {
      name: 'type',
      type: 'select',
      label: 'Kind',
      description: 'Color and icon of the notification.',
      default: 'info',
      options: ['info', 'success', 'warning', 'error'],
    },
    {
      name: 'browserNotification',
      type: 'boolean',
      label: 'Browser notification',
      description: 'Also show a notification of the browser.',
      default: false,
    },
    {
      name: 'autoDismiss',
      type: 'number',
      label: 'Hide after (ms)',
      description: '0 keeps the notification until someone closes it.',
      default: 5000,
    },
  ],

  telegram: [
    {
      name: 'botToken',
      type: 'string',
      label: 'Bot token',
      description: 'Token from @BotFather. Keep it as a secret.',
      required: true,
      placeholder: '{{variables.telegramToken}}',
    },
    {
      name: 'chatId',
      type: 'string',
      label: 'Chat ID',
      description: 'Target chat, for example 123456789 or @mychannel.',
      required: true,
    },
    {
      name: 'message',
      type: 'text',
      label: 'Message',
      description: 'Text to send.',
      required: true,
    },
    {
      name: 'parseMode',
      type: 'select',
      label: 'Formatting',
      description: 'How Telegram formats the text.',
      default: 'None',
      options: ['None', 'MarkdownV2', 'HTML', 'Markdown'],
    },
    {
      name: 'disableNotification',
      type: 'boolean',
      label: 'Silent',
      description: 'Deliver without a sound.',
      default: false,
    },
    {
      name: 'messageThreadId',
      type: 'number',
      label: 'Topic ID',
      description: 'Only for groups with topics.',
    },
    timeout(15000, 'Stop the request after this time.'),
    retries,
    failOnError,
  ],

  webhook: [
    {
      name: 'url',
      type: 'string',
      label: 'URL',
      description: 'Address to call.',
      required: true,
      placeholder: 'https://example.com/hook',
    },
    {
      name: 'method',
      type: 'select',
      label: 'Method',
      description: 'HTTP method.',
      default: 'POST',
      options: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
    {
      name: 'headers',
      type: 'object',
      label: 'Headers',
      description: 'Additional request headers.',
    },
    {
      name: 'body',
      type: 'any',
      label: 'Body',
      description:
        'Objects are sent as JSON, text as it is. Ignored for GET and DELETE.',
    },
    timeout(15000, 'Stop the request after this time.'),
    retries,
    {
      name: 'retryDelay',
      type: 'number',
      label: 'Pause between retries (ms)',
      description: 'Doubled after each try.',
      default: 1000,
    },
    failOnError,
  ],
};

/** What an action leaves behind for later actions in `previousData.<name>` */
export const actionResults: Record<string, string> = {
  click: 'true, or false when an optional element was missing',
  waitForOtp: 'The entered code, or null',
  waitForSelector: 'true, or false when an optional wait ran out of time',
  extract: 'Text, or null when the element is missing',
  extractAll: 'List of texts, or null when nothing was found',
  get: 'Element, usable in "element" of later actions',
  getAll: 'List of elements, made for a loop',
  loop: 'Overview of all passes',
  skipIf: 'true when skipped',
  transform: 'Result of the expression',
  download: 'Path of the saved file, or null',
  fileExists: 'true or false',
  screenshot: 'Path of the image',
  artifacts: 'The shown result',
  notify: 'true',
  telegram: 'Answer from Telegram, or null',
  webhook: 'Answer of the server, or null',
};
