/** Categorical colours in a fixed order (checked for colour-blind separation). Colour follows the item, never its rank. */
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

export interface ChartItem { label: string; value: number; color?: string; }
export interface LineSeries { name: string; color: string; values: number[]; }

/** Round the axis maximum up to a readable number and return the tick values. */
export function ticks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const top = Math.max(1, Math.ceil(max / step)) * step;
  const out: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

export interface Tip { x: number; y: number; title: string; rows: { color?: string; label: string; value: string }[]; }

