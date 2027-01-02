// La pelota que baja sola la escalera: física en el plano x-y contra el perfil real de los peldaños (huella, contrahuella
// y rellanos). Bota perdiendo energía, roza, y en el rellano rueda hasta pararse. Devuelve el centro cada STEP segundos.
import * as L from './layout.mjs';

export const STEP = 1 / 30, RADIUS = 0.085;
const G = 9.8, BOUNCE = 0.55, GRIP = 0.04, ROLL = 0.8, DRAG = 0.03, VMAX = 3.0, LIFT = 0.005; // restitución, pérdida tangencial por golpe, frenado al rodar (m/s2)

export function ballPath() {
  const w = L.WALK.slice(L.WALK.indexOf(L.at('escalera')), L.WALK.indexOf(L.at('cima')) + 1);
  // Perfil de abajo arriba: rellano de abajo y dos tramos de 40 peldaños
  const pts = [[w[1][0], w[2][1] + LIFT]];
  for (const i of [2, 4]) { const a = w[i], b = w[i + 1], run = (b[0] - a[0]) / 40, rise = (b[1] - a[1]) / 40; pts.push([a[0], a[1] + LIFT]); for (let j = 0; j < 40; j++) pts.push([a[0] + j * run, a[1] + (j + 1) * rise + LIFT], [a[0] + (j + 1) * run, a[1] + (j + 1) * rise + LIFT]); }
  pts.push([w[5][0] + 2, w[5][1] + LIFT]);
  const touch = (x, y) => { let best = null; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; if (Math.min(ax, bx) > x + RADIUS || Math.max(ax, bx) < x - RADIUS) continue; const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py); if (d < RADIUS && (!best || d < best.d)) best = { d, nx: (x - px) / (d || 1), ny: (y - py) / (d || 1) }; } return best; };
  const dt = 1 / 1200, out = []; let x = w[5][0] - 0.5, y = w[5][1] + RADIUS + LIFT + 0.002, vx = -1.0, vy = 0, n = 0;
  while (n * dt < 20) {
    if (n % Math.round(STEP / dt) === 0) out.push([x, y]);
    vy -= G * dt; const air = 1 - DRAG * Math.hypot(vx, vy) * dt; vx *= air; vy *= air; if (vx < -VMAX) vx = -VMAX; x += vx * dt; y += vy * dt; n++;
    const c = touch(x, y);
    if (c) {
      x += c.nx * (RADIUS - c.d); y += c.ny * (RADIUS - c.d);
      const vn = vx * c.nx + vy * c.ny;
      if (vn < 0) {
        const tx = vx - vn * c.nx, ty = vy - vn * c.ny, hit = vn < -0.35, e = hit ? BOUNCE : 0, keep = hit ? 1 - GRIP : 1;
        vx = tx * keep - e * vn * c.nx; vy = ty * keep - e * vn * c.ny;
        if (!hit) { const s = Math.hypot(vx, vy), k = s > 0 ? Math.max(0, s - ROLL * dt) / s : 0; vx *= k; vy *= k; }
        if (Math.hypot(vx, vy) < 0.04 && c.ny > 0.99) break;
      }
    }
  }
  out.push([x, y]);
  return out;
}
