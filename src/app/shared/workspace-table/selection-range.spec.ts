import { idsBetween } from './selection-range';

describe('idsBetween', () => {
  const ids = ['a', 'b', 'c', 'd'];

  it('includes both ends in either direction', () => {
    expect(idsBetween(ids, 'b', 'd')).toEqual(['b', 'c', 'd']);
    expect(idsBetween(ids, 'd', 'b')).toEqual(['b', 'c', 'd']);
  });

  it('falls back to the target alone when the anchor is not listed', () => {
    expect(idsBetween(ids, 'x', 'c')).toEqual(['c']);
    expect(idsBetween(ids, 'a', 'x')).toEqual([]);
  });
});
