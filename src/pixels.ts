// Small helpers for drawing pixel art on a 2D canvas.
export type Ctx = CanvasRenderingContext2D;

export const layer = (w: number, h: number): Ctx => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx === null) throw new Error('This browser has no 2D canvas');
  return ctx;
};

export const rect = (c: Ctx, x: number, y: number, w: number, h: number, color: string): void => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** Filled ellipse without antialiasing. */
export const blob = (c: Ctx, cx: number, cy: number, rx: number, ry: number, color: string): void => {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    rect(c, cx - half, cy + y, half * 2 + 1, 1, color);
  }
};

/** Upright triangle with its tip at (cx, top). */
export const spire = (c: Ctx, cx: number, top: number, bottom: number, half: number, color: string, shade: string): void => {
  for (let y = top; y < bottom; y++) {
    const w = Math.round((half * (y - top)) / (bottom - top));
    rect(c, cx - w, y, w * 2 + 1, 1, color);
    rect(c, cx + 1, y, w, 1, shade);
  }
};

/** Deterministic random numbers, so the town looks the same on every visit. */
export const seeded = (seed: number) => (): number => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// 3 pixels wide, 5 tall, one octal digit per row. Accents go above, in two extra rows.
const glyphs: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', E: '74647', G: '34553', I: '72227', K: '55655',
  L: '44447', N: '65555', O: '75557', P: '75744', R: '65655', Y: '55222', Z: '71247',
  Ł: '46447', Ó: '75557', Ż: '71247', '?': '61202',
};

export const text = (c: Ctx, s: string, x: number, y: number, color: string): void => {
  for (const ch of s) {
    [...(glyphs[ch] ?? '')].forEach((row, dy) => {
      for (let dx = 0; dx < 3; dx++) if (Number(row) & (4 >> dx)) rect(c, x + dx, y + dy, 1, 1, color);
    });
    if (ch === 'Ó') rect(c, x + 2, y - 2, 1, 1, color);
    if (ch === 'Ż') rect(c, x + 1, y - 2, 1, 1, color);
    x += 4;
  }
};
