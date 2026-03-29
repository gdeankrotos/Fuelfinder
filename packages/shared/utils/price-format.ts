/**
 * Format pence per litre to a display string.
 * e.g. 132.9 → "132.9p" or "£1.329"
 */
export function formatPPL(ppl: number): string {
  return `${ppl.toFixed(1)}p`;
}

export function formatPounds(ppl: number): string {
  return `£${(ppl / 100).toFixed(3)}`;
}

/**
 * Calculate the cost to fill a tank.
 * @param ppl Price in pence per litre
 * @param litres Tank size in litres (default 55L for a typical car)
 */
export function tankCost(ppl: number, litres: number = 55): string {
  return `£${((ppl * litres) / 100).toFixed(2)}`;
}

/**
 * Get a colour for a price relative to min/max in a result set.
 * Returns a hex colour from green (cheap) to red (expensive).
 */
export function priceColour(ppl: number, minPPL: number, maxPPL: number): string {
  if (maxPPL === minPPL) return "#22c55e"; // all same price = green
  const ratio = (ppl - minPPL) / (maxPPL - minPPL);
  // Interpolate from green (#22c55e) to red (#ef4444)
  const r = Math.round(0x22 + ratio * (0xef - 0x22));
  const g = Math.round(0xc5 + ratio * (0x44 - 0xc5));
  const b = Math.round(0x5e + ratio * (0x44 - 0x5e));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
