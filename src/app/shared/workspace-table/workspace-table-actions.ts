import { Component, input, output } from '@angular/core';
import { MasterDataRecord } from '../../domain/master-data';

@Component({
  selector: 'app-workspace-table-actions',
  templateUrl: './workspace-table-actions.html',
})
export class WorkspaceTableActions {
  readonly record = input.required<MasterDataRecord>();
  readonly recordLabel = input.required<string>();
  readonly canUpdate = input(true);
  readonly canDelete = input(true);
  readonly edit = output<MasterDataRecord>();
  readonly remove = output<MasterDataRecord>();
}
