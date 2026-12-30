import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildExportTable, FILE_DOWNLOADER, RecordExporter } from './record-export';

function readBlob(blob: Blob, mode: 'text' | 'arrayBuffer'): Promise<string | ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' || reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('Unexpected export contents.'));
      }
    };
    reader.onerror = () => reject(reader.error);
    if (mode === 'text') reader.readAsText(blob);
    else reader.readAsArrayBuffer(blob);
  });
}

describe('RecordExporter', () => {
  const download = vi.fn<(fileName: string, blob: Blob) => void>();
  const table = buildExportTable(
    [
      { key: 'name', label: 'Name' },
      { key: 'value', label: 'Value' },
    ],
    [{ name: '=SUM(A1)', value: 'ACME, Inc.' }],
    (record, key) => (key === 'name' ? record.name : record.value),
  );

  beforeEach(() => {
    download.mockClear();
    TestBed.configureTestingModule({
      providers: [RecordExporter, { provide: FILE_DOWNLOADER, useValue: download }],
    });
  });

  it('exports CSV with escaped values and neutralized spreadsheet formulas', async () => {
    const exporter = TestBed.inject(RecordExporter);
    const fileName = exporter.export('csv', 'My Records', table);
    const [downloadName, blob] = download.mock.calls[0];

    expect(fileName).toMatch(/^my-records-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(downloadName).toBe(fileName);
    expect(blob.type).toBe('text/csv;charset=utf-8');
    expect(await readBlob(blob, 'text')).toContain(`'=SUM(A1),"ACME, Inc."`);
  });

  it('exports JSON records and a readable XLSX workbook', async () => {
    const exporter = TestBed.inject(RecordExporter);
    exporter.export('json', 'My Records', table);
    const json = await readBlob(download.mock.calls[0][1], 'text');
    expect(typeof json).toBe('string');
    if (typeof json !== 'string') throw new Error('Expected JSON text.');
    expect(JSON.parse(json)).toEqual([{ Name: '=SUM(A1)', Value: 'ACME, Inc.' }]);

    exporter.export('xlsx', 'My Records', table);
    const workbook = await readBlob(download.mock.calls[1][1], 'arrayBuffer');
    expect(workbook).toBeInstanceOf(ArrayBuffer);
    if (!(workbook instanceof ArrayBuffer)) throw new Error('Expected XLSX bytes.');
    const bytes = new Uint8Array(workbook);
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04]);
    expect(new TextDecoder().decode(bytes)).toContain('ACME, Inc.');
  });
});
