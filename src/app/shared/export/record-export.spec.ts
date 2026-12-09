import {
  buildExportTable,
  columnName,
  crc32,
  exportFileName,
  toCsv,
  toJson,
  toXlsx,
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
});
