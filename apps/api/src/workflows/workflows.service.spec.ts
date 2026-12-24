import * as fs from 'fs';
import * as http from 'http';
import { AddressInfo } from 'net';
import * as os from 'os';
import * as path from 'path';
import { ScrapeConfigService } from '../scrape/services/scrape-config.service';
import { McpController } from './mcp.controller';
import { WorkflowsService } from './workflows.service';

const log = (message: string) => ({
  name: 'log',
  action: 'logger',
  params: { message },
});
const workflow = (id: string, message = 'hi', triggers: any[] = []) => ({
  id,
  metadata: { triggers: [{ type: 'manual' }, ...triggers] },
  steps: [{ name: 'Step', actions: [log(message)] }],
});

describe('WorkflowsService', () => {
  let folder: string;
  let sites: string;
  let service: WorkflowsService;
  const scrapeService = {
    reloadScrapeDefinitions: vi.fn().mockResolvedValue(undefined),
    scrape: vi.fn().mockResolvedValue({}),
  };
  const scheduler = {
    configure: vi.fn().mockResolvedValue({}),
    removeJob: vi.fn(),
  };
  const database = {
    deleteSchedule: vi.fn(),
    getRun: vi.fn(),
    getScrapeDataValue: vi.fn(),
    toRunHistoryDTO: vi.fn((run) => run),
  };
  const runValidation = { validateScrape: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'workflows-'));
    vi.spyOn(process, 'cwd').mockReturnValue(folder);
    sites = path.join(folder, 'config', 'sites');
    fs.mkdirSync(sites, { recursive: true });
    service = new WorkflowsService(
      new ScrapeConfigService(),
      scrapeService as any,
      runValidation as any,
      scheduler as any,
      database as any,
      { getAsMap: vi.fn().mockResolvedValue({}) } as any,
      {} as any,
      { redactObject: (value: unknown) => value } as any,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(folder, { recursive: true });
  });

  it('keeps backups of a hand-written id inside the backup folder', async () => {
    fs.writeFileSync(
      path.join(sites, 'odd.jsonc'),
      JSON.stringify({ scrapes: [workflow('..')] }),
    );

    await service.remove('..');

    const data = path.join(folder, 'data');
    expect(fs.readdirSync(data)).toEqual(['workflow-backups']);
    expect(fs.readdirSync(path.join(data, 'workflow-backups'))).toEqual(['_']);
  });

  it('creates, reads, changes and deletes a workflow', async () => {
    const created = await service.create(workflow('shop') as any);
    expect(created.file).toBe('shop.jsonc');
    expect(service.list().map(({ id }) => id)).toEqual(['shop']);
    expect(scrapeService.reloadScrapeDefinitions).toHaveBeenCalledTimes(1);

    const file = path.join(sites, 'shop.jsonc');
    const commented = fs.readFileSync(file, 'utf-8').replace('{', '{ // note');
    fs.writeFileSync(file, commented);

    const changed = await service.update(
      'shop',
      workflow('shop', 'changed') as any,
      { revision: created.revision },
    );
    expect(changed.revision).not.toBe(created.revision);
    expect(fs.readFileSync(file, 'utf-8')).toBe(
      commented.replace('"hi"', '"changed"'),
    );
    const backups = path.join(folder, 'data', 'workflow-backups', 'shop');
    expect(fs.readdirSync(backups)).toHaveLength(1);

    await service.remove('shop');
    expect(fs.existsSync(file)).toBe(false);
    expect(database.deleteSchedule).toHaveBeenCalledWith('shop');
  });

  it('refuses errors, duplicates, renames and outdated revisions', async () => {
    await expect(
      service.create({ id: '../x', steps: [] } as any, { allowErrors: true }),
    ).rejects.toMatchObject({ status: 422 });

    const draft = workflow('draft', '') as any;
    await expect(service.create(draft)).rejects.toMatchObject({ status: 422 });
    await service.create(draft, { allowErrors: true });

    await expect(
      service.create(workflow('draft') as any),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      service.update('draft', workflow('other') as any),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      service.update('draft', workflow('draft') as any, { revision: 'old' }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(service.get('missing')).rejects.toMatchObject({ status: 404 });
    // Fehlerhafte Entwürfe lassen sich speichern, aber nicht starten
    await expect(service.start('draft')).rejects.toMatchObject({ status: 422 });
  });

  it('keeps the other workflows when one is deleted from a shared file', async () => {
    const file = path.join(sites, 'both.jsonc');
    fs.writeFileSync(file, JSON.stringify([workflow('a'), workflow('b')]));
    await service.remove('a');
    expect(JSON.parse(fs.readFileSync(file, 'utf-8'))).toEqual([workflow('b')]);
  });

  it('applies a schedule only when it changed', async () => {
    const cron = { type: 'cron', expression: '0 9 * * *' };
    await service.create(workflow('daily', 'hi', [cron]) as any);
    expect(scheduler.configure).toHaveBeenLastCalledWith('daily', {
      scheduleEnabled: true,
      cronExpression: '0 9 * * *',
    });
    await service.update('daily', workflow('daily', 'x', [cron]) as any);
    expect(scheduler.configure).toHaveBeenCalledTimes(1);
    await service.update('daily', workflow('daily') as any);
    expect(scheduler.configure).toHaveBeenLastCalledWith('daily', {
      scheduleEnabled: false,
    });
  });

  it('reports a waiting run and hides variables in results', async () => {
    await service.create(workflow('run') as any);
    let finish: () => void;
    scrapeService.scrape.mockReturnValueOnce(
      new Promise<void>((resolve) => (finish = resolve)),
    );
    const { runId, finished } = await service.start('run');
    expect(await service.getRun(runId)).toEqual({ runId, status: 'queued' });
    finish();
    await finished;
    await expect(service.getRun(runId)).rejects.toMatchObject({ status: 404 });

    database.getRun.mockResolvedValue({ scrapeId: 'run', steps: [] });
    database.getScrapeDataValue.mockResolvedValue(
      '{"var_password":"geheim","title":"ok"}',
    );
    expect(await service.getRun(runId)).toMatchObject({
      results: { title: 'ok' },
    });
  });

  describe('over MCP', () => {
    let server: http.Server;
    let user: any = null;

    const call = async (
      name: string,
      args: object,
      headers: Record<string, string> = {},
    ) => {
      const { port } = server.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${port}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          ...headers,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: args },
        }),
      });
      const text = await response.text();
      if (!response.ok) return { status: response.status };
      const { result } = JSON.parse(text.replace(/^[\s\S]*?data: /, ''));
      return {
        isError: result.isError,
        ...JSON.parse(result.content[0].text),
      };
    };

    beforeEach(async () => {
      user = null;
      const controller = new McpController(service, database as any, {} as any);
      server = http.createServer((req, res) => {
        Object.assign(req, { user });
        controller.handle(req as any, res as any).catch((error) => {
          res.writeHead(error.status ?? 500).end();
        });
      });
      await new Promise<void>((resolve) => server.listen(0, resolve));
    });

    afterEach(() => server.close());

    it('creates a workflow and explains errors', async () => {
      const broken = { definition: workflow('ai', '') };
      expect(await call('create_workflow', broken)).toMatchObject({
        isError: true,
        issues: [{ code: 'missingParam' }],
      });
      expect(
        await call('create_workflow', { definition: workflow('ai') }),
      ).toMatchObject({ file: 'ai.jsonc', issues: [] });
    });

    it('lets only admins change workflows', async () => {
      user = { role: 'user' };
      const args = { definition: workflow('ai') };
      expect(await call('create_workflow', args)).toMatchObject({
        isError: true,
        error: 'Only admins can change workflows.',
      });
      expect(service.list()).toEqual([]);
    });

    it('refuses requests from foreign web pages', async () => {
      expect(
        await call(
          'get_workflow',
          { id: 'x' },
          { origin: 'https://evil.test' },
        ),
      ).toEqual({ status: 403 });
    });
  });
});
