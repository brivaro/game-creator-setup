// Manos humanas: las de quien juega, las de Mio y las de la criatura. Las del Revisor están en conductor.mjs.
// Medidas de una mano adulta de 17,5 cm: palma de 9,5 y dedo medio de 8. En reposo los dedos miran a -y, el pulgar a -z y la palma a -side en x.
// El origen es el nudillo del dedo medio; con hold, el eje de lo que agarra, que corre por z.
import { chain, T, S, rng, lerp, clamp, smooth, vnoise, norm, sub, add, mul, dot, cross } from './lib.mjs'; import { Rig, smin, ball, cone } from './sculpt.mjs'; import { graft } from './details.mjs';
const DEG = Math.PI / 180, blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));
// Índice, medio, anular y meñique: separación, altura del nudillo, tres falanges y grosor.
export const FINGERS = [[-0.0285, 0.0020, 0.0400, 0.0235, 0.0190, 0.0088], [-0.0095, 0, 0.0440, 0.0270, 0.0195, 0.0090], [0.0095, 0.0030, 0.0405, 0.0250, 0.0190, 0.0086], [0.0268, 0.0110, 0.0320, 0.0185, 0.0165, 0.0076]];
export const SKIN = [0.955, 0.750, 0.620];
// Matriz de una mano por sus direcciones: F, dedos; N, palma.
export const facing = (side, pos, F, N) => { F = norm(F); N = norm(sub(N, mul(F, dot(N, F)))); const X = mul(N, -side), Y = mul(F, -1), Z = cross(X, Y); return [...X, 0, ...Y, 0, ...Z, 0, ...pos, 1]; };
// bend: flexión en grados, un número o [nudillo, media, última]. thumb: 0 suelto, 1 cerrado. from: por dónde llega el antebrazo, en el espacio de fuera. chubby: mano infantil.
export function humanHand(k, { side, at, size = 1, bend = 12, thumb = 0, hold = 0, from = null, chubby = 0, tone = SKIN, cell = 0.0030 }) {
  const n = -side, V = (a, y, z) => [n * a, y, z], R = hold + 0.0085, turn = (l) => Math.atan(l / 2 / R) / DEG, G = hold ? [turn(0.043) + 20, turn(0.043) + turn(0.025), turn(0.025) + turn(0.019)] : Array.isArray(bend) ? bend : [bend * 0.8, bend, bend * 0.6], fat = 1 + 0.16 * chubby, len = 1 - 0.10 * chubby;
  const th = G[0] * DEG, axis = hold ? V(0.0215 * Math.sin(th) + R * Math.cos(th), -0.0215 * Math.cos(th) + R * Math.sin(th), 0) : [0, 0, 0], M = chain(at, S(size), T(...mul(axis, -1)));
  const inv = (w) => { const v = sub(w, [M[12], M[13], M[14]]), s2 = size * size; return [0, 4, 8].map((i) => (v[0] * M[i] + v[1] * M[i + 1] + v[2] * M[i + 2]) / s2); };
  // Falanges: [inicio, fin, grosor inicial, grosor final, dirección, dorso]
  const bones = FINGERS.map(([z, y, ...L], f) => { const r = L.pop() * fat; let p = V(0, y, z), a = 0; return L.map((l, i) => { a += G[i] * (1 + (f - 1.5) * 0.05) * DEG; const d = norm(V(Math.sin(a), -Math.cos(a), hold ? 0 : z * 1.7 * Math.cos(a))), q = add(p, mul(d, l * len)), b = [p, q, r * [1, 0.90, 0.80][i], r * [0.92, 0.82, 0.64][i], d, V(-Math.cos(a), -Math.sin(a), 0)]; p = q; return b; }); });
  const t = thumb, A = V(0.0070, 0.0780, -0.0140), D = [[[0.30, -0.60, -0.74], [0.72, -0.48, -0.50]], [[0.24, -0.88, -0.42], [0.40, -0.91, 0.06]], [[0.18, -0.97, -0.16], [-0.12, -0.93, 0.34]]].map(([a, b]) => { const v = blend(a, b, t); return norm(V(...v)); }), back = norm(V(lerp(-0.45, 0.88, t), 0, lerp(-0.85, -0.45, t)));
  let q = A; const TH = [[0.0430, 0.0150, 0.0112], [0.0300 * len, 0.0108 * fat, 0.0094 * fat], [0.0245 * len, 0.0096 * fat, 0.0068 * fat]].map(([l, a, b], i) => { const e = add(q, mul(D[i], l)), o = [q, e, a, b, D[i], norm(sub(back, mul(D[i], dot(back, D[i]))))]; q = e; return o; });
  const fore = from ? inv(from) : null, joint = [...bones.flatMap((b) => b.map((e) => e[0])), TH[1][0], TH[2][0]];
  const shape = (p) => {
    let d = ball(p, V(0.0010, 0.0460, 0.0005), [0.0128, 0.0470, 0.0345]); FINGERS.forEach(([z, y]) => { d = smin(d, cone(p, V(0, 0.0820, z * 0.42), V(0, y + 0.0020, z * 0.98), 0.0118, 0.0106 * fat), 0.012); });
    d = smin(d, cone(p, TH[0][0], TH[0][1], TH[0][2], TH[0][3]), 0.016); d = smin(d, ball(p, V(0.0070, 0.0480, 0.0235), [0.0110, 0.0350, 0.0135]), 0.012); d = smin(d, cone([p[0] * 1.32, p[1], p[2]], [0, 0.0800, 0], [0, 0.1180, 0], 0.0250, 0.0240) / 1.12, 0.020); if (fore) d = smin(d, cone(p, V(0, 0.1120, 0), fore, 0.0208, 0.0250), 0.018);
    for (const f of bones) { d = smin(d, ball(p, add(f[0][0], V(-0.0030, 0, 0)), [0.0086 * fat, 0.0100, 0.0086 * fat]), 0.006); let e = 9; f.forEach(([a, b, r0, r1], i) => { e = smin(e, cone(p, a, b, r0, r1), 0.0045); if (i) e = smin(e, ball(p, a, [r0 * 1.02, r0 * 1.04, r0 * 1.02]), 0.0050); }); d = smin(d, e, 0.0048); }
    let e = 9; for (const [a, b, r0, r1] of TH.slice(1)) { e = smin(e, cone(p, a, b, r0, r1), 0.0035); e = smin(e, ball(p, a, [r0 * 1.02, r0 * 1.02, r0 * 1.02]), 0.0050); } return smin(d, e, 0.010);
  };
  const color = (p) => { const j = joint.reduce((m, b) => Math.min(m, Math.hypot(...sub(p, b))), 1), palm = smooth(0.002, 0.012, p[0] * n) * smooth(-0.02, 0.01, p[1]); return blend(blend(tone.map((c) => c * (0.97 + 0.06 * vnoise(p[1] * 120 + 7, p[2] * 120))), [0.93, 0.60, 0.52], smooth(0.0145, 0.0040, j) * 0.40), [0.95, 0.66, 0.57], palm * 0.45); };
  const pts = [...bones.flat(), ...TH].flatMap((b) => [b[0], b[1]]).concat([V(0, 0.118, 0.026), V(0, 0.118, -0.026), V(0.018, 0.05, 0), V(-0.014, 0.05, 0)], fore ? [fore] : []), lo = [0, 1, 2].map((i) => Math.min(...pts.map((v) => v[i])) - (0.018 + (fore ? 0.012 : 0))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((v) => v[i])) + (0.018 + (fore ? 0.012 : 0)));
  const g = new Rig([{ name: 'root', p: [0, 0, 0], tail: [0, 1, 0] }]); g.at(M, () => { g.sculpt('face', shape, lo, hi, cell / size, color, 0.010);
    // Uñas cortas, siguiendo la curva de la yema
    for (const [, b, , r, d, up] of [...bones.map((f) => f[2]), TH[2]]) { const m = norm(cross(d, up)), W = 0.92; g.sheet('face', (u, v) => { const a = (u - 0.5) * 2 * W * (1 - 0.25 * (1 - v) ** 4), x = -0.0074 + v * 0.0100, rr = r * lerp(1.19, 1.05, v) + 0.0003; return add(add(b, mul(d, x)), add(mul(m, Math.sin(a) * rr), mul(up, Math.cos(a) * rr))); }, 6, 5, { tint: (_, v) => blend([0.95, 0.70, 0.64], [0.97, 0.88, 0.82], smooth(0.80, 0.95, v)) }); } });
  graft(k, g); return { M, wrist: [0, 1, 2].map((i) => M[4 + i] * 0.112 + M[12 + i] ) };
}
// Manga de quien juega: algodón azul con el puño vuelto y arrugas que bajan hacia el codo.
export function sleeve(k, a, b, r0 = 0.036, r1 = 0.056) {
  const g = new Rig([{ name: 'root', p: [0, 0, 0], tail: [0, 1, 0] }]), u = norm(sub(b, a)), x = norm(cross(u, [0, 1, 0])), y = cross(u, x), L = Math.hypot(...sub(b, a)), r = rng(5), c = r() * 6, P = (e, v, h = 0) => { const q = -e * 6.28319, R = lerp(r0, r1, v ** 0.8) + h + 0.0030 * Math.sin(q * 3 + v * 7 + c) * smooth(0.06, 0.3, v) + 0.0105 * (vnoise(Math.cos(q) * 1.6 + 9, v * 7 + Math.sin(q) * 1.6 + c) - 0.5) * smooth(0.08, 0.3, v) - 0.0034 * smooth(0.22, 0, Math.abs(((v * 4.2 + 0.55 * Math.sin(q + c) + 0.25 * Math.sin(q * 2)) % 1) - 0.5)) * smooth(0.08, 0.3, v); return add(add(a, mul(u, v * L)), add(mul(x, Math.cos(q) * R), mul(y, Math.sin(q) * R))); };
  g.sheet('cotton', (e, v) => P(e, v), 44, 72, { tint: () => [0.155, 0.245, 0.420] }); g.sheet('cotton', (e, v) => P(e, v * 0.115, 0.0022 + 0.0012 * Math.sin(v * 3.14)), 44, 5, { tint: () => [0.185, 0.285, 0.470] }); g.sheet('cotton', (e, v) => { const p = P(1 - e, 0.004), q = add(a, mul(u, 0.02)); return [0, 1, 2].map((i) => lerp(p[i], q[i], v * 0.55)); }, 44, 2, { tint: () => [0.05, 0.08, 0.14] }); graft(k, g);
}
