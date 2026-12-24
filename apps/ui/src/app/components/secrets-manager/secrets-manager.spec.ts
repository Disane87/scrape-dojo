import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { SecretsService } from '../../services/secrets.service';
import { SecretsManagerComponent } from './secrets-manager';

describe('SecretsManagerComponent', () => {
  it('fills the empty secret a workflow created instead of creating it twice', async () => {
    const service = {
      secrets: signal([
        { id: '1', name: 'token', isEmpty: true },
        { id: '2', name: 'filled', isEmpty: false },
      ]),
      loadSecrets: vi.fn().mockResolvedValue(undefined),
      createSecret: vi.fn().mockResolvedValue(undefined),
      updateSecret: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: SecretsService, useValue: service },
        { provide: Router, useValue: {} },
        { provide: ActivatedRoute, useValue: { outlet: 'modal' } },
      ],
    });
    const manager = TestBed.runInInjectionContext(
      () => new SecretsManagerComponent(),
    );

    await manager['save']({ name: 'token', value: 'x', description: '' });
    expect(service.updateSecret).toHaveBeenCalledWith('1', { value: 'x' });
    expect(service.createSecret).not.toHaveBeenCalled();

    await manager['save']({ name: 'filled', value: 'x', description: '' });
    expect(service.createSecret).toHaveBeenCalledWith('filled', 'x', '');
  });
});
