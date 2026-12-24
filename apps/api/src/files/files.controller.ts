import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Logger,
  NotFoundException,
  Post,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';

@Controller('files')
export class FilesController {
  private readonly logger = new Logger(FilesController.name);

  @Post('download')
  downloadFile(@Body('path') filePath: string, @Res() res: Response): void {
    if (typeof filePath !== 'string' || !filePath) {
      throw new BadRequestException('path is missing');
    }

    const folders = this.allowedFolders();
    const file = this.resolveInside(filePath, folders);
    if (!file) this.reject(filePath);
    if (!fs.existsSync(file)) throw new NotFoundException('File not found');

    // Ein Link im Ordner darf nicht nach draußen führen, der Ordner selbst darf einer sein
    const realFolders = folders
      .filter((folder) => fs.existsSync(folder))
      .map((folder) => fs.realpathSync(folder));
    const realFile = this.resolveInside(fs.realpathSync(file), realFolders);
    if (!realFile) this.reject(filePath);
    if (!fs.statSync(realFile).isFile()) {
      throw new BadRequestException('Path is not a file');
    }

    const fileName = path.basename(file);
    res.download(realFile, fileName, (error) => {
      if (!error) {
        this.logger.log(`✅ File downloaded: ${fileName}`);
        return;
      }
      this.logger.error(`❌ Error sending file: ${error.message}`);
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: error.message });
      }
    });
  }

  private allowedFolders(): string[] {
    const extra = (process.env.SCRAPE_DOJO_DOWNLOAD_DIRS ?? '').split(',');
    return ['./downloads', ...extra]
      .map((folder) => folder.trim())
      .filter(Boolean)
      .map((folder) => path.resolve(folder));
  }

  private resolveInside(file: string, folders: string[]): string | null {
    for (const folder of folders) {
      const relative = path.relative(folder, path.resolve(file));
      if (relative.startsWith('..') || path.isAbsolute(relative)) continue;
      return path.join(folder, relative);
    }
    return null;
  }

  private reject(filePath: string): never {
    this.logger.warn(`⛔ Download outside the allowed folders: ${filePath}`);
    throw new ForbiddenException(
      'The file is outside the allowed folders. Add its folder to SCRAPE_DOJO_DOWNLOAD_DIRS.',
    );
  }
}
