import { Injectable, inject, computed } from '@angular/core';
import { ActionMetadata } from '@scrape-dojo/shared';
import { AppDataService } from './app-data.service';

// Default fallback metadata for unknown actions
const DEFAULT_METADATA: ActionMetadata = {
  name: 'unknown',
  displayName: 'Unknown',
  icon: 'Code',
  description: 'Unknown action',
  color: 'gray',
  category: 'utility',
  params: [],
};

@Injectable({ providedIn: 'root' })
export class ActionMetadataService {
  private appData = inject(AppDataService);

  /** Action metadata from AppDataService (loaded at app start) */
  readonly metadata = computed(() => this.appData.actionMetadata());

  /** Whether metadata has been loaded */
  readonly loaded = computed(() => this.appData.initialized());

  /** Get metadata for a specific action */
  getMetadata(actionType: string): ActionMetadata {
    const meta = this.metadata();
    return (
      meta[actionType] || {
        ...DEFAULT_METADATA,
        name: actionType,
        displayName: actionType,
      }
    );
  }
}
