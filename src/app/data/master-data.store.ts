import { InjectionToken, inject, Service, signal } from '@angular/core';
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
  private readonly data = signal<MasterDataSeed>(mockMasterData);
  private nextId = 1;

  list(kind: EntityKind): readonly MasterDataRecord[] {
    return this.data()[kind];
  }

  snapshot(): MasterDataSeed {
    return this.data();
  }

  create(kind: EntityKind, fields: Readonly<Record<string, EntityValue>>): MasterDataRecord {
    const record = { id: `${kind}-${this.nextId++}`, fields: { ...fields } };
    this.data.update((current) => ({ ...current, [kind]: [...current[kind], record] }));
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
    this.data.update((current) => ({
      ...current,
      [kind]: current[kind].map((record) => (record.id === id ? updated : record)),
    }));
    return updated;
  }

  remove(kind: EntityKind, id: string): void {
    const records = this.list(kind);
    if (!records.some((record) => record.id === id)) {
      throw new Error(`Cannot remove missing ${kind} record: ${id}`);
    }

    this.data.update((current) => ({
      ...current,
      [kind]: current[kind].filter((record) => record.id !== id),
    }));
  }
}
