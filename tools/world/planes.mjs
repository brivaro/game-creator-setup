// Caras en el mismo plano: cómo encontrarlas y cómo separarlas. Lo usan seat.mjs (al generar) y flicker.mjs (al comprobar).
// Con la misma profundidad, la tarjeta elige una cara u otra en cada píxel y cada fotograma: eso es el parpadeo.
import { MATERIALS } from './materials.mjs'; import { pieces } from './pieces3d.mjs';
// Separación que aún parpadea (lo que pierde una coordenada de 800 m en coma flotante más el redondeo de la cámara), lo que se separa y el área que importa.
const { floor, abs, min, max, hypot, round } = Math; export const GAP = 0.0012, STEP = 0.004, MIN = 0.0025; const CELL = 8;
export const SKIP = /^(leaf|water|grass|rice|flower|steam|mist|shaft|glow_|con_|rain)/, two = (m) => !!MATERIALS[m]?.two; const clear = (m) => MATERIALS[m]?.alpha === 'blend'; // lo transparente no escribe profundidad: entre ellos no compiten
// Añade a out las caras de una malla: vértices, normal, tinte, material y dueño. M la coloca en el mundo.
export function addFaces(out, owner, m, g, M = null) {
  if (SKIP.test(m)) return; const p = g.p, c = g.c, at = (i) => { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; return M ? [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]] : [x, y, z]; };
  for (let i = 0; i < g.i.length; i += 3) { const A = g.i[i], B = g.i[i + 1], C = g.i[i + 2], a = at(A), b = at(B), d = at(C), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n); if (l < 2e-5) continue; out.push({ a, b, c: d, n: n.map((q) => q / l), t: c ? [0, 1, 2].map((k) => (c[A * 4 + k] + c[B * 4 + k] + c[C * 4 + k]) / 3) : [1, 1, 1], m, o: owner, v: A }); }
}
// Área común de dos triángulos proyectados en el eje dominante de la normal, en m² reales.
function shared(p, q) {
  const n = p.n, k = abs(n[0]) > abs(n[1]) ? (abs(n[0]) > abs(n[2]) ? 0 : 2) : abs(n[1]) > abs(n[2]) ? 1 : 2, i = (k + 1) % 3, j = (k + 2) % 3, f = (t) => [t.a, t.b, t.c].map((v) => [v[i], v[j]]), area = (P) => { let s = 0; for (let e = 0; e < P.length; e++) { const a = P[e], b = P[(e + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  let A = f(p), B = f(q); if (area(B) < 0) B = B.reverse(); for (let e = 0; e < 3 && A.length; e++) { const a = B[e], b = B[(e + 1) % 3], side = (v) => (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]), R = []; for (let s = 0; s < A.length; s++) { const u = A[s], w = A[(s + 1) % A.length], du = side(u), dw = side(w); if (du >= 0) R.push(u); if (du * dw < 0) { const t = du / (du - dw); R.push([u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t]); } } A = R; }
  if (A.length < 3) return null; const s = abs(area(A)) / abs(n[k]); if (s < 1e-5) return null; const c = A.reduce((r, v) => [r[0] + v[0] / A.length, r[1] + v[1] / A.length], [0, 0]), o = [0, 0, 0]; o[i] = c[0]; o[j] = c[1]; o[k] = (p.n[0] * p.a[0] + p.n[1] * p.a[1] + p.n[2] * p.a[2] - n[i] * c[0] - n[j] * c[1]) / n[k]; return { s, at: o };
}
// Recorre las parejas de caras que comparten plano y área: cb(i, j, { s: m², at: centro }).
export function touching(F, cb, part = 0, parts = 1) {
  const buckets = new Map(), NQ = 24, put = (key, i) => { const b = buckets.get(key); if (b) b.push(i); else buckets.set(key, [i]); };
  F.forEach((f, i) => {
    const lo = [0, 1, 2].map((k) => floor(min(f.a[k], f.b[k], f.c[k]) / CELL)), hi = [0, 1, 2].map((k) => floor(max(f.a[k], f.b[k], f.c[k]) / CELL));
    for (const sg of two(f.m) ? [1, -1] : [1]) { const q = f.n.map((v) => round(v * sg * NQ)); for (let x = lo[0]; x <= hi[0]; x++) for (let z = lo[2]; z <= hi[2]; z++) { if (((x * 7 + z * 13) % parts + parts) % parts !== part) continue; for (let y = lo[1]; y <= hi[1]; y++) { const O = [(x + 0.5) * CELL, (y + 0.5) * CELL, (z + 0.5) * CELL], d = sg * (f.n[0] * (f.a[0] - O[0]) + f.n[1] * (f.a[1] - O[1]) + f.n[2] * (f.a[2] - O[2])), k = floor(d / 0.02), r = d / 0.02 - k; for (const e of r < 0.1 ? [k, k - 1] : r > 0.9 ? [k, k + 1] : [k]) put(`${x},${y},${z}|${q}|${e}`, i * 2 + (sg < 0 ? 1 : 0)); } } }
  });
  const seen = new Set();
  for (const b of buckets.values()) { if (b.length < 2) continue; for (let x = 0; x < b.length; x++) { const i = b[x] >> 1, p = F[i]; for (let y = x + 1; y < b.length; y++) { const j = b[y] >> 1; if (i === j) continue; const q = F[j]; if (clear(p.m) && clear(q.m)) continue; if (p.m === q.m && abs(p.t[0] - q.t[0]) + abs(p.t[1] - q.t[1]) + abs(p.t[2] - q.t[2]) < 0.18) continue;
    const dn = p.n[0] * q.n[0] + p.n[1] * q.n[1] + p.n[2] * q.n[2]; if (abs(dn) < 0.99985 || (dn < 0 && !two(p.m) && !two(q.m))) continue; const gap = (v) => abs(p.n[0] * (v[0] - p.a[0]) + p.n[1] * (v[1] - p.a[1]) + p.n[2] * (v[2] - p.a[2])); if (min(gap(q.a), gap(q.b), gap(q.c)) > GAP) continue;
    let apart = false; for (let k = 0; k < 3 && !apart; k++) apart = max(p.a[k], p.b[k], p.c[k]) < min(q.a[k], q.b[k], q.c[k]) - GAP || max(q.a[k], q.b[k], q.c[k]) < min(p.a[k], p.b[k], p.c[k]) - GAP; if (apart) continue; const key = i < j ? i * 4194304 + j : j * 4194304 + i; if (seen.has(key)) continue; seen.add(key);
    const c = shared(p, q); if (!c || gap(c.at) > GAP || abs(q.n[0] * (c.at[0] - q.a[0]) + q.n[1] * (c.at[1] - q.a[1]) + q.n[2] * (c.at[2] - q.a[2])) > GAP) continue; cb(i, j, c); } } }
}
// Las mismas, sumadas por pareja de materiales y sitio.
export function pairs(F, part = 0, parts = 1) {
  const hits = new Map();
  touching(F, (i, j, c) => { const p = F[i], q = F[j], id = `${[`${p.o}:${p.m}`, `${q.o}:${q.m}`].sort().join(' <-> ')}|${c.at.map((v) => round(v / 1.5)).join()}`, h = hits.get(id) || { s: 0, at: c.at, n: p.n, big: 0, v: [] }; h.s += c.s; h.v.push([c.at, two(p.m) || two(q.m) ? null : p.n, c.s]); if (c.s > h.big) { h.big = c.s; h.at = c.at; h.n = p.n; } hits.set(id, h); }, part, parts);
  // Del mismo material solo cambia el tono: por debajo de un palmo no se aprecia.
  return [...hits].filter(([k, h]) => h.s > ((([a, b]) => a.split(':').at(-1) === b.split(':').at(-1))(k.split('|')[0].split(' <-> ')) ? 0.02 : MIN)).map(([k, h]) => ({ id: k.split('|')[0], ...h }));
}
// Se ve si desde el punto sale al menos un rayo de 25 cm sin tropezar: lo que queda entre dos piezas no cuenta.
export const visible = (B, [at, n]) => { for (const s of n ? [1] : [1, -1]) { const N = n || [0, 1, 0], d0 = N.map((v) => v * s), t = abs(d0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = [d0[1] * t[2] - d0[2] * t[1], d0[2] * t[0] - d0[0] * t[2], d0[0] * t[1] - d0[1] * t[0]], v = [d0[1] * u[2] - d0[2] * u[1], d0[2] * u[0] - d0[0] * u[2], d0[0] * u[1] - d0[1] * u[0]], o = at.map((q, i) => q + d0[i] * 0.004); for (const [a, b] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { const d = d0.map((q, i) => q + u[i] * a + v[i] * b + 1e-6), l = hypot(...d); if (B.hit(o, d.map((q) => q / l), 0.25) >= 0.25) return true; } } return false; };


// Separa lo que comparte plano dentro de una malla: la pieza menor crece STEP hacia fuera por esa cara, cantos incluidos. Devuelve cuántas mueve.
export function unstick(k) {
  let total = 0;
  for (let pass = 0; pass < 8; pass++) {
    const own = pieces(k), of = new Map(); own.forEach((c, n) => { for (const v of c.v) of.set(c.mat + v, n); });
    const size = own.map((c) => { let s = 0; const P = c.g.p; for (const t of c.t) { const [a, b, d] = [0, 1, 2].map((e) => c.g.i[t + e] * 3), u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[d + e] - P[a + e]); s += hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); } return s; });
    const F = []; for (const [m, g] of k.groups) addFaces(F, '', m, g); const sum = new Map(), moves = new Map();
    touching(F, (i, j, c) => { const x = of.get(F[i].m + F[i].v), y = of.get(F[j].m + F[j].v); if (x === y || x === undefined || y === undefined) return; const small = size[x] < size[y] || (size[x] === size[y] && x > y) ? [x, y, F[i]] : [y, x, F[j]], n = small[2].n, d = n[0] * small[2].a[0] + n[1] * small[2].a[1] + n[2] * small[2].a[2], key = `${small[0]}|${small[1]}|${n.map((v) => round(v * 200))}|${round(d * 1000)}`, e = sum.get(key) || { s: 0, c: small[0], n, d }; e.s += c.s; sum.set(key, e); });
    for (const e of sum.values()) if (e.s > 1e-6) { const key = `${e.c}|${e.n.map((v) => round(v * 200))}|${round(e.d * 1000)}`; if (!moves.has(key)) moves.set(key, e); }
    if (!moves.size) break; total += moves.size;
    // Si un canto tiene las dos caras en el mismo plano, manda la primera: empujar hacia los dos lados no movería nada.
    const shift = new Map(); for (const { c, n, d } of moves.values()) { const P = own[c].g.p; for (const v of own[c].v) if (abs(n[0] * P[v * 3] + n[1] * P[v * 3 + 1] + n[2] * P[v * 3 + 2] - d) < GAP * 2) { const key = own[c].mat + '|' + v, s = shift.get(key) || { P, v, q: [] }; if (!s.q.some((o) => abs(o[0] * n[0] + o[1] * n[1] + o[2] * n[2]) > 0.99)) s.q.push(n); shift.set(key, s); } }
    for (const { P, v, q } of shift.values()) for (const n of q) for (let e = 0; e < 3; e++) P[v * 3 + e] += n[e] * (STEP + pass * 0.0013); // otro paso cada vuelta: así dos piezas que se persiguen dejan de coincidir
  }
  return total;
}
