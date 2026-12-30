import {
  afterRenderEffect,
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { EntityReferenceOption } from '../../../domain/master-data';
import { OptionLabel } from '../option-label/option-label';

export interface SearchableSelectOption extends EntityReferenceOption {
  readonly favorite?: boolean;
}

@Component({
  host: {
    class: 'grid min-w-0 gap-1.5',
    '(focusout)': 'onFocusOut($event)',
  },
  imports: [NgIcon, OptionLabel],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SearchableSelect),
      multi: true,
    },
  ],
  selector: 'app-searchable-select',
  templateUrl: './searchable-select.html',
})
export class SearchableSelect implements ControlValueAccessor {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly required = input(false);
  readonly invalid = input(false);
  readonly errorId = input<string | null>(null);
  readonly placeholder = input('');
  readonly options = input<readonly SearchableSelectOption[]>([]);
  readonly showEmptyMessage = input(false);
  readonly emptyMessage = input('');
  readonly fieldChange = output<void>();

  protected readonly value = signal('');
  protected readonly open = signal(false);
  protected readonly query = signal('');
  private readonly openings = signal(0);

  protected readonly selectedOption = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly filteredOptions = computed<readonly SearchableSelectOption[]>(() => {
    const query = this.query().trim().toLocaleLowerCase();
    if (query) {
      return this.options().filter((option) => option.label.toLocaleLowerCase().includes(query));
    }
    // An optional field needs a way back to "no value".
    return this.required()
      ? this.options()
      : [{ value: '', label: this.placeholder() }, ...this.options()];
  });
  protected readonly activeValue = linkedSignal<
    { opening: number; query: string; options: readonly SearchableSelectOption[] },
    string | null
  >({
    source: () => ({
      opening: this.openings(),
      query: this.query(),
      options: this.filteredOptions(),
    }),
    computation: ({ opening, query, options }, previous) => {
      const enabled = options.filter((option) => !option.disabled);
      // Callers may rebuild the options array on any render, which must not move the highlight.
      const highlighted =
        previous?.source.opening === opening && previous.source.query === query
          ? enabled.find((option) => option.value === previous.value)
          : undefined;
      const selected = enabled.find((option) => option.value === this.value());
      return (highlighted ?? selected ?? enabled[0])?.value ?? null;
    },
  });
  protected readonly activeDescendant = computed(() => {
    const index = this.filteredOptions().findIndex((option) => option.value === this.activeValue());
    return index >= 0 ? `${this.id()}-option-${index}` : null;
  });
  protected readonly emptyResultMessage = computed(() => {
    if (this.filteredOptions().length) {
      return '';
    }
    return this.query() ? 'No matching options.' : 'No options available.';
  });
  protected readonly anchorName = computed(() => `--${this.id()}-anchor`);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly popup = viewChild.required<ElementRef<HTMLDivElement>>('popup');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('search');
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    afterRenderEffect(() => {
      const id = this.activeDescendant();
      if (this.open() && id) {
        this.popup().nativeElement.querySelector(`#${id}`)?.scrollIntoView?.({ block: 'nearest' });
      }
    });
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  protected toggle(): void {
    if (this.open()) {
      this.close(true);
    } else {
      this.show();
    }
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.show();
    } else if (
      event.key.length === 1 &&
      event.key !== ' ' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      // Typing on the closed field starts a search, like type-ahead on a native select.
      event.preventDefault();
      this.show(event.key);
    }
  }

  protected onSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.query.set(event.target.value);
    }
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        this.moveActive(event.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Enter': {
        event.preventDefault();
        const option = this.filteredOptions().find((item) => item.value === this.activeValue());
        if (option) {
          this.select(option);
        }
        break;
      }
      case 'Escape':
        // Keeps the surrounding dialog open.
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
        break;
      case 'Tab':
        // Lets the browser continue tabbing from the field itself.
        this.close(true);
        break;
    }
  }

  protected onPopupMouseDown(event: MouseEvent): void {
    if (!(event.target instanceof HTMLInputElement)) {
      event.preventDefault();
    }
  }

  protected select(option: SearchableSelectOption): void {
    if (option.disabled) {
      return;
    }
    this.close(true);
    if (option.value !== this.value()) {
      this.value.set(option.value);
      this.onChange(option.value);
      this.fieldChange.emit();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) {
      return;
    }
    this.close();
    this.onTouched();
  }

  private show(query = ''): void {
    this.openings.update((count) => count + 1);
    this.query.set(query);
    this.open.set(true);
    this.popup().nativeElement.showPopover?.();
    // Render and focus right away so that fast typing is not lost on the trigger.
    this.changeDetector.detectChanges();
    this.searchInput()?.nativeElement.focus();
  }

  private close(restoreFocus = false): void {
    if (!this.open()) {
      return;
    }
    if (restoreFocus) {
      this.trigger().nativeElement.focus();
    }
    this.open.set(false);
    this.popup().nativeElement.hidePopover?.();
  }

  private moveActive(step: 1 | -1): void {
    const enabled = this.filteredOptions().filter((option) => !option.disabled);
    const current = enabled.findIndex((option) => option.value === this.activeValue());
    const next = enabled[(current + step + enabled.length) % enabled.length];
    this.activeValue.set(next?.value ?? null);
  }
}
