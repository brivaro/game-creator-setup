// Final del recorrido (capítulos 7 y 8): ofrendas del santuario, la bajada de los billetes, el túnel viejo
// y la estación del mar. regions.mjs hace una llamada por zona; story.mjs toma de aquí los sitios.
import { T, RY, RX, RZ, S, chain, xf, lerp, clamp, rng, linear, offset, smooth, norm } from './lib.mjs';
import * as L from './layout.mjs';
import { H, TUNNEL } from './terrain.mjs';
import * as K from './kit.mjs';
import * as C from './clutter.mjs';
import { write, centred } from './glyphs.mjs';

const DEG = 180 / Math.PI, TAU = Math.PI * 2;

// ---------------------------------------------------------------- Láminas sueltas
// Cuadrilátero con sus propias UV y un peso de viento por vértice (1 sujeto, 0 suelto). a,b,c,d antihorario.
function leafQuad(k, mat, P, UV, W, tint) {
  const g = k.group(mat), u = [0, 1, 2].map((e) => P[1][e] - P[0][e]), v = [0, 1, 2].map((e) => P[3][e] - P[0][e]);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const q = P.map((p, i) => k.vert(g, p, n, UV[i], [tint[0], tint[1], tint[2], W ? W[i] : 1]));
  if (k.det() < 0) g.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); else g.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
}

// Triángulo de agua quieta, mirando arriba, con su fondo en metros: cuanto más, más opaca.
function wetTri(k, a, b, c, depth = 1.7) {
  const g = k.group('water_still'), q = [a, b, c].map((p) => k.vert(g, p, [0, 1, 0], [p[0], p[2]], [1, 1, 1, 1], [depth, 0]));
  // Siempre mirando arriba, venga el triángulo en el sentido que venga.
  const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; g.i.push(...(up ? q : [q[0], q[2], q[1]]));
}

// ---------------------------------------------------------------- Billetes
// Atlas de 4 × 8: las celdas impresas.
const CELLS = [...Array(24).keys(), 25, 26, 27];
const cellUV = (c) => { const u0 = (c % 4) / 4 + 0.005, u1 = (c % 4 + 1) / 4 - 0.005, v0 = Math.floor(c / 4) / 8 + 0.004, v1 = (Math.floor(c / 4) + 1) / 8 - 0.004; return [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]; };
// Hilo: un trozo liso del papel, teñido casi de negro.
const THREAD_UV = [[0.06, 0.793], [0.07, 0.793], [0.07, 0.800], [0.06, 0.800]];
// Billete colgado de su lado corto: arriba en (x,y,z), girado a grados. w0 y w1: peso de viento arriba y abajo.
function ticket(k, x, y, z, a, size, cell, w0, w1, tint) {
  const h = 0.130 * size, hw = 0.0325 * size, c = Math.cos(a / DEG) * hw, s = -Math.sin(a / DEG) * hw, [tl, bl, br, tr] = cellUV(cell);
  // El atlas es apaisado: se gira para que la cabecera quede arriba.
  leafQuad(k, 'ticket', [[x - c, y - h, z - s], [x + c, y - h, z + s], [x + c, y, z + s], [x - c, y, z - s]], [br, tr, tl, bl], [w1, w1, w0, w0], tint);
}
function thread(k, x, y0, y1, z, w0, w1, tint = [0.17, 0.12, 0.09], hw = 0.0022) {
  for (const a of [0, 90]) { const c = a ? 0 : hw, s = a ? hw : 0; leafQuad(k, 'ticket', [[x - c, y1, z - s], [x + c, y1, z + s], [x + c, y0, z + s], [x - c, y0, z - s]], THREAD_UV, [w1, w1, w0, w0], tint); }
}
const paperTone = (r) => { const v = r.r(0.78, 1.05); return [v, v * r.r(0.93, 1.0), v * r.r(0.84, 0.97)]; };
// Sarta: un hilo desde p (en una cuerda) hasta depth metros abajo, con billetes repartidos.
function strand(k, r, p, depth, n) {
  const w = (d) => 1 - clamp(d / 1.7, 0, 1), last = Math.max(0.02, depth - 0.12);
  let d0 = 0;
  for (let i = 0; i < n; i++) {
    const d = n === 1 ? last : lerp(Math.min(0.08, last), last, (i + r.r(0, 0.45)) / (n - 0.55));
    const dd = Math.min(d, last), size = r.r(0.82, 1.12);
    thread(k, p[0], p[1] - d0, p[1] - dd - 0.01, p[2], w(d0), w(dd));
    ticket(k, p[0], p[1] - dd, p[2], r.r(0, 180), size, r.pick(CELLS), w(dd), w(dd + 0.13), paperTone(r));
    d0 = dd + 0.01;
  }
}
const rope = (a, b, sag, n = 14) => (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u)];
const drawRope = (k, f, n, radius = 0.009) => k.tube('rope', Array.from({ length: n + 1 }, (_, i) => f(i / n)), radius, 4, { tint: [0.62, 0.54, 0.40] });

// Marco del camino en los metros s: lateral a la derecha y altura sobre la calzada.
const road = (s, lat = 0, up = 0) => {
  const a = L.along(s - 0.5), b = L.along(s + 0.5), p = L.along(s), dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz) || 1;
  return [p[0] - dz / d * lat, p[1] + up, p[2] + dx / d * lat];
};
// Altura de la calzada de la bajada bajo (x,z): la misma que pinta la cinta de grava.
let ribbonPts = null;
// Altura de lo que ya está dibujado (grava o hierba) bajo un punto: lo caído se posa encima.
const drawnOn = (k, mats) => {
  const cell = new Map(), tris = [];
  for (const m of mats) { const g = k.groups.get(m); if (!g) continue; for (let i = 0; i < g.i.length; i += 3) tris.push([0, 1, 2].map((e) => { const v = g.i[i + e] * 3; return [g.p[v], g.p[v + 1], g.p[v + 2]]; })); }
  for (const t of tris) for (let x = Math.floor(Math.min(t[0][0], t[1][0], t[2][0]) / 2); x <= Math.floor(Math.max(t[0][0], t[1][0], t[2][0]) / 2); x++) for (let z = Math.floor(Math.min(t[0][2], t[1][2], t[2][2]) / 2); z <= Math.floor(Math.max(t[0][2], t[1][2], t[2][2]) / 2); z++) { const key = `${x},${z}`; if (!cell.has(key)) cell.set(key, []); cell.get(key).push(t); }
  return (x, z) => { let best = null; for (const [a, b, c] of cell.get(`${Math.floor(x / 2)},${Math.floor(z / 2)}`) || []) { const D = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]); if (Math.abs(D) < 1e-9) continue; const u = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / D, v = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / D; if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue; const y = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]); if (best === null || y > best) best = y; } return best; };
};
const roadY = (x, z) => {
  ribbonPts ||= linear(L.PATHS.find((p) => p.id === 'bajada').pts.map((p) => [...p]), 0.25);
  let y = 0, best = Infinity; for (const p of ribbonPts) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < best) { best = d; y = p[1]; } }
  return y;
};
const BAJADA = () => ({ s0: L.s('campana') + 10, s1: L.TUN[0] - 2.4 });
// El billete de hoy: solo, a la altura de los ojos, casi al llegar a la boca.
export const todayTicket = () => road(L.TUN[0] - 8.2, 0.22, 1.66);
export const paperSpots = () => [[-62, 13, -8], [-32, 17, -5], [-9, 20, -2]].map(([d, reach, db]) => ({ p: road(L.TUN[0] + d, 0, 1.8), reach, db }));

// ---------------------------------------------------------------- La bajada
export function descent(k) {
  const r = rng(1962), { s0, s1 } = BAJADA(), t = (s) => clamp((s - s0) / (s1 - s0), 0, 1), today = todayTicket();
  const near = (p) => Math.hypot(p[0] - today[0], p[2] - today[2]) < 0.75;
  const post = (s, lat, up) => {
    const p = road(s, lat, up), g = H(p[0], p[2]) - 0.3, lean = r.r(-0.04, 0.04);
    k.tube('bamboo', [[p[0] + lean, g, p[2]], [p[0], p[1] + 0.16, p[2]]], [0.038, 0.026], 6, { tint: [0.55, 0.50, 0.34] });
    for (let y = g + 0.6; y < p[1]; y += 0.55) k.cyl('wood_dark', p[0] + lean * (1 - (y - g) / (p[1] + 0.16 - g)), y, p[2], 0.041 - (y - g) * 0.003, 0.041 - (y - g) * 0.003, 0.016, 6);
    return p;
  };
  // Cuerdas de lado a lado: cada vez más juntas y más cargadas.
  for (let s = s0, n = 0; s < s1 - 0.2; n++) {
    const u = t(s), skew = u < 0.6 ? r.r(-1.4, 1.4) : r.r(-0.35, 0.35);
    const a = post(s, -2.32, 3.18 + r.r(-0.1, 0.25)), b = post(Math.min(s1, s + skew), 2.32, 3.18 + r.r(-0.1, 0.25)), f = rope(a, b, 0.30 + r.r(0, 0.1));
    drawRope(k, f, 14);
    const count = Math.round(lerp(9, 40, u ** 1.3)), curtain = s > L.TUN[0] - 13;
    for (let i = 0; i < count; i++) {
      const p = f((i + r.r(0.15, 0.85)) / count); if (near(p)) continue;
      const ground = road(s)[1], room = p[1] - ground;
      // Hasta el tramo final nada baja de la cabeza; en las últimas cuerdas la cortina roza la cara.
      const low = s > L.TUN[0] - 6.5 ? r.r(1.28, 1.95) : curtain ? r.r(1.88, 2.3) : r.r(2.12, 2.62);
      const depth = clamp(room - low, 0.12, curtain ? 1.7 : lerp(0.35, 0.8, u));
      strand(k, r, p, depth, Math.max(1, Math.round(depth * lerp(2.2, 5.6, u) * r.r(0.7, 1.15))));
    }
    s += curtain ? 0.92 : lerp(5.4, 1.35, u ** 0.85);
  }
  // Paredes de papel a los dos lados, desde media bajada.
  for (const side of [-1, 1]) {
    const from = lerp(s0, s1, 0.30);
    for (let s = from; s < s1 - 0.5; s += 2.9) {
      const e = Math.min(s1, s + 2.9), a = post(s, side * 1.98, 2.42 + r.r(-0.08, 0.08)), b = road(e, side * 1.98, 2.42), f = rope(a, b, 0.07);
      if (e >= s1) post(e, side * 1.98, 2.42);
      drawRope(k, f, 8, 0.007);
      const u = t(s + 1.4), count = Math.round((e - s) / lerp(0.48, 0.115, (u - 0.3) / 0.7));
      for (let i = 0; i < count; i++) {
        const p = f((i + r.r(0.2, 0.8)) / count), y = road(s + (e - s) * i / count)[1], depth = p[1] - y - r.r(lerp(1.55, 0.45, u), 1.85);
        if (depth < 0.15) continue;
        strand(k, r, p, depth, Math.max(1, Math.round(depth * lerp(2.5, 5.4, u))));
      }
    }
  }
  // Atados a la barandilla como los papeles de un santuario.
  const bajada = L.PATHS.find((p) => p.id === 'bajada').pts, rail = linear(offset(bajada.slice(5), 1.75), 0.13);
  for (const p of rail) {
    const s = L.sAt(p[0], p[2]); if (s < s0 + 12 || s > s1 || r() > 0.15 + 0.85 * t(s)) continue;
    const y = p[1] + 0.62, a = r.r(0, 180);
    thread(k, p[0], y + 0.04, y - 0.05, p[2], 1, 0.9, [0.5, 0.42, 0.3]);
    ticket(k, p[0], y - 0.04, p[2], a, r.r(0.7, 0.95), r.pick(CELLS), 0.9, 0.75, paperTone(r));
  }
  // Los caídos: en la grava y entre la hierba.
  const floor = drawnOn(k, ['gravel', 'terrain']);
  for (let s = s0 + 4; s < s1 + 2; s += 0.5) {
    const n = Math.round(lerp(0.3, 17, t(s) ** 2.4) + r.r(-0.4, 0.4));
    for (let i = 0; i < n; i++) {
      const at = s + r.r(0, 0.5), lat = r() < 0.4 ? r.r(-1.15, 1.15) : (r() < 0.5 ? -1 : 1) * r.r(0.7, 1.28);
      const p = road(at, lat), q = road(at + 0.25, lat);
      const a = r.r(0, TAU), c = Math.cos(a) * 0.072, d = Math.sin(a) * 0.072, e = -d * 0.5, g = c * 0.5, dir = [q[0] - p[0], q[2] - p[2]], dl = Math.hypot(...dir) || 1;
      const yy = (dx, dz) => (floor(p[0] + dx, p[2] + dz) ?? H(p[0] + dx, p[2] + dz) - 0.012) + 0.006 + r.r(0, 0.004);
      const P = [[-c - e, -d - g], [-c + e, -d + g], [c + e, d + g], [c - e, d - g]].map(([dx, dz]) => [p[0] + dx, yy(dx, dz), p[2] + dz]);
      const uv = cellUV(r.pick(CELLS)), v = r.r(0.95, 1.4);
      leafQuad(k, 'ticket', P, uv, null, [v, v * 0.93, v * 0.82]);
    }
  }
  // El de hoy, con hilo rojo.
  { const top = today[1] + 1.5, a = post(L.TUN[0] - 8.2, -2.32, top - road(L.TUN[0] - 8.2)[1]), b = post(L.TUN[0] - 8.2, 2.32, top - road(L.TUN[0] - 8.2)[1]); drawRope(k, rope(a, b, 0), 6);
    thread(k, today[0], top, today[1], today[2], 1, 0.55, [0.85, 0.06, 0.04], 0.004);
    const f = road(L.TUN[0] - 9.2, 0.22), face = Math.atan2(f[0] - today[0], f[2] - today[2]) * DEG;
    ticket(k, today[0], today[1], today[2], face, 2.4, 2, 0.75, 0.6, [1.7, 1.66, 1.55]); }
  // Faroles bajos al principio; más abajo solo queda el que llevas.
  for (const [ds, lat] of [[8, -1.52], [26, 1.5], [45, -1.52]]) {
    const p = road(L.s('campana') + ds, lat), y = H(p[0], p[2]);
    const yy = Math.max(y, p[1] - 0.12);
    k.box('stone_cut', p[0], (yy + 0.03 + y - 0.2) / 2, p[2], 0.34, yy + 0.03 - y + 0.2, 0.34);
    k.at(T(p[0], yy + 0.02, p[2]), () => { C.andon(k, { lit: true }); k.solid('muro', 0, 0.3, 0, 0.26, 0.6, 0.26); });
    k.light(p[0], yy + 0.75, p[2], [1, 0.68, 0.36], 0.9, 5.5, { always: true });
  }
}

// ---------------------------------------------------------------- Santuario
const G = 39.98; // enlosado y grava del patio
const HONDEN = chain(T(589.5, 39.95, -332.5), RY(180));
export const OMIKUJI = xf(HONDEN, [-2.75, 1.85, 2.15]);
export const EMA_STAND = [596.75, G, -337.4];
const INARI = [603.4, G, -333.4];

function fan(k, mat, cx, y, cz, R, r, o = {}) {
  const n = o.n || 12, P = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = R * r.r(0.55, 1.15); return [cx + Math.cos(a) * q * (o.sx || 1), y, cz + Math.sin(a) * q * (o.sz || 1)]; });
  for (let i = 0; i < n; i++) k.tri(mat, [cx, y, cz], P[(i + 1) % n], P[i], { tint: o.tint });
}
const candle = (k, x, y, z, h, lit) => {
  k.lathe('paper', x, y, z, [[0.001, 0], [0.032, 0], [0.020, 0.010], [0.016, h * 0.6], [0.018, h], [0.010, h - 0.006], [0.001, h - 0.008]], 9, { tint: [1.0, 0.93, 0.74] });
  k.tube('paint_black', [[x, y + h - 0.008, z], [x + 0.003, y + h + 0.012, z]], 0.002, 4);
  if (lit) k.lathe('glow_warm', x + 0.002, y + h + 0.006, z, [[0.001, 0], [0.009, 0.010], [0.007, 0.022], [0.001, 0.042]], 8);
};
const shide = (k, x, y, z, s = 1) => { for (let i = 0; i < 4; i++) { const xx = x + (i % 2 ? 0.035 : -0.035) * s, yy = y - i * 0.085 * s; k.quad('paper', [xx - 0.035 * s, yy - 0.10 * s, z + i * 0.002], [xx + 0.035 * s, yy - 0.10 * s, z + i * 0.002], [xx + 0.035 * s, yy, z + i * 0.002], [xx - 0.035 * s, yy, z + i * 0.002]); k.quad('paper', [xx + 0.035 * s, yy - 0.10 * s, z + i * 0.002 - 0.001], [xx - 0.035 * s, yy - 0.10 * s, z + i * 0.002 - 0.001], [xx - 0.035 * s, yy, z + i * 0.002 - 0.001], [xx + 0.035 * s, yy, z + i * 0.002 - 0.001]); } };
const bib = (k, y, z, s, tilt = -8) => k.at(chain(T(0, y, z), RX(tilt), S(s)), () => {
  const P = [[-0.5, 0], [-0.62, -0.42], [-0.34, -0.78], [0, -0.9], [0.34, -0.78], [0.62, -0.42], [0.5, 0]];
  for (let i = 0; i < P.length - 1; i++) { const a = [P[i][0] * 0.34, P[i][1] * 0.34, -Math.abs(P[i][0]) * 0.09], b = [P[i + 1][0] * 0.34, P[i + 1][1] * 0.34, -Math.abs(P[i + 1][0]) * 0.09], c = [0, -0.04, 0.035]; k.tri('cloth_red', c, a, b); k.tri('cloth_red', c, b, a); }
  k.tube('cloth_red', [[-0.19, 0.01, -0.06], [-0.08, 0.02, 0.02], [0.08, 0.02, 0.02], [0.19, 0.01, -0.06]], 0.018, 6);
});
const chochin = (k, x, y, z, R, h, name) => {
  k.tube('rope', [[x, y + 0.01, z], [x, y - 0.06, z]], 0.006, 4);
  k.at(T(x, y - h - 0.05, z), () => { K.paperLamp(k, R, h); k.cyl('wood_dark', 0, h - 0.005, 0, R * 0.62, R * 0.62, 0.035, 12);
    if (name) [...name].forEach((c, i) => { const y0 = h * 0.62 - i * R * 0.62, t = Math.max(0, Math.min(1, (y0 + R * 0.33) / h)); k.at(T(0, 0, R * (0.62 + 0.38 * Math.sin(t * Math.PI)) + 0.002), () => write(k, 'paint_black', c, -R * 0.34, y0, R * 0.66, { w: 0.07 })); });
  });
};

export function shrine(k) {
  const r = rng(77);
  // --- La sala: ofrendas, cuerda sagrada y grullas, vistas desde el porche.
  k.at(HONDEN, () => {
    const F = 1.0, Y = F + 0.62;
    k.bbox('wood', 0, Y - 0.03, -1.22, 2.3, 0.055, 0.52, 0.008, { tint: [1.18, 1.05, 0.86] });
    for (const x of [-1.08, 1.08]) for (const z of [-1.42, -1.02]) k.box('wood', x, (F - 0.02 + Y - 0.05) / 2, z, 0.06, Y - 0.05 - F + 0.02, 0.06);
    k.quad('cloth_red', [-1.15, Y - 0.30, -0.955], [1.15, Y - 0.30, -0.955], [1.15, Y - 0.03, -0.955], [-1.15, Y - 0.03, -0.955]);
    // Bandejas de madera blanca: arroz, sal, mochi, fruta de verano.
    for (const x of [-0.72, -0.24, 0.24, 0.72]) k.at(T(x, Y - 0.004, -1.16), () => { k.cyl('wood', 0, 0, 0, 0.06, 0.05, 0.085, 10, { tint: [1.3, 1.2, 1.0] }); k.bbox('wood', 0, 0.095, 0, 0.27, 0.022, 0.25, 0.004, { tint: [1.35, 1.24, 1.02] }); });
    k.at(T(-0.72, Y + 0.10, -1.16), () => k.lathe('paper', 0, 0, 0, [[0.001, 0], [0.085, 0], [0.06, 0.035], [0.001, 0.068]], 14, { tint: [1.15, 1.14, 1.1] }));
    k.at(T(-0.24, Y + 0.10, -1.16), () => { k.sphere('paper', 0, 0.035, 0, 0.09, 14, { sy: 0.48 }); k.sphere('paper', 0, 0.095, 0, 0.065, 14, { sy: 0.5 }); k.sphere('paint_yellow', 0, 0.148, 0, 0.030, 10); k.quad('leaf_plain', [-0.005, 0.176, 0], [0.055, 0.178, 0.022], [0.075, 0.186, 0], [0.04, 0.182, -0.022]); });
    k.at(T(0.24, Y + 0.10, -1.16), () => { for (const [x, z, y] of [[-0.06, 0, 0.045], [0.06, 0.01, 0.045], [0, -0.02, 0.105]]) k.sphere('paint_red', x, y, z, 0.046, 10, { tint: [1.35, 0.8, 0.72] }); });
    k.at(T(0.72, Y + 0.10, -1.16), () => { k.tube('paint_green', [[-0.10, 0.024, -0.04], [0, 0.028, -0.02], [0.10, 0.03, 0.01]], [0.018, 0.024, 0.016], 8); k.tube('paint_green', [[-0.09, 0.022, 0.04], [0.02, 0.025, 0.05], [0.09, 0.026, 0.03]], [0.016, 0.022, 0.015], 8); k.sphere('paint_red', 0.0, 0.068, 0.0, 0.036, 10); });
    for (const x of [-1.02, 1.02]) { k.at(T(x, Y - 0.004, -1.12), () => { k.lathe('tile', 0, 0, 0, [[0.001, 0], [0.04, 0], [0.065, 0.05], [0.055, 0.12], [0.02, 0.16], [0.018, 0.20], [0.028, 0.215], [0.001, 0.214]], 14); }); }
    // Candeleros, incienso y vara de papeles.
    for (const x of [-0.5, 0.5]) { k.cyl('brass', x, Y - 0.005, -1.02, 0.045, 0.02, 0.03, 10); k.cyl('brass', x, Y + 0.02, -1.02, 0.008, 0.008, 0.12, 6); k.cyl('brass', x, Y + 0.135, -1.02, 0.02, 0.035, 0.012, 10); candle(k, x, Y + 0.142, -1.02, x < 0 ? 0.11 : 0.05, true); }
    k.lathe('brass', 0, Y - 0.004, -1.0, [[0.001, 0], [0.055, 0], [0.085, 0.07], [0.07, 0.075], [0.06, 0.06], [0.001, 0.062]], 16);
    for (const [x, z, h] of [[-0.02, -1.0, 0.16], [0.012, -0.985, 0.11], [0.03, -1.02, 0.135]]) { k.tube('bamboo', [[x, Y + 0.05, z], [x, Y + 0.05 + h, z]], 0.0028, 4, { tint: [0.4, 0.5, 0.3] }); k.sphere('glow_red', x, Y + 0.05 + h, z, 0.004, 5); }
    for (const x of [-1.32, 1.32]) { k.cyl('wood', x, F - 0.01, -1.1, 0.07, 0.09, 0.11, 10); k.tube('wood', [[x, F + 0.08, -1.1], [x, F + 1.35, -1.1]], 0.012, 6); shide(k, x - 0.05, F + 1.36, -1.085, 1.2); shide(k, x + 0.05, F + 1.36, -1.08, 1.2); }
    // Grullas de papel ensartadas.
    for (const [x, z] of [[-1.28, 0.16], [-1.08, 0.20], [1.10, 0.18], [1.30, 0.14]]) { const top = F + 3.172; k.tube('rope', [[x, top, z], [x, top - 1.5, z]], 0.003, 4);
      for (let i = 0; i < 24; i++) { const y = top - 0.15 - i * 0.056, a = i * 47, m = ['paint_red', 'paint_yellow', 'paper', 'paint_teal', 'paint_cream', 'petal'][(i + Math.round(x * 5) + 60) % 6]; k.at(chain(T(x, y, z), RY(a), RZ(r.r(-14, 14))), () => { for (const e of [-1, 1]) { k.tri(m, [0, -0.012, 0], [e * 0.062, 0.022, 0], [0, 0.012, 0.02]); k.tri(m, [0, -0.012, 0], [0, 0.012, 0.02], [e * 0.062, 0.022, 0]); k.tri(m, [0, -0.012, 0], [e * 0.062, 0.022, 0], [0, 0.012, -0.02]); k.tri(m, [0, 0.012, -0.02], [e * 0.062, 0.022, 0], [0, -0.012, 0]); } }); } }
    // Cuerda sagrada sobre el hueco de la sala.
    k.at(T(0, 0, 0.47), () => K.shimenawa(k, 2.8, F + 2.72));
    // Monedas sobre el cajón de limosnas.
    for (let i = 0; i < 9; i++) k.cyl(i % 3 ? 'brass' : 'steel', r.r(-0.6, 0.6), F + 0.833, 2.0 + r.r(-0.24, 0.24), 0.017, 0.017, 0.007, 10);
    // Faroles de papel bajo el alero, cada uno con un nombre.
    k.box('wood_dark', 0, F + 2.93, 3.30, 8.2, 0.07, 0.07);
    for (const x of [-4.06, 4.06]) k.box('wood_dark', x, F + 2.93, 3.14, 0.09, 0.07, 0.40);
    [['はな', -3.3], ['きよ', -2.45], ['げん', -1.65], ['さとる', 1.65], ['おつね', 2.45], ['みお', 3.3]].forEach(([n, x]) => chochin(k, x, F + 2.93, 3.30, 0.17, 0.44, n));
    k.light(-2.4, F + 2.2, 3.5, [1, 0.70, 0.40], 1.1, 6); k.light(2.4, F + 2.2, 3.5, [1, 0.70, 0.40], 1.1, 6);
    // El cajón de oráculos: cómoda de cajoncitos y el cilindro de las varillas.
    k.at(T(-2.75, F, 2.05), () => {
      k.bbox('wood_dark', 0, 0.06, 0, 0.74, 0.14, 0.36, 0.008); k.bbox('wood', 0, 0.47, 0, 0.70, 0.70, 0.32, 0.010, { tint: [0.86, 0.66, 0.46] }); k.bbox('wood_dark', 0, 0.85, 0, 0.78, 0.05, 0.40, 0.006);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -0.255 + i * 0.17, y = 0.22 + j * 0.165, open = i === 2 && j === 1; k.bbox('wood', x, y, open ? 0.23 : 0.166, 0.155, 0.148, 0.02, 0.004, { tint: [0.98, 0.78, 0.55] }); if (open) { k.box('wood_dark', x, y - 0.055, 0.19, 0.13, 0.012, 0.085); k.box('paper', x, y - 0.045, 0.20, 0.06, 0.006, 0.10, { rx: -8 }); } k.sphere('steel_dark', x, y - 0.02, (open ? 0.23 : 0.166) + 0.014, 0.012, 7); k.box('paper', x, y + 0.035, (open ? 0.23 : 0.166) + 0.012, 0.06, 0.035, 0.003); k.at(T(0, 0, (open ? 0.23 : 0.166) + 0.0145), () => write(k, 'paint_black', String(13 - j * 4 + i), x - 0.022, y + 0.022, 0.024, { w: 0.08 })); }
      k.at(T(-0.14, 0.875, 0.01), () => { k.cyl('wood_red', 0, 0, 0, 0.085, 0.078, 0.26, 6); k.cyl('brass', 0, 0.255, 0, 0.082, 0.082, 0.014, 6); k.tube('bamboo', [[0.02, 0.23, 0], [0.085, 0.345, 0.02]], 0.007, 5, { tint: [1.2, 1.05, 0.7] }); });
      k.at(T(0.19, 0.878, 0.02), () => { k.box('wood', 0, 0.06, -0.0096, 0.24, 0.17, 0.016, { tint: [1.2, 1.1, 0.9] }); centred(k, 'paint_red', 'おつげ', 0.065, 0.040, { w: 0.09 }); });
      k.solid('muro', 0, 0.45, 0, 0.78, 0.9, 0.40);
    });
  });
  // --- Zorros guardianes con babero.
  for (const x of [585, 594]) k.at(chain(T(x, 39.95, -340.2), RY(180)), () => bib(k, 1.46, 0.235, 1.15, -12));
  // --- Rincón de Inari: escalones de piedra, zorros pequeños y puertas rojas en fila.
  k.at(chain(T(...INARI), RY(180)), () => {
    for (let i = 0; i < 3; i++) { k.bbox('stone_cut', 0, 0.09 + i * 0.19, -i * 0.34, 2.5 - i * 0.2, 0.22, 0.42, 0.012, { tint: [0.9, 0.92, 0.86] }); }
    k.bbox('stone_cut', 0, 0.23, -0.54, 2.1, 0.5, 0.30, 0.008, { tint: [0.8, 0.82, 0.76] });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6 - i; j++) { const x = (j - (5 - i) / 2) * 0.35 + r.r(-0.04, 0.04), y = 0.19 + i * 0.19, z = -i * 0.34 + r.r(-0.03, 0.05), s = r.r(0.40, 0.55);
      k.at(chain(T(x, y, z), RY(r.r(-14, 14))), () => { C.fox(k, s); bib(k, 0.335 * s / 1, 0.125 * s, 0.52 * s / 0.5, -14); }); }
    k.at(T(0, 0.58, -0.78), () => { k.bbox('wood_red', 0, 0.24, 0, 0.56, 0.50, 0.34, 0.01); k.box('dark', 0, 0.22, 0.175, 0.26, 0.30, 0.012); for (const e of [-1, 1]) k.quad('roof', ...(e > 0 ? [[-0.40, 0.46, 0.28], [0.40, 0.46, 0.28], [0.40, 0.66, 0], [-0.40, 0.66, 0]] : [[0.40, 0.46, -0.28], [-0.40, 0.46, -0.28], [-0.40, 0.66, 0], [0.40, 0.66, 0]])); k.box('wood_dark', 0, 0.665, 0, 0.84, 0.035, 0.07); k.box('wood_dark', 0, 0.52, 0, 0.54, 0.09, 0.36); for (const e of [-1, 1]) k.tri('wood_dark', ...(e > 0 ? [[-0.28, 0.55, 0.19], [0.28, 0.55, 0.19], [0, 0.65, 0.04]] : [[0.28, 0.55, -0.19], [-0.28, 0.55, -0.19], [0, 0.65, -0.04]])); });
    k.box('stone_cut', 0, 0.28, -0.80, 0.70, 0.62, 0.44);
    for (let i = 0; i < 6; i++) { const z = 0.46 + i * 0.30, h = 1.16 + i * 0.015; for (const e of [-1, 1]) { k.cyl('wood_red', e * 0.43, -0.03, z, 0.04, 0.034, h + 0.03, 10); k.cyl('paint_black', e * 0.43, -0.03, z, 0.05, 0.046, 0.15, 10); } k.box('wood_red', 0, h - 0.17, z, 0.98, 0.05, 0.035); k.bbox('wood_red', 0, h + 0.005, z, 1.10, 0.065, 0.075, 0.01); k.box('paint_black', 0, h + 0.05, z, 1.18, 0.028, 0.095); }
    for (const e of [-1, 1]) { k.at(T(e * 0.95, 0.20, 0.06), () => { candle(k, 0, 0, 0, 0.09, true); candle(k, 0.07, 0, 0.02, 0.05, false); }); k.cyl('tile', e * 1.12, 0.19, 0.02, 0.03, 0.035, 0.05, 10); }
    k.light(0, 0.9, 0.5, [1, 0.62, 0.32], 0.9, 4);
    k.solid('muro', 0, 0.5, -0.4, 2.5, 1.0, 1.1);
  });
  // --- Tablón de ema escritas, grandes y legibles, junto a los escalones.
  k.at(chain(T(...EMA_STAND), RY(196)), () => {
    for (const x of [-1.02, 1.02]) { k.bbox('wood_red', x, 0.90, 0, 0.11, 1.84, 0.11, 0.012); k.bbox('stone_cut', x, 0.06, 0, 0.24, 0.16, 0.24, 0.01); }
    for (const y of [1.28, 1.78]) k.bbox('wood', 0, y, 0, 2.1, 0.06, 0.05, 0.006);
    k.box('roof', 0, 1.94, 0.02, 2.40, 0.06, 0.42, { rx: 8 }); k.box('wood_dark', 0, 1.90, 0, 2.2, 0.05, 0.10);
    const words = [['かえって', 'きて'], ['おかあさん', 'いる'], ['あのこに', 'あいたい'], ['うみは', 'もういらない'], ['いつ', 'かえるの'], ['また', 'あおうね'], ['ゆるして', 'はな'], ['うみから', 'かえして']];
    words.forEach((w, i) => { const x = -0.69 + (i % 4) * 0.46 + r.r(-0.02, 0.02), y = i < 4 ? 1.78 : 1.28, z = 0.05;
      k.at(chain(T(x, y, z), RZ(r.r(-5, 5))), () => {
        k.tube('cloth_red', [[-0.06, -0.09, 0.006], [0, 0.028, -0.02], [0.06, -0.09, 0.006]], 0.004, 4);
        const t = [r.r(1.5, 1.8), r.r(1.35, 1.55), r.r(1.05, 1.25)];
        k.box('wood', 0, -0.225, 0, 0.40, 0.20, 0.016, { tint: t });
        k.tri('wood', [-0.2, -0.127, 0.008], [0.2, -0.127, 0.008], [0, -0.066, 0.008], { tint: t }); k.tri('wood', [0.2, -0.127, -0.008], [-0.2, -0.127, -0.008], [0, -0.066, -0.008], { tint: t });
        k.at(T(0, 0, 0.0086), () => w.forEach((line, j) => centred(k, j && i % 3 === 0 ? 'paint_red' : 'paint_black', line, -0.188 - j * 0.066, w[j].length > 5 ? 0.048 : 0.058, { w: 0.11, gap: 0.08 })));
      });
    });
    k.solid('muro', 0, 0.9, 0, 2.2, 1.8, 0.16);
  });
  // --- Faroles tendidos sobre el enlosado.
  for (const [a, b] of [[[595.2, -357.2], [601.2, -356.2]], [[592.2, -346.6], [598.6, -350.2]]]) {
    for (const [x, z] of [a, b]) { k.bbox('wood_dark', x, G + 1.58, z, 0.10, 3.2, 0.10, 0.012); k.bbox('stone_cut', x, G + 0.05, z, 0.26, 0.16, 0.26, 0.01); k.solid('muro', x, G + 1.5, z, 0.12, 3, 0.12); }
    const f = rope([a[0], G + 3.14, a[1]], [b[0], G + 3.14, b[1]], 0.20), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * DEG;
    drawRope(k, f, 14);
    for (let i = 1; i <= 7; i++) { const p = f(i / 8); k.at(chain(T(...p), RY(ry)), () => chochin(k, 0, 0, 0, 0.14, 0.34, ['う', 'み', 'ま', 'つ', 'り', 'の', 'よ'][i - 1])); }
    const m = f(0.5); k.light(m[0], m[1] - 0.7, m[2], [1, 0.70, 0.40], 1.2, 7);
  }
  // --- Hojas a medio barrer: un lado limpio, el montón y la escoba donde la dejaron.
  const leaf = (x, y, z, a, s, t) => { const c = Math.cos(a) * s, d = Math.sin(a) * s; k.quad('paper', [x - c, y, z - d], [x - d * 0.5, y + 0.004, z + c * 0.5], [x + c, y + r.r(0, 0.012), z + d], [x + d * 0.5, y + 0.004, z - c * 0.5], { tint: t }); };
  const tone = () => r.pick([[0.42, 0.17, 0.04], [0.30, 0.11, 0.03], [0.55, 0.32, 0.05], [0.20, 0.08, 0.03], [0.22, 0.24, 0.05]]);
  const PILE = [601.9, -350.6];
  for (let i = 0; i < 9000; i++) {
    const x = r.r(591, 610), z = r.r(-359, -343);
    // Barrido: la franja del montón hacia el torii.
    const swept = x > 599.4 && x < 606 && z < -351.6 && z > -359 || x > 603 && x < 607 && z > -352 && z < -347.5;
    if (swept && r() < 0.97) continue;
    if (Math.hypot(x - PILE[0], z - PILE[1]) < 0.55) continue;
    const drift = Math.sin(x * 1.7) * Math.cos(z * 2.3); if (drift < 0 && r() < 0.65) continue;
    leaf(x, G + 0.006 + r.r(0, 0.008), z, r.r(0, TAU), r.r(0.05, 0.095), tone());
  }
  for (let i = 0; i < 2200; i++) { const a = r.r(0, TAU), q = r() ** 0.7 * 0.78, h = 0.34 * (1 - (q / 0.84) ** 2); leaf(PILE[0] + Math.cos(a) * q, G + r.r(0, Math.max(0.01, h)) * 0.97, PILE[1] + Math.sin(a) * q * 0.8, r.r(0, TAU), r.r(0.05, 0.085), tone()); }
  fan(k, 'paper', PILE[0], G + 0.012, PILE[1], 0.68, r, { tint: [0.28, 0.12, 0.03] });
  // Surcos de la escoba en la grava.
  for (let i = 0; i < 16; i++) { const z = -358.6 + i * 0.44, x = 600.4 + r.r(-0.3, 0.3); k.tube('soil', [[x, G - 0.004, z], [x + 1.4, G + 0.002, z + 0.34], [x + 2.7, G - 0.004, z + 0.40]], 0.007, 4, { tint: [1.5, 1.4, 1.25] }); }
  k.at(chain(T(PILE[0] + 0.98, G + 0.065, PILE[1] + 0.45), RY(40), RZ(84)), () => k.at(T(0, -0.15, 0), () => C.broom(k)));
  k.at(chain(T(PILE[0] + 1.2, G - 0.008, PILE[1] - 0.55), RY(20)), () => C.bucket(k, { mat: 'wood' }));
}

// ---------------------------------------------------------------- Túnel viejo
export const OPEN_CASES = [[6, -1], [19, -1], [30, 1], [55, 1], [72, -1], [83, 1]];
const NICHES = [[4, 1], [19, 1], [31, -1], [57, 1], [72, 1], [82, -1], [97, -1]];
const DRAWINGS = [[16, -1, 'alone'], [42, 1, 'train'], [68, -1, 'man'], [94, 1, 'hands']];

// Trazos de cera planos sobre el papel (plano xy, miran a +z).
function crayonArt(k, kind, r) {
  // Cada color en su capa: dos ceras que se cruzan no comparten plano.
  const LAYER = ['paint_green', 'paint_blue', 'paint_black', 'paint_red', 'paint_yellow'];
  const line = (m, P, w = 0.016) => { const Q = [], z = LAYER.indexOf(m) * 0.026; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 4; j++) { const t = j / 4; Q.push([lerp(P[i][0], P[i + 1][0], t) + r.r(-0.006, 0.006), lerp(P[i][1], P[i + 1][1], t) + r.r(-0.006, 0.006)]); } Q.push(P.at(-1)); for (let i = 0; i < Q.length - 1; i++) { const [a, b] = [Q[i], Q[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w; k.quad(m, [a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z], [a[0] + nx, a[1] + ny, z], {}); } };
  const oval = (m, x, y, R) => line(m, Array.from({ length: 13 }, (_, i) => [x + Math.cos(i / 12 * TAU) * R * (1 + 0.1 * Math.sin(i * 2.7)), y + Math.sin(i / 12 * TAU) * R]));
  const man = (x, s) => { oval('paint_black', x, 1.12 * s, 0.11); line('paint_blue', [[x - 0.15, 1.20 * s], [x + 0.15, 1.21 * s], [x + 0.10, 1.33 * s], [x - 0.10, 1.31 * s], [x - 0.15, 1.20 * s]]); for (let i = 0; i < 5; i++) line('paint_blue', [[x - 0.09, 1.22 * s + i * 0.022], [x + 0.09, 1.23 * s + i * 0.022]]); line('paint_blue', [[x, 1.0 * s], [x - 0.02, 0.45 * s], [x - 0.15, 0.02]], 0.022); line('paint_blue', [[x - 0.02, 0.45 * s], [x + 0.12, 0.0]], 0.022); line('paint_blue', [[x - 0.22, 0.75 * s], [x, 0.9 * s], [x + 0.22, 0.72 * s]]); line('paint_red', [[x - 0.04, 1.08 * s], [x, 1.07 * s], [x + 0.045, 1.085 * s]], 0.01); };
  const child = (x) => { oval('paint_black', x, 0.62, 0.09); line('paint_red', [[x, 0.53], [x, 0.24], [x - 0.09, 0.02]]); line('paint_red', [[x, 0.24], [x + 0.10, 0.0]]); line('paint_red', [[x - 0.14, 0.38], [x, 0.46], [x + 0.14, 0.40]]); };
  if (kind === 'train') {
    line('paint_green', [[-0.72, 0.35], [0.7, 0.33], [0.74, 0.86], [-0.68, 0.9], [-0.72, 0.35]], 0.022);
    for (let i = 0; i < 4; i++) { const x = -0.57 + i * 0.32; line('paint_black', [[x, 0.55], [x + 0.21, 0.56], [x + 0.2, 0.77], [x, 0.76], [x, 0.55]]); for (let j = 0; j < 5; j++) line('paint_yellow', [[x + 0.02, 0.575 + j * 0.038], [x + 0.19, 0.585 + j * 0.038]], 0.018); }
    for (const x of [-0.42, 0.42]) { oval('paint_black', x, 0.26, 0.08); oval('paint_black', x, 0.26, 0.03); }
    for (const y of [0.08, -0.06]) line('paint_blue', Array.from({ length: 22 }, (_, i) => [-0.92 + i * 0.087, y + 0.04 * Math.sin(i * 1.4)]));
  }
  if (kind === 'alone') { child(0); oval('paint_yellow', 0.68, 1.3, 0.15); oval('paint_yellow', 0.68, 1.3, 0.08); for (let i = 0; i < 8; i++) line('paint_yellow', [[0.68 + Math.cos(i * 0.785) * 0.20, 1.3 + Math.sin(i * 0.785) * 0.20], [0.68 + Math.cos(i * 0.785) * 0.30, 1.3 + Math.sin(i * 0.785) * 0.30]]); line('paint_blue', Array.from({ length: 12 }, (_, i) => [-0.2 + i * 0.1, -0.05 + 0.03 * Math.sin(i * 1.7)])); }
  if (kind === 'man') man(0, 1.25);
  if (kind === 'hands') { man(-0.26, 1.25); child(0.32); line('paint_blue', [[-0.26, 1.05], [-0.04, 0.62], [0.08, 0.45]]); line('paint_red', [[0.32, 0.46], [0.18, 0.46], [0.08, 0.45]]); }
}
const sheet = (k, w, h, tint) => {
  k.quad('paper', [-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], { tint });
  for (const [x, y, a] of [[-1, 1, 45], [1, 1, -45], [-1, -1, -40], [1, -1, 40]]) k.at(chain(T(x * (w / 2 - 0.015), y * (h / 2 - 0.015), 0.004), RZ(a)), () => k.quad('paper', [-0.05, -0.018, 0], [0.05, -0.018, 0], [0.05, 0.018, 0], [-0.05, 0.018, 0], { tint: [0.80, 0.66, 0.36] }));
};

const hatStraw = (k) => { k.lathe('bamboo', 0, 0, 0, [[0.17, 0.008], [0.16, 0.002], [0.088, 0.012], [0.082, 0.07], [0.06, 0.092], [0.001, 0.095]], 20, { tint: [1.15, 0.94, 0.55] }); k.lathe('cloth_red', 0, 0.018, 0, [[0.089, 0], [0.086, 0.022]], 20); };
const folded = (k, mat, x, y, z, w, d, ry, tint, n = 2) => k.at(chain(T(x, y, z), RY(ry)), () => { for (let i = 0; i < n; i++) k.bbox(mat, i * 0.006, 0.014 + i * 0.026, -i * 0.004, w - i * 0.012, 0.028, d - i * 0.012, 0.012, { tint }); });
function openCase(k, r, v) {
  const w = 0.70, d = 0.44, h = 0.17, m = ['wood', 'paint_red', 'wood_dark', 'paint_teal', 'cloth_indigo', 'bark'][v % 6], t = [0.85, 0.74, 0.62];
  k.box(m, 0, 0.016, 0, w, 0.032, d, { tint: t });
  for (const e of [-1, 1]) { k.bbox(m, 0, h / 2, e * (d / 2 - 0.012), w, h, 0.024, 0.006, { tint: t }); k.bbox(m, e * (w / 2 - 0.012), h / 2, 0, 0.024, h, d - 0.04, 0.006, { tint: t }); }
  k.box('cloth_plain', 0, 0.038, 0, w - 0.06, 0.012, d - 0.06, { tint: [0.9, 0.82, 0.62] });
  // La tapa, abierta y vencida contra la pared.
  k.at(chain(T(0, h - 0.008, -d / 2 + 0.008), RX(-12)), () => {
    k.bbox(m, 0, d / 2, -0.016, w, d, 0.028, 0.008, { tint: t }); k.box('cloth_plain', 0, d / 2, 0.002, w - 0.06, d - 0.06, 0.006, { tint: [0.9, 0.82, 0.62] });
    for (const x of [-0.22, 0.22]) k.tube('bark', [[x, 0.04, 0.012], [x * 0.96, d - 0.04, 0.012]], 0.009, 5);
    k.at(T(0.06, d * 0.55, 0.008), () => { k.box('paper', 0, 0, 0, 0.17, 0.085, 0.004); centred(k, 'paint_black', '1961', -0.018, 0.04, { w: 0.08 }); });
    if (v % 2) k.at(T(-0.16, d * 0.62, 0.009), () => { k.box('paper', 0, 0, 0, 0.13, 0.16, 0.004, { tint: [0.9, 0.86, 0.74] }); k.box('steel_dark', 0, 0.006, 0.003, 0.11, 0.12, 0.002, { tint: [1.4, 1.2, 0.9] }); for (const [x, y, s] of [[-0.022, 0.0, 0.017], [0.024, -0.014, 0.012]]) { k.sphere('dark', x, y + s * 1.4, 0.004, s * 0.7, 8, { sy: 1 }); k.box('dark', x, y - s * 0.4, 0.004, s * 1.4, s * 2.4, 0.003); } });
  });
  for (const x of [-0.24, 0.24]) k.box('brass', x, h - 0.03, d / 2 + 0.002, 0.05, 0.045, 0.012);
  // Ropa de verano doblada.
  const Y = 0.042;
  if (v % 3 === 0) { folded(k, 'cloth_indigo', -0.16, Y, 0.0, 0.30, 0.32, 4, [1.1, 1.1, 1.2], 3); for (let i = 0; i < 16; i++) k.cyl('paper', -0.28 + (i % 4) * 0.075 + (Math.floor(i / 4) % 2) * 0.03, Y + 0.082, -0.10 + Math.floor(i / 4) * 0.065, 0.011, 0.011, 0.003, 8); folded(k, 'cloth_white', 0.17, Y, -0.02, 0.28, 0.30, -6, [0.94, 0.92, 0.86], 2); k.at(chain(T(0.16, Y + 0.056, -0.02), RY(-6)), () => { for (const e of [-1, 1]) k.tri('cloth_white', [0, 0.004, -0.07], [e * 0.062, 0.006, -0.13], [e * 0.008, 0.006, -0.145]); for (let i = 0; i < 4; i++) k.sphere('steel_white', 0, 0.004, -0.05 + i * 0.05, 0.007, 6); }); }
  else if (v % 3 === 1) { folded(k, 'cloth_white', -0.15, Y, -0.02, 0.30, 0.30, -5, [0.95, 0.9, 0.8], 2); folded(k, 'cloth_red', 0.17, Y, 0.03, 0.24, 0.24, 9, [0.9, 0.8, 0.8], 2); k.at(T(-0.14, Y + 0.052, 0), () => hatStraw(k)); k.at(chain(T(0.17, Y + 0.056, 0.02), RY(14)), () => k.at(S(0.8), () => C.zori(k))); }
  else { folded(k, 'cloth_plain', -0.16, Y, 0.02, 0.28, 0.32, 7, [1.25, 1.2, 0.8], 2); folded(k, 'cloth_indigo', 0.16, Y, -0.04, 0.30, 0.26, -8, [1.3, 1.4, 1.5], 3); k.at(chain(T(0.12, Y + 0.105, -0.03), RZ(-90), RY(30)), () => k.at(T(0, -0.1, 0), () => C.ramune(k)));
    // Abanico de papel.
    k.at(chain(T(-0.14, Y + 0.062, -0.01), RY(28)), () => { k.cyl('paper', 0, 0, 0, 0.11, 0.11, 0.006, 22); k.cyl('paint_red', 0.02, 0.005, -0.01, 0.045, 0.045, 0.003, 16); k.tube('bamboo', [[0, 0.004, 0.09], [0, 0.004, 0.21]], 0.009, 5); }); }
  // Una manga que se sale por el borde.
  const sx = v % 2 ? 0.14 : -0.2, cm = v % 3 === 1 ? 'cloth_white' : 'cloth_indigo';
  const P = [[d / 2 - 0.08, h - 0.065], [d / 2 - 0.01, h + 0.006], [d / 2 + 0.014, h - 0.04], [d / 2 + 0.03, 0.035], [d / 2 + 0.085, 0.008]];
  for (let i = 0; i < P.length - 1; i++) { const a = [sx - 0.06 - i * 0.004, P[i][1], P[i][0]], b = [sx + 0.06 + i * 0.006, P[i][1], P[i][0]], c = [sx + 0.066 + i * 0.006, P[i + 1][1], P[i + 1][0]], e = [sx - 0.064 - i * 0.004, P[i + 1][1], P[i + 1][0]]; k.quad(cm, a, b, c, e); k.quad(cm, e, c, b, a); }
  // Lo que se quedó fuera.
  if (v % 3 === 0) k.at(chain(T(0.46, 0.002, 0.10), RY(-20)), () => C.zori(k));
  if (v % 3 === 1) k.at(chain(T(-0.47, 0.02, -0.05), RZ(11)), () => { k.tube('bamboo', [[0.02, 0, 0], [-0.04, 0.92, -0.17]], 0.012, 6); k.at(chain(T(-0.046, 1.04, -0.19), RX(80)), () => { k.tube('steel', Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * TAU) * 0.12, 0, Math.sin(i / 16 * TAU) * 0.12]), 0.006, 5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, A = [Math.cos(a) * 0.118, 0, Math.sin(a) * 0.118], B = [Math.cos(b) * 0.118, 0, Math.sin(b) * 0.118], C_ = [0.02, -0.17, 0]; k.tri('cloth_white', A, B, C_, { tint: [0.6, 0.72, 0.6] }); k.tri('cloth_white', B, A, C_, { tint: [0.6, 0.72, 0.6] }); } }); });
  if (v % 3 === 2) { k.sphere('paint_red', 0.47, 0.075, 0.08, 0.078, 14); k.sphere('paint_cream', 0.47, 0.082, 0.08, 0.072, 14, { sy: 1.02 }); }
}

function niche(k, r, side, lit) {
  // Origen en el suelo, contra la pared (+z hacia el centro del túnel).
  const st = { tint: [0.82, 0.82, 0.76] };
  k.bbox('stone_cut', 0, 0.93, 0.12, 0.86, 0.11, 0.28, 0.018, st);
  for (const x of [-0.36, 0.36]) k.bbox('stone_cut', x, 1.29, 0.08, 0.13, 0.64, 0.18, 0.016, st);
  for (const [x, y, a] of [[-0.25, 1.66, 28], [0, 1.72, 0], [0.25, 1.66, -28]]) k.bbox('stone_cut', x, y, 0.09, 0.32, 0.15, 0.21, 0.02, { rz: a, ...st });
  k.box('stone', 0, 1.30, 0.012, 0.66, 0.70, 0.016, { tint: [0.22, 0.20, 0.20] });
  for (const x of [-0.30, 0.30]) k.bbox('stone_cut', x, 0.80, 0.06, 0.12, 0.18, 0.14, 0.02, st);
  // Cabos consumidos, charcos de cera y goterones que caen por la piedra.
  const wax = { tint: [1.0, 0.92, 0.72] };
  for (let i = 0; i < 7; i++) { const x = r.r(-0.27, 0.27), z = r.r(0.07, 0.21), h = r() < 0.25 ? r.r(0.11, 0.17) : r.r(0.02, 0.07); candle(k, x, 0.982, z, h, lit && i < 2); fan(k, 'paper', x, 0.988 + i * 0.0006, z, 0.055, r, wax); }
  for (let i = 0; i < 6; i++) { const x = r.r(-0.34, 0.34); k.tube('paper', [[x, 0.988, 0.255], [x, 0.975, 0.264], [x + r.r(-0.01, 0.01), 0.975 - r.r(0.03, 0.2), 0.264]], [0.012, 0.009, 0.005], 5, wax); }
  if (side > 0) k.at(T(-0.14, 0.982, 0.07), () => K.jizo(k, 0.34)); else k.at(chain(T(0.13, 0.982, 0.06), RX(-10)), () => { k.box('wood_dark', 0, 0.12, 0, 0.19, 0.24, 0.022); k.box('paper', 0, 0.12, 0.013, 0.15, 0.20, 0.004, { tint: [0.9, 0.85, 0.7] }); k.sphere('dark', 0, 0.15, 0.017, 0.028, 10); k.box('dark', 0, 0.08, 0.017, 0.08, 0.075, 0.003); });
  k.cyl('tile', 0.27, 0.982, 0.18, 0.028, 0.036, 0.048, 10);
  for (let i = 0; i < 5; i++) candle(k, r.r(-0.4, 0.4), -0.004, r.r(0.1, 0.35), r.r(0.015, 0.05), false);
  if (lit) k.light(0, 1.25, 0.45, [1, 0.58, 0.26], 0.75, 3.6, { always: true });
  k.solid('muro', 0, 1.2, 0.1, 0.86, 0.9, 0.24);
}

export function oldTunnel(k, { hw, h }) {
  const r = rng(1701), q = TUNNEL.map((p) => [...p]), D = linear(q.map((p) => [...p]), 0.9);
  const dir = (i) => { const a = D[i], b = D[i + 1], d = Math.hypot(b[0] - a[0], b[2] - a[2]); return { a, ry: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * DEG, slope: (b[1] - a[1]) / d }; };
  const at = (i, v, turn, fn) => { const f = dir(i); k.at(chain(T(...f.a), RY(f.ry), T(v[0], v[1] + f.slope * v[0], v[2]), RY(turn)), () => fn(f.slope)); };
  // --- Agua: las dos cunetas y charcos que siguen la pendiente.
  for (const s of [-1, 1]) {
    const mid = offset(q, s * 1.6), one = offset(q, s * 1.6 + 1), E = mid.map((p) => [r.r(0.11, 0.24), r.r(0.11, 0.24), p]);
    const side = (i, e) => { const [l, rr, p] = E[i], u = [one[i][0] - p[0], one[i][2] - p[2]], w = e < 0 ? -l : rr; return [p[0] + u[0] * w, p[1] + 0.030, p[2] + u[1] * w]; };
    for (let i = 0; i < mid.length - 1; i++) { const a = side(i, -1), b = side(i, 1), c = side(i + 1, 1), d = side(i + 1, -1); wetTri(k, a, c, b); wetTri(k, a, d, c); }
  }
  for (let i = 2; i < D.length - 3; i += 3) {
    const big = r() < 0.5, z = big ? r.r(-0.5, 0.5) : r.r(-1.3, 1.3), R = big ? r.r(0.55, 0.95) : r.r(0.18, 0.4);
    at(i, [0, 0, z], 0, (sl) => {
      // El charco y, alrededor, la grava oscurecida.
      const n = 22, e0 = Array.from({ length: n }, (_, j) => R * (0.72 + 0.28 * Math.sin(j / n * TAU * 3 + i) + r.r(-0.14, 0.14)));
      for (const [m, grow, y] of [['wet_print', 1.22, 0.024], ['water_still', 1.0, 0.032]]) {
        const Q = e0.map((e, j) => { const a = j / n * TAU, x = Math.cos(a) * e * grow * 1.6; return [x, y + sl * x, Math.sin(a) * e * grow * 0.72]; });
        for (let j = 0; j < n; j++) if (m === 'water_still') wetTri(k, [0, y, 0], Q[(j + 1) % n], Q[j]); else k.tri(m, [0, y, 0], Q[(j + 1) % n], Q[j]);
      }
      for (let j = 0; j < 7; j++) { const x = r.r(-R, R); k.sphere('stone_cut', x, 0.004 + sl * x, r.r(-R, R) * 0.6, r.r(0.018, 0.035), 6, { tint: [0.62, 0.62, 0.6] }); }
    });
    // Un hilo de luz en el charco y las ondas de una gota que acaba de caer.
    if (big) at(i, [0, 0, z], 0, (sl) => streak(k, -R, r.r(-0.2, 0.2), R, r.r(-0.2, 0.2), 0.10, 0.18, 0.04 + Math.max(0, -sl) * R, 0.30, [0.75, 0.85, 1.0]));
    if (big && i % 2) at(i, [0.1, 0.018, z], 0, () => { for (const R2 of [0.09, 0.19]) ring(k, 0, 0, R2, 0.012, 0.022, R2 > 0.1 ? 0.35 : 0.6); });
  }
  // --- Humedad que baja por las paredes y cal.
  for (let i = 3; i < D.length - 4; i += 4) for (const s of [-1, 1]) {
    if (r() < 0.45) continue;
    at(i, [r.r(-0.3, 0.3), 0, s * (hw - 0.006)], s > 0 ? 180 : 0, () => {
      const salt = r() < 0.2, w = salt ? r.r(0.012, 0.035) : r.r(0.12, 0.42), top = r.r(1.5, 2.08), low = salt ? r.r(0.5, 1.3) : r.r(0.02, 0.6); let px = 0, pw = w;
      for (let j = 0; j < 5; j++) { const y0 = lerp(top, low, j / 5), y1 = lerp(top, low, (j + 1) / 5), nx = px + r.r(-0.05, 0.05), nw = pw * r.r(0.55, 1.05); k.quad(salt ? 'stucco' : 'wet_print', [nx - nw / 2, y1, 0], [nx + nw / 2, y1, 0], [px + pw / 2, y0, 0], [px - pw / 2, y0, 0], salt ? { tint: [0.34, 0.37, 0.33] } : {}); px = nx; pw = nw; }
    });
  }
  // --- Cable viejo con sus aisladores.
  { const P = []; for (let i = 1; i < D.length - 2; i += 5) { at(i, [0, 2.06, hw - 0.005], 180, () => { k.box('rust', 0, 0, 0.04, 0.035, 0.035, 0.09); k.lathe('tile', 0, 0.012, 0.075, [[0.028, 0], [0.034, 0.02], [0.022, 0.03], [0.030, 0.05], [0.001, 0.062]], 10); const f = dir(i); P.push({ i, p: xf(chain(T(...f.a), RY(f.ry)), [0, 2.10, hw - 0.08]) }); }); }
    for (let j = 0; j < P.length - 1; j++) { if (j === 12) continue; const f = rope(P[j].p, P[j + 1].p, 0.11 + r.r(0, 0.08)); k.tube('paint_black', Array.from({ length: 9 }, (_, i) => f(i / 8)), 0.008, 4); }
    const a = P[12].p; k.tube('paint_black', [a, [a[0] + 0.25, a[1] - 0.5, a[2] + 0.02], [a[0] + 0.32, a[1] - 1.15, a[2] + 0.02]], 0.008, 4); }
  // --- Vía vieja: bridas oxidadas, clavos y astillas de traviesa.
  for (let i = 2; i < D.length - 3; i += 5) for (const s of [-1, 1]) at(i, [0, 0.045, s * 0.535], 0, () => { for (const z of [-0.043, 0.043]) { k.box('rust', 0, 0, z, 0.34, 0.035, 0.012, { tint: [1.25, 0.8, 0.6] }); for (const x of [-0.12, -0.04, 0.04, 0.12]) k.box('rust', x, 0, z * 1.22, 0.022, 0.022, 0.012); } });
  for (let i = 5; i < D.length - 5; i += 3) at(i, [r.r(-0.3, 0.3), 0.012, (r() < 0.5 ? -1 : 1) * r.r(1.02, 1.35)], r.r(0, 180), () => { if (r() < 0.5) k.box('wood_dark', 0, 0.018, 0, r.r(0.25, 0.6), 0.035, r.r(0.05, 0.12), { tint: [0.8, 0.7, 0.6] }); else k.tube('rust', [[0, 0.01, 0], [r.r(0.1, 0.18), 0.012, 0.02]], 0.011, 5); });
  // --- Raíces que entran por las dos bocas.
  for (const i of [1, D.length - 3]) for (let j = 0; j < 16; j++) { const a = r.r(0.25, 2.9), x = r.r(-0.5, 2.2) * (i < 5 ? 1 : -0.6), y0 = h * 0.5 + Math.sin(a) * h * 0.5, z0 = Math.cos(a) * hw; at(i, [x, 0, 0], 0, () => { const len = r.r(0.25, Math.max(0.3, Math.min(1.5, y0 - 2.2))); k.tube('bark', [[0, y0 + 0.02, z0], [r.r(-0.08, 0.08), y0 - len * 0.5, z0 * 0.985], [r.r(-0.15, 0.15), y0 - len, z0 * 0.96]], [0.018, 0.009, 0.002], 5); }); }
  // --- Los billetes entran unos metros y se quedan pegados.
  for (let i = 0; i < 12; i++) for (let j = 0; j < Math.round(26 * (1 - i / 12) ** 2); j++) {
    const s = r() < 0.5 ? -1 : 1, cell = r.pick(CELLS), [tl, bl, br, tr] = cellUV(cell), v = r.r(0.5, 0.8);
    if (r() < 0.6) at(i, [r.r(0, 0.9), r.r(0.35, 1.95), s * (hw - 0.008 - r.r(0, 0.003))], s > 0 ? 180 : 0, () => k.at(RZ(r.r(-50, 50) + 90), () => leafQuad(k, 'ticket', [[-0.062, -0.031, 0], [0.062, -0.031, 0], [0.062, 0.031, 0], [-0.062, 0.031, 0]], [bl, br, tr, tl], null, [v, v * 0.94, v * 0.84])));
    else at(i, [r.r(0, 0.9), 0.014 + r.r(0, 0.006), r.r(-1.8, 1.8)], r.r(0, 360), (sl) => leafQuad(k, 'ticket', [[-0.062, 0, 0.031], [0.062, 0, 0.031], [0.062, 0, -0.031], [-0.062, 0, -0.031]], [bl, br, tr, tl], null, [v, v * 0.94, v * 0.84]));
  }
  // --- Nichos con velas consumidas.
  NICHES.forEach(([i, s], n) => {
    at(i, [0, 0, s * (hw - 0.004)], s > 0 ? 180 : 0, () => niche(k, r, s, n % 2 === 0));
    // La llama se repite en la cuneta.
    if (n % 2 === 0) at(i, [0, 0.042, s * 1.58], 0, (sl) => streak(k, 0, s * 0.16, 0, -s * 0.22, 0.20, 0.34, 0, 0.75));
  });
  // --- Maletas abiertas.
  OPEN_CASES.forEach(([i, s], n) => at(i, [0, 0.006, s * 1.93], s > 0 ? 180 : 0, (sl) => k.at(RZ(Math.atan(sl) * DEG * (s > 0 ? -1 : 1)), () => { k.at(S(1.16), () => openCase(k, r, n)); k.solid('muro', 0, 0.28, -0.02, 0.85, 0.56, 0.52); })));
  // --- Dibujos de niño: hojas pegadas a la pared.
  for (const [i, s, kind] of DRAWINGS) {
    at(i, [0, 0, s * (hw - 0.010)], s > 0 ? 180 : 0, () => {
      const train = kind === 'train', w = train ? 0.98 : kind === 'man' ? 0.56 : 0.68, hh = train ? 0.64 : 0.86, sc = train ? 0.50 : 0.44;
      k.at(T(0, 1.18, 0), () => { sheet(k, w, hh, [1.02, 0.98, 0.86]); k.at(chain(T(kind === 'alone' ? -0.40 * sc : 0, -(train ? 0.41 : 0.76) * sc, 0.003), S(sc, sc, 0.09)), () => crayonArt(k, kind, r)); });
    });
    // Alrededor, más hojas con el mismo tren y el mismo sol, torcidas; alguna en el suelo.
    for (const [dx, y, a, knd, sc] of [[-0.86, 1.34, -6, 'train', 0.24], [0.84, 1.02, 7, kind === 'alone' ? 'man' : 'alone', 0.20], [-0.74, 0.62, 10, 'man', 0.17], [0.72, 1.62, -9, 'train', 0.19]]) {
      if (r() < 0.15) continue;
      at(i, [s > 0 ? -dx : dx, 0, s * (hw - 0.007 - r.r(0, 0.002))], s > 0 ? 180 : 0, () => k.at(chain(T(0, y, 0), RZ(a)), () => { sheet(k, knd === 'train' ? 0.48 : 0.30, knd === 'train' ? 0.32 : 0.40, [0.92, 0.86, 0.70]); k.at(chain(T(knd === 'alone' ? -0.4 * sc : 0, -(knd === 'train' ? 0.4 : 0.75) * sc, 0.002), S(sc, sc, 0.07)), () => crayonArt(k, knd, r)); }));
    }
    at(i, [r.r(-0.5, 0.5), 0.016, s * 1.85], r.r(0, 360), (sl) => k.at(RX(-90), () => { sheet(k, 0.34, 0.26, [0.7, 0.66, 0.54]); k.at(chain(T(0, -0.09, 0.002), S(0.18, 0.18, 0.05)), () => crayonArt(k, 'train', r)); }));
    // Las ceras gastadas debajo.
    for (let j = 0; j < 6; j++) at(i, [r.r(-0.4, 0.4), 0.018, s * r.r(1.95, 2.2)], r.r(0, 180), () => k.tube(['paint_red', 'paint_blue', 'paint_yellow', 'paint_green'][j % 4], [[-0.04, 0, 0], [0.035, 0, 0], [0.05, 0, 0]], [0.009, 0.009, 0.002], 6));
  }
}
// Anillo plano de brillo: U a lo ancho, V alrededor.
function ring(k, cx, cz, R, w, y, a, n = 24) {
  const P = (i, e) => [cx + Math.cos(i / n * TAU) * (R + e), y, cz + Math.sin(i / n * TAU) * (R + e)];
  for (let i = 0; i < n; i++) leafQuad(k, 'glint', [P(i, w), P(i + 1, w), P(i + 1, -w), P(i, -w)], [[0, i / n * R * 6], [0, (i + 1) / n * R * 6], [1, (i + 1) / n * R * 6], [1, i / n * R * 6]], [a, a, a, a], [1, 1, 1]);
}
// Reguero de luz en el agua desde (x0,z0) hasta (x1,z1), que se apaga al alejarse.
function streak(k, x0, z0, x1, z1, w0, w1, y, a = 1, tint = [1, 1, 1]) {
  const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz), px = -dz / d / 2, pz = dx / d / 2, n = Math.max(3, Math.ceil(d / 0.8));
  const al = (t) => a * Math.min(1, t * 5 + 0.25) * (1 - t) ** 0.9;
  for (let i = 0; i < n; i++) {
    const t = i / n, u = (i + 1) / n, P = (s, e) => { const w = lerp(w0, w1, s) * e; return [x0 + dx * s + px * w, y, z0 + dz * s + pz * w]; };
    leafQuad(k, 'glint', [P(t, -1), P(t, 1), P(u, 1), P(u, -1)], [[0, t * d * 0.5], [1, t * d * 0.5], [1, u * d * 0.5], [0, u * d * 0.5]], [al(t), al(t), al(u), al(u)], tint);
  }
}

// ---------------------------------------------------------------- Tren del mar: ventanas encendidas y su reflejo
const WINS = [[-6.5, -5.05], [-2.95, -1.55], [-1.40, 0.0], [0.15, 1.55], [1.70, 2.95], [5.05, 6.5]];
export const seaWindows = (k) => {
  for (const s of [-1, 1]) for (const [a, b] of WINS) {
    const x = s * 1.335, P = s > 0 ? [[x, 0.93, b - 0.03], [x, 0.93, a + 0.03], [x, 1.83, a + 0.03], [x, 1.83, b - 0.03]] : [[x, 0.93, a + 0.03], [x, 0.93, b - 0.03], [x, 1.83, b - 0.03], [x, 1.83, a + 0.03]];
    k.quad('pane_warm', ...P, { unit: true });
  }
};
export const seaGlints = (k) => {
  const r = rng(505);
  for (const s of [-1, 1]) {
    for (const [a, b] of [...WINS, [-4.4, -3.4], [3.4, 4.4]]) streak(k, s * 1.7, (a + b) / 2, s * (7.5 + r.r(0, 2.5)), (a + b) / 2 + r.r(-0.3, 0.3), (b - a) * 0.86, (b - a) * 1.15, r.r(0, 0.012), 0.95);
    streak(k, s * 1.6, -6.8, s * 1.9, 7.0, 0.5, 0.5, 0.016, 0.4);
  }
  for (const s of [-1, 1]) streak(k, 0, s * 7.1, 0, s * 13, 1.6, 2.4, 0.02, 0.7);
};

// ---------------------------------------------------------------- Estación del mar
const P = 2.35;
export const TORII = [866, -217.6];

// Incrustaciones en una cara vertical: de a a b (x,z), con la normal hacia fuera.
function tideMarks(k, r, a, b, n) {
  const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx) * DEG;
  k.at(chain(T(a[0], 0, a[1]), RY(ry)), () => {
    // Verdín en la línea de flotación y costra de sal por encima.
    for (let x = 0; x < d; x += 0.45) {
      const w = Math.min(0.45, d - x), h0 = r.r(0.22, 0.52), h1 = r.r(0.22, 0.52);
      k.quad('stone', [x, -0.35, 0.016], [x + w, -0.35, 0.016], [x + w, h1, 0.016], [x, h0, 0.016], { tint: [0.20, 0.34, 0.18] });
      if (r() < 0.8) { const y = r.r(0.55, 0.85); k.quad('stucco', [x, y - r.r(0.02, 0.16), 0.011], [x + w, y - r.r(0.02, 0.16), 0.011], [x + w, y + r.r(0, 0.1), 0.011], [x, y + r.r(0, 0.1), 0.011], { tint: [1.1, 1.1, 1.04] }); }
    }
    // Percebes a racimos.
    for (let c = 0; c < n; c++) {
      const cx = r.r(0.1, d - 0.1), cy = r.r(0.05, 0.62), m = 4 + Math.floor(r() * 14);
      for (let i = 0; i < m; i++) { const s = r.r(0.012, 0.034); k.at(chain(T(cx + r.r(-0.14, 0.14), cy + r.r(-0.09, 0.09), 0.012), RX(90)), () => { k.lathe('stone_cut', 0, 0, 0, [[s, 0], [s * 0.55, s * 0.9], [s * 0.3, s * 0.95]], 6, { tint: [1.45, 1.36, 1.18] }); k.cyl('dark', 0, s * 0.8, 0, s * 0.3, s * 0.3, s * 0.06, 6); }); }
    }
  });
}
const weed = (k, r, x, y, z, len, n = 5) => { for (let i = 0; i < n; i++) { const a = r.r(0, TAU), w = r.r(0.012, 0.03), ex = x + Math.cos(a) * len * r.r(0.3, 0.9), ez = z + Math.sin(a) * len * r.r(0.3, 0.9), mx = (x + ex) / 2, mz = (z + ez) / 2; const t = { tint: [0.5, r.r(0.6, 0.8), 0.25] }; for (const [p, q, wa, wb] of [[[x, y, z], [mx, y - len * 0.2, mz], w, w], [[mx, y - len * 0.2, mz], [ex, y - len * r.r(0.4, 0.75), ez], w, 0.004]]) { k.quad('leaf_plain', [p[0] - wa, p[1], p[2]], [p[0] + wa, p[1], p[2]], [q[0] + wb, q[1], q[2]], [q[0] - wb, q[1], q[2]], t); k.quad('leaf_plain', [q[0] - wb, q[1], q[2]], [q[0] + wb, q[1], q[2]], [p[0] + wa, p[1], p[2]], [p[0] - wa, p[1], p[2]], t); } } };
const pile = (k, r, x, z, top, rad = 0.16, mat = 'wood_dark') => {
  const g = Math.max(-7, Math.min(H(x, z), -0.3)) - 0.4; k.cyl(mat, x, g, z, rad * 1.12, rad, top - g, 10, { tint: [0.72, 0.62, 0.5] });
  if (top > 0.5) { for (let i = 0; i < 24; i++) { const a = r.r(0, TAU), y = r.r(0.04, Math.min(0.6, top - 0.1)), s = r.r(0.016, 0.032); k.sphere('stone_cut', x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, s, 6, { tint: [1.4, 1.3, 1.1] }); }
    k.cyl('stone', x, -0.1, z, rad * 1.14, rad * 1.1, 0.36, 10, { tint: [0.2, 0.34, 0.18] }); ring(k, x, z, rad * 2.1, 0.07, 0.075, 0.5, 18); }
};
// Losa de andén: arriba en y, hundida de un lado, sobre dos pilas.
function slab(k, r, x, z, y, w, d, o = {}) {
  const rz = o.rz || 0, rx = o.rx || 0;
  k.at(chain(T(x, y, z), RY(o.ry || 0), RZ(rz), RX(rx)), () => {
    k.bbox('concrete_old', 0, -0.20, 0, w, 0.40, d, 0.035, { tint: o.tint || [0.9, 0.92, 0.86] });
    for (let i = 0; i < 3; i++) k.box('stone_cut', -w / 2 + (i + 0.5) * w / 3, 0.012, -d / 2 + 0.17, w / 3 - 0.03, 0.035, 0.30);
    for (let i = 0; i < 5; i++) k.box('line_yellow', -w / 2 + 0.25 + i * (w - 0.5) / 4, 0.008, -d / 2 + 0.62, 0.30, 0.012, 0.24, { tint: [0.6, 0.58, 0.48] });
    for (let i = 0; i < 40; i++) { const px = r.r(-w / 2 + 0.05, w / 2 - 0.05), e = r() < 0.5 ? -1 : 1, s = r.r(0.018, 0.045); k.sphere('stone_cut', px, r.r(-0.35, -0.04), e * d / 2, s, 6, { tint: [1.4, 1.3, 1.1] }); }
    for (const e of [-1, 1]) k.box('stone', 0, -0.33, e * (d / 2 + 0.006), w - 0.06, 0.17, 0.012, { tint: [0.2, 0.34, 0.18] });
    for (let i = 0; i < 5; i++) weed(k, r, r.r(-w / 2, w / 2), 0.005, (r() < 0.5 ? -1 : 1) * d / 2, r.r(0.2, 0.5), 4);
  });
  for (const dx of [-w * 0.3, w * 0.3]) pile(k, r, x + dx, z, y - 0.30 - Math.abs(Math.sin(rz / DEG) * dx), 0.22, 'concrete_old');
}
function lamp(k, x, y0, z, hh, lit, lean = 0, turn = 0) {
  k.at(chain(T(x, y0, z), RY(turn), RZ(lean)), () => {
    k.tube('rust', [[0, -0.3, 0], [0, hh - 0.25, 0], [0.06, hh - 0.03, 0], [0.22, hh + 0.04, 0], [0.40, hh, 0]], 0.04, 8);
    k.lathe('paint_green', 0.40, hh - 0.17, 0, [[0.20, 0], [0.17, 0.05], [0.07, 0.15], [0.02, 0.17]], 14);
    k.sphere(lit ? 'glow_warm' : 'glass', 0.40, hh - 0.17, 0, 0.065, 10);
    if (lit) k.light(0.40, hh - 0.35, 0, [1, 0.72, 0.40], 1.6, 9, { always: true });
  });
}
function drownedBench(k, x, y, z, ry, rz = 0) { k.at(chain(T(x, y, z), RY(ry), RZ(rz)), () => K.bench(k, 1.8)); }
function signBoard(k, r, name) {
  // Panel con el nombre comido por la sal; mira a +z, con los postes en el origen.
  for (const x of [-1.22, 1.22]) { k.tube('rust', [[x, -0.02, 0], [x, 2.06, 0]], 0.045, 8); k.sphere('rust', x, 2.08, 0, 0.06, 8); }
  k.bbox('paint_cream', 0, 1.52, 0, 2.5, 0.90, 0.07, 0.012, { tint: [1.04, 1.02, 0.94] });
  for (const e of [-1, 1]) { k.box('wood_dark', 0, 1.52 + e * 0.47, 0, 2.58, 0.06, 0.10); k.box('wood_dark', e * 1.27, 1.52, 0, 0.06, 0.90, 0.10); }
  k.box('paint_green', 0, 1.30, 0.037, 2.46, 0.05, 0.006);
  k.at(T(0, 0, 0.044), () => {
    write(k, 'paint_black', name, -0.92, 1.46, 0.36, { w: 0.095, gap: 0.16 });
    write(k, 'paint_black', 'うみしま', -1.16, 1.14, 0.10, { w: 0.09 });
    k.tube('paint_black', [[-1.14, 1.40, 0], [-0.86, 1.40, 0]], 0.008, 4); k.tube('paint_black', [[-1.07, 1.45, 0], [-1.15, 1.40, 0], [-1.07, 1.35, 0]], 0.008, 4);
    // Donde iba el resto del nombre: óxido, ampollas y el metal al aire.
    const blot = (cx, cy, R, z, m, t) => { const n = 16, Q = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, e = R * r.r(0.55, 1.3); return [clamp(cx + Math.cos(a) * e * 1.2, -1.22, 1.22), clamp(cy + Math.sin(a) * e * 0.85, 1.09, 1.95), z]; }); for (let i = 0; i < n; i++) k.tri(m, [cx, cy, z], Q[i], Q[(i + 1) % n], { tint: t }); };
    // Manchas encimadas desde el tercer signo hasta el borde: pintura levantada, óxido y el metal al aire. Cada tono, en su capa.
    const TONE = [[0.85, 0.58, 0.42], [1.15, 0.82, 0.6], [1.35, 1.05, 0.8]], LAYER = 0.0014;
    for (let i = 0; i < 34; i++) { const u = r(), cx = lerp(0.16, 1.14, u) + r.r(-0.05, 0.05), cy = r.r(1.44, 1.86); blot(cx, cy, r.r(0.04, 0.14), 0.001 + (i % 3) * LAYER, 'rust', TONE[i % 3]); }
    for (let i = 0; i < 40; i++) blot(r.r(-0.1, 1.2), r.r(1.2, 1.92), r.r(0.008, 0.03), 0.001 + 3 * LAYER, 'rust', [1.2, 0.8, 0.55]);
    blot(0.58, 1.62, 0.085, 0.001 + 4 * LAYER, 'dark', [1, 1, 1]); blot(0.98, 1.74, 0.05, 0.001 + 4 * LAYER, 'dark', [1, 1, 1]);
    for (let i = 0; i < 14; i++) { const x = r.r(-0.1, 1.2); k.box('rust', x, 1.07 - r.r(0, 0.02) + 0.06, -0.002, 0.008, r.r(0.05, 0.22), 0.004, { tint: [1.0, 0.65, 0.45] }); }
  });
}

export function seaStation(k) {
  const r = rng(812);
  // --- Marea en los cantos del andén: sur, este y norte.
  tideMarks(k, r, [779, -209.0], [813.2, -209.0], 60); tideMarks(k, r, [813.2, -209.0], [813.2, -216.2], 16); tideMarks(k, r, [813.2, -216.2], [786, -216.2], 30);
  for (let x = 781; x < 813; x += 3.4) { pile(k, r, x, -208.72, r.r(1.5, 2.2), 0.15); if (r() < 0.7) k.tube('wood_dark', [[x, 0.15, -208.72], [x + 3.4, r.r(1.2, 1.6), -208.72]], 0.055, 6, { tint: [0.6, 0.52, 0.42] }); }
  for (let i = 0; i < 26; i++) weed(k, r, r.r(782, 813), r.r(0.2, 0.5), -208.97, r.r(0.2, 0.6));
  // --- El andén sigue, vencido, y se mete en el mar hacia donde sale el sol.
  [[815.6, 2.05, -5, 1.5], [819.9, 1.46, -9, -3], [824.1, 0.92, -5, 2], [828.5, 0.46, -7, -2], [833.4, 0.16, -2, 5]].forEach(([x, y, rz, rx], i) => slab(k, r, x, -212.6 + r.r(-0.3, 0.3), y, 4.1, 5.8 - i * 0.2, { rz, rx, ry: r.r(-4, 4) }));
  for (let i = 0; i < 16; i++) { const x = r.r(814, 840), z = r.r(-210, -215.5); k.at(chain(T(x, r.r(-0.15, 0.05), z), RY(r.r(0, 180)), RZ(r.r(-35, 35))), () => k.bbox('concrete_old', 0, 0, 0, r.r(0.4, 1.2), r.r(0.2, 0.4), r.r(0.3, 0.8), 0.05)); pile(k, r, x, z, -0.08, 0.14, 'concrete_old'); }
  lamp(k, 819.5, 1.45, -210.2, 2.9, false, -13, 180); lamp(k, 830.5, 0.3, -214.8, 2.9, true, 9, 180);
  drownedBench(k, 822.6, 1.08, -211.0, 184, -6);
  // --- El andén de enfrente, a ras de agua.
  for (let i = 0; i < 9; i++) { const x = 787 + i * 4.15, y = i === 6 ? 0.07 : r.r(0.10, 0.20); slab(k, r, x, -223.4 + r.r(-0.18, 0.18), y, i === 5 ? 3.5 : 4.05, 3.6, { rz: r.r(-1.2, 1.2), rx: r.r(-1.5, 1.5), ry: r.r(-1.5, 1.5), tint: [0.78, 0.84, 0.80] }); }
  lamp(k, 790, 0.12, -224.2, 3.1, true, 2, 270); lamp(k, 802.5, 0.14, -224.6, 3.1, false, -6, 270); lamp(k, 815, 0.12, -224.3, 3.1, true, 4, 270);
  k.at(chain(T(797.6, 0.12, -224.1), RY(0), RZ(-3.5)), () => signBoard(k, r, 'うみ'));
  drownedBench(k, 793.4, 0.11, -223.9, 0, 1); drownedBench(k, 806.5, 0.04, -224.0, -12, -8);
  // Restos de su marquesina: cuatro postes y dos vigas, una caída.
  for (const x of [808.5, 812.5]) for (const z of [-224.9, -222.4]) k.bbox('wood_grey', x, 1.18, z, 0.14, 2.3, 0.14, 0.015);
  k.box('wood_grey', 810.5, 2.30, -224.9, 4.4, 0.14, 0.12); k.box('wood_grey', 810.6, 1.30, -222.4, 4.5, 0.14, 0.12, { rz: -26 });
  // --- Escalera que baja hasta el agua y no acaba.
  for (let i = 0; i < 15; i++) { const y = P - 0.22 - i * 0.2, z = -208.86 + i * 0.27; k.bbox('stone_cut', 799.5, y, z, 1.7, 0.2, 0.34, 0.015, { tint: y < 0.5 ? [0.4, 0.55, 0.36] : [0.9, 0.9, 0.84] }); }
  for (const x of [798.72, 800.28]) { k.box('concrete_old', x, 0.4, -206.9, 0.14, 0.34, 4.6, { rx: 36.5 }); k.tube('rust', [[x, 3.0, -208.7], [x, 1.0, -206.0], [x, -0.4, -204.8]], 0.03, 7); for (const [y, z] of [[2.4, -207.9], [1.4, -206.6]]) k.tube('rust', [[x, y - 0.75, z], [x, y + 0.01, z]], 0.024, 6); }
  for (const z of [-207.2, -205.2]) pile(k, r, 799.5, z, z < -206 ? 0.75 : -0.3, 0.14);
  ring(k, 799.5, -204.9, 1.2, 0.16, 0.08, 0.4);
  // --- Torii en mitad del agua, por donde viene el tren.
  k.at(chain(T(TORII[0], 0, TORII[1]), RY(90)), () => { K.torii(k, 8.4, 7.6); K.shimenawa(k, 6.4, 6.6); for (const x of [-3.8, 3.8]) { const g = H(TORII[0], TORII[1] - x) - 0.3; k.cyl('wood_red', x, Math.max(-8, g), 0, 0.34, 0.31, Math.min(8, -g) + 0.3, 12); if (g < -8) k.cyl('stone', x, g, 0, 0.5, 0.5, -8 - g + 0.05, 10); k.cyl('stone', x, -0.12, 0, 0.40, 0.38, 0.5, 12, { tint: [0.25, 0.36, 0.2] }); ring(k, x, 0, 0.75, 0.12, 0.08, 0.6); ring(k, x, 0, 1.35, 0.10, 0.08, 0.3); } });
  for (const z of [-213.8, -221.4]) streak(k, TORII[0] - 0.5, z, TORII[0] - 16, z, 0.7, 1.3, 0.08, 0.55, [1, 0.5, 0.3]);
  // --- Postes de luz que siguen la vía y se van quedando bajo el agua.
  { let prev = null; for (let i = 0; i < 9; i++) {
    const x = 820 + i * 12.5, z = -221.6 - (i > 5 ? (i - 5) * 0.4 : 0), top = 6.4 - i * 0.55, lean = [0, 2, -3, 1, -7, 4, -11, 8, -16][i], g = H(x, z) - 0.3, tx = -Math.sin(lean / DEG) * top;
    k.tube('wood_dark', [[x - tx * 0.2, Math.max(-8, g), z], [x + tx, top, z]], [0.17, 0.11], 9);
    if (g < -8) k.cyl('stone', x - tx * 0.2, g, z, 0.3, 0.3, -8 - g + 0.05, 8);
    for (const dy of [0.25, 0.75]) { k.box('wood_dark', x + tx, top - dy, z, 0.09, 0.09, 1.4); for (const dz of [-0.6, -0.25, 0.25, 0.6]) k.cyl('glass_green', x + tx, top - dy + 0.04, z + dz, 0.035, 0.022, 0.09, 8); }
    ring(k, x, z, 0.55, 0.09, 0.08, 0.5);
    const now = [x + tx, top, z]; if (prev) for (const dz of [-0.6, 0.6]) { const f = rope([prev[0], prev[1] - 0.16, prev[2] + dz], [now[0], now[1] - 0.16, now[2] + dz], 0.4 + i * 0.03); k.tube('paint_black', Array.from({ length: 13 }, (_, j) => f(j / 12)), 0.012, 4); }
    prev = now;
  } }
  // --- Farolillos a la deriva, con su reflejo hacia el andén.
  { const rr = rng(1961), seen = [];
    for (let i = 0; i < 260 && seen.length < 70; i++) {
      const south = seen.length % 3 === 2, x = south ? rr.r(806, 866) : rr.r(806, 884), z = south ? rr.r(-207, -188) : rr() < 0.55 ? rr.r(-238, -225) : rr.r(-214.6, -207);
      if (z > -216 && x < 838 || seen.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.2) || Math.abs(z + 217.6) < 3.2) continue;
      seen.push([x, z]);
      k.at(chain(T(x, 0, z), RY(rr.r(0, 90)), S(1.5)), () => {
        k.box('water_wood', 0, 0.035, 0, 0.44, 0.07, 0.44, { tint: [0.8, 0.7, 0.55] });
        k.box('glow_warm', 0, 0.235, 0, 0.25, 0.31, 0.25, { skip: 'ud' });
        for (const a of [-0.128, 0.128]) for (const b of [-0.128, 0.128]) k.box('water_wood', a, 0.235, b, 0.022, 0.35, 0.022);
        for (const a of [-0.128, 0.128]) { k.box('water_wood', 0, 0.40, a, 0.27, 0.022, 0.022); k.box('water_wood', a, 0.40, 0, 0.022, 0.022, 0.23); }
        k.box('glow_warm', 0, 0.072, 0, 0.25, 0.005, 0.25, { skip: 'd' });
      });
      streak(k, x - 0.4, z, x - rr.r(3.4, 5.6), z + rr.r(-0.2, 0.2), 0.52, 0.8, 0.075, 0.9);
    }
  }
  streak(k, 808.4, -206.8, 808.8, -196, 0.6, 1.4, 0.08, 0.6);
  for (const x of [790.4, 815.4, 830.4]) streak(k, x, x > 820 ? -214.8 : -225.0, x - 0.4, x > 820 ? -222 : -233, 0.5, 1.1, 0.08, 0.6);
  // --- Sobre el andén: sal, charcos, grietas y lo que deja la marea (la franja del final, sin bultos).
  for (let i = 0; i < 46; i++) {
    const x = r.r(773, 812.4), z = r() < 0.65 ? (r() < 0.5 ? r.r(-215.2, -214.2) : r.r(-210.4, -209.4)) : r.r(-214, -210.5), R = r.r(0.15, 0.55);
    fan(k, 'salt', x, P + 0.003 + r.r(0, 0.002), z, R, r, { sx: 1.7, sz: 0.8, n: 18 });
    for (let j = 0; j < 14; j++) { const a = r.r(0, TAU), q = R * r.r(0.5, 1.5); fan(k, 'salt', x + Math.cos(a) * q * 1.6, P + 0.006, z + Math.sin(a) * q * 0.8, r.r(0.008, 0.03), r, { n: 5 }); }
  }
  for (const [x, z, R] of [[779.5, -212.8, 0.8], [787.6, -214.3, 0.6], [795.4, -213.6, 1.1], [802.2, -214.5, 0.7], [805.6, -212.0, 0.9], [810.4, -214.0, 1.2], [798.4, -209.9, 0.5]]) fan(k, 'wet_print', x, P + 0.008, z, R * 1.15, r, { n: 22, sx: 1.7, sz: 0.7 }), fan(k, 'water_still', x, P + 0.013, z, R * 0.85, r, { n: 22, sx: 1.7, sz: 0.7 });
  for (let x = 776; x < 813; x += 4.1) k.box('dark', x + r.r(-0.3, 0.3), P + 0.004, -212.6, 0.022, 0.006, 6.6, { skip: 'd' });
  for (let i = 0; i < 24; i++) { let x = r.r(774, 812), z = r.r(-215.6, -209.5), a = r.r(0, TAU); for (let j = 0; j < 4; j++) { const nx = x + Math.cos(a) * 0.22, nz = z + Math.sin(a) * 0.22; k.tube('dark', [[x, P + 0.002, z], [nx, P + 0.002, nz]], 0.006, 4); x = nx; z = nz; a += r.r(-0.8, 0.8); } }
  for (let i = 0; i < 60; i++) { const x = r.r(795.6, 812.8), z = r.r(-209.5, -209.15); for (let j = 0; j < 7; j++) { const a = r.r(0, TAU), h = r.r(0.06, 0.2), ex = x + Math.cos(a) * h * 0.6, ez = z + Math.sin(a) * h * 0.4; k.tri('leaf_plain', [x - 0.012, P - 0.01, z], [x + 0.012, P - 0.01, z], [ex, P + h, ez], { tint: [1.5, 1.15, 0.6] }); k.tri('leaf_plain', [x + 0.012, P - 0.01, z], [x - 0.012, P - 0.01, z], [ex, P + h, ez], { tint: [1.5, 1.15, 0.6] }); } }
  // Conchas, algas secas y madera de deriva junto a los bordes.
  for (let i = 0; i < 90; i++) { const x = r.r(773, 812.8), z = r() < 0.6 ? r.r(-209.9, -209.2) : r.r(-213.2, -209.9), s = r.r(0.018, 0.04); k.at(chain(T(x, P - 0.002, z), RY(r.r(0, 360))), () => k.lathe('paper', 0, 0, 0, [[s, 0], [s * 0.75, s * 0.28], [s * 0.2, s * 0.42], [0.001, s * 0.44]], 8, { tint: r.pick([[1.1, 1.0, 0.9], [1.1, 0.75, 0.68], [0.72, 0.66, 0.6]]) })); }
  for (const [x, z, a] of [[796.4, -209.6, 20], [809.6, -209.8, -35], [773.8, -209.8, 70]]) k.at(chain(T(x, P + 0.035, z), RY(a)), () => { k.tube('wood_grey', [[-0.5, 0.01, 0], [-0.1, 0.015, 0.04], [0.5, 0, -0.02]], [0.05, 0.045, 0.025], 7); k.tube('wood_grey', [[-0.05, 0.02, 0.03], [0.2, 0.06, 0.16]], [0.025, 0.012], 5); });
  k.at(T(812.1, P - 0.005, -209.8), () => C.glassFloat(k, 0.17));
  k.at(T(812.4, P - 0.01, -210.9), () => { for (let i = 0; i < 4; i++) k.tube('rope', Array.from({ length: 21 }, (_, j) => [Math.cos(j / 20 * TAU) * (0.30 - i * 0.05), 0.03 + i * 0.035, Math.sin(j / 20 * TAU) * (0.30 - i * 0.05)]), 0.024, 6); });
  k.at(chain(T(797.2, P - 0.005, -209.75), RY(192)), () => { C.geta(k); });
  k.at(chain(T(810.8, P - 0.004, -209.55), RY(170)), () => C.woodCrate(k));
  // --- El letrero, al fondo para no tapar el mar.
  k.at(chain(T(803.2, P, -209.75), RY(180)), () => signBoard(k, r, 'うみ'));
  k.solid('muro', 803.2, P + 1.0, -209.75, 2.6, 2.0, 0.14);
  // --- La marquesina: tablas bajo la chapa, correas, canalón, campanillas y un farol.
  k.at(chain(T(787.75, P + 2.98, -211.7), RX(-4)), () => {
    for (let z = -2.5; z < 2.5; z += 0.26) k.box('wood_grey', 0, -0.045, z + 0.13, 15.5, 0.035, 0.245, { tint: [r.r(0.6, 0.9), r.r(0.55, 0.8), r.r(0.48, 0.68)], grain: 'x' });
    for (const z of [-2.2, 0, 2.2]) k.box('wood_dark', 0, -0.11, z, 15.6, 0.10, 0.12);
    for (let x = -7.6; x <= 7.7; x += 1.9) k.box('wood_dark', x, -0.10, 0, 0.09, 0.08, 5.1);
    for (const z of [-2.62, 2.62]) k.box('rust', 0, -0.03, z, 15.7, 0.13, 0.05, { tint: [0.9, 0.7, 0.55] });
  });
  k.tube('rust', [[795.45, P + 2.74, -214.25], [795.5, P + 2.4, -213.6], [795.5, P - 0.01, -213.6]], 0.04, 7);
  for (const [x, z] of [[783.2, -213.9], [792.4, -213.9]]) { k.tube('rope', [[x, P + 2.79, z], [x, P + 2.46, z]], 0.004, 4); k.at(T(x, P + 2.34, z), () => { k.lathe('glass_blue', 0, 0, 0, [[0.065, 0], [0.068, 0.05], [0.045, 0.10], [0.012, 0.125]], 16); k.tube('rope', [[0, 0.122, 0], [0, -0.07, 0]], 0.0025, 3); k.box('paper', 0, -0.17, 0, 0.055, 0.20, 0.004); write(k, 'paint_black', 'な', -0.018, -0.16, 0.032); }); }
  k.at(T(794.5, P + 2.72, -213.0), () => { k.tube('rope', [[0, 0.04, 0], [0, -0.08, 0]], 0.006, 4); chochin(k, 0, -0.04, 0, 0.18, 0.46, 'うみ'); });
  k.light(794.5, P + 2.0, -212.9, [1, 0.70, 0.40], 1.0, 5.5, { always: true });
  // Pared del fondo: listones, horario raspado y carteles comidos.
  for (let x = 781.25; x < 794.4; x += 0.42) if (!(x > 783.35 && x < 786.65 || x > 788.35 && x < 791.65)) k.box('wood_dark', x, P + 1.27, -209.56, 0.05, 2.52, 0.03);
  for (const y of [P + 0.12, P + 1.02, P + 2.10]) k.box('wood_dark', 787.75, y, -209.575, 13.5, 0.09, 0.028);
  k.at(chain(T(787.5, P + 1.62, -209.595), RY(180)), () => {
    k.box('wood_dark', 0, 0, -0.006, 1.22, 0.86, 0.022); k.box('paper', 0, 0, 0.008, 1.12, 0.76, 0.012, { tint: [0.96, 0.92, 0.78] });
    k.at(T(0, 0, 0.018), () => { centred(k, 'paint_black', 'うみ ゆき', 0.24, 0.085, { w: 0.09 }); for (let i = 0; i < 6; i++) { const y = 0.13 - i * 0.085, t = `${6 + i * 2} ${['12', '45', '08', '31', '50', '17'][i]}`; write(k, 'paint_black', t, -0.46, y, 0.05, { w: 0.09 }); write(k, 'paint_black', `${7 + i * 2} 00`, 0.08, y, 0.05, { w: 0.09 }); k.tube('paint_red', [[-0.48, y + r.r(0.01, 0.04), 0.004], [0.40, y + r.r(0.01, 0.04), 0.004]], 0.006, 4); } });
  });
  for (const [x, w, hh, t] of [[793.0, 0.52, 0.74, [0.75, 0.86, 0.9]], [782.3, 0.6, 0.8, [1.0, 0.82, 0.7]]]) k.at(chain(T(x, P + 1.58, -209.585), RY(180), RZ(r.r(-3, 3))), () => { k.box('paper', 0, 0, 0, w, hh, 0.008, { tint: t }); k.at(T(0, 0, 0.007), () => { centred(k, 'paint_red', 'なつ', hh * 0.24, 0.13, { w: 0.09 }); for (let i = 0; i < 3; i++) k.tube('paint_blue', Array.from({ length: 17 }, (_, j) => [-w * 0.42 + j * w * 0.052, -0.08 - i * 0.07 + 0.022 * Math.sin(j * 1.3 + i), 0]), 0.008, 4); k.sphere('paint_red', 0.08, 0.06, -0.012, 0.06, 14, { sy: 1 }); }); });
  // Un banco más, fuera de la marquesina, mirando por donde sale el sol.
  k.at(chain(T(807.4, P, -210.0), RY(180)), () => K.bench(k, 1.7));
}
