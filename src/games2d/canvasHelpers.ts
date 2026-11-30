export const ARENA_PALETTE = [
  '#2563EB', // Cobalt
  '#DC2626', // Crimson
  '#059669', // Emerald
  '#D97706', // Amber
  '#7C3AED', // Violet
  '#0284C7', // Sky
  '#DB2777', // Rose
  '#0D9488', // Teal
  '#EA580C', // Orange
  '#4F46E5', // Indigo
  '#65A30D', // Lime
  '#BE123C', // Ruby
];

export function shortDisplayName(fullName: string, maxLen = 16): string {
  const clean = fullName.trim();
  if (clean.length <= maxLen) return clean;
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    const lastTwo = parts.slice(-2).join(' ');
    if (lastTwo.length <= maxLen) return lastTwo;
  }
  return clean.slice(0, maxLen - 1) + '…';
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawNamePill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor = 'rgba(255,255,255,0.92)',
  textColor = '#0F172A',
  fontSize = 12,
  borderColor?: string
) {
  ctx.save();
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const label = shortDisplayName(text, 18);
  const metrics = ctx.measureText(label);
  const padX = 8;
  const boxW = metrics.width + padX * 2;
  const boxH = fontSize + 8;
  roundRectPath(ctx, x - boxW / 2, y - boxH / 2, boxW, boxH, 6);
  ctx.fillStyle = bgColor;
  ctx.fill();
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

export function selectContenders(
  allStudents: string[],
  fairWinnerIndex: number,
  maxContenders = 10
): { contenders: string[]; winnerIdxInContenders: number } {
  const winnerName = allStudents[fairWinnerIndex];
  if (allStudents.length <= maxContenders) {
    return { contenders: [...allStudents], winnerIdxInContenders: fairWinnerIndex };
  }
  const others = allStudents.filter((_, i) => i !== fairWinnerIndex);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const subset = [winnerName, ...others.slice(0, maxContenders - 1)];
  // Shuffle subset so winner isn't always lane 0
  for (let i = subset.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [subset[i], subset[j]] = [subset[j], subset[i]];
  }
  return {
    contenders: subset,
    winnerIdxInContenders: subset.indexOf(winnerName),
  };
}

export function pickDecoyIndex(
  contendersCount: number,
  winnerIdx: number,
  twistEnabled = true
): number | null {
  if (!twistEnabled || contendersCount < 2) return null;
  // ~82% chance of dramatic last-second plot twist so students never know if the leader is safe!
  if (Math.random() > 0.82) return null;
  const candidates: number[] = [];
  for (let i = 0; i < contendersCount; i++) {
    if (i !== winnerIdx) candidates.push(i);
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}
