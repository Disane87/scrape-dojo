/**
 * Ersetzt Puppeteer-Handles durch ihre Beschreibung (z.B. "li.product").
 * Handles leben nur im Browser und ergeben in DB und UI sonst `{"handle":{}}`.
 */
export function describeHandles(value: any): any {
  if (typeof value?.remoteObject === 'function') {
    return `<${value.remoteObject().description ?? 'element'}>`;
  }
  if (Array.isArray(value)) return value.map(describeHandles);
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, describeHandles(v)]),
    );
  }
  return value;
}
