import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FilterPresetsService } from '../../../settings/services/filter-presets-service/filter-presets.service';
import { TableFilterPresets } from './table-filter-presets';

describe('TableFilterPresets', () => {
  const service = { presets: signal([]), save: vi.fn() };

  beforeEach(() => {
    service.save.mockReset();
    TestBed.configureTestingModule({
      imports: [TableFilterPresets],
      providers: [provideRouter([]), { provide: FilterPresetsService, useValue: service }],
    });
  });

  it('saves the current query and column filters under a trimmed name', () => {
    const fixture = TestBed.createComponent(TableFilterPresets);
    fixture.componentRef.setInput('kind', 'locations');
    fixture.componentRef.setInput('query', 'greenhouse');
    fixture.componentRef.setInput('filters', {});
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('#new-filter-preset')!;
    input.value = '  Morning shift  ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    element.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(service.save).toHaveBeenCalledWith({
      name: 'Morning shift',
      kind: 'locations',
      query: 'greenhouse',
      filters: {},
      favorite: false,
    });
    expect(element.textContent).toContain('Saved Morning shift.');
  });
});
