// Los cinco viajeros y Mio, sentados en el vagón de la última mañana. Origen en el suelo, bajo la cadera; miran a -z.
// El asiento queda a 0,465 m y su borde a z = -0,28; el respaldo, detrás, a z = 0,14. Cada figura son menos de 14.000 triángulos:
// se esculpe fina y se aligera. El tronco ('torso'), la cabeza ('head') y los párpados ('lids') van aparte para LivingFigure.
import { T, RX, RY, RZ, S, chain, rng, lerp, clamp, smooth, vnoise, norm, sub, add, mul, dot, cross, xf } from './lib.mjs';
import { Rig, smin, smax, ball, cone, gradient } from './sculpt.mjs'; import { humanHand, facing } from './hands.mjs'; import { graft, straw } from './details.mjs'; import { Kit } from './kit.mjs';
import { headOf, lock, ring, folds, soft, onto, blend, SIDES, pile, limb, mioTrunk, mioSleeves, mioHead, MIO_FACE, CHILD_FACE } from './people.mjs'; import { cleanFace, addLids } from './faces.mjs';
import { slim, slimGroup, triCount } from './decimate.mjs'; import { kokeshi, pocketWatch, bento, harmonica, comb } from './lost.mjs';

const ROOT = [{ name: 'root', p: [0, 0, 0], tail: [0, 1, 0] }], SEAT = 0.455, EDGE = -0.27, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const cloth = (c, f = 14) => (p) => { const t = 0.90 + 0.20 * vnoise(p[0] * f + 4, p[1] * f + p[2] * 9); return c.map((v) => v * t); };
// Aligera lo que dibuje fn y lo pasa a k. budget: triángulos en total, o por material.
function light(k, budget, fn, kc) {
  const t = new Kit(); fn(t);
  if (typeof budget === 'number') slim(t, budget, kc); else for (const [m, g] of t.groups) slimGroup(g, budget[m] ?? 300, m === 'face' || m === 'eye' ? 4e-5 : kc);
  graft(k, t);
}
// Escultura ya aligerada.
export const carve = (k, target, mat, f, lo, hi, cell, color, o = {}) => light(k, target, (t) => { const g = new Rig(ROOT); g.sculpt(mat, f, lo, hi, cell, color, o.ao ?? 0.018); graft(t, g); }, o.kc);
const sheet = (k, mat, P, nu, nv, tint) => { const g = new Rig(ROOT); g.sheet(mat, P, nu, nv, { tint: typeof tint === 'function' ? tint : () => tint }); graft(k, g); };
export const band = (k, mat, pts, w, N, o) => { const g = new Rig(ROOT); lock(g, mat, pts, w, N, o); graft(k, g); };

export const hoop = (k, ...args) => { const g = new Rig(ROOT); ring(g, ...args); graft(k, g); };

// ------------------------------------------------------------------ Tronco, en su propio sistema: la cadera en el origen.
export const chestOf = ({ w = 1, d = 1, bust = 0 } = {}) => (p) => {
  const Q = [Math.abs(p[0]), p[1], p[2]];
  let v = ball(p, [0, 0.282, 0.008], [0.126 * w, 0.132, 0.086 * d]);
  v = smin(v, ball(p, [0, 0.030, 0.014], [0.134 * w, 0.100, 0.100 * d]), 0.050);
  v = smin(v, cone(p, [0, 0.070, 0.012], [0, 0.215, 0.008], 0.092 * w * d, 0.100 * w * d), 0.060);
  v = smin(v, cone(Q, [0.030, 0.418, 0.016], [0.142 * w, 0.378, 0.014], 0.036, 0.046), 0.045);
  v = smin(v, cone(p, [0, 0.365, 0.018], [0, 0.445, 0.012], 0.064, 0.052), 0.025);
  if (bust) v = smin(v, ball(Q, [0.052, 0.262, -0.050 * d], [0.050, 0.052, 0.042]), 0.045);
  if (Math.abs(v) > 0.03) return v;
  const s = Math.sign(p[0]) || 1;
  return v + soft(p, 0.0040) + folds(p, [0.100 * s, 0.270, -0.050], 0.050, 95, 0.0030, [0.75 * s, 0.65, 0]) + folds(p, [0, 0.085, -0.090], 0.080, 100, 0.0034, [0.12, 1, 0]) + folds(p, [0.090 * s, 0.350, 0.080], 0.060, 90, 0.0022, [s, 0.4, 0]);
};
// Prenda del tronco: el volumen, cortado por abajo en hem y abierto en el cuello (y en pico si vee baja de 0,42).
export function top(k, f, { tint, mat = 'cotton', h = 0.004, hem = -0.01, neck = 0.052, vee = 1, tri = 2200, color }) {
  const body = (p) => { let d = smax(f(p) - h, hem - p[1], 0.004); d = smax(d, -cone(p, [0, 0.400, 0.012], [0, 0.520, 0.006], neck, neck + 0.006), 0.003); if (vee < 0.42 && p[2] < 0) d = smax(d, -Math.max(Math.abs(p[0]) - (p[1] - vee) * 0.46, vee - p[1], p[2]), 0.003); return d; };
  carve(k, tri, mat, body, [-0.20, hem - 0.02, -0.15], [0.20, 0.47, 0.15], 0.0068, color || cloth(tint));
  // Cuello vuelto tendido sobre la prenda: remata el escote.
  const edge = (a) => { const at = (y) => [Math.cos(a) * (neck + 0.001), y, lerp(0.012, 0.006, (y - 0.40) / 0.12) + Math.sin(a) * (neck + 0.001)]; let y = 0.350; while (y < 0.460 && f(at(y + 0.002)) - h < 0) y += 0.002; return Math.sin(a) < 0 && vee < 0.42 ? Math.max(y, vee) : y; };
  const ringAt = (a, j) => { const y = edge(a), r = neck + [-0.007, 0.007, 0.022 + 0.010 * Math.max(0, -Math.sin(a)) ** 6][j], p = [Math.cos(a) * r, y + (j ? -0.004 : 0.008), 0.009 + Math.sin(a) * r]; return j ? onto(body, p, j === 2 ? 0.0022 : 0.0055) : p; };
  const rings = Array.from({ length: 41 }, (_, i) => [0, 1, 2].map((j) => ringAt(-Math.PI / 2 + 0.12 + i / 40 * (6.28319 - 0.24), j)));
  sheet(k, mat, (u, v) => { const x = u * 40, i = Math.min(39, Math.floor(x)), y = v * 2, j = Math.min(1, Math.floor(y)); return mix(mix(rings[i][j], rings[i + 1][j], x - i), mix(rings[i][j + 1], rings[i + 1][j + 1], x - i), y - j); }, 40, 2, tint.map((v) => v * 1.07));
  return body;
}
// Puntos sobre el pecho, para solapas, botones y cintas.
export const front = (f, x, y, h = 0.006) => onto(f, [x, y, -0.16], h);
export const strip = (k, f, mat, xy, w, tint, h = 0.0085) => band(k, mat, xy.map(([x, y]) => front(f, x, y, h)), w, (p) => gradient(f, p, 0.004), { tint, nu: 3, nv: 16, lift: 0.05, ease: () => 1 });

// Cuello vuelto de camisa o kimono alrededor del cuello de la cabeza Hm. fall: cuánto cae la vuelta.
export function collar(k, Hm, tint, fall = 1) {
  const g = new Rig(ROOT);
  g.at(Hm, () => g.sheet('cotton', (u, v) => { const a = -Math.PI / 2 + 0.30 + u * (Math.PI * 2 - 0.60), f = Math.abs(u - 0.5) * 2, up = v < 0.5 ? v * 2 : 2 - v * 2, R = 0.0520 + 0.004 * v + 0.012 * Math.max(0, v - 0.5) * 2 * fall; return [Math.cos(a) * R, -0.186 + 0.030 * up - 0.012 * f ** 4 - 0.016 * f ** 6 * Math.max(0, v - 0.5) * 2 * fall, 0.010 + Math.sin(a) * R]; }, 24, 4, { tint: () => tint }));
  graft(k, g);
}
// Flores bordadas: cinco pétalos planos sobre la prenda, en el punto c y mirando a n.
function bloom(k, c, n, r, tint, turn = 0) {
  n = norm(n); const x = norm(cross([0, 1, 0.01], n)), y = cross(n, x), at = (a, d, h = 0) => add(c, add(add(mul(x, Math.cos(a) * d), mul(y, Math.sin(a) * d)), mul(n, h)));
  for (let i = 0; i < 5; i++) { const a = turn + i * 1.2566; k.quad('cotton', at(a, r * 0.12), at(a - 0.48, r * 0.78), at(a, r, 0.001), at(a + 0.48, r * 0.78), { tint, n }); }
  k.quad('cotton', at(0.8, r * 0.22, 0.0018), at(2.4, r * 0.22, 0.0018), at(3.9, r * 0.22, 0.0018), at(5.5, r * 0.22, 0.0018), { tint: [0.56, 0.37, 0.095], n });
}
const bloomOn = (k, f, p, r, tint, turn) => { const q = onto(f, p, 0.0045); bloom(k, q, gradient(f, q, 0.004), r, tint, turn); };

// ------------------------------------------------------------------ Piernas, en el sistema de la figura.
// Muslos apoyados en el cojín y espinillas hasta el tobillo. knee y ankle del lado derecho; el izquierdo, reflejado.
const limbsOf = ({ hip = [0.076, 0.532, 0.020], knee, ankle, r = [0.078, 0.056, 0.050, 0.036], grow = 0, join = 0.018, skirt = 0 }) => (p) => {
  const leg = (s) => { const h = [s * hip[0], hip[1], hip[2]], n = [s * knee[0], knee[1], knee[2]], a = [s * ankle[0], ankle[1], ankle[2]]; return smin(cone(p, h, n, r[0] + grow, r[1] + grow), cone(p, n, a, r[2] + grow, r[3] + grow), 0.022); };
  let d = smin(leg(1), leg(-1), join); if (skirt) d = smin(d, smin(cone(p, [0, hip[1], 0.0], [0, knee[1] - 0.012, knee[2]], skirt, skirt * 0.78), cone(p, [0, knee[1] - 0.012, knee[2]], [0, ankle[1], ankle[2]], skirt * 0.78, skirt * 0.62), 0.030), 0.030); d = smin(d, ball(p, [0, hip[1] + 0.012, 0.018], [hip[0] + r[0] + grow, 0.085, 0.100]), 0.040);
  if (Math.abs(d) < 0.03) d += soft(p, 0.0050) + folds(p, [0, hip[1] + 0.03, -0.060], 0.085, 95, 0.0045, [0.2, 0.5, 1]) + folds(p, [Math.sign(p[0]) * knee[0], knee[1], knee[2] + 0.04], 0.080, 90, 0.0038, [0.15, 0.6, 1]);
  // La parte que pesa sobre el asiento queda plana.
  return Math.max(d, -Math.max(p[1] - SEAT, EDGE - p[2]));
};
function legs(k, o, { mat = 'wool', tint, hem = 0.085, tri = 2000, cell = 0.0085, color }) {
  const f = limbsOf(o), x = Math.max(o.knee[0], o.ankle[0]) + 0.11;
  carve(k, tri, mat, (p) => smax(f(p), hem - p[1], 0.004), [-x, Math.min(hem, 0.44) - 0.02, Math.min(o.knee[2], o.ankle[2]) - 0.12], [x, o.knee[1] + 0.11, 0.14], cell, color || cloth(tint));
  return f;
}
// Zapato o calcetín con suela, de frente a -z; p es el punto del suelo bajo el tobillo. kind: shoe, strap, tabi.
function foot(k, p, { yaw = 0, kind = 'shoe', tint = [1, 0.94, 0.9], s = 1 }) {
  const mat = kind === 'tabi' ? 'cotton' : kind === 'strap' ? 'paint_red' : 'paint_black';
  k.at(chain(T(...p), RY(yaw), S(s)), (t) => {
    const f = (q) => { let d = ball(q, [0, 0.036, -0.058], [0.042, 0.032, 0.066]); d = smin(d, ball(q, [0, 0.044, 0.016], [0.035, 0.044, 0.048]), 0.028); d = smin(d, cone(q, [0, 0.055, -0.008], [0, 0.105, 0.008], 0.030, 0.033), 0.024); return smax(d, (kind === 'tabi' ? 0.022 : 0.006) - q[1], 0.003); };
    carve(t, 300, mat, f, [-0.055, 0, -0.14], [0.055, 0.15, 0.075], 0.0068, cloth(tint, 30));
    if (kind === 'tabi') { t.bbox('wood', 0, 0.012, -0.030, 0.094, 0.022, 0.214, 0.008, { tint: [0.95, 0.80, 0.55] }); for (const e of SIDES) t.tube('cloth_red', [[0, 0.070, -0.082], [e * 0.028, 0.068, -0.040], [e * 0.045, 0.030, -0.006]], 0.0048, 5); }
    else { t.bbox('paint_black', 0, 0.009, -0.030, 0.072, 0.012, 0.160, 0.004, { tint: [0.55, 0.45, 0.4] }); if (kind === 'strap') t.tube('paint_red', [[-0.037, 0.052, -0.022], [0, 0.083, -0.030], [0.037, 0.052, -0.022]], 0.0050, 5, { tint: [0.7, 0.5, 0.5] }); }
  });
}
// ------------------------------------------------------------------ Brazos y manos.
// Manga de hombro a codo y muñeca; end: hasta dónde llega la tela (1 = codo, 2 = muñeca). De ahí abajo, piel.
export function arm(k, sh, el, wr, { tint, mat = 'cotton', end = 1.86, r = [0.046, 0.039, 0.030], skin = [0.955, 0.750, 0.620], roll = false, tri = 520 }) {
  const at = (t) => (t <= 1 ? mix(sh, el, t) : mix(el, wr, t - 1)), tip = at(end), u = norm(sub(tip, end <= 1 ? sh : el));
  const f = (p) => { let d = cone(p, sh, end <= 1 ? tip : el, r[0], end <= 1 ? r[1] : r[1]); if (end > 1) d = smin(d, cone(p, el, tip, r[1], lerp(r[1], r[2], end - 1)), 0.018); if (Math.abs(d) > 0.02) return d; return d + soft(p, 0.0042) + folds(p, el, 0.058, 118, 0.0036, norm([0.2, 0.8, 0.55])) + folds(p, sh, 0.070, 90, 0.0024, [0.5, 0.85, 0]); };
  const pts = [sh, el, tip], lo = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i])) - 0.065), hi = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i])) + 0.065);
  carve(k, tri, mat, (p) => smax(f(p), dot(sub(p, tip), u), 0.004), lo, hi, 0.0072, cloth(tint));
  const rad = end <= 1 ? r[1] : lerp(r[1], r[2], end - 1);
  if (roll) carve(k, 150, mat, (p) => Math.max(cone(p, sub(tip, mul(u, 0.030)), sub(tip, mul(u, 0.004)), rad + 0.007, rad + 0.006), -cone(p, sub(tip, mul(u, 0.05)), add(tip, mul(u, 0.03)), rad - 0.009, rad - 0.009)), tip.map((v) => v - 0.06), tip.map((v) => v + 0.06), 0.0056, cloth(tint.map((v) => v * 1.12)));
  if (end < 1.84) { const a = at(Math.max(0.2, end - 0.12)), pts2 = end < 1 ? [a, el, wr] : [a, wr]; carve(k, end < 1 ? 360 : 200, 'face', (p) => { let d = cone(p, pts2[0], pts2[1], end < 1 ? 0.030 : 0.030, end < 1 ? 0.027 : 0.022); if (pts2[2]) d = smin(d, cone(p, pts2[1], pts2[2], 0.027, 0.021), 0.012); return d; }, [0, 1, 2].map((i) => Math.min(...pts2.map((q) => q[i])) - 0.045), [0, 1, 2].map((i) => Math.max(...pts2.map((q) => q[i])) + 0.045), 0.0068, () => skin, { ao: 0.008 }); }
}
// Mano con los nudillos en K, los dedos hacia F y la palma hacia N; el antebrazo llega desde el codo el.
export function hand(k, side, K, F, N, el, { size = 0.96, bend = 14, thumb = 0, tone, tri = 1000, chubby = 0 } = {}) {
  const w = sub(K, mul(norm(F), 0.096 * size));
  light(k, { face: tri }, (t) => humanHand(t, { side, at: facing(side, K, F, N), size, bend, thumb, tone, chubby, cell: 0.0046, from: mix(w, el, 0.30) }));
}

// ------------------------------------------------------------------ Cabezas.
// La cara va aparte (faces.mjs) y no se aligera: malla limpia, ojos abiertos o bajos y párpados para parpadear.
export function face(h, c, o, Hm, opts) { const F = cleanFace(c, o, Hm, opts); h.keep = F.face; return F; }
// Casquete de pelo (o de pañuelo) cortado por line(θ), con mechones que bajan de la coronilla hasta el corte. θ = 0 es la frente.
export function mane(k, Hm, shell, line, { mat = 'hair', n = 90, w = 0.009, tri = 900, sweep = 0, seed = 5, tint = [1, 1, 1], lo = [-0.105, -0.11, -0.11], hi = [0.105, 0.17, 0.135], color = () => tint, cell = 0.0052 } = {}) {
  const theta = (q) => Math.abs(Math.atan2(q[0], -(q[2] - 0.012))), cut = (q) => smax(shell(q), line(theta(q)) - q[1], 0.005);
  light(k, tri, (t) => { const g = new Rig(ROOT); g.at(Hm, () => g.sculpt(mat, cut, lo, hi, cell, color, 0.010)); graft(t, g); });
  const g = new Rig(ROOT), r = rng(seed);
  g.at(Hm, () => pile(n, (i) => {
    const th = ((i * 0.618034) % 1) * 6.28319 - 3.14159, end = line(Math.abs(th)) + r.r(0, 0.012), y0 = Math.max(end + 0.03, 0.118 - 0.03 * r());
    const P = Array.from({ length: 6 }, (_, j) => { const u = j / 5, y = lerp(y0, end, u), a = th + sweep * (1 - u), R = Math.sqrt(Math.max(0.06, 1 - ((Math.max(y, 0.033) - 0.033) / 0.095) ** 2)); return onto(shell, [Math.sin(a) * 0.082 * R, y, 0.012 - Math.cos(a) * 0.104 * R], 0.0032); });
    lock(g, mat, P, w * r.r(0.75, 1.25), (p) => gradient(shell, p), { nu: 1, nv: 5, lift: 0.14, tint: color(P[2]).map((v) => v * r.r(0.90, 1.22)), ease: (v) => 1 - 0.96 * v ** 2.6 });
  }));
  graft(k, g);
}
export const neckOf = (Hm) => xf(Hm, [0, -0.105, 0.020]);
export const FACE = { open: [0.0050, 0.0034], gaze: [0, 0], iris: 0.47, lash: 0.005, brow: [0.0170, 40], smile: 0.0024, neck: 0.004, skin: [0.950, 0.745, 0.610], lips: [0.80, 0.46, 0.43] };

// ------------------------------------------------------------------ Hana, siete años: vestido blanco y la kokeshi en el regazo
function rider_kokeshi(k) {
  const M = chain(T(0, 0.528, 0.004), RX(1), S(0.76)), Hm = chain(T(0, 0.962, -0.018), RY(7), RX(-13), S(0.905)), neck = neckOf(Hm), chest = chestOf({ w: 0.90, d: 0.92 });
  const white = [0.86, 0.85, 0.81], red = [0.72, 0.10, 0.09], sh = (s) => xf(M, [s * 0.128, 0.380, 0.014]), elb = (s) => [s * 0.162, 0.668, -0.012], wr = (s) => [s * 0.074, 0.645, -0.128];
  const knees = { hip: [0.056, 0.515, 0.014], knee: [0.060, 0.505, -0.262], ankle: [0.062, 0.235, -0.332], r: [0.050, 0.033, 0.033, 0.022] };
  // Falda del vestido: tendida sobre el regazo, con el vuelo cayendo por los lados
  const lap = limbsOf({ ...knees, ankle: [0.060, 0.470, -0.268], r: [0.062, 0.046, 0.044, 0.044], join: 0.050, skirt: 0.052 });
  carve(k, 1500, 'cotton', (p) => { let d = smin(lap(p), ball(p, [0, 0.520, -0.085], [0.150, 0.052, 0.150]), 0.045); d += 0.0045 * Math.sin(p[0] * 120) * smooth(0.06, 0.14, Math.abs(p[0])); return smax(d, Math.max(SEAT - 0.004 - p[1], -0.30 - p[2]), 0.004); }, [-0.19, 0.44, -0.33], [0.19, 0.60, 0.15], 0.0070, cloth(white));
  const skin = limbsOf(knees);
  carve(k, 700, 'face', (p) => smax(skin(p), Math.max(p[2] + 0.22, p[1] - 0.52), 0.003), [-0.11, 0.21, -0.37], [0.11, 0.53, -0.21], 0.0062, (p) => blend([0.970, 0.755, 0.615], [0.88, 0.57, 0.49], smooth(0.035, 0.005, Math.hypot(Math.abs(p[0]) - 0.060, p[1] - 0.510, p[2] + 0.290)) * 0.5), { ao: 0.008 });
  for (const s of SIDES) {
    const n = [s * 0.060, 0.505, -0.262], a = [s * 0.062, 0.235, -0.332], m = mix(n, a, 0.52);
    carve(k, 260, 'cotton', (p) => smax(cone(p, m, a, 0.0315, 0.0250) + 0.0008 * Math.sin(Math.atan2(p[2] - a[2], p[0] - a[0]) * 24), p[1] - m[1], 0.002), [a[0] - 0.05, 0.20, a[2] - 0.05], [a[0] + 0.05, m[1] + 0.02, m[2] + 0.05], 0.0052, () => [0.84, 0.84, 0.81]);
    foot(k, [s * 0.062, s > 0 ? 0.180 : 0.166, s > 0 ? -0.340 : -0.352], { yaw: s * -7, kind: 'strap', s: 0.76, tint: [0.72, 0.5, 0.5] });
  }
  // La muñeca, de pie en el regazo, mirando a quien la mira
  k.at(chain(T(0, 0.564, -0.150), RX(9), RY(182), S(1.12)), (t) => light(t, 1300, (u) => kokeshi(u)));
  limb(k, 'torso', [0, 0.54, 0.004], (t) => {
    t.at(M, () => { const body = top(t, chest, { tint: white, neck: 0.046, tri: 1700, hem: 0.005 });
      hoop(t, 'cotton', body, [0, 0.105, 0.004], [0, 1, 0], -0.016, 0.016, 0.004, red, 0.20, 44, 2);
      for (const s of SIDES) band(t, 'cotton', [[s * 0.004, 0.420, -0.075], [s * 0.040, 0.410, -0.078], [s * 0.060, 0.430, -0.052]].map((p) => onto(body, p, 0.0065)), 0.034, (p) => gradient(body, p, 0.004), { tint: [0.90, 0.90, 0.88], nu: 3, nv: 10, lift: 0.04, ease: (v) => 1 - 0.5 * v * v });
      for (const s of SIDES) strip(t, body, 'cotton', [[0, 0.392], [s * 0.020, 0.378], [s * 0.031, 0.392], [0.002, 0.396]], 0.010, red, 0.012);
      for (const s of SIDES) strip(t, body, 'cotton', [[0, 0.386], [s * 0.012, 0.350], [s * 0.020, 0.315]], 0.009, red, 0.012);
      for (const y of [0.30, 0.25, 0.20]) { const p = front(body, 0, y, 0.006); t.sphere('paint_cream', p[0], p[1], p[2], 0.0078, 8, { sz: 0.6 }); } });
    for (const s of SIDES) { arm(t, sh(s), elb(s), wr(s), { tint: white, end: 0.52, r: [0.040, 0.034, 0.022], skin: [0.970, 0.755, 0.615], tri: 300 }); hand(t, s, [s * 0.043, s > 0 ? 0.668 : 0.632, -0.168], [-s * 0.55, 0.05, -0.80], [-s * 0.82, 0.04, 0.55], elb(s), { size: 0.74, chubby: 1, bend: [20, 30, 18], tone: [0.970, 0.755, 0.615], tri: 900 }); }
  });
  limb(k, 'head', neck, (h) => { const F = face(h, 1, CHILD_FACE, Hm, { eyes: 'low' });
    mane(h, Hm, (q) => smin(ball(q, [0, 0.033, 0.013], [0.0840, 0.0915, 0.1030]), cone(q, [0, 0.005, 0.030], [0, -0.052, 0.034], 0.0835, 0.0845), 0.020), (a) => lerp(0.0285, -0.068, smooth(0.86, 1.16, a)), { n: 130, w: 0.0105, tri: 1000, seed: 77, tint: [0.95, 0.86, 0.80] });
    // Flequillo recto
    const g = new Rig(ROOT); g.at(Hm, () => pile(26, (i) => { const x = lerp(-0.062, 0.062, i / 25), P = [[x * 0.55, 0.104, -0.044], [x * 0.85, 0.080, -0.082], [x, 0.052, -0.090 + x * x * 3.4], [x * 1.02, 0.028 + 0.002 * Math.sin(i * 2.4), -0.0915 + x * x * 5]]; lock(g, 'hair', P, 0.0078, (p) => [p[0] * 9, 0.4, -1], { nu: 1, nv: 5, lift: 0.1, ease: (v) => 1 - 0.35 * v, tint: [0.95, 0.86, 0.80].map((v) => v * (0.8 + 0.5 * ((i * 0.618) % 1))) }); })); graft(h, g);
    h.at(chain(Hm, T(-0.062, 0.058, -0.052), RZ(38), RY(40)), () => { h.bbox('paint_red', 0, 0, 0, 0.034, 0.007, 0.006, 0.002); });
    addLids(k, F);
  });
}

// ------------------------------------------------------------------ Genzo, sesenta años: sombrero de paja y el reloj abierto
function rider_watch(k) {
  const M = chain(T(0, 0.535, 0.012), RX(-4)), Hm = chain(T(0, 1.108, -0.060), RY(-5), RX(-19), S(1.045, 1.03, 1.035)), neck = neckOf(Hm), chest = chestOf({ w: 1.12, d: 1.06 });
  const skinT = [0.905, 0.675, 0.545], shirt = [0.50, 0.60, 0.68], brown = [0.105, 0.078, 0.050];
  const elb = (s) => [s * 0.232, 0.700, 0.000], wr = { 1: [0.105, 0.712, -0.165], [-1]: [-0.118, 0.645, -0.185] }, shoulder = (s) => xf(M, [s * 0.158, 0.378, 0.014]);
  const pose = { knee: [0.135, 0.535, -0.385], ankle: [0.150, 0.100, -0.405], r: [0.080, 0.058, 0.055, 0.044] };
  legs(k, pose, { tint: brown, tri: 2100, hem: 0.078 });
  for (const s of SIDES) foot(k, [s * 0.152, 0, -0.420], { yaw: s * -12, s: 1.06, tint: [1.0, 0.62, 0.42] });
  limb(k, 'torso', [0, 0.54, 0.01], (t) => {
    t.at(M, () => { const body = top(t, chest, { tint: shirt, neck: 0.056, vee: 0.335, tri: 1700, hem: 0.035 });
      carve(t, 150, 'face', (p) => smax(chest(p) + 0.002, -(p[1] - 0.325), 0.003), [-0.06, 0.32, -0.09], [0.06, 0.43, 0.02], 0.008, () => skinT, { ao: 0.008 });
      hoop(t, 'cotton', chest, [0, 0.052, 0.012], [0, 1, 0], -0.018, 0.018, 0.009, [0.050, 0.030, 0.018], 0.22, 40, 2);
      for (const s of SIDES) {
        strip(t, body, 'cotton', [[s * 0.084, 0.052], [s * 0.086, 0.16], [s * 0.092, 0.27], [s * 0.104, 0.36]], 0.024, [0.055, 0.045, 0.038], 0.010); }
      for (const y of [0.29, 0.22, 0.15, 0.09]) { const p = front(body, 0, y, 0.006); t.sphere('paint_cream', p[0], p[1], p[2], 0.0068, 8, { sz: 0.5 }); } });
    collar(t, Hm, shirt.map((v) => v * 1.18), 1.2);
    for (const s of SIDES) arm(t, shoulder(s), elb(s), wr[s], { tint: shirt, end: 1.16, roll: true, r: [0.056, 0.044, 0.032], skin: skinT, tri: 520 });
    hand(t, 1, [0.060, 0.722, -0.232], [-0.60, 0.04, -0.80], [-0.20, 0.96, 0.18], elb(1), { size: 1.06, bend: [14, 30, 24], tone: skinT, tri: 1100 });
    hand(t, -1, [-0.118, 0.622, -0.268], [0.05, -0.30, -0.95], [0.02, -0.96, 0.28], elb(-1), { size: 1.06, bend: [18, 20, 16], tone: skinT, tri: 900 });
    // El reloj en la palma, con la esfera hacia sus ojos
    t.at(chain(T(0.046, 0.742, -0.240), RX(44), RY(74), S(1.3)), () => light(t, 1500, (u) => pocketWatch(u, 14)));
  });
  limb(k, 'head', neck, (h) => {
    const grey = (q) => [0.60, 0.585, 0.56].map((v) => v * (0.85 + 0.35 * vnoise(q[0] * 220, q[1] * 220 + q[2] * 130)));
    const old = (q, c) => { let v = c.map((x, i) => x * [0.93, 0.89, 0.87][i]); if (q[2] < -0.04) { const stubble = smooth(-0.050, -0.064, q[1]) * smooth(-0.120, -0.095, q[1]) * (0.55 + 0.9 * vnoise(q[0] * 600, q[1] * 600)); v = blend(v, [0.55, 0.50, 0.47], clamp(stubble) * 0.55);
      for (const y of [0.044, 0.056]) v = blend(v, [0.55, 0.34, 0.28], smooth(0.0018, 0.0003, Math.abs(q[1] - y - 0.002 * Math.sin(q[0] * 130))) * smooth(0.050, 0.030, Math.abs(q[0])) * 0.55);
      for (const s of SIDES) v = blend(v, [0.52, 0.31, 0.26], smooth(0.0022, 0.0004, Math.abs((q[0] * s - 0.018) - (-0.034 - q[1]) * 0.55)) * smooth(-0.036, -0.044, q[1]) * smooth(-0.072, -0.062, q[1]) * 0.6); } return v; };
    const F = face(h, 0, { ...FACE, brow: [0.0175, 40], smile: 0.0012, lips: [0.70, 0.42, 0.38], skin: skinT }, Hm, { eyes: 'low', mod: old, browMat: 'face', brow: [0.42, 0.40, 0.38] });
    mane(h, Hm, (q) => ball(q, [0, 0.031, 0.014], [0.0762, 0.0885, 0.0992]), (a) => (a < 0.9 ? 0.066 : lerp(0.060, -0.004, smooth(0.9, 1.35, a)) + lerp(0, 0.030, smooth(1.4, 1.6, a) * smooth(1.95, 1.75, a)) - 0.050 * smooth(1.9, 2.5, a)), { mat: 'face', n: 70, w: 0.006, tri: 600, seed: 9, color: grey });
    h.at(chain(Hm, T(0, 0.056, 0.010), RX(7), S(1, 1, 1.13)), () => { light(h, 1500, (u) => straw(u, 0.128, 0.0885, 0.066), 1e-6); h.lathe('paint_black', 0, 0.004, 0, [[0.0895, 0], [0.0912, 0.004], [0.0902, 0.020], [0.0868, 0.024]], 30, { tint: [0.9, 0.7, 0.5] }); });
    addLids(k, F);
  });
}

// ------------------------------------------------------------------ Kiyo, cincuenta años: pañuelo, kappogi y la comida envuelta
function rider_bento(k) {
  const M = chain(T(0, 0.535, 0.006), RX(-1)), Hm = chain(T(0, 1.096, -0.016), RY(6), RX(-2), RZ(-4), S(0.99)), neck = neckOf(Hm), chest = chestOf({ w: 1.04, d: 1.12, bust: 1 });
  const skinT = [0.935, 0.720, 0.585], white = [0.80, 0.79, 0.73], navy = [0.040, 0.058, 0.120];
  const elb = (s) => [s * 0.225, 0.715, -0.005], wr = (s) => [s * 0.150, 0.676, -0.205], shoulder = (s) => xf(M, [s * 0.150, 0.376, 0.014]);
  const pose = { knee: [0.085, 0.530, -0.370], ankle: [0.080, 0.105, -0.395], r: [0.088, 0.066, 0.064, 0.052], join: 0.060, skirt: 0.085 };
  const dots = (base, dot_, f) => (p) => { const a = (p[0] + p[2] * 0.6) * f, b = p[1] * f + (Math.round(a) % 2) * 0.5 + p[2] * f * 0.4; return Math.hypot(a - Math.round(a), b - Math.round(b)) < 0.22 ? dot_ : cloth(base)(p); };
  const lap = legs(k, pose, { mat: 'cotton', hem: 0.115, tri: 1800, cell: 0.0075, color: (p) => cloth(navy)(p).map((v) => v * (Math.sin(p[0] * 190) > 0.5 ? 1.5 : 1)) });
  for (const s of SIDES) foot(k, [s * 0.080, 0, -0.408], { yaw: s * -5, kind: 'tabi', tint: [0.84, 0.83, 0.79] });
  // El delantal, extendido sobre las rodillas
  sheet(k, 'cotton', (u, v) => { const x = (u - 0.5) * lerp(0.23, 0.28, v), flat = Math.min(1, v / 0.80), z = lerp(-0.035, -0.452, flat) - 0.014 * Math.max(0, v - 0.80) / 0.20; const p = [x, 0.76, z]; for (let i = 0; i < 24 && lap(p) > 0.004; i++) p[1] -= Math.max(0.003, lap(p) * 0.8); p[1] = Math.max(p[1], 0.600 - 2.2 * x * x) + 0.012; if (v > 0.80) p[1] = lerp(p[1], 0.425 + 0.3 * x * x, (v - 0.80) / 0.20); p[1] += 0.0040 * Math.sin(u * 22) * v; return p; }, 24, 22, (u, v) => (u < 0.035 || u > 0.965 || v > 0.965 ? [0.62, 0.61, 0.56] : white));
  // La fiambrera, abrazada con el pañuelo y anudada arriba
  const B = [0, 0.628, -0.250];
  k.at(T(...B), () => light(k, 500, (u) => bento(u)));
  const wrap = cloth([0.34, 0.055, 0.075], 40);
  carve(k, 800, 'cotton', (p) => { const q = [Math.abs(p[0]) - 0.080, Math.abs(p[1] - B[1] - 0.031) - 0.018, Math.abs(p[2] - B[2]) - 0.046]; const d = Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - 0.021; return smax(d, p[1] - (B[1] + 0.046 + 0.040 * clamp((0.092 - Math.abs(p[0])) / 0.04)), 0.004) + soft(p, 0.004) + 0.004 * smooth(0.006, 0, Math.abs(Math.abs(p[0]) * 0.6 - Math.abs(p[2] - B[2]))); }, [-0.12, B[1] - 0.012, B[2] - 0.085], [0.12, B[1] + 0.10, B[2] + 0.085], 0.0055, wrap);
  carve(k, 240, 'cotton', (p) => { let d = ball(p, [0, B[1] + 0.078, B[2]], [0.024, 0.016, 0.022]); for (const s of SIDES) d = smin(d, cone(p, [s * 0.008, B[1] + 0.082, B[2]], [s * 0.068, B[1] + 0.112, B[2] - s * 0.014], 0.012, 0.0045), 0.008); return d; }, [-0.09, B[1] + 0.05, B[2] - 0.05], [0.09, B[1] + 0.13, B[2] + 0.05], 0.0048, wrap);
  for (const [x, z, r] of [[-0.052, 0.010, 0.024], [0.046, -0.022, 0.019], [0.030, 0.034, 0.015]]) bloom(k, [B[0] + x, B[1] + 0.0915, B[2] + z], [x * 0.5, 1, z * 2], r, [0.80, 0.66, 0.52], x * 40);
  for (const x of [-0.045, 0.012, 0.060]) bloom(k, [x, B[1] + 0.036, B[2] - 0.0695], [0, 0.05, -1], 0.018, [0.80, 0.66, 0.52], x * 70);
  limb(k, 'torso', [0, 0.54, 0.006], (t) => {
    t.at(M, () => { const body = top(t, chest, { tint: white, neck: 0.062, h: 0.007, tri: 1800, hem: 0.030 });
      hoop(t, 'cotton', body, [0, 0.407, 0.012], [0, 1, -0.30], -0.007, 0.007, 0.0035, [0.70, 0.69, 0.63], 0.12, 36, 2);
      hoop(t, 'cotton', body, [0, 0.085, 0.012], [0, 1, 0], -0.012, 0.012, 0.004, [0.62, 0.61, 0.56], 0.22, 40, 2); });
    collar(t, Hm, [0.050, 0.070, 0.140], 0.35);
    for (const s of SIDES) { arm(t, shoulder(s), elb(s), wr(s), { tint: white, end: 1.90, r: [0.058, 0.052, 0.034], tri: 560 }); hoop(t, 'cotton', (p) => cone(p, elb(s), wr(s), 0.046, 0.030), mix(elb(s), wr(s), 0.86), norm(sub(wr(s), elb(s))), -0.008, 0.008, 0.003, [0.66, 0.65, 0.60], 0.07, 24, 2); hand(t, s, [s * 0.106, 0.668, -0.262], [-s * 0.55, -0.22, -0.80], [-s * 0.92, -0.30, 0.22], elb(s), { bend: [22, 26, 16], tone: skinT, tri: 950 }); }
  });
  limb(k, 'head', neck, (h) => {
    const mature = (q, c) => { let v = c.map((x, i) => x * [0.975, 0.955, 0.945][i]); if (q[2] < -0.04) for (const s of SIDES) v = blend(v, [0.62, 0.38, 0.33], smooth(0.0018, 0.0003, Math.abs((q[0] * s - 0.019) - (-0.034 - q[1]) * 0.5)) * smooth(-0.036, -0.044, q[1]) * smooth(-0.068, -0.060, q[1]) * 0.45); return v; };
    addLids(k, face(h, 0, { ...FACE, smile: 0.0042, brow: [0.0182, 40], skin: skinT, lips: [0.74, 0.40, 0.38] }, Hm, { eyes: 'low', mod: mature }));
    mane(h, Hm, (q) => smin(ball(q, [0, 0.031, 0.014], [0.0775, 0.0900, 0.1000]), ball(q, [0, -0.030, 0.092], [0.036, 0.032, 0.032]), 0.022), (a) => (a < 0.85 ? 0.052 : lerp(0.050, -0.012, smooth(0.85, 1.4, a)) - 0.045 * smooth(1.8, 2.6, a)), { n: 70, w: 0.008, tri: 600, seed: 21, tint: [0.9, 0.9, 0.95] });
    // El pañuelo: cubre la coronilla, se ata en la nuca y le caen las dos puntas
    const kerchief = (q) => ball(q, [0, 0.036, 0.018], [0.0855, 0.0945, 0.1070]) + 0.0016 * Math.sin(q[0] * 130 + q[2] * 60), edge = (a) => (a < 0.8 ? 0.070 - 0.004 * a : lerp(0.067, -0.004, smooth(0.8, 2.6, a)));
    const dyed = cloth([0.82, 0.81, 0.75], 60);
    light(h, 1100, (t) => { const g = new Rig(ROOT); g.at(Hm, () => g.sculpt('cotton', (q) => smax(kerchief(q), edge(Math.abs(Math.atan2(q[0], -(q[2] - 0.012)))) - q[1], 0.004), [-0.10, -0.03, -0.10], [0.10, 0.14, 0.14], 0.0046, dyed, 0.010)); graft(t, g); }, 1e-5);
    h.at(Hm, () => { h.tube('cloth_indigo', Array.from({ length: 33 }, (_, i) => { const th = i / 32 * 6.28319 - 3.14159, y = edge(Math.abs(th)) + 0.004; let R = 0.06; while (R < 0.16 && kerchief([Math.sin(th) * R, y, 0.012 - Math.cos(th) * R]) < 0.0012) R += 0.002; return [Math.sin(th) * R, y, 0.012 - Math.cos(th) * R]; }), 0.0036, 4); h.sphere('cloth_white', 0, 0.000, 0.118, 0.016, 10, { sy: 0.8 }); for (const s of SIDES) band(h, 'cotton', [[s * 0.008, 0.000, 0.122], [s * 0.030, -0.020, 0.130], [s * 0.040, -0.062, 0.128]], 0.026, () => [0, 0.2, 1], { tint: [0.80, 0.79, 0.74], nu: 2, nv: 8, lift: 0.08, ease: (v) => 1 - 0.8 * v * v }); });
  });
}

// ------------------------------------------------------------------ Satoru, treinta años: gafas redondas, la chaqueta al brazo, bastón y armónica
function rider_harmonica(k) {
  const M = chain(T(0, 0.535, 0.010), RX(3)), Hm = chain(T(0, 1.102, 0.000), RY(9), RX(5), RZ(3)), neck = neckOf(Hm), chest = chestOf({ w: 1.06, d: 0.98 });
  const skinT = [0.945, 0.730, 0.590], white = [0.82, 0.83, 0.84], dark = [0.045, 0.048, 0.060], tan = [0.260, 0.175, 0.085];
  const elb = { 1: [0.238, 0.730, -0.010], [-1]: [-0.232, 0.722, -0.030] }, wr = { 1: [0.150, 0.800, -0.185], [-1]: [-0.055, 0.795, -0.265] }, shoulder = (s) => xf(M, [s * 0.150, 0.378, 0.014]);
  const pose = { knee: [0.145, 0.535, -0.375], ankle: [0.140, 0.100, -0.420], r: [0.075, 0.052, 0.050, 0.040] };
  legs(k, pose, { tint: dark, tri: 1900, hem: 0.080 });
  for (const s of SIDES) foot(k, [s * 0.142, 0, -0.436], { yaw: s * -14, s: 1.04 });
  // Bastón de cayado entre las piernas, con contera de latón
  const top_ = [0, 0.822, -0.335];
  k.tube('wood', [[0.004, 0.008, -0.452], [0.002, 0.40, -0.394], [0, 0.775, -0.340], [0, 0.815, -0.334], [0, 0.838, -0.316], [0, 0.834, -0.288], [0, 0.808, -0.276]], [0.011, 0.0125, 0.0135, 0.0135, 0.013, 0.0125, 0.012], 10, { tint: [0.62, 0.40, 0.28] });
  k.tube('brass', [[0.004, 0.001, -0.453], [0.0038, 0.040, -0.447]], 0.0130, 10);
  limb(k, 'torso', [0, 0.54, 0.01], (t) => {
    t.at(M, () => { const body = top(t, chest, { tint: white, neck: 0.054, tri: 1600, hem: 0.040 });
      hoop(t, 'cotton', chest, [0, 0.060, 0.012], [0, 1, 0], -0.017, 0.017, 0.009, [0.018, 0.014, 0.012], 0.22, 40, 2);
            strip(t, body, 'cotton', [[0, 0.408], [0, 0.30], [0, 0.19], [0, 0.10]], 0.022, [0.74, 0.75, 0.77], 0.006);
      for (const y of [0.36, 0.28, 0.20, 0.12]) { const p = front(body, 0, y, 0.009); t.sphere('paint_cream', p[0], p[1], p[2], 0.0056, 8, { sz: 0.5 }); } });
    collar(t, Hm, [0.86, 0.87, 0.88]);
    for (const s of SIDES) arm(t, shoulder(s), elb[s], wr[s], { tint: white, end: 1.84, r: [0.052, 0.041, 0.030], skin: skinT, tri: 520 });
    // La armónica, entre el pulgar y los dedos, a la altura del pecho
    hand(t, 1, [0.118, 0.846, -0.225], [-0.70, 0.52, -0.48], [-0.35, 0.28, 0.90], elb[1], { bend: [26, 34, 24], thumb: 0.45, tone: skinT, tri: 1100 });
    t.at(chain(T(0.080, 0.866, -0.238), RY(-14), RZ(10), RX(-68), S(1.22)), () => light(t, 700, (u) => u.at(T(0, -0.012, 0), () => harmonica(u))));
    hand(t, -1, [-0.004, 0.842, -0.318], [0.92, 0.02, -0.38], [0.04, -1, 0.06], elb[-1], { bend: [26, 30, 22], tone: skinT, tri: 950 });
    // Chaqueta doblada sobre el antebrazo izquierdo: cae a los dos lados
    const a = mix(elb[-1], wr[-1], 0.14), b = mix(elb[-1], wr[-1], 0.70), along = norm(sub(b, a)), side = norm(cross([0, 1, 0], along));
    const fold = (lift, long, tint, nu = 18, nv = 30) => sheet(t, 'wool', (u, v) => { const e = v * 2 - 1, m = Math.abs(e), c = mix(a, b, u), ang = clamp(m / 0.34) * 1.75 * Math.sign(e), R = 0.052 + lift, drop = Math.max(0, m - 0.34) / 0.66 * long * (e > 0 ? 1 : 0.78) * (0.94 + 0.10 * vnoise(u * 3 + e, 2)), flare = 0.014 * Math.sin(u * 13 + e * 2) * drop * 6; return add(c, add(mul(side, Math.sin(ang) * R + Math.sign(e) * (drop * 0.10) + flare * 0.5), [0, Math.cos(ang) * R * 0.92 - drop + 0.004 * Math.sin(u * 20 + v * 9), flare * 0.4])); }, nu, nv, (u, v) => tint.map((x) => x * (0.84 + 0.26 * vnoise(u * 6, v * 11) + (Math.abs(v - 0.5) < 0.05 ? 0.14 : 0))));
    fold(0, 0.235, tan); fold(0.010, 0.115, tan.map((v) => v * 1.18), 14, 22);
    // Una manga suelta que cuelga, con su puño, y el cuello vuelto
    { const c = mix(a, b, 0.22), p0 = add(c, mul(side, 0.075)), p1 = [p0[0] - 0.022, p0[1] - 0.130, p0[2] - 0.030], p2 = [p1[0] - 0.004, 0.535, p1[2] - 0.052];
      carve(t, 300, 'wool', (p) => smax(smin(cone(p, p0, p1, 0.030, 0.027), cone(p, p1, p2, 0.027, 0.024), 0.020), p2[1] - p[1], 0.003), [p2[0] - 0.07, p2[1] - 0.02, p2[2] - 0.07], [p0[0] + 0.07, p0[1] + 0.04, p0[2] + 0.07], 0.0068, cloth(tan));
      hoop(t, 'wool', (p) => cone(p, p1, p2, 0.027, 0.024), mix(p1, p2, 0.86), norm(sub(p2, p1)), -0.006, 0.006, 0.0030, tan.map((v) => v * 1.3), 0.05, 20, 2);
      const d = mix(a, b, 0.86); band(t, 'wool', [add(d, [side[0] * -0.04, 0.052, side[2] * -0.04]), add(d, [0, 0.068, 0]), add(d, [side[0] * 0.05, 0.048, side[2] * 0.05]), add(d, [side[0] * 0.075, -0.010, side[2] * 0.075])], 0.044, () => [0, 1, 0], { tint: tan.map((v) => v * 1.35), nu: 2, nv: 10, lift: 0.08, ease: () => 1 }); }
    for (const u of [0.25, 0.55, 0.85]) { const c = mix(a, b, u); t.sphere('paint_black', c[0] + side[0] * 0.082, c[1] - 0.060, c[2] + side[2] * 0.082, 0.0085, 8, { sz: 0.6 }); }
  });
  limb(k, 'head', neck, (h) => {
    addLids(k, face(h, 0, { ...FACE, brow: [0.0180, 40], smile: 0.0026, skin: [0.925, 0.695, 0.550], lips: [0.76, 0.46, 0.42] }, Hm, { eyes: 'soft' }));
    mane(h, Hm, (q) => smin(ball(q, [0, 0.033, 0.014], [0.0790, 0.0930, 0.1010]), ball(q, [0.018, 0.086, -0.040], [0.050, 0.030, 0.048]), 0.020), (a) => (a < 0.85 ? 0.064 + 0.006 * Math.sin(a * 9) : lerp(0.062, 0.000, smooth(0.85, 1.35, a)) + 0.026 * smooth(1.4, 1.6, a) * smooth(1.95, 1.75, a) - 0.058 * smooth(1.9, 2.6, a)), { n: 110, w: 0.0105, tri: 900, seed: 15, sweep: 0.75, tint: [1, 0.92, 0.86] });
    // Gafas redondas de montura fina
    h.at(Hm, () => { for (const s of SIDES) { const c = [s * 0.0315, -0.002, -0.1015]; h.tube('brass', Array.from({ length: 21 }, (_, i) => { const g = i / 20 * 6.28319; return [c[0] + Math.cos(g) * 0.0225, c[1] + Math.sin(g) * 0.0215, c[2] + Math.abs(Math.cos(g)) * 0.002]; }), 0.0013, 4, { tint: [0.65, 0.5, 0.35] }); h.tube('brass', [[s * 0.054, 0.002, -0.099], [s * 0.076, 0.004, -0.070], [s * 0.0815, 0.001, 0.004], [s * 0.078, -0.018, 0.026]], 0.0012, 4, { tint: [0.65, 0.5, 0.35] }); }
      h.tube('brass', [[-0.009, 0.004, -0.104], [0, 0.009, -0.107], [0.009, 0.004, -0.104]], 0.0012, 4, { tint: [0.65, 0.5, 0.35] }); });
  });
}

// ------------------------------------------------------------------ Otsune, veintidós años: de novia, con la peineta roja
function rider_comb(k) {
  const M = chain(T(0, 0.535, 0.012), RX(-2)), Hm = chain(T(0, 1.090, -0.036), RY(-7), RX(-12), RZ(3), S(0.97)), neck = neckOf(Hm), chest = chestOf({ w: 0.94, d: 0.96 });
  const skinT = [0.975, 0.800, 0.690], silk = [0.84, 0.76, 0.70], red = [0.52, 0.025, 0.022], gold = [0.56, 0.37, 0.095];
  const elb = (s) => [s * 0.205, 0.700, -0.015], wr = (s) => [s * 0.068, 0.655, -0.150], shoulder = (s) => xf(M, [s * 0.138, 0.374, 0.014]);
  const pink = [0.74, 0.26, 0.24], blush = [0.86, 0.56, 0.50], brocade = () => cloth(silk, 20);
  const pose = { knee: [0.062, 0.525, -0.365], ankle: [0.060, 0.115, -0.385], r: [0.082, 0.064, 0.060, 0.052], join: 0.070, skirt: 0.082 };
  const lap = legs(k, pose, { mat: 'cotton', hem: 0.075, tri: 2000, cell: 0.0072, color: brocade() });
  { const r = rng(12); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, y = r.r(0.13, 0.40), a = r.r(-1.3, 0.5); bloomOn(k, lap, [s * (0.060 + Math.cos(a) * 0.08), y, -0.384 + Math.sin(a) * 0.08], r.r(0.014, 0.027) * (1.15 - y), [pink, blush, red][i % 3], r.r(0, 6)); } }
  for (const t0 of [[0.080, red], [0.100, [0.86, 0.80, 0.72]]]) hoop(k, 'cotton', lap, [0, t0[0], -0.384], [0, 1, 0], -0.010, 0.010, 0.004, t0[1], 0.16, 40, 1);
  for (const s of SIDES) foot(k, [s * 0.055, 0, -0.412], { yaw: s * -3, kind: 'tabi', s: 0.94, tint: [0.86, 0.85, 0.82] });
  // La abertura del kimono, que cae de lado
  band(k, 'cotton', [[-0.050, 0.616, -0.050], [-0.012, 0.620, -0.200], [0.030, 0.600, -0.340], [0.040, 0.520, -0.445], [0.046, 0.300, -0.452], [0.052, 0.095, -0.450]], 0.026, (p) => (p[1] > 0.55 ? [0, 1, -0.2] : [0, 0.15, -1]), { tint: [0.80, 0.70, 0.64], nu: 2, nv: 26, lift: 0.06, ease: () => 1 });
  limb(k, 'torso', [0, 0.54, 0.012], (t) => {
    t.at(M, () => { const body = top(t, chest, { tint: silk, neck: 0.050, vee: 0.345, tri: 1500, h: 0.006, hem: 0.0, color: brocade() });
      { for (const [x, y, z, r, c] of [[0.105, 0.365, -0.07, 0.024, pink], [0.135, 0.325, -0.05, 0.017, blush], [0.070, 0.300, -0.10, 0.013, red], [0.120, 0.345, 0.09, 0.022, blush]]) bloomOn(t, body, [x, y, z], r, c, x * 30); }
      carve(t, 120, 'face', (p) => smax(chest(p) + 0.001, -(p[1] - 0.335), 0.003), [-0.05, 0.34, -0.09], [0.05, 0.43, 0.02], 0.008, () => skinT, { ao: 0.008 });
      // Cuello interior rojo, cuello blanco y solapas cruzadas
      for (const s of [1, -1]) { strip(t, chest, 'cotton', [[s * 0.040, 0.438], [s * 0.030, 0.398], [s * 0.004, 0.355], [-s * 0.026, 0.300], [-s * 0.050, 0.235]], 0.017, red, 0.0095 + s * 0.0014); strip(t, chest, 'cotton', [[s * 0.056, 0.436], [s * 0.048, 0.392], [s * 0.022, 0.340], [-s * 0.010, 0.288], [-s * 0.040, 0.232]], 0.030, [0.88, 0.83, 0.78], 0.0120 + s * 0.0022); }
      // Obi dorado con su cordón rojo y el puñal envuelto
      carve(t, 700, 'cotton', (p) => smax(smax(chest(p) - 0.019, 0.085 - p[1], 0.004), p[1] - 0.228, 0.004), [-0.19, 0.07, -0.15], [0.19, 0.25, 0.15], 0.0065, (p) => (Math.abs(Math.sin(p[0] * 150 + Math.sin(p[1] * 110) * 2)) > 0.86 ? [0.82, 0.70, 0.40] : cloth(gold, 30)(p)), { kc: 1e-5 });
      hoop(t, 'cotton', chest, [0, 0.156, 0.010], [0, 1, 0], -0.007, 0.007, 0.025, red, 0.22, 44, 2);
      const q = front(chest, 0.004, 0.156, 0.028); t.sphere('paint_red', q[0], q[1], q[2], 0.014, 10, { sy: 0.8, sz: 0.6 });
      for (const s of SIDES) strip(t, chest, 'cotton', [[0.004, 0.150], [0.004 + s * 0.010, 0.122], [0.004 + s * 0.022, 0.098]], 0.007, red, 0.026); });
    for (const s of SIDES) {
      arm(t, shoulder(s), elb(s), wr(s), { tint: silk, end: 1.74, r: [0.052, 0.046, 0.036], skin: skinT, tri: 480 });
      // Manga larga: cuelga del antebrazo hasta media pierna, con el bordado y el forro rojo
      const a = elb(s), b = mix(elb(s), wr(s), 0.72);
      const hang = (off) => (u, v) => { const c = mix(a, b, u), low = 0.335 + 0.05 * u * u + 0.02 * Math.sin(u * 3.14); return [c[0] + s * (off + 0.030 * Math.sin(v * 2.2) + 0.012 * Math.sin(u * 12) * v), lerp(c[1] + 0.012, low, v), c[2] + 0.085 * (1 - u) * v + 0.010 * Math.sin(u * 9 + v * 4) * v]; };
      const P = hang(0.016); sheet(t, 'cotton', P, 12, 16, (u, v) => (v > 0.93 || u > 0.93 ? red : cloth(silk, 20)(P(u, v)))); sheet(t, 'cotton', hang(-0.004), 8, 10, silk.map((x) => x * 0.9));
      const r = rng(33 + s); for (let i = 0; i < 9; i++) { const u = r.r(0.10, 0.82), v = 0.42 + 0.46 * ((i * 0.618) % 1), du = sub(P(u + 0.02, v), P(u - 0.02, v)), dv = sub(P(u, v + 0.02), P(u, v - 0.02)); let n = norm(cross(du, dv)); if (n[0] * s < 0) n = mul(n, -1); bloom(t, add(P(u, v), mul(n, 0.004)), n, r.r(0.014, 0.026), [pink, blush, red][i % 3], r.r(0, 6)); }
    }
    // Las manos, una sobre otra en el regazo
    hand(t, -1, [-0.004, 0.640, -0.205], [0.86, -0.22, -0.46], [0.10, -0.95, 0.28], elb(-1), { size: 0.90, bend: [14, 20, 12], tone: skinT, tri: 950 });
    hand(t, 1, [0.000, 0.666, -0.192], [-0.86, -0.20, -0.46], [-0.10, -0.95, 0.28], elb(1), { size: 0.90, bend: [16, 24, 14], tone: skinT, tri: 950 });
  });
  limb(k, 'head', neck, (h) => {
    addLids(k, face(h, 0, { ...FACE, brow: [0.0190, 40], smile: 0.0028, skin: skinT, lips: [0.70, 0.075, 0.075] }, Hm, { eyes: 'low' }));
    const updo = (q) => { const Q = [Math.abs(q[0]), q[1], q[2]]; let d = ball(q, [0, 0.034, 0.016], [0.0805, 0.0915, 0.1030]); d = smin(d, ball(q, [0, 0.086, -0.046], [0.064, 0.034, 0.046]), 0.018); d = smin(d, ball(Q, [0.068, 0.022, 0.018], [0.036, 0.056, 0.058]), 0.018); d = smin(d, ball(q, [0, 0.134, 0.034], [0.056, 0.032, 0.052]), 0.012); d = smin(d, ball(q, [0, -0.022, 0.092], [0.056, 0.038, 0.036]), 0.018); return d + 0.0009 * Math.sin(q[0] * 420 + q[2] * 40); };
    mane(h, Hm, updo, (a) => (a < 0.75 ? 0.056 + 0.006 * Math.cos(a * 4) : lerp(0.052, -0.012, smooth(0.75, 1.5, a)) - 0.040 * smooth(1.9, 2.6, a)), { n: 110, w: 0.0105, tri: 1300, seed: 41, cell: 0.0048, tint: [0.80, 0.80, 0.92] });
    // La peineta roja delante del moño, dos horquillas de coral y la cinta
    h.at(chain(Hm, T(0, 0.108, -0.050), RX(-24), S(0.80)), () => light(h, 800, (u) => u.at(T(0, -0.014, 0), () => comb(u))));
    h.at(Hm, () => { for (const s of SIDES) { h.tube('brass', [[s * 0.030, 0.128, 0.020], [s * 0.096, 0.156, 0.000]], 0.0020, 5); h.sphere('paint_red', s * 0.099, 0.157, -0.001, 0.0095, 10); for (let i = 0; i < 3; i++) h.tube('brass', [[s * 0.088, 0.152, 0.002], [s * (0.086 + i * 0.008), 0.118 - i * 0.004, -0.004]], 0.0008, 3); } h.tube('cloth_red', Array.from({ length: 13 }, (_, i) => { const g = i / 12 * 6.28319; return [Math.cos(g) * 0.043, 0.122 + 0.002 * Math.sin(g * 2), 0.034 + Math.sin(g) * 0.040]; }), 0.0052, 5); });
  });
}

// ------------------------------------------------------------------ Mio, sentada y vuelta hacia su izquierda, a punto de hablar
function mio_sit(k) {
  const turn = 14, M = chain(T(0, 0.535, 0.006), RY(turn), RX(1), T(0, -0.915, 0)), Hm = chain(M, T(0, 1.510, -0.006), RY(17), RX(-2), RZ(-3)), neck = neckOf(Hm);
  const navy = [0.030, 0.040, 0.092], tone = MIO_FACE.skin;
  const pose = { knee: [0.062, 0.532, -0.385], ankle: [0.056, 0.100, -0.400], r: [0.076, 0.056, 0.055, 0.046] };
  k.at(RY(4), () => { legs(k, pose, { tint: navy, tri: 1700, hem: 0.076, cell: 0.0078 }); for (const s of SIDES) foot(k, [s * 0.058, 0, -0.414], { yaw: s * -4, s: 0.96 }); });
  const STAND = (s) => [[s * 0.156, 1.314, 0.014], [s * 0.206, 1.085, 0.022], [s * 0.078, 1.022, -0.135]];
  limb(k, 'torso', [0, 0.54, 0.006], (t) => {
    t.at(M, () => {
      light(t, { wool: 2500, cotton: 420, brass: 420, steel_white: 44, paint_black: 220 }, (u) => { const g = new Rig(ROOT); mioTrunk(u, g, 0.918); graft(u, g); });
      light(t, { wool: 1200, brass: 320, cotton: 160 }, (u) => { const g = new Rig(ROOT); mioSleeves(u, g, STAND); graft(u, g); });
      hand(t, 1, [0.012, 1.000, -0.172], [-0.88, -0.14, -0.45], [-0.05, -0.97, 0.22], STAND(1)[1], { bend: [12, 18, 12], tone, tri: 900 });
      hand(t, -1, [-0.006, 1.026, -0.160], [0.88, -0.16, -0.45], [0.05, -0.97, 0.22], STAND(-1)[1], { bend: [16, 22, 14], tone, tri: 900 });
    });
  });
  limb(k, 'head', neck, (h) => {
    const look = { ...MIO_FACE, smile: 0.0034 }, F = face(h, 0, look, Hm, {}), H = { ...headOf(0, look), build: () => {} }, head = new Kit(), tail = new Kit(), strands = new Kit();
    mioHead(head, tail, strands, H, Hm, 3);
    for (const [m, g] of head.groups) slimGroup(g, { face: 3400, eye: 300, hair: 1300, wool: 450, cotton: 110, paint_black: 220, brass: 220 }[m] ?? 100, m === 'face' || m === 'eye' ? 4e-5 : 2e-6);
    slim(tail, 420); slim(strands, 120); graft(h, head); graft(h, tail); graft(h, strands);
    addLids(k, F);
  });
}

// Cada figura cabe en su cupo: lo que no es la cara cede en proporción.
export const fit = (fn, budget = 13900) => (k) => {
  fn(k);
  const all = [k, ...(k.rig || []).map((q) => q.k)], kept = all.filter((q) => q.keep), room = budget - kept.reduce((s, q) => s + triCount(q.keep), 0);
  for (let pass = 0; pass < 3; pass++) {
    const total = all.reduce((s, q) => s + triCount(q), 0);
    if (total <= room) break;
    for (const q of all) for (const [m, g] of q.groups) if (m !== 'eye') slimGroup(g, Math.round((g.i.length / 3) * room / total * (m === 'face' ? 1.04 : 0.98)), m === 'face' ? 4e-5 : 2e-6);
  }
  for (const q of kept) graft(q, q.keep);
};
export const RIDERS = Object.fromEntries(Object.entries({ rider_kokeshi, rider_watch, rider_bento, rider_harmonica, rider_comb, mio_sit }).map(([n, f]) => [n, fit(f)]));
