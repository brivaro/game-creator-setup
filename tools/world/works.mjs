// Debajo del tablero: las obras con sus lonas, la escalera de servicio, la pasarela colgada y el cuarto del guarda.
// Coordenadas: x del mundo a lo largo del puente, lateral (+ al sur, hacia el mirador) y altura sobre la calzada.
import { T, RY, RX, RZ, chain, xf, lerp, rng } from './lib.mjs';
import * as K from './kit.mjs';
import * as C from './clutter.mjs';

// Rótulos: trazos rectos en una caja de 10 × 10, de izquierda a derecha.
const STROKES = {
  工: [[2, 8.4, 8, 8.4], [5, 8.4, 5, 1.4], [0.6, 1.4, 9.4, 1.4]],
  事: [[1, 9, 9, 9], [2.6, 7.9, 7.4, 7.9, 7.4, 6.6, 2.6, 6.6, 2.6, 7.9], [2.2, 5.3, 7.8, 5.3, 7.8, 2.1], [1.4, 3.7, 8.6, 3.7], [2.2, 2.1, 7.8, 2.1], [5, 10, 5, 0.3, 3.8, 0.9]],
  中: [[1.5, 7.4, 8.5, 7.4, 8.5, 3.6, 1.5, 3.6, 1.5, 7.4], [5, 9.8, 5, 0.2]],
  立: [[5, 9.8, 5, 8.2], [1.8, 7.9, 8.2, 7.9], [3, 6.6, 3.9, 2.4], [7, 6.6, 5.9, 2.4], [0.6, 1.2, 9.4, 1.2]],
  入: [[3.8, 9.4, 5.4, 8, 5.4, 6, 4, 3, 0.7, 0.6], [5.4, 6, 6.9, 3, 9.4, 0.6]],
  禁: [[0.6, 8.4, 4.4, 8.4], [2.5, 9.9, 2.5, 5.6], [2.5, 8.2, 0.6, 6.2], [2.5, 8.2, 4.2, 6.6], [5.6, 8.4, 9.4, 8.4], [7.5, 9.9, 7.5, 5.6], [7.5, 8.2, 5.8, 6.2], [7.5, 8.2, 9.4, 6.6], [2.6, 4.6, 7.4, 4.6], [0.8, 3.1, 9.2, 3.1], [5, 3.1, 5, 0.2, 4, 0.7], [3, 2.1, 1.6, 0.4], [7, 2.1, 8.4, 0.4]],
  止: [[5, 9.4, 5, 0.9], [5, 5.6, 8.6, 5.6], [2, 6.2, 2, 0.9], [0.5, 0.9, 9.5, 0.9]],
  足: [[2.7, 9.5, 7.3, 9.5, 7.3, 7, 2.7, 7, 2.7, 9.5], [5, 7, 5, 1.2], [5, 4.6, 8, 4.6], [2.8, 5.2, 2.8, 2.4], [2.8, 3.6, 0.7, 0.4], [2.8, 2.6, 5, 0.8, 9.5, 0.5]],
  元: [[2.2, 8.6, 7.8, 8.6], [0.8, 5.9, 9.2, 5.9], [3.9, 5.9, 3.5, 3, 0.8, 0.4], [6.2, 5.9, 6.2, 1.3, 7.2, 0.6, 9.2, 0.9, 9.2, 2.7]],
  小: [[5, 9.6, 5, 0.6, 3.9, 1.1], [2.6, 6.6, 1.2, 3.4], [7.4, 6.6, 9, 3.4]],
  屋: [[1.4, 9.4, 8.8, 9.4, 8.8, 7.6, 1.4, 7.6], [1.4, 9.4, 1.4, 5, 0.3, 0.5], [2.8, 6.3, 8.6, 6.3], [5.6, 6.3, 3.4, 4.2, 8.2, 4.6], [5.7, 4.4, 5.7, 0.6], [3.4, 2.6, 8.2, 2.6], [2.4, 0.6, 9.4, 0.6]],
};
function word(k, mat, text, x, y, s, z = 0.002) {
  [...text].forEach((ch, i) => { const ox = x + (i - (text.length - 1) / 2) * s * 1.14 - s / 2, oy = y - s / 2, w = s * 0.085;
    for (const st of STROKES[ch]) for (let j = 0; j + 3 < st.length; j += 2) { const ax = ox + st[j] * s / 10, ay = oy + st[j + 1] * s / 10, bx = ox + st[j + 2] * s / 10, by = oy + st[j + 3] * s / 10; k.box(mat, (ax + bx) / 2, (ay + by) / 2, z, Math.hypot(bx - ax, by - ay) + w * 0.7, w, 0.003, { rz: Math.atan2(by - ay, bx - ax) * 57.2958 }); } });
}

export const W = {
  scaffold: [192, 216],                       // andamios
  gate: [204.6, 205.8], exit: [266.4, 267.8], // huecos en la baranda sur
  stairIn: [205.8, 210.0], stairOut: [262.2, 266.4],
  walk: [210.0, 262.2], room: [227.6, 234.4], door: [228.4, 229.35],
  floor: -2.9, top: 0.16, inner: 2.68, outer: 3.98, stairA: 3.45, stairB: 4.65,
  ticket: [262.3, 2.3], mid: 231,
};

// Marco del tablero en una x cualquiera: at(x, lateral, alto) y la matriz local (+x avanza, +z es el sur).
export function deck(q) {
  const seg = (x) => { let i = q.findIndex((p) => p[0] > x); if (i < 1) i = i ? q.length - 1 : 1; return i; };
  const ryOf = (i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)]; return Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.2958; };
  const base = (x) => { const i = seg(x), a = q[i - 1], b = q[i], t = (x - a[0]) / (b[0] - a[0]); return { p: [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], ry: lerp(ryOf(i - 1), ryOf(i), t) }; };
  const M = (x, lat = 0, h = 0) => { const f = base(x); return chain(T(f.p[0], f.p[1] + h, f.p[2]), RY(f.ry), T(0, 0, lat)); };
  const at = (x, lat = 0, h = 0) => xf(M(x, lat, h), [0, 0, 0]);
  const line = (x0, x1, lat, h, step = 2) => { const n = Math.max(1, Math.ceil((x1 - x0) / step)); return Array.from({ length: n + 1 }, (_, i) => at(lerp(x0, x1, i / n), lat, h)); };
  return { M, at, line, ry: (x) => base(x).ry };
}

// Parte una línea paralela al tablero, a ese lateral, dejando libres los huecos de las escaleras.
export function gaps(q, pts, lat) {
  const D = deck(q), out = [[]], holes = [W.gate, W.exit].map((h) => h.map((x) => D.at(x, lat)[0])), cut = (a, b, x) => { const t = (x - a[0]) / (b[0] - a[0]); return [x, lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  const inside = (x) => holes.some(([a, b]) => x > a && x < b);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[i - 1];
    if (a) for (const [h0, h1] of holes) { if (a[0] <= h0 && p[0] > h0) { out.at(-1).push(cut(a, p, h0)); out.push([]); } if (a[0] < h1 && p[0] >= h1) out.at(-1).push(cut(a, p, h1)); }
    if (!inside(p[0])) out.at(-1).push(p);
  }
  return out.filter((s) => s.length > 1);
}

// Cara inferior del tablero a un lateral dado: de ahí cuelga todo.
const under = (lat) => { const l = Math.abs(lat); return l >= 3.35 ? -0.35 : l >= 1.7 ? -0.75 + (l - 1.7) / 1.65 * 0.4 : -1.9 + Math.max(0, l - 1.3) / 0.4 * 1.15; };

export function works(k, q) {
  const D = deck(q);
  scaffold(k, D);
  stairs(k, D, W.stairIn, false);
  walkway(k, D);
  room(k, D);
  stairs(k, D, W.stairOut, true);
}

// Límite invisible entre dos puntos del tablero: dos caras verticales, que siguen la pendiente sin asomar fuera del tramo.
function wall(k, a, b, tall = 2.2) {
  const up = (p) => [p[0], p[1] + tall, p[2]];
  k.solidQuad('limite', a, b, up(b), up(a)); k.solidQuad('limite', b, a, up(a), up(b));
}
const limit = (k, D, x0, l0, x1, l1, h, tall) => wall(k, D.at(x0, l0, h), D.at(x1, l1, h), tall);
function floorStrip(k, surf, D, x0, x1, l0, l1, h) {
  const a = D.line(x0, x1, l0, h), b = D.line(x0, x1, l1, h);
  for (let i = 0; i < a.length - 1; i++) k.solidQuad(surf, a[i], b[i], b[i + 1], a[i + 1]);
}
const bar = (w, t) => [[-w, -t], [-w, 0], [w, 0], [w, -t]];

// -------------------------------------------------------------------------- andamios
function scaffold(k, D) {
  const r = rng(6119), [x0, x1] = W.scaffold, step = 2.4, n = Math.round((x1 - x0) / step), TUBE = 'steel', rope = 'rope';
  const tube = (a, b, rr = 0.028, m = TUBE) => k.tube(m, [a, b], rr, 7);
  const coupler = (p) => k.box('rust', p[0], p[1], p[2], 0.085, 0.085, 0.085);
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step;
    for (const s of [-1, 1]) {
      for (const l of [2.05, 2.95]) {
        const base = D.at(x, s * l, l > 2.5 ? 0 : -0.01);
        k.cyl(TUBE, base[0], base[1], base[2], 0.03, 0.03, 3.5, 8, { tint: [0.82, 0.8, 0.76] });
        k.box('wood_grey', base[0], base[1] + 0.02, base[2], 0.24, 0.05, 0.24, { ry: r.r(-20, 20) });
        k.box('rust', base[0], base[1] + 0.07, base[2], 0.11, 0.05, 0.11);
        k.at(D.M(x, s * l), () => k.solid('muro', 0, 1.7, 0, 0.09, 3.4, 0.09));
        for (const h of [2.94, 3.40]) coupler(D.at(x, s * l, h));
      }
      tube(D.at(x, s * 1.98, 2.94), D.at(x, s * 3.04, 2.94));
      if (i < n) {
        for (const l of [2.05, 2.95]) { tube(D.at(x, s * l, 2.94), D.at(x + step, s * l, 2.94)); tube(D.at(x, s * l, 3.40), D.at(x + step, s * l, 3.40), 0.022); }
        const gateBay = s > 0 && x < W.gate[1] + 0.4 && x + step > W.gate[0] - 0.4;
        if (!gateBay) { tube(D.at(x, s * 2.95, 1.12), D.at(x + step, s * 2.95, 1.12), 0.022); if (i % 2 === 0) tube(D.at(x, s * 2.97, 0.2), D.at(x + step, s * 2.97, 2.9), 0.02); }
        for (let j = 0; j < 3; j++) { const l = s * (2.18 + j * 0.31), dx = r.r(-0.07, 0.07); k.at(D.M(x + step / 2 + dx, l, 3.0), () => k.bbox('wood_grey', 0, r.r(-0.004, 0.006), 0, step + 0.1, 0.045, 0.285, 0.008, { tint: [r.r(0.78, 1.08), 0.92, 0.85], ry: r.r(-0.8, 0.8) })); }
        k.at(D.M(x + step / 2, s * 2.08, 3.1), () => k.box('wood', 0, 0, 0, step, 0.14, 0.035, { tint: [0.75, 0.68, 0.6] }));
      }
    }
    tube(D.at(x, -2.12, 3.40), D.at(x, 2.12, 3.40), 0.026);
  }
  // Toldo sobre la calzada: paños flojos, uno rajado y dos huecos por donde cae el sol
  const tarps = [['cloth_white', [0.52, 0.50, 0.44]], ['cloth_indigo', [1.5, 1.6, 1.5]], ['cloth_white', [0.44, 0.47, 0.46]], ['cloth_plain', [0.22, 0.34, 0.52]]];
  const panel = (mat, tint, xa, xb, la, lb, sag, top = 3.465) => K.sway(k, 0.55, () => {
    const nx = 5, nz = 6, p = (i, j) => { const u = i / nx, v = j / nz; return D.at(lerp(xa, xb, u), lerp(la, lb, v), top - sag * Math.sin(Math.PI * u) * (0.35 + 0.65 * Math.sin(Math.PI * v)) + (i && i < nx ? Math.sin(i * 5.1 + j * 2.3 + xa) * 0.02 : 0)); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const s = 0.86 + 0.14 * Math.sin(i * 2.7 + j * 1.9 + xa); k.quad(mat, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), { tint: tint.map((v) => v * s) }); }
  });
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step, [m, t] = tarps[(i * 3 + 1) % 4];
    if (i === 3) { panel(m, t, x, x + step, -2.1, 0.1, 0.20); panel(m, t, x, x + step * 0.7, 0.9, 2.1, 0.30); continue; }
    if (i === 7) { panel(m, t, x, x + step, -0.2, 2.1, 0.24); panel(m, t, x + 0.9, x + step, -2.1, -0.8, 0.2); continue; }
    panel(m, t, x + 0.025, x + step * (i % 3 === 2 ? 0.93 : 0.99), -2.14, 2.14, r.r(0.14, 0.30), i % 2 ? 3.49 : 3.46);
  }
  // Lonas de fachada: al norte casi cerradas, al sur abiertas a ratos; el bajo, deshilachado
  const curtain = (xa, xb, lat, mat, tint, low) => {
    K.sway(k, 2.6, () => {
      const nx = 5, ny = 5, p = (i, j) => { const u = i / nx, v = j / ny, hem = low + Math.sin(i * 3.7 + xa) * 0.16 + (i % 2) * 0.07; return D.at(lerp(xa, xb, u), lat + Math.sin(u * 9.4 + xa) * 0.05 * (0.3 + v), lerp(3.43, hem, v)); };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const s = 0.82 + 0.18 * Math.sin(i * 1.9 + xa * 3) - j * 0.015; k.quad(mat, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), { tint: tint.map((v) => v * s) }); }
    });
    for (const x of [xa + 0.06, xb - 0.06]) tube(D.at(x, Math.sign(lat) * 2.95, 3.44), D.at(x, lat, 3.38), 0.014, rope);
  };
  const north = [0, 1, 2, 3, 4, 5, 6, 7, 9], south = [0, 1, 2, 3, 6, 7, 8, 9];
  for (const i of north) { const [m, t] = tarps[i % 4]; curtain(x0 + i * step, x0 + (i + 1) * step - 0.08, -2.99, m, t, r.r(0.45, 1.25)); }
  for (const i of south) { const [m, t] = tarps[(i + 2) % 4]; curtain(x0 + i * step + 0.05, x0 + (i + 1) * step - (i === 3 ? 1.1 : 0.15), 2.99, m, t, i === 3 ? 1.9 : r.r(0.8, 1.7)); }
  // Jirones que cuelgan dentro, a la altura justa de rozar la cabeza sin rozarla
  for (const [x, l, w, low] of [[194.4, -1.2, 0.5, 2.25], [199.2, 0.75, 0.34, 2.12], [201.6, -0.35, 0.7, 2.3], [208.8, 1.15, 0.42, 2.18], [211.2, -0.9, 0.55, 2.22], [213.6, 0.3, 0.3, 2.35]]) {
    K.sway(k, 1.25, () => { for (let j = 0; j < 4; j++) { const p = (e, v) => D.at(x + 0.02 * Math.sin(v * 4 + x), l + e * w / 2 * (1 - v * 0.45), lerp(3.42, low, v)); k.quad('cloth_white', p(-1, j / 4), p(-1, (j + 1) / 4), p(1, (j + 1) / 4), p(1, j / 4), { tint: [0.46, 0.43, 0.37] }); } });
  }
  // Cuerdas con nudo y gancho, que el viento arrima al tubo
  for (const [x, l, low] of [[196.8, -1.86, 1.5], [199.2, 1.87, 1.25], [208.8, -1.84, 1.75], [213.6, 1.86, 1.4]]) {
    const pts = [D.at(x, l, 3.42), D.at(x + 0.03, l * 0.995, (3.4 + low) / 2), D.at(x, l, low)];
    k.tube(rope, pts, 0.012, 5); const e = pts[2]; k.sphere(rope, e[0], e[1] - 0.02, e[2], 0.035, 7);
    k.tube('rust', [[e[0], e[1] - 0.04, e[2]], [e[0], e[1] - 0.13, e[2]], [e[0] + 0.05, e[1] - 0.16, e[2]], [e[0] + 0.08, e[1] - 0.11, e[2]]], 0.011, 5);
  }
  for (const [x, l] of [[194.4, 2.05], [211.2, -2.05]]) k.tube(rope, Array.from({ length: 9 }, (_, i) => D.at(x + i * 0.3, l, 1.35 - 0.24 * Math.sin(Math.PI * i / 8))), 0.01, 5);
  // Bombillas de gancho
  for (const [x, l, lit] of [[197.9, -1.1, true], [206.4, 1.35, false], [212.4, -0.5, true]]) {
    tube(D.at(x, -2.12, 3.38), D.at(x, 2.12, 3.38), 0.014);
    k.at(D.M(x, l), () => {
      k.tube('dark', [[0, 3.40, 0], [0.03, 3.0, 0], [0, 2.66, 0]], 0.008, 5);
      k.tube('rust', [[0, 2.66, 0], [0.05, 2.70, 0], [0.04, 2.75, 0], [0, 2.73, 0]], 0.008, 5);
      k.cyl('paint_black', 0, 2.55, 0, 0.032, 0.026, 0.10, 10); k.sphere('glow_warm', 0, 2.50, 0, 0.052, 10);
      for (let a = 0; a < 6; a++) { const c = Math.cos(a * 1.047) * 0.085, s = Math.sin(a * 1.047) * 0.085; k.tube('steel_dark', [[c * 0.4, 2.59, s * 0.4], [c, 2.50, s], [0, 2.40, 0]], 0.005, 4); }
      if (lit) k.light(0, 2.4, 0, [1, 0.72, 0.40], 0.9, 6, { always: true });
    });
  }
  // Material de obra arrimado entre los pies del andamio
  const sack = (x, l, h, ry, top) => k.at(chain(D.M(x, l, h), RY(ry)), () => { k.bbox('paper', 0, 0.075, 0, 0.62, 0.15, 0.40, 0.06, { tint: [0.62, 0.57, 0.46] }); if (top) k.box('paint_blue', 0, 0.153, 0, 0.30, 0.004, 0.16, { tint: [0.6, 0.65, 0.8] }); });
  for (const [x, l, h, a, top] of [[195.4, -2.5, 0, 4], [196.1, -2.52, 0, -9], [195.75, -2.5, 0.14, 2, 1], [210.2, -2.48, 0, 88, 1], [214.6, 2.5, 0, -6], [214.65, 2.5, 0.14, 11, 1]]) sack(x, l, h, a, top);
  for (const [x, l, w] of [[195.75, -2.5, 1.35], [214.6, 2.5, 0.7], [210.2, -2.48, 0.5]]) k.at(D.M(x, l), () => k.solid('muro', 0, 0.16, 0, w, 0.32, 0.45));
  for (let i = 0; i < 9; i++) k.at(D.M(200.2 + r.r(-0.08, 0.08), 2.32 + (i % 3) * 0.19, 0.03 + Math.floor(i / 3) * 0.052), () => k.bbox('wood_grey', 0, 0, 0, 2.0, 0.048, 0.17, 0.007, { ry: r.r(-1.5, 1.5), tint: [r.r(0.8, 1.05), 0.9, 0.82] }));
  k.at(D.M(200.2, 2.51), () => k.solid('muro', 0, 0.12, 0, 2.05, 0.24, 0.58));
  for (let i = 0; i < 16; i++) k.tube(TUBE, [D.at(202.6 + r.r(-0.06, 0.06), -2.62 + (i % 4) * 0.075, 0.035 + Math.floor(i / 4) * 0.056), D.at(205.4 + r.r(-0.06, 0.06), -2.62 + (i % 4) * 0.075, 0.035 + Math.floor(i / 4) * 0.056)], 0.028, 6);
  k.at(D.M(204, -2.5), () => { for (const dx of [-1.1, 1.1]) k.box('wood_dark', dx, 0.12, 0, 0.08, 0.26, 0.4); k.solid('muro', 0, 0.13, 0, 2.9, 0.26, 0.36); });
  k.at(D.M(197.9, 2.52), () => C.bucket(k)); k.at(D.M(209.3, -2.45), () => C.polytank(k)); k.at(D.M(211.9, -2.52), () => C.ittokan(k)); k.at(chain(D.M(193.2, -2.5), RY(12)), () => C.woodCrate(k));
  for (let i = 0; i < 4; i++) k.at(D.M(212.6, 2.46, 0.022 + i * 0.030), () => k.tube(rope, Array.from({ length: 17 }, (_, j) => [Math.cos(j / 16 * 6.283) * (0.27 - i * 0.012), 0, Math.sin(j / 16 * 6.283) * (0.27 - i * 0.012)]), 0.018, 5));
  // Caja de herramientas y un casco olvidado
  k.at(chain(D.M(207.6, -2.48), RY(-14)), () => { k.bbox('paint_red', 0, 0.09, 0, 0.46, 0.18, 0.22, 0.02, { tint: [0.75, 0.65, 0.6] }); k.tube('steel_dark', [[-0.16, 0.18, 0], [-0.13, 0.27, 0], [0.13, 0.27, 0], [0.16, 0.18, 0]], 0.012, 6); k.cyl('wood', 0.34, 0.0, 0.08, 0.018, 0.018, 0.04, 8); k.tube('wood', [[0.30, 0.02, 0.05], [0.62, 0.02, -0.02]], 0.018, 6); k.box('steel_dark', 0.63, 0.03, -0.022, 0.06, 0.055, 0.13, { ry: 12 }); });
  k.at(D.M(209.0, 2.5), () => { k.lathe('paint_yellow', 0, 0, 0, [[0.175, 0], [0.18, 0.012], [0.145, 0.03], [0.13, 0.10], [0.08, 0.15], [0.001, 0.165]], 18, { tint: [0.9, 0.85, 0.7] }); });
  // Conos, vallas y carteles a las dos entradas
  const cone = (x, l, tip = 0) => k.at(chain(D.M(x, l), RY(r.r(0, 90))), () => { if (tip) { k.at(chain(T(0, 0.155, 0), RZ(-76)), () => coneBody(k)); return; } coneBody(k); k.solid('muro', 0, 0.3, 0, 0.26, 0.6, 0.26); });
  for (const [x, l] of [[189.3, 2.35], [190.2, 2.0], [191.1, 1.85], [217.0, -1.85], [217.9, -2.05], [218.8, -2.4], [217.4, 2.3]]) cone(x, l);
  cone(209.7, -1.72, 1);
  const barrier = (x, l, ry) => k.at(chain(D.M(x, l), RY(ry)), () => { for (const dx of [-0.52, 0.52]) for (const dz of [-1, 1]) k.tube('steel_white', [[dx, 0.0, dz * 0.2], [dx, 0.92, 0]], 0.022, 6); for (const h of [0.86, 0.48]) for (let i = 0; i < 8; i++) k.box(i % 2 ? 'paint_black' : 'paint_yellow', -0.52 + i * 0.149, h, 0, 0.150, 0.13, 0.028, { tint: [0.9, 0.86, 0.75] }); k.solid('muro', 0, 0.48, 0, 1.2, 0.96, 0.2); });
  barrier(190.4, 2.6, 4); barrier(217.9, -2.65, -7);
  const sign = (x, l, ry, text, sub) => k.at(chain(D.M(x, l), RY(ry)), () => {
    for (const dx of [-0.30, 0.30]) { k.tube('steel_dark', [[dx, 0, 0.14], [dx, 1.28, -0.02]], 0.018, 6); k.tube('steel_dark', [[dx, 0, -0.26], [dx, 1.1, -0.03]], 0.018, 6); }
    k.at(chain(T(0, 0.92, 0.035), RX(-9)), () => { k.bbox('paint_yellow', 0, 0, 0, 0.80, 0.62, 0.03, 0.01, { tint: [0.92, 0.86, 0.7] }); k.box('paint_black', 0, -0.20, 0.017, 0.72, 0.012, 0.004); word(k, 'paint_black', text, 0, 0.05, 0.18, 0.017); word(k, 'paint_black', sub, 0, -0.255, 0.075, 0.017); });
    k.solid('muro', 0, 0.62, -0.04, 0.82, 1.24, 0.3);
  });
  sign(190.9, -2.55, -90, '工事中', '足元'); sign(218.6, 2.55, 90, '立入禁止', '足元');
  // Dintel de entrada: lona con letras a un lado y a otro
  for (const [x, ry] of [[x0 - 0.06, -90], [x1 + 0.06, 90]]) k.at(chain(D.M(x, 0), RY(ry)), () => {
    K.sway(k, 0.9, () => { for (let i = 0; i < 8; i++) { const a = -2.1 + i * 0.525, h = (u) => 2.66 + Math.sin(u * 4.3) * 0.05; k.quad('cloth_white', [a, h(a), 0], [a + 0.525, h(a + 0.525), 0], [a + 0.525, 3.42, 0], [a, 3.42, 0], { tint: [0.58, 0.55, 0.46] }); } });
    word(k, 'paint_black', '工事中', 0, 3.03, 0.36, 0.012);
  });
}
function coneBody(k) {
  k.box('paint_black', 0, 0.022, 0, 0.34, 0.045, 0.34);
  k.lathe('paint_red', 0, 0.04, 0, [[0.135, 0], [0.095, 0.22]], 14, { tint: [1.1, 0.75, 0.3] });
  k.lathe('steel_white', 0, 0.26, 0, [[0.095, 0], [0.065, 0.16]], 14);
  k.lathe('paint_red', 0, 0.42, 0, [[0.065, 0], [0.026, 0.22], [0.001, 0.23]], 14, { tint: [1.1, 0.75, 0.3] });
}

// -------------------------------------------------------------------------- escaleras
// Fuera del ancho del tablero: rellano arriba junto a la baranda, tramo a lo largo y rellano abajo.
function stairs(k, D, [xa, xb], up) {
  const { floor: F, top: H, stairA: A, stairB: B, inner, outer } = W, mid = (A + B) / 2, run = xb - xa, n = 14;
  const topX = up ? [W.exit[0], W.exit[1]] : [W.gate[0], W.gate[1]], botX = up ? [W.walk[1] - 1.4, W.walk[1]] : [W.walk[0], W.walk[0] + 1.4];
  const hAt = (x) => { const t = (x - xa) / run; return up ? lerp(F, H, t) : lerp(H, F, t); };
  // Rellano de arriba
  floorStrip(k, 'metal_estacion', D, topX[0], topX[1], 3.3, B + 0.05, H);
  const a = D.line(topX[0], topX[1], 2.9, -0.005), b = D.line(topX[0], topX[1], 3.3, H);
  for (let i = 0; i < a.length - 1; i++) k.solidQuad('metal_estacion', a[i], b[i], b[i + 1], a[i + 1]);
  grate(k, D, topX[0], topX[1], 3.33, B, H, 0.11);
  // Tramo
  for (let i = 0; i < n; i++) {
    const x = xa + (i + 0.5) * run / n, h = hAt(x);
    k.at(D.M(x, mid, h), () => { for (let j = 0; j < 4; j++) k.box(j === (up ? 0 : 3) ? 'rust' : 'steel_dark', -0.105 + j * 0.07, -0.022, 0, 0.052, 0.03, B - A - 0.04); k.box('paint_yellow', up ? -0.143 : 0.143, -0.008, 0, 0.022, 0.014, B - A - 0.1, { tint: [0.75, 0.62, 0.35] }); });
  }
  const s0 = D.at(xa, A, hAt(xa)), s1 = D.at(xb, A, hAt(xb)), s2 = D.at(xa, B, hAt(xa)), s3 = D.at(xb, B, hAt(xb));
  k.solidQuad('metal_estacion', s0, s2, s3, s1);
  for (const l of [A, B]) {
    k.tube('rust', [D.at(xa, l, hAt(xa) - 0.09), D.at(xb, l, hAt(xb) - 0.09)], 0.075, 6);
    const rail = [D.at(xa, l, hAt(xa) + 1.0), D.at(xb, l, hAt(xb) + 1.0)];
    k.tube('steel', rail, 0.028, 8); k.tube('steel', rail.map((p) => [p[0], p[1] - 0.46, p[2]]), 0.018, 6);
    for (let i = 0; i <= 3; i++) { const x = xa + i * run / 3; k.tube('steel', [D.at(x, l, hAt(x) - 0.12), D.at(x, l, hAt(x) + 1.0)], 0.024, 7); }
    const side = l + (l === A ? -0.04 : 0.04); wall(k, D.at(xa, side, hAt(xa) - 0.1), D.at(xb, side, hAt(xb) - 0.1), 1.8);
  }
  // Tornapuntas a la cara del tablero
  for (const t of [0.18, 0.5, 0.82]) { const x = up ? xb - run * t : xa + run * t, h = hAt(x) - 0.17; k.tube('rust', [D.at(x, B, h), D.at(x, 3.28, h)], 0.04, 6); if (h < -0.6) k.tube('rust', [D.at(x, 3.55, h), D.at(x, 3.15, under(3.15) + 0.04)], 0.032, 6); else k.tube('rust', [D.at(x, 3.4, h), D.at(x, 3.28, -0.3)], 0.032, 6); }
  for (const x of topX) for (const h of [-0.26]) { k.tube('rust', [D.at(x, 3.28, h), D.at(x, B, h + 0.36)], 0.045, 6); k.tube('rust', [D.at(x, 3.28, h + 0.02), D.at(x, B, h + 0.36)], 0.03, 6); }
  // Barandillas y límites de los rellanos
  const rails = (pts, base) => { K.railing(k, pts.map(([x, l]) => D.at(x, l, base)), { mat: 'steel', h: 1.0, step: 1.2, r: 0.028 }); for (let i = 0; i < pts.length - 1; i++) limit(k, D, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], base - 0.1); };
  const farTop = up ? topX[1] : topX[0], farBot = up ? botX[0] : botX[1];
  rails([[up ? xb : xa, B], [farTop, B], [farTop, 3.22]], H);
  // Rellano de abajo, donde la escalera se junta con la pasarela
  floorStrip(k, 'metal_estacion', D, botX[0], botX[1], inner, B + 0.05, F);
  grate(k, D, botX[0], botX[1], outer, B, F, 0.11);
  rails([[farBot, outer], [farBot, B], [up ? xa : xb, B]], F);
  rails([[up ? botX[1] : botX[0], inner], [up ? botX[1] : botX[0], A]], F);
  for (const x of botX) {
    k.box('rust', ...D.at(x, (inner + B) / 2, F - 0.09), 0.09, 0.11, B - inner + 0.06, { ry: D.ry(x) });
    k.tube('rust', [D.at(x, inner - 0.04, F - 0.12), D.at(x, inner - 0.04, under(inner - 0.04) + 0.05)], 0.026, 6);
    k.tube('rust', [D.at(x, B + 0.07, F - 0.12), D.at(x, B + 0.07, -0.22)], 0.028, 7); k.tube('rust', [D.at(x, B + 0.09, -0.22), D.at(x, 3.28, -0.22)], 0.032, 6);
  }
}
// Rejilla: pletinas a lo largo y travesaños, con el mar debajo.
function grate(k, D, x0, x1, l0, l1, h, gap = 0.1) {
  const n = Math.max(2, Math.round((l1 - l0) / gap));
  for (let i = 0; i <= n; i++) { const l = lerp(l0 + 0.012, l1 - 0.012, i / n); k.sweep(i === 0 || i === n ? 'rust' : 'steel_dark', D.line(x0, x1, l, h, 2), bar(0.011, 0.032)); }
  for (let x = x0 + 0.02; x < x1; x += 0.34) k.at(D.M(x, (l0 + l1) / 2, h - 0.026), () => k.box('steel_dark', 0, 0, 0, 0.024, 0.022, l1 - l0, { tint: [0.9, 0.85, 0.8] }));
}

// -------------------------------------------------------------------------- pasarela
function walkway(k, D) {
  const { floor: F, inner, outer, walk: [x0, x1], room: [r0, r1] } = W, r = rng(2771), a = x0 + 1.4, b = x1 - 1.4;
  floorStrip(k, 'metal_estacion', D, a, b, inner, outer, F);
  grate(k, D, a, b, inner, outer, F);
  // Largueros, travesaños y los tirantes de los que cuelga todo
  for (const l of [inner + 0.04, outer - 0.04]) k.sweep('rust', D.line(x0, x1, l, F - 0.045), [[-0.05, -0.14], [-0.05, 0], [0.05, 0], [0.05, -0.14], [-0.05, -0.14]]);
  for (let x = x0 + 0.5; x < x1; x += 2.8) {
    const ry = D.ry(x), room = x > r0 - 0.2 && x < r1 + 0.2;
    k.box('rust', ...D.at(x, (inner + outer) / 2, F - 0.23), 0.11, 0.09, outer - inner + 0.18, { ry });
    k.tube('rust', [D.at(x, inner - 0.035, F - 0.24), D.at(x, inner - 0.035, under(inner - 0.035) + 0.06)], 0.027, 7);
    k.box('rust', ...D.at(x, inner - 0.035, under(inner) - 0.012), 0.17, 0.05, 0.17, { ry });
    if (room) continue;
    k.tube('rust', [D.at(x, outer + 0.045, F - 0.24), D.at(x, outer + 0.045, -0.30)], 0.027, 7);
    k.tube('rust', [D.at(x, outer + 0.07, -0.30), D.at(x, 3.28, -0.22)], 0.032, 6);
    k.tube('rust', [D.at(x, outer + 0.045, -0.72), D.at(x, 3.22, under(3.22) - 0.0 + 0.05)], 0.018, 5);
    k.tube('steel_dark', [D.at(x, outer + 0.05, F - 0.24), D.at(x, inner - 0.04, F - 0.75)], 0.015, 5);
    k.tube('steel_dark', [D.at(x, inner - 0.035, F - 0.75), D.at(x, inner - 0.035, F - 0.2)], 0.02, 5);
  }
  // Barandillas: por dentro entera; por fuera se corta donde está el cuarto
  const rail = (xa, xb, l) => { const p = D.line(xa, xb, l, F, 1.6); K.railing(k, p, { mat: 'steel', h: 1.05, step: 1.5, r: 0.027 }); k.sweep('rust', D.line(xa, xb, l, F + 0.1), [[-0.008, -0.1], [-0.008, 0], [0.008, 0], [0.008, -0.1]]); };
  rail(a - 1.4, b + 1.4, inner + 0.02); rail(a, r0 - 0.06, outer - 0.02); rail(r1 + 0.06, b, outer - 0.02);
  for (let x = x0; x < x1 - 0.01; x += 4) { const e = Math.min(x1, x + 4); limit(k, D, x, inner - 0.03, e, inner - 0.03, F - 0.1, 2.1); }
  for (const [xa, xb] of [[a, r0], [r1, b]]) for (let x = xa; x < xb - 0.01; x += 4) limit(k, D, x, outer + 0.03, Math.min(xb, x + 4), outer + 0.03, F - 0.1, 2.1);
  // Tuberías con bridas, llave de paso y cables
  for (const [l, h, rr, m, t] of [[2.34, -1.02, 0.10, 'rust', [1, 1, 1]], [2.30, -1.36, 0.062, 'paint_teal', [0.5, 0.52, 0.48]], [2.52, -0.84, 0.032, 'steel_dark', [1, 1, 1]]]) {
    k.tube(m, D.line(x0 - 0.6, x1 + 0.6, l, h, 2), rr, 10, { tint: t });
    for (let x = x0 + 1.1; x < x1; x += 2.8) { k.at(chain(D.M(x, l, h), RZ(90)), () => k.cyl('steel_dark', 0, -0.035, 0, rr + 0.018, rr + 0.018, 0.07, 12)); k.tube('steel_dark', [D.at(x, l, h + rr), D.at(x, l, under(l) + 0.05)], 0.009, 4); }
  }
  k.at(chain(D.M(240.4, 2.46, -1.02), RX(90)), () => { k.cyl('rust', 0, -0.05, 0, 0.03, 0.03, 0.16, 8); k.tube('paint_red', Array.from({ length: 17 }, (_, j) => [Math.cos(j / 16 * 6.283) * 0.14, 0.12, Math.sin(j / 16 * 6.283) * 0.14]), 0.015, 6); for (const a2 of [0, 90]) k.box('paint_red', 0, 0.12, 0, 0.27, 0.02, 0.022, { ry: a2 }); });
  for (let x = x0 + 0.5; x < x1 - 2.8; x += 2.8) for (const [l, h, sag] of [[outer + 0.06, -0.52, 0.20], [outer + 0.08, -0.62, 0.34], [inner - 0.08, -0.70, 0.12]]) {
    if (x > r0 - 2.9 && x < r1 && l > 3) continue;
    k.tube('dark', Array.from({ length: 7 }, (_, i) => D.at(x + i * 2.8 / 6, l, h - sag * Math.sin(Math.PI * i / 6) * r.r(0.85, 1.15))), 0.013, 4);
  }
  // Cajas de conexión
  for (const x of [219.6, 247.2]) k.at(D.M(x, inner - 0.14, F + 1.35), () => { k.bbox('steel', 0, 0, 0, 0.36, 0.44, 0.14, 0.012, { tint: [0.7, 0.72, 0.68] }); k.box('paint_yellow', 0, 0.07, 0.073, 0.18, 0.09, 0.004); k.cyl('dark', 0.1, -0.42, 0, 0.018, 0.018, 0.2, 7); for (const e of [-0.12, 0.12]) k.tube('steel_dark', [[e, 0.21, 0], [e, under(inner - 0.14) - F - 1.35 + 0.05, 0]], 0.012, 5); });
  // Goteras: gotas colgando de las juntas, cal que ha chorreado y óxido
  for (const [x, l] of [[214.3, 3.22], [222.7, 2.95], [238.9, 3.25], [245.2, 2.9], [255.6, 3.2], [224.9, 3.1]]) {
    const u = under(l);
    for (let i = 0; i < 4; i++) { const p = D.at(x + r.r(-0.25, 0.25), l + r.r(-0.16, 0.16), u + 0.01), len = r.r(0.04, 0.15); k.cyl('concrete_white', p[0], p[1] - len, p[2], 0.002, 0.018, len, 6, { tint: [0.85, 0.82, 0.72] }); k.sphere('glass_blue', p[0], p[1] - len - 0.012, p[2], 0.009, 6); }
    k.quad('rust', D.at(x - 0.3, l - 0.25, under(l - 0.25) - 0.006), D.at(x + 0.35, l - 0.2, under(l - 0.2) - 0.006), D.at(x + 0.28, l + 0.14, under(l + 0.14) - 0.006), D.at(x - 0.22, l + 0.2, under(l + 0.2) - 0.006), { tint: [0.75, 0.7, 0.65] });
  }
  // Nidos de golondrina bajo el tablero y uno de ramas sobre la zapata
  for (const [x, l] of [[218.4, 2.5], [219.1, 2.44], [250.3, 2.55], [257.4, 2.46]]) k.at(D.M(x, l, under(l) + 0.03), () => { k.lathe('soil', 0, -0.13, 0, [[0.012, 0], [0.07, 0.04], [0.095, 0.09], [0.10, 0.14]], 10, { tint: [0.85, 0.7, 0.55] }); k.lathe('dark', 0, -0.015, 0, [[0.066, 0], [0.001, 0.002]], 10); for (let i = 0; i < 5; i++) k.tube('bamboo', [[r.r(-0.08, 0.08), -0.03, r.r(0, 0.09)], [r.r(-0.14, 0.14), r.r(-0.14, -0.05), r.r(0.04, 0.12)]], 0.0035, 3); });
  k.at(D.M(236.4, 2.36, -1.855), () => { for (let i = 0; i < 38; i++) { const a2 = r.r(0, 6.283), rr = r.r(0.12, 0.2), h = r.r(0.01, 0.09); k.tube(r() < 0.5 ? 'bark' : 'bamboo', [[Math.cos(a2) * rr, h, Math.sin(a2) * rr], [Math.cos(a2 + 1.3) * rr, h + r.r(-0.02, 0.03), Math.sin(a2 + 1.3) * rr]], 0.007, 3); } for (const [dx, dz] of [[-0.03, 0.01], [0.035, -0.02], [0.01, 0.045]]) k.sphere('concrete_white', dx, 0.035, dz, 0.026, 8, { sy: 1.3 }); });
  // Lo que alguien dejó en la zapata: un sombrero de paja
  k.at(D.M(208.9, 2.38, -1.86), () => k.lathe('bamboo', 0, 0, 0, [[0.19, 0], [0.17, 0.018], [0.09, 0.04], [0.075, 0.1], [0.001, 0.12]], 18, { tint: [1.15, 1.05, 0.8] }));
  // Rastro junto a la barandilla: cubo, cabo enrollado y una llave inglesa
  k.at(D.M(216.8, outer - 0.2, F), () => C.bucket(k));
  for (let i = 0; i < 3; i++) k.at(D.M(243.6, outer - 0.22, F + 0.012 + i * 0.026), () => k.tube('rope', Array.from({ length: 15 }, (_, j) => [Math.cos(j / 14 * 6.283) * (0.17 - i * 0.01), 0, Math.sin(j / 14 * 6.283) * (0.17 - i * 0.01)]), 0.014, 5));
  k.at(chain(D.M(252.1, outer - 0.25, F + 0.012), RY(34)), () => { k.box('rust', 0, 0, 0, 0.26, 0.016, 0.032); for (const e of [-1, 1]) for (const z of [-0.022, 0.022]) k.box('rust', e * 0.15, 0, z, 0.06, 0.018, 0.018); });
  // Lámparas enjauladas
  for (const x of [215.4, 246.0]) k.at(D.M(x, inner + 0.08, F + 2.05), () => {
    k.tube('steel_dark', [[0, 0.14, -0.1], [0, 0.18, 0], [0, 0.12, 0.02]], 0.014, 5); k.cyl('steel_dark', 0, 0.07, 0.02, 0.06, 0.045, 0.06, 10);
    k.sphere('glow_warm', 0, 0.02, 0.02, 0.048, 10, { sy: 1.25 });
    for (let i = 0; i < 6; i++) { const c = Math.cos(i * 1.047) * 0.072, s = Math.sin(i * 1.047) * 0.072; k.tube('rust', [[c * 0.7, 0.08, 0.02 + s * 0.7], [c, 0.02, 0.02 + s], [0, -0.07, 0.02]], 0.005, 4); }
    k.tube('steel_dark', [[0, 0.14, -0.1], [0, 0.26, -0.15], [0, under(inner - 0.1) - F - 1.99, -0.18]], 0.009, 4);
    k.light(0, -0.05, 0.25, [1, 0.72, 0.40], 0.8, 6, { always: true });
  });
}

// -------------------------------------------------------------------------- cuarto del guarda
export const ROOM = { front: 4.04, back: 6.5, ceil: 2.46, table: 0.74 };
export const roomM = (q) => deck(q).M(W.mid, 0, W.floor);
function room(k, D) {
  const x0 = W.room[0] - W.mid, x1 = W.room[1] - W.mid, { front: z0, back: z1, ceil, table } = ROOM, wide = x1 - x0, cx = (x0 + x1) / 2, r = rng(515);
  k.at(D.M(W.mid, 0, W.floor), () => {
    // Suelo de tabla sobre viguetas, y el cajón colgado del mirador
    k.solid('madera_hueca', cx, -0.08, (z0 + z1) / 2 - 0.02, wide, 0.16, z1 - z0 + 0.06);
    for (let i = 0; i < 12; i++) { const z = z0 - 0.03 + i * (z1 - z0 + 0.06) / 12; k.bbox('wood_grey', cx, -0.022, z + (z1 - z0) / 24, wide, 0.045, (z1 - z0) / 12 - 0.008, 0.005, { tint: [r.r(0.62, 0.80), 0.70, 0.66] }); }
    for (let x = x0 + 0.1; x <= x1; x += 1.32) k.box('wood_dark', x, -0.115, (z0 + z1) / 2, 0.11, 0.15, z1 - z0 + 0.1);
    for (const z of [z0 + 0.1, z1 - 0.06]) k.box('rust', cx, -0.22, z, wide + 0.16, 0.09, 0.09);
    for (const x of [x0 - 0.07, cx, x1 + 0.07]) { k.tube('rust', [[x, -0.24, z1 + 0.09], [x, 2.6, z1 + 0.04]], 0.032, 7); k.box('rust', x, 2.52, z1 + 0.04, 0.18, 0.06, 0.16); }
    for (const x of [x0, x1]) k.tube('rust', [[x, -0.22, z1 - 0.1], [x, -0.22, 2.64]], 0.045, 6);
    k.tube('rust', [[x1 - 0.1, -0.22, z1 - 0.2], [x1 + 1.35, -2.4, 1.45]], 0.06, 7); k.tube('rust', [[x1 - 0.1, -0.22, z1 - 0.2], [x1, -0.22, 2.7]], 0.05, 6);
    // Paredes: enlucido viejo por dentro, chapa por fuera
    const H = 2.56, tint = k.tint; k.tint = [0.74, 0.70, 0.66];
    const sash = { frame: 'wood', fill: 'glass', block: true };
    k.wall([x0, z0], [x1, z0], 0, H, 0.10, 'stucco_warm', 'corrugated', [{ s0: W.door[0] - W.room[0], s1: W.door[1] - W.room[0], y0: 0, y1: 2.08, frame: 'wood', door: true }, { s0: 2.8, s1: 4.5, y0: 1.0, y1: 1.85, bars: 3, ...sash }]);
    k.wall([x1, z1], [x0, z1], 0, H, 0.10, 'stucco_warm', 'corrugated', [{ s0: x1 - 1.45, s1: x1 + 1.05, y0: 0.98, y1: 1.92, bars: 3, ...sash }]);
    k.wall([x0, z1], [x0, z0], 0, H, 0.10, 'stucco_warm', 'corrugated', []);
    k.wall([x1, z0], [x1, z1], 0, H, 0.10, 'stucco_warm', 'corrugated', [{ s0: 0.40, s1: 1.55, y0: 1.0, y1: 1.9, bars: 2, ...sash }]);
    // Chapas remendadas y chorretones de óxido por fuera
    for (const [x, y, w, h, m] of [[-0.3, 0.55, 0.9, 0.7, 'rust'], [2.6, 1.6, 0.6, 0.9, 'corrugated'], [-3.0, 0.4, 0.5, 0.6, 'rust']]) k.box(m, x, y, z1 + 0.062, w, h, 0.012, { tint: [0.75, 0.68, 0.6] });
    for (let i = 0; i < 14; i++) { const h = r.r(0.15, 0.55); k.box('rust', r.r(x0 + 0.2, x1 - 0.2), 0.94 - h / 2, z1 + 0.058, r.r(0.015, 0.04), h, 0.004); }
    k.tint = tint;
    // Esquineros, zócalo y techo de tablas
    for (const x of [x0, x1]) for (const z of [z0, z1]) k.bbox('wood_dark', x, H / 2 - 0.03, z, 0.15, H + 0.06, 0.15, 0.015);
    for (const x of [x0 + 0.062, x1 - 0.062]) k.box('wood_dark', x, 0.08, (z0 + z1) / 2, 0.025, 0.14, z1 - z0 - 0.1);
    k.box('wood_dark', cx, 0.08, z1 - 0.062, wide - 0.1, 0.14, 0.025);
    for (let i = 0; i < 16; i++) k.box('wood', x0 + (i + 0.5) * wide / 16, ceil + 0.03, (z0 + z1) / 2, wide / 16 - 0.01, 0.04, z1 - z0, { tint: [r.r(0.5, 0.68), 0.52, 0.46] });
    for (const x of [-1.9, 0.3, 2.3]) k.box('wood_dark', x, ceil - 0.03, (z0 + z1) / 2, 0.12, 0.1, z1 - z0 - 0.06);
    // Placa junto a la puerta
    k.at(chain(T(W.door[1] - W.mid + 0.28, 1.55, z0 - 0.062), RY(180)), () => { k.bbox('paper', 0, 0, 0, 0.24, 0.50, 0.02, 0.006, { tint: [0.95, 0.88, 0.7] }); word(k, 'paint_black', '小', 0, 0.115, 0.17, 0.012); word(k, 'paint_black', '屋', 0, -0.115, 0.17, 0.012); });
    // Mesa bajo la ventana
    const tz = z1 - 0.42;
    k.bbox('wood', 0.35, table - 0.028, tz, 1.9, 0.056, 0.66, 0.012, { tint: [0.85, 0.72, 0.58] });
    for (const dx of [-0.86, 0.86]) for (const dz of [-0.27, 0.27]) k.bbox('wood_dark', 0.35 + dx, (table - 0.05) / 2, tz + dz, 0.07, table - 0.05, 0.07, 0.01);
    k.box('wood_dark', 0.35, table - 0.11, tz - 0.27, 1.7, 0.09, 0.03); k.solid('muro', 0.35, table / 2, tz, 1.9, table, 0.66);
    // Libro de partes abierto, con sus renglones
    k.at(chain(T(0.05, table + 0.012, tz - 0.06), RY(7)), () => {
      k.bbox('cloth_indigo', 0, -0.004, 0, 0.50, 0.018, 0.34, 0.004, { tint: [0.9, 0.8, 0.8] });
      for (const s of [-1, 1]) { k.bbox('paper', s * 0.118, 0.012, 0, 0.228, 0.016, 0.315, 0.004); for (let i = 0; i < 9; i++) k.box('paint_black', s * 0.118 + r.r(-0.01, 0.005), 0.0208, -0.12 + i * 0.029, r.r(0.12, 0.18), 0.001, 0.004); }
      k.box('paint_red', 0.005, 0.022, 0.08, 0.012, 0.002, 0.22); k.tube('wood_dark', [[0.27, 0.01, -0.1], [0.33, 0.01, 0.07]], 0.007, 6);
    });
    // Paño rojo para el reloj
    k.box('cloth_red', 0.86, table + 0.004, tz - 0.10, 0.17, 0.006, 0.15, { ry: -18, tint: [0.75, 0.7, 0.7] });
    // Prismáticos
    k.at(chain(T(1.12, table + 0.045, tz + 0.10), RY(-24)), () => { for (const s of [-1, 1]) { k.at(chain(T(s * 0.046, 0, 0), RX(90)), () => { k.cyl('paint_black', 0, -0.085, 0, 0.044, 0.030, 0.12, 14); k.cyl('paint_black', 0, 0.035, 0, 0.024, 0.024, 0.05, 12); k.cyl('brass', 0, -0.088, 0, 0.046, 0.046, 0.012, 14); k.cyl('glass_blue', 0, -0.092, 0, 0.038, 0.038, 0.005, 14); }); } k.box('steel_dark', 0, 0.012, 0, 0.05, 0.018, 0.05); k.tube('rope', [[-0.08, 0, 0.04], [-0.17, -0.03, 0.12], [0.02, -0.035, 0.17], [0.15, -0.03, 0.09], [0.08, 0, 0.04]], 0.006, 4); });
    // Tetera y taza
    k.at(chain(T(-0.40, table, tz + 0.08), RY(30)), () => C.kettle(k));
    k.at(T(-0.20, table, tz - 0.15), () => { k.lathe('terra', 0, 0, 0, [[0.028, 0], [0.040, 0.012], [0.042, 0.075], [0.036, 0.075], [0.032, 0.015]], 14, { tint: [0.7, 0.8, 0.75] }); });
    // Silla, echada hacia atrás
    k.at(chain(T(0.42, 0, z1 - 1.02), RY(198)), () => { k.bbox('wood', 0, 0.44, 0, 0.42, 0.04, 0.40, 0.008, { tint: [0.8, 0.66, 0.5] }); for (const dx of [-0.17, 0.17]) { for (const dz of [-0.16, 0.16]) k.box('wood_dark', dx, 0.21, dz, 0.045, 0.43, 0.045); k.box('wood_dark', dx, 0.68, -0.17, 0.045, 0.52, 0.045); } for (const h of [0.72, 0.88]) k.bbox('wood', 0, h, -0.17, 0.36, 0.08, 0.025, 0.006, { tint: [0.8, 0.66, 0.5] }); k.solid('muro', 0, 0.45, 0, 0.44, 0.9, 0.42); });
    // Futón enrollado y su almohada
    k.at(chain(T(x1 - 0.42, 0, z1 - 0.62), RY(-90)), () => C.futon(k));
    k.solid('muro', x1 - 0.42, 0.25, z1 - 0.62, 0.62, 0.5, 1.0);
    // Calendario en la pared este y repisa con la radio
    k.at(chain(T(x1 - 0.065, 1.45, z1 - 0.55), RY(-90)), () => C.calendar(k));
    k.at(chain(T(x1 - 0.20, 1.12, z0 + 2.0), RY(-90)), () => {
      k.box('wood', 0, 0, -0.01, 0.80, 0.035, 0.28); for (const e of [-0.32, 0.32]) k.tube('steel_dark', [[e, -0.015, -0.14], [e, -0.22, -0.14], [e, -0.015, 0.08]], 0.009, 4);
      k.bbox('wood_dark', -0.12, 0.145, 0, 0.42, 0.25, 0.17, 0.02); k.box('paper', -0.02, 0.185, 0.087, 0.15, 0.07, 0.004, { tint: [1, 0.9, 0.65] }); k.box('paint_red', 0.005, 0.185, 0.090, 0.005, 0.066, 0.002);
      for (let i = 0; i < 7; i++) k.box('brass', -0.22, 0.07 + i * 0.026, 0.088, 0.13, 0.009, 0.005);
      for (const e of [-0.06, 0.03]) k.at(chain(T(e, 0.085, 0.085), RX(90)), () => k.cyl('brass', 0, 0, 0, 0.022, 0.020, 0.022, 12));
      k.tube('steel', [[0.06, 0.27, -0.05], [0.30, 0.62, -0.08]], 0.005, 5);
      k.at(T(0.22, 0.018, 0), () => k.cyl('paint_green', 0, 0, 0, 0.055, 0.055, 0.14, 14, { tint: [0.6, 0.65, 0.5] })); k.at(T(0.33, 0.018, 0.02), () => k.cyl('steel', 0, 0, 0, 0.04, 0.04, 0.09, 12));
    });
    // Perchero junto a la puerta: gorra y chaquetón del guarda
    k.at(T(x0 + 2.35, 1.68, z0 + 0.062), () => {
      k.box('wood_dark', 0, 0, 0, 0.62, 0.07, 0.035); for (const e of [-0.22, 0.02, 0.22]) k.tube('brass', [[e, 0, 0.015], [e, -0.005, 0.085], [e, 0.03, 0.095]], 0.008, 5);
      k.at(chain(T(-0.22, 0.02, 0.028), RX(74)), () => { k.lathe('cloth_indigo', 0, 0, 0, [[0.115, 0], [0.12, 0.05], [0.09, 0.09], [0.001, 0.10]], 16); k.box('paint_black', 0, 0.005, 0.135, 0.17, 0.012, 0.07); k.lathe('brass', 0, 0.06, 0.112, [[0.016, 0], [0.001, 0.012]], 8); });
      for (let j = 0; j < 4; j++) { const y = (v) => -0.03 - v * 0.23, w = (v) => 0.10 + v * 0.06; k.quad('cloth_indigo', [0.22 - w(j + 1), y(j + 1), 0.026], [0.22 + w(j + 1), y(j + 1), 0.026], [0.22 + w(j), y(j), 0.022], [0.22 - w(j), y(j), 0.022], { tint: [0.8, 0.8, 0.85] }); }
    });
    // Lata, cajón y botas
    k.at(chain(T(x0 + 0.36, 0, z1 - 0.34), RY(8)), () => C.woodCrate(k)); k.solid('muro', x0 + 0.36, 0.2, z1 - 0.34, 0.5, 0.4, 0.45);
    k.at(T(x0 + 0.34, 0, z0 + 1.35), () => C.ittokan(k)); k.solid('muro', x0 + 0.34, 0.2, z0 + 1.35, 0.3, 0.4, 0.3);
    for (const e of [0, 0.17]) k.at(chain(T(x0 + 2.2 + e, 0, z0 + 0.25), RY(e * 40)), () => { k.cyl('paint_black', 0, 0.06, -0.01, 0.06, 0.068, 0.30, 10); k.bbox('paint_black', 0, 0.04, 0.05, 0.12, 0.08, 0.24, 0.03); });
    // Las marcas: tres grupos de cinco, dos sueltas y una recién hecha
    const mx = x0 + 0.056, mark = (z, y, o = {}) => k.box(o.m || 'paint_black', mx, y, z, 0.004, o.h || 0.17, 0.011, { rx: o.rx ?? r.r(-4, 4) });
    for (let g = 0; g < 3; g++) { const z = z1 - 0.55 - g * 0.42; for (let i = 0; i < 4; i++) mark(z - i * 0.058, 1.52 + r.r(-0.012, 0.012)); mark(z - 0.087, 1.52, { rx: 62, h: 0.30 }); }
    mark(z1 - 0.55, 1.22); mark(z1 - 0.61, 1.22);
    mark(z1 - 0.70, 1.22, { m: 'concrete_white', h: 0.19, rx: 7 });
    for (let i = 0; i < 12; i++) k.box('concrete_white', x0 + 0.07 + r.r(0, 0.08), 0.004, z1 - 0.70 + r.r(-0.07, 0.07), 0.012, 0.006, 0.012, { ry: r.r(0, 90) });
    // Lámpara de techo
    k.tube('dark', [[0.2, ceil, 5.2], [0.2, 2.12, 5.2]], 0.007, 4); k.lathe('paint_green', 0.2, 1.98, 5.2, [[0.19, 0], [0.17, 0.02], [0.05, 0.14], [0.02, 0.16]], 18, { tint: [0.55, 0.62, 0.5] });
    k.sphere('glow_warm', 0.2, 1.98, 5.2, 0.045, 10); k.light(0.2, 1.85, 5.1, [1, 0.72, 0.40], 1.1, 5, { always: true });
  });
}

// -------------------------------------------------------------------------- piezas que se mueven o se miran
export const WORKS_PROPS = {
  // Hoja suelta del libro de partes: lo que se resalta al mirarlo.
  keeper_page: (k) => { k.bbox('paper', 0, 0.006, 0, 0.17, 0.003, 0.24, 0.001, { tint: [1.04, 1.0, 0.9] }); for (let i = 0; i < 8; i++) k.box('paint_black', -0.004, 0.0082, -0.085 + i * 0.024, 0.12 - (i % 3) * 0.02, 0.001, 0.0035); },
  // Portezuela de servicio: origen en la bisagra, se extiende hacia +x.
  works_gate: (k) => {
    const w = W.gate[1] - W.gate[0] - 0.03;
    for (const h of [0.08, 0.56, 1.02]) k.tube('rust', [[0.02, h, 0], [w, h, 0]], 0.026, 7);
    for (const x of [0.03, w]) k.tube('rust', [[x, 0.0, 0], [x, 1.06, 0]], 0.032, 8);
    for (let x = 0.14; x < w - 0.05; x += 0.11) k.tube('steel', [[x, 0.08, 0], [x, 1.02, 0]], 0.009, 5);
    k.tube('steel_dark', [[w - 0.12, 0.62, -0.02], [w - 0.12, 0.62, -0.06], [w + 0.04, 0.62, -0.06]], 0.012, 5);
    for (const s of [-1, 1]) k.at(chain(T(w / 2, 0.76, s * 0.022), RY(s > 0 ? 0 : 180)), () => { k.bbox('steel_white', 0, 0, 0, 0.56, 0.24, 0.012, 0.004, { tint: [0.9, 0.88, 0.8] }); word(k, 'paint_red', '立入禁止', 0, 0, 0.11, 0.008); });
  },
  // Puerta del cuarto del guarda: origen en la bisagra, hacia +x.
  keeper_door: (k) => {
    const w = W.door[1] - W.door[0] - 0.03;
    for (let i = 0; i < 5; i++) k.bbox('wood_grey', 0.015 + (i + 0.5) * w / 5, 1.035, 0, w / 5 - 0.006, 2.03, 0.045, 0.007, { tint: [0.60 + (i % 3) * 0.06, 0.72, 0.70], grain: 'y' });
    for (const s of [-1, 1]) { for (const h of [0.28, 1.06, 1.80]) k.box('wood_dark', 0.015 + w / 2, h, s * 0.028, w - 0.04, 0.09, 0.014); k.sphere('brass', w - 0.08, 1.0, s * 0.065, 0.032, 10); k.tube('brass', [[w - 0.08, 1.0, s * 0.02], [w - 0.08, 1.0, s * 0.06]], 0.012, 6); }
  },
  // Billete empapado y picado, con el cerco de agua y dos huellas de zapato.
  wet_ticket: (k) => {
    const wet = (x, z, rx, rz, y, t, seed) => { const r = rng(seed), n = 18, rad = Array.from({ length: n }, () => r.r(0.75, 1.15)); for (let i = 0; i < n; i++) { const p = (j) => { const a = j / n * 6.283; return [x + Math.cos(a) * rx * rad[j % n], y, z - Math.sin(a) * rz * rad[j % n]]; }; k.tri('asphalt', [x, y, z], p(i), p(i + 1), { tint: t }); } };
    wet(0, 0, 0.27, 0.21, 0.006, [0.34, 0.36, 0.40], 5);
    for (const [x, z, a] of [[-0.20, 0.34, 6], [0.06, 0.30, -5]]) k.at(chain(T(x, 0, z), RY(a)), () => { wet(0, 0, 0.052, 0.095, 0.008, [0.30, 0.32, 0.36], 8); wet(0, 0.155, 0.04, 0.042, 0.008, [0.30, 0.32, 0.36], 9); });
    k.at(chain(T(0.01, 0.012, -0.01), RY(23)), () => {
      k.bbox('paper', 0, 0, 0, 0.17, 0.005, 0.085, 0.002, { tint: [1.0, 0.86, 0.66] });
      for (const [z, w] of [[-0.022, 0.10], [0.0, 0.13], [0.022, 0.07]]) k.box('paint_black', -0.008, 0.003, z, w, 0.001, 0.007);
      k.lathe('dark', 0.062, 0.0028, -0.022, [[0.010, 0], [0.001, 0.0006]], 10);
      k.box('paint_red', -0.072, 0.003, 0, 0.012, 0.001, 0.075, { tint: [0.8, 0.6, 0.6] });
    });
  },
};
