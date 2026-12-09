import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HelpPage } from './help-page';

describe('HelpPage', () => {
  let component: HelpPage;
  let fixture: ComponentFixture<HelpPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HelpPage],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HelpPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the workspace guide and expandable FAQ answers', () => {
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Explore the workspaces');
    expect(page.textContent).toContain('Frequently asked questions');
    const question = Array.from(page.querySelectorAll('details')).find((details) =>
      details.querySelector('summary')?.textContent?.includes('Why can I not delete a record?'),
    );
    expect(question).toBeDefined();
    expect(question?.open).toBe(false);
    question?.querySelector('summary')?.click();
    expect(question?.open).toBe(true);
    expect(question?.textContent).toContain('Another record may reference it');
  });
});
