import { InjectionToken, inject, Service, signal, WritableSignal } from '@angular/core';
import { EntityKind, EntityValue, MasterDataRecord, MasterDataSeed } from '../domain/master-data';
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
  private nextId = getNextRecordSequence(this.data());

  list(kind: EntityKind): readonly MasterDataRecord[] {
    return this.data()[kind];
  }

  snapshot(): MasterDataSeed {
    return this.data();
  }

  create(kind: EntityKind, fields: Readonly<Record<string, EntityValue>>): MasterDataRecord {
    const record = { id: `${kind}-${this.nextId++}`, fields: { ...fields } };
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

    const updated = { id, fields: { ...fields } };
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

function getNextRecordSequence(data: MasterDataSeed): number {
  const greatestSequence = Object.values(data)
    .flat()
    .reduce((greatest, record) => {
      const suffix = /-(\d+)$/.exec(record.id)?.[1];
      return suffix ? Math.max(greatest, Number(suffix)) : greatest;
    }, 0);

  return greatestSequence + 1;
}
