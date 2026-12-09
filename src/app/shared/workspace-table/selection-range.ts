export function idsBetween(
  orderedIds: readonly string[],
  anchorId: string,
  targetId: string,
): readonly string[] {
  const anchor = orderedIds.indexOf(anchorId);
  const target = orderedIds.indexOf(targetId);
  if (anchor < 0 || target < 0) {
    return target < 0 ? [] : [targetId];
  }
  return orderedIds.slice(Math.min(anchor, target), Math.max(anchor, target) + 1);
}
