export function fitStatus({ fits, left }: { fits: number; left: number }): {
  subLabel?: string;
  disabled?: boolean;
} {
  if (fits === 0) return { subLabel: 'no games fit', disabled: true };
  if (left === 0) return { subLabel: 'all rated' };
  return {};
}
