import { ElementHandle, Page } from 'puppeteer';
import { ScrapeAction } from '../../../scrape/types/scrape-action.interface';
import { ActionName } from '../actions.mapping';
import { PreviousData } from '../../types/previous-data.type';
import { ActionHandlerService } from '../../action-handler.service';
import Handlebars, {
  htmlEscapesToJsonata,
  PENDING_JSONATA,
  replaceJsonataTokens,
} from '../_helpers/handlebars.helper';
import { getValueFromPath } from '../_helpers/get-value-from-path.helper';
import { ScrapeActionData } from '../../../scrape/types/scrape-action-data.interface';
import { PuppeteerService } from '../../../puppeteer/puppeteer.service';
import { ScrapeLogger } from '../../../_logger/scrape-logger.service';

export abstract class BaseAction<TParams extends Record<string, any>>
  implements ScrapeAction<TParams>
{
  protected readonly logger: ScrapeLogger;
  protected page: Page;

  protected scrapeAction: ScrapeAction<TParams>;
  readonly originalParams: TParams; // Original, unveränderte Parameter

  protected previousData: PreviousData;

  protected readonly puppeteerService: PuppeteerService;

  protected storedData: object = {};
  protected variables: Record<string, string> = {};
  private pendingJsonata: Promise<string>[] = [];
  params: TParams; // Dynamisch aufgelöste Parameter, jetzt schreibbar

  data: ScrapeActionData = {
    currentData: {},
    storedData: {},
  };

  constructor(
    page: Page,
    previousData: PreviousData,
    scrapeAction: ScrapeAction<TParams>,
    actionHandlerService: ActionHandlerService,
    puppeteerService: PuppeteerService,
    data?: ScrapeActionData,
    storedData?: object,
    variables?: Record<string, string>,
  ) {
    this.page = page;
    this.name = scrapeAction.name;
    this.previousData = previousData;
    this.storedData = storedData;
    this.variables = variables || {};
    this.scrapeAction = scrapeAction;
    this.puppeteerService = puppeteerService;

    this.originalParams = { ...scrapeAction.params }; // Kopiere die Original-Parameter
    this.params = { ...scrapeAction.params }; // Initiale Kopie der Parameter

    if (data) {
      this.data = data;
    }

    // ScrapeLogger mit Event-Support und Secret-Redaktion erstellen
    const logContext = this.name
      ? `${this.constructor.name}|${this.name}`
      : this.constructor.name;
    this.logger = new ScrapeLogger(this.data?.secretRedaction);
    this.logger.setContext(logContext);
    this.logger.setEventContext(
      this.data?.scrapeEventsService,
      this.data?.scrapeId,
      this.data?.runId,
    );
    this.logger.debug(`⭐️ Action initialized`);

    // Build handlebars context once (lazy, only if needed)
    let handlebarsContext: any = null;
    const getHandlebarsContext = () => {
      if (!handlebarsContext) {
        handlebarsContext = {
          previousData: Object.fromEntries(previousData),
          currentData: this.data?.currentData || {},
          storedData: this.storedData,
          variables: this.variables,
          [PENDING_JSONATA]: this.pendingJsonata,
        };
      }
      return handlebarsContext;
    };

    for (const [key, value] of Object.entries(this.params)) {
      (this.params as any)[key] = this.resolveTemplates(
        key,
        value,
        getHandlebarsContext,
      );
    }
  }

  /** Löst Handlebars-Templates in einem Parameter auf, auch in verschachtelten Objekten und Arrays. */
  private resolveTemplates(
    key: string,
    value: unknown,
    getContext: () => any,
  ): unknown {
    // `template` und Loop-`actions` werden später mit ihrem eigenen Kontext gerendert
    if (key === 'template' || key === 'actions') return value;

    if (Array.isArray(value)) {
      return value.map((item) => this.resolveTemplates('', item, getContext));
    }
    if (value && Object.getPrototypeOf(value) === Object.prototype) {
      return Object.fromEntries(
        Object.entries(value).map(([k, v]) => [
          k,
          this.resolveTemplates(k, v, getContext),
        ]),
      );
    }
    if (typeof value !== 'string' || !value.includes('{{')) return value;

    const context = getContext();

    // Direkte Referenz (z.B. "{{ previousData.xyz }}") behält ihren Originaltyp
    const directRef = value.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
    if (directRef) {
      const resolved = this.resolvePathInContext(directRef[1].trim(), context);
      if (resolved !== undefined) return resolved;
    }

    // Werte müssen unverändert ankommen: HTML-Escaping würde URLs und Passwörter zerstören.
    // Nur in JSONata-Ausdrücken bleiben Anführungszeichen maskiert, sonst bricht ein ' im Wert den Ausdruck.
    const isJsonata = key === 'expression' || key === 'condition';
    const rendered = Handlebars.compile(value, { noEscape: !isJsonata })(
      context,
    );
    const result = isJsonata ? htmlEscapesToJsonata(rendered) : rendered;

    const lower = result.toLowerCase();
    return lower === 'true' || lower === 'false' ? lower === 'true' : result;
  }

  /**
   * Setzt die Ergebnisse des asynchronen `jsonata`-Helpers in die Parameter ein.
   * Muss vor run() aufgerufen werden.
   */
  async resolveAsyncParams(): Promise<void> {
    if (this.pendingJsonata.length === 0) return;
    const results = await Promise.all(this.pendingJsonata);
    this.params = replaceJsonataTokens(this.params, results) as TParams;
  }

  /**
   * Löst den `element`-Parameter auf. Erlaubt sind ein Handle (aus einem Template),
   * ein Key aus previousData, ein Pfad (previousData.x, currentData.x.value) und $loopItem.
   */
  protected resolveElement(ref: unknown): ElementHandle<Element> | undefined {
    if (!ref) return undefined;
    if (typeof ref !== 'string') return ref as ElementHandle<Element>;

    let handle: unknown;
    if (ref === '$loopItem') {
      const loop = this.data?.loopPath?.at(-1)?.name;
      handle = this.data?.currentData?.[loop]?.value;
    } else {
      const previousData = Object.fromEntries(this.previousData ?? []);
      handle =
        getValueFromPath(this.data, ref) ??
        getValueFromPath({ ...previousData, previousData }, ref);
    }

    if (!handle) {
      this.logger.warn(
        `⚠️ Element reference "${ref}" not found, using the whole page`,
      );
    }
    return handle as ElementHandle<Element> | undefined;
  }

  name: string;
  action: ActionName;

  /**
   * Löst einen Pfad wie "previousData.xyz" oder "currentData.abc.def" im Handlebars-Context auf
   */
  private resolvePathInContext(path: string, context: any): any {
    const parts = path.split('.');
    let current = context;

    for (const part of parts) {
      if (current === undefined || current === null) {
        return undefined;
      }
      current = current[part];
    }

    return current;
  }

  /**
   * Drückt Enter im Ziel (Element oder Tastatur) und wartet auf die Navigation. Der Listener muss vor dem
   * Tastendruck stehen, sonst wird eine schnelle Navigation verpasst. Bleibt sie aus
   * (z.B. bei SPAs), läuft der Workflow weiter.
   */
  protected async submitWithEnter(
    target: Pick<ElementHandle<Element>, 'press'>,
    timeout = 30000,
  ): Promise<void> {
    const navigation = this.page
      .waitForNavigation({ timeout })
      .catch((error) =>
        this.logger.warn(`⚠️ No navigation after Enter: ${error.message}`),
      );
    await target.press('Enter');
    await navigation;
  }

  // Methode zur dynamischen Auflösung der Parameter
  abstract run(): Promise<any>;
}
