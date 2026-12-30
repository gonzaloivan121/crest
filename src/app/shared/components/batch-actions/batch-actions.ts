import { Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import {
  ExportFormat,
  exportFormatKeys,
  exportFormats,
} from '../../services/record-exporter/record-export';

@Component({
  imports: [NgIcon],
  selector: 'app-batch-actions',
  templateUrl: './batch-actions.html',
  host: {
    class: 'block',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'closeExportMenu(true)',
  },
})
export class BatchActions {
  readonly selectedCount = input.required<number>();
  readonly canDelete = input(false);
  readonly showStatusActions = input(false);
  readonly canActivate = input(false);
  readonly canDeactivate = input(false);
  readonly selfSelected = input(false);
  readonly canHarvest = input(false);
  readonly canTransport = input(false);
  readonly canFinishPackages = input(false);
  readonly canCompleteTransports = input(false);
  readonly canStartTransports = input(false);
  readonly canCancelTransports = input(false);
  readonly exportSelected = output<ExportFormat>();
  readonly harvestSelected = output<void>();
  readonly transportSelected = output<void>();
  readonly finishPackages = output<void>();
  readonly completeTransports = output<void>();
  readonly startTransports = output<void>();
  readonly cancelTransports = output<void>();
  readonly deleteSelected = output<void>();
  readonly activateSelected = output<void>();
  readonly deactivateSelected = output<void>();
  readonly clearSelection = output<void>();
  protected readonly formats = exportFormatKeys;
  protected readonly exportMenuOpen = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly exportTrigger = viewChild<ElementRef<HTMLButtonElement>>('exportTrigger');

  protected formatLabel(format: ExportFormat): string {
    return exportFormats[format].label;
  }

  protected chooseFormat(format: ExportFormat): void {
    this.closeExportMenu(true);
    this.exportSelected.emit(format);
  }

  protected closeExportMenu(restoreFocus = false): void {
    if (!this.exportMenuOpen()) {
      return;
    }
    this.exportMenuOpen.set(false);
    if (restoreFocus) {
      this.exportTrigger()?.nativeElement.focus();
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    const menu = this.host.nativeElement.querySelector('[data-export-menu]');
    if (event.target instanceof Node && !menu?.contains(event.target)) {
      this.closeExportMenu();
    }
  }
}
