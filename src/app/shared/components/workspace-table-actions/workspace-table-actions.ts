import { Component, input, output } from '@angular/core';
import {
  isPackageFinishable,
  MasterDataRecord,
  transportStatuses,
} from '../../../domain/master-data';

@Component({
  selector: 'app-workspace-table-actions',
  templateUrl: './workspace-table-actions.html',
})
export class WorkspaceTableActions {
  readonly record = input.required<MasterDataRecord>();
  readonly recordLabel = input.required<string>();
  readonly canUpdate = input(true);
  readonly canDelete = input(true);
  readonly transportActions = input(false);
  readonly packageActions = input(false);
  readonly edit = output<MasterDataRecord>();
  readonly remove = output<MasterDataRecord>();
  readonly completeTransport = output<MasterDataRecord>();
  readonly startTransport = output<MasterDataRecord>();
  readonly cancelTransport = output<MasterDataRecord>();
  readonly finishPackage = output<MasterDataRecord>();
  protected readonly isPackageFinishable = isPackageFinishable;
  protected readonly transportStatuses = transportStatuses;
}
