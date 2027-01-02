// Apoyo: que todo lo que toca el suelo lo toque de verdad. Parte cada zona en piezas, mide el hueco bajo su base y lo cierra.
// 1) underpin: estira hasta el terreno las bases que quedan en el aire (la esquina de una casa en cuesta, un poste corto)
// 2) unstick (planes.mjs): separa las piezas que comparten plano, que es lo que parpadea
// 3) settle: asienta la hierba, los matorrales y los árboles sobre la malla real del terreno, no sobre la fórmula
// support.mjs usa las mismas medidas para avisar de lo que aquí no se puede cerrar solo.
import { BVH, trisOf } from './lib.mjs'; import { buildTerrain } from './terrain.mjs'; import { MODELS } from './vegetation.mjs'; import { Kit } from './kit.mjs'; import { deps } from './cache.mjs'; import { pieces } from './pieces3d.mjs'; import { unstick } from './planes.mjs';
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
const { min, max, abs, hypot, round, floor } = Math;
export const GAP = 0.025, NEAR = 0.02, AIR = /^(shaft|steam|mist|glow|glass|glint)/, SOFT = /^(leaf|cloth|rope|paper|bamboo_leaf|shaft|steam|mist|glow|glass|glint|water|paddy|grass|flower|terrain)/;
export { pieces };
// Árbol de triángulos que sabe a qué pieza pertenece cada uno y por qué cara se le da.
export class Solid {
  constructor(tris, ids) { this.b = new BVH(tris); this.ids = ids; }
  // not: pieza que no cuenta. front: solo las caras que dan al rayo.
  hit(ox, oy, oz, dx, dy, dz, tmax, not = -9, front = false) {
    const { nodes, idx, t } = this.b; if (!nodes.length) return null; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, st = [0]; let best = tmax, id = -9, back = false;
    while (st.length) {
      const nd = nodes[st.pop()], b = nd.b; let t0 = 0, t1 = best, a = (b[0] - ox) * ix, c = (b[3] - ox) * ix; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; a = (b[1] - oy) * iy; c = (b[4] - oy) * iy; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; a = (b[2] - oz) * iz; c = (b[5] - oz) * iz; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue;
      if (nd.l >= 0) { st.push(nd.l, nd.r); continue; }
      for (let i = nd.s; i < nd.e; i++) {
        const w = idx[i]; if (this.ids[w] === not) continue; const q = w * 9, ax = t[q], ay = t[q + 1], az = t[q + 2], ux = t[q + 3] - ax, uy = t[q + 4] - ay, uz = t[q + 5] - az, vx = t[q + 6] - ax, vy = t[q + 7] - ay, vz = t[q + 8] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (abs(det) < 1e-10 || (front && det < 0)) continue;
        const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * px + sy * py + sz * pz); if (u < -1e-6 || u > 1.000001) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = f * (dx * qx + dy * qy + dz * qz); if (v < -1e-6 || u + v > 1.000001) continue; const h = f * (vx * qx + vy * qy + vz * qz); if (h > 1e-5 && h < best) { best = h; id = this.ids[w]; back = det < 0; }
      }
    }
    return id === -9 ? null : { t: best, id, back };
  }
  // Quién tiene una cara a menos de r de un punto (sin contar a los que skip descarta). null si no hay nadie.
  touch(x, y, z, r, skip) {
    const { nodes, idx, t } = this.b; if (!nodes.length) return null; const st = [0];
    while (st.length) {
      const nd = nodes[st.pop()], b = nd.b; if (x < b[0] - r || x > b[3] + r || y < b[1] - r || y > b[4] + r || z < b[2] - r || z > b[5] + r) continue;
      if (nd.l >= 0) { st.push(nd.l, nd.r); continue; }
      for (let i = nd.s; i < nd.e; i++) { const w = idx[i], q = w * 9; if (away(x, y, z, t, q) <= r && !skip(this.ids[w])) return this.ids[w]; }
    }
    return null;
  }
}
// Distancia de un punto a un triángulo (las nueve coordenadas desde q).
const away = (px, py, pz, t, q) => {
  const ax = t[q], ay = t[q + 1], az = t[q + 2], ux = t[q + 3] - ax, uy = t[q + 4] - ay, uz = t[q + 5] - az, vx = t[q + 6] - ax, vy = t[q + 7] - ay, vz = t[q + 8] - az, wx = px - ax, wy = py - ay, wz = pz - az, uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uu * vv - uv * uv;
  if (D > 1e-14) { const a = (vv * wu - uv * wv) / D, b = (uu * wv - uv * wu) / D; if (a >= 0 && b >= 0 && a + b <= 1) return hypot(wx - a * ux - b * vx, wy - a * uy - b * vy, wz - a * uz - b * vz); }
  const edge = (ox, oy, oz, ex, ey, ez) => { const l = ex * ex + ey * ey + ez * ez, h = l > 1e-14 ? max(0, min(1, (ox * ex + oy * ey + oz * ez) / l)) : 0; return hypot(ox - h * ex, oy - h * ey, oz - h * ez); };
  return min(edge(wx, wy, wz, ux, uy, uz), edge(wx, wy, wz, vx, vy, vz), edge(wx - ux, wy - uy, wz - uz, vx - ux, vy - uy, vz - uz));
};
let TER = null; export const ground = () => { if (!TER) { const l = []; for (const t of buildTerrain()) if (t.step < 99) for (const v of trisOf(t.geo)) l.push(v); TER = l; } return TER; };
// Lo que hay alrededor de una caja: terreno (-1), mar (-2) y piezas propias o de otras zonas.
export function around(box, own, regions, zone) {
  const l = [], ids = [], R = 2, inside = (a, o) => max(a[o], a[o + 3], a[o + 6]) > box[0] - R && min(a[o], a[o + 3], a[o + 6]) < box[3] + R && max(a[o + 2], a[o + 5], a[o + 8]) > box[2] - R && min(a[o + 2], a[o + 5], a[o + 8]) < box[5] + R, T = ground();
  for (let o = 0; o < T.length; o += 9) if (inside(T, o)) { for (let i = 0; i < 9; i++) l.push(T[o + i]); ids.push(-1); }
  const sea = [box[0] - 20, 0, box[2] - 20, box[0] - 20, 0, box[5] + 20, box[3] + 20, 0, box[5] + 20, box[0] - 20, 0, box[2] - 20, box[3] + 20, 0, box[5] + 20, box[3] + 20, 0, box[2] - 20]; l.push(...sea); ids.push(-2, -2);
  own.forEach((c, n) => { const P = c.g.p, I = c.g.i; for (const t of c.t) { for (let e = 0; e < 3; e++) { const i = I[t + e] * 3; l.push(P[i], P[i + 1], P[i + 2]); } ids.push(n); } });
  // Lo de otras zonas cuenta como apoyo fijo.
  for (const [z, k] of Object.entries(regions)) if (z !== zone) for (const [m, g] of k.groups) if (!AIR.test(m)) { const P = g.p, I = g.i, a = new Array(9); for (let t = 0; t < I.length; t += 3) { for (let e = 0; e < 3; e++) { const i = I[t + e] * 3; a[e * 3] = P[i]; a[e * 3 + 1] = P[i + 1]; a[e * 3 + 2] = P[i + 2]; } if (inside(a, 0)) { l.push(...a); ids.push(-3); } } }
  return new Solid(new Float32Array(l), Int32Array.from(ids));
}
// Hueco entre un punto de la base y lo que tenga debajo. 0 si toca o está enterrado; Infinity si no hay nada a 4 m.
export const gapAt = (S, x, y, z, not) => { const e = 1e-4, u = S.hit(x + e, y - 0.004, z + e, 1e-5, 1, 1e-5, 1.6, not); if (u && u.back) return { gap: 0, id: u.id }; const d = S.hit(x + e, y + GAP, z + e, 1e-5, -1, 1e-5, 4, not); return d ? { gap: max(0, d.t - GAP), id: d.id } : { gap: Infinity, id: -9 }; };
// Base de una pieza: sus vértices más bajos y puntos intermedios de las aristas de abajo.
export function base(c) {
  const P = c.g.p, I = c.g.i, y0 = c.b[1], low = c.v.filter((i) => P[i * 3 + 1] < y0 + 0.03), is = new Set(low), pts = new Map(), put = (x, y, z) => pts.set(`${round(x * 20)},${round(z * 20)}`, [x, y, z]); for (const i of low) put(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  if (pts.size < 400) for (const t of c.t) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const i = I[t + a], j = I[t + b]; if (!is.has(i) || !is.has(j)) continue; const L = hypot(P[i * 3] - P[j * 3], P[i * 3 + 2] - P[j * 3 + 2]), n = min(40, floor(L / 0.4)); for (let s = 1; s < n; s++) { const u = s / n; put(P[i * 3] + (P[j * 3] - P[i * 3]) * u, P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * u, P[i * 3 + 2] + (P[j * 3 + 2] - P[i * 3 + 2]) * u); } }
  const l = [...pts.values()]; return { low, pts: l, size: l.length ? hypot(max(...l.map((p) => p[0])) - min(...l.map((p) => p[0])), max(...l.map((p) => p[2])) - min(...l.map((p) => p[2]))) : 0 };
}
// Suelo para apoyar: terreno, mar, otra zona o una pieza ancha (calzada, patio, tarima).
const FLOOR = /^(terrain|asphalt|cobble|stone|slab|gravel|concrete|soil|sand|wood_floor|tatami|tile|line_)/, wide = (c) => c && FLOOR.test(c.mat) && (c.b[3] - c.b[0]) * (c.b[5] - c.b[2]) > 3; export const isGround = (own, id) => id === -1 || id === -2 || id === -3 || (id >= 0 && wide(own[id]));
// Una calzada o un paño son láminas: no tienen canto que alargar hasta el suelo.
const sheet = (c, low) => { const P = c.g.p, top = new Map(), key = (i) => round(P[i * 3] / 0.04) * 100003 + round(P[i * 3 + 2] / 0.04); for (const i of c.v) { const k = key(i), y = P[i * 3 + 1]; if (!(top.get(k) >= y)) top.set(k, y); } let n = 0; for (const i of low) if (top.get(key(i)) - P[i * 3 + 1] > 0.04) n++; return n < low.length * 0.3; };
// Clasifica la base de una pieza: 'corner' (una parte toca y otra no), 'short' (poste que no llega) o null.
export function judge(c, n, own, S) {
  if (SOFT.test(c.mat)) return null; const b = base(c), h = c.b[4] - c.b[1]; if (!b.pts.length || b.pts.length > 900 || sheet(c, b.low)) return null; const g = b.pts.map((p) => ({ p, ...gapAt(S, ...p, n) })), on = g.filter((e) => e.gap <= GAP && isGround(own, e.id)), other = g.filter((e) => e.gap <= GAP && !isGround(own, e.id)), air = g.filter((e) => e.gap > 0.05 && e.gap < 1.5 && isGround(own, e.id));
  if (!air.length) return null; const worst = air.reduce((a, e) => (e.gap > a.gap ? e : a));
  if (b.size > 0.3 && on.length && !other.length && air.length / g.length > 0.08) { // fuera de lo que ya está apoyado
    const far = max(...air.map((e) => min(...on.map((o) => hypot(o.p[0] - e.p[0], o.p[2] - e.p[2]))))); if (far > 0.28) return { kind: 'corner', gap: worst.gap, at: worst.p, b }; }
  if (b.size < 0.45 && h > 2 * b.size && h > 0.3 && !on.length && !other.length && air.length === g.length && worst.gap < 0.7) { const touch = b.pts.slice(0, 8).some((p) => [0.02, 0.1 * h, 0.2 * h, 0.3 * h, 0.4 * h].some((y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, z]) => S.hit(p[0] - x * 0.02, p[1] + y, p[2] - z * 0.02, x + 1e-5, 1e-5, z + 1e-5, 0.07, n)))); if (!touch) return { kind: 'short', gap: worst.gap, at: worst.p, b }; }
  return null;
}
// Baja cada vértice de la base hasta el suelo. La textura se alarga lo mismo que la pieza.
function stretch(c, b, n, S) {
  const g = c.g, P = g.p, is = new Set(b.low), down = new Map(); for (const i of b.low) { const q = gapAt(S, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], n); if (q.gap > 0.01 && q.gap < 2.5) down.set(i, q.gap + 0.05); } if (!down.size) return 0;
  const uv = new Map(); for (const t of c.t) { const v = [g.i[t], g.i[t + 1], g.i[t + 2]]; if (!v.some((i) => down.has(i)) || v.every((i) => is.has(i))) continue; const y = v.map((i) => P[i * 3 + 1]), U = v.map((i) => [g.uv[i * 2], g.uv[i * 2 + 1]]), E = (a) => { const e1 = [0, 1, 2].map((k) => P[v[1] * 3 + k] - P[v[0] * 3 + k]), e2 = [0, 1, 2].map((k) => P[v[2] * 3 + k] - P[v[0] * 3 + k]), d11 = e1[0] ** 2 + e1[1] ** 2 + e1[2] ** 2, d22 = e2[0] ** 2 + e2[1] ** 2 + e2[2] ** 2, d12 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], D = d11 * d22 - d12 * d12; if (abs(D) < 1e-12) return 0; const p = (e1[1] * d22 - e2[1] * d12) / D, q = (e2[1] * d11 - e1[1] * d12) / D; return p * (U[1][a] - U[0][a]) + q * (U[2][a] - U[0][a]); }, du = E(0), dv = E(1); void y; for (const i of v) if (down.has(i) && !uv.has(i)) uv.set(i, [du, dv]); }
  for (const [i, d] of down) { P[i * 3 + 1] -= d; const q = uv.get(i); if (q) { g.uv[i * 2] -= q[0] * d; g.uv[i * 2 + 1] -= q[1] * d; } } return down.size;
}
// Ancho menor de una base: lo que es plano cuelga de una pared, no se apoya en el suelo.
const thick = (pts) => { let w = 1e9; for (let a = 0; a < 180; a += 15) { const c = Math.cos(a / 57.3), s = Math.sin(a / 57.3), d = pts.map((p) => p[0] * c + p[2] * s); w = min(w, max(...d) - min(...d)); } return w; };
// Conjuntos de piezas en contacto: aristas que se cruzan y vértices a menos de 2,5 cm de otra cara (una tarjeta de follaje, a poco más de medio ancho). Devuelve los que no llegan al suelo.
export function islands(own, S) {
  const G = own.length, up = Array.from({ length: G + 1 }, (_, i) => i), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, link = (a, b) => { if (b < 0) b = G; a = find(a); b = find(b); if (a !== b) up[min(a, b)] = max(a, b); };
  own.forEach((c, n) => { const P = c.g.p, I = c.g.i, sv = max(1, floor(c.v.length / 36)), st = max(1, floor(c.t.length / 30)), R = c.mat === 'petal' ? 0.05 : /^leaf/.test(c.mat) ? max(0.10, 0.6 * max(c.b[3] - c.b[0], c.b[5] - c.b[2])) : GAP; if (c.b[1] < 0.02) link(n, -2);
    for (let t = 0; t < c.t.length; t += st) for (let e = 0; e < 3; e++) { const a = I[c.t[t] + e] * 3, b = I[c.t[t] + (e + 1) % 3] * 3, d = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], l = hypot(...d); if (l < 1e-4) continue; const h = S.hit(P[a], P[a + 1], P[a + 2], d[0] / l + 1e-7, d[1] / l + 1e-7, d[2] / l + 1e-7, l, n); if (h) link(n, h.id); }
    for (let k = 0; k < c.v.length; k += sv) { const i = c.v[k] * 3; for (const [x, y, w] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const h = S.hit(P[i] - x * 0.008, P[i + 1] - y * 0.008, P[i + 2] - w * 0.008, x + 1e-6, y + 1e-6, w + 1e-6, R + 0.008, n); if (h) link(n, h.id); } } });
  // El follaje que se solapa es una sola copa: una tarjeta con la caja metida en la de otra no está suelta.
  const leaves = own.map((c, i) => i).filter((i) => /^leaf/.test(own[i].mat)).sort((a, b) => own[a].b[0] - own[b].b[0]);
  for (let a = 0; a < leaves.length; a++) { const A = own[leaves[a]].b; for (let j = a + 1; j < leaves.length && own[leaves[j]].b[0] <= A[3]; j++) { const B = own[leaves[j]].b; if (B[1] <= A[4] && A[1] <= B[4] && B[2] <= A[5] && A[2] <= B[5]) link(leaves[a], leaves[j]); } }
  // Lo que queda suelto pero tiene otra cara a menos de 2 cm está sujeto, aunque ningún rayo según los ejes la encuentre.
  for (let more = true; more;) { more = false; for (let n = 0; n < G; n++) { const c = own[n]; if (find(n) === find(G) || AIR.test(c.mat)) continue; const P = c.g.p, sv = max(1, floor(c.v.length / 24)); for (let k = 0; k < c.v.length; k += sv) { const i = c.v[k] * 3, id = S.touch(P[i], P[i + 1], P[i + 2], NEAR, (j) => j >= -2 && (j < 0 ? find(G) : find(j)) === find(n)); if (id !== null && id !== -2) { link(n, id); more = true; break; } } } }
  const root = find(G), sets = new Map(); own.forEach((c, i) => { const r = find(i); if (r === root || AIR.test(c.mat) || /^(water|paddy)/.test(c.mat)) return; if (!sets.has(r)) sets.set(r, []); sets.get(r).push(i); });
  return [...sets.values()].map((ids) => { const b = ids.reduce((a, i) => a.map((v, e) => (e < 3 ? min(v, own[i].b[e]) : max(v, own[i].b[e]))), [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); return { ids, b, size: [b[3] - b[0], b[4] - b[1], b[5] - b[2]] }; }).filter((e) => max(...e.size) > 0.04);
}
export const near = (zone, regions) => { const own = pieces(regions[zone]), box = own.reduce((b, c) => [min(b[0], c.b[0]), 0, min(b[2], c.b[2]), max(b[3], c.b[3]), 0, max(b[5], c.b[5])], [1e9, 0, 1e9, -1e9, 0, -1e9]); return { own, S: own.length ? around(box, own, regions, zone) : null }; };
// Cierra huecos en una zona: alarga bases y baja o calza los conjuntos sueltos que casi tocan lo que tienen debajo. Devuelve cuántos arregla.
export function underpin(zone, regions) {
  let { own, S } = near(zone, regions), n = 0; if (!S) return 0;
  own.forEach((c, i) => { const j = judge(c, i, own, S); if (j && j.gap < (j.kind === 'short' ? 0.7 : 1.5) && stretch(c, j.b, i, S)) n++; });
  for (let pass = 0; pass < 2; pass++) { ({ own, S } = near(zone, regions)); let moved = 0;
    for (const g of islands(own, S)) { if (thick(g.ids.flatMap((i) => [[own[i].b[0], 0, own[i].b[2]], [own[i].b[3], 0, own[i].b[5]]])) < 0.03) continue; const mine = new Set(g.ids), low = g.ids.filter((i) => own[i].b[1] < g.b[1] + 0.04 && !AIR.test(own[i].mat)); let gap = 1e9; for (const i of low) for (const p of base(own[i]).pts.slice(0, 60)) { const q = gapAt(S, ...p, i); if (!mine.has(q.id)) gap = min(gap, q.gap); } if (gap > 0.36) continue;
      if (max(...g.size) < 1.1 || gap < 0.05) { const seen = new Set(); for (const i of g.ids) for (const v of own[i].v) { const key = own[i].g.p, e = v * 3 + 1; if (seen.has(own[i].mat + v)) continue; seen.add(own[i].mat + v); key[e] -= gap + 0.006; } moved++; } else for (const i of low) { const b = base(own[i]); if (thick(b.pts) > 0.10 && !sheet(own[i], b.low) && stretch(own[i], b, i, S)) moved++; } }
    n += moved; if (!moved) break; }
  return n;
}
// Todas las zonas a la vez, repartidas en hilos; las que no han cambiado salen de la caché.
export async function seatAll(regions) {
  const { Worker } = await import('node:worker_threads'), { availableParallelism } = await import('node:os'), q = Object.keys(regions).filter((z) => !fresh(z, regions)).sort((a, b) => regions[b].tris() - regions[a].tris()), N = min(availableParallelism() - 2, 8, q.length);
  await Promise.all(Array.from({ length: N }, () => new Promise((ok, no) => { const w = new Worker(new URL('./support.mjs', import.meta.url), { workerData: { only: 'seat' } }), nx = () => w.postMessage(q.length ? q.shift() : null); w.on('message', nx); w.on('error', no); w.on('exit', ok); nx(); })));
  let n = 0; for (const z of Object.keys(regions)) n += seat(z, regions); return n;
}
// Lo mismo, recordando el resultado mientras no cambien la zona ni el terreno.
const DIR = resolve(import.meta.dirname, '../../build/seat'); let SRC = null;
const stamp = (k) => { if (!SRC) { const h = createHash('sha1'); for (const f of ['seat.mjs', 'planes.mjs', 'pieces3d.mjs', ...deps('terrain.mjs')].sort()) h.update(readFileSync(resolve(import.meta.dirname, f))); SRC = h.digest('hex'); } const h = createHash('sha1').update(SRC); for (const [m, g] of k.groups) h.update(m).update(new Float32Array(g.p)); return h.digest('hex'); }, fresh = (zone, regions) => { const f = `${DIR}/${zone}.json`; return existsSync(f) && readFileSync(f, 'utf8').slice(8, 48) === stamp(regions[zone]); };
export function seat(zone, regions) {
  const k = regions[zone]; if (k.seated) return 0; const key = stamp(k), file = `${DIR}/${zone}.json`, old = existsSync(file) ? JSON.parse(readFileSync(file)) : null; k.seated = true;
  const move = (d) => { for (const [m, l] of Object.entries(d)) { const g = k.groups.get(m); for (let i = 0; i < l.length; i += 6) { const v = l[i]; for (let e = 0; e < 3; e++) g.p[v * 3 + e] += l[i + 1 + e]; g.uv[v * 2] += l[i + 4]; g.uv[v * 2 + 1] += l[i + 5]; } } };
  if (old?.key === key) { move(old.d); return old.n; }
  const was = [...k.groups].map(([m, g]) => [m, g, Float64Array.from(g.p), Float64Array.from(g.uv)]), n = underpin(zone, regions) + unstick(k), d = {}, r5 = (v) => (Number.isFinite(v) ? round(v * 1e5) / 1e5 : 0); for (const [m, g, p, uv] of was) { const l = []; for (let i = 0; i < p.length / 3; i++) { const [x, y, z] = [0, 1, 2].map((e) => g.p[i * 3 + e] - p[i * 3 + e]), u = g.uv[i * 2] - uv[i * 2], v = g.uv[i * 2 + 1] - uv[i * 2 + 1]; if (x || y || z || u || v) l.push(i, r5(x), r5(y), r5(z), r5(u), r5(v)); } if (l.length) d[m] = l; }
  // Recién calculado o leído de la caché, el resultado es el mismo hasta el último decimal.
  for (const [, g, p, uv] of was) { for (let i = 0; i < p.length; i++) g.p[i] = p[i]; for (let i = 0; i < uv.length; i++) g.uv[i] = uv[i]; } move(d);
  mkdirSync(DIR, { recursive: true }); writeFileSync(file, JSON.stringify({ key, n, d })); return n;
}
// --- Vegetación y rocas
const feet = new Map(); export const footprint = (m) => { // puntos más bajos del modelo, repartidos alrededor del pie
  if (!feet.has(m)) { const k = new Kit(); MODELS[m].f(k); const cell = new Map(); let y0 = 1e9; for (const g of k.groups.values()) for (let i = 1; i < g.p.length; i += 3) y0 = min(y0, g.p[i]); for (const g of k.groups.values()) for (let i = 0; i < g.p.length; i += 3) { if (g.p[i + 1] > y0 + 0.22) continue; const key = `${round(g.p[i] / 0.12)},${round(g.p[i + 2] / 0.12)}`, q = cell.get(key); if (!q || g.p[i + 1] < q[1]) cell.set(key, [g.p[i], g.p[i + 1], g.p[i + 2]]); } const l = [...cell.values()]; feet.set(m, l.length > 14 ? l.filter((_, i) => i % Math.ceil(l.length / 14) === 0) : l); } return feet.get(m); };
// Altura de la malla del terreno en un punto, por rejilla: rápido para miles de matas.
export function heights(regions = {}) { const T = [...Object.values(regions).flatMap((k) => (k.groups.has('terrain') ? trisOf({ groups: new Map([['terrain', k.groups.get('terrain')]]) }) : []))], C = 4; for (const v of ground()) T.push(v); const cell = new Map(); for (let o = 0; o < T.length; o += 9) { const x0 = floor(min(T[o], T[o + 3], T[o + 6]) / C), x1 = floor(max(T[o], T[o + 3], T[o + 6]) / C), z0 = floor(min(T[o + 2], T[o + 5], T[o + 8]) / C), z1 = floor(max(T[o + 2], T[o + 5], T[o + 8]) / C); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 100003 + j; let l = cell.get(k); if (!l) cell.set(k, l = []); l.push(o); } }
  return (x, z) => { const l = cell.get(floor(x / C) * 100003 + floor(z / C)); let best = null; if (l) for (const o of l) { const ax = T[o], az = T[o + 2], ux = T[o + 3] - ax, uz = T[o + 5] - az, vx = T[o + 6] - ax, vz = T[o + 8] - az, D = ux * vz - uz * vx; if (abs(D) < 1e-9) continue; const px = x - ax, pz = z - az, u = (px * vz - pz * vx) / D, v = (ux * pz - uz * px) / D; if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue; const y = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]); if (best === null || y > best) best = y; } return best; }; }
export const FREE = /^(rice|tetrapod|bamboo|lily|pebbles)/; // crecen en agua, descansan unas sobre otras o van sobre el camino
// Hueco máximo bajo el pie de una instancia, y cuánto hay que bajarla para que ninguna raíz quede al aire.
export const lift = (m, M, h) => { let hi = -1e9, lo = 1e9; for (const f of footprint(m)) { const x = M[0] * f[0] + M[4] * f[1] + M[8] * f[2] + M[12], y = M[1] * f[0] + M[5] * f[1] + M[9] * f[2] + M[13], z = M[2] * f[0] + M[6] * f[1] + M[10] * f[2] + M[14], g = h(x, z); if (g === null) continue; hi = max(hi, y - g); lo = min(lo, y - g); } return { hi, lo }; };
export function settle(scatter, regions) { if (scatter.settled) return 0; Object.defineProperty(scatter, 'settled', { value: true }); const h = heights(regions); let n = 0; for (const [m, a] of Object.entries(scatter)) { if (FREE.test(m)) continue; for (const M of a) { const q = lift(m, M, h); if (q.hi > 0.02) { M[13] -= q.hi + 0.01; n++; } } } return n; }
