import { blob, layer, rect, seeded, text, type Ctx } from './pixels';
import { Snow } from './snow';
import { Sound } from './sound';
import { buildTown, SIZE } from './town';
import './style.css';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');
app.innerHTML = `
  <canvas tabindex="0" role="button" aria-label="Snow globe of Praga Północ. Press space to shake it."></canvas>
  <p class="hint" aria-live="polite">drag the globe to shake it, or tap it</p>
  <div class="buttons">
    <button type="button" class="sound" aria-pressed="false">sound: on</button>
    <button type="button" class="motion" hidden>shake with the phone</button>
  </div>`;
const pick = <T extends Element>(selector: string): T => {
  const found = app.querySelector<T>(selector);
  if (found === null) throw new Error(`Missing ${selector}`);
  return found;
};
const canvas = pick<HTMLCanvasElement>('canvas');
const hint = pick<HTMLElement>('.hint');
const soundButton = pick<HTMLButtonElement>('.sound');
const motionButton = pick<HTMLButtonElement>('.motion');
const screenContext = canvas.getContext('2d');
if (screenContext === null) throw new Error('This browser has no 2D canvas');
const screen: Ctx = screenContext;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const { sky, town, panes, skyline } = buildTown();
const snow = new Snow(skyline);
const sound = new Sound();
const ball = layer(SIZE, SIZE);
const mask = layer(SIZE, SIZE);
blob(mask, 100, 100, 99, 99, '#000');

// The finale, in seconds after the last flake has landed.
const SIREN_FROM = 1;
const ARRIVE = 8;
const LEAVE = 14;
const OVER = 18;

let W = 0;
let H = 0;
let scale = 1;
let room = layer(1, 1);
let shakes = 0;
let finale = -1;
let sirenOn = false;
let now = 0;
const offset = { x: 0, y: 0 };
const aim = { x: 0, y: 0 };
const look = { x: 0, y: 0 };
let dragFrom: { x: number; y: number; far: boolean } | null = null;
let wobble = 0;

// ---- The room ----

const drawRoom = (): void => {
  room = layer(W, H);
  const r = seeded(4);
  const table = Math.round(H / 2) + 84;
  rect(room, 0, 0, W, H, '#15131a');
  for (let x = Math.floor(W / 2) % 16; x < W; x += 16) {
    rect(room, x, 0, 1, table, '#1b1820');
    for (let y = 6; y < table; y += 14) {
      rect(room, x + 7, y, 3, 1, '#201c25');
      rect(room, x + 8, y - 1, 1, 3, '#201c25');
    }
  }
  rect(room, 0, table, W, H - table, '#2a1c19');
  rect(room, 0, table, W, 1, '#46302a');
  for (let y = table + 6; y < H; y += 9) rect(room, 0, y, W, 1, '#1d1413');
  for (let i = 0; i < W / 2; i++) rect(room, r() * W, table + 2 + r() * (H - table), 3 + r() * 12, 1, '#33231e');
};

const resize = (): void => {
  const dpr = devicePixelRatio || 1;
  const w = innerWidth * dpr;
  const h = innerHeight * dpr;
  scale = Math.max(1, Math.floor(Math.min(w / 212, h / 244))) / dpr;
  W = Math.ceil(innerWidth / scale);
  H = Math.ceil(innerHeight / scale);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  drawRoom();
};

// ---- Shaking ----

const reversals: number[] = [];
let lastReversal = -10;
let shaking = false;

const beginShake = (): void => {
  lastReversal = now;
  if (shaking) return;
  shaking = true;
  if (finale < 0) shakes++;
  sound.shake(shakes);
  snow.stir(0.9);
  hint.textContent = finale >= 0 ? 'too late' : (['once', 'twice', 'now let it fall'][Math.min(shakes, 3) - 1] ?? '');
};

/** One change of direction. Three quick ones make a shake, a short rest ends it. */
const reversal = (): void => {
  reversals.push(now);
  while (reversals.length > 0 && now - (reversals[0] ?? now) > 0.9) reversals.shift();
  if (shaking) {
    lastReversal = now;
    snow.stir(0.12);
  } else if (reversals.length >= 3) beginShake();
};

const autoShake = (): void => {
  sound.start();
  if (wobble > 0 || shaking) return;
  wobble = 0.9;
  beginShake();
};

const turn = { x: { dir: 0, peak: 0 }, y: { dir: 0, peak: 0 } };
const track = (axis: 'x' | 'y', value: number): void => {
  const t = turn[axis];
  const moved = value - t.peak;
  if (t.dir === 0 ? Math.abs(moved) > 5 : moved * t.dir > 0) {
    t.dir = Math.sign(moved);
    t.peak = value;
  } else if (t.dir !== 0 && Math.abs(moved) > 5) {
    t.dir = Math.sign(moved);
    t.peak = value;
    reversal();
  }
};

canvas.addEventListener('pointerdown', (e) => {
  sound.start();
  const x = e.clientX / scale;
  const y = e.clientY / scale;
  if (Math.hypot(x - W / 2, y - (H / 2 - 12)) > 112) return;
  dragFrom = { x, y, far: false };
  turn.x = { dir: 0, peak: 0 };
  turn.y = { dir: 0, peak: 0 };
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('held');
});
canvas.addEventListener('pointermove', (e) => {
  const x = e.clientX / scale;
  const y = e.clientY / scale;
  look.x = Math.max(-1, Math.min(1, (x - W / 2 - 24) / 50));
  look.y = Math.max(-1, Math.min(1, (y - H / 2 + 12) / 50));
  if (dragFrom === null) return;
  aim.x = x - dragFrom.x;
  aim.y = y - dragFrom.y;
  if (Math.hypot(aim.x, aim.y) > 4) dragFrom.far = true;
  track('x', aim.x);
  track('y', aim.y);
});
const release = (tap: boolean): void => {
  if (dragFrom !== null && tap && !dragFrom.far) autoShake();
  dragFrom = null;
  aim.x = 0;
  aim.y = 0;
  canvas.classList.remove('held');
};
canvas.addEventListener('pointerup', () => release(true));
canvas.addEventListener('pointercancel', () => release(false));
canvas.addEventListener('keydown', (e) => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  e.preventDefault();
  if (!e.repeat) autoShake();
});

let lastJolt = 0;
const onMotion = (e: DeviceMotionEvent): void => {
  const a = e.acceleration;
  if (!a || Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) < 13 || now - lastJolt < 0.09) return;
  lastJolt = now;
  reversal();
};
type AskingMotion = { requestPermission?: () => Promise<string> };
const ask = typeof DeviceMotionEvent === 'undefined' ? undefined : (DeviceMotionEvent as unknown as AskingMotion).requestPermission;
if (ask === undefined) addEventListener('devicemotion', onMotion);
else {
  motionButton.hidden = !matchMedia('(pointer: coarse)').matches;
  motionButton.addEventListener('click', () => {
    sound.start();
    ask.call(DeviceMotionEvent).then(
      (answer) => {
        if (answer === 'granted') addEventListener('devicemotion', onMotion);
        motionButton.hidden = true;
      },
      () => { motionButton.hidden = true; },
    );
  });
}
soundButton.addEventListener('click', () => {
  sound.start();
  const muted = sound.toggle();
  soundButton.textContent = `sound: ${muted ? 'off' : 'on'}`;
  soundButton.setAttribute('aria-pressed', String(muted));
});

// ---- The police ----

/** How strong the lights are overall, 0 to 1. */
const presence = (): number => {
  if (finale < SIREN_FROM) return 0;
  if (finale < ARRIVE) return ((finale - SIREN_FROM) / (ARRIVE - SIREN_FROM)) ** 1.6;
  return finale < LEAVE ? 1 : Math.max(0, 1 - (finale - LEAVE) / (OVER - LEAVE));
};

/** Left and right take turns, slowly enough (about one flash a second each) to be safe to look at. */
const beacon = (side: 0 | 1): number => {
  const wave = Math.sin(now * Math.PI * 2 * (calm.matches ? 0.35 : 1.1) + side * Math.PI);
  return calm.matches ? 0.25 + 0.2 * wave : Math.max(0, wave) ** 0.6;
};

const smooth = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

const car = (c: Ctx, x: number, y: number, facing: 1 | -1, lit: number): void => {
  const part = (px: number, py: number, w: number, h: number, color: string): void =>
    rect(c, facing === 1 ? x + px : x + 30 - px - w, y + py, w, h, color);
  part(1, 6, 28, 6, '#b9bdc2');
  part(6, 1, 16, 5, '#b9bdc2');
  part(8, 2, 6, 4, '#1b2330');
  part(15, 2, 6, 4, '#1b2330');
  part(1, 8, 28, 2, '#2456a8');
  part(1, 12, 28, 1, '#31343b');
  for (const wx of [5, 21]) {
    part(wx, 10, 5, 5, '#0d0d11');
    part(wx + 2, 12, 1, 1, '#7c7f86');
  }
  part(28, 7, 2, 2, '#fff2b8');
  part(0, 7, 1, 2, '#b02a2a');
  part(10, -1, 8, 2, lit > 0.3 ? '#8fc4ff' : '#173a78');
};

const glow = (c: Ctx, x: number, y: number, radius: number, rgb: string, alpha: number): void => {
  if (alpha <= 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  // Hard steps instead of a smooth fade, to stay pixel art.
  for (let i = 0; i < 5; i++) {
    const a = `rgba(${rgb},${(alpha * (1 - i / 5) ** 1.5).toFixed(3)})`;
    g.addColorStop(i / 5, a);
    g.addColorStop((i + 1) / 5, a);
  }
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  c.globalCompositeOperation = 'source-over';
};

// ---- Inside the glass ----

/** Somebody stands in the street. Nobody sees them walk. */
const STANDS = [[60, 157], [137, 158], [103, 161], [84, 166]] as const;
const drawFigure = (c: Ctx): void => {
  if (finale >= ARRIVE - 2) return;
  const [x, y] = STANDS[Math.min(shakes, 3)] ?? STANDS[0];
  rect(c, x, y - 10, 3, 3, '#07060a');
  rect(c, x - 1, y - 7, 5, 5, '#07060a');
  rect(c, x, y - 2, 1, 3, '#07060a');
  rect(c, x + 2, y - 2, 1, 3, '#07060a');
  if (shakes >= 3) {
    rect(c, x, y - 9, 1, 1, '#e8d98a');
    rect(c, x + 2, y - 9, 1, 1, '#e8d98a');
  }
};

const drawBall = (): void => {
  const c = ball;
  const power = presence();
  const left = beacon(0) * power;
  const right = beacon(1) * power;
  c.globalCompositeOperation = 'source-over';
  c.drawImage(sky.canvas, 0, 0);
  for (let i = 0; i < 7; i++) {
    const rise = (now * 2.5 + i * 5) % 35;
    blob(c, Math.round(56 + rise * 0.5 + Math.sin(now * 0.5 + i)), Math.round(57 - rise), 1 + Math.floor(rise / 10), 1 + Math.floor(rise / 14), '#2a262d');
  }
  c.drawImage(town.canvas, 0, 0);

  // Different windows are lit after every shake. In the finale they go dark one by one.
  panes.forEach((p, i) => {
    const on = (p.order * 7 + shakes * 0.37 + i * 0.13) % 1 < 0.42 && !(finale >= 0 && p.order < finale / 4);
    rect(c, p.x, p.y, p.w, p.h, on ? '#d9a441' : '#14131b');
    if (on && i % 4 === shakes % 4) {
      rect(c, p.x + 1, p.y + 3, 2, 2, '#1a1216');
      rect(c, p.x, p.y + 5, 4, p.h - 5, '#1a1216');
    }
    rect(c, p.x, p.y + 3, p.w, 1, on ? '#8d6a30' : '#26242b');
  });
  // The painted eyes follow you, and the police.
  const gaze = power > 0.05 ? { x: left > right ? -1 : 1, y: 1 } : look;
  for (const x of [118, 128]) rect(c, x + Math.round(gaze.x * 1.5), 100 + (gaze.y > 0.2 ? 1 : 0), 2, 2, '#7a0f18');
  rect(c, 48, 143, 1, 1, Math.sin(now * 9) + Math.sin(now * 5.3) > -0.6 ? '#ff7a4a' : '#a3382c');
  glow(c, 48, 143, 8, '190,70,30', 0.22);
  for (let i = 0; i < 4; i++) {
    const rise = (now * 5 + i * 3) % 12;
    rect(c, 85 + Math.sin(now * 2 + i * 2) * 1.5, 142 - rise, 1, 1, '#8f897c');
  }
  // String of bulbs over the stalls.
  for (let x = 66; x < 107; x += 5) rect(c, x, 132 + ((x - 66) % 2), 1, 1, (Math.floor(now * 3) + x) % 23 === 0 ? '#5a4526' : '#ffd977');
  glow(c, 86, 138, 26, '150,100,30', 0.2);

  const flicker = Math.sin(now * 1.7) + Math.sin(now * 23) > 1.75 ? 0.3 : 1;
  glow(c, 62, 109, 14, '230,180,70', 0.4 * flicker);
  glow(c, 62, 154, 24, '190,140,50', 0.28 * flicker);

  snow.draw(c, true);
  drawFigure(c);
  if (finale > ARRIVE - 3) {
    const enter = smooth((finale - ARRIVE + 3) / 3);
    const exit = smooth((finale - LEAVE) / 3) * 160;
    car(c, Math.round(-30 + enter * 78 + exit), 152, 1, left);
    car(c, Math.round(200 - enter * 84 - exit), 160, -1, right);
    const lampLeft = -16 + enter * 78 + exit;
    const lampRight = 216 - enter * 84 - exit;
    glow(c, lampLeft, 151, 70, '30,80,255', left * 0.8);
    glow(c, lampRight, 159, 70, '30,80,255', right * 0.8);
  }
  glow(c, 0, 140, 130, '20,60,230', left * 0.55);
  glow(c, 200, 140, 130, '20,60,230', right * 0.55);
  snow.draw(c, false);

  // Glass: darker towards the rim, with two reflections.
  c.globalCompositeOperation = 'source-atop';
  const rim = c.createRadialGradient(100, 100, 74, 100, 100, 100);
  for (const [at, a] of [[0, 0], [0.4, 0], [0.4, 0.12], [0.7, 0.12], [0.7, 0.28], [0.9, 0.28], [0.9, 0.5], [1, 0.5]] as const) {
    rim.addColorStop(at, `rgba(10,12,22,${a})`);
  }
  c.fillStyle = rim;
  c.fillRect(0, 0, SIZE, SIZE);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(mask.canvas, 0, 0);
  c.globalCompositeOperation = 'source-over';
  const arc = (radius: number, from: number, to: number, size: number, color: string): void => {
    for (let a = from; a < to; a += 0.008) rect(c, 100 + Math.cos(a) * radius - size / 2, 100 + Math.sin(a) * radius - size / 2, size, size, color);
  };
  arc(98.5, 0, Math.PI * 2, 1, '#59616d');
  arc(98.5, 3.3, 5.2, 1, '#b4bbb9');
  arc(88, 3.55, 4.15, 3, 'rgba(226,232,220,0.16)');
  arc(88, 4.25, 4.35, 3, 'rgba(226,232,220,0.16)');
  arc(91, 0.35, 0.75, 2, 'rgba(226,232,220,0.05)');
};

// ---- The whole picture ----

const drawBase = (x: number, y: number): void => {
  for (let i = 0; i < 34; i++) {
    const half = i < 4 ? 69 : i < 27 ? 70 + Math.floor((i - 4) / 3) : 82;
    const color = i === 0 || i === 27 ? '#6d4534' : i < 4 ? '#4a2d25' : i < 27 ? '#38211d' : '#432822';
    rect(screen, x - half, y + i, half * 2, 1, color);
    rect(screen, x + half - 10, y + i, 10, 1, '#241514');
  }
  rect(screen, x - 31, y + 6, 62, 18, '#7d6431');
  rect(screen, x - 30, y + 7, 60, 16, '#a88a48');
  text(screen, 'PRAGA PÓŁNOC', x - 23, y + 10, '#2d2114');
  for (let i = 0; i < 3; i++) rect(screen, x - 8 + i * 7, y + 18, 3, 3, i < shakes ? '#fff6cf' : '#5c4824');
};

/** Light from the street, through the blinds, across the wall. */
const drawBlinds = (side: 0 | 1, strength: number): void => {
  if (strength < 0.02) return;
  const drift = finale * 5;
  const width = Math.max(60, W * 0.3);
  const start = side === 0 ? W * 0.04 + drift : W * 0.96 - width - drift;
  const table = Math.round(H / 2) + 84;
  screen.fillStyle = `rgba(40,90,255,${(strength * 0.3).toFixed(3)})`;
  for (let i = 0; i < 12; i++) {
    for (let x = 0; x < width; x += 4) {
      const y = Math.round(H / 2 - 100 + i * 12 + (side === 0 ? x : width - x) * 0.25);
      if (y < table - 6) screen.fillRect(Math.round(start + x), y, 4, 6);
    }
  }
};

const draw = (): void => {
  const power = presence();
  const left = beacon(0) * power;
  const right = beacon(1) * power;
  const jolt = wobble > 0 ? Math.sin(wobble * 30) * 11 * Math.min(1, wobble * 2) * (calm.matches ? 0.2 : 1) : 0;
  const x = Math.round(W / 2 + offset.x + jolt);
  const y = Math.round(H / 2 - 12 + offset.y);
  screen.drawImage(room.canvas, 0, 0);
  drawBlinds(0, left);
  drawBlinds(1, right);
  glow(screen, 0, H / 2, Math.max(W * 0.45, 120), '20,50,190', left * 0.4);
  glow(screen, W, H / 2, Math.max(W * 0.45, 120), '20,50,190', right * 0.4);
  // Shadow on the table, smaller when the globe is lifted.
  const lift = Math.max(0, -offset.y) / 4;
  screen.globalAlpha = 0.5;
  blob(screen, x, Math.round(H / 2) + 97, Math.max(20, Math.round(90 - lift)), 6, '#080609');
  screen.globalAlpha = 1;
  glow(screen, x, y, 150, '70,50,18', 0.35);
  drawBall();
  screen.drawImage(ball.canvas, x - 100, y - 100);
  drawBase(x, y + 74);
};

const step = (dt: number): void => {
  now += dt;
  wobble = Math.max(0, wobble - dt);
  const reach = Math.min(W, H) * 0.22;
  const far = Math.max(1, Math.hypot(aim.x, aim.y) / reach);
  const follow = 1 - Math.exp(-dt * (dragFrom ? 24 : 9));
  const dx = (aim.x / far - offset.x) * follow;
  const dy = (aim.y / far - offset.y) * follow;
  offset.x += dx;
  offset.y += dy;
  if (dragFrom) snow.push(dx, dy);
  if (shaking && now - lastReversal > 0.5) {
    shaking = false;
    reversals.length = 0;
  }
  snow.step(dt);

  if (finale < 0 && shakes >= 3 && !shaking && snow.settled) {
    finale = 0;
    hint.textContent = '';
  }
  if (finale < 0) return;
  finale += dt;
  if (!sirenOn && finale >= SIREN_FROM) {
    sirenOn = true;
    sound.sirens(ARRIVE - SIREN_FROM);
  }
  if (finale >= OVER) {
    finale = -1;
    sirenOn = false;
    shakes = 0;
    hint.textContent = 'you saw nothing. shake it again';
  }
};

let before = performance.now();
const frame = (time: number): void => {
  step(Math.min(0.05, Math.max(0, (time - before) / 1000)));
  before = time;
  draw();
  requestAnimationFrame(frame);
};
addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
