import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateNights,
  validateStayDates,
  calculateBookingTotal,
  formatCurrency,
  getDefaultStayDates,
} from './bookingMath';

test('calculateNights computes positive night differences accurately', () => {
  assert.equal(calculateNights('2026-12-10', '2026-12-14'), 4);
  assert.equal(calculateNights('2026-12-30', '2027-01-02'), 3);
  assert.equal(calculateNights('2026-12-14', '2026-12-14'), 0);
  assert.equal(calculateNights('2026-12-14', '2026-12-10'), 0);
  assert.equal(calculateNights('invalid', '2026-12-14'), 0);
});

test('validateStayDates enforces chronological dates and non-past check-in', () => {
  assert.deepEqual(validateStayDates('2026-12-10', '2026-12-12', '2026-12-06'), {
    valid: true,
  });

  const pastResult = validateStayDates('2026-12-05', '2026-12-08', '2026-12-06');
  assert.equal(pastResult.valid, false);

  const reversedResult = validateStayDates('2026-12-10', '2026-12-10', '2026-12-06');
  assert.equal(reversedResult.valid, false);

  const tooLongResult = validateStayDates('2026-12-10', '2027-03-01', '2026-12-06');
  assert.equal(tooLongResult.valid, false);
});

test('calculateBookingTotal computes subtotal, taxes, and grand total', () => {
  assert.deepEqual(calculateBookingTotal(250, 3, 0), {
    subtotal: 750,
    taxes: 0,
    total: 750,
  });

  assert.deepEqual(calculateBookingTotal(199.5, 2, 0.12), {
    subtotal: 399,
    taxes: 47.88,
    total: 446.88,
  });
});

test('formatCurrency formats USD cleanly', () => {
  assert.equal(formatCurrency(320), '$320');
  assert.equal(formatCurrency(320.5), '$320.50');
});

test('getDefaultStayDates creates a 3-night upcoming window', () => {
  const ref = new Date(2026, 11, 6);
  const { checkIn, checkOut } = getDefaultStayDates(ref);
  assert.equal(checkIn, '2026-12-07');
  assert.equal(checkOut, '2026-12-10');
  assert.equal(calculateNights(checkIn, checkOut), 3);
});
