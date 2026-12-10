import { updateSelection } from './selection';

describe('updateSelection', () => {
  it('adds and removes a value without changing the order of the others', () => {
    expect(updateSelection(['first', 'last'], 'middle', true)).toEqual([
      'first',
      'last',
      'middle',
    ]);
    expect(updateSelection(['first', 'middle', 'last'], 'middle', false)).toEqual([
      'first',
      'last',
    ]);
  });
});
