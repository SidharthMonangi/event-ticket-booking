import { describe, expect, it } from 'vitest';
import { formatEventDate, formatPrice, seatsLabel } from './format';

describe('formatPrice', () => {
  it.each([
    [2500, '$25.00'],
    [1999, '$19.99'],
    [0, 'Free'],
    [123456, '$1,234.56'],
  ])('shows %i cents as %s', (cents, expected) => {
    expect(formatPrice(cents)).toBe(expected);
  });
});

describe('formatEventDate', () => {
  it('shows weekday, date and time in the given time zone', () => {
    expect(formatEventDate('2030-06-01T19:00:00.000Z', 'UTC')).toBe('Sat, Jun 1, 2030, 7:00 PM');
    expect(formatEventDate('2030-06-01T19:00:00.000Z', 'Asia/Kolkata')).toBe('Sun, Jun 2, 2030, 12:30 AM');
  });
});

describe('seatsLabel', () => {
  it.each([
    [0, 'Sold out'],
    [1, '1 seat left'],
    [120, '120 seats left'],
  ])('describes %i seats as "%s"', (seats, expected) => {
    expect(seatsLabel(seats)).toBe(expected);
  });
});
