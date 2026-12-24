import {
  All,
  Controller,
  ForbiddenException,
  HttpException,
  Req,
  Res,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { Request, Response } from 'express';
import { z } from 'zod';
import { getAllActionMetadata } from '../action-handler/_decorators/action.decorator';
import { UserEntity } from '../auth/entities/user.entity';
import { DatabaseService } from '../database/database.service';
import { SecretsService } from '../secrets/secrets.service';
import { WorkflowDefinition } from './workflow.types';
import { assertCanEdit } from './workflows.controller';
import { WorkflowsService } from './workflows.service';

const INSTRUCTIONS = `Scrape Dojo runs browser workflows: open pages, click, type, read data, download files.

How to build a workflow:
1. inspect_page shows the HTML of the target page. Take selectors from there, never guess them.
2. list_actions shows every action with its parameters and result.
3. validate_workflow checks a draft. Fix every error, look at every warning.
4. create_workflow saves it, run_workflow tries it out and returns the results.

A workflow:
{
  "id": "shop-prices",
  "metadata": {
    "description": "Reads all prices",
    "triggers": [{ "type": "manual" }, { "type": "cron", "expression": "0 9 * * *", "timezone": "Europe/Berlin" }],
    "variables": [{ "name": "password", "type": "password", "required": true, "secretRef": "SHOP_PASSWORD" }]
  },
  "steps": [{
    "name": "Read prices",
    "actions": [
      { "name": "open", "action": "navigate", "params": { "url": "https://example.com" } },
      { "name": "products", "action": "getAll", "params": { "selector": ".product" } },
      { "name": "each", "action": "loop", "params": { "elementKey": "products", "actions": [
        { "name": "price", "action": "extract", "params": { "selector": ".price", "element": "$loopItem" } },
        { "name": "log", "action": "logger", "params": { "message": "{{currentData.each.index}}: {{previousData.price}}" } }
      ] } }
    ]
  }]
}

Rules:
- Action names are unique. Later actions, also in later steps, read results as {{previousData.<name>}}.
- Inside a loop: {{currentData.<loop name>.value}} and {{currentData.<loop name>.index}}, the element itself is "$loopItem".
- Variables: {{variables.<name>}}. Values kept over runs: {{storedData.<key>}}.
- Never write passwords or tokens into a workflow. Declare a variable with "secretRef"; list_secrets shows the available names. The user enters the values in Scrape Dojo.
- Only one workflow runs at a time, further ones wait.`;

const definition = z
  .record(z.string(), z.unknown())
  .describe('The complete workflow with "id", "metadata" and "steps"');
const id = z.string().describe('ID of the workflow');

/** Lets AI tools build, check and run workflows (Model Context Protocol) */
@ApiExcludeController()
@Controller('mcp')
export class McpController {
  constructor(
    private readonly workflows: WorkflowsService,
    private readonly databaseService: DatabaseService,
    private readonly secretsService: SecretsService,
  ) {}

  @All()
  async handle(@Req() req: Request, @Res() res: Response): Promise<void> {
    this.checkOrigin(req.headers.origin);
    const user = (req.user as UserEntity) ?? null;
    const handler = createMcpHandler(() => this.createServer(user), {
      responseMode: 'json',
    });
    await toNodeHandler(handler)(req, res, req.body);
  }

  /** Fremde Webseiten dürfen den Server nicht über den Browser ansprechen */
  private checkOrigin(origin?: string): void {
    const allowed = (process.env.SCRAPE_DOJO_CORS_ORIGIN ?? '')
      .split(',')
      .map((entry) => entry.trim());
    if (origin && !allowed.includes(origin)) {
      throw new ForbiddenException(
        `Origin ${origin} is not allowed. Add it to SCRAPE_DOJO_CORS_ORIGIN.`,
      );
    }
  }

  private createServer(user: UserEntity | null): McpServer {
    const server = new McpServer(
      { name: 'scrape-dojo', version: '1.0.0' },
      { instructions: INSTRUCTIONS },
    );
    const readOnly = { readOnlyHint: true };

    server.registerTool(
      'list_actions',
      {
        description: 'All actions with parameters and results.',
        inputSchema: z.object({}),
        annotations: readOnly,
      },
      () =>
        answer(() =>
          Object.values(getAllActionMetadata()).map(
            ({ name, description, category, params, result }) => ({
              name,
              description,
              category,
              result,
              params: params.map((param) => ({ ...param, label: undefined })),
            }),
          ),
        ),
    );

    server.registerTool(
      'inspect_page',
      {
        description:
          'Opens a page in the browser and returns its HTML without scripts and styles, to find selectors.',
        inputSchema: z.object({
          url: z.string().describe('http or https address'),
          selector: z
            .string()
            .optional()
            .describe('Only this part of the page, for long pages'),
        }),
        annotations: { ...readOnly, openWorldHint: true },
      },
      ({ url, selector }) =>
        answer(() => {
          assertCanEdit(user);
          return this.workflows.inspectPage(url, selector);
        }),
    );

    server.registerTool(
      'list_workflows',
      {
        description: 'All workflows in short form.',
        inputSchema: z.object({}),
        annotations: readOnly,
      },
      () => answer(() => this.workflows.list()),
    );

    server.registerTool(
      'get_workflow',
      {
        description: 'One workflow with definition, revision and issues.',
        inputSchema: z.object({ id }),
        annotations: readOnly,
      },
      (input) => answer(() => this.workflows.get(input.id)),
    );

    server.registerTool(
      'validate_workflow',
      {
        description: 'Checks a workflow without saving it.',
        inputSchema: z.object({ definition }),
        annotations: readOnly,
      },
      (input) =>
        answer(async () => ({
          issues: await this.workflows.validate(input.definition),
        })),
    );

    server.registerTool(
      'create_workflow',
      {
        description: 'Saves a new workflow. Refused when it has errors.',
        inputSchema: z.object({ definition }),
        annotations: { destructiveHint: false },
      },
      (input) =>
        answer(() => {
          assertCanEdit(user);
          return this.workflows.create(toWorkflow(input.definition));
        }),
    );

    server.registerTool(
      'update_workflow',
      {
        description:
          'Replaces a workflow. Read it with get_workflow first and send the complete changed definition with its revision. Comments in the file remain.',
        inputSchema: z.object({
          id,
          definition,
          revision: z.string().describe('Revision from get_workflow'),
        }),
        annotations: { destructiveHint: true },
      },
      (input) =>
        answer(() => {
          assertCanEdit(user);
          return this.workflows.update(input.id, toWorkflow(input.definition), {
            revision: input.revision,
          });
        }),
    );

    server.registerTool(
      'delete_workflow',
      {
        description: 'Deletes a workflow and its schedule. Ask the user first.',
        inputSchema: z.object({ id }),
        annotations: { destructiveHint: true },
      },
      (input) =>
        answer(async () => {
          assertCanEdit(user);
          await this.workflows.remove(input.id);
          return { deleted: input.id };
        }),
    );

    server.registerTool(
      'run_workflow',
      {
        description:
          'Starts a workflow, waits for it and returns status, errors and results. If it takes longer, ask get_run later.',
        inputSchema: z.object({
          id,
          variables: z
            .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
            .optional()
            .describe('Values for this run only'),
          waitSeconds: z.number().min(0).max(240).default(60),
        }),
        annotations: { destructiveHint: false, openWorldHint: true },
      },
      (input) =>
        answer(async () => {
          const { runId, finished } = await this.workflows.start(
            input.id,
            input.variables,
          );
          let timer: NodeJS.Timeout;
          const timeout = new Promise((resolve) => {
            timer = setTimeout(resolve, input.waitSeconds * 1000);
          });
          await Promise.race([finished, timeout]);
          clearTimeout(timer);
          return this.workflows.getRun(runId);
        }),
    );

    server.registerTool(
      'get_run',
      {
        description: 'Status, errors and results of a run.',
        inputSchema: z.object({ runId: z.string() }),
        annotations: readOnly,
      },
      ({ runId }) => answer(() => this.workflows.getRun(runId)),
    );

    server.registerTool(
      'list_runs',
      {
        description: 'Latest runs of a workflow, newest first.',
        inputSchema: z.object({
          id,
          limit: z.number().int().min(1).max(50).default(10),
        }),
        annotations: readOnly,
      },
      (input) =>
        answer(async () => {
          const runs = await this.databaseService.getRunsByScrapeId(
            input.id,
            input.limit,
          );
          return runs.map((run) => ({
            ...this.databaseService.toRunHistoryDTO(run),
            steps: undefined,
          }));
        }),
    );

    server.registerTool(
      'list_secrets',
      {
        description: 'Names of the stored secrets, never their values.',
        inputSchema: z.object({}),
        annotations: readOnly,
      },
      () =>
        answer(async () => {
          const secrets = await this.secretsService.listSecrets();
          return secrets.map(({ name, description, isEmpty }) => ({
            name,
            description,
            hasValue: !isEmpty,
          }));
        }),
    );

    return server;
  }
}

const toWorkflow = (value: Record<string, unknown>) =>
  value as unknown as WorkflowDefinition;

/** Known errors go to the AI as text, so that it can correct itself */
async function answer(work: () => unknown) {
  try {
    const result = await work();
    return {
      content: [{ type: 'text' as const, text: JSON.stringify(result) }],
    };
  } catch (error) {
    if (!(error instanceof HttpException)) throw error;
    const { issues } = error.getResponse() as { issues?: unknown };
    return {
      isError: true,
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify({ error: error.message, issues }),
        },
      ],
    };
  }
}
