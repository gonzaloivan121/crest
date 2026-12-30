import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { HelpPage } from './help-page';

describe('HelpPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HelpPage],
      providers: [provideRouter([]), provideIcons(appIcons)],
    });
  });

  it('filters FAQ entries and presents matching guide search results', () => {
    const fixture = TestBed.createComponent(HelpPage);
    fixture.detectChanges();
    const search = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '#help-search',
    )!;
    search.value = 'hybrid strain';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Why does a hybrid strain fail validation?');
    expect(element.textContent).toContain('Search results');
    expect(element.textContent).toContain('hybrid strain');
    expect(element.textContent).not.toContain('Why can I not delete a record?');
  });

  it('clears the search and restores all questions', () => {
    const fixture = TestBed.createComponent(HelpPage);
    fixture.detectChanges();
    const search = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '#help-search',
    )!;
    search.value = 'hybrid strain';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Why can I not delete a record?');
    expect(fixture.nativeElement.querySelector('#help-search-results-title')).toBeNull();
  });
});
