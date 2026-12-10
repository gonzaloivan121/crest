import { Component, input, output } from '@angular/core';
import {
  TablePageSize,
  tablePageSizeOptions,
} from '../../domain/master-data';

@Component({
  selector: 'app-workspace-table-pagination',
  templateUrl: './workspace-table-pagination.html',
})
export class WorkspaceTablePagination {
  readonly totalRecords = input.required<number>();
  readonly recordsOnPage = input.required<number>();
  readonly pageSize = input.required<TablePageSize>();
  readonly pageIndex = input.required<number>();
  readonly pageCount = input.required<number>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<TablePageSize>();
  protected readonly pageSizeOptions = tablePageSizeOptions;

  protected startRecord(): number {
    if (this.totalRecords() === 0) {
      return 0;
    }
    const pageSize = this.pageSize();
    return pageSize === 'all' ? 1 : this.pageIndex() * pageSize + 1;
  }

  protected endRecord(): number {
    if (this.totalRecords() === 0) {
      return 0;
    }
    return this.startRecord() + this.recordsOnPage() - 1;
  }

  protected onPageSizeChange(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }
    const selectedSize = this.pageSizeOptions.find(
      (option) => String(option) === target.value,
    );
    if (selectedSize !== undefined) {
      this.pageSizeChange.emit(selectedSize);
    }
  }
}
