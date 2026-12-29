import { ComponentFixture, TestBed } from '@angular/core/testing';

/** Opens a searchable select in the record editor and returns the options it offers. */
export function openSelect(
  fixture: ComponentFixture<unknown>,
  id: string,
): readonly HTMLElement[] {
  const root = fixture.nativeElement as HTMLElement;
  const trigger = root.querySelector<HTMLButtonElement>(`#${id}`);
  if (!trigger) throw new Error(`Select ${id} is missing.`);
  if (trigger.getAttribute('aria-expanded') !== 'true') {
    trigger.click();
    fixture.detectChanges();
    TestBed.tick();
  }
  return Array.from(root.querySelectorAll<HTMLElement>(`#${id}-listbox [role="option"]`));
}

export function chooseOption(
  fixture: ComponentFixture<unknown>,
  id: string,
  value: string,
): void {
  const option = openSelect(fixture, id).find((candidate) => candidate.dataset['value'] === value);
  if (!option) throw new Error(`Select ${id} has no option "${value}".`);
  option.click();
  fixture.detectChanges();
}
