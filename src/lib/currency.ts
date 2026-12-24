export function formatIDR(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatIDRCompact(amount: number): string {
  const rounded = Math.round(amount);
  if (Math.abs(rounded) >= 1_000_000) {
    const jt = (rounded / 1_000_000).toFixed(1).replace(/\.0$/, "");
    return `Rp ${jt} jt`;
  }
  if (Math.abs(rounded) >= 1_000) {
    const rb = Math.round(rounded / 1_000);
    return `Rp ${rb} rb`;
  }
  return formatIDR(rounded);
}

