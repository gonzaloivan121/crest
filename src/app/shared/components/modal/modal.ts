import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  imports: [NgIcon],
  selector: 'app-modal',
  templateUrl: './modal.html',
})
export class Modal {
  readonly title = input.required<string>();
  readonly closed = output<void>();

  protected readonly closing = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly destroyRef = inject(DestroyRef);
  private dialogElement: HTMLDialogElement | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private pointerStartedOutside = false;

  constructor() {
    afterNextRender(() => {
      if (!this.destroyRef.destroyed) {
        this.dialogElement = this.dialog().nativeElement;
        this.dialogElement.showModal();
      }
    });
    this.destroyRef.onDestroy(() => {
      if (this.closeTimer !== null) {
        clearTimeout(this.closeTimer);
      }
      if (this.dialogElement?.open) {
        this.dialogElement.close();
      }
    });
  }

  close(): void {
    if (this.closing()) {
      return;
    }
    this.closing.set(true);
    this.closeTimer = setTimeout(() => this.finishClosing(), 250);
  }

  // fallow-ignore-next-line unused-class-member
  isClosing(): boolean {
    return this.closing();
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pointerStartedOutside = this.isOutside(event);
  }

  protected onClick(event: MouseEvent): void {
    if (this.pointerStartedOutside && this.isOutside(event)) {
      this.close();
    }
    this.pointerStartedOutside = false;
  }

  protected onAnimationEnd(event: AnimationEvent): void {
    if (this.closing() && event.target === this.dialog().nativeElement && !event.pseudoElement) {
      this.finishClosing();
    }
  }

  private isOutside(event: MouseEvent): boolean {
    if (event.target instanceof Element && event.target.closest('[popover]')) {
      return false;
    }
    const bounds = this.dialog().nativeElement.getBoundingClientRect();
    return (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    );
  }

  private finishClosing(): void {
    if (!this.closing()) {
      return;
    }
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
    this.dialog().nativeElement.close();
    this.closed.emit();
  }
}
