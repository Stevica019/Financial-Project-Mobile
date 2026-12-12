import { amountError, compareAmounts, formatMoney, isNegative, isZero, normalizeAmountInput } from '../money';

describe('normalizeAmountInput', () => {
  it('turns a decimal comma into a dot and strips spaces', () => {
    expect(normalizeAmountInput('1 234,5')).toBe('1234.5');
  });
});

describe('amountError', () => {
  it('accepts positive amounts with up to two decimals', () => {
    expect(amountError('12')).toBeNull();
    expect(amountError('12.5')).toBeNull();
    expect(amountError('999999999999.99')).toBeNull();
  });

  it('rejects extra precision instead of rounding', () => {
    expect(amountError('1.005')).not.toBeNull();
  });

  it('rejects more than 12 whole digits', () => {
    expect(amountError('1000000000000')).not.toBeNull();
  });

  it('rejects zero and negatives unless allowed', () => {
    expect(amountError('0')).not.toBeNull();
    expect(amountError('0.00', { allowZero: true })).toBeNull();
    expect(amountError('-5')).not.toBeNull();
    expect(amountError('-5', { allowNegative: true })).toBeNull();
  });

  it('rejects empty and malformed input', () => {
    expect(amountError('')).not.toBeNull();
    expect(amountError('1,5')).not.toBeNull();
    expect(amountError('.5')).not.toBeNull();
    expect(amountError('abc')).not.toBeNull();
  });
});

describe('formatMoney', () => {
  it('groups thousands without floating-point conversion', () => {
    expect(formatMoney('1234567.5', 'EUR')).toBe('1,234,567.50 EUR');
    expect(formatMoney('999999999999.99')).toBe('999,999,999,999.99');
  });

  it('shows negatives with a minus sign and an optional plus for positives', () => {
    expect(formatMoney('-12.30', 'USD')).toBe('−12.30 USD');
    expect(formatMoney('12.30', null, { signed: true })).toBe('+12.30');
    expect(formatMoney('0.00', null, { signed: true })).toBe('0.00');
    expect(formatMoney('-0.00')).toBe('0.00');
  });

  it('pads missing cents and handles leading zeros', () => {
    expect(formatMoney('5')).toBe('5.00');
    expect(formatMoney('0005.1')).toBe('5.10');
    expect(formatMoney(null)).toBe('0.00');
  });
});

describe('sign helpers', () => {
  it('detects zero and negative decimal strings', () => {
    expect(isZero('0.00')).toBe(true);
    expect(isZero('-0')).toBe(true);
    expect(isZero('0.01')).toBe(false);
    expect(isNegative('-0.01')).toBe(true);
    expect(isNegative('-0.00')).toBe(false);
  });
});

describe('compareAmounts', () => {
  it('compares by value, not by text', () => {
    expect(compareAmounts('9', '10')).toBe(-1);
    expect(compareAmounts('10.5', '10.50')).toBe(0);
    expect(compareAmounts('0.1', '0.09')).toBe(1);
    expect(compareAmounts('007', '7.00')).toBe(0);
  });
});
