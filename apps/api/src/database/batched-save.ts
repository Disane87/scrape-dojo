import { Logger } from '@nestjs/common';
import { SqljsDriver } from 'typeorm/driver/sqljs/SqljsDriver';

/**
 * sql.js schreibt bei jeder Änderung die ganze Datei. Eine einzelne Änderung wird
 * weiterhin sofort gespeichert, viele kurz hintereinander nur einmal pro `interval`.
 * Bei einem Absturz fehlt höchstens dieser Zeitraum.
 */
export function batchSaves(driver: SqljsDriver, interval = 1000): void {
  const logger = new Logger('DatabaseModule');
  let timer: NodeJS.Timeout | undefined;
  let saving: Promise<void> | undefined;
  let lastSave = -Infinity;

  const schedule = (wait: number) => {
    timer = setTimeout(() => {
      timer = undefined;
      save().catch((error) => {
        logger.error(`❌ Database not saved, trying again: ${error.message}`);
        if (!timer) schedule(interval);
      });
    }, wait);
  };

  const save = async (): Promise<void> => {
    // Der Export schließt die Datenbank kurz und bräche eine Transaktion ab
    if (saving || (driver.queryRunner as any)?.isTransactionActive) {
      if (!timer) schedule(10);
      return;
    }
    saving = driver.save();
    try {
      await saving;
    } finally {
      saving = undefined;
      lastSave = performance.now();
    }
  };

  driver.autoSave = async () => {
    if (timer) return;
    const wait = saving ? interval : lastSave + interval - performance.now();
    if (wait > 0) schedule(wait);
    else await save();
  };

  const disconnect = driver.disconnect.bind(driver);
  driver.disconnect = async () => {
    await saving?.catch(() => undefined);
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
      await driver.save();
    }
    await disconnect();
  };
}
