// Tú, de pie y a trozos: la figura entera para el modo foto, y la cabeza y los brazos que completan el cuerpo en el espejo y en la bici.
// Camisa vaquera arremangada, vaquero oscuro, zapatillas de lona y la cartera del cuaderno en bandolera. Origen en el suelo; mira a -z.
import { T, RX, RY, RZ, chain, lerp, smooth, vnoise, add, xf } from './lib.mjs';
import { smin, smax, ball, cone, gradient } from './sculpt.mjs';
import { folds, soft, onto, SIDES, limb } from './people.mjs'; import { addLids } from './faces.mjs'; import { graft } from './details.mjs'; import { Kit } from './kit.mjs';
import { cloth, carve, hoop, band, strip, front, chestOf, top, collar, arm, hand, face, mane, neckOf, fit, FACE } from './riders.mjs';

const DENIM = [0.155, 0.245, 0.42], JEAN = [0.060, 0.076, 0.110], SKIN = [0.950, 0.745, 0.610], HAIR = [1.05, 0.92, 0.86], CANVAS = [0.62, 0.55, 0.43];
const trunk = chestOf({ w: 1.05, d: 1.0 }), chest = (p) => smin(trunk(p), ball(p, [0, -0.050, 0.012], [0.160, 0.140, 0.118]), 0.040);
// El bulto sobre el que descansa la correa: el tronco y el hombro con su manga.
const rest = (p) => smin(chest(p), cone(p, [0.156, 0.378, 0.014], [0.216, 0.128, 0.052], 0.053, 0.044), 0.020);

// Camisa abierta sobre una camiseta clara, con tapeta, botones y bolsillo.
function shirt(t, hem) {
  const body = top(t, chest, { tint: DENIM, neck: 0.055, vee: 0.315, tri: 2300, hem });
  carve(t, 260, 'cotton', (p) => smax(smax(chest(p) + 0.0015, 0.300 - p[1], 0.003), p[1] - 0.412, 0.003), [-0.07, 0.29, -0.10], [0.07, 0.42, 0.03], 0.0075, () => [0.78, 0.77, 0.73], { ao: 0.008 });
  strip(t, body, 'cotton', [[0, 0.306], [0, 0.21], [0, 0.11], [0, hem + 0.012]], 0.026, DENIM.map((v) => v * 0.86), 0.006);
  for (let y = 0.285; y > hem + 0.02; y -= 0.078) { const p = front(body, 0, y, 0.009); t.sphere('paint_cream', p[0], p[1], p[2], 0.0056, 8, { sz: 0.5 }); }
  strip(t, body, 'cotton', [[0.072, 0.292], [0.073, 0.255], [0.074, 0.222]], 0.062, DENIM.map((v) => v * 1.12), 0.006);
  hoop(t, 'cotton', chest, [0, hem + 0.008, 0.012], [0, 1, 0], -0.007, 0.007, 0.0062, DENIM.map((v) => v * 0.9), 0.24, 44, 2);
}
function head(h, k, Hm) {
  addLids(k, face(h, 0, { ...FACE, brow: [0.0178, 42], smile: 0.0010, skin: SKIN }, Hm, { eyes: 'open' }));
  const bulk = (q) => smin(ball(q, [0, 0.033, 0.014], [0.0800, 0.0935, 0.1020]), ball(q, [-0.014, 0.084, -0.042], [0.054, 0.028, 0.048]), 0.022);
  mane(h, Hm, bulk, (a) => (a < 0.85 ? 0.036 + 0.010 * Math.sin(a * 11 + 0.8) : lerp(0.032, -0.040, smooth(0.85, 1.45, a)) - 0.046 * smooth(1.7, 2.5, a)), { n: 190, w: 0.0115, tri: 1300, seed: 31, sweep: 0.38, tint: HAIR });
}
const SIDE = { shoulder: (s) => [s * 0.156, 0.378, 0.014], elbow: (s) => [s * 0.216, 0.128, 0.052], wrist: (s) => [s * 0.222, -0.092, -0.034] };
// Los dos brazos caídos, en el sistema del tronco, con las mangas vueltas bajo el codo.
function arms(t, drop = 0) {
  for (const s of SIDES) {
    const [a, b, c] = [SIDE.shoulder(s), SIDE.elbow(s), SIDE.wrist(s)].map((p) => [p[0], p[1] + drop, p[2]]);
    arm(t, a, b, c, { tint: DENIM, end: 1.28, roll: true, r: [0.053, 0.044, 0.033], skin: SKIN, tri: 700 });
    hand(t, s, add(c, [s * 0.002, -0.088, -0.020]), [-s * 0.05, -1, -0.20], [-s, 0.02, 0.26], b, { bend: [20, 30, 20], thumb: 0.15, tone: SKIN, tri: 900 });
  }
}
// Vaquero recto, con costuras, bolsillos y la vuelta del bajo.
function jeans(k) {
  const leg = (p, s) => { const d = cone(p, [s * 0.072, 0.900, 0.010], [s * 0.088, 0.480, -0.004], 0.083, 0.066); return smin(d, cone(p, [s * 0.088, 0.480, -0.004], [s * 0.098, 0.060, 0.014], 0.066, 0.058), 0.030); };
  const f = (p) => { let d = smin(leg(p, 1), leg(p, -1), 0.012); d = smin(d, ball(p, [0, 0.935, 0.012], [0.137, 0.090, 0.098]), 0.040); if (Math.abs(d) > 0.02) return d; const s = Math.sign(p[0]) || 1;
    return d + soft(p, 0.0050) + folds(p, [s * 0.090, 0.480, 0.045], 0.085, 85, 0.0040, [0.2, 1, 0.1]) + folds(p, [s * 0.098, 0.130, -0.03], 0.075, 95, 0.0052, [0.1 * s, 1, 0.25]) + folds(p, [0, 0.850, -0.07], 0.070, 100, 0.0036, [s * 0.9, 0.5, 0]) - 0.0016 * smooth(0.004, 0.001, Math.abs(Math.abs(p[0]) - 0.150)); };
  carve(k, 3000, 'wool', (p) => smax(smax(f(p), 0.050 - p[1], 0.004), p[1] - 0.985, 0.004), [-0.215, 0.03, -0.12], [0.215, 1.0, 0.13], 0.0092, (p) => { const t = 0.88 + 0.24 * vnoise(p[0] * 15 + 4, p[1] * 15 + p[2] * 9) + 0.35 * smooth(0.30, 0.0, Math.hypot(p[0] * 0.6, p[1] - 0.50, p[2] + 0.07)) + 0.25 * smooth(0.12, 0.06, p[1]); return JEAN.map((v) => v * t); });
  for (const s of SIDES) { hoop(k, 'wool', f, [s * 0.098, 0.070, 0.012], [0, 1, 0], -0.018, 0.018, 0.0050, JEAN.map((v) => v * 1.9), 0.09, 34, 2); }
  hoop(k, 'cotton', f, [0, 0.965, 0.012], [0, 1, 0], -0.018, 0.018, 0.0050, [0.110, 0.062, 0.032], 0.24, 44, 2);
  const b = onto(f, [0, 0.965, -0.16], 0.009); k.bbox('brass', b[0], b[1], b[2], 0.034, 0.030, 0.006, 0.002);
  return f;
}
// Zapatilla de lona con suela de goma clara, puntera y cordones.
function sneaker(k, s) {
  k.at(chain(T(s * 0.100, 0, 0.004), RY(s * -7)), (t) => {
    const f = (q) => { let d = ball(q, [0, 0.042, -0.070], [0.043, 0.035, 0.074]); d = smin(d, ball(q, [0, 0.050, 0.022], [0.037, 0.050, 0.050]), 0.030); d = smin(d, cone(q, [0, 0.062, -0.022], [0, 0.100, 0.012], 0.031, 0.038), 0.026); return smax(d, 0.022 - q[1], 0.003); };
    const sole = (q) => smax(ball(q, [0, 0.016, -0.034], [0.050, 0.040, 0.122]), Math.abs(q[1] - 0.014) - 0.014, 0.004);
    carve(t, 520, 'cotton', f, [-0.06, 0.005, -0.16], [0.06, 0.15, 0.085], 0.0066, (p) => cloth(p[2] < -0.112 ? [0.80, 0.77, 0.68] : CANVAS, 30)(p));
    carve(t, 360, 'paper', sole, [-0.06, -0.004, -0.165], [0.06, 0.036, 0.10], 0.0068, (p) => (Math.abs(p[1] - 0.021) < 0.003 ? [0.40, 0.07, 0.06] : [0.80, 0.77, 0.69]));
    for (let i = 0; i < 4; i++) { const z = -0.078 + i * 0.019, P = [-0.019, 0, 0.019].map((x) => onto(f, [x, 0.14, z + Math.abs(x) * 0.25], 0.0022)); t.tube('cloth_white', P, 0.0022, 5, { tint: [0.9, 0.88, 0.82] }); }
  });
}
// Cartera del cuaderno, en bandolera: la correa baja del hombro derecho a la cadera izquierda.
function satchel(t) {
  const leather = [0.235, 0.120, 0.058], at = [-0.184, -0.020, 0.028];
  const lie = (P) => P.map((p, i) => (i < P.length - 1 ? onto(rest, p, 0.0125) : p));
  for (const P of [[[0.094, 0.440, 0.022], [0.092, 0.415, -0.040], [0.066, 0.350, -0.080], [0.030, 0.270, -0.100], [-0.020, 0.185, -0.100], [-0.075, 0.110, -0.090], [-0.125, 0.055, -0.060], [-0.172, 0.036, -0.030]], [[0.094, 0.440, 0.022], [0.090, 0.410, 0.085], [0.060, 0.340, 0.110], [0.020, 0.260, 0.120], [-0.030, 0.175, 0.120], [-0.085, 0.100, 0.110], [-0.135, 0.050, 0.095], [-0.172, 0.036, 0.086]]]) band(t, 'cotton', lie(P), 0.030, (p) => gradient(rest, p, 0.004), { tint: leather, nu: 3, nv: 34, lift: 0.04, ease: () => 1 });
  t.at(chain(T(...at), RZ(7), RY(4)), () => {
    t.bbox('cloth_indigo', 0.002, 0.060, 0.000, 0.022, 0.060, 0.170, 0.004); t.box('paper', 0.002, 0.060, 0.000, 0.016, 0.056, 0.174);
    t.bbox('wood_dark', 0, -0.030, 0, 0.054, 0.150, 0.215, 0.016, { tint: [1.5, 0.85, 0.55] });
    t.bbox('wood_dark', -0.0285, 0.006, 0, 0.008, 0.098, 0.222, 0.004, { tint: [1.9, 1.05, 0.66] });
    t.bbox('brass', -0.0345, -0.040, 0, 0.006, 0.022, 0.026, 0.002);
  });
}
// En cuclillas: los antebrazos sobre las rodillas y la cabeza a la altura de la vista agachada.
function crouch(k) {
  const M = chain(T(0, 0.370, 0.115), RX(-20)), Hm = chain(M, T(0, 0.566, -0.006), RX(14)), hip = [0.078, 0.365, 0.105], knee = [0.140, 0.585, -0.235], ankle = [0.112, 0.070, 0.000];
  const leg = (p, s) => smin(cone(p, [s * hip[0], hip[1], hip[2]], [s * knee[0], knee[1], knee[2]], 0.088, 0.064), cone(p, [s * knee[0], knee[1], knee[2]], [s * ankle[0], ankle[1], ankle[2]], 0.064, 0.055), 0.024);
  const f = (p) => { let d = smin(leg(p, 1), leg(p, -1), 0.012); d = smin(d, ball(p, [0, 0.365, 0.110], [0.145, 0.095, 0.105]), 0.040); if (Math.abs(d) > 0.02) return d; const s = Math.sign(p[0]) || 1; return d + soft(p, 0.0050) + folds(p, [s * 0.14, 0.53, -0.17], 0.085, 90, 0.0050, [0.2, 0.7, 0.7]) + folds(p, [s * 0.112, 0.13, 0.0], 0.075, 95, 0.0052, [0.1 * s, 1, 0.25]) + folds(p, [s * 0.09, 0.42, 0.0], 0.080, 95, 0.0040, [0.3, 0.5, 1]); };
  carve(k, 3000, 'wool', (p) => smax(f(p), 0.052 - p[1], 0.004), [-0.27, 0.03, -0.33], [0.27, 0.68, 0.25], 0.0092, (p) => JEAN.map((v) => v * (0.88 + 0.24 * vnoise(p[0] * 15 + 4, p[1] * 15 + p[2] * 9))));
  for (const s of SIDES) sneaker(k, s);
  limb(k, 'torso', [0, 0.38, 0.10], (t) => {
    t.at(M, () => { shirt(t, -0.085); satchel(t); }); collar(t, Hm, DENIM.map((v) => v * 1.25), 1.2);
    for (const s of SIDES) { const a = xf(M, [s * 0.156, 0.378, 0.014]), b = [s * 0.222, 0.590, -0.140], c = [s * 0.118, 0.668, -0.345]; arm(t, a, b, c, { tint: DENIM, end: 1.28, roll: true, r: [0.053, 0.044, 0.033], skin: SKIN, tri: 700 }); hand(t, s, [s * 0.082, 0.642, -0.425], [-s * 0.34, -0.52, -0.78], [0.05 * s, -0.86, 0.50], b, { bend: [22, 32, 22], thumb: 0.15, tone: SKIN, tri: 900 }); }
  });
  limb(k, 'head', neckOf(Hm), (h) => head(h, k, Hm));
}
const HIP = T(0, 0.936, 0);
function stand(k) {
  const Hm = chain(T(0, 1.502, -0.006), RX(-3));
  jeans(k); for (const s of SIDES) sneaker(k, s);
  limb(k, 'torso', [0, 0.94, 0.004], (t) => { t.at(HIP, () => { shirt(t, -0.100); arms(t); satchel(t); }); collar(t, Hm, DENIM.map((v) => v * 1.25), 1.2); });
  limb(k, 'head', neckOf(Hm), (h) => head(h, k, Hm));
}
// Piezas sueltas con el origen en el pecho, 0,36 m por encima de la cadera.
const loose = (fn) => (k) => { const t = new Kit(); fn(t); for (const q of [t, ...(t.rig || []).map((r) => r.k)]) { if (q.keep) graft(q, q.keep); graft(k, q); } };
export const SELF = {
  self_stand: fit(stand, 17000), self_crouch: fit(crouch, 17000),
  travel_head: loose((k) => { const Hm = chain(T(0, 0.206, -0.018), RX(-3)); collar(k, Hm, DENIM.map((v) => v * 1.25), 1.2); const t = new Kit(); face(t, 0, { ...FACE, brow: [0.0178, 42], smile: 0.0010, skin: SKIN }, Hm, { eyes: 'open' }); mane(t, Hm, (q) => smin(ball(q, [0, 0.033, 0.014], [0.0800, 0.0935, 0.1020]), ball(q, [-0.014, 0.084, -0.042], [0.054, 0.028, 0.048]), 0.022), (a) => (a < 0.85 ? 0.036 + 0.010 * Math.sin(a * 11 + 0.8) : lerp(0.032, -0.040, smooth(0.85, 1.45, a)) - 0.046 * smooth(1.7, 2.5, a)), { n: 150, w: 0.0125, tri: 900, seed: 31, sweep: 0.38, tint: HAIR }); graft(k, t.keep); graft(k, t); }),
  travel_arms: loose((k) => arms(k, -0.378)),
};
