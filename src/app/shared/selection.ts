export function updateSelection(
  values: readonly string[],
  value: string,
  selected: boolean,
): readonly string[] {
  const selection = new Set(values);
  if (selected) {
    selection.add(value);
  } else {
    selection.delete(value);
  }
  return [...selection];
}
