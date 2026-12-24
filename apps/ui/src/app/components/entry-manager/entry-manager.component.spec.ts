import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTransloco } from '@jsverse/transloco';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmService } from '../../services/confirm.service';
import { Entry, EntryManagerComponent } from './entry-manager.component';

const entry: Entry = {
  id: '1',
  name: 'TOKEN',
  value: '••••',
  updatedAt: 1,
};

describe('EntryManagerComponent', () => {
  let fixture: ComponentFixture<EntryManagerComponent>;
  let component: any;
  const save = vi.fn();
  const remove = vi.fn();
  const ask = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      imports: [EntryManagerComponent],
      providers: [
        provideTransloco({
          config: { availableLangs: ['en'], defaultLang: 'en' },
        }),
        { provide: ConfirmService, useValue: { ask, request: () => null } },
      ],
    });
    fixture = TestBed.createComponent(EntryManagerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('kind', 'secrets');
    fixture.componentRef.setInput('entries', [entry]);
    fixture.componentRef.setInput('save', save);
    fixture.componentRef.setInput('remove', remove);
  });

  it('never puts the masked secret into the form and may keep the old value', async () => {
    component.edit(entry);
    expect(component.form().value).toBe('');

    await component.submit();
    expect(save).toHaveBeenCalledWith(
      { name: 'TOKEN', value: '', description: '' },
      '1',
    );
    expect(component.form()).toBeNull();
  });

  it('requires a value for new entries', async () => {
    component.create({ name: 'NEW' });
    await component.submit();
    expect(save).not.toHaveBeenCalled();
    expect(component.formError()).not.toBe('');
  });

  it('keeps the form open and shows the reason when saving fails', async () => {
    save.mockRejectedValue({ error: { message: 'Name exists' } });
    component.create({ name: 'NEW', value: 'x' });
    await component.submit();
    expect(component.form()).not.toBeNull();
    expect(component.formError()).toBe('Name exists');
  });

  it('only deletes after confirmation', async () => {
    ask.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    await component.delete(entry);
    expect(remove).not.toHaveBeenCalled();
    await component.delete(entry);
    expect(remove).toHaveBeenCalledWith('1');
  });
});
