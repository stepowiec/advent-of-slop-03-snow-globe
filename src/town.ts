// Praga Północ, drawn into the 200 by 200 square that holds the glass ball.
import { blob, layer, rect, seeded, spire, text, type Ctx } from './pixels';

export const SIZE = 200;
export const STREET = 154;

export interface Pane { x: number; y: number; w: number; h: number; order: number }
export interface Town { sky: Ctx; town: Ctx; panes: Pane[]; skyline: number[] }

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const drawSky = (c: Ctx): void => {
  const bands = ['#0d0e18', '#14141f', '#1e1b27', '#2b242b', '#3d312d', '#54432f', '#6b5532'];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const t = Math.min(0.999, y / 155) * (bands.length - 1);
      const dither = ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;
      rect(c, x, y, 1, 1, bands[Math.floor(t) + (t % 1 > dither ? 1 : 0)] ?? '#6b5532');
    }
  }
  blob(c, 143, 44, 9, 9, '#4b4432');
  blob(c, 143, 44, 7, 7, '#b5a565');
  blob(c, 141, 42, 2, 2, '#97884f');
  rect(c, 145, 47, 3, 2, '#97884f');
  // Far roofs and the chimney of the old vodka factory.
  const r = seeded(11);
  for (let x = 0; x < SIZE; x += 9) rect(c, x, 112 + r() * 16, 9, 60, '#2a2226');
  rect(c, 54, 60, 5, 70, '#31262a');
  rect(c, 53, 59, 7, 2, '#3d2e2f');
};

const bricks = (c: Ctx, x: number, y: number, w: number, h: number, base: string, dark: string, seed: number): void => {
  const r = seeded(seed);
  rect(c, x, y, w, h, base);
  for (let j = 0; j < h; j += 2) for (let i = j % 4 ? 2 : 0; i < w - 1; i += 4) if (r() < 0.6) rect(c, x + i, y + j, 2, 1, dark);
};

/** Orthodox cathedral of St Mary Magdalene, far behind. */
const domes = (c: Ctx): void => {
  rect(c, 154, 104, 28, 50, '#5c5344');
  rect(c, 154, 104, 28, 1, '#776b52');
  for (const [x, top, s] of [[158, 92, 3], [178, 92, 3], [168, 80, 5]] as const) {
    rect(c, x - s + 1, top + s, s * 2 - 1, 106 - top - s, '#665c4a');
    blob(c, x, top + s, s, s, '#3f6258');
    rect(c, x - 1, top - 2, 3, 3, '#3f6258');
    rect(c, x - s + 1, top + s - 1, 1, 2, '#6d9382');
    rect(c, x, top - 7, 1, 5, '#b99a4a');
    rect(c, x - 1, top - 5, 3, 1, '#b99a4a');
  }
  for (let x = 157; x < 180; x += 5) rect(c, x, 110, 2, 6, '#29242a');
};

/** Cathedral of St Florian: two brick towers with tall spires. */
const cathedral = (c: Ctx): void => {
  bricks(c, 77, 88, 18, 66, '#63342d', '#4c2725', 5);
  spire(c, 86, 70, 89, 9, '#6f3b32', '#54302b');
  blob(c, 86, 95, 4, 4, '#8a5a45');
  blob(c, 86, 95, 3, 3, '#1c1720');
  rect(c, 86, 92, 1, 7, '#b5923f');
  rect(c, 83, 95, 7, 1, '#b5923f');
  for (const x of [71, 101]) {
    bricks(c, x - 6, 72, 13, 82, '#713c32', '#572c29', x);
    rect(c, x + 4, 72, 3, 82, '#4a2625');
    spire(c, x, 30, 72, 5, '#42504c', '#2c3739');
    spire(c, x - 6, 62, 73, 1, '#713c32', '#572c29');
    spire(c, x + 6, 62, 73, 1, '#572c29', '#4a2625');
    rect(c, x, 24, 1, 6, '#b99a4a');
    rect(c, x - 1, 26, 3, 1, '#b99a4a');
    rect(c, x - 6, 86, 13, 1, '#92604a');
    rect(c, x - 6, 106, 13, 1, '#92604a');
    for (const dx of [-3, 1]) {
      rect(c, x + dx, 76, 2, 8, '#16121a');
      rect(c, x + dx, 91, 2, 11, '#16121a');
    }
  }
};

const tenement = (c: Ctx, panes: Pane[]): void => {
  const r = seeded(77);
  rect(c, 12, 84, 52, 70, '#5d5346');
  for (let i = 0; i < 260; i++) rect(c, 12 + r() * 51, 88 + r() * 64, 1 + r() * 2, 1, r() < 0.5 ? '#4e463d' : '#675c4c');
  // Plaster has fallen off in places.
  for (const [x, y, w, h] of [[12, 92, 9, 12], [42, 104, 12, 9], [23, 122, 10, 7], [53, 130, 11, 15], [14, 139, 8, 13]] as const) {
    bricks(c, x + 1, y - 1, w - 3, h + 2, '#6b3d32', '#50302a', x);
    bricks(c, x, y, w, h, '#6b3d32', '#50302a', x + 1);
  }
  rect(c, 11, 82, 54, 3, '#463e37');
  rect(c, 11, 82, 54, 1, '#7b6f58');
  rect(c, 12, 107, 52, 1, '#463e37');
  rect(c, 12, 129, 52, 1, '#463e37');
  for (const x of [22, 50]) bricks(c, x, 74, 5, 8, '#573229', '#402522', x);
  for (const y of [90, 112]) for (const x of [17, 27, 37, 47, 57]) panes.push({ x, y, w: 4, h: 8, order: r() });
  panes.push({ x: 17, y: 134, w: 5, h: 7, order: r() });
  for (const p of panes) {
    rect(c, p.x - 1, p.y - 1, p.w + 2, p.h + 2, '#39332f');
    rect(c, p.x - 1, p.y + p.h, p.w + 2, 1, '#7b6f58');
  }
  // Iron balcony.
  rect(c, 35, 121, 9, 1, '#191720');
  for (let x = 35; x < 44; x += 2) rect(c, x, 117, 1, 4, '#191720');
  // Gateway into the courtyard, and the shrine beside it.
  blob(c, 34, 138, 6, 5, '#39332f');
  rect(c, 28, 138, 13, 16, '#39332f');
  blob(c, 34, 139, 4, 4, '#08070c');
  rect(c, 30, 139, 9, 15, '#08070c');
  rect(c, 45, 134, 7, 11, '#8b7c5c');
  rect(c, 47, 133, 3, 1, '#8b7c5c');
  rect(c, 46, 135, 5, 9, '#253c5c');
  rect(c, 48, 136, 1, 2, '#d8c49a');
  rect(c, 47, 138, 3, 5, '#6f95b5');
};

/** The windowless side wall of a tenement, painted over. Its pupils are drawn by the page. */
const mural = (c: Ctx, panes: Pane[]): void => {
  const r = seeded(31);
  rect(c, 108, 72, 46, 82, '#50483f');
  rect(c, 140, 72, 14, 82, '#3f3936');
  rect(c, 107, 70, 48, 2, '#2f2a2c');
  bricks(c, 128, 62, 6, 8, '#573229', '#402522', 3);
  rect(c, 110, 76, 28, 62, '#234a4c');
  for (let i = 0; i < 90; i++) rect(c, 110 + r() * 27, 76 + r() * 61, 1, 1 + r() * 4, r() < 0.5 ? '#2d5c5a' : '#1b3b40');
  for (const a of [-11, -7, -3, 1, 5, 9]) rect(c, 124 + a, 77 + Math.abs(a) / 2, 2, 12, '#a5423e');
  blob(c, 124, 103, 10, 17, '#c9bd98');
  for (let y = 90; y < 120; y++) rect(c, 130, y, Math.max(0, 4 - Math.abs(y - 104) / 5), 1, '#9b8f74');
  for (const x of [116, 126]) {
    rect(c, x, 99, 7, 5, '#1d1a22');
    rect(c, x + 1, 100, 5, 3, '#efe6c2');
  }
  rect(c, 124, 104, 1, 6, '#9b8f74');
  rect(c, 119, 113, 11, 1, '#5c1f26');
  for (let x = 120; x < 130; x += 2) rect(c, x, 112, 1, 3, '#5c1f26');
  for (const [x, h] of [[117, 11], [121, 6], [128, 15], [131, 8]] as const) rect(c, x, 104, 1, h, '#1d1a22');
  text(c, 'PRAGA', 112, 129, '#d4638a');
  text(c, 'PRAGA', 111, 128, '#f0c552');
  for (const x of [113, 119, 126, 134]) rect(c, x, 138, 1, 2 + r() * 6, '#2d5c5a');
  const extra = [80, 96, 112].map((y) => ({ x: 145, y, w: 4, h: 8, order: r() }));
  for (const p of extra) rect(c, p.x - 1, p.y - 1, p.w + 2, p.h + 2, '#2b272a');
  panes.push(...extra);
};

const zoo = (c: Ctx): void => {
  // Giraffe, looking over the fence.
  rect(c, 177, 120, 4, 26, '#b48a42');
  rect(c, 172, 116, 8, 5, '#b48a42');
  rect(c, 171, 118, 2, 3, '#8f6b36');
  rect(c, 176, 113, 1, 3, '#6d4c2c');
  rect(c, 178, 113, 1, 3, '#6d4c2c');
  rect(c, 180, 115, 2, 1, '#b48a42');
  rect(c, 175, 117, 1, 1, '#100d12');
  for (const [x, y] of [[178, 123], [180, 127], [177, 130], [179, 134], [177, 138], [180, 141]] as const) rect(c, x, y, 2, 2, '#6d4423');
  // Bear on its rock.
  blob(c, 165, 150, 8, 4, '#77716a');
  blob(c, 165, 144, 4, 4, '#6b4630');
  blob(c, 162, 139, 2, 2, '#6b4630');
  rect(c, 160, 137, 1, 1, '#6b4630');
  rect(c, 164, 137, 1, 1, '#6b4630');
  rect(c, 161, 139, 1, 1, '#d8c070');
  // Fence and gate.
  rect(c, 154, 146, 32, 1, '#15161c');
  for (let x = 154; x < 186; x += 3) rect(c, x, 143, 1, 11, '#15161c');
  rect(c, 152, 126, 2, 28, '#28302d');
  rect(c, 169, 126, 2, 28, '#28302d');
  rect(c, 151, 122, 21, 9, '#1c3a30');
  rect(c, 151, 122, 21, 1, '#47705c');
  text(c, 'ZOO', 156, 124, '#e0cb7c');
};

const bazaar = (c: Ctx): void => {
  rect(c, 64, 128, 1, 26, '#1b181c');
  rect(c, 107, 128, 1, 26, '#1b181c');
  rect(c, 62, 112, 47, 18, '#26201f');
  rect(c, 62, 112, 47, 1, '#6c5636');
  rect(c, 62, 129, 47, 1, '#6c5636');
  text(c, 'BAZAR', 76, 114, '#d9b860');
  text(c, 'RÓŻYCKIEGO', 66, 123, '#d9b860');
  rect(c, 65, 130, 42, 24, '#1a161a');
  for (const [x, w, a, b] of [[65, 13, '#7a2f2d', '#b6a582'], [80, 13, '#2f5546', '#b6a582'], [95, 13, '#7a5a2a', '#b6a582']] as const) {
    for (let i = 0; i < w; i++) rect(c, x + i, 135 + (i === 0 || i === w - 1 ? 1 : 0), 1, 5, i % 4 < 2 ? a : b);
    rect(c, x, 147, w, 7, '#4a3827');
    rect(c, x, 147, w, 1, '#785b38');
  }
  // Boots, hot dumplings, and things that fell off a lorry.
  for (const x of [67, 70, 74]) rect(c, x, 144, 2, 3, '#584038');
  rect(c, 83, 143, 6, 4, '#8b8d8b');
  rect(c, 82, 143, 8, 1, '#b7b8ae');
  for (const [x, k] of [[97, '#a5423e'], [100, '#4b7a86'], [103, '#c2a04c']] as const) rect(c, x, 144, 2, 3, k);
  text(c, 'PYZY', 79, 149, '#e6d9a8');
};

const street = (c: Ctx): void => {
  const r = seeded(9);
  rect(c, 0, STREET, SIZE, 46, '#26242a');
  rect(c, 0, STREET, SIZE, 3, '#3d3937');
  rect(c, 0, STREET + 3, SIZE, 1, '#17161b');
  for (let y = STREET + 5; y < SIZE; y += 2) for (let x = (y % 4) * 1; x < SIZE; x += 4) if (r() < 0.55) rect(c, x, y, 3, 1, '#302d33');
  rect(c, 0, 163, SIZE, 1, '#565049');
  rect(c, 0, 170, SIZE, 1, '#565049');
};

const lamp = (c: Ctx): void => {
  rect(c, 57, 106, 1, 50, '#121116');
  rect(c, 56, 152, 3, 4, '#121116');
  rect(c, 57, 106, 6, 1, '#121116');
  rect(c, 60, 107, 4, 2, '#f1cf70');
};

export const buildTown = (): Town => {
  const sky = layer(SIZE, SIZE);
  const town = layer(SIZE, SIZE);
  const panes: Pane[] = [];
  drawSky(sky);
  domes(town);
  cathedral(town);
  tenement(town, panes);
  mural(town, panes);
  zoo(town);
  bazaar(town);
  street(town);
  lamp(town);
  // For each column, the highest thing that snow can lie on.
  const alpha = town.getImageData(0, 0, SIZE, SIZE).data;
  const skyline = Array.from({ length: SIZE }, (_, x) => {
    let y = 0;
    while (y < STREET && alpha[(y * SIZE + x) * 4 + 3] === 0) y++;
    return y;
  });
  return { sky, town, panes, skyline };
};
