// Vegetación: bosque, hierba, flores y setos. Coloca solo donde el terreno lo pide y nada lo ocupa.
import { inGrove } from './fin_camino.mjs';
import { onTable } from './banquet.mjs';
import { rng, vnoise, fbm, clamp, lerp, smooth, chain, T, RX, RY, S, smoothNormals } from './lib.mjs';
import * as L from './layout.mjs';
import * as K from './kit.mjs';
import { sample, forest } from './terrain.mjs';
import { regions, scatter, put, beside } from './regions.mjs';

const C = 0.3, occ = new Set(), k_ = (x, z) => (Math.floor(x / C) + 20000) * 65536 + Math.floor(z / C) + 32768;
export function occupancy() { // celdas ocupadas por cualquier pieza cercana al suelo
  const skip = /^(water|leaf|grass|rice|flower)/;
  for (const k of Object.values(regions)) for (const [m, g] of k.groups) { if (skip.test(m)) continue; const p = g.p; for (let i = 0; i < g.i.length; i += 3) { const a = g.i[i] * 3, b = g.i[i + 1] * 3, c = g.i[i + 2] * 3, x = (p[a] + p[b] + p[c]) / 3, z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3, lo = Math.min(p[a + 1], p[b + 1], p[c + 1]); if (lo > sample(x, z).h + 1.3) continue; const l1 = Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]), l2 = Math.hypot(p[c] - p[a], p[c + 2] - p[a + 2]), n = Math.min(60, Math.ceil(Math.max(l1, l2) / 0.22)); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / Math.max(1, n), t = v / Math.max(1, n); occ.add(k_(p[a] + (p[b] - p[a]) * s + (p[c] - p[a]) * t, p[a + 2] + (p[b + 2] - p[a + 2]) * s + (p[c + 2] - p[a + 2]) * t)); } } }
}
const free = (x, z, r = 0) => { for (const [a, b] of r ? [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) if (occ.has(k_(x + a, z + b))) return false; return true; };
// Roca: esfera aplastada y facetada con planos de corte, para que no parezca una bola.
const rockShape = (k, seed, sc, seg = 18) => { const r = rng(seed), cuts = Array.from({ length: 11 }, () => { const a = r() * 6.283, u = r.r(-0.35, 1), q = Math.sqrt(1 - u * u); return [Math.cos(a) * q, u, Math.sin(a) * q, r.r(0.62, 0.92)]; }); k.sphere('rock', 0, 0, 0, 1, seg); const g = k.groups.get('rock'), p = g.p; for (let i = 0; i < p.length; i += 3) { for (const [a, b, c, d] of cuts) { const t = p[i] * a + p[i + 1] * b + p[i + 2] * c - d; if (t > 0) { p[i] -= a * t; p[i + 1] -= b * t; p[i + 2] -= c * t; } } const w = 1 + (fbm(p[i] * 2.3 + seed, p[i + 1] * 2.3 + p[i + 2] * 1.9, 3) - 0.5) * 0.22; p[i] *= sc[0] * w; p[i + 1] *= sc[1] * w; p[i + 2] *= sc[2] * w; }
  const o = {}; for (const [a, n] of [['p', 3], ['uv', 2], ['c', g.c?.length / p.length * 3], ['uv2', g.uv2?.length / p.length * 3]]) if (g[a]?.length) { o[a] = []; for (const i of g.i) for (let e = 0; e < n; e++) o[a].push(g[a][i * n + e]); } o.n = []; for (let i = 0; i < o.p.length; i += 9) { const q = o.p, u = [q[i + 3] - q[i], q[i + 4] - q[i + 1], q[i + 5] - q[i + 2]], v = [q[i + 6] - q[i], q[i + 7] - q[i + 1], q[i + 8] - q[i + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (let e = 0; e < 3; e++) o.n.push(n[0] / l, n[1] / l, n[2] / l); }
  Object.assign(g, o); g.i = g.i.map((_, i) => i); smoothNormals(k, 'rock', 32); };
// Versión ligera de un modelo para verlo de lejos: una parte de las hojas, más grandes, y sin las piezas menores de least metros.
const lite = (f, keep, grow, least = 0) => (k) => {
  const s = new K.Kit(); f(s);
  for (const [m, g] of s.groups) {
    const o = k.group(m), card = /^leaf_(broad|dark|pine|cedar|bamboo)$/.test(m); let n = 0;
    for (let t = 0; t < g.i.length;) { // cada pieza ocupa un bloque seguido de vértices y de triángulos
      let a = Infinity, b = -1, e = t; do { for (let q = 0; q < 3; q++) { a = Math.min(a, g.i[e + q]); b = Math.max(b, g.i[e + q]); } e += 3; } while (e < g.i.length && Math.min(g.i[e], g.i[e + 1], g.i[e + 2]) <= b);
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let v = a; v <= b; v++) for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], g.p[v * 3 + q]); hi[q] = Math.max(hi[q], g.p[v * 3 + q]); }
      const c = lo.map((v, q) => (v + hi[q]) / 2), z = card ? grow : 1, stay = card ? Math.floor((n + 1) * keep) > Math.floor(n * keep) : Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) >= least; n++;
      if (stay) { const base = o.p.length / 3; for (let v = a; v <= b; v++) { for (let q = 0; q < 3; q++) { o.p.push(c[q] + (g.p[v * 3 + q] - c[q]) * z); o.n.push(g.n[v * 3 + q]); } o.uv.push(g.uv[v * 2], g.uv[v * 2 + 1]); for (let q = 0; q < 4; q++) o.c.push(g.c[v * 4 + q]); } for (let q = t; q < e; q++) o.i.push(g.i[q] - a + base); }
      t = e;
    }
    if (!o.i.length) k.groups.delete(m);
  }
};
// Mata lejana: un triángulo ancho por brizna. Cubre lo mismo que la cercana con una décima parte de la malla.
const tuftFar = (k, seed, mat, o) => { const r = rng(seed), g = k.group(mat); for (let i = 0; i < o.n; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * o.r, x = Math.cos(a) * q, z = Math.sin(a) * q, h = o.h * r.r(0.66, 1.08), f = r() * 6.283, l = h * r.r(0.12, 0.4), dx = Math.cos(f), dz = Math.sin(f), w = o.w * r.r(0.85, 1.2), c = r(), id = [[-w, 0, 0], [w, 0, 0], [0, l, 1]].map(([e, b, t]) => k.vert(g, [x + dx * b - dz * e, h * 0.9 * t, z + dz * b + dx * e], [dx, 0.5, dz], [0, 0], [t, c, 0, 1])); g.i.push(...id); } };
// Flores de lejos: un aspa de color por flor y el tallo plano.
const flowerFar = (k, mat, x, y, z, R, tint) => { for (const a of [0, 90]) k.at(chain(T(x, y, z), RY(a), RX(-25)), () => k.quad(mat, [-R, -R, 0], [R, -R, 0], [R, R, 0], [-R, R, 0], { tint })); };
const TREES = { a: (k) => K.treeBroad(k, 11, 8.6, 'leaf_broad'), b: (k) => K.treeBroad(k, 23, 7.2, 'leaf_dark'), c: (k) => K.treeBroad(k, 37, 10.2, 'leaf_broad') }, CEDARS = [[1, 25, 0.44], [2, 29, 0.5], [3, 21, 0.38]], cedar = (i) => (k) => K.treeCedar(k, ...CEDARS[i]), BAMBOO = [[1, 9.5, 7], [2, 8, 6]], grove = (i) => (k) => K.bambooClump(k, ...BAMBOO[i]), PINES = { a: (k) => K.treePine(k, 3, 7.5), b: (k) => K.treePine(k, 8, 6.2) };
// Cedro lejano: fuste liso y pocas ramas anchas, con la misma silueta que el cercano.
const cedarFar = (i) => (k) => { const h = CEDARS[i][1]; k.tube('bark_cedar', [[0, -0.4, 0], [0, h * 0.97, 0]], [h * 0.034, 0.05], 5); const s = new K.Kit(); cedar(i)(s); s.groups.delete('bark_cedar'); lite((q) => { for (const [m, g] of s.groups) q.groups.set(m, g); }, 0.13, 2.3)(k); };
// Cada modelo dice entre qué metros se dibuja y qué modelo lo releva más lejos (far). cell es el lado de la celda que se descarta entera; las de un
// nivel lejano son múltiplo de las del cercano. lod y swap: el relevo lo hace el shader planta a planta, así que no hay saltos ni huecos entre celdas.
export const MODELS = {
  ...Object.fromEntries(Object.entries(TREES).flatMap(([i, f]) => [[`tree_${i}`, { f, range: [0, 46], far: `tree_${i}_mid`, cell: 32, lod: true }], [`tree_${i}_mid`, { f: lite(f, 0.44, 1.48, 3.2), range: [46, 112], far: `tree_${i}_far`, cell: 32, lod: true }]])),
  tree_c_far: { f: (k) => { const r = rng(37); k.tube('bark', [[0, -0.5, 0], [0, 5.4, 0]], [0.37, 0.21], 6); K.blob(k, 'leaf_broad', 0, 6.8, 0, 3.2, 18, r, { cs: 1.05, wind: 0.1 }); }, range: [112, 900], cell: 192, lod: true, noShadow: true },
  tree_a_far: { f: (k) => { const r = rng(5); k.tube('bark', [[0, -0.5, 0], [0, 4.6, 0]], [0.32, 0.18], 5); K.blob(k, 'leaf_broad', 0, 5.7, 0, 2.7, 15, r, { cs: 1.05, wind: 0.1 }); }, range: [112, 900], cell: 192, lod: true, noShadow: true }, tree_b_far: { f: (k) => { const r = rng(6); k.tube('bark', [[0, -0.5, 0], [0, 3.9, 0]], [0.28, 0.15], 5); K.blob(k, 'leaf_dark', 0, 4.8, 0, 2.4, 14, r, { cs: 1.1, wind: 0.1 }); }, range: [112, 900], cell: 192, lod: true, noShadow: true },
  ...Object.fromEntries(Object.entries(PINES).flatMap(([i, f]) => [[`pine_${i}`, { f, range: [0, 56], far: `pine_${i}_far`, cell: 32, lod: true }], [`pine_${i}_far`, { f: lite(f, 0.42, 1.5, 2.4), range: [56, 300], cell: 64, lod: true }]])),
  ...Object.fromEntries(CEDARS.flatMap((_, i) => [[`cedar_${i}`, { f: cedar(i), range: [0, 60], far: `cedar_${i}_mid`, cell: 32, lod: true }], [`cedar_${i}_mid`, { f: lite(cedar(i), 0.36, 1.58, 3), range: [60, 150], far: `cedar_${i}_far`, cell: 32, lod: true }], [`cedar_${i}_far`, { f: cedarFar(i), range: [150, 560], cell: 192, lod: true, noShadow: true }]])),
  ...Object.fromEntries(BAMBOO.flatMap((_, i) => [[`bamboo_${i}`, { f: grove(i), range: [0, 30], far: `bamboo_${i}_far`, cell: 24, lod: true }], [`bamboo_${i}_far`, { f: lite(grove(i), 0.44, 1.5, 2), range: [30, 220], cell: 24, lod: true }]])),
  bush_a: { f: (k) => K.bush(k, 1, 0.75, 'leaf_dark'), range: [0, 110] }, bush_b: { f: (k) => K.bush(k, 2, 0.95, 'leaf_broad'), range: [0, 110] },
  grass_a: { f: (k) => K.tuft(k, 1, 'grass', { n: 10, h: 0.40 }), range: [0, 22], far: 'grass_a_far', cell: 16, noShadow: true, swap: true }, grass_a_far: { f: (k) => tuftFar(k, 1, 'grass_far', { n: 7, h: 0.40, r: 0.27, w: 0.030 }), range: [14, 46], cell: 48, noShadow: true, swap: true },
  grass_b: { f: (k) => K.tuft(k, 2, 'grass', { n: 13, h: 0.66, r: 0.30 }), range: [0, 22], far: 'grass_b_far', cell: 16, noShadow: true, swap: true }, grass_b_far: { f: (k) => tuftFar(k, 2, 'grass_far', { n: 9, h: 0.66, r: 0.31, w: 0.030 }), range: [14, 46], cell: 48, noShadow: true, swap: true },
  rice: { f: (k) => K.tuft(k, 3, 'rice', { n: 7, h: 0.86, r: 0.13, w: 0.011 }), range: [0, 26], far: 'rice_far', cell: 16, noShadow: true, swap: true }, rice_far: { f: (k) => tuftFar(k, 3, 'rice_far', { n: 6, h: 0.86, r: 0.17, w: 0.021 }), range: [17, 92], cell: 48, noShadow: true, swap: true },
  higanbana: { f: (k) => K.tuft(k, 4, 'flower_red', { n: 3, h: 0.22, flowers: 5, fh: 0.46, petals: 6, pl: 0.075, pw: 0.008, curl: true, r: 0.2 }), range: [0, 17], far: 'higanbana_far', cell: 12, noShadow: true },
  higanbana_far: { f: (k) => { const r = rng(4); tuftFar(k, 4, 'flower_red', { n: 4, h: 0.24, r: 0.2, w: 0.016 }); for (let i = 0; i < 5; i++) { const x = r.r(-0.2, 0.2), z = r.r(-0.2, 0.2), h = 0.46 * r.r(0.85, 1.12); k.at(chain(T(x, 0, z), RY(r() * 180)), () => k.quad('flower_red', [-0.007, 0, 0], [0.007, 0, 0], [0.007, h, 0], [-0.007, h, 0], { tint: [0.45, 0.5, 0, 1] })); flowerFar(k, 'flower_red', x, h + 0.03, z, 0.062, [0.8, 0.5, 1, 1]); } }, range: [17, 46], noShadow: true },
  sunflower: { f: (k) => K.sunflowers(k, 5), range: [0, 24], far: 'sunflower_far', cell: 12, noShadow: true },
  sunflower_far: { f: (k) => { for (const [x, z, H] of [[-0.10, 0.05, 1.62], [0.13, -0.08, 1.30]]) { k.tube('leaf_bamboo_stem', [[x, -0.05, z], [x, H, z + 0.03]], [0.021, 0.014], 3, { tint: [0.75, 0.80, 0.7] }); for (let i = 0; i < 5; i++) k.at(chain(T(x, H * (0.24 + 0.13 * i), z), RY(i * 137 + 20), RX(-10)), () => { const w = lerp(0.085, 0.05, i / 4), l = lerp(0.25, 0.15, i / 4); k.quad('petal', [-w, 0, l * 0.1], [w, 0, l * 0.1], [w * 0.7, -0.02, l], [-w * 0.7, -0.02, l], { tint: [0.12, 0.27, 0.025] }); }); k.at(chain(T(x, H + 0.005, z + 0.095), RX(66)), () => { k.lathe('petal', 0, 0.014, 0, [[0.165, 0], [0.07, 0.008]], 9, { tint: [1, 0.64, 0.02] }); k.lathe('petal', 0, -0.006, 0, [[0.07, 0], [0.165, 0.008]], 9, { tint: [0.62, 0.44, 0.03] }); k.lathe('wood_dark', 0, 0.02, 0, [[0.080, 0.004], [0.001, 0.016]], 8, { tint: [0.62, 0.48, 0.38] }); }); } }, range: [24, 64], noShadow: true },
  hollyhock: { f: (k) => { const r = rng(15); for (let s = 0; s < 3; s++) { const x = r.r(-0.16, 0.16), z = r.r(-0.16, 0.16), H = r.r(1.15, 1.7); k.tube('leaf_bamboo_stem', [[x, 0, z], [x + r.r(-0.05, 0.05), H, z + r.r(-0.05, 0.05)]], [0.013, 0.006], 5); for (let i = 0; i < 11; i++) { const y = H * (0.36 + 0.60 * i / 11), a = i * 2.4, R = 0.062 * (1.15 - 0.6 * i / 11), c = s % 2 ? [1, 0.62, 0.72] : [1, 0.22, 0.30]; k.at(chain(T(x + Math.cos(a) * 0.055, y, z + Math.sin(a) * 0.055), RY(-a * 57.3 + 90)), () => k.at(RX(68), () => k.lathe('petal', 0, 0, 0, [[R * 0.9, 0.034], [R, 0.024], [0.012, 0]], 9, { tint: c }))); } for (let i = 0; i < 5; i++) { const a = i * 1.3 + s; k.sphere('leaf_plain', x + Math.cos(a) * 0.13, 0.12 + i * 0.09, z + Math.sin(a) * 0.13, 0.085, 7, { sy: 0.18 }); } } }, range: [0, 18], far: 'hollyhock_far', cell: 24, noShadow: true },
  hollyhock_far: { f: (k) => { const r = rng(15); for (let s = 0; s < 3; s++) { const x = r.r(-0.16, 0.16), z = r.r(-0.16, 0.16), H = r.r(1.15, 1.7), e = [x + r.r(-0.05, 0.05), H, z + r.r(-0.05, 0.05)], c = s % 2 ? [1, 0.62, 0.72] : [1, 0.22, 0.30]; k.tube('leaf_bamboo_stem', [[x, 0, z], e], [0.014, 0.008], 3); for (let i = 0; i < 11; i++) { const R = 0.062 * (1.15 - 0.6 * i / 11) * 0.92, a = i * 2.4; k.at(chain(T(x + Math.cos(a) * 0.075, H * (0.36 + 0.60 * i / 11) + 0.01, z + Math.sin(a) * 0.075), RY(-a * 57.3 + 90), RX(-22)), () => k.quad('petal', [-R, -R, 0], [R, -R, 0], [R, R, 0], [-R, R, 0], { tint: c })); } for (let i = 0; i < 5; i++) k.at(chain(T(x, 0.12 + i * 0.09, z), RY(i * 74 + s * 57)), () => k.quad('petal', [-0.06, 0, 0.05], [0.06, 0, 0.05], [0.07, 0.01, 0.21], [-0.07, 0.01, 0.21], { tint: [0.27, 0.50, 0.17] })); } }, range: [18, 60], noShadow: true },
  hydrangea: { f: (k) => { K.bush(k, 5, 0.6, 'leaf_broad', 26); const r = rng(6); for (let i = 0; i < 13; i++) { const a = r() * 6.283, u = r.r(0.2, 1), q = Math.sqrt(1 - u * u) * 0.68; k.sphere('flower_blue', Math.cos(a) * q, 0.34 + u * 0.62, Math.sin(a) * q, 0.115, 7, { tint: [0.6 + 0.4 * r(), r(), 1, 1] }); } }, range: [0, 46], noShadow: true },
  rock_a: { f: (k) => rockShape(k, 11, [1.0, 0.62, 0.82]), range: [0, 420], cell: 96 },
  rock_b: { f: (k) => rockShape(k, 29, [0.86, 0.80, 0.72]), range: [0, 420], cell: 96 },
  pebbles: { f: (k) => { const r = rng(12); for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.42, s = r.r(0.014, 0.036), w = r.r(0.6, 1.15); k.sphere('slab', Math.cos(a) * d, s * 0.32, Math.sin(a) * d, s, 6, { sy: r.r(0.5, 0.75), tint: [w, w * r.r(0.95, 1), w * r.r(0.88, 1)] }); } }, range: [0, 11], far: 'pebbles_far', cell: 12, noShadow: true },
  pebbles_far: { f: (k) => { const r = rng(12); for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.42, s = r.r(0.014, 0.036), w = r.r(0.6, 1.15), y = s * (0.32 + r.r(0.5, 0.75)); r(); r(); k.lathe('slab', Math.cos(a) * d, 0, Math.sin(a) * d, [[s, 0], [s * 0.72, y * 0.8], [0.0005, y]], 5, { tint: [w, w * 0.97, w * 0.94] }); } }, range: [11, 26], noShadow: true },
  tetrapod: { f: (k) => K.tetrapod(k, 1), range: [0, 420], cell: 96 },
};
export function grow() {
  occupancy(); const r = rng(404), near = L.ROUTE.filter((_, i) => i % 5 === 0);
  // Bosque de las laderas (se ve desde el tren y cierra el horizonte del pueblo)
  const wood = (x0, x1, z0, z1, st, dens) => { for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) { const px = x + r.r(-0.45, 0.45) * st, pz = z + r.r(-0.45, 0.45) * st, f = forest(px, pz); if (r() > f * dens) continue; const q = sample(px, pz); if (q.h < 1.6 || q.mud || q.near < 2.6 || !free(px, pz, 0.9)) continue; const e = 1.5, sl = Math.abs(sample(px + e, pz).h - sample(px - e, pz).h) / 3; if (sl > 2.3) continue; const c = px > 60 && L.base(px, pz) > 26 && r() < 0.55; const m = c ? r.pick(['cedar_0', 'cedar_1', 'cedar_2']) : r.pick(['tree_a', 'tree_b', 'tree_b', 'tree_c']); put(m, px, q.h - 0.15, pz, r.r(0, 360), r.r(0.8, 1.25) * (c ? 0.8 : 1)); } };
  const tz = (z) => (z < -330 ? 24 : L.trackX(z)); for (let z = -520; z < 1290; z += 60) { wood(tz(z) - 95, tz(z) - 7, z, z + 60, 6.2, 0.95); wood(tz(z) - 250, tz(z) - 95, z, z + 60, 9.5, 0.9); } wood(440, 780, -540, -180, 6.6, 0.9);
  // Boca sur: el bosque cubre el monte del que sale el tren; el lado del mar queda libre para la cámara de inicio
  for (let x = -40; x < 92; x += 5.4) for (let z = 1212; z < 1330; z += 5.4) { const px = x + r.r(-2.2, 2.2), pz = z + r.r(-2.2, 2.2), d = Math.abs(px - L.trackX(pz)); if (pz < 1249 ? d < (px > L.trackX(pz) ? 32 : 8.5) : d < 1) continue; const q = sample(px, pz); if (q.h < 3.4 || forest(px, pz) > 0.5 || !free(px, pz, 0.8)) continue; put(r.pick(['tree_a', 'tree_b', 'tree_c', 'tree_b']), px, q.h - 0.15, pz, r.r(0, 360), r.r(0.7, 1.15)); }
  // Ladera entre la vía y el mar: matorral en manchas y algún pino
  for (let z = 1240; z > 40; z -= 1.15) { if (z < 802 && z > 643) continue; const cl = vnoise(z / 9, 7.7); for (let i = 0; i < 3; i++) { const x = L.trackX(z) + r.r(5.2, 30), q = sample(x, z); if (q.h < 1.5 || q.mud || !free(x, z, 0.5)) continue; if (r() < 0.75 * cl) put(r.pick(['bush_a', 'bush_b', 'bush_b']), x, q.h - 0.14, z, r.r(0, 360), r.r(0.55, 1.35)); else if (r() < 0.6) put(r() < 0.5 ? 'grass_b' : 'grass_a', x, q.h - 0.04, z, r.r(0, 360), r.r(1.0, 1.7)); if (z < 1130 && q.h > 2.2 && x > L.trackX(z) + 9 && r() < 0.012) put('pine_b', x, q.h - 0.1, z, r.r(0, 360), r.r(0.7, 1.0)); } }
  // Pinos sobre el mar
  for (let z = 1236; z > -330; z -= 13) { if (z < 800 && z > 640 || Math.abs(z) < 34 || Math.abs(z + 240) < 12) continue; const x = L.trackX(z) - r.r(4.6, 7.5), q = sample(x, z); if (z > 60 && q.h > 2 && q.h < 14 && free(x, z, 0.6) && r() < 0.35) put(r.pick(['pine_a', 'pine_b']), x, q.h - 0.1, z, r.r(0, 360), r.r(0.8, 1.15)); }
  for (const [x, z, s] of [[-7.5, 9, 1.1], [13, 9.5, 0.9], [38, -230.6, 1], [44, -252, 1.1], [409, -274, 1], [424, -276.5, 1.2], [437, -350, 1], [520.8, -458, 0.8], [541.6, -447, 0.72], [752, -207, 1], [764, -205.5, 1.15], [778, -204.6, 0.95], [745, -224, 1.1]]) { const q = sample(x, z); if (q.h > 0.4) put(s > 1 ? 'pine_a' : 'pine_b', x, q.h - 0.1, z, r.r(0, 360), s); }
  // Franja del recorrido: hierba alta, flores, setos
  const md = new Map(), G0 = 0.47, R0 = 21; for (const p of near) for (let x = Math.floor((p[0] - R0) / G0); x < (p[0] + R0) / G0; x++) for (let z = Math.floor((p[2] - R0) / G0); z < (p[2] + R0) / G0; z++) { const id = (x + 9000) * 65536 + z + 32768, d = Math.hypot(x * G0 - p[0], z * G0 - p[2]); if (d < R0 && !(md.get(id) <= d)) md.set(id, d); }
  for (const [id, d] of md) { const x = Math.floor(id / 65536) - 9000, z = id % 65536 - 32768, px = (x + r()) * G0, pz = (z + r()) * G0, q = sample(px, pz); if (q.h < 1.25 || q.mud || q.dirt > 0.75 || q.grav > 0.5 || !free(px, pz)) continue; const cl = vnoise(px / 3.1, pz / 3.1); if (r() > (0.35 + cl * 0.8) * (1 - forest(px, pz) * 0.55) * smooth(22, 10, d) + 0.04) continue; put(cl > 0.55 ? 'grass_b' : 'grass_a', px, q.h - 0.04, pz, r.r(0, 360), r.r(0.8, 1.25)); }
  for (const p of near) for (let i = 0; i < 3; i++) { const a = r() * 6.283, d = r.r(3.2, 15), x = p[0] + Math.cos(a) * d, z = p[2] + Math.sin(a) * d, q = sample(x, z); if (q.h < 1.4 || q.mud || q.near < 1.4 || !free(x, z, 0.5)) continue; put(r.pick(['bush_a', 'bush_b', 'bush_a']), x, q.h - 0.12, z, r.r(0, 360), r.r(0.6, 1.2)); }
  const patch = (m, x, z, R1, n, s = 1) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R1, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, q = sample(px, pz); if (q.h < 1 || q.mud || q.near < 0.2 || !free(px, pz, 0.12) || Math.abs(sample(px, pz, true).h - q.h) > 0.08) continue; put(m, px, q.h - 0.03, pz, m === 'sunflower' ? 90 + r.r(-28, 28) : r.r(0, 360), s * r.r(0.82, 1.2)); } }; // los girasoles miran todos al este
  patch('sunflower', -66, -70, 6, 90); patch('sunflower', 2.5, 9.5, 4, 40); { const f = (s, lat, R1, n) => { const q = beside(s, lat); patch('hollyhock', q.x, q.z, R1, n); }; f(72, 4.6, 2.4, 26); f(79, 6.4, 2.8, 36); f(108, 5.6, 2.6, 30); f(52, 4.4, 2.0, 18); f(47, -4.6, 2.4, 18); const q = beside(58, -5.4); patch('sunflower', q.x, q.z, 3.4, 40); } patch('sunflower', 14, -249, 4, 40); patch('higanbana', -42, -64, 6, 80); patch('higanbana', -37, -176, 7, 110); for (let i = 0; i < 6; i++) patch('higanbana', 455 + i * 8.4, -340 + (i % 2 ? 1 : -1) * 4.7, 2.6, 70); patch('higanbana', 548, -446, 4, 70); patch('higanbana', 640, -286, 5, 80); patch('higanbana', 760, -209, 4, 60); patch('hydrangea', 533, -443, 3.2, 14); patch('hydrangea', 547, -458.5, 4, 14); patch('hydrangea', -68, -98, 4, 12);
  // El desbroce se aplica al final para conservar la secuencia de siembra de la isla.
  const stop = beside(226, 4.5);
  for (const id of ['grass_a','grass_b']) {
    scatter[id] = scatter[id].filter(m => {
      const x = m[12], z = m[14];
      if (Math.abs(x + 65.2) < 5.55 && Math.abs(z + 79) < 2.8 || onTable(x, z)) return false;
      return Math.hypot(x - stop.x, z - stop.z) > 2.65;
    });
  }
  // Jardín de la casa de Mio: estanque y tienda despejados, y la hierba corta entre las tapias
  for (const id of Object.keys(scatter)) if (/^(grass|pine|tree|hydrangea|bush|higanbana)/.test(id)) {
    const grass = id.startsWith('grass'), tree = /^(pine|tree)/.test(id);
    scatter[id] = scatter[id].filter((m, i) => {
      const x = m[12], z = m[14];
      if (x < 520 || x > 543.8 || z < -462 || z > -441) return true;
      if (Math.hypot(x - 541.5, z + 446.6) < (tree ? 3.4 : 1.6) || Math.hypot((x - 531.6) / 2.9, (z + 443.85) / 1.75) < 1) return false;
      if (grass) for (const e of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m[e] *= 0.62;
      return !grass || i % 3 !== 0;
    });
  }
  // Bajo la arboleda no crece hierba alta ni flores: queda alguna mata suelta.
  for (const id of ['grass_a', 'grass_b', 'grass_a_far', 'grass_b_far', 'higanbana', 'sunflower', 'hollyhock']) if (scatter[id]) scatter[id] = scatter[id].filter((m, i) => i % 7 === 0 || !inGrove(m[12], m[14]));
}
// Niveles de un modelo, del más cercano al más lejano, con su celda y entre qué metros se dibuja cada celda entera.
// La sombra de un árbol la da siempre el nivel siguiente: pesa la mitad y en el suelo no se distingue.
export const SHADE_M = 120;
export const levels = (m) => {
  const out = []; for (let k = m; k; k = MODELS[k].far) { const d = MODELS[k], cell = d.cell || out.at(-1)?.cell || 64, r = Math.round(cell * 0.71), soft = d.lod || d.swap; out.push({ model: k, cell, r, begin: soft ? Math.max(0, d.range[0] - r) : d.range[0], end: d.range[1] + (soft || !d.far ? r : 0), lod: d.lod ? d.range : null, shadow: !d.noShadow }); }
  if (!out[0].lod || !out[0].shadow || out.length < 2) return out; const [near, next, last] = out, cut = near.lod[1]; for (const v of out) v.shadow = false;
  // Las sombras lejanas pesan muy poco: celdas el doble de grandes, que son la cuarta parte de llamadas.
  const wide = near.cell * 2, rw = Math.round(wide * 0.71);
  if (!last) out.push({ ...next, cell: wide, begin: 0, end: SHADE_M + rw, lod: [0, SHADE_M], shadow: 'only' });
  else out.push({ ...next, cell: near.cell, begin: 0, end: cut + near.r, lod: [0, cut], shadow: 'only' }, { ...last, cell: wide, begin: Math.max(0, cut - rw), end: SHADE_M + rw, lod: [cut, SHADE_M], shadow: 'only' });
  return out;
};
