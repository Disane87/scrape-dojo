vi.mock('@angular/common/http', () => ({
  HttpClient: class {},
}));

vi.mock('./app-data.service', () => ({
  AppDataService: class {},
}));

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { signal, computed } from '@angular/core';
import { ActionMetadataService } from './action-metadata.service';

describe('ActionMetadataService', () => {
  let service: ActionMetadataService;
  let mockAppData: {
    actionMetadata: ReturnType<typeof signal>;
    initialized: ReturnType<typeof signal>;
  };

  beforeEach(() => {
    mockAppData = {
      actionMetadata: signal({
        navigate: {
          name: 'navigate',
          displayName: 'Navigate',
          icon: 'Globe',
          description: 'Navigate to a URL',
          color: 'blue',
          category: 'browser',
        },
        click: {
          name: 'click',
          displayName: 'Click',
          icon: 'MousePointer',
          description: 'Click an element',
          color: 'purple',
          category: 'interaction',
        },
      }),
      initialized: signal(true),
    };

    service = Object.create(ActionMetadataService.prototype);
    (service as any).appData = mockAppData;

    // Recreate the computed properties that rely on appData
    (service as any).metadata = computed(() => mockAppData.actionMetadata());
    (service as any).loaded = computed(() => mockAppData.initialized());
  });

  it('should be defined', () => {
    expect(service).toBeTruthy();
  });

  describe('getMetadata', () => {
    it('should return metadata for a known action', () => {
      const meta = service.getMetadata('navigate');
      expect(meta.name).toBe('navigate');
      expect(meta.displayName).toBe('Navigate');
      expect(meta.icon).toBe('Globe');
      expect(meta.color).toBe('blue');
    });

    it('should return default metadata for an unknown action', () => {
      const meta = service.getMetadata('nonexistent');
      expect(meta.name).toBe('nonexistent');
      expect(meta.displayName).toBe('nonexistent');
      expect(meta.icon).toBe('Code');
      expect(meta.description).toBe('Unknown action');
      expect(meta.color).toBe('gray');
    });
  });
});
