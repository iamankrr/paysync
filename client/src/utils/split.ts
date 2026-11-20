export function rupeesToPaise(value: string): number | null {
  const text = value.trim();
  if (text === "") return null;
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0) return null;
  const paise = Math.round(n * 100);
  if (Math.abs(n * 100 - paise) > 1e-6) return null;
  return paise;
}

export function paiseToRupees(paise: number): string {
  return (paise / 100).toFixed(2);
}

// 33.33% -> 3333 basis points. Khali value 0 maani jati hai
export function percentToBps(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return 0;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  const bps = Math.round(n * 100);
  if (Math.abs(n * 100 - bps) > 1e-6) return null;
  return bps;
}

// Bacha hua paisa pehle members ko ek-ek karke milta hai
export function equalShares(totalPaise: number, count: number): number[] {
  const base = Math.floor(totalPaise / count);
  const remainder = totalPaise - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

// Largest-remainder method. Jod 100% na ho to null
export function percentShares(totalPaise: number, bps: number[]): number[] | null {
  if (bps.reduce((a, b) => a + b, 0) !== 10000) return null;

  const amounts = bps.map((bp) => Math.floor((totalPaise * bp) / 10000));
  const remainders = bps.map((bp) => (totalPaise * bp) % 10000);
  let leftover = totalPaise - amounts.reduce((a, b) => a + b, 0);

  const order = bps.map((_, i) => i).sort((a, b) => remainders[b] - remainders[a] || a - b);
  for (const i of order) {
    if (leftover <= 0) break;
    amounts[i] += 1;
    leftover -= 1;
  }
  return amounts;
}
