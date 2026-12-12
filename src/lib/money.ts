/**
 * Money helpers. The API sends and accepts decimal strings ("12.50", "-3.1", "0"):
 * a dot separator, at most two decimals, up to 12 whole digits. Amounts stay strings
 * end to end; nothing here does money arithmetic. `toChartNumber` exists only for
 * chart geometry and shares, never for values shown as money.
 */

const SIGNED_AMOUNT = /^-?\d{1,12}(?:\.\d{1,2})?$/;

/** Accepts what a phone keypad produces: strips spaces and turns a decimal comma into a dot. */
export function normalizeAmountInput(text: string): string {
  return text.replace(/\s+/g, '').replace(/,/g, '.');
}

export function isZero(amount: string): boolean {
  return /^-?0*(?:\.0*)?$/.test(amount);
}

export function isNegative(amount: string): boolean {
  return amount.trim().startsWith('-') && !isZero(amount.trim());
}

export interface AmountRules {
  /** Opening balances may be negative. */
  allowNegative?: boolean;
  /** Opening balances, saved totals and filters may be zero. */
  allowZero?: boolean;
}

/** Returns an error message for an invalid amount, or null when the server would accept it. */
export function amountError(value: string, rules: AmountRules = {}): string | null {
  const amount = value.trim();
  if (amount === '') return 'Enter an amount.';
  if (!SIGNED_AMOUNT.test(amount)) {
    return 'Use digits with a dot and at most two decimals (up to 12 whole digits).';
  }
  if (!rules.allowNegative && isNegative(amount)) return 'The amount cannot be negative.';
  if (!rules.allowZero && isZero(amount)) return 'The amount must be greater than zero.';
  return null;
}

/**
 * Formats a decimal string for display without converting it to a float,
 * e.g. ("-1234567.5", "EUR") -> "−1,234,567.50 EUR".
 */
export function formatMoney(
  amount: string | null | undefined,
  currency?: string | null,
  options: { signed?: boolean } = {},
): string {
  const raw = (amount ?? '0').trim();
  const negative = raw.startsWith('-') && !isZero(raw);
  const [wholePart = '0', fraction = ''] = raw.replace(/^[-+]/, '').split('.');
  const whole = wholePart.replace(/^0+(?=\d)/, '') || '0';
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const cents = `${fraction}00`.slice(0, 2);
  const sign = negative ? '−' : options.signed && !isZero(raw) ? '+' : '';
  return `${sign}${grouped}.${cents}${currency ? ` ${currency}` : ''}`;
}

/**
 * Compares two valid non-negative decimal strings digit by digit (no floats).
 * Returns -1, 0 or 1.
 */
export function compareAmounts(a: string, b: string): -1 | 0 | 1 {
  const split = (value: string) => {
    const [whole = '0', fraction = ''] = value.trim().split('.');
    return [whole.replace(/^0+(?=\d)/, '') || '0', `${fraction}00`.slice(0, 2)] as const;
  };
  const [wholeA, centsA] = split(a);
  const [wholeB, centsB] = split(b);
  if (wholeA.length !== wholeB.length) return wholeA.length < wholeB.length ? -1 : 1;
  const left = wholeA + centsA;
  const right = wholeB + centsB;
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

/** Approximate numeric value, only for chart sizes and percentages. */
export function toChartNumber(amount: string | null | undefined): number {
  const value = Number(amount ?? 0);
  return Number.isFinite(value) ? value : 0;
}
