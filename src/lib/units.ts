/** Label of a unit code: the translated label for standard units, the code itself for custom ones. */
export function unitLabel(t: (key: string) => string, code: string | null | undefined): string | null {
  if (!code) return null;
  const key = `unit.${code}`;
  const label = t(key);
  return label === key ? code : label;
}
