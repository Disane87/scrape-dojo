import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { FilesController } from './files.controller';

describe('FilesController', () => {
  const controller = new FilesController();
  let root: string;
  let res: any;

  const write = (name: string) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'x');
    return file;
  };

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'files-')));
    vi.spyOn(process, 'cwd').mockReturnValue(root);
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
      download: vi.fn(),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    fs.rmSync(root, { recursive: true });
  });

  it('sends a file from the download folder, by relative and absolute path', () => {
    const file = write('downloads/shop/a.pdf');
    for (const requested of ['./downloads/shop/a.pdf', file]) {
      controller.downloadFile(requested, res);
      expect(res.download).toHaveBeenLastCalledWith(
        file,
        'a.pdf',
        expect.any(Function),
      );
    }
  });

  it('refuses everything outside, whether it exists or not', () => {
    write('.env');
    write('data/scrape-dojo.db');
    write('downloads-old/a.pdf');
    for (const requested of [
      '.env',
      path.join(root, 'data/scrape-dojo.db'),
      './downloads/../.env',
      './downloads-old/a.pdf',
      '../missing',
    ]) {
      expect(() => controller.downloadFile(requested, res)).toThrow(
        'outside the allowed folders',
      );
    }
    expect(res.download).not.toHaveBeenCalled();
  });

  it('refuses a link that leads outside', () => {
    write('secret/key.txt');
    write('downloads/a.pdf');
    fs.symlinkSync(
      path.join(root, 'secret'),
      path.join(root, 'downloads/link'),
      'junction',
    );
    expect(() =>
      controller.downloadFile('./downloads/link/key.txt', res),
    ).toThrow('outside the allowed folders');
  });

  it('allows a download folder that is a link itself', () => {
    const file = write('volume/a.pdf');
    fs.symlinkSync(
      path.join(root, 'volume'),
      path.join(root, 'downloads'),
      'junction',
    );
    controller.downloadFile('./downloads/a.pdf', res);
    expect(res.download.mock.lastCall[0]).toBe(file);
  });

  it('allows the folders from SCRAPE_DOJO_DOWNLOAD_DIRS', () => {
    const file = write('invoices/a.pdf');
    vi.stubEnv('SCRAPE_DOJO_DOWNLOAD_DIRS', `./other, ${root}/invoices`);
    controller.downloadFile('./invoices/a.pdf', res);
    expect(res.download.mock.lastCall[0]).toBe(file);
  });

  it('reports a missing file, a folder and a missing path', () => {
    write('downloads/a.pdf');
    expect(() => controller.downloadFile('./downloads/b.pdf', res)).toThrow(
      'File not found',
    );
    expect(() => controller.downloadFile('./downloads', res)).toThrow(
      'not a file',
    );
    expect(() => controller.downloadFile(undefined, res)).toThrow('missing');
  });

  it('answers with an error unless the transfer has already started', () => {
    write('downloads/a.pdf');
    res.download.mockImplementation((_p: string, _n: string, done: any) =>
      done(new Error('Stream error')),
    );
    controller.downloadFile('./downloads/a.pdf', res);
    expect(res.status).toHaveBeenCalledWith(500);

    res.status.mockClear();
    res.headersSent = true;
    controller.downloadFile('./downloads/a.pdf', res);
    expect(res.status).not.toHaveBeenCalled();
  });
});
