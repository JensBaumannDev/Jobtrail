import { countKey } from './count-key';

describe('countKey', () => {
  it('picks the zero text for no items', () => {
    expect(countKey('dashboard.applicationsCount', 0)).toBe('dashboard.applicationsCount.zero');
  });

  it('picks the one text for exactly one item', () => {
    expect(countKey('dashboard.applicationsCount', 1)).toBe('dashboard.applicationsCount.one');
  });

  it('picks the many text for two and more items', () => {
    expect(countKey('dashboard.applicationsCount', 2)).toBe('dashboard.applicationsCount.many');
    expect(countKey('dashboard.applicationsCount', 50)).toBe('dashboard.applicationsCount.many');
  });
});
