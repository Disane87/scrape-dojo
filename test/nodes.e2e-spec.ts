/**
 * Runs every action ("node") in a real Chrome against a local fixture server.
 * Unit specs mock the page, so they cannot see serialisation or timing bugs.
 */
import 'reflect-metadata';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { createServer, IncomingMessage, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import puppeteer, { Browser, Page } from 'puppeteer';
import { ActionHandlerService } from '../apps/api/src/action-handler/action-handler.service';
import { ActionFactory } from '../apps/api/src/action-handler/factories/action.factory';
import { VariableResolutionStrategy } from '../apps/api/src/action-handler/strategies/variable-resolution.strategy';
import { getAllActions } from '../apps/api/src/action-handler/_decorators/action.decorator';
import { ScrapeLogger } from '../apps/api/src/_logger/scrape-logger.service';
import { SecretRedactionService } from '../apps/api/src/_logger/secret-redaction.service';
import { ScrapeExecutionService } from '../apps/api/src/scrape/services/scrape-execution.service';
import { ScrapeEventsService } from '../apps/api/src/scrape/scrape-events.service';
import { PuppeteerService } from '../apps/api/src/puppeteer/puppeteer.service';
import '../apps/api/src/action-handler/actions';

const SHOP = `<!doctype html><title>Shop</title><h1> Fixture Shop </h1>
<ul><li class="product" data-product-id="p1" tabindex="3"><a href="/item?id=1&ref=a">Tom's "A" &amp; B</a><b class="price">10</b></li>
<li class="product" data-product-id="p2"><a href="/item?id=2&ref=b">Second</a><b class="price">20</b></li>
<li class="product" data-product-id="p3"><a href="/item?id=3&ref=c">Third</a><b class="price">30</b></li></ul>
<input id="empty" value=""><button id="btn" onclick="this.textContent='clicked'">press</button>
<input id="keys" onkeydown="document.title='key:'+event.key">
<script>setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<i id="late">late</i>'),200)</script>`;
const LOGIN = `<!doctype html><title>Login</title><form action="/welcome" method="get">
<input id="hidden" name="h" style="display:none"><input id="pw" name="pw" type="password"><button>go</button></form>`;
// Drops every key press, so the action has to fall back to setting the value directly.
const STUBBORN = `<!doctype html><title>Stubborn</title><form action="/welcome">
<input id="pw" name="pw" type="password" onkeydown="if(event.key.length===1){event.preventDefault();this.blur()}"></form>`;
const SPA = `<!doctype html><title>Spa</title><form onsubmit="event.preventDefault();document.title='submitted'"><input id="q"></form>`;

// Every byte value, and larger than Chrome allows for a list of numbers
const BIG = Buffer.alloc(12 * 1024 * 1024, Buffer.from([...Array(256).keys()]));

let server: Server;
let browser: Browser;
let page: Page;
let base: string;
let tmp: string;
let handler: ActionHandlerService;
const received: { method: string; url: string; body: string; auth?: string }[] =
  [];

const readBody = async (req: IncomingMessage) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body;
};

beforeAll(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const html = (body: string) =>
      res.setHeader('content-type', 'text/html; charset=utf-8').end(body);
    if (url.pathname === '/login') return html(LOGIN);
    if (url.pathname === '/stubborn') return html(STUBBORN);
    if (url.pathname === '/spa') return html(SPA);
    if (url.pathname === '/welcome')
      return html(
        `<title>Welcome</title><p id="pw">${url.searchParams.get('pw')}</p>`,
      );
    if (url.pathname === '/file.pdf')
      return res
        .setHeader('content-type', 'application/pdf')
        .end('%PDF-1.7 fixture');
    if (url.pathname === '/big') return res.end(BIG);
    if (url.pathname === '/hook') {
      received.push({
        method: req.method,
        url: req.url,
        body: await readBody(req),
        auth: req.headers.authorization,
      });
      return res
        .setHeader('content-type', 'application/json')
        .end('{"ok":true}');
    }
    return html(SHOP);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dojo-nodes-'));

  const executablePath =
    (new PuppeteerService() as any).locateChrome() ?? undefined;
  browser = await puppeteer.launch({
    headless: true,
    executablePath,
    args: process.env.CI ? ['--no-sandbox'] : [],
  });
  page = await browser.newPage();
  const puppeteerService: any = {
    getValidPage: async () => page,
    resetAbort: () => {},
    closeAllPages: async () => {},
    isAborted: false,
  };
  handler = new ActionHandlerService(
    puppeteerService,
    {} as any,
    new ActionFactory(puppeteerService),
    new VariableResolutionStrategy({ getAsMap: async () => ({}) } as any),
    new ScrapeLogger(),
  );
  (handler as any).fakePuppeteer = puppeteerService;
}, 60_000);

afterAll(async () => {
  await browser?.close();
  server?.close();
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

/** One scrape run: results are stored under the action name, like in production. */
function run(
  opts: { variables?: Record<string, any>; data?: any; stored?: any } = {},
) {
  const previousData = new Map<string, any>();
  const stored = opts.stored ?? {};
  const data = {
    currentData: {},
    storedData: stored,
    runVariables: opts.variables,
    ...opts.data,
  };
  const exec = async (action: string, params: any = {}, name = action) => {
    const result = await handler.handleAction(
      { name, action, params } as any,
      previousData as any,
      data,
      stored,
      opts.variables,
    );
    if (result !== undefined && result !== null) previousData.set(name, result);
    return result;
  };
  return { previousData, stored, data, exec };
}

const act = (action: string, params: any = {}, name = action) => ({
  name,
  action,
  params,
});

describe('nodes in a real browser', () => {
  beforeEach(async () => {
    await page.goto(base);
  });

  it('covers every registered action', () => {
    const source = fs.readFileSync(__filename, 'utf8');
    const missing = getAllActions()
      .map((a) => a.name)
      .filter((n) => !source.includes(`'${n}'`));
    expect(missing).toEqual([]);
  });

  it('navigate', async () => {
    await run().exec('navigate', { url: `${base}/login` });
    expect(await page.title()).toBe('Login');
  });

  describe('extract / extractAll', () => {
    it('reads text, properties, numbers, data attributes and empty values', async () => {
      const { exec } = run();
      expect(await exec('extract', { selector: 'h1' })).toBe('Fixture Shop');
      expect(
        await exec('extract', { selector: '.product a', property: 'href' }),
      ).toBe(`${base}/item?id=1&ref=a`);
      expect(
        await exec('extract', {
          selector: '.product',
          property: 'data-product-id',
        }),
      ).toBe('p1');
      expect(
        await exec('extract', { selector: '.product', property: 'tabIndex' }),
      ).toBe('3');
      expect(
        await exec('extract', { selector: '#empty', property: 'value' }),
      ).toBe('');
      expect(await exec('extract', { selector: '.nope' })).toBeNull();
    });

    it('reads all matches without an element', async () => {
      const { exec } = run();
      expect(await exec('extractAll', { selector: '.price' })).toEqual([
        '10',
        '20',
        '30',
      ]);
      expect(
        await exec('extractAll', {
          selector: '.product',
          property: 'data-product-id',
        }),
      ).toEqual(['p1', 'p2', 'p3']);
    });
  });

  describe('element references', () => {
    it('resolves a stored handle by key, by path and by template', async () => {
      const { exec, previousData } = run();
      const all = await exec('getAll', { selector: '.product' }, 'products');
      previousData.set('second', all[1]);
      for (const element of [
        'second',
        'previousData.second',
        '{{previousData.second}}',
      ]) {
        expect(await exec('extract', { element, selector: '.price' })).toBe(
          '20',
        );
        expect(
          await exec('extractAll', { element, selector: '.price' }),
        ).toEqual(['20']);
      }
      const nested = await exec(
        'get',
        { element: 'second', selector: 'a' },
        'link',
      );
      expect(await nested.evaluate((el: Element) => el.textContent)).toBe(
        'Second',
      );
    });

    it('click works on a selector and on a stored handle', async () => {
      const { exec } = run();
      await exec('get', { selector: '#btn' }, 'button');
      expect(await exec('click', { element: 'button' })).toBe(true);
      expect(await page.$eval('#btn', (b) => b.textContent)).toBe('clicked');
      expect(
        await exec('click', { selector: '.nope', optional: true, timeout: 50 }),
      ).toBe(false);
    });
  });

  describe('type', () => {
    it('submits with Enter without missing the navigation', async () => {
      await page.goto(`${base}/login`);
      await run({ variables: { pw: 'S3cret!' } }).exec('type', {
        selector: 'input',
        text: '{{variables.pw}}',
        pressEnter: true,
      });
      expect(await page.$eval('#pw', (p) => p.textContent)).toBe('S3cret!');
    });

    it('submits when the page swallowed the key presses (#137)', async () => {
      await page.goto(`${base}/stubborn`);
      await run().exec('type', {
        selector: '#pw',
        text: 'S3cret!',
        pressEnter: true,
      });
      expect(await page.$eval('#pw', (p) => p.textContent)).toBe('S3cret!');
    }, 10_000);

    it('does not fail when Enter triggers no navigation', async () => {
      await page.goto(`${base}/spa`);
      await run().exec('type', {
        selector: '#q',
        text: 42,
        pressEnter: true,
        timeout: 300,
      });
      expect(await page.title()).toBe('submitted');
    }, 10_000);
  });

  it('keyboardPress', async () => {
    await page.focus('#keys');
    await run().exec('keyboardPress', { key: 'Escape' });
    expect(await page.title()).toBe('key:Escape');
  });

  it('waitForSelector', async () => {
    const { exec } = run();
    expect(
      await exec('waitForSelector', { selector: '#late', timeout: 2000 }),
    ).toBe(true);
    expect(
      await exec('waitForSelector', {
        selector: '.nope',
        timeout: 50,
        optional: true,
      }),
    ).toBe(false);
    await expect(
      exec('waitForSelector', { selector: '.nope', timeout: 50 }),
    ).rejects.toThrow();
  });

  it('waitForSelector waits until an element is gone', async () => {
    const { exec } = run();
    const gone = { selector: '#btn', hidden: true };
    expect(
      await exec('waitForSelector', { ...gone, timeout: 50, optional: true }),
    ).toBe(false);
    await page.evaluate(() => {
      setTimeout(() => document.querySelector('#btn').remove(), 100);
    });
    expect(await exec('waitForSelector', { ...gone, timeout: 2000 })).toBe(
      true,
    );
    const start = Date.now();
    await exec('waitForSelector', { ...gone, timeout: 2000 });
    expect(Date.now() - start).toBeLessThan(500);
  });

  it('delay', async () => {
    const start = Date.now();
    await run().exec('delay', { time: 120 });
    expect(Date.now() - start).toBeGreaterThanOrEqual(110);
  });

  describe('waitForOtp', () => {
    it('types the code it receives', async () => {
      await page.goto(`${base}/login`);
      const { exec } = run({
        data: {
          scrapeEventsService: {
            requestOtp: async () => '123456',
            emit: () => {},
          },
        },
      });
      expect(await exec('waitForOtp', { selector: '#pw' })).toBe('123456');
      expect(await page.$eval('#pw', (p) => p.textContent)).toBe('123456');
    });

    it('gives up after the configured timeout', async () => {
      await page.goto(`${base}/login`);
      const { exec } = run({
        data: { scrapeEventsService: new ScrapeEventsService() },
      });
      await expect(
        exec('waitForOtp', { selector: '#pw', timeout: 100 }),
      ).rejects.toThrow(/OTP/);
    }, 5_000);
  });

  describe('templates', () => {
    it('inserts values verbatim, without HTML escaping', async () => {
      const { exec, previousData } = run();
      previousData.set('href', '/item?id=1&ref=a');
      await exec('navigate', { url: `${base}{{previousData.href}}` });
      expect(page.url()).toBe(`${base}/item?id=1&ref=a`);
    });

    it('resolves templates in nested params', async () => {
      const { exec, previousData } = run();
      previousData.set('price', '10');
      expect(
        await exec('transform', {
          data: { p: '{{previousData.price}}' },
          expression: '$number(p) * 2',
        }),
      ).toBe(20);
    });

    it('evaluates the documented jsonata helper', async () => {
      const { exec, previousData } = run();
      previousData.set('items', [1, 2, 3]);
      const artifact = await exec('artifacts', {
        type: 'text',
        data: "{{jsonata previousData.items '$count($)'}} items",
      });
      expect(artifact.data).toBe('3 items');
    });
  });

  it('artifacts detects the display type', async () => {
    const { exec, previousData } = run();
    previousData.set('rows', [{ a: 1 }]);
    expect(
      (await exec('artifacts', { data: '{{previousData.rows}}' })).type,
    ).toBe('table');
    expect(
      (await exec('artifacts', { data: 'https://example.com' })).type,
    ).toBe('link');
    const card = await exec('artifacts', {
      data: '{{previousData.rows}}',
      type: 'card',
      template: '<b>{{a}}</b>',
    });
    expect(card.renderedItems).toEqual(['<b>1</b>']);
  });

  describe('loop / skipIf / break', () => {
    it('iterates handles via $loopItem and passes variables on', async () => {
      const { exec, previousData } = run({ variables: { key: 'products' } });
      await exec('getAll', { selector: '.product' }, 'products');
      await exec('loop', {
        elementKey: '{{variables.key}}',
        actions: [
          act('extract', { element: '$loopItem', selector: '.price' }, 'price'),
          act('transform', { expression: '$append(seen, [price])' }, 'seen'),
        ],
      });
      expect(previousData.get('seen')).toEqual(['10', '20', '30']);
    });

    it('does not carry a value over to an item that has none', async () => {
      const { exec, previousData } = run();
      await exec('getAll', { selector: '.product' }, 'products');
      await exec('loop', {
        elementKey: 'products',
        actions: [
          act(
            'extract',
            {
              element: '$loopItem',
              selector: ':scope:first-child .price',
            },
            'price',
          ),
          act(
            'transform',
            { expression: '$append(seen, [{"price": price}])' },
            'seen',
          ),
        ],
      });
      expect(previousData.get('seen')).toEqual([{ price: '10' }, {}, {}]);
    });

    it('reverse does not modify the source list', async () => {
      const { exec, previousData } = run();
      previousData.set('list', ['a', 'b', 'c']);
      const params = {
        elementKey: 'list',
        reverse: true,
        actions: [act('logger', { level: 'log', message: 'x' })],
      };
      const first = await exec('loop', params);
      const second = await exec('loop', params);
      expect(first.iterations.map((i: any) => i.value)).toEqual([
        'c',
        'b',
        'a',
      ]);
      expect(second.iterations.map((i: any) => i.value)).toEqual([
        'c',
        'b',
        'a',
      ]);
      expect(previousData.get('list')).toEqual(['a', 'b', 'c']);
    });

    it('skipIf skips one iteration, break ends the loop and restores the loop path', async () => {
      const { exec, previousData, data } = run();
      previousData.set('list', [1, 2, 3, 4]);
      await exec('loop', {
        elementKey: 'list',
        actions: [
          act(
            'transform',
            { expression: 'currentData.loop.value = 2' },
            'isTwo',
          ),
          act('skipIf', { condition: 'isTwo' }),
          act('break', { condition: 'currentData.loop.value = 4' }),
          act(
            'transform',
            { expression: '$append(seen, [currentData.loop.value])' },
            'seen',
          ),
        ],
      });
      expect(previousData.get('seen')).toEqual([1, 3]);
      expect((data as any).loopPath).toEqual([]);
    });
  });

  it('storeData is readable in the same run and persisted', async () => {
    const calls: any[] = [];
    const { exec } = run({
      data: {
        scrapeId: 's',
        runId: 'r',
        databaseService: {
          storeData: async (...a: any[]) => void calls.push(a),
        },
      },
    });
    await exec('storeData', { key: 'shop.last', value: 'x1', persist: true });
    expect(
      (await exec('artifacts', { data: 'last={{storedData.shop.last}}' })).data,
    ).toBe('last=x1');
    expect(calls[0]).toEqual(['s', 'shop.last', 'x1', undefined]);
  });

  describe('files', () => {
    it('downloads a large file unchanged', async () => {
      const file = await run().exec('download', {
        url: '/big',
        path: tmp,
        filename: 'big.bin',
      });
      expect(fs.readFileSync(file).equals(BIG)).toBe(true);
    });

    it('download, fileExists', async () => {
      const { exec } = run();
      const file = await exec('download', {
        url: '/file.pdf',
        path: tmp,
        filename: 'a.pdf',
        expectMagic: '%PDF',
      });
      expect(fs.readFileSync(file, 'latin1')).toBe('%PDF-1.7 fixture');
      expect(
        await exec('download', {
          url: '/',
          path: tmp,
          filename: 'b.pdf',
          expectMagic: '%PDF',
        }),
      ).toBeNull();
      expect(await exec('fileExists', { path: tmp, pattern: '*.pdf' })).toBe(
        true,
      );
      expect(await exec('fileExists', { path: path.join(tmp, 'b.pdf') })).toBe(
        false,
      );
    });

    it('screenshot', async () => {
      const cwd = process.cwd();
      process.chdir(tmp);
      try {
        const file = await run().exec('screenshot');
        expect(fs.statSync(file).size).toBeGreaterThan(1000);
      } finally {
        process.chdir(cwd);
      }
    });
  });

  it('logger, notify', async () => {
    const sent: any[] = [];
    const { exec } = run({
      data: {
        scrapeId: 's',
        scrapeEventsService: {
          emit: () => {},
          sendNotification: async (...a: any[]) => void sent.push(a),
        },
      },
    });
    await exec('logger', { message: 'hi', level: 'log' });
    expect(await exec('notify', { title: 'T', message: 'M' })).toBe(true);
    expect(sent[0][2]).toMatchObject({
      title: 'T',
      message: 'M',
      type: 'info',
    });
  });

  it('webhook, telegram', async () => {
    const { exec } = run({ variables: { token: 't0k' } });
    const res = await exec('webhook', {
      url: `${base}/hook`,
      headers: { Authorization: 'Bearer {{variables.token}}' },
      body: { nested: { token: '{{variables.token}}' } },
    });
    expect(res).toEqual({ ok: true });
    expect(received[0]).toMatchObject({
      method: 'POST',
      auth: 'Bearer t0k',
      body: '{"nested":{"token":"t0k"}}',
    });
    expect(await exec('telegram', { chatId: '1', message: 'x' })).toBeNull();
  });

  it('a whole run survives handles in results while secrets are registered', async () => {
    const redaction = new SecretRedactionService();
    redaction.registerSecret('S3cret!');
    const events: any[] = [];
    const saved: any[] = [];
    const record =
      (type: string) =>
      (...args: any[]) =>
        void events.push([type, JSON.stringify(redaction.redactObject(args))]);
    const db: any = new Proxy(
      {},
      {
        get:
          (_t, method) =>
          async (...args: any[]) => {
            saved.push([method, JSON.stringify(args)]);
            return { id: 1 };
          },
      },
    );
    const service = new ScrapeExecutionService(
      (handler as any).fakePuppeteer,
      handler,
      new Proxy({}, { get: (_t, m) => record(String(m)) }) as any,
      db,
      { publish: async () => {} } as any,
      redaction,
    );
    const previousData = new Map<string, any>([['var_pw', 'S3cret!']]);
    await service.executeScrape(
      {
        id: 's',
        steps: [
          {
            name: 'one',
            actions: [
              act('navigate', { url: base }),
              act('getAll', { selector: '.product' }, 'products'),
            ],
          },
        ],
      } as any,
      'r',
      previousData,
      {},
      { pw: 'S3cret!' },
    );
    const debug = saved.find(
      ([m, a]) => m === 'storeData' && a.includes('__debugData'),
    )[1];
    expect(debug).not.toContain('S3cret!');
    expect(events.map((e) => e[0])).toContain('updateActionStatus');
    await expect(
      service.executeScrape(
        {
          id: 's',
          steps: [
            {
              name: 'bad',
              actions: [
                act('waitForSelector', { selector: '.nope', timeout: 50 }),
              ],
            },
          ],
        } as any,
        'r2',
        new Map(),
        {},
        {},
      ),
    ).rejects.toThrow();
    const stepEvents = events
      .filter((e) => e[0] === 'updateStepStatus')
      .map((e) => e[1]);
    expect(stepEvents.at(-1)).toContain('"error"');
  });
});
