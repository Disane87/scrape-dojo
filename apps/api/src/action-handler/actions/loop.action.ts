import { Page } from 'puppeteer';
import { BaseAction } from './bases/base.action';
import { PreviousData } from '../types/previous-data.type';
import { ScrapeAction } from '../../scrape/types/scrape-action.interface';
import { ActionHandlerService } from '../action-handler.service';
import { Action } from '../_decorators/action.decorator';
import { ScrapeActionData } from '../../scrape/types/scrape-action-data.interface';
import { PuppeteerService } from '../../puppeteer/puppeteer.service';
import { BreakLoopError } from '../errors/break-loop.error';
import { describeHandles } from './_helpers/describe-handles';

export type LoopActionParams = {
  elementKey: string;
  actions: Array<ScrapeAction<unknown>>;
  reverse: boolean;
};

/** Eine Aktion in einem Durchlauf, wie Verlauf und Editor sie anzeigen */
interface ChildAction {
  name: string;
  actionType?: string;
  status: string;
  error?: string;
  result?: { result: unknown };
  loopIterations?: unknown[];
  loopTotal?: number;
  loopCurrent?: number;
}

@Action('loop', {
  displayName: 'Loop',
  icon: 'Repeat',
  description: 'Iterate over a list of elements or values',
  color: 'amber',
  category: 'flow',
})
export class LoopAction extends BaseAction<LoopActionParams> {
  constructor(
    page: Page,
    previousData: PreviousData,
    scrapeAction: ScrapeAction<LoopActionParams>,
    protected actionsHandlerService: ActionHandlerService,
    protected puppeteerService: PuppeteerService,
    data?: ScrapeActionData,
    storedData?: ScrapeActionData,
    variables?: Record<string, string>,
  ) {
    super(
      page,
      previousData,
      scrapeAction,
      actionsHandlerService,
      puppeteerService,
      data,
      storedData,
      variables,
    );
  }

  async run(): Promise<any> {
    const parentLoopPath = [...(this.data?.loopPath ?? [])];
    try {
      return await this.iterate(parentLoopPath);
    } finally {
      // Auch bei Break oder Fehler: nachfolgende Loops dürfen nicht unter dieser hängen
      if (this.data) this.data.loopPath = parentLoopPath;
    }
  }

  private async iterate(
    parentLoopPath: Array<{ name: string; index: number }>,
  ): Promise<any> {
    // Hole die Elemente aus dem actionMap mithilfe des angegebenen Schlüssels
    let elements: unknown[] = this.previousData.get(this.params.elementKey);
    if (!elements || elements.length === 0) {
      this.logger.warn(`No elements found for key: ${this.params.elementKey}`);
      return { iterations: [], total: 0 };
    }

    if (!Array.isArray(elements)) {
      this.logger.warn(
        `Elements for key ${this.params.elementKey} are not an array`,
      );
      elements = [elements];
    }

    if (this.params.reverse == true) {
      elements = [...elements].reverse();
      this.logger.log(`🔙 Looping in reversed order`);
    }

    // Hole scrapeEventsService, scrapeId und runId für Live-Updates
    const scrapeEventsService = this.data?.scrapeEventsService;
    const scrapeId = this.data?.scrapeId;
    const runId = this.data?.runId;

    // Array zum Speichern der Loop-Iterationsdaten
    const iterations: Array<{
      index: number;
      value: unknown;
      status: string;
      childActions: ChildAction[];
    }> = [];

    // Iteriere durch die Elemente und führe die angegebenen Aktionen aus
    for (let i = 0; i < elements.length; i++) {
      const element = elements[i];
      const iterationData = {
        index: i,
        value: element,
        status: 'running',
        childActions: [] as ChildAction[],
      };

      // Aktualisiere den loopPath für diese Iteration
      const currentLoopPath = [
        ...parentLoopPath,
        { name: this.name, index: i },
      ];
      this.data.loopPath = currentLoopPath;

      // Meldet jeden Child-Start und genau ein Ende, auch bei Break oder Fehler
      const emitIteration = (status: 'running' | 'completed' | 'error') => {
        if (!scrapeEventsService || !scrapeId) return;
        const loopValue =
          typeof element === 'string' || typeof element === 'number'
            ? String(element)
            : `Element ${i + 1}`;
        scrapeEventsService.updateLoopIteration(
          scrapeId,
          this.name,
          i,
          elements.length,
          loopValue,
          runId,
          parentLoopPath,
          status,
          // Innere Schleifen melden ihre Durchläufe selbst
          iterationData.childActions.map((child) => ({
            ...child,
            loopIterations: undefined,
          })),
        );
      };
      // Setze Einrückungstiefe basierend auf Loop-Pfad
      this.logger.setIndentLevel(currentLoopPath.length - 1);
      this.logger.log(
        `🔄 Loop "${this.name}": Iteration ${i + 1}/${elements.length}`,
      );

      if (!this.params.actions) {
        this.logger.warn(`No actions provided for loop`);
        return;
      }

      this.logger.indent();

      for (const [actionIndex, actionConfig] of this.params.actions.entries()) {
        const child: ChildAction = {
          name: actionConfig.name || `${actionConfig.action}-${actionIndex}`,
          actionType: actionConfig.action,
          status: 'running',
        };
        iterationData.childActions.push(child);
        emitIteration('running');

        this.data.currentData[this.name] = { value: element, index: i };

        try {
          const ret = await this.actionsHandlerService.handleAction(
            actionConfig,
            this.previousData,
            this.data,
            this.storedData,
          );

          child.status = 'completed';
          if (actionConfig.action === 'loop') {
            child.loopIterations = ret?.iterations;
            child.loopTotal = ret?.total;
            child.loopCurrent = ret?.current;
          } else if (ret !== undefined && ret !== null) {
            child.result = { result: describeHandles(ret) };
          }

          // Prüfe ob skipCurrentIteration gesetzt wurde (von skipIf Action)
          if (this.data.skipCurrentIteration) {
            this.logger.debug(
              `⏭️ Skipping remaining actions in iteration ${i + 1}`,
            );
            this.data.skipCurrentIteration = false; // Reset für nächste Iteration
            break; // Breche die innere Schleife ab (Actions), gehe zur nächsten Iteration
          }

          // Ohne Ergebnis darf nicht der Wert der vorigen Iteration stehen bleiben
          if (ret === undefined || ret === null) {
            this.previousData.delete(actionConfig.name);
          } else {
            this.previousData.set(actionConfig.name, ret);
          }
        } catch (error) {
          // Sammle Child-Action Error
          const errorMessage =
            error instanceof Error
              ? error.message
              : typeof error === 'string'
                ? error
                : JSON.stringify(error);

          const isBreak = error instanceof BreakLoopError;
          child.status = isBreak ? 'completed' : 'failed';
          if (!isBreak) child.error = errorMessage;

          if (error instanceof BreakLoopError) {
            if (error.breakLevels > 1) {
              // Reduziere die Ebenen und wirf weiter an äußere Loop
              this.logger.warn(
                `🛑 Breaking loop "${this.name}" (${error.breakLevels - 1} more levels to break)`,
              );
              iterationData.status = 'broken';
              iterations.push(iterationData);
              emitIteration('completed');
              throw new BreakLoopError(error.breakLevels - 1);
            } else {
              // Letzte Ebene - beende nur diese Loop
              this.logger.warn(`🛑 Breaking loop "${this.name}"`);
              iterationData.status = 'broken';
              iterations.push(iterationData);
              emitIteration('completed');
              return { iterations, total: elements.length, current: i + 1 };
            }
          }

          // Bei allen anderen Fehlern: Iteration als failed markieren und zurückgeben
          this.logger.error(
            `Error executing action "${actionConfig.action}": ${errorMessage}`,
          );
          iterationData.status = 'failed';
          iterations.push(iterationData);
          emitIteration('error');

          // Gebe Loop-Daten zurück bevor Error geworfen wird, damit sie gespeichert werden
          // Der Error wird dann vom Caller behandelt
          throw error;
        }
      }

      iterationData.status = 'completed';
      iterations.push(iterationData);

      emitIteration('completed');

      this.logger.outdent();
    }

    this.logger.log(
      `✅ Loop "${this.name}" completed all ${elements.length} iterations`,
    );
    return { iterations, total: elements.length, current: elements.length };
  }
}

export default LoopAction;
