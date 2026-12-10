import { TestBed } from '@angular/core/testing';
import {
  buildExportTable,
  columnName,
  crc32,
  exportFileName,
  toCsv,
  toJson,
  toXlsx,
  FILE_DOWNLOADER,
  RecordExporter,
} from './record-export';

describe('record export', () => {
  const table = buildExportTable(
    [
      { key: 'name', label: 'Name' },
      { key: 'note', label: 'Note' },
    ],
    [
      { name: 'Ada, "A"', note: '=SUM(1)' },
      { name: 'Line\nBreak', note: '-5' },
    ],
    (record, key) => record[key as 'name' | 'note'],
  );

  it('builds headers from column labels and rows from column order', () => {
    expect(table.headers).toEqual(['Name', 'Note']);
    expect(table.rows[0]).toEqual(['Ada, "A"', '=SUM(1)']);
  });

  it('escapes CSV cells and neutralizes spreadsheet formulas', () => {
    expect(toCsv(table)).toBe(
      '\uFEFFName,Note\r\n"Ada, ""A""",\'=SUM(1)\r\n"Line\nBreak",-5\r\n',
    );
  });

  it('serializes JSON objects keyed by header', () => {
    expect(JSON.parse(toJson(table))).toEqual([
      { Name: 'Ada, "A"', Note: '=SUM(1)' },
      { Name: 'Line\nBreak', Note: '-5' },
    ]);
  });

  it('creates a well-formed XLSX archive with escaped cell text', () => {
    const bytes = toXlsx({ headers: ['A&B'], rows: [['<x>']] });
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(bytes.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(bytes.length - 22 + 10, true)).toBe(5);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('A&amp;B');
    expect(text).toContain('&lt;x&gt;');
  });

  it('computes standard CRC-32 values and spreadsheet column names', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect([0, 25, 26, 701, 702].map(columnName)).toEqual(['A', 'Z', 'AA', 'ZZ', 'AAA']);
  });

  it('builds a slugged file name with the export date', () => {
    expect(exportFileName('Plant Batches', 'xlsx', new Date('2026-03-04T10:00:00Z'))).toBe(
      'plant-batches-2026-03-04.xlsx',
    );
  });

  it('exports every supported format with its matching MIME type', () => {
    const downloads: { fileName: string; blob: Blob }[] = [];
    TestBed.configureTestingModule({
      providers: [{
        provide: FILE_DOWNLOADER,
        useValue: (fileName: string, blob: Blob) => downloads.push({ fileName, blob }),
      }],
    });
    const exporter = TestBed.inject(RecordExporter);

    for (const format of ['csv', 'json', 'xlsx'] as const) {
      expect(exporter.export(format, 'Plant Batches', table)).toMatch(
        new RegExp(`^plant-batches-\\d{4}-\\d{2}-\\d{2}\\.${format}$`),
      );
    }

    expect(downloads.map(({ blob }) => blob.type)).toEqual([
      'text/csv;charset=utf-8',
      'application/json;charset=utf-8',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ]);
    expect(downloads[1].blob.size).toBeGreaterThan(0);
    expect(downloads[2].blob.size).toBeGreaterThan(0);
    TestBed.resetTestingModule();
  });

  it('downloads a file through a temporary object URL by default', () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-file');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    TestBed.configureTestingModule({});

    TestBed.inject(FILE_DOWNLOADER)('test.csv', new Blob(['content']));

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-file');
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });
});
