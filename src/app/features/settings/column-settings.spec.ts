import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { EntityColumn } from '../../domain/master-data';
import { ColumnSettings } from './column-settings';
import { ColumnPreference } from './settings.service';

@Component({
  imports: [ColumnSettings],
  template: `
    <div [attr.data-reduce-motion]="reduceMotion ? '' : null">
      <app-column-settings
        [columns]="columns"
        [preferences]="preferences()"
        (columnsChange)="preferences.set($event)"
      />
    </div>
  `,
})
class ColumnSettingsTestHost {
  readonly columns: readonly EntityColumn[] = [
    { key: 'first', label: 'First' },
    { key: 'second', label: 'Second' },
    { key: 'third', label: 'Third' },
  ];
  readonly preferences = signal<readonly ColumnPreference[]>([
    { key: 'first', visible: true },
    { key: 'second', visible: true },
    { key: 'third', visible: true },
  ]);
  reduceMotion = false;
}

const originalAnimate = Object.getOwnPropertyDescriptor(HTMLLIElement.prototype, 'animate');

describe('ColumnSettings', () => {
  beforeEach(async () => {
    Object.defineProperty(HTMLLIElement.prototype, 'animate', {
      configurable: true,
      value: vi.fn(),
    });
    await TestBed.configureTestingModule({ imports: [ColumnSettingsTestHost] }).compileComponents();
  });

  afterEach(() => {
    if (originalAnimate) {
      Object.defineProperty(HTMLLIElement.prototype, 'animate', originalAnimate);
    } else {
      Reflect.deleteProperty(HTMLLIElement.prototype, 'animate');
    }
    TestBed.resetTestingModule();
  });

  it('animates moved columns when reduced motion is not enabled', async () => {
    const fixture = TestBed.createComponent(ColumnSettingsTestHost);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const list = host.querySelector('ul') as HTMLUListElement;
    mockColumnPositions(list);

    host.querySelector<HTMLButtonElement>('button[aria-label="Move Second up"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(columnOrder(list)).toEqual(['second', 'first', 'third']);
    expect(HTMLLIElement.prototype.animate).toHaveBeenCalledTimes(2);
  });

  it('skips animations when the app reduced-motion preference is enabled', async () => {
    const fixture = TestBed.createComponent(ColumnSettingsTestHost);
    fixture.componentInstance.reduceMotion = true;
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const list = host.querySelector('ul') as HTMLUListElement;
    mockColumnPositions(list);

    host.querySelector<HTMLButtonElement>('button[aria-label="Move Second up"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(columnOrder(list)).toEqual(['second', 'first', 'third']);
    expect(HTMLLIElement.prototype.animate).not.toHaveBeenCalled();
  });
});

function mockColumnPositions(list: HTMLUListElement): void {
  for (const item of list.querySelectorAll<HTMLLIElement>(':scope > li')) {
    Object.defineProperty(item, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        top: Array.from(list.children).indexOf(item) * 40,
      }) as DOMRect,
    });
  }
}

function columnOrder(list: HTMLUListElement): string[] {
  return Array.from(list.querySelectorAll<HTMLLIElement>(':scope > li'))
    .map((item) => item.dataset['columnKey'] ?? '');
}
