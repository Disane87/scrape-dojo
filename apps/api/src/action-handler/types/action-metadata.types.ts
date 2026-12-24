/**
 * Action Metadata Types
 * WICHTIG: Halte diese synchron mit libs/shared/src/lib/interfaces.ts
 */

/** Category for grouping actions in the UI */
export type ActionCategory =
  | 'navigation'
  | 'interaction'
  | 'extraction'
  | 'flow'
  | 'utility'
  | 'data';

/**
 * How a parameter is entered and checked. Every value except `actions` may also
 * be a Handlebars template such as `{{previousData.title}}`.
 */
export type ActionParamType =
  | 'string'
  | 'text'
  | 'selector'
  | 'expression'
  | 'number'
  | 'boolean'
  | 'select'
  | 'list'
  | 'object'
  | 'any'
  | 'result'
  | 'results'
  | 'actions';

/** One parameter of an action */
export interface ActionParam {
  name: string;
  /** `result(s)` is the name of an earlier action, `expression` is JSONata */
  type: ActionParamType;
  label: string;
  description: string;
  required?: boolean;
  /** Only required as long as this other parameter is empty */
  requiredUnless?: string;
  /** Value that applies when the parameter is missing */
  default?: string | number | boolean;
  options?: string[];
  placeholder?: string;
}

/** Metadata for an action - defined in each action class */
export interface ActionMetadata {
  /** Action identifier (e.g., 'navigate', 'click') */
  name: string;
  /** Human-readable display name */
  displayName: string;
  /** Lucide icon name (PascalCase, e.g., "Globe", "MousePointer") */
  icon: string;
  /** Description of what the action does */
  description: string;
  /** Primary color (Tailwind color name without prefix, e.g., "blue", "purple") */
  color: string;
  /** Category for grouping in UI */
  category: ActionCategory;
  /** Everything that can be set in `params` */
  params: ActionParam[];
  /** What later actions find in `previousData.<name>`, empty when nothing */
  result?: string;
}

/** All available action metadata from the API */
export interface ActionMetadataMap {
  [actionName: string]: ActionMetadata;
}
