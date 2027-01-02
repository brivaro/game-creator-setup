// La gata tricolor, esculpida por piezas: las articula guide_cat.gd. Origen de cada pieza en su articulación; mira a -z.
import { T, RX, RZ, S, chain, clamp, lerp, smooth, vnoise, sub, len } from './lib.mjs';
import { smin, smax, ball, cone } from './sculpt.mjs'; import { carve } from './riders.mjs';

const WHITE = [1, 0.985, 0.96], ORANGE = [0.90, 0.52, 0.24], BLACK = [0.135, 0.125, 0.135], PINK = [0.93, 0.58, 0.54], mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t))), SIDES = [-1, 1];
// Pelo: vetas finas a lo largo del cuerpo, y cada mancha con el borde deshilachado.
const fur = (p) => 0.90 + 0.17 * vnoise(p[0] * 260, p[1] * 260 + p[2] * 60);
const patch = (p, c, r) => { const q = len([(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]]) + 0.20 * (vnoise(p[0] * 90 + 7, p[1] * 90 + p[2] * 70) - 0.5) + 0.08 * (vnoise(p[0] * 300, p[2] * 300 + p[1] * 200) - 0.5); return smooth(1.05, 0.93, q); };
const coat = (...spots) => (p) => { let c = WHITE; for (const [tint, at, r] of spots) { const t = tint === ORANGE ? mix(ORANGE, [0.66, 0.33, 0.13], 0.55 * smooth(0.25, 0.75, Math.sin(p[2] * 210 + p[1] * 60) * 0.5 + 0.5)) : tint; c = mix(c, t, patch(p, at, r)); } return c.map((v) => v * fur(p)); };

function body(k) {
  const f = (p) => {
    const Q = [Math.abs(p[0]), p[1], p[2]];
    let d = ball(p, [0, 0.200, -0.112], [0.053, 0.068, 0.074]);
    d = smin(d, ball(p, [0, 0.192, 0.000], [0.057, 0.058, 0.110]), 0.030);
    d = smin(d, ball(p, [0, 0.200, 0.100], [0.058, 0.066, 0.070]), 0.030);
    d = smin(d, cone(p, [0, 0.222, -0.120], [0, 0.280, -0.168], 0.046, 0.036), 0.030);
    d = smin(d, ball(Q, [0.034, 0.188, -0.104], [0.026, 0.052, 0.038]), 0.016);
    d = smin(d, ball(Q, [0.040, 0.176, 0.096], [0.031, 0.058, 0.054]), 0.014);
    return smin(d, cone(p, [0, 0.226, 0.120], [0, 0.232, 0.150], 0.026, 0.021), 0.020) + 0.0011 * (vnoise(p[0] * 120, p[1] * 120 + p[2] * 50) - 0.5);
  };
  carve(k, 2600, 'fur', f, [-0.09, 0.10, -0.23], [0.09, 0.34, 0.19], 0.0052, coat([ORANGE, [0.034, 0.250, 0.072], [0.050, 0.050, 0.066]], [BLACK, [-0.040, 0.246, -0.020], [0.045, 0.045, 0.052]], [ORANGE, [0.076, 0.170, 0.110], [0.034, 0.050, 0.040]], [BLACK, [-0.060, 0.215, 0.150], [0.044, 0.040, 0.034]]), { ao: 0.020 });
}
function head(k) {
  const f = (p) => {
    const Q = [Math.abs(p[0]), p[1], p[2]];
    let d = ball(p, [0, 0.006, 0.006], [0.056, 0.049, 0.055]);
    d = smin(d, ball(Q, [0.028, -0.014, -0.014], [0.029, 0.025, 0.031]), 0.016);
    d = smin(d, cone(p, [0, 0.016, -0.036], [0, -0.006, -0.058], 0.019, 0.0095), 0.014);
    d = smax(d, -ball(Q, [0.0262, 0.0065, -0.0625], [0.0125, 0.0105, 0.0120]), 0.005);
    d = smin(d, ball(Q, [0.0098, -0.0190, -0.0520], [0.0142, 0.0112, 0.0165]), 0.005);
    d = smin(d, ball(p, [0, -0.0305, -0.0450], [0.0120, 0.0085, 0.0135]), 0.006);
    return d + 0.0007 * (vnoise(p[0] * 170, p[1] * 170 + p[2] * 60) - 0.5);
  };
  // Las dos manchas dejan una raya blanca en medio de la frente.
  const base = coat([ORANGE, [0.047, 0.036, 0.004], [0.040, 0.034, 0.062]], [BLACK, [-0.048, 0.037, 0.008], [0.041, 0.034, 0.064]]);
  carve(k, 3000, 'fur', f, [-0.075, -0.055, -0.085], [0.075, 0.065, 0.075], 0.0036, (p) => mix(base(p), [0.80, 0.56, 0.50], 0.35 * smooth(0.016, 0.006, len(sub([Math.abs(p[0]), p[1], p[2]], [0.0262, 0.0065, -0.054])))), { ao: 0.010 });
  for (const e of SIDES) {
    k.at(chain(T(e * 0.0262, 0.0062, -0.0480), S(1, 1, 0.92)), () => k.sphere('cat_eye', 0, 0, 0, 0.0112, 16));
    k.at(chain(T(e * 0.0266, 0.0062, -0.0583), S(0.26, 0.86, 0.30)), () => k.sphere('dark', 0, 0, 0, 0.0092, 12));
    k.sphere('paper', e * 0.0262 + 0.0030, 0.0105, -0.0588, 0.0014, 6);
    // El borde oscuro de los párpados, con la punta hacia la nariz
    k.tube('dark', Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12), x = -Math.cos(a) * 0.0120, y = Math.sin(a) * 0.0098; return [e * (0.0262 + x), 0.0052 + y + (x < 0 ? -0.0022 : 0.0012) * Math.abs(x) / 0.012, -0.0566 + 0.0050 * (x / 0.012) ** 2 + 0.0030 * (y / 0.0098)]; }), 0.00115, 5);
    k.tube('dark', Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i / 8), x = -Math.cos(a) * 0.0120, y = -Math.sin(a) * 0.0078; return [e * (0.0262 + x), 0.0052 + y + (x < 0 ? -0.0022 : 0.0012) * Math.abs(x) / 0.012, -0.0562 + 0.0046 * (x / 0.012) ** 2]; }), 0.0007, 4);
    // Boca y bigotes
    k.tube('dark', [[0, -0.0158, -0.0690], [0, -0.0205, -0.0672], [e * 0.0052, -0.0250, -0.0655], [e * 0.0125, -0.0258, -0.0598], [e * 0.0180, -0.0228, -0.0540]], [0.0008, 0.0008, 0.0008, 0.0007, 0.0003], 4);
    for (let i = 0; i < 4; i++) k.tube('fur', [[e * 0.0150, -0.0140 - i * 0.0032, -0.0630], [e * 0.045, -0.0100 - i * 0.0075, -0.0640], [e * 0.076, -0.0160 - i * 0.0120, -0.0520]], [0.0005, 0.00035, 0.0001], 3);
  }
  carve(k, 160, 'fur', (p) => smin(ball(p, [0, -0.0098, -0.0672], [0.0068, 0.0036, 0.0042]), ball(p, [0, -0.0130, -0.0680], [0.0028, 0.0036, 0.0030]), 0.003), [-0.012, -0.022, -0.076], [0.012, -0.002, -0.058], 0.0016, () => PINK, { ao: 0.004 });
  // Collar de cordón rojo con su cascabel
  k.at(chain(T(0, -0.046, 0.016), RX(-24)), () => k.lathe('paint_red', 0, 0, 0, [[0.0395, 0], [0.0425, 0.003], [0.0425, 0.010], [0.0395, 0.013]], 26));
  k.at(T(0, -0.0590, -0.0300), () => { k.sphere('brass', 0, 0, 0, 0.0105, 14); k.lathe('brass', 0, -0.0012, 0, [[0.0108, 0], [0.0114, 0.0012], [0.0108, 0.0024]], 18); k.box('dark', 0, -0.0062, -0.0085, 0.0100, 0.0016, 0.0030); });
}
// Oreja: un cucurucho abierto hacia delante, con el interior rosado y su mechón.
function ear(k, e) {
  const tint = e > 0 ? ORANGE : BLACK;
  k.at(RZ(e * -14), () => {
    const out = (p) => { const q = [p[0], p[1], p[2] * 1.45]; return cone(q, [0, -0.010, 0.002], [e * 0.004, 0.042, 0.003], 0.0245, 0.0030); }, hole = (p) => { const q = [p[0], p[1], p[2] * 1.3]; return cone(q, [0, 0.002, -0.0125], [e * 0.0035, 0.034, -0.0035], 0.0165, 0.0020); };
    carve(k, 420, 'fur', (p) => smax(out(p), -hole(p), 0.0022), [-0.032, -0.036, -0.024], [0.032, 0.050, 0.024], 0.0028, (p) => mix(tint.map((v) => v * fur(p)), PINK, smooth(0.0030, 0.0008, Math.abs(hole(p)))), { ao: 0.008 });
    for (let i = 0; i < 5; i++) k.tube('fur', [[-e * (0.010 - i * 0.003), 0.000, -0.0100], [-e * (0.004 - i * 0.003), 0.012 + i * 0.002, -0.0120]], [0.0011, 0.0002], 3);
  });
}
// Pata: antebrazo fino y una almohadilla con tres dedos marcados.
const leg = (k) => carve(k, 760, 'fur', (p) => {
  let d = cone(p, [0, 0.014, 0], [0, -0.070, 0.008], 0.0285, 0.0185); d = smin(d, cone(p, [0, -0.070, 0.008], [0, -0.160, 0.003], 0.0180, 0.0135), 0.014);
  let paw = ball(p, [0, -0.1795, -0.0120], [0.0195, 0.0145, 0.0270]); if (p[2] < -0.012) for (const x of [-0.0066, 0.0066]) paw += 0.0026 * smooth(0.0032, 0, Math.abs(p[0] - x)) * smooth(-0.012, -0.028, p[2]);
  return smax(smin(d, paw, 0.010), -0.1945 - p[1], 0.003);
}, [-0.045, -0.20, -0.055], [0.045, 0.052, 0.045], 0.0042, (p) => WHITE.map((v) => v * fur(p) * lerp(0.90, 1, smooth(-0.195, -0.170, p[1]))), { ao: 0.012 });
// Cola corta de las gatas de puerto, naranja con anillos y la punta oscura.
function tail(k) {
  const P = [[0, -0.014, -0.012], [0.002, 0.030, 0.018], [0.004, 0.066, 0.034], [0.001, 0.098, 0.033], [-0.006, 0.124, 0.018]], R = [0.0200, 0.0215, 0.0220, 0.0200, 0.0150];
  carve(k, 620, 'fur', (p) => { let d = 1; for (let i = 0; i < 4; i++) d = smin(d, cone(p, P[i], P[i + 1], R[i], R[i + 1]), 0.012); return d + 0.0016 * (vnoise(p[0] * 150, p[1] * 150 + p[2] * 90) - 0.5); }, [-0.035, -0.040, -0.040], [0.035, 0.148, 0.065], 0.0044, (p) => mix(mix(ORANGE, [0.60, 0.29, 0.11], 0.8 * smooth(0.35, 0.8, Math.sin(p[1] * 190) * 0.5 + 0.5)), BLACK, smooth(0.108, 0.120, p[1])).map((v) => v * fur(p)), { ao: 0.012 });
}
// Lomo arqueado, con el pelo de punta; crece dentro del cuerpo cuando se eriza.
function hump(k) {
  const f = (p) => ball(p, [0, 0, 0], [0.050, 0.050, 0.098]);
  carve(k, 700, 'fur', f, [-0.06, -0.06, -0.11], [0.06, 0.06, 0.11], 0.0062, coat([ORANGE, [0.034, 0.045, 0.052], [0.050, 0.050, 0.066]], [BLACK, [-0.040, 0.041, -0.040], [0.045, 0.045, 0.052]]), { ao: 0.010 });
  for (let i = 0; i < 13; i++) { const z = -0.078 + i * 0.013, y = 0.050 * Math.sqrt(1 - (z / 0.098) ** 2); for (const e of [-1, -0.3, 0.4, 1.1]) k.tube('fur', [[e * 0.012, y - 0.008 - e * e * 0.003, z], [e * 0.017, y + 0.008 + 0.003 * Math.sin(i * 2.3 + e), z + 0.011]], [0.0042, 0.0003], 4, { tint: i > 6 && e > 0 ? ORANGE : i < 6 && e < 0 ? BLACK : WHITE }); }
}
// Párpados: el mismo ojo, cubierto de pelo y con su raya.
function lids(k) { for (const e of SIDES) { k.at(T(e * 0.0262, 0.0002, -0.0482), () => k.sphere('fur', 0, 0, 0, 0.0122, 14)); k.tube('dark', [[e * 0.0155, -0.0018, -0.0560], [e * 0.0210, -0.0042, -0.0596], [e * 0.0262, -0.0050, -0.0606], [e * 0.0315, -0.0040, -0.0594], [e * 0.0368, -0.0006, -0.0556]], 0.0010, 4); } }
export const CAT = { cat_body: body, cat_head: head, cat_tail: tail, cat_ear_l: (k) => ear(k, -1), cat_ear_r: (k) => ear(k, 1), cat_lids: lids, cat_hump: hump, cat_leg: leg };
