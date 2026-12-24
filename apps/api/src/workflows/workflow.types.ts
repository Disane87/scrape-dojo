/** WICHTIG: Halte diese synchron mit libs/shared/src/lib/interfaces.ts */

import { ScrapeMetadata } from '../scrape/types/scrape.interface';

export interface WorkflowIssue {
  severity: 'error' | 'warning';
  /** Stable key, used by the UI to translate the message */
  code: string;
  /** Position in the definition, e.g. ['steps', 0, 'actions', 2, 'params', 'url'] */
  path: (string | number)[];
  message: string;
  /** Values that appear in the message */
  values?: Record<string, string>;
}

/** Definition exactly as stored in the file, without resolved values */
export interface WorkflowDefinition {
  id: string;
  metadata?: ScrapeMetadata;
  steps: { name: string; actions: WorkflowAction[] }[];
}

export interface WorkflowAction {
  name: string;
  action: string;
  params?: Record<string, unknown>;
}

export interface WorkflowDocument {
  definition: WorkflowDefinition;
  /** Path below config/sites */
  file: string;
  /** Changes with every saved change, protects against overwriting */
  revision: string;
  issues: WorkflowIssue[];
}
