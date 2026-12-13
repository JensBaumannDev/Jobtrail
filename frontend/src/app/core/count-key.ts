export function countKey(base: string, count: number): string {
  if (count === 0) {
    return `${base}.zero`;
  }
  return count === 1 ? `${base}.one` : `${base}.many`;
}
