// Drop characters a field can never contain while the person types,
// so a phone field never shows letters and a name field never shows numbers.

/** Letters (any language), spaces and . ' ’ - only. */
export const nameChars = (value: string) => value.replace(/[^\p{L}\p{M} .'’-]/gu, '');

/** Digits, a leading +, spaces, dashes, dots and parentheses only. */
export const phoneChars = (value: string) =>
  value.replace(/[^\d+ ()\-.]/g, '').replace(/(?!^)\+/g, '');

/** Digits, spaces and dashes only (bank account numbers). */
export const digitChars = (value: string) => value.replace(/[^\d -]/g, '');
