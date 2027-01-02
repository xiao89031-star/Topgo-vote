import React from 'react';

interface LoyaltyQrCodeProps {
  value: string;
  size?: number;
  className?: string;
}

export const LoyaltyQrCode: React.FC<LoyaltyQrCodeProps> = ({
  value,
  size = 120,
  className = '',
}) => {
  const grid = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinderCell = (r: number, c: number): boolean | null => {
    const inCorner = (tr: number, tc: number): boolean | null => {
      const dr = r - tr;
      const dc = c - tc;
      if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
      return false;
    };
    return (
      inCorner(0, 0) ??
      inCorner(0, grid - 7) ??
      inCorner(grid - 7, 0)
    );
  };

  const cells: { x: number; y: number }[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const finder = isFinderCell(r, c);
      let dark = false;
      if (finder !== null) {
        dark = finder;
      } else if (
        (r <= 7 && c <= 7) ||
        (r <= 7 && c >= grid - 8) ||
        (r >= grid - 8 && c <= 7)
      ) {
        dark = false;
      } else {
        const seed = (hash ^ (r * 37 + c * 17) ^ ((r + 3) * (c + 5))) >>> 0;
        dark = seed % 5 < 2 || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0);
      }
      if (dark) cells.push({ x: c, y: r });
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-2 -2 ${grid + 4} ${grid + 4}`}
      role="img"
      aria-label={`QR code for ${value}`}
      className={`bg-white rounded-lg border border-slate-200 shrink-0 ${className}`}
    >
      <rect x={-2} y={-2} width={grid + 4} height={grid + 4} fill="#FFFFFF" />
      {cells.map((cell, idx) => (
        <rect
          key={idx}
          x={cell.x}
          y={cell.y}
          width={1}
          height={1}
          fill="#0F172A"
        />
      ))}
    </svg>
  );
};
