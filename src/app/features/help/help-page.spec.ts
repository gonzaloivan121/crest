import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { appIcons } from '../../app.icons';
import { HelpPage } from './help-page';

describe('HelpPage', () => {
  let component: HelpPage;
  let fixture: ComponentFixture<HelpPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HelpPage],
      providers: [provideRouter([{ path: 'help', component: HelpPage }]), provideIcons(appIcons)],
    }).compileComponents();

    fixture = TestBed.createComponent(HelpPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders distinct decorative icons for each help topic', () => {
    const page = fixture.nativeElement as HTMLElement;
    const icons = Array.from(page.querySelectorAll('nav[aria-label="Help topics"] a ng-icon'));
    expect(icons).toHaveLength(6);
    expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBe(true);
    const rendered = icons.map((icon) => icon.querySelector('svg')?.outerHTML);
    expect(rendered.every(Boolean)).toBe(true);
    expect(new Set(rendered).size).toBe(6);
  });

  it('marks only the link matching the current fragment as active', async () => {
    const router = TestBed.inject(Router);
    const page = fixture.nativeElement as HTMLElement;
    const links = Array.from(page.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Help topics"] a'));

    await router.navigateByUrl('/help?source=guide#quick-start');
    await fixture.whenStable();
    expect(links[0].classList.contains('bg-[#e4f0e7]')).toBe(true);
    expect(links[0].classList.contains('font-bold')).toBe(true);
    expect(links[0].getAttribute('aria-current')).toBe('location');

    links[1].click();
    await fixture.whenStable();
    expect(router.url).toBe('/help#tutorials');
    expect(links.filter((link) => link.hasAttribute('aria-current'))).toEqual([links[1]]);
    expect(links[0].classList.contains('font-bold')).toBe(false);
    expect(links[1].classList.contains('font-bold')).toBe(true);

    await router.navigateByUrl('/help#unknown');
    await fixture.whenStable();
    expect(links.some((link) => link.hasAttribute('aria-current'))).toBe(false);
  });

  it('renders the workspace guide and expandable FAQ answers', () => {
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Workspace guide');
    expect(page.textContent).toContain('Frequently asked questions');
    const tutorialLink = page.querySelector('#create-first-record a');
    expect(tutorialLink?.textContent?.trim()).toBe('Go to Overview');
    expect(tutorialLink?.querySelector('ng-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(tutorialLink?.querySelector('ng-icon svg')).toBeTruthy();
    const question = Array.from(page.querySelectorAll('app-accordion button')).find((button) =>
      button.textContent?.includes('Why can I not delete a record?'),
    ) as HTMLButtonElement | undefined;
    expect(question).toBeDefined();
    expect(question?.getAttribute('aria-expanded')).toBe('false');
    question?.click();
    fixture.detectChanges();
    expect(question?.getAttribute('aria-expanded')).toBe('true');
    expect(question?.closest('app-accordion')?.textContent).toContain('Another record may reference it');
  });

  it('filters help questions and can clear the search', () => {
    const page = fixture.nativeElement as HTMLElement;
    const search = page.querySelector('#help-search') as HTMLInputElement;
    const workspaceLink = Array.from(page.querySelectorAll('a')).find((link) =>
      link.textContent?.includes('Workspace guide'),
    );
    expect(workspaceLink?.getAttribute('href')).toBe('/help#workspace-guide');

    search.value = 'timestamps';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(page.textContent).toContain('Find and open related data');
    expect(page.textContent).toContain('Search results');
    expect(page.textContent).toContain('0 results for “timestamps”');
    expect(page.textContent).not.toContain('How do I reset a forgotten password?');

    search.value = 'password';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(page.textContent).toContain('How do I reset a forgotten password?');
    expect(page.textContent).not.toContain('Does CREST submit information');

    const clear = Array.from(page.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Clear'),
    );
    clear?.click();
    fixture.detectChanges();

    expect(search.value).toBe('');
    expect(page.textContent).toContain('Does CREST submit information');
  });

  it('bolds every case-insensitive match in result titles and excerpts', () => {
    const page = fixture.nativeElement as HTMLElement;
    const search = page.querySelector<HTMLInputElement>('#help-search')!;
    search.value = ' ReCoRd ';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const result = Array.from(page.querySelectorAll<HTMLAnchorElement>('section[aria-labelledby="help-search-results-title"] a'))
      .find((link) => link.textContent?.includes('Why is a linked record unavailable in a form?'));
    expect(result).toBeDefined();
    const title = result!.querySelector('span:first-child')!;
    const excerpt = result!.querySelector('span:last-child')!;
    expect(title.textContent).toBe('Why is a linked record unavailable in a form?');
    expect(title.querySelector('strong')?.textContent).toBe('record');
    expect(Array.from(excerpt.querySelectorAll('strong'), (part) => part.textContent))
      .toEqual(['record', 'record']);

    search.value = '?';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelector('section[aria-labelledby="help-search-results-title"] strong')?.textContent).toBe('?');
  });
});
