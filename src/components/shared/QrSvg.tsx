import React from 'react';

interface QrSvgProps {
  value: string;
  size?: number;
  className?: string;
}

export const QrSvg: React.FC<QrSvgProps> = ({ value, size = 148, className = '' }) => {
  const grid = 21;
  // Deterministic hash from coupon code string for realistic QR pattern
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: React.ReactElement[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const finder = isFinder(r, c);
      let filled = false;
      if (finder !== null) {
        filled = finder;
      } else if (r === 7 || c === 7) {
        filled = false;
      } else {
        const bit = ((seed >>> ((r * 3 + c * 7) % 24)) ^ (r * 13 + c * 17)) & 1;
        filled = bit === 1;
      }
      if (filled) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c}
            y={r}
            width={1}
            height={1}
            fill="#0F172A"
          />
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className={`bg-white p-2 rounded-xl border border-slate-200 ${className}`}
      aria-label={`QR code for ${value}`}
    >
      <rect width={grid} height={grid} fill="#FFFFFF" />
      {cells}
    </svg>
  );
};
