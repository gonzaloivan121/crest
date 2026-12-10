import { InjectionToken, inject, Service, signal, WritableSignal } from '@angular/core';
import {
  EntityKind,
  EntityValue,
  entityDefinitions,
  MasterDataRecord,
  MasterDataSeed,
  validateTagAssignment,
} from '../domain/master-data';
import { mockMasterData } from './mock-master-data';
import { nextDemoTagNumber } from './demo-tag-number';
import { recordId } from './record-id';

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
    if (kind === 'tags') {
      const error = validateTagAssignment(fields, this.data());
      if (error) throw new Error(error);
    }
    const now = new Date().toISOString();
    const tagNumber = kind === 'tags'
      ? nextDemoTagNumber(this.list('tags'), this.data().lastDemoTagNumber)
      : undefined;
    const record = {
      id: nextRecordId(kind, this.list(kind)),
      fields: { ...fields, ...(tagNumber ? { tagId: tagNumber } : {}), createdAt: now, updatedAt: now },
    };
    this.commit({
      ...this.data(),
      ...(tagNumber ? { lastDemoTagNumber: tagNumber } : {}),
      [kind]: [...this.list(kind), record],
    });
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
    if (kind === 'tags') {
      const error = validateTagAssignment(fields, this.data(), id);
      if (error) throw new Error(error);
    }

    const createdAt = records[index].fields['createdAt'];
    if (typeof createdAt !== 'string') {
      throw new Error(`Missing creation timestamp for ${kind} record: ${id}`);
    }
    const tagId = records[index].fields['tagId'];
    const updated = {
      id,
      fields: {
        ...fields,
        ...(kind === 'tags' ? { tagId } : {}),
        createdAt,
        updatedAt: new Date().toISOString(),
      },
    };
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

  return recordId(prefix, greatestSequence + 1);
}
