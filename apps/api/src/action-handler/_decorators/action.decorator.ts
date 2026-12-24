import { Logger } from '@nestjs/common';
import { ActionMetadata } from '../types/action-metadata.types';
import { actionParams, actionResults } from '../action-params';

const logger = new Logger('ActionRegistry');

// Typ zur Speicherung der registrierten Aktion und ihres Namens
export interface RegisteredAction {
  name: string;
  actionClass: new (...args: any[]) => any;
  metadata: ActionMetadata;
}

// Array zur Speicherung aller registrierten Aktionen
export const registeredActions: RegisteredAction[] = [];

/** Options for the @Action decorator */
export interface ActionDecoratorOptions {
  /** Human-readable display name */
  displayName: string;
  /** Lucide icon name (PascalCase, e.g., "Globe", "MousePointer") */
  icon: string;
  /** Description of what the action does */
  description: string;
  /** Primary color (Tailwind color name, e.g., "blue", "purple") */
  color: string;
  /** Category for grouping in UI */
  category: ActionMetadata['category'];
}

/**
 * Action Decorator, um eine Klasse als Aktion zu markieren und zu registrieren
 * @param name Der Name der Aktion (z.B. 'navigate', 'click')
 * @param options Metadaten für die Action (displayName, icon, description, etc.)
 */
export function Action(name: string, options: ActionDecoratorOptions) {
  return function (constructor: new (...args: any[]) => any) {
    const metadata: ActionMetadata = {
      name,
      displayName: options.displayName,
      icon: options.icon,
      description: options.description,
      color: options.color,
      category: options.category,
      params: actionParams[name] ?? [],
      result: actionResults[name],
    };

    // Füge die Aktion zur Liste der registrierten Aktionen hinzu
    registeredActions.push({ name, actionClass: constructor, metadata });
    logger.debug(`Action registered: ${name} (${options.displayName})`);
  };
}

// Funktion, um alle registrierten Aktionen zu erhalten
export function getAllActions(): Array<RegisteredAction> {
  return registeredActions;
}

// Funktion, um alle Action-Metadaten als Map zu erhalten
export function getAllActionMetadata(): Record<string, ActionMetadata> {
  const metadataMap: Record<string, ActionMetadata> = {};
  for (const action of registeredActions) {
    metadataMap[action.name] = action.metadata;
  }
  return metadataMap;
}
