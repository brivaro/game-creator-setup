// Base del generador del mundo: matemáticas, ruido, constructor de mallas y exportador GLB.
// Sin dependencias: solo Node 22+. Unidades en metros, +Y arriba, -Z hacia el norte, +X hacia el mar.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
const h2 = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v);
}
export function fbm(x, y, oct = 4) {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x, y); n += a; a *= 0.5; [x, y] = [x * 1.62 - y * 1.21 + 17.3, x * 1.21 + y * 1.62 + 9.1]; }
  return s / n;
}

// --- Matrices 4x4 por columnas ---
export const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function m4mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const RY = (d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const RX = (d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const RZ = (d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export const xd = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
// Normal bajo una matriz. Si estira más por un eje que por otro (un dibujo aplastado contra la pared), gira con la inversa traspuesta; si no, basta la matriz.
export const xn = (m, n) => {
  const a = m[0] ** 2 + m[1] ** 2 + m[2] ** 2, b = m[4] ** 2 + m[5] ** 2 + m[6] ** 2, c = m[8] ** 2 + m[9] ** 2 + m[10] ** 2; if (Math.abs(a - b) + Math.abs(b - c) < 1e-3 * (a + b + c)) return xd(m, n);
  const X = [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8]], Y = [m[9] * m[2] - m[10] * m[1], m[10] * m[0] - m[8] * m[2], m[8] * m[1] - m[9] * m[0]], Z = [m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]], s = m[0] * X[0] + m[1] * X[1] + m[2] * X[2] < 0 ? -1 : 1;
  return [0, 1, 2].map((e) => s * (X[e] * n[0] + Y[e] * n[1] + Z[e] * n[2]));
};
export const chain = (...ms) => ms.reduce((a, b) => m4mul(a, b), I4);

// --- Constructor de mallas agrupadas por material. Las UV van en metros. ---
const radius = (r, t) => { const s = t * (r.length - 1), i = Math.min(r.length - 1, Math.floor(s + 1e-9)), a = r[i], b = r[Math.min(r.length - 1, i + 1)]; return a + (b - a) * (s - i); };
export class Geo {
  constructor() { this.groups = new Map(); this.stack = [I4]; this.tint = [1, 1, 1]; this.tess = 0; }
  get m() { return this.stack[this.stack.length - 1]; }
  at(m, fn) { this.stack.push(m4mul(this.m, m)); fn(this); this.stack.pop(); return this; }
  group(mat) {
    let g = this.groups.get(mat);
    if (!g) this.groups.set(mat, g = { p: [], n: [], uv: [], c: [], uv2: [], i: [], wet: mat === 'water_still' });
    return g;
  }
  vert(g, p, n, uv, tint = this.tint, uv2 = null) {
    const P = xf(this.m, p), N = norm(xn(this.m, n));
    g.p.push(P[0], P[1], P[2]); g.n.push(N[0], N[1], N[2]); g.uv.push(uv[0], uv[1]); g.c.push(tint[0], tint[1], tint[2], tint[3] ?? 1);
    if (uv2) g.uv2.push(uv2[0], uv2[1]); else if (g.wet) g.uv2.push(0.8, 0);
    return g.p.length / 3 - 1;
  }
  // Cuadrilátero a,b,c,d en sentido antihorario visto desde fuera.
  quad(mat, a, b, c, d, o = {}) {
    const g = this.group(mat), n = o.n || norm(cross(sub(b, a), sub(d, a))), w = len(sub(b, a)), h = len(sub(d, a));
    const t = o.tess ?? this.tess, nu = t ? Math.max(1, Math.ceil(w / t)) : 1, nv = t ? Math.max(1, Math.ceil(h / t)) : 1;
    const uo = o.uo || [0, 0], us = o.us || 1, base = g.p.length / 3, tint = o.tint || this.tint;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = mix3(mix3(a, b, u), mix3(d, c, u), v);
      const uv = o.unit ? [u, 1 - v] : (o.swap ? [v * h * us + uo[1], u * w * us + uo[0]] : [u * w * us + uo[0], -v * h * us + uo[1]]);
      this.vert(g, p, n, uv, tint);
    }
    const flip = this.det() < 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const q = base + j * (nu + 1) + i, r = q + 1, s = q + nu + 1, e = s + 1;
      if (flip) g.i.push(q, e, r, q, s, e); else g.i.push(q, r, e, q, e, s);
    }
  }
  det() { const m = this.m; return dot([m[0], m[1], m[2]], cross([m[4], m[5], m[6]], [m[8], m[9], m[10]])); }
  tri(mat, a, b, c, o = {}) {
    const g = this.group(mat), n = o.n || norm(cross(sub(b, a), sub(c, a))), t = o.tint || this.tint, U = norm(sub(b, a)), W = cross(n, U);
    const q = [a, b, c].map((p) => this.vert(g, p, n, [dot(sub(p, a), U), -dot(sub(p, a), W)], t));
    if (this.det() < 0) g.i.push(q[0], q[2], q[1]); else g.i.push(...q);
  }
  // Caja centrada en (x,y,z). skip: caras que no se ven ('d' = abajo, 'u', 'l', 'r', 'f' = +z, 'b' = -z).
  box(mat, x, y, z, sx, sy, sz, o = {}) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2, sk = o.skip || '', q = { ...o };
    const w = (p) => [p[0] + x, p[1] + y, p[2] + z], uo = o.uo || [x * 0.37 + z * 0.61, y * 0.53];
    const f = (id, a, b, c, d) => { if (!sk.includes(id)) this.quad(mat, w(a), w(b), w(c), w(d), { ...q, uo, swap: o.grain ? (o.grain === 'x' ? 'lrud'.includes(id) && id !== 'u' && id !== 'd' : o.grain === 'y') : false }); };
    const run = () => {
      f('f', [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]); f('b', [hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]);
      f('r', [hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]); f('l', [-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]);
      f('u', [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]); f('d', [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]);
    };
    if (o.ry || o.rx || o.rz) {
      const c = chain(T(x, y, z), RY(o.ry || 0), RX(o.rx || 0), RZ(o.rz || 0), T(-x, -y, -z));
      this.at(c, run);
    } else run();
  }
  // Caja con canto achaflanado, para piezas cercanas donde el borde debe recoger luz.
  bbox(mat, x, y, z, sx, sy, sz, b = 0.015, o = {}) {
    const run = () => {
      const h = [sx / 2, sy / 2, sz / 2], P = (a, s) => { const v = [x, y, z]; for (let k = 0; k < 3; k++) v[k] += s[k] * (h[k] - (k === a ? 0 : b)); return v; };
      for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
        const u = (a + 1) % 3, w = (a + 2) % 3, c = (i, j) => { const q = [0, 0, 0]; q[a] = s; q[u] = i; q[w] = j; return P(a, q); };
        const n = [0, 0, 0]; n[a] = s;
        const v = s > 0 ? [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)] : [c(-1, 1), c(1, 1), c(1, -1), c(-1, -1)];
        this.quad(mat, ...v, { ...o, n, uo: [x * 0.37 + z * 0.61, y * 0.53] });
      }
      for (let a = 0; a < 3; a++) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
        const u = (a + 1) % 3, w = (a + 2) % 3, c = (e, face) => { const q = [0, 0, 0]; q[a] = e; q[u] = s1; q[w] = s2; return P(face, q); };
        const n = [0, 0, 0]; n[u] = s1; n[w] = s2;
        const v = s1 * s2 < 0 ? [c(-1, u), c(1, u), c(1, w), c(-1, w)] : [c(-1, w), c(1, w), c(1, u), c(-1, u)];
        this.quad(mat, ...v, { ...o, n: norm(n) });
      }
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) {
        const q = [i, j, k], v = [P(0, q), P(1, q), P(2, q)];
        this.tri(mat, ...(i * j * k > 0 ? v : [v[0], v[2], v[1]]), { ...o, n: norm(q) });
      }
    };
    if (o.ry || o.rx || o.rz) this.at(chain(T(x, y, z), RY(o.ry || 0), RX(o.rx || 0), RZ(o.rz || 0), T(-x, -y, -z)), run); else run();
  }
  // Superficie de revolución: perfil [[radio, altura], ...] de abajo arriba.
// Perfil que gira alrededor de y. both: también por dentro, para lo que queda abierto (pantallas, tinajas).
  lathe(mat, x, y, z, prof, seg = 12, o = {}) {
    const g = this.group(mat), t = o.tint || this.tint, base = g.p.length / 3; let L = 0;
    prof.forEach((p, j) => {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], d = [b[0] - a[0], b[1] - a[1]];
      if (j) L += Math.hypot(p[0] - prof[j - 1][0], p[1] - prof[j - 1][1]);
      for (let i = 0; i <= seg; i++) {
        const A = (i / seg) * Math.PI * 2, c = Math.cos(A), s = Math.sin(A), R = Math.max(0.05, prof[0][0]);
        const w = o.wob ? 1 + o.wob * (vnoise(c * 2 + 7 + x, s * 2 + j * 0.7 + z) - 0.5) : 1;
        this.vert(g, [x + p[0] * c * w, y + p[1], z + p[0] * s * w], [d[1] * c, -d[0], d[1] * s], [i / seg * R * 6.28, -L], t);
      }
    });
    const f = this.det() < 0;
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) {
      const q = base + j * (seg + 1) + i, r = q + 1, s = q + seg + 1, e = s + 1;
      if (f) g.i.push(q, r, e, q, e, s); else g.i.push(q, e, r, q, s, e);
    }
    if (o.both) this.lathe(mat, x, y, z, prof.map(([R, h]) => [Math.max(0.001, R - 0.003), h]).reverse(), seg, { ...o, both: false });
  }
  cyl(mat, x, y, z, r0, r1, h, seg = 10, o = {}) {
    const b = 0.0001;
    this.lathe(mat, x, y, z, o.open ? [[r0, 0], [r1, h]] : [[b, 0], [r0, 0], [r0, b], [r1, h - b], [r1, h], [b, h]], seg, o);
  }
  // Tubo a lo largo de una polilínea (cables, barandillas, raíles redondos, ramas).
  // r: un radio, o una lista que se reparte a lo largo aunque no haya uno por punto.
  tube(mat, pts, r, seg = 6, o = {}) {
    const g = this.group(mat), t = o.tint || this.tint, base = g.p.length / 3; let L = 0, U = null;
    pts.forEach((p, j) => {
      const d = norm(sub(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)]));
      U = U ? norm(sub(U, mul(d, dot(U, d)))) : norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const W = cross(d, U), R = Array.isArray(r) ? radius(r, pts.length > 1 ? j / (pts.length - 1) : 0) : r;
      if (j) L += len(sub(p, pts[j - 1]));
      for (let i = 0; i <= seg; i++) { const A = (i / seg) * Math.PI * 2, n = add(mul(U, Math.cos(A)), mul(W, Math.sin(A))); this.vert(g, add(p, mul(n, R)), n, [i / seg * R * 6.28, L], t); }
    });
    const f = this.det() < 0;
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++) {
      const q = base + j * (seg + 1) + i, e = q + 1, s = q + seg + 1, v = s + 1;
      if (f) g.i.push(q, v, e, q, s, v); else g.i.push(q, e, v, q, v, s);
    }
  }
  sphere(mat, x, y, z, r, seg = 12, o = {}) {
    const n = Math.max(4, seg >> 1), pr = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; pr.push([Math.max(1e-4, Math.cos(a) * r), Math.sin(a) * r * (o.sy || 1)]); }
    this.lathe(mat, x, y, z, pr, seg, o);
  }
  // Perfil extruido a lo largo de una polilínea horizontal. sec: [[lateral, alto], ...] de izquierda a derecha por arriba.
  // Sección sec a lo largo de pts. ends: tapa los dos extremos.
  sweep(mat, pts, sec, o = {}) {
    const g = this.group(mat), t = o.tint || this.tint; let L = 0;
    const fr = pts.map((p, j) => { const d = norm(sub(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)])); if (j) L += len(sub(p, pts[j - 1])); return { p, r: norm(cross(d, [0, 1, 0])), L }; });
    for (let k = 0; k < sec.length - 1; k++) {
      const a = sec[k], b = sec[k + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]), sN = [-(b[1] - a[1]) / w, (b[0] - a[0]) / w], base = g.p.length / 3;
      for (const f of fr) for (const [q, e] of [[a, 0], [b, w]]) {
        const w_ = o.k ? o.k[fr.indexOf(f)] : 1, P = [f.p[0] + f.r[0] * q[0] * w_, f.p[1] + q[1], f.p[2] + f.r[2] * q[0] * w_];
        this.vert(g, P, [f.r[0] * sN[0], sN[1], f.r[2] * sN[0]], o.along ? [f.L, e + a[0]] : [e + a[0], f.L], t);
      }
      const fl = this.det() < 0;
      for (let j = 0; j < fr.length - 1; j++) { const q = base + j * 2; if (fl) g.i.push(q, q + 3, q + 1, q, q + 2, q + 3); else g.i.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    }
    if (o.ends) for (const e of [0, 1]) { const f = fr[e ? fr.length - 1 : 0], n = cross([0, 1, 0], f.r).map((v) => (e ? v : -v)), P = sec.map(([x, y]) => [f.p[0] + f.r[0] * x, f.p[1] + y, f.p[2] + f.r[2] * x]), C = [0, 1, 2].map((i) => P.reduce((s, p) => s + p[i], 0) / P.length);
      P.forEach((a, i) => { const b = P[(i + 1) % P.length], m = cross(sub(b, a), sub(C, a)); if (len(m) < 1e-7) return; if (dot(m, n) > 0) this.tri(mat, a, b, C, { tint: o.tint }); else this.tri(mat, b, a, C, { tint: o.tint }); }); }
  }
  // Canto de un faldón de tejado: a, b, c, d son sus esquinas vistas desde arriba y th, su grueso. Cierra los lados que se pidan.
  rim(mat, [a, b, c, d], th, sides = 'abc') {
    const low = (p) => [p[0], p[1] - th, p[2]], E = { a: [a, b], b: [b, c], c: [d, a], d: [c, d] };
    for (const s of sides) { const [p, q] = E[s]; this.quad(mat, low(p), low(q), q, p); }
  }
  tris() { let n = 0; for (const g of this.groups.values()) n += g.i.length / 3; return n; }
}

// Remuestrea una polilínea con Catmull-Rom centrípeta a paso casi constante.
export function spline(pts, step = 1.5) {
  const out = [], P = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.max(1, Math.round(len(sub(c, b)) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push([...pts[pts.length - 1]]);
  return out;
}
export function linear(pts, step = 1.5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const n = Math.max(1, Math.round(len(sub(pts[i + 1], pts[i])) / step)); for (let k = 0; k < n; k++) out.push(mix3(pts[i], pts[i + 1], k / n)); }
  out.push([...pts[pts.length - 1]]); return out;
}
export const offset = (pts, d, dy = 0) => pts.map((p, j) => { const t = norm(sub(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)])), r = norm(cross([t[0], 0, t[2]], [0, 1, 0])); return [p[0] + r[0] * d, p[1] + dy, p[2] + r[2] * d]; });

// --- GLB ---
// Con bones escribe además el esqueleto: las mallas cuyos grupos lleven j (huesos) y w (pesos) quedan atadas a él.
export function writeGLB(path, nodes, mats, bones) {
  const bin = [], views = [], acc = [], meshes = [], gn = [], roots = [], skins = [], used = [], matIdx = (n) => { let i = used.indexOf(n); if (i < 0) i = used.push(n) - 1; return i; }; let off = 0;
  const push = (arr, target) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length, target }); bin.push(b, Buffer.alloc(pad)); off += b.length + pad; return views.length - 1; };
  let tris = 0;
  for (const nd of nodes) {
    const prims = [];
    for (const [mat, g] of nd.geo.groups) {
      if (!g.i.length) continue; const n = g.p.length / 3; tris += g.i.length / 3;
      const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < g.p.length; i++) { const k = i % 3, v = Math.fround(g.p[i]); if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
      const A = (view, type, ct, count, extra = {}) => acc.push({ bufferView: view, componentType: ct, count, type, ...extra }) - 1, at = {};
      at.POSITION = A(push(new Float32Array(g.p), 34962), 'VEC3', 5126, n, { min: mn, max: mx });
      if (!nd.collider) {
        at.NORMAL = A(push(new Float32Array(g.n), 34962), 'VEC3', 5126, n);
      }
      if (!nd.collider && !g.bare) {
        at.TEXCOORD_0 = A(push(new Float32Array(g.uv), 34962), 'VEC2', 5126, n);
        const c = new Uint8Array(n * 4); for (let i = 0; i < c.length; i++) c[i] = clamp(Math.round(g.c[i] * 255), 0, 255);
        at.COLOR_0 = A(push(c, 34962), 'VEC4', 5121, n, { normalized: true });
        if (g.uv2.length) at.TEXCOORD_1 = A(push(new Float32Array(g.uv2), 34962), 'VEC2', 5126, n);
        if (bones && g.j) { at.JOINTS_0 = A(push(new Uint8Array(g.j), 34962), 'VEC4', 5121, n); at.WEIGHTS_0 = A(push(new Float32Array(g.w), 34962), 'VEC4', 5126, n); }
      }
      const ix = n > 65535 ? new Uint32Array(g.i) : new Uint16Array(g.i);
      prims.push({ attributes: at, indices: A(push(ix, 34963), 'SCALAR', n > 65535 ? 5125 : 5123, ix.length), material: matIdx(mat) });
    }
    if (!prims.length) continue;
    meshes.push({ name: nd.name.replace(/-.*/, ''), primitives: prims }); const e = { name: nd.name, mesh: meshes.length - 1 }; if (nd.t) e.translation = nd.t; if (bones) e.skin = 0; roots.push(gn.push(e) - 1);
  }
  if (bones) {
    const o = gn.length, at = Object.fromEntries(bones.map((b, i) => [b.name, i])), inv = new Float32Array(bones.length * 16); bones.forEach((b, i) => { inv.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.p[0], -b.p[1], -b.p[2], 1], i * 16); const kids = bones.flatMap((c, j) => (c.parent === b.name ? [o + j] : [])), q = b.parent ? sub(b.p, bones[at[b.parent]].p) : b.p; gn.push({ name: b.name, translation: q, ...(kids.length ? { children: kids } : {}) }); if (!b.parent) roots.push(o + i); });
    views.push({ buffer: 0, byteOffset: off, byteLength: inv.byteLength }); bin.push(Buffer.from(inv.buffer)); off += inv.byteLength; acc.push({ bufferView: views.length - 1, componentType: 5126, count: bones.length, type: 'MAT4' }); skins.push({ joints: bones.map((_, i) => o + i), inverseBindMatrices: acc.length - 1, skeleton: o });
  }
  const js = { asset: { version: '2.0', generator: 'summer-tide tools/world' }, scene: 0, scenes: [{ nodes: roots }], nodes: gn, meshes, ...(skins.length ? { skins } : {}), accessors: acc, bufferViews: views, buffers: [{ byteLength: off }],
    materials: used.map((n) => ({ name: n, pbrMetallicRoughness: { baseColorFactor: [...(mats[n]?.flat || [0.6, 0.6, 0.6]), 1], metallicFactor: mats[n]?.metal || 0, roughnessFactor: mats[n]?.rough ?? 0.85 }, ...(mats[n]?.alpha ? { alphaMode: mats[n].alpha === 'blend' ? 'BLEND' : 'MASK' } : {}), ...(mats[n]?.two ? { doubleSided: true } : {}) })) };
  let j = Buffer.from(JSON.stringify(js)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const b = Buffer.concat(bin), h = Buffer.alloc(12), c1 = Buffer.alloc(8), c2 = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + b.length, 8); c1.writeUInt32LE(j.length, 0); c1.writeUInt32LE(0x4e4f534a, 4); c2.writeUInt32LE(b.length, 0); c2.writeUInt32LE(0x004e4942, 4);
  mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, Buffer.concat([h, c1, j, c2, b])); return { tris, bytes: 28 + j.length + b.length };
}

// --- Oclusión ambiental por vértice: BVH + rayos cosenoidales. ---
export class BVH {
  constructor(tris) {
    this.t = tris; const n = tris.length / 9, idx = new Uint32Array(n), c = new Float32Array(n * 3); this.idx = idx;
    for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 3; k++) c[i * 3 + k] = (tris[i * 9 + k] + tris[i * 9 + 3 + k] + tris[i * 9 + 6 + k]) / 3; }
    this.nodes = []; const build = (s, e) => {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = s; i < e; i++) for (let v = 0; v < 9; v++) { const k = v % 3, q = tris[idx[i] * 9 + v]; if (q < b[k]) b[k] = q; if (q > b[k + 3]) b[k + 3] = q; }
      const id = this.nodes.push({ b, s, e, l: -1, r: -1 }) - 1; if (e - s <= 4) return id;
      const d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], a = d[0] > d[1] ? (d[0] > d[2] ? 0 : 2) : (d[1] > d[2] ? 1 : 2), m = (s + e) >> 1;
      idx.subarray(s, e).sort((p, q) => c[p * 3 + a] - c[q * 3 + a]); this.nodes[id].l = build(s, m); this.nodes[id].r = build(m, e); return id;
    }; if (n) build(0, n);
  }
  hit(o, d, tmax) {
    if (!this.nodes.length) return Infinity; const inv = [1 / d[0], 1 / d[1], 1 / d[2]], st = [0], t = this.t; let best = tmax, found = false;
    while (st.length) {
      const nd = this.nodes[st.pop()], b = nd.b; let t0 = 0, t1 = best;
      for (let k = 0; k < 3; k++) { let a = (b[k] - o[k]) * inv[k], c = (b[k + 3] - o[k]) * inv[k]; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; } if (t0 > t1) continue;
      if (nd.l >= 0) { st.push(nd.l, nd.r); continue; }
      for (let i = nd.s; i < nd.e; i++) {
        const q = this.idx[i] * 9, ax = t[q], ay = t[q + 1], az = t[q + 2], e1x = t[q + 3] - ax, e1y = t[q + 4] - ay, e1z = t[q + 5] - az, e2x = t[q + 6] - ax, e2y = t[q + 7] - ay, e2z = t[q + 8] - az;
        const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
        const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue;
        const h = f * (e2x * qx + e2y * qy + e2z * qz); if (h > 1e-4 && h < best) { best = h; found = true; }
      }
    }
    return found ? best : Infinity;
  }
}
const HEMI = (() => { const o = [], n = 20; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, a = i * 2.399963, r = Math.sqrt(u); o.push([r * Math.cos(a), Math.sqrt(1 - u), r * Math.sin(a)]); } return o; })();
export function bakeAO(geo, bvh, o = {}) {
  const R = o.radius || 2.4, S0 = o.strength ?? 0.85, cache = new Map();
  for (const [mat, g] of geo.groups) {
    if (o.skip?.(mat)) continue;
    for (let i = 0; i < g.p.length / 3; i++) {
      const n = [g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]], p = [g.p[i * 3] + n[0] * 0.03, g.p[i * 3 + 1] + n[1] * 0.03, g.p[i * 3 + 2] + n[2] * 0.03];
      const key = `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)},${Math.round(p[2] * 20)},${Math.round(n[0] * 4)},${Math.round(n[1] * 4)},${Math.round(n[2] * 4)}`; let ao = cache.get(key);
      if (ao === undefined) {
        const U = norm(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), W = cross(n, U); let s = 0;
        for (const h of HEMI) { const d = [U[0] * h[0] + n[0] * h[1] + W[0] * h[2], U[1] * h[0] + n[1] * h[1] + W[1] * h[2], U[2] * h[0] + n[2] * h[1] + W[2] * h[2]], t = bvh.hit(p, d, R); s += t === Infinity ? 1 : Math.sqrt(t / R) * 0.75; }
        ao = 1 - S0 * (1 - s / HEMI.length); cache.set(key, ao);
      }
      for (let k = 0; k < 3; k++) g.c[i * 4 + k] *= ao;
    }
  }
}
export const trisOf = (geo, out = []) => { for (const g of geo.groups.values()) for (const i of g.i) out.push(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); return out; };
// Suaviza las normales de un material uniendo vértices coincidentes cuyas caras formen menos de max grados.
export function smoothNormals(geo, mat, max = 62) {
  const g = geo.groups.get(mat); if (!g) return; const m = new Map(), c = Math.cos(max * Math.PI / 180), k = (i) => `${Math.round(g.p[i * 3] * 2000)},${Math.round(g.p[i * 3 + 1] * 2000)},${Math.round(g.p[i * 3 + 2] * 2000)}`, n = g.p.length / 3, o = new Array(n * 3);
  for (let i = 0; i < n; i++) { const q = k(i); if (!m.has(q)) m.set(q, []); m.get(q).push(i); }
  for (let i = 0; i < n; i++) { const a = [g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]], s = [0, 0, 0]; for (const j of m.get(k(i))) { const b = [g.n[j * 3], g.n[j * 3 + 1], g.n[j * 3 + 2]]; if (dot(a, b) > c) for (let e = 0; e < 3; e++) s[e] += b[e]; } const v = norm(s); for (let e = 0; e < 3; e++) o[i * 3 + e] = v[e]; }
  g.n = o;
}
