/** Normalize Ethiopian numbers to +251... ; return null if unusable. */
export function normalizeEthiopianPhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let digits = trimmed.replace(/[^\d]/g, "");
  if (digits.startsWith("251")) {
    digits = digits.slice(3);
  }
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length < 8 || digits.length > 10) return null;
  return `+251${digits}`;
}

export function requirePhone(input: string): string {
  const n = normalizeEthiopianPhone(input);
  if (!n) {
    const err = new Error("Invalid Ethiopian phone number");
    (err as Error & { status?: number; code?: string }).status = 400;
    (err as Error & { status?: number; code?: string }).code = "INVALID_PHONE";
    throw err;
  }
  return n;
}
