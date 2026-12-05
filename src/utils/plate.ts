export function normalizePlate(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}
