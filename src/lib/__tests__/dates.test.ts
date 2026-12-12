import { addMonths, dateOnly, formatDate, formatMonth, parseDate, toDateString, todayIn } from '../dates';

describe('addMonths', () => {
  it('crosses year boundaries in both directions', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-06', -18)).toBe('2024-12');
  });
});

describe('formatting', () => {
  it('formats months and dates', () => {
    expect(formatMonth('2026-12')).toBe('December 2026');
    expect(formatMonth('2026-02', true)).toBe('Feb 2026');
    expect(formatDate('2026-12-05')).toBe('5 Dec 2026');
    expect(formatDate('2026-12-05T00:00:00.000000Z')).toBe('5 Dec 2026');
    expect(dateOnly('2026-12-05 00:00:00')).toBe('2026-12-05');
  });
});

describe('parseDate / toDateString', () => {
  it('round-trips a calendar date without shifting the day', () => {
    for (const date of ['2026-01-01', '2026-03-29', '2026-10-25', '2026-12-31']) {
      expect(toDateString(parseDate(date))).toBe(date);
    }
  });
});

describe('todayIn', () => {
  it('uses the chosen timezone, not the device timezone', () => {
    jest.useFakeTimers({ now: new Date('2026-12-31T23:30:00Z') });
    expect(todayIn('UTC')).toBe('2026-12-31');
    expect(todayIn('Europe/Belgrade')).toBe('2027-01-01');
    expect(todayIn('America/New_York')).toBe('2026-12-31');
    jest.useRealTimers();
  });

  it('falls back to the device date for an unknown timezone', () => {
    expect(todayIn('Not/AZone')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
