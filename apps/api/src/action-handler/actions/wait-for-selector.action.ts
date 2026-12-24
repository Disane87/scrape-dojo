import { BaseAction } from './bases/base.action';
import { Action } from '../_decorators/action.decorator';

export type WaitActionParams = {
  selector: string;
  timeout?: number;
  optional?: boolean;
  /** Wartet, bis das Element verschwunden ist */
  hidden?: boolean;
  /** Optional: Bedingung die erfüllt sein muss damit gewartet wird (Handlebars-Template) */
  condition?: string | boolean;
};

@Action('waitForSelector', {
  displayName: 'Wait for Selector',
  icon: 'Hourglass',
  description: 'Wait until an element appears on the page',
  color: 'yellow',
  category: 'flow',
})
export class WaitForSelectorAction extends BaseAction<WaitActionParams> {
  async run(): Promise<boolean> {
    // Prüfe optionale Bedingung
    if (this.params.condition !== undefined) {
      const conditionMet =
        this.params.condition === true || this.params.condition === 'true';

      if (!conditionMet) {
        this.logger.log(
          `⏭️ Skipping wait: condition not met (${this.params.condition})`,
        );
        return false;
      }
      this.logger.debug(`✓ Condition met: ${this.params.condition}`);
    }

    const timeout = this.params.timeout || 30000;
    const optional = this.params.optional || false;
    const hidden = this.params.hidden || false;

    this.logger.log(
      `⏳ Waiting for: ${this.params.selector}${hidden ? ' to disappear' : ''} (timeout: ${timeout}ms, optional: ${optional})`,
    );

    try {
      await this.page.waitForSelector(this.params.selector, {
        timeout,
        ...(hidden && { hidden }),
      });
      this.logger.debug(`✅ Element ${hidden ? 'gone' : 'found'}`);
      return true;
    } catch (error) {
      if (optional) {
        this.logger.warn(
          `⚠️ Optional element ${hidden ? 'still visible' : 'not found'}: ${this.params.selector}`,
        );
        return false;
      }
      throw error;
    }
  }
}

export default WaitForSelectorAction;
