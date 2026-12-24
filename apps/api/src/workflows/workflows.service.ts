import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import * as fs from 'fs';
import { parse, ParseError } from 'jsonc-parser';
import * as path from 'path';
import { DatabaseService } from '../database/database.service';
import { SecretRedactionService } from '../_logger/secret-redaction.service';
import { PuppeteerService } from '../puppeteer/puppeteer.service';
import { SchedulerService } from '../scrape/scheduler.service';
import { ScrapeService } from '../scrape/scrape.service';
import { ScrapeConfigService } from '../scrape/services/scrape-config.service';
import { ScrapeValidationService } from '../scrape/services/scrape-validation.service';
import { VariablesService } from '../variables/variables.service';
import { updateJsonc } from './workflow-file';
import { BLOCKING_CODES, validateWorkflow } from './workflow-validator';
import {
  WorkflowDefinition,
  WorkflowDocument,
  WorkflowIssue,
} from './workflow.types';

const KEPT_BACKUPS = 20;

interface WorkflowFile {
  /** Relative to config/sites */
  file: string;
  text: string;
  /** Position of the workflow in the file */
  path: (string | number)[];
  definition: WorkflowDefinition;
  /** Number of workflows in the file */
  siblings: number;
}

export interface SaveOptions {
  /** Also save when there are errors, for work in progress */
  allowErrors?: boolean;
  /** Refuse when the stored workflow is no longer at this revision */
  revision?: string;
}

/** Longest page or result that is handed out in one piece */
const MAX_TEXT = 40_000;

/** Everything the editor, the REST API and the MCP tools can do with workflows */
@Injectable()
export class WorkflowsService {
  private readonly logger = new Logger(WorkflowsService.name);
  private readonly backupPath = path.join(
    process.cwd(),
    'data',
    'workflow-backups',
  );

  /** Started here and not finished yet, possibly still waiting for the browser */
  private readonly openRuns = new Set<string>();

  constructor(
    private readonly configService: ScrapeConfigService,
    private readonly scrapeService: ScrapeService,
    private readonly runValidation: ScrapeValidationService,
    private readonly scheduler: SchedulerService,
    private readonly databaseService: DatabaseService,
    private readonly variablesService: VariablesService,
    private readonly puppeteerService: PuppeteerService,
    private readonly secretRedaction: SecretRedactionService,
  ) {}

  list() {
    return this.readFiles().map(({ definition, file }) => ({
      id: definition.id,
      file,
      description: definition.metadata?.description,
      category: definition.metadata?.category,
      disabled: definition.metadata?.disabled ?? false,
      triggers: (definition.metadata?.triggers ?? []).map((t) => t.type),
      steps: definition.steps?.length ?? 0,
    }));
  }

  async get(id: string): Promise<WorkflowDocument> {
    const { definition, file } = this.find(id);
    return {
      definition,
      file,
      revision: this.revision(definition),
      issues: await this.validate(definition),
    };
  }

  async validate(definition: unknown): Promise<WorkflowIssue[]> {
    const id = (definition as WorkflowDefinition)?.id;
    const stored = await this.variablesService.getAsMap(
      typeof id === 'string' ? id : undefined,
    );
    return validateWorkflow(definition, Object.keys(stored));
  }

  async create(
    definition: WorkflowDefinition,
    options: SaveOptions = {},
  ): Promise<WorkflowDocument> {
    await this.assertValid(definition, options);
    const { id } = definition;
    const file = path.basename(`${id}.jsonc`);
    const target = path.join(this.configService.getSitesPath(), file);
    if (
      this.readFiles().some((entry) => entry.definition.id === id) ||
      fs.existsSync(target)
    ) {
      throw new ConflictException(`A workflow "${id}" already exists.`);
    }

    this.configService.ensureSitesDirectory();
    const content = {
      $schema: '../scrapes.schema.json',
      scrapes: [definition],
    };
    this.write(target, `${JSON.stringify(content, null, 2)}\n`);
    return this.afterSave(definition);
  }

  async update(
    id: string,
    definition: WorkflowDefinition,
    options: SaveOptions = {},
  ): Promise<WorkflowDocument> {
    const current = this.find(id);
    await this.assertValid(definition, options);
    if (definition.id !== id) {
      throw new BadRequestException(
        `The id cannot be changed from "${id}" to "${definition.id}": runs and variables belong to it. Create a new workflow instead.`,
      );
    }
    if (
      options.revision &&
      options.revision !== this.revision(current.definition)
    ) {
      throw new ConflictException(
        `"${id}" was changed in the meantime. Load it again before saving.`,
      );
    }

    this.backup(current);
    this.write(
      path.join(this.configService.getSitesPath(), current.file),
      updateJsonc(
        current.text,
        current.path,
        current.definition,
        // Nur was JSON auch speichert, sonst entstehen Änderungen ohne Wirkung
        JSON.parse(JSON.stringify(definition)),
      ),
    );
    return this.afterSave(definition, current.definition);
  }

  async remove(id: string): Promise<void> {
    const current = this.find(id);
    const target = path.join(this.configService.getSitesPath(), current.file);
    this.backup(current);
    if (current.siblings === 1) {
      this.guardWrite(() => fs.unlinkSync(target));
    } else {
      this.write(
        target,
        updateJsonc(current.text, current.path, current.definition, undefined),
      );
    }
    this.scheduler.removeJob(id);
    await this.databaseService.deleteSchedule(id);
    await this.scrapeService.reloadScrapeDefinitions();
    this.logger.log(`🗑️ Workflow deleted: ${id}`);
  }

  /**
   * Starts a run and returns immediately. `finished` never rejects, the result
   * is stored in the run.
   */
  async start(
    id: string,
    variables?: Record<string, unknown>,
  ): Promise<{ runId: string; finished: Promise<void> }> {
    const { definition } = this.find(id);
    const issues = await this.validate(definition);
    this.throwOnErrors(issues);
    try {
      await this.runValidation.validateScrape(definition as any, 'api');
    } catch (error) {
      throw new ConflictException(error.message);
    }

    const runId = `run-${Date.now()}-${randomUUID().slice(0, 8)}`;
    this.openRuns.add(runId);
    const finished = this.scrapeService
      .scrape(id, runId, variables, 'api')
      .then(
        () => undefined,
        (error) => this.logger.error(`❌ Run ${runId}: ${error.message}`),
      )
      .finally(() => this.openRuns.delete(runId));
    return { runId, finished };
  }

  /** Status, errors and results of a run in short form */
  async getRun(runId: string) {
    const run = await this.databaseService.getRun(runId);
    if (!run) {
      if (this.openRuns.has(runId)) return { runId, status: 'queued' };
      throw new NotFoundException(`There is no run "${runId}".`);
    }

    const { steps, ...summary } = this.databaseService.toRunHistoryDTO(run);
    const stored = await this.databaseService.getScrapeDataValue(
      run.scrapeId,
      '__debugData',
      runId,
    );
    // Variablen enthalten Zugangsdaten und stehen ohnehin im Workflow
    const results = Object.fromEntries(
      Object.entries(JSON.parse(stored ?? '{}')).filter(
        ([key]) => !key.startsWith('var_'),
      ),
    );
    const text = JSON.stringify(results);
    return this.secretRedaction.redactObject({
      runId,
      workflowId: summary.scrapeId,
      status: summary.status,
      error: summary.error,
      startTime: summary.startTime,
      endTime: summary.endTime,
      steps: steps.map((step) => ({
        name: step.name,
        status: step.status,
        actions: step.actions.map(({ name, actionType, status, error }) => ({
          name,
          action: actionType,
          status,
          error,
        })),
      })),
      results:
        text.length > MAX_TEXT
          ? `${text.slice(0, MAX_TEXT)} … (shortened)`
          : results,
    });
  }

  /** Loads a page and returns its HTML without scripts and styles */
  async inspectPage(url: string, selector?: string) {
    if (!/^https?:\/\//i.test(url)) {
      throw new BadRequestException(
        'Only http and https addresses are allowed.',
      );
    }
    return this.scrapeService.whenBrowserIsFree(async () => {
      this.puppeteerService.resetAbort();
      const page = await this.puppeteerService.newPage();
      try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30_000 });
        const html = await page.evaluate(readableHtml, selector ?? 'body');
        if (html === null) {
          throw new NotFoundException(
            `"${selector}" matches nothing on ${url}.`,
          );
        }
        return {
          url: page.url(),
          title: await page.title(),
          html: html.slice(0, MAX_TEXT),
          shortened: html.length > MAX_TEXT,
        };
      } catch (error) {
        if (error instanceof NotFoundException) throw error;
        throw new BadGatewayException(`${url}: ${error.message}`);
      } finally {
        await this.puppeteerService.closeAllPages();
      }
    });
  }

  private async afterSave(
    definition: WorkflowDefinition,
    previous?: WorkflowDefinition,
  ): Promise<WorkflowDocument> {
    await this.scrapeService.reloadScrapeDefinitions();
    await this.applySchedule(definition, previous);
    this.logger.log(`💾 Workflow saved: ${definition.id}`);
    return this.get(definition.id);
  }

  /** A changed cron trigger replaces the schedule set in the app */
  private async applySchedule(
    definition: WorkflowDefinition,
    previous?: WorkflowDefinition,
  ): Promise<void> {
    const cronOf = (workflow?: WorkflowDefinition) =>
      workflow?.metadata?.triggers?.find(
        (t) => t.type === 'cron' && t.enabled !== false,
      );
    const cron = cronOf(definition);
    const before = cronOf(previous);
    if (!cron) {
      if (before) {
        await this.scheduler.configure(definition.id, {
          scheduleEnabled: false,
        });
      }
      return;
    }
    if (
      !cron.expression ||
      (cron.expression === before?.expression &&
        cron.timezone === before?.timezone)
    ) {
      return;
    }
    await this.scheduler.configure(definition.id, {
      scheduleEnabled: true,
      cronExpression: cron.expression,
      ...(cron.timezone && { timezone: cron.timezone }),
    });
  }

  private async assertValid(
    definition: unknown,
    options: SaveOptions,
  ): Promise<void> {
    const issues = await this.validate(definition);
    this.throwOnErrors(
      options.allowErrors
        ? issues.filter((issue) => BLOCKING_CODES.includes(issue.code))
        : issues,
    );
  }

  private throwOnErrors(issues: WorkflowIssue[]): void {
    const errors = issues.filter((issue) => issue.severity === 'error');
    if (errors.length === 0) return;
    throw new UnprocessableEntityException({
      message: errors.map((issue) => issue.message).join('\n'),
      issues,
    });
  }

  private find(id: string): WorkflowFile {
    const found = this.readFiles().find((entry) => entry.definition.id === id);
    if (!found) throw new NotFoundException(`There is no workflow "${id}".`);
    return found;
  }

  /** Reads the files directly: the loaded definitions contain resolved values */
  private readFiles(): WorkflowFile[] {
    const sites = this.configService.getSitesPath();
    if (!fs.existsSync(sites)) return [];

    return this.configService.getSiteFiles().flatMap((file) => {
      const text = fs.readFileSync(path.join(sites, file), 'utf-8');
      const errors: ParseError[] = [];
      const content = parse(text, errors, { allowTrailingComma: true });
      // Kaputte Dateien meldet schon der Loader, hier darf nichts hineinschreiben
      if (errors.length > 0) return [];
      const isList = Array.isArray(content);
      const workflows = isList ? content : content?.scrapes;
      if (!Array.isArray(workflows)) return [];
      return workflows
        .map((definition, index) => ({
          file: file.split(path.sep).join('/'),
          text,
          path: isList ? [index] : ['scrapes', index],
          definition,
          siblings: workflows.length,
        }))
        .filter(({ definition }) => definition?.id);
    });
  }

  private revision(definition: WorkflowDefinition): string {
    return createHash('sha256')
      .update(JSON.stringify(definition))
      .digest('hex')
      .slice(0, 16);
  }

  private backup({ definition, text }: WorkflowFile): void {
    const folder = path.join(
      this.backupPath,
      // Auch führende Punkte: ".." läge außerhalb des Backup-Ordners
      definition.id.replace(/^\.+|[^\w.-]/g, '_'),
    );
    this.guardWrite(() => {
      fs.mkdirSync(folder, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.writeFileSync(path.join(folder, `${stamp}.jsonc`), text);
      for (const old of fs.readdirSync(folder).sort().slice(0, -KEPT_BACKUPS)) {
        fs.unlinkSync(path.join(folder, old));
      }
    });
  }

  private write(target: string, text: string): void {
    this.guardWrite(() => fs.writeFileSync(target, text));
  }

  private guardWrite(action: () => void): void {
    try {
      action();
    } catch (error) {
      if (['EACCES', 'EPERM', 'EROFS'].includes(error.code)) {
        throw new ForbiddenException(
          `Scrape Dojo is not allowed to write ${error.path}. Check the permissions of the folder.`,
        );
      }
      throw error;
    }
  }
}

/** Runs in the browser: one tag per line, only attributes that help selectors */
function readableHtml(selector: string): string | null {
  const root = document.querySelector(selector)?.cloneNode(true) as Element;
  if (!root) return null;
  root
    .querySelectorAll('script, style, noscript, svg, link, meta, template')
    .forEach((element) => element.remove());
  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const { name } of [...element.attributes]) {
      const keep =
        /^(id|class|href|src|name|type|role|for|alt|title|placeholder|data-.+|aria-.+)$/;
      if (!keep.test(name)) element.removeAttribute(name);
    }
  }
  const comments = document.createNodeIterator(root, NodeFilter.SHOW_COMMENT);
  for (let node = comments.nextNode(); node; node = comments.nextNode()) {
    (node as Comment).remove();
  }
  return root.outerHTML.replace(/\s+/g, ' ').replace(/> </g, '>\n<');
}
