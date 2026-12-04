import {
  Component,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { EntityKind, EntityReferencePreview } from '../../domain/master-data';

@Component({
  imports: [RouterLink, forwardRef(() => ReferenceLink)],
  selector: 'app-reference-link',
  templateUrl: './reference-link.html',
})
export class ReferenceLink {
  readonly kind = input.required<EntityKind>();
  readonly recordId = input.required<string>();
  readonly label = input.required<string>();
  readonly preview = input.required<EntityReferencePreview>();
  readonly descriptionId = input.required<string>();

  protected readonly isOpen = signal(false);
  private readonly anchor = viewChild.required<ElementRef<HTMLAnchorElement>>('referenceAnchor');
  private readonly popover = viewChild.required<ElementRef<HTMLDivElement>>('recordPopover');
  private readonly destroyRef = inject(DestroyRef);
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private isPopoverHovered = false;

  protected tooltipText(): string {
    const details = this.preview().fields
      .map((field) => `${field.label}: ${field.value}`)
      .join('\n');
    return details
      ? `${this.preview().label}\n${details}`
      : this.preview().label;
  }

  protected anchorName(): string {
    return `--${this.descriptionId()}`;
  }

  protected popoverId(): string {
    return `${this.descriptionId()}-popover`;
  }

  protected popoverTitleId(): string {
    return `${this.popoverId()}-title`;
  }

  protected nestedDescriptionId(index: number): string {
    return `${this.descriptionId()}-${index}`;
  }

  protected supportsPopover(): boolean {
    return typeof this.popover().nativeElement.showPopover === 'function';
  }

  protected showDetails(): void {
    this.clearCloseTimer();
    this.isOpen.set(true);
    const popover = this.popover().nativeElement;
    if (typeof popover.showPopover === 'function' && !popover.matches(':popover-open')) {
      popover.showPopover();
    }
  }

  protected scheduleClose(): void {
    this.clearCloseTimer();
    this.closeTimer = setTimeout(() => {
      this.closeTimer = null;
      const anchorHasFocus = this.anchor().nativeElement.matches(':focus');
      const popoverHasFocus = this.popover().nativeElement.matches(':focus-within');
      if (!this.isPopoverHovered && !anchorHasFocus && !popoverHasFocus) {
        this.dismissPopover();
      }
    }, 120);
  }

  protected onPopoverEnter(): void {
    this.isPopoverHovered = true;
    this.showDetails();
  }

  protected onPopoverLeave(): void {
    this.isPopoverHovered = false;
    this.scheduleClose();
  }

  protected closeDetails(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.dismissPopover();
    this.anchor().nativeElement.focus();
  }

  protected dismissPopover(): void {
    this.clearCloseTimer();
    this.isPopoverHovered = false;
    const popover = this.popover().nativeElement;
    if (typeof popover.hidePopover === 'function' && popover.matches(':popover-open')) {
      popover.hidePopover();
    }
    this.isOpen.set(false);
  }

  protected navigateToRecord(): void {
    this.dismissPopover();
  }

  private clearCloseTimer(): void {
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }

  constructor() {
    this.destroyRef.onDestroy(() => this.clearCloseTimer());
  }
}
