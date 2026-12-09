import { Component, input, output } from '@angular/core';
import { ExportFormat, exportFormatKeys, exportFormats } from '../export/record-export';

@Component({
  selector: 'app-batch-actions',
  templateUrl: './batch-actions.html',
})
export class BatchActions {
  readonly selectedCount = input.required<number>();
  readonly canDelete = input(false);
  readonly exportSelected = output<ExportFormat>();
  readonly deleteSelected = output<void>();
  readonly clearSelection = output<void>();
  protected readonly formats = exportFormatKeys;

  protected formatLabel(format: ExportFormat): string {
    return exportFormats[format].label;
  }
}
