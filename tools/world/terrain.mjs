// Terreno único. Los caminos y explanadas tallan la superficie por debajo de su propia malla:
// nunca hay dos caras a la misma altura, que es lo que provoca parpadeo.
import { Geo, clamp, lerp, smooth, fbm, vnoise, norm, offset } from './lib.mjs';
import * as L from './layout.mjs';

const CELL = 24, buckets = new Map(), key = (i, j) => i * 100003 + j;
const put = (x0, z0, x1, z1, it) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(it); } };
const addLine = (pts, o) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], R = o.hw + o.margin + o.fall; put(Math.min(a[0], b[0]) - R, Math.min(a[2], b[2]) - R, Math.max(a[0], b[0]) + R, Math.max(a[2], b[2]) + R, { t: 'seg', a, b, o }); } };
for (const p of L.PATHS) addLine(p.pts, { id: p.id, hw: p.hw, margin: 2.4, fall: p.fall, drop: 0.3, rim: 0.05, dirt: 1 });
const inTT = (z) => z < L.TRAIN_TUNNEL[0] - 6 && z > L.TRAIN_TUNNEL[1] + 6;
addLine(L.TRACK.filter((p) => p[2] > -455 && p[2] <= L.TRAIN_TUNNEL[1] + 7), { id: 'via', hw: 2.3, margin: 1.6, fall: 9, drop: 1.0, rim: 0.85, gravel: 1 });
addLine(L.TRACK.filter((p) => p[2] >= L.TRAIN_TUNNEL[0] - 7 && p[2] <= L.SOUTH_PORTAL + 7), { id: 'via2', hw: 2.3, margin: 1.6, fall: 9, drop: 1.0, rim: 0.85, gravel: 1 });
addLine(L.TRACK.filter((p) => p[2] >= L.SOUTH_PORTAL + 6), { id: 'tunelsur', hw: 3, margin: 3, fall: 34, tunnel: 1 });
addLine(L.TRACK.filter((p) => inTT(p[2])), { id: 'tuneltren', hw: 3, margin: 3, fall: 22, tunnel: 1 });
for (const p of L.PADS) { const R = p.f + 3; put(p.x - p.hx - R, p.z - p.hz - R, p.x + p.hx + R, p.z + p.hz + R, { t: 'pad', p }); }
for (const p of L.FIELDS) put(p.x - p.hx - 5, p.z - p.hz - 5, p.x + p.hx + 5, p.z + p.hz + 5, { t: 'field', p });
// Suelo de los tramos construidos (escalera, túnel): el terreno queda por debajo o por encima de la obra.
const STAIR = { x0: 451, x1: 500, z: -340, hw: 3.3 };
export const TUNNEL = [L.along(L.TUN[0]), ...L.ROUTE.filter((p) => p[3] > L.TUN[0] + 1.5 && p[3] < L.TUN[1] - 1.5).filter((_, i) => i % 3 === 0).map((p) => [p[0], p[1], p[2]]), L.along(L.TUN[1])];
addLine(TUNNEL.slice(2, -2), { id: 'tunel', hw: 3, margin: 3, fall: 9, tunnel: 1 });

export const CANAL = [[-38.5, 0, -30], [-63, 0, -72], [-67.5, 0, -100], [-67, 0, -124], [-56, 0, -153], [-38, 0, -182], [-20, 0, -207], [-4, 0, -231], [4.4, 0, -252], [6, 0, -285]]; // lecho de riego, al oeste del camino
addLine(CANAL.map(([x, , z]) => [x, 2.5, z]), { id: 'canal', hw: 1.1, margin: 1.2, fall: 3.4, canal: 1 });

export function sample(x, z, noCanal = false) {
  let h = L.base(x, z), dirt = 0, grav = 0, mud = 0, near = 99; const its = buckets.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (its) {
    const hit = new Map();
    for (const it of its) if (it.t === 'seg') {
      const { a, b, o } = it, dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t), e = hit.get(o.id);
      if (!e || d < e.d) hit.set(o.id, { d, y: lerp(a[1], b[1], t), o });
    }
    for (const it of its) if (it.t === 'field') {
      const p = it.p, d = Math.max(Math.abs(x - p.x) - p.hx, Math.abs(z - p.z) - p.hz);
      if (d < 0.2) { h = p.y - 0.42; mud = 1; } else if (d < 4.5) h = lerp(p.y + 0.06, h, smooth(1.4, 4.5, d));
    }
    const pads = its.filter((i) => i.t === 'pad').map((i) => ({ p: i.p, d: Math.hypot(Math.max(0, Math.abs(x - i.p.x) - i.p.hx), Math.max(0, Math.abs(z - i.p.z) - i.p.hz)) }));
    for (const { p, d } of pads) if (d < p.f) { h = lerp(p.y - 0.12, h, smooth(0.6, p.f, d)); if (d < 0.5) mud = 0; }
    const order = [...hit.values()].sort((a, b) => (b.d - b.o.hw) - (a.d - a.o.hw));
    for (const { d, y, o } of order) {
      if (o.canal && noCanal) continue;
      if (o.canal) { if (d < 3.0) { h = Math.min(h, y - 1.2); mud = d < 2.6 ? 1 : mud; } else if (d < 5.4) h = lerp(Math.min(h, y - 0.35), h, smooth(3.0, 5.4, d)); continue; }
      if (o.tunnel) { const R = 3.4 + o.fall; if (d < 3.4) h = Math.max(h, y + 6.4); else if (d < R) h = Math.max(h, lerp(y + 6.4, h, smooth(3.4, R, d))); continue; }
      const e = d - o.hw; if (e > o.margin + o.fall) continue;
      const rimY = y - o.rim, inY = y - o.drop;
      // Bajo el eje también se rellena: si el monte queda más bajo que el camino, no se abre un foso.
      if (e < -0.9) h = inY; else if (e < o.margin) h = lerp(inY, rimY, smooth(-0.9, 0.9, e)); else { const w = smooth(o.margin, o.margin + o.fall, e); h = lerp(rimY, h, w); }
      if (e < o.margin + 1) mud = 0;
      if (o.dirt) { dirt = Math.max(dirt, smooth(1.7, -0.2, e + 1.4 * (vnoise(x / 1.7, z / 1.7) - 0.5))); near = Math.min(near, e); }
      if (o.gravel) grav = Math.max(grav, smooth(1.9, 0.2, e + 1.1 * (vnoise(x / 1.3, z / 1.3) - 0.5)));
    }
    if (x > STAIR.x0 - 1 && x < STAIR.x1 + 1.5 && Math.abs(z - STAIR.z) < 8) { // talud a ambos lados de la escalera, siempre bajo los peldaños
      const t = L.WALK.slice(L.WALK.indexOf(L.at('escalera')), L.WALK.indexOf(L.at('cima')) + 1); let y = t[0][1]; for (let i = 0; i < t.length - 1; i++) if (x >= t[i][0]) y = lerp(t[i][1], t[i + 1][1], clamp((x - t[i][0]) / (t[i + 1][0] - t[i][0])));
      const d = Math.abs(z - STAIR.z); if (d < STAIR.hw + 1) h = Math.min(h, y - 0.75); else h = lerp(Math.min(h, y + 0.4), h, smooth(STAIR.hw + 1, 8, d));
    }
  }
  return { h, dirt, grav, mud, near };
}
// Boca de los túneles: se recorta el terreno para que no tape la entrada (la portada de piedra cubre el borde).
const HOLES = [...TUNNEL.map((p) => [p[0], p[1], p[2]]), ...L.TRACK.filter((p) => p[2] <= L.TRAIN_TUNNEL[0] + 1 && p[2] >= L.TRAIN_TUNNEL[1] - 1 || p[2] >= L.SOUTH_PORTAL - 1).map((p) => [p[0], p[1] - 0.5, p[2]])];
const cutOut = (a, b, c) => { const x = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3, y = Math.min(a[1], b[1], c[1]); for (const q of HOLES) if (Math.hypot(q[0] - x, q[2] - z) < 3.5 && y < q[1] + 5.0) return true; return false; };
export const H = (x, z) => sample(x, z).h;

const forest = (x, z) => { // densidad de bosque 0..1: laderas de la costa y corona de la isla
  if (x < 60) { const plain = smooth(110, 40, z) * smooth(-470, -345, z); return clamp(lerp(smooth(12, 30, (z < -330 ? 24 : L.trackX(z)) - x), smooth(-150, -200, x), plain) * smooth(0.20, 0.36, fbm(x / 60, z / 60, 3))); }
  return clamp(smooth(480, 540, x) * smooth(24, 30, L.base(x, z)) + smooth(620, 650, x) * smooth(6, 12, L.base(x, z)) + 0.5 * smooth(0.5, 0.6, fbm(x / 30, z / 30, 3)));
};
export { forest };

// Reparto de materiales en un punto: hierba, tierra, roca, arena y grava. Lo comparten el terreno y los taludes añadidos.
export function weights(x, z, q, slope, step = 2) {
  const f = forest(x, z), nn = vnoise(x / 5, z / 5), rock = smooth(0.33, 0.50, slope + 0.10 * (nn - 0.5)) * (step > 2 ? 0.12 : 1 - 0.6 * f), sand = q.mud ? 0 : smooth(1.9, 1.0, q.h + 0.7 * (nn - 0.5)) * (1 - rock * 0.8), soil = Math.max(q.dirt * 0.95, f * 0.85, q.mud), gr = q.grav, grass = Math.max(0, 1 - rock - sand - soil - gr), s = grass + rock + sand + soil + gr || 1; return [grass / s, soil / s, rock / s, sand / s, gr / s];
}
export function buildTerrain(log) {
  const TS = 96, X0 = -576, X1 = 960, Z0 = -960, Z1 = 1440, nodes = [], stats = { tiles: 0 };
  const pts = [...L.ROUTE.filter((_, i) => i % 6 === 0).map((p) => [p[0], p[2], 0]), ...L.TRACK.filter((_, i) => i % 4 === 0).map((p) => [p[0], p[2], 34]), [-92, -160, 0], [-138, -170, 10], [-92, -90, 0]];
  const far = new Map();
  for (let x = X0; x < X1; x += TS) for (let z = Z0; z < Z1; z += TS) {
    let d = 1e9; for (const p of pts) d = Math.min(d, Math.hypot(Math.max(x - p[0], 0, p[0] - x - TS), Math.max(z - p[1], 0, p[1] - z - TS)) + p[2]);
    let mx = -99; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) mx = Math.max(mx, L.base(x + i * TS / 4, z + j * TS / 4));
    if (mx < -13) continue; // mar abierto: el agua es opaca y no se ve el fondo
    let step = d < 14 ? 2 : d < 60 ? 4 : d < 200 ? 8 : 16; if (mx < -1.5) step = Math.max(step, 8);
    const geo = new Geo(), g = geo.group('terrain'), n = TS / step, row = n + 3; // una fila extra hace de faldón
    for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) {
      const sk = i < 0 || j < 0 || i > n || j > n, px = x + clamp(i, 0, n) * step, pz = z + clamp(j, 0, n) * step, q = sample(px, pz), e = Math.max(1, step * 0.5);
      const nx = H(px - e, pz) - H(px + e, pz), nz = H(px, pz - e) - H(px, pz + e), N = norm([nx, 2 * e, nz]), sl = 1 - N[1];
      const w = weights(px, pz, q, sl, step);
      g.p.push(px, q.h - (sk ? 1.5 + step * 0.6 : 0), pz); g.n.push(...N); g.uv.push(px, pz); g.c.push(...w.slice(0, 4)); g.uv2.push(w[4], 1);
    }
    for (let j = 0; j < row - 1; j++) for (let i = 0; i < row - 1; i++) { const a = j * row + i, b = a + 1, c = a + row, e = c + 1; if ((i + j) & 1) g.i.push(a, c, b, b, c, e); else g.i.push(a, c, e, a, e, b); }
    stats.tiles++; if (HOLES.some((q) => q[0] > x - 5 && q[0] < x + TS + 5 && q[2] > z - 5 && q[2] < z + TS + 5)) { const v = (i) => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]], o = []; for (let i = 0; i < g.i.length; i += 3) if (!cutOut(v(g.i[i]), v(g.i[i + 1]), v(g.i[i + 2]))) o.push(g.i[i], g.i[i + 1], g.i[i + 2]); g.i = o; }
    if (step >= 8) { const k = `${Math.floor(x / 480)}_${Math.floor(z / 480)}`; if (!far.has(k)) far.set(k, new Geo()); const G = far.get(k).group('terrain'), o = G.p.length / 3; for (const a of ['p', 'n', 'uv', 'c', 'uv2']) for (const v of g[a]) G[a].push(v); for (const v of g.i) G.i.push(v + o); } else nodes.push({ name: `t_${x}_${z}`.replace(/-/g, 'm'), geo, step });
  }
  for (const [k, geo] of far) nodes.push({ name: `lejos_${k}`.replace(/-/g, 'm'), geo, step: 16 });
  // Relieve de horizonte
  L.FAR.forEach(([cx, cz, rx, rz], q) => {
    const geo = new Geo(), g = geo.group('terrain'), n = 26, ex = rx * 1.15, ez = rz * 1.15;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = cx + (i / n * 2 - 1) * ex, z = cz + (j / n * 2 - 1) * ez, h = L.farH(x, z), e = 6, N = norm([L.farH(x - e, z) - L.farH(x + e, z), 2 * e, L.farH(x, z - e) - L.farH(x, z + e)]), r = smooth(0.35, 0.55, 1 - N[1]), sa = smooth(4, 1, h) * (1 - r);
      g.p.push(x, h, z); g.n.push(...N); g.uv.push(x, z); g.c.push((1 - r - sa) * 0.35, (1 - r - sa) * 0.65, r, sa); g.uv2.push(0, 1);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1; g.i.push(a, c, b, b, c, c + 1); }
    nodes.push({ name: `horizonte_${q}`, geo, step: 99 });
  });
  log?.(`terreno: ${stats.tiles} teselas`);
  return nodes;
}
// Suelo físico: solo la franja que se puede pisar.
export function terrainCollider() {
  const geo = new Geo(), g = geo.group('col'), st = 1.5, idx = new Map(), id = (i, j) => { const k = i * 65536 + j + 32768; let v = idx.get(k); if (v === undefined) { v = g.p.length / 3; g.p.push(i * st, H(i * st, j * st), j * st); idx.set(k, v); } return v; }, done = new Set(), SK = [L.s('puente'), L.s('isla'), L.TUN[0] + 1, L.TUN[1] - 1];
  for (const p of L.ROUTE) {
    if (p[3] > SK[0] && p[3] < SK[1] || p[3] > SK[2] && p[3] < SK[3]) continue; const R = p[3] > 66 && p[3] < 146 ? 29 : 17, a = Math.floor((p[0] - R) / st), b = Math.floor((p[2] - R) / st), n = Math.ceil(2 * R / st);
    for (let i = a; i < a + n; i++) for (let j = b; j < b + n; j++) { const k = i * 65536 + j; if (done.has(k)) continue; done.add(k); if (H(i * st, j * st) < -1.2) continue; const q = id(i, j), r = id(i + 1, j), s = id(i, j + 1), t = id(i + 1, j + 1); g.i.push(q, s, r, r, s, t); }
  }
  const v = (i) => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]], o = []; for (let i = 0; i < g.i.length; i += 3) if (!cutOut(v(g.i[i]), v(g.i[i + 1]), v(g.i[i + 2]))) o.push(g.i[i], g.i[i + 1], g.i[i + 2]); g.i = o;
  return geo;
}
// El monte como telón: rejilla gruesa, siempre por debajo del terreno de verdad, para que el motor no dibuje lo que queda detrás de una ladera.
export function terrainBlinds(step = 12) {
  const v = [], idx = [], at = new Map(), R = 130, near = L.ROUTE.filter((_, i) => i % 12 === 0), y = (i, j) => { let m = 1e9; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) m = Math.min(m, sample(i * step + a * step / 2, j * step + b * step / 2).h); return m - 0.6; }, id = (i, j) => { const k = i * 65536 + j + 32768; if (!at.has(k)) { at.set(k, v.length); v.push([i * step, y(i, j), j * step]); } return at.get(k); }, done = new Set();
  for (const p of near) for (let i = Math.floor((p[0] - R) / step); i < (p[0] + R) / step; i++) for (let j = Math.floor((p[2] - R) / step); j < (p[2] + R) / step; j++) { const k = i * 65536 + j + 32768; if (done.has(k)) continue; done.add(k); const q = [id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)]; if (Math.max(...q.map((e) => v[e][1])) < 1.5) continue; idx.push(q[0], q[2], q[1], q[1], q[2], q[3]); }
  const used = new Map(), V = []; return { v: (idx.forEach((e) => { if (!used.has(e)) { used.set(e, V.length); V.push(v[e]); } }), V), i: idx.map((e) => used.get(e)) };
}
// Malla del mar: densa cerca de la costa, con la profundidad cocida por vértice (color y transparencia sin parpadeo).
export function buildSea() {
  const nodes = [], TS = 192;
  for (let x = -96; x < 1536; x += TS) for (let z = -1344; z < 1536; z += TS) {
    let mn = 1e9, mx = -1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const h = L.base(x + i * TS / 6, z + j * TS / 6); mn = Math.min(mn, h); mx = Math.max(mx, h); } if (mn > 0.4) continue;
    const step = mx > -13 && x < 900 ? 6 : 48, n = TS / step, geo = new Geo(), g = geo.group('water');
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const px = x + i * step, pz = z + j * step, h = step < 40 ? H(px, pz) : Math.max(L.base(px, pz), L.farH(px, pz)); g.p.push(px, 0, pz); g.n.push(0, 1, 0); g.uv.push(px, pz); g.c.push(1, 1, 1, 1); g.uv2.push(-h, 0); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1; if (step < 40 && Math.min(g.uv2[a * 2], g.uv2[b * 2], g.uv2[c * 2], g.uv2[c * 2 + 2]) < -3 && Math.max(g.uv2[a * 2], g.uv2[b * 2], g.uv2[c * 2], g.uv2[c * 2 + 2]) < -3) continue; g.i.push(a, c, b, b, c, c + 1); }
    nodes.push({ name: `mar_${x}_${z}`.replace(/-/g, 'm'), geo });
  }
  const geo = new Geo(), g = geo.group('water'), R = [[-96, 1536], [-1344, 1536]]; // corona exterior hasta el horizonte
  const F = 6000, X = [-F, R[0][0], R[0][1], F], Z = [-F, R[1][0], R[1][1], F];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (i === 1 && j === 1) continue; const o = g.p.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.p.push(X[i + a], 0, Z[j + b]); g.n.push(0, 1, 0); g.uv.push(X[i + a], Z[j + b]); g.c.push(1, 1, 1, 1); g.uv2.push(30, 0); } g.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  nodes.push({ name: 'mar_abierto', geo });
  return nodes;
}
