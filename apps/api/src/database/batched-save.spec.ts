import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { SqljsDriver } from 'typeorm/driver/sqljs/SqljsDriver';
import { batchSaves } from './batched-save';

describe('batchSaves', () => {
  let folder: string;
  let location: string;
  let open: DataSource[];

  const connect = async (interval?: number) => {
    const source = new DataSource({ type: 'sqljs', location, autoSave: true });
    const driver = source.driver as SqljsDriver;
    const save = vi.spyOn(driver, 'save');
    if (interval) batchSaves(driver, interval);
    await source.initialize();
    open.push(source);
    return { source, save };
  };
  /** Was nach einem Absturz noch da wäre */
  const stored = async () => {
    const { source } = await connect();
    const [{ n }] = await source.query('SELECT count(*) AS n FROM t');
    return n;
  };

  beforeEach(() => {
    open = [];
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'saves-'));
    location = path.join(folder, 'test.db');
  });

  afterEach(async () => {
    for (const source of open) if (source.isInitialized) await source.destroy();
    fs.rmSync(folder, { recursive: true });
  });

  const insert = async (source: DataSource) => {
    const runner = source.createQueryRunner();
    await runner.query('INSERT INTO t VALUES (1)');
    await (runner as any).flush();
  };

  it('saves a single change at once and many changes together', async () => {
    const { source, save } = await connect(150);
    const runner = source.createQueryRunner();
    await runner.query('CREATE TABLE t (a)');
    await (runner as any).flush();
    expect(save).toHaveBeenCalledTimes(1);
    expect(await stored()).toBe(0);

    for (let i = 0; i < 50; i++) await insert(source);
    expect(save.mock.calls.length).toBeLessThan(5);
    await vi.waitFor(async () => expect(await stored()).toBe(50));
  });

  it('saves the rest when the application stops', async () => {
    const { source } = await connect(60_000);
    await source.query('CREATE TABLE t (a)');
    await insert(source);
    await insert(source);
    await source.destroy();
    expect(await stored()).toBe(2);
  });

  it('does not save in the middle of a transaction', async () => {
    const { source } = await connect(20);
    await source.query('CREATE TABLE t (a)');
    await insert(source);
    await insert(source);
    const runner = source.createQueryRunner();
    await runner.startTransaction();
    await runner.query('INSERT INTO t VALUES (1)');
    await new Promise((resolve) => setTimeout(resolve, 80));
    await runner.rollbackTransaction();
    await vi.waitFor(async () => expect(await stored()).toBe(2));
  });

  it('tries again when the file cannot be written', async () => {
    const { source, save } = await connect(20);
    await source.query('CREATE TABLE t (a)');
    await insert(source);
    save.mockRejectedValueOnce(new Error('disk full'));
    await insert(source);
    await vi.waitFor(async () => expect(await stored()).toBe(2));
  });
});
