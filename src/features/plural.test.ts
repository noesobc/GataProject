import { strings } from '@/strings';

import { plural } from './plural';

const tasks = strings.plurals.tasks;

describe('plural', () => {
  it('uses the singular for 1', () => {
    expect(plural(1, tasks)).toBe('1 sarcină');
  });

  it('uses the plural without "de" for 0 and 2 to 19', () => {
    expect(plural(0, tasks)).toBe('0 sarcini');
    expect(plural(2, tasks)).toBe('2 sarcini');
    expect(plural(12, tasks)).toBe('12 sarcini');
    expect(plural(19, tasks)).toBe('19 sarcini');
  });

  it('adds "de" from 20 on', () => {
    expect(plural(20, tasks)).toBe('20 de sarcini');
    expect(plural(55, tasks)).toBe('55 de sarcini');
    expect(plural(100, tasks)).toBe('100 de sarcini');
  });

  it('drops "de" again when the last two digits are 01 to 19', () => {
    expect(plural(101, tasks)).toBe('101 sarcini');
    expect(plural(119, tasks)).toBe('119 sarcini');
    expect(plural(120, tasks)).toBe('120 de sarcini');
  });
});
