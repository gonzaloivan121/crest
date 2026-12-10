import { MasterDataRecord } from '../domain/master-data';
import { nextDemoTagNumber, seededDemoTagNumber } from './demo-tag-number';

describe('demo tag numbers', () => {
  it('starts at the configured value and advances beyond stored records and issued values', () => {
    const first = '102012452388984983630001';
    const second = '102012452388984983630002';
    const third = '102012452388984983630003';
    const record = (tagId: string): MasterDataRecord => ({
      id: 'tag-1',
      fields: { tagId },
    });

    expect(nextDemoTagNumber([])).toBe(first);
    expect(nextDemoTagNumber([record(first)])).toBe(second);
    expect(nextDemoTagNumber([record(first)], third)).toBe('102012452388984983630004');
    expect(seededDemoTagNumber(1)).toBe(first);
    expect(seededDemoTagNumber(2)).toBe(second);
  });

  it('rejects malformed, non-string, and exhausted tag numbers', () => {
    expect(() => nextDemoTagNumber([{ id: 'tag-1', fields: { tagId: '123' } }]))
      .toThrow('Invalid demo tag number; expected 24 digits.');
    expect(() => nextDemoTagNumber([{ id: 'tag-1', fields: { tagId: 123 } }]))
      .toThrow('Invalid demo tag number; expected 24 digits.');
    expect(() => nextDemoTagNumber([], '999999999999999999999999'))
      .toThrow('No more 24-digit demo tag numbers are available.');
  });
});
