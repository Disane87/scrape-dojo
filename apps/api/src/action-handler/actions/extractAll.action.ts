import { BaseAction } from './bases/base.action';
import { Action } from '../_decorators/action.decorator';

export type ExtractAllParams = {
  selector: string; // Der CSS-Selektor, um die Elemente zu holen
  element: string;
  property: string;
};

@Action('extractAll', {
  displayName: 'Extract All',
  icon: 'FileOutput',
  description: 'Extract text or attributes from multiple elements',
  color: 'cyan',
  category: 'extraction',
})
export class ExtractAllAction extends BaseAction<ExtractAllParams> {
  // Verwende den params-Typ aus BaseAction ohne ihn erneut zu definieren
  async run(): Promise<string[] | null> {
    const pageOrElement = this.resolveElement(this.params.element) || this.page;
    let prop = this.params.property;

    if (!prop) {
      prop = 'textContent';
    }

    this.logger.debug(
      `🔍 Extracting all ${prop} from: ${this.params.selector}`,
    );

    try {
      // Alles in einem Aufruf: einzeln abgefragt kostet jedes Element eine Runde zum Browser
      const raw = await pageOrElement.$$eval(
        this.params.selector,
        (elements, name) =>
          elements.map((element) => {
            const value = name.startsWith('data-')
              ? element.getAttribute(name)
              : (element as any)[name];
            return value === null || value === undefined ? '' : String(value);
          }),
        prop,
      );
      if (raw.length === 0) {
        this.logger.warn(`⚠️ No elements found: ${this.params.selector}`);
        return null;
      }

      this.logger.log(`📦 Found ${raw.length} elements`);
      const values = raw.map((value) => value.trim()).filter(Boolean);

      this.logger.log(`📤 Extracted ${values.length} values`);
      return values;
    } catch (ex) {
      this.logger.error(`❌ ExtractAll error: ${ex.message}`);
      return null;
    }
  }
}

export default ExtractAllAction;
