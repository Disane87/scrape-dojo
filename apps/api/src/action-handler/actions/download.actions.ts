import { BaseAction } from './bases/base.action';
import { Action } from '../_decorators/action.decorator';

import * as fs from 'fs';
import * as path from 'path';
import { URL } from 'url';

export type DownloadActionParams = {
  url: string; // Die URL, die heruntergeladen werden soll
  path: string;
  filename: string;
  /**
   * Optional: Signatur, mit der die Datei beginnen muss, z. B. "%PDF".
   *
   * Ohne diesen Parameter aendert sich nichts. Ist er gesetzt und passt der
   * Anfang nicht, wird die Datei NICHT geschrieben und die Aktion liefert
   * null — statt eine Fehlerseite unter dem erwarteten Namen abzulegen.
   */
  expectMagic?: string;
};

@Action('download', {
  displayName: 'Download',
  icon: 'Download',
  description: 'Download a file from a URL',
  color: 'green',
  category: 'utility',
})
export class DownloadAction extends BaseAction<DownloadActionParams> {
  async run(): Promise<string> {
    const { url, path: downloadPath, filename } = this.params;

    try {
      const resolvedUrl = await this.resolveDownloadUrl(url);

      this.logger.log(`📥 Downloading: ${resolvedUrl}`);
      this.logger.debug(`📁 Target path: ${downloadPath}`);
      this.logger.debug(`📄 Filename: ${filename}`);

      // Validierung: Filename darf nicht leer sein
      if (!filename || filename.trim() === '') {
        this.logger.error(
          `❌ Filename is empty! Check template variable resolution.`,
        );
        this.logger.debug(
          `Previous data: ${JSON.stringify(Object.fromEntries(this.previousData))}`,
        );
        throw new Error('Filename parameter is required and cannot be empty');
      }

      // Erstelle Unterordner mit scrapeId für bessere Organisation
      // Der scrapeId wird nach dem ersten Verzeichnis eingefügt
      const scrapeId = this.data?.scrapeId;
      let targetPath = downloadPath;

      if (scrapeId) {
        // Zerlege den Pfad in Segmente und füge scrapeId nach dem Root ein
        const normalizedPath = downloadPath.replace(/\\/g, '/');
        const segments = normalizedPath.split('/').filter((s) => s !== '');

        if (segments.length > 0) {
          // Finde den Root-Teil (z.B. "./downloads" oder "downloads" oder "C:/downloads")
          const rootParts: string[] = [];
          let restParts: string[] = [];

          // Behandle relative Pfade (., ..)
          let i = 0;
          while (
            i < segments.length &&
            (segments[i] === '.' || segments[i] === '..')
          ) {
            rootParts.push(segments[i]);
            i++;
          }

          // Das erste "echte" Verzeichnis ist auch Teil des Roots
          if (i < segments.length) {
            rootParts.push(segments[i]);
            i++;
          }

          // Der Rest kommt nach dem scrapeId
          restParts = segments.slice(i);

          // Setze den neuen Pfad zusammen: root + scrapeId + rest
          targetPath = [...rootParts, scrapeId, ...restParts].join('/');
          this.logger.debug(
            `📂 Reorganized path with scrape subfolder: ${targetPath}`,
          );
        } else {
          targetPath = path.join(downloadPath, scrapeId);
        }
      }

      // Stelle sicher, dass das Zielverzeichnis existiert
      const absolutePath = path.resolve(targetPath);
      this.logger.debug(`📍 Resolved path: ${absolutePath}`);

      if (!fs.existsSync(absolutePath)) {
        fs.mkdirSync(absolutePath, { recursive: true });
        this.logger.debug(`📁 Created directory: ${absolutePath}`);
      }

      // Extrahiere sauberen Dateinamen aus URL wenn filename die volle URL ist
      let cleanFilename = filename;
      if (
        filename.startsWith('file://') ||
        filename.startsWith('http://') ||
        filename.startsWith('https://')
      ) {
        // Extrahiere nur den Dateinamen aus der URL
        cleanFilename = path.basename(new URL(filename).pathname);
      }

      const fullPath = path.join(absolutePath, cleanFilename);

      // Check for local file URL (file://)
      if (resolvedUrl.startsWith('file://')) {
        return await this.downloadLocalFile(resolvedUrl, fullPath);
      }

      // For HTTP(S) URLs: Use fetch in the browser context
      return await this.downloadRemoteFile(
        resolvedUrl,
        fullPath,
        cleanFilename,
      );
    } catch (error) {
      this.logger.error(
        `❌ Error while downloading file from URL: ${url}. Error: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Resolves relative / scheme-relative URLs against the current page URL.
   * This makes downloads robust when scrapers extract relative hrefs.
   */
  private async resolveDownloadUrl(rawUrl: string): Promise<string> {
    if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;

    // Already absolute (or special) URL
    if (
      rawUrl.startsWith('http://') ||
      rawUrl.startsWith('https://') ||
      rawUrl.startsWith('file://')
    ) {
      return rawUrl;
    }

    // Scheme-relative URLs like //example.com/path
    if (rawUrl.startsWith('//')) {
      const base = await this.page.url();
      const baseUrl = new URL(base);
      return `${baseUrl.protocol}${rawUrl}`;
    }

    // Relative URLs
    const base = await this.page.url();
    return new URL(rawUrl, base).toString();
  }

  /**
   * Kopiert eine lokale Datei (file:// URL)
   */
  /**
   * Prueft, ob der Dateianfang der erwarteten Signatur entspricht.
   *
   * Hintergrund: Laeuft eine Sitzung ab oder greift eine Bot-Erkennung, liefert
   * die Gegenstelle HTTP 200 mit einer HTML-Seite. Die wurde bisher unter dem
   * erwarteten Namen abgelegt — eine "Rechnung.pdf", die in Wahrheit
   * "<!DOCTYPE html>" enthaelt. Nachgelagerte Verarbeitung merkt das erst spaet
   * oder gar nicht.
   */
  private magicMatches(head: Buffer): boolean {
    const expected = this.params.expectMagic;
    if (!expected) {
      return true;
    }

    const actual = head
      .subarray(0, Buffer.byteLength(expected))
      .toString('latin1');
    if (actual === expected) {
      return true;
    }

    this.logger.error(
      `❌ ${this.params.filename}: expected content to start with ` +
        `${JSON.stringify(expected)} but found ${JSON.stringify(actual)} — ` +
        `file not written`,
    );
    return false;
  }

  private async downloadLocalFile(
    url: string,
    fullPath: string,
  ): Promise<string> {
    // Konvertiere file:// URL zu lokalem Pfad
    const fileUrl = new URL(url);
    const sourcePath = fileUrl.pathname;

    // Auf Windows: Entferne führenden Slash bei Pfaden wie /C:/...
    const normalizedPath =
      process.platform === 'win32' && sourcePath.startsWith('/')
        ? sourcePath.substring(1)
        : sourcePath;

    // Dekodiere URL-kodierte Zeichen
    const decodedPath = decodeURIComponent(normalizedPath);

    if (!fs.existsSync(decodedPath)) {
      this.logger.error(`❌ Local file not found: ${decodedPath}`);
      return null;
    }

    if (this.params.expectMagic) {
      const length = Buffer.byteLength(this.params.expectMagic);
      const head = Buffer.alloc(length);
      const fd = fs.openSync(decodedPath, 'r');
      try {
        fs.readSync(fd, head, 0, length, 0);
      } finally {
        fs.closeSync(fd);
      }
      if (!this.magicMatches(head)) {
        return null;
      }
    }

    // Kopiere die Datei
    fs.copyFileSync(decodedPath, fullPath);

    const stats = fs.statSync(fullPath);
    const fileSizeKB = Math.round(stats.size / 1024);
    this.logger.log(
      `✅ Copied local file: ${path.basename(fullPath)} (${fileSizeKB} KB)`,
    );

    return fullPath;
  }

  /**
   * Lädt eine Remote-Datei über fetch im Browser-Kontext herunter
   */
  private async downloadRemoteFile(
    url: string,
    fullPath: string,
    filename: string,
  ): Promise<string> {
    // Verwende die eingeloggte Page um das PDF herunterzuladen
    // page.evaluate kann fetch mit den richtigen Cookies ausführen
    // Als Base64: eine Liste aller Bytes ist langsam und bei großen Dateien verboten
    const content = await this.page.evaluate(async (downloadUrl: string) => {
      const response = await fetch(downloadUrl, {
        credentials: 'include', // Wichtig: Sendet Cookies mit!
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const blob = await response.blob();
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve((reader.result as string).split(',')[1] ?? '');
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
    }, url);

    if (!content) {
      this.logger.error(`❌ Failed to download: ${filename} - Empty response`);
      return null;
    }

    const buffer = Buffer.from(content, 'base64');
    if (!this.magicMatches(buffer)) {
      return null;
    }
    fs.writeFileSync(fullPath, buffer);

    const fileSizeKB = Math.round(buffer.length / 1024);
    this.logger.log(`✅ Downloaded: ${filename} (${fileSizeKB} KB)`);

    return fullPath;
  }
}

export default DownloadAction;
