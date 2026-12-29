// Escultura por campos de distancia: formas orgánicas que se funden entre sí, convertidas en malla con esqueleto.
import { Geo, clamp, lerp, norm, sub, add, mul, dot, cross, len, vnoise, m4mul, I4, T } from './lib.mjs';

// --- Formas básicas. Todas devuelven la distancia con signo: negativa dentro. ---
export const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ball = (p, c, r) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const a = Math.hypot(x / r[0], y / r[1], z / r[2]), b = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return b < 1e-9 ? -Math.min(...r) : a * (a - 1) / b;
};
export const cone = (p, a, b, ra, rb) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = p[0] - a[0], vy = p[1] - a[1], vz = p[2] - a[2];
  const t = clamp((ux * vx + uy * vy + uz * vz) / (ux * ux + uy * uy + uz * uz));
  return Math.hypot(vx - ux * t, vy - uy * t, vz - uz * t) - lerp(ra, rb, t);
};
// Ruido 3D barato: media de tres planos.
export const grain = (p, f) => (vnoise(p[0] * f + 31, p[1] * f) + vnoise(p[1] * f + 7, p[2] * f + 3) + vnoise(p[2] * f, p[0] * f + 19)) / 3 - 0.5;

export const gradient = (f, p, e = 0.0007) => norm([
  f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]),
  f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]),
  f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e]),
]);

// --- Malla con esqueleto. bind(p) devuelve [[hueso, peso], ...] y decide de qué hueso cuelga cada vértice. ---
export class Rig extends Geo {
  constructor(bones) {
    super();
    this.bones = bones;
    this.index = Object.fromEntries(bones.map((b, i) => [b.name, i]));
    this.bind = () => [['root', 1]];
  }

  // Los colores se eligen a ojo, en sRGB; el shader los espera lineales.
  vert(g, p, n, uv, tint = this.tint, uv2) {
    const i = super.vert(g, p, n, uv, g.paint ? tint.map((v) => Math.max(0, v) ** 2.2) : tint, uv2);
    g.j ||= []; g.w ||= [];
    const at = [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]];
    const w = this.bind(at).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = w.reduce((s, e) => s + e[1], 0);
    for (let k = 0; k < 4; k++) { g.j.push(w[k] ? this.index[w[k][0]] : 0); g.w.push(w[k] ? w[k][1] / sum : 0); }
    // Los shaders del Revisor necesitan la posición en reposo: así el grano no resbala al moverse.
    if (!uv2) { g.uv[i * 2] = at[0]; g.uv[i * 2 + 1] = at[1]; g.uv2.push(at[2], 0); }
    return i;
  }

  group(mat) { const g = super.group(mat); g.paint ??= /^(con_(flesh|eye)|face|eye)$/.test(mat); return g; }

  // Reparte el peso entre los huesos dados según la cercanía a su segmento.
  near(names, soft = 0.03) {
    const seg = names.map((n) => { const b = this.bones[this.index[n]]; return [n, b.p, b.tail]; });
    return (p) => {
      const d = seg.map(([n, a, b]) => [n, cone(p, a, b, 0, 0)]), m = Math.min(...d.map((e) => e[1]));
      return d.map(([n, v]) => [n, Math.exp(-(v - m) / soft)]);
    };
  }

  // Superficie f = 0 dentro de una caja. color(p, n) → [r, g, b] multiplica al material. omit(p): zona que esculpe otra pieza más fina.
  sculpt(mat, f, lo, hi, cell, color = () => [1, 1, 1], ao = 0.03, omit = null) {
    const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
    const at = (i, j, k) => [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell], id = (i, j, k) => (k * ny + j) * nx + i;
    const v = new Float32Array(nx * ny * nz), slot = new Int32Array(nx * ny * nz).fill(-1), g = this.group(mat);
    // Se mide a saltos: donde la superficie queda lejos, el valor del centro del bloque vale para todo el bloque.
    const B = 4, reach = B * cell * 1.8;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const c = f([lo[0] + (i + B / 2) * cell, lo[1] + (j + B / 2) * cell, lo[2] + (k + B / 2) * cell]), far = Math.abs(c) > reach + 0.012;
      for (let c2 = k; c2 < Math.min(nz, k + B); c2++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) v[id(a, b, c2)] = far ? c : f(at(a, b, c2));
    }
    const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => v[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
      const inside = c.filter((x) => x < 0).length; if (!inside || inside === 8) continue;
      let n = 0, p = [0, 0, 0];
      for (const [a, b] of E) {
        if ((c[a] < 0) === (c[b] < 0)) continue;
        const t = c[a] / (c[a] - c[b]), q = (s) => (i2) => (s >> i2) & 1;
        p = add(p, [0, 1, 2].map((e) => lerp(q(a)(e), q(b)(e), t))); n++;
      }
      p = add(at(i, j, k), mul(p, cell / n)); if (omit && omit(p)) continue;
      let N = gradient(f, p, cell * 0.35);
      for (let s = 0; s < 2; s++) p = sub(p, mul(N, clamp(f(p), -cell * 0.5, cell * 0.5)));
      N = gradient(f, p, cell * 0.35);
      let o = 0; for (let s = 1; s <= 4; s++) { const d = ao * s / 4; o += Math.max(0, d - f(add(p, mul(N, d)))) / d / (s * 0.5 + 0.5); }
      const shade = 1 - clamp(o * 0.34, 0, 0.82);
      slot[id(i, j, k)] = this.vert(g, p, N, [0, 0], color(p, N).map((x) => x * shade));
    }
    const face = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) g.i.push(a, c, b, a, d, c); else g.i.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = v[id(i, j, k)] < 0;
      if (s !== v[id(i + 1, j, k)] < 0) face(slot[id(i, j - 1, k - 1)], slot[id(i, j, k - 1)], slot[id(i, j, k)], slot[id(i, j - 1, k)], !s);
      if (s !== v[id(i, j + 1, k)] < 0) face(slot[id(i - 1, j, k - 1)], slot[id(i - 1, j, k)], slot[id(i, j, k)], slot[id(i, j, k - 1)], !s);
      if (s !== v[id(i, j, k + 1)] < 0) face(slot[id(i - 1, j - 1, k)], slot[id(i, j - 1, k)], slot[id(i, j, k)], slot[id(i - 1, j, k)], !s);
    }
  }

  // Lámina paramétrica P(u, v) con normales suaves. Para telas, papel y mechones.
  sheet(mat, P, nu, nv, o = {}) {
    const g = this.group(mat), base = g.p.length / 3, e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = P(u, v);
      const du = sub(P(Math.min(1, u + e), v), P(Math.max(0, u - e), v)), dv = sub(P(u, Math.min(1, v + e)), P(u, Math.max(0, v - e)));
      this.vert(g, p, norm(cross(du, dv)), o.uv ? o.uv(u, v) : [0, 0], o.tint ? o.tint(u, v, p) : [1, 1, 1], o.uv ? [p[2], 1] : null);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (o.keep && !o.keep((i + 0.5) / nu, (j + 0.5) / nv)) continue;
      const q = base + j * (nu + 1) + i, r = q + 1, s = q + nu + 1, t = s + 1;
      g.i.push(q, r, t, q, t, s);
    }
  }

  // Papel pegado sobre una forma: se proyecta contra ella siguiendo -n y queda despegado por las esquinas.
  paste(mat, f, c, n, up, w, h, o = {}) {
    n = norm(n); const t = norm(cross(up, n)), b = cross(n, t), a = (o.rot || 0) * Math.PI / 180;
    const X = add(mul(t, Math.cos(a)), mul(b, Math.sin(a))), Y = add(mul(b, Math.cos(a)), mul(t, -Math.sin(a)));
    const S = 0.05, P = (u, v) => {
      let q = add(add(add(c, mul(X, (u - 0.5) * w)), mul(Y, (v - 0.5) * h)), mul(n, S)), run = 0;
      for (let i = 0; i < 26; i++) { const d = f(q); if (d < 0.0004 || run > S + (o.deep ?? 0.02)) break; const s = Math.min(d, 0.012); q = sub(q, mul(n, s)); run += s; }
      const k = o.curl ? Math.max(0, (o.curl[0] ? u : 1 - u) * (o.curl[1] ? v : 1 - v) - 0.28) : 0;
      return add(q, mul(n, 0.0011 + (o.layer || 0) * 0.00035 + (o.lift || 0) * k * k));
    };
    const [cx, cy, cw, ch] = o.cell || [0, 0, 1, 1];
    this.sheet(mat, P, o.nu || 8, o.nv || 6, { uv: (u, v) => [cx + u * cw, cy + (1 - v) * ch], tint: o.tint });
  }
}

// --- Esqueleto: todos los huesos en reposo miran como el modelo, así una pose son solo giros. ---
const quat = ([x, y, z]) => { // Euler en grados, orden YXZ, como Node3D.rotation en Godot
  const a = x * Math.PI / 360, b = y * Math.PI / 360, c = z * Math.PI / 360, cx = Math.cos(a), sx = Math.sin(a), cy = Math.cos(b), sy = Math.sin(b), cz = Math.cos(c), sz = Math.sin(c);
  return [sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz - sx * sy * cz, cx * cy * cz + sx * sy * sz];
};
export const quatOf = quat;
const mat = ([x, y, z, w], t) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, t[0], t[1], t[2], 1];
// Matrices globales de una pose {hueso: [x, y, z]} con desplazamientos opcionales {hueso: [x, y, z]}.
export function forward(bones, rot = {}, move = {}) {
  const G = {};
  for (const b of bones) {
    const parent = b.parent ? bones.find((q) => q.name === b.parent) : null, local = parent ? sub(b.p, parent.p) : b.p;
    const m = mat(quat(rot[b.name] || [0, 0, 0]), add(local, move[b.name] || [0, 0, 0]));
    G[b.name] = m4mul(parent ? G[b.parent] : I4, m);
  }
  return G;
}
export const skinMatrices = (bones, rot, move) => { const G = forward(bones, rot, move); return bones.map((b) => m4mul(G[b.name], T(-b.p[0], -b.p[1], -b.p[2]))); };
export { len, dot };
