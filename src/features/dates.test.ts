import { formatDay, formatFieldDate, parseDateString, toDateString } from './dates';

// 1 January 2027, 10:30 local time.
const now = new Date(2027, 0, 1, 10, 30);

describe('toDateString and parseDateString', () => {
  it('writes the local calendar day, whatever the time', () => {
    expect(toDateString(new Date(2027, 0, 22, 0, 0))).toBe('2027-01-22');
    expect(toDateString(new Date(2027, 0, 22, 23, 59))).toBe('2027-01-22');
    expect(toDateString(new Date(2027, 8, 5))).toBe('2027-09-05');
  });

  it('reads a date as local midnight', () => {
    const date = parseDateString('2027-01-22');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2027, 0, 22, 0]);
  });

  it('keeps the same day after a round trip', () => {
    expect(toDateString(parseDateString('2027-12-31'))).toBe('2027-12-31');
  });

  it('rejects text that is not a date', () => {
    expect(() => parseDateString('22.01.2027')).toThrow();
  });
});

describe('formatFieldDate', () => {
  it('shows day, month and year with dots', () => {
    expect(formatFieldDate('2027-01-22')).toBe('22.01.2027');
    expect(formatFieldDate('2027-09-05')).toBe('05.09.2027');
  });
});

describe('formatDay', () => {
  it('names today, tomorrow and yesterday', () => {
    expect(formatDay('2027-01-01', now)).toBe('Azi');
    expect(formatDay('2027-01-02', now)).toBe('Mâine');
    expect(formatDay('2026-12-31', now)).toBe('Ieri');
  });

  it('shows the day and the short month', () => {
    expect(formatDay('2027-01-22', now)).toBe('22 ian.');
    expect(formatDay('2027-05-09', now)).toBe('9 mai');
    expect(formatDay('2027-09-18', now)).toBe('18 sept.');
  });

  it('adds the year when it is not the current one', () => {
    expect(formatDay('2028-02-05', now)).toBe('5 feb. 2028');
    expect(formatDay('2026-12-20', now)).toBe('20 dec. 2026');
  });
});
