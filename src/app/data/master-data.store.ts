import { InjectionToken, inject, Service, signal, WritableSignal } from '@angular/core';
import {
  EntityKind,
  EntityValue,
  entityDefinitions,
  MasterDataRecord,
  MasterDataSeed,
} from '../domain/master-data';
import { mockMasterData } from './mock-master-data';

export interface MasterDataRepository {
  list(kind: EntityKind): readonly MasterDataRecord[];
  snapshot(): MasterDataSeed;
  create(kind: EntityKind, fields: Readonly<Record<string, EntityValue>>): MasterDataRecord;
  update(
    kind: EntityKind,
    id: string,
    fields: Readonly<Record<string, EntityValue>>,
  ): MasterDataRecord;
  remove(kind: EntityKind, id: string): void;
}

export const MASTER_DATA_REPOSITORY = new InjectionToken<MasterDataRepository>(
  'MASTER_DATA_REPOSITORY',
  { providedIn: 'root', factory: () => inject(MasterDataStore) },
);

@Service()
export class MasterDataStore implements MasterDataRepository {
  protected readonly data: WritableSignal<MasterDataSeed> = signal(this.loadInitialData());

  list(kind: EntityKind): readonly MasterDataRecord[] {
    return this.data()[kind];
  }

  snapshot(): MasterDataSeed {
    return this.data();
  }

  create(kind: EntityKind, fields: Readonly<Record<string, EntityValue>>): MasterDataRecord {
    const now = new Date().toISOString();
    const record = {
      id: nextRecordId(kind, this.list(kind)),
      fields: { ...fields, createdAt: now, updatedAt: now },
    };
    this.commit({ ...this.data(), [kind]: [...this.list(kind), record] });
    return record;
  }

  update(
    kind: EntityKind,
    id: string,
    fields: Readonly<Record<string, EntityValue>>,
  ): MasterDataRecord {
    const records = this.list(kind);
    const index = records.findIndex((record) => record.id === id);
    if (index < 0) {
      throw new Error(`Cannot update missing ${kind} record: ${id}`);
    }

    const createdAt = records[index].fields['createdAt'];
    if (typeof createdAt !== 'string') {
      throw new Error(`Missing creation timestamp for ${kind} record: ${id}`);
    }
    const updated = { id, fields: { ...fields, createdAt, updatedAt: new Date().toISOString() } };
    this.commit({
      ...this.data(),
      [kind]: this.list(kind).map((record) => (record.id === id ? updated : record)),
    });
    return updated;
  }

  remove(kind: EntityKind, id: string): void {
    const records = this.list(kind);
    if (!records.some((record) => record.id === id)) {
      throw new Error(`Cannot remove missing ${kind} record: ${id}`);
    }

    this.commit({
      ...this.data(),
      [kind]: records.filter((record) => record.id !== id),
    });
  }

  protected loadInitialData(): MasterDataSeed {
    return mockMasterData;
  }

  protected persist(_data: MasterDataSeed): void {}

  private commit(data: MasterDataSeed): void {
    this.persist(data);
    this.data.set(data);
  }
}

function nextRecordId(kind: EntityKind, records: readonly MasterDataRecord[]): string {
  const prefix = entityDefinitions[kind].singularLabel.toLocaleLowerCase().replaceAll(' ', '-');
  const greatestSequence = records
    .reduce((greatest, record) => {
      const suffix = new RegExp(`^${prefix}-(\\d+)$`).exec(record.id)?.[1];
      return suffix ? Math.max(greatest, Number(suffix)) : greatest;
    }, 0);

  return `${prefix}-${String(greatestSequence + 1).padStart(3, '0')}`;
}
