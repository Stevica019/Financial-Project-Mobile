/** Client-side checks that mirror the server's rules, for quicker feedback. */

/** Bytes the string takes in UTF-8 (bcrypt reads at most 72). */
export function utf8Length(value: string): number {
  let bytes = 0;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export function passwordError(password: string): string | null {
  if ([...password].length < 12) return 'Use at least 12 characters.';
  if (utf8Length(password) > 72) return 'The password must not exceed 72 bytes.';
  return null;
}

export function requiredText(value: string, label: string, max: number): string | null {
  const text = value.trim();
  if (!text) return `Enter ${label}.`;
  if (text.length > max) return `Use at most ${max} characters.`;
  return null;
}

export function optionalText(value: string, max: number): string | null {
  return value.trim().length > max ? `Use at most ${max} characters.` : null;
}
