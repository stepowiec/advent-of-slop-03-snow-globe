// The flakes: stirred by shaking, carried by the swirling water, settling on roofs and on the street.
import { SIZE, STREET } from './town';

const COUNT = 1500;
const C = SIZE / 2;
const R = 97;
const COLORS = ['#f5ebbd', '#eedfa2', '#faf4d6', '#e0d08e'];

interface Flake { x: number; y: number; vx: number; vy: number; fall: number; floor: number; roof: boolean; down: boolean; carried: boolean; gone: boolean; color: string }

export class Snow {
  private flakes: Flake[] = [];
  private pile: number[] = new Array<number>(SIZE).fill(0);
  private swirl = 0;
  private energy = 0;
  private time = 0;
  private readonly skyline: number[];

  constructor(skyline: number[]) {
    this.skyline = skyline;
    for (let i = 0; i < COUNT; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * R;
      this.flakes.push({
        x: C + Math.cos(a) * d, y: Math.min(C + Math.sin(a) * d, STREET), vx: 0, vy: 0,
        fall: 9 + Math.random() * 9, floor: this.depth(), roof: Math.random() < 0.5, down: false, carried: false, gone: false,
        color: COLORS[i % COLORS.length] ?? '#f5ebbd',
      });
    }
  }

  private depth(): number {
    return STREET + Math.floor(Math.random() * 22);
  }

  /** Lifts everything that lies and sets the water spinning. */
  stir(strength: number): void {
    this.energy = Math.min(1, this.energy + strength);
    this.swirl += (Math.random() < 0.5 ? -1 : 1) * strength * 1.6;
    this.pile.fill(0);
    for (const f of this.flakes) {
      if (f.gone || f.carried) continue;
      if (f.down) {
        f.vy = -(40 + Math.random() * 150) * strength;
        f.vx = (Math.random() - 0.5) * 160 * strength;
        f.floor = this.depth();
        f.roof = Math.random() < 0.5;
      }
      f.down = false;
    }
  }

  /** The glass moved, the water lags behind. */
  push(dx: number, dy: number): void {
    for (const f of this.flakes) {
      if (f.down) continue;
      f.vx -= dx * 3;
      f.vy -= dy * 3;
    }
  }

  /** The blade moved from one x to another: what lay on the street there now rides in front of it. */
  plough(from: number, to: number): void {
    for (const f of this.flakes) {
      if (f.gone) continue;
      if (!f.carried && f.down && f.y >= STREET && f.x >= from - 2 && f.x <= to) {
        f.carried = true;
        f.y = 173 - Math.floor(Math.random() ** 2 * 16);
      }
      if (!f.carried) continue;
      f.x = to + Math.random() * (2 + (f.y - 156) * 0.5);
      if (to > SIZE) f.gone = true;
    }
  }

  /** A fresh delivery, from the top. */
  refill(): void {
    for (const f of this.flakes) {
      if (!f.gone && !f.carried) continue;
      const a = Math.PI * (1.15 + Math.random() * 0.7);
      const d = R * (0.5 + Math.random() * 0.5);
      f.x = C + Math.cos(a) * d;
      f.y = C + Math.sin(a) * d;
      f.vx = 0;
      f.vy = 0;
      f.floor = this.depth();
      f.roof = Math.random() < 0.5;
      f.down = false;
      f.carried = false;
      f.gone = false;
    }
  }

  get settled(): boolean {
    return this.energy < 0.05 && this.flakes.every((f) => f.down || f.gone);
  }

  /** `rush`: the last fall, which should not keep anybody waiting. */
  step(dt: number, rush: boolean): void {
    this.time += dt;
    this.energy *= Math.exp(-dt * (rush ? 1.8 : 0.75));
    this.swirl *= Math.exp(-dt * (rush ? 1.8 : 0.6));
    const drag = 1 - Math.exp(-dt * 3);
    for (const f of this.flakes) {
      if (f.down) continue;
      const rx = f.x - C;
      const ry = f.y - C;
      const gust = 5 + this.energy * 75;
      const wx = -ry * this.swirl + Math.sin(f.y * 0.06 + this.time * 1.3 + f.fall) * gust;
      const wy = rx * this.swirl + Math.cos(f.x * 0.07 - this.time * 1.1 + f.fall) * this.energy * 75;
      f.vx += (wx - f.vx) * drag;
      f.vy += (wy + f.fall * (rush ? 3.4 : 1) * (1 - this.energy * 0.6) - f.vy) * drag;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      const ox = f.x - C;
      const oy = f.y - C;
      const d = Math.hypot(ox, oy);
      if (d > R) {
        f.x = C + (ox / d) * R;
        f.y = C + (oy / d) * R;
        // Against the lower glass there is nowhere left to slide.
        if (f.y > STREET && this.energy < 0.3) f.down = true;
      }
      if (this.energy < 0.45) this.land(f);
    }
  }

  private land(f: Flake): void {
    const x = Math.max(1, Math.min(SIZE - 2, Math.round(f.x)));
    if (f.roof) {
      const height = (i: number): number => (this.skyline[i] ?? STREET) - (this.pile[i] ?? 0);
      const top = height(x);
      if (f.y < top - 1) return;
      const steep = Math.max(height(x - 1), height(x + 1)) - top > 2;
      // Missed the roof, or it is too steep or too full: carry on down in front of the houses.
      if (f.y > top + 3 || (this.pile[x] ?? 0) >= (steep ? 2 : 4)) {
        f.roof = false;
        return;
      }
      f.x = x;
      f.y = top - 1;
      this.pile[x] = (this.pile[x] ?? 0) + 1;
      f.down = true;
    } else if (f.y >= f.floor) {
      f.y = f.floor;
      f.down = true;
    }
  }

  draw(c: CanvasRenderingContext2D, lying: boolean): void {
    for (const f of this.flakes) {
      if (f.gone || f.down !== lying) continue;
      c.fillStyle = f.color;
      c.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
    }
  }
}
