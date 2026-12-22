// A phone number from any country. We do not try to know every country's rules
// (that needs a big library and is wrong as often as it is right); we reject
// only what cannot be a phone number: letters, symbols, or the wrong length.
//
// Accepted: an optional leading +, then 7 to 15 digits, which may be written
// with spaces, dashes, dots or brackets (the international maximum is 15
// digits, E.164). So "08012345678", "+234 801 234 5678", "+1 (343) 552-5352"
// and "343 552 5352" all pass. The number is stored as typed.
export const PHONE_MESSAGE =
  "Enter a valid phone number. Outside Nigeria, start with your country code, e.g. +1 343 552 5352";

export const PHONE_PLACEHOLDER = "08012345678 or +1 343 552 5352";

export function isValidPhone(value: string): boolean {
  const v = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}
