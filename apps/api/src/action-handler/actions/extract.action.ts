import { BaseAction } from './bases/base.action';
import { Action } from '../_decorators/action.decorator';

export type ExtractActionParams = {
  selector: string;
  element: string;
  property: string;
};

@Action('extract', {
  displayName: 'Extract',
  icon: 'FileOutput',
  description: 'Extract text or attribute from a single element',
  color: 'cyan',
  category: 'extraction',
})
export class ExtractAction extends BaseAction<ExtractActionParams> {
  // Verwende den params-Typ aus BaseAction ohne ihn erneut zu definieren
  async run(): Promise<string | null> {
    const pageOrElement = this.resolveElement(this.params.element) || this.page;
    let prop = this.params.property;

    if (!prop) {
      prop = 'textContent';
    }

    this.logger.debug(`🔍 Extracting ${prop} from: ${this.params.selector}`);

    try {
      const value = await pageOrElement.$(this.params.selector);
      if (!value) {
        this.logger.error(`❌ Element not found: ${this.params.selector}`);
        return null;
      }

      // data-* sind Attribute, keine DOM-Properties
      const raw = prop.startsWith('data-')
        ? await value.evaluate((el, attr) => el.getAttribute(attr), prop)
        : await (await value.getProperty(prop)).jsonValue();
      if (raw === null || raw === undefined) {
        this.logger.warn(`⚠️ ${this.params.selector} has no "${prop}"`);
        return null;
      }

      const result = String(raw).trim();
      const preview =
        result.length > 50 ? result.substring(0, 50) + '...' : result;
      this.logger.log(`📤 Extracted: "${preview}"`);
      return result;
    } catch (ex) {
      this.logger.error(`❌ Extract error: ${ex.message}`);
      return null;
    }
  }
}

export default ExtractAction;
