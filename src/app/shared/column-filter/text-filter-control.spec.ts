import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { appIcons } from '../../app.icons';
import { TextFilterControl } from './text-filter-control';

describe('TextFilterControl', () => {
  it('updates, combines, and removes text conditions', async () => {
    await TestBed.configureTestingModule({ imports: [TextFilterControl], providers: [provideIcons(appIcons)] }).compileComponents();
    const fixture = TestBed.createComponent(TextFilterControl);
    fixture.componentRef.setInput('key', 'name');
    fixture.componentRef.setInput('label', 'Name');
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((filter) => emitted.push(filter));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>(
      'button[aria-label="Add OR condition to Name"]',
    )?.click();
    fixture.detectChanges();
    const secondValue = element.querySelector<HTMLInputElement>(
      '#filter-value-name-1',
    );
    if (!secondValue) throw new Error('Second text condition is missing.');
    secondValue.value = 'Ada';
    secondValue.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(emitted.at(-1)).toEqual({
      type: 'text',
      conditions: [
        { operator: 'contains', value: '', join: 'and' },
        { operator: 'contains', value: 'Ada', join: 'or' },
      ],
    });

    element.querySelector<HTMLButtonElement>(
      'button[aria-label="Remove Name condition 2"]',
    )?.click();
    expect(emitted.at(-1)).toEqual({
      type: 'text',
      conditions: [{ operator: 'contains', value: '', join: 'and' }],
    });
  });

  it('limits text conditions to five', async () => {
    await TestBed.configureTestingModule({ imports: [TextFilterControl], providers: [provideIcons(appIcons)] }).compileComponents();
    const fixture = TestBed.createComponent(TextFilterControl);
    fixture.componentRef.setInput('key', 'name');
    fixture.componentRef.setInput('label', 'Name');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    for (let count = 1; count < 5; count++) {
      element.querySelector<HTMLButtonElement>(
        'button[aria-label="Add AND condition to Name"]',
      )?.click();
      fixture.detectChanges();
    }

    expect(element.querySelectorAll('input[type="search"]')).toHaveLength(5);
    expect(element.querySelector(
      'button[aria-label="Add AND condition to Name"]',
    )).toBeNull();
  });
});
