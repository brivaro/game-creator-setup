// Física mínima del banco de pruebas: rayos, cápsulas y esferas contra las colisiones reales del mundo.
// Aproxima a Jolt para saber si se puede pasar, pisar o tocar algo. No sirve para juzgar tacto ni rendimiento.
import { Vector3, Basis, Transform3D } from './math.mjs'; import { BVH } from '../world/lib.mjs';
const v3 = (x, y, z) => new Vector3(x, y, z), { min, max, abs, hypot } = Math, cl = (x, a, b) => min(b, max(a, x));
export const world = { bodies: new Set(), areas: new Set() };
const BOX = [[0, 1, 3], [0, 3, 2], [4, 7, 5], [4, 6, 7], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]];
export function boxTris(s) { const h = [s.x / 2, s.y / 2, s.z / 2], c = Array.from({ length: 8 }, (_, i) => [(i & 1 ? 1 : -1) * h[0], (i & 2 ? 1 : -1) * h[1], (i & 4 ? 1 : -1) * h[2]]), out = []; for (const t of BOX) for (const i of t) out.push(...c[i]); return new Float32Array(out); }
// Triángulos de una forma y su BVH, en su espacio local.
export const treeOf = (shape) => { const k = shape.$kind === 'box' ? shape.size : 1; if (shape.$bvhKey !== k) { shape.$bvhKey = k; shape.$bvh = new BVH(shape.$kind === 'box' ? boxTris(shape.size) : shape.$tris || new Float32Array()); } return shape.$bvh; };
// Un cuerpo que cuelga de un nodo desactivado no existe para la física (disable_mode REMOVE, lo normal en Godot). $off lo marca engine.mjs.
const shapesOf = (b) => { if (b.$off) return []; if (b.$shN !== b.$kids.length) { b.$shN = b.$kids.length; b.$sh = b.$kids.filter((c) => c.$shape); } return b.$sh.filter((c) => c.$p.shape && !c.$p.disabled); }, solid = (s) => s.$kind === 'box' || s.$kind === 'mesh';
export const xfOf = (c) => c.global_transform;
// Inversa y caja envolvente de cada forma, válidas mientras no cambie su transformación.
const info = (c) => { const X = c.global_transform; if (c.$iX !== X || c.$iS !== c.shape.$bvhKey) { const T = treeOf(c.shape), I = X.affine_inverse(), b = T.nodes[0]?.b, same = X.basis.is_equal_approx(new Basis()) && X.origin.is_zero_approx(); let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; if (b) for (let i = 0; i < 8; i++) { const p = X.mul(v3(b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2])); lo = [min(lo[0], p.x), min(lo[1], p.y), min(lo[2], p.z)]; hi = [max(hi[0], p.x), max(hi[1], p.y), max(hi[2], p.z)]; } c.$iX = X; c.$iS = c.shape.$bvhKey; c.$info = { T, I, B: X.basis.inverse(), lo, hi, same }; } return c.$info; };
const boxHit = (q, o, d, L) => { let t0 = 0, t1 = L; for (let k = 0; k < 3; k++) { const v = d[k] || 1e-12; let a = (q.lo[k] - o[k]) / v, c = (q.hi[k] - o[k]) / v; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; } return t0 <= t1; };
function rayTree(bvh, o, d, L) { // como BVH.hit, pero devuelve también la normal
  if (!bvh.nodes.length) return null; const inv = [1 / (d[0] || 1e-12), 1 / (d[1] || 1e-12), 1 / (d[2] || 1e-12)], st = [0], t = bvh.t; let best = L, n = null;
  while (st.length) {
    const nd = bvh.nodes[st.pop()], b = nd.b; let t0 = 0, t1 = best; for (let k = 0; k < 3; k++) { let a = (b[k] - o[k]) * inv[k], c = (b[k + 3] - o[k]) * inv[k]; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; } if (t0 > t1) continue; if (nd.l >= 0) { st.push(nd.l, nd.r); continue; }
    for (let i = nd.s; i < nd.e; i++) { const q = bvh.idx[i] * 9, e1 = [t[q + 3] - t[q], t[q + 4] - t[q + 1], t[q + 5] - t[q + 2]], e2 = [t[q + 6] - t[q], t[q + 7] - t[q + 1], t[q + 8] - t[q + 2]], p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (abs(det) < 1e-10) continue; const f = 1 / det, s = [o[0] - t[q], o[1] - t[q + 1], o[2] - t[q + 2]], u = f * (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]); if (u < 0 || u > 1) continue; const w = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = f * (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]); if (v < 0 || u + v > 1) continue; const h = f * (e2[0] * w[0] + e2[1] * w[1] + e2[2] * w[2]); if (h >= 0 && h < best) { best = h; n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0) n = n.map((x) => -x); } }
  }
  return n && { t: best, n };
}
function rayCapsule(o, d, L, r, h) { // cápsula vertical centrada en el origen, por pasos
  const half = max(0, h / 2 - r); let t = 0; for (let i = 0; i < 80 && t <= L; i++) { const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], y = cl(p[1], -half, half), q = hypot(p[0], p[1] - y, p[2]) - r; if (q < 0.001) return { t, n: [p[0], p[1] - y, p[2]] }; t += q; } return null;
}
export function ray(from, to, mask, { bodies = true, areas = false, exclude = [] } = {}) {
  const D = to.sub(from), L = D.gd_length(); if (L < 1e-9) return null; const dir = D.mul(1 / L), F0 = [from.x, from.y, from.z], D0 = [dir.x, dir.y, dir.z]; let best = null;
  const test = (b) => { if (!(b.collision_layer & mask) || exclude.includes(b)) return; for (const c of shapesOf(b)) { const lim = best ? best.t : L; let q = null; if (solid(c.shape)) { q = info(c); if (!boxHit(q, F0, D0, lim)) continue; } const X = xfOf(c), o = (q ? q.I : X.affine_inverse()).mul(from), d = (q ? q.B : X.basis.inverse()).xform(dir); let h; if (solid(c.shape)) h = rayTree(treeOf(c.shape), [o.x, o.y, o.z], [d.x, d.y, d.z], lim); else h = rayCapsule([o.x, o.y, o.z], [d.x, d.y, d.z], lim, c.shape.radius, c.shape.$kind === 'sphere' ? c.shape.radius * 2 : c.shape.height); if (h && h.t < lim) best = { t: h.t, body: b, normal: X.basis.xform(v3(...h.n)).normalized(), shape: c }; } };
  if (bodies) for (const b of world.bodies) test(b); if (areas) for (const a of world.areas) test(a); if (best) best.point = from.add(dir.mul(best.t)); return best;
}
// Punto de un triángulo más cercano a p.
function closest(p, a, b, c) {
  const ab = b.sub(a), ac = c.sub(a), ap = p.sub(a), d1 = ab.dot(ap), d2 = ac.dot(ap); if (d1 <= 0 && d2 <= 0) return a; const bp = p.sub(b), d3 = ab.dot(bp), d4 = ac.dot(bp); if (d3 >= 0 && d4 <= d3) return b; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return a.add(ab.mul(d1 / (d1 - d3))); const cp = p.sub(c), d5 = ab.dot(cp), d6 = ac.dot(cp); if (d6 >= 0 && d5 <= d6) return c; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return a.add(ac.mul(d2 / (d2 - d6))); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return b.add(c.sub(b).mul((d4 - d3) / (d4 - d3 + (d5 - d6)))); const k = 1 / (va + vb + vc); return a.add(ab.mul(vb * k)).add(ac.mul(vc * k));
}
function near(bvh, lo, hi, out) { const st = [0]; if (!bvh.nodes.length) return; while (st.length) { const nd = bvh.nodes[st.pop()], b = nd.b; if (b[0] > hi[0] || b[1] > hi[1] || b[2] > hi[2] || b[3] < lo[0] || b[4] < lo[1] || b[5] < lo[2]) continue; if (nd.l >= 0) { st.push(nd.l, nd.r); continue; } for (let i = nd.s; i < nd.e; i++) out.push(bvh.idx[i] * 9); } }
// Contactos de una cápsula vertical (pies en feet) o de una esfera (h = 2r) con lo sólido.
export function contacts(feet, r, h, mask, skip, grow = 0) {
  const R = r + grow, a = feet.add(v3(0, r, 0)), b = feet.add(v3(0, max(r, h - r), 0)), out = [];
  for (const body of world.bodies) {
    if (body === skip || !(body.collision_layer & mask)) continue;
    for (const c of shapesOf(body)) {
      if (!solid(c.shape)) continue; const q0 = info(c); if (q0.lo[0] > max(a.x, b.x) + R || q0.hi[0] < min(a.x, b.x) - R || q0.lo[1] > b.y + R || q0.hi[1] < a.y - R || q0.lo[2] > a.z + R || q0.hi[2] < a.z - R) continue; const X = xfOf(c), same = q0.same, I = q0.I, P = [a, b].map((p) => (same ? p : I.mul(p))), lo = ['x', 'y', 'z'].map((k) => min(P[0][k], P[1][k]) - R), hi = ['x', 'y', 'z'].map((k) => max(P[0][k], P[1][k]) + R), T = treeOf(c.shape), list = []; near(T, lo, hi, list);
      for (const q of list) {
        const t = T.t, A = v3(t[q], t[q + 1], t[q + 2]), B = v3(t[q + 3], t[q + 4], t[q + 5]), C = v3(t[q + 6], t[q + 7], t[q + 8]); let s = P[0].lerp(P[1], 0.5), p = s; const ax = P[1].sub(P[0]), al = ax.length_squared();
        for (let i = 0; i < 6; i++) { p = closest(s, A, B, C); const k = al ? cl(p.sub(P[0]).dot(ax) / al, 0, 1) : 0, s2 = P[0].add(ax.mul(k)); if (s2.distance_squared_to(s) < 1e-10) break; s = s2; }
        for (const e of [P[0], P[1]]) { const pe = closest(e, A, B, C); if (pe.distance_squared_to(e) < p.distance_squared_to(s)) { p = pe; s = e; } }
        const d = s.sub(p), l = d.gd_length(); if (l >= R) continue; let n = l > 1e-6 ? d.mul(1 / l) : B.sub(A).cross(C.sub(A)).normalized(), face = B.sub(A).cross(C.sub(A)).normalized(); if (face.dot(n) < 0) face = face.neg(); if (!same) { n = X.basis.xform(n).normalized(); face = X.basis.xform(face).normalized(); }
        out.push({ depth: r - l, n, face, body, p: same ? p : X.mul(p) });
      }
    }
  }
  return out;
}
const FLOOR = Math.cos(Math.PI / 4) - 1e-3;
// Avanza sin atravesar nada. Devuelve hasta dónde llega y con qué choca primero.
export function sweep(body, feet, motion, r, h, mask, safe = 0.001) {
  const L = motion.gd_length(), n = max(1, Math.ceil(L / 0.02)), st = motion.mul(1 / n); let at = feet;
  for (let i = 0; i < n; i++) { const next = at.add(st), c = contacts(next, r, h, mask, body).filter((q) => q.depth > safe && q.n.dot(motion) < -1e-4 * L); if (c.length) { let lo = 0, hi = 1; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (contacts(at.add(st.mul(m)), r, h, mask, body).some((q) => q.depth > safe && q.n.dot(motion) < -1e-4 * L)) hi = m; else lo = m; } const hit = c.sort((x, y) => y.depth - x.depth)[0]; return { at: at.add(st.mul(lo)), hit, travel: at.add(st.mul(lo)).sub(feet) }; } at = next; }
  return { at, hit: null, travel: motion };
}
export function slide(body, dt) {
  const cap = body.$kids.find((c) => c.$shape), r = cap.shape.radius, h = cap.shape.height, was = body.$floor, from = body.global_position; let p = from, v = body.velocity; body.$floor = body.$wall = body.$ceil = false; body.$n = v3(0, 1, 0);
  const n = max(1, Math.ceil(v.gd_length() * dt / 0.06)), step = dt / n;
  const settle = () => { for (let k = 0; k < 8; k++) { const c = contacts(p, r, h, body.collision_mask, body).filter((q) => q.depth > 0.0005).sort((x, y) => y.depth - x.depth)[0]; if (!c) break; p = p.add(c.n.mul(c.depth)); const up = max(c.n.y, c.face.y); if (up > FLOOR) { body.$floor = true; body.$n = c.face.y > FLOOR ? c.face : c.n; if (v.y < 0) v = v3(v.x, 0, v.z); } else if (c.n.y < -FLOOR) { body.$ceil = true; if (v.y > 0) v = v3(v.x, 0, v.z); } else { body.$wall = true; body.$wn = c.n; const f = v3(c.n.x, 0, c.n.z).normalized(), into = v.dot(f); if (into < 0) v = v.sub(f.mul(into)); } } };
  for (let i = 0; i < n; i++) { p = p.add(v.mul(step)); settle(); }
  if (!body.$floor && was && body.velocity.y <= 0 && body.floor_snap_length > 0) { const s = sweep(body, p, v3(0, -body.floor_snap_length, 0), r, h, body.collision_mask); if (s.hit && max(s.hit.n.y, s.hit.face.y) > FLOOR) { p = s.at; body.$floor = true; body.$n = s.hit.face.y > FLOOR ? s.hit.face : s.hit.n; } }
  body.global_position = p; body.velocity = v; body.$real = p.sub(from).mul(1 / dt); return body.$floor || body.$wall;
}
// ¿Toca la forma de un cuerpo (cápsula) la caja de una zona?
export function overlaps(area, body) {
  const cap = body.$kids.find((c) => c.$shape && c.shape); if (!cap) return false; const X = xfOf(cap), r = cap.shape.radius ?? 0.1, half = max(0, (cap.shape.height ?? r * 2) / 2 - r);
  return shapesOf(area).some((c) => { const I = xfOf(c).affine_inverse(), a = I.mul(X.mul(v3(0, -half, 0))), b = I.mul(X.mul(v3(0, half, 0))), s = c.shape, D = (t) => { const p = a.lerp(b, t); if (s.$kind === 'box') return hypot(max(0, abs(p.x) - s.size.x / 2), max(0, abs(p.y) - s.size.y / 2), max(0, abs(p.z) - s.size.z / 2)); return max(0, p.gd_length() - (s.radius ?? 0)); }; let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const m = (hi - lo) / 3; if (D(lo + m) < D(hi - m)) hi -= m; else lo += m; } return D((lo + hi) / 2) <= r; });
}
void Transform3D;
