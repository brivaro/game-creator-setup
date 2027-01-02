// La mesa puesta: lo que aparece en la calle de noche, cuando hay que volver a por una vela. Mesa baja, comensales de paja, velas y la portilla del bambú.
import { T, RX, RY, RZ, chain, rng, lerp, smooth, vnoise, xf } from './lib.mjs'; import * as L from './layout.mjs'; import { Rig } from './sculpt.mjs'; import { graft, pile, strawHead, hayOn } from './details.mjs'; import { centred } from './glyphs.mjs';
const rig = () => new Rig([{ name: 'root', p: [0, 0, 0], tail: [0, 1, 0] }]);
export const SEATS = 12, PITCH = 1.10, SIDE = 0.80, LENGTH = SEATS / 2 * PITCH; // seis a cada lado
export const FREE_SEAT = 3; // el sitio vacío, en el lado de la calle
// Sitio i: a la izquierda los seis primeros, a la derecha los demás. Devuelve x, z y hacia dónde mira.
export const seat = (i) => { const s = i < SEATS / 2 ? -1 : 1, j = i % (SEATS / 2); return [s * SIDE, (j - (SEATS / 2 - 1) / 2) * PITCH, -s * 90]; };
const H = 0.34; // alto de la mesa
// Dónde se pone: a un lado de la calle, con la misma cuesta. onTable dice si un punto del suelo queda debajo de la mesa o de las esterillas.
const a = L.along(871.5), b = L.along(879.5);
export const TURN = Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * 57.2958 + 180, TILT = -Math.atan2(a[1] - b[1], Math.hypot(a[0] - b[0], a[2] - b[2])) * 57.2958;
const FRAME = chain(T(...a.map((v, i) => (v + b[i]) / 2)), RY(TURN), T(1.75, 0, 0), RX(TILT));
export const at = (x, y, z) => xf(FRAME, [x, y, z]);
const O = at(0, 0, 0), U = at(1, 0, 0).map((v, i) => v - O[i]), V = at(0, 0, 1).map((v, i) => v - O[i]);
export const onTable = (x, z) => { const dx = x - O[0], dz = z - O[2]; return Math.abs(dx * U[0] + dz * U[2]) < 1.6 && Math.abs(dx * V[0] + dz * V[2]) < LENGTH / 2 + 0.3; };

// Comensal: de rodillas, en yukata, con las manos sobre los muslos. Mira a +z.
const guest = (cloth, obi, seed) => (k) => {
  const g = rig(), r = rng(seed), hay = hayOn(k, r), dye = (f) => cloth.map((v) => v * f), weave = (u, v) => dye((0.80 + 0.34 * vnoise(u * 9 + seed, v * 8)) * (Math.sin(u * 88) > 0.72 ? 1.7 : 1));
  // Faldón sobre las piernas dobladas, tronco y solapas
  g.sheet('cloth_plain', (u, v) => { const a = -u * Math.PI * 2, R = lerp(1, 0.50, smooth(0, 1, v)) * (1 + 0.05 * Math.sin(a * 6 + seed) * (1 - v)), c = Math.sin(a); return [Math.cos(a) * 0.265 * R, 0.005 + 0.275 * Math.sin(v * Math.PI / 2) ** 0.72, 0.085 + c * (c > 0 ? 0.33 : 0.27) * R - 0.08 * v]; }, 44, 14, { tint: weave });
  g.sheet('cloth_plain', (u, v) => { const a = -u * Math.PI * 2, R = lerp(0.158, 0.205, smooth(0.05, 0.62, v)) * (v > 0.80 ? lerp(1, 0.34, smooth(0.80, 1, v)) : 1); return [Math.cos(a) * R * 1.12, 0.20 + 0.56 * v, 0.005 + Math.sin(a) * R * 0.74 + 0.03 * v]; }, 40, 22, { tint: weave }); graft(k, g);
  for (const s of [-1, 1]) k.tube('cloth_white', [[s * 0.075, 0.745, 0.055], [s * 0.050, 0.66, 0.150], [-s * 0.030, 0.50, 0.168], [-s * 0.055, 0.40, 0.160]], [0.017, 0.016, 0.014, 0.012], 7, { tint: [0.84, 0.80, 0.70] });
  const band = rig(); band.sheet('cloth_plain', (u, v) => { const a = -u * Math.PI * 2; return [Math.cos(a) * 0.196, 0.315 + v * 0.085, 0.012 + Math.sin(a) * 0.142]; }, 36, 3, { tint: (u) => obi.map((v) => v * (0.9 + 0.2 * vnoise(u * 20, seed))) }); graft(k, band); k.bbox('cloth_plain', 0, 0.36, -0.155, 0.17, 0.11, 0.05, 0.018, { tint: obi });
  // Mangas anchas y guantes de faena, quietos sobre las piernas
  for (const s of [-1, 1]) { const a = rig(); a.sheet('cloth_plain', (u, v) => { const t = u * Math.PI * 2 * s, x = lerp(0.165, 0.245, Math.sin(v * Math.PI * 0.8)), y = lerp(0.685, 0.315, v), z = lerp(0.01, 0.235, v ** 1.5), R = lerp(0.062, 0.088, v); return [s * (x + Math.cos(t) * R * 0.72), y + Math.sin(t) * R * 0.55 - 0.03 * v * (Math.sin(t) < 0 ? 1 : 0), z + Math.sin(t) * R]; }, 20, 14, { tint: weave }); graft(k, a);
    k.at(chain(T(s * 0.165, 0.300, 0.300), RY(-s * 16), RX(8)), () => { k.bbox('cloth_white', 0, 0, 0, 0.078, 0.036, 0.095, 0.014, { tint: [0.84, 0.82, 0.74] }); pile(4, (i) => k.tube('cloth_white', [[-0.029 + i * 0.0195, -0.002, 0.042], [-0.030 + i * 0.020, -0.006, 0.082], [-0.030 + i * 0.020, -0.022, 0.106]], [0.011, 0.0105, 0.008], 6, { tint: [0.84, 0.82, 0.74] })); }); hay([s * 0.175, 0.318, 0.235], [s * 0.2, 0.1, 1], 8, 0.07, 0.6); }
  hay([0, 0.03, 0.34], [0, 0, 1], 9, 0.08, 1.0); hay([0, 0.03, -0.14], [0, 0, -1], 9, 0.08, 1.0);
  k.at(chain(T(0, 0.765, 0.030), RX(7 + (seed % 3) * 4), RZ((seed % 5) * 3 - 6), T(0, -1.425, 0)), () => strawHead(k, hay));
};
export const GUESTS = { guest_a: guest([0.085, 0.120, 0.240], [0.34, 0.07, 0.06], 211), guest_b: guest([0.235, 0.215, 0.180], [0.10, 0.12, 0.20], 223), guest_c: guest([0.235, 0.075, 0.070], [0.42, 0.36, 0.22], 232) };

const candle = (k, x, y, z, h) => { k.lathe('brass', x, y, z, [[0.001, 0], [0.050, 0], [0.052, 0.006], [0.018, 0.012], [0.014, 0.030], [0.022, 0.034], [0.001, 0.034]], 14); k.lathe('cloth_white', x, y + 0.033, z, [[0.0125, 0], [0.0135, h * 0.5], [0.0155, h], [0.008, h - 0.006], [0.001, h - 0.008]], 12, { tint: [1, 0.95, 0.84] }); k.tube('paint_black', [[x, y + 0.033 + h - 0.010, z], [x + 0.001, y + 0.033 + h + 0.007, z]], 0.0013, 4); };
const CANDLES = [-2.9, -1.75, -0.6, 0.55, 1.7, 2.85];
export const table = (k) => {
  const r = rng(905), L = LENGTH + 0.1;
  // Esterillas, tablero de tres tablas, patas y camino de mesa
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (i - 1) * 2.2; k.bbox('tatami', s * SIDE, 0.012, z, 0.94, 0.022, 2.16, 0.004, { tint: [0.92, 0.90, 0.74] }); for (const e of [-1, 1]) k.box('cloth_plain', s * SIDE + e * 0.452, 0.0245, z, 0.036, 0.003, 2.16, { tint: [0.10, 0.12, 0.18] }); }
  for (let i = 0; i < 3; i++) k.bbox('wood', (i - 1) * 0.243, H - 0.018, 0, 0.238, 0.036, L, 0.005, { grain: 'y', tint: [0.86 + 0.06 * (i % 2), 0.70, 0.54] });
  for (const z of [-2.9, -1, 1, 2.9]) { k.bbox('wood_dark', 0, H - 0.058, z, 0.64, 0.044, 0.07, 0.005); for (const s of [-1, 1]) k.bbox('wood_dark', s * 0.28, (H - 0.08) / 2, z, 0.06, H - 0.08, 0.06, 0.006); } k.solid('madera_hueca', 0, H / 2, 0, 0.74, H, L);
  k.box('cloth_white', 0, H + 0.0015, 0, 0.20, 0.003, L - 0.2, { tint: [0.90, 0.87, 0.80] });
  // Un cubierto por sitio: cojín, arroz, sopa, pescado, palillos y vaso. En el sitio libre todo es de niño.
  for (let i = 0; i < SEATS; i++) { const [x, z] = seat(i), s = Math.sign(x), mine = i === FREE_SEAT, q = mine ? 0.78 : 1; if (mine) k.bbox('cloth_red', x, 0.050, z, 0.48, 0.055, 0.48, 0.024, { ry: 4 }); else k.bbox('cloth_indigo', x, 0.046, z, 0.50, 0.045, 0.50, 0.020, { ry: r.r(-4, 4), tint: [1.3, 1.2, 1.1] });
    k.at(chain(T(0, H, z), RY(s > 0 ? 90 : -90)), () => { // delante del comensal: -z local es el centro de la mesa, x es a lo largo
      k.lathe(mine ? 'paint_yellow' : 'cloth_white', -0.13, 0, 0.27, [[0.001, 0.003], [0.030 * q, 0], [0.032 * q, 0.010], [0.060 * q, 0.046], [0.064 * q, 0.058], [0.059 * q, 0.058], [0.052 * q, 0.044]], 18, { tint: mine ? [1, 0.9, 0.7] : [0.74, 0.82, 0.94] }); k.sphere('cloth_white', -0.13, 0.045 * q, 0.27, 0.052 * q, 12, { sy: 0.62 });
      k.lathe('paint_red', 0.13, 0, 0.27, [[0.001, 0.003], [0.030 * q, 0], [0.032 * q, 0.012], [0.056 * q, 0.040], [0.060 * q, 0.062], [0.055 * q, 0.062], [0.050 * q, 0.044], [0.001, 0.044]], 18, { tint: [0.42, 0.20, 0.18] });
      k.bbox('paint_cream', 0, 0.008, 0.155, 0.235 * q, 0.014, 0.105, 0.005, { tint: [0.50, 0.58, 0.60] }); k.sphere('steel', -0.01, 0.028, 0.155, 0.075 * q, 14, { sy: 0.26, sz: 0.40, tint: [0.62, 0.60, 0.56] }); k.quad('steel', [0.055 * q, 0.030, 0.155], [0.098 * q, 0.030, 0.128], [0.088 * q, 0.030, 0.155], [0.098 * q, 0.030, 0.182], { tint: [0.5, 0.48, 0.45] });
      for (const e of [0, 0.011]) k.tube(mine ? 'paint_red' : 'wood_dark', [[-0.10 * q, 0.012, 0.345 + e], [0.11 * q, 0.012, 0.343 + e * 0.6]], [0.0038, 0.0022], 5); k.lathe('glass', 0.205, 0, 0.19, [[0.001, 0.004], [0.026, 0], [0.031, 0.085], [0.029, 0.085], [0.024, 0.006]], 14); }); }
  // En el centro: velas, sandía cortada, botellas y una olla
  for (const z of CANDLES) candle(k, 0, H + 0.003, z, 0.10 + 0.03 * vnoise(z, 2));
  for (const z of [-2.35, 1.15]) { k.lathe('paint_cream', 0, H + 0.003, z, [[0.001, 0.004], [0.085, 0], [0.145, 0.016], [0.147, 0.020], [0.085, 0.006]], 24, { tint: [0.58, 0.66, 0.74] }); pile(4, (i) => k.at(chain(T(-0.066 + i * 0.044, H + 0.012, z), RZ(-10 + i * 6)), () => { const P = Array.from({ length: 9 }, (_, j) => { const a = Math.PI * j / 8; return [0, 0.086 * Math.sin(a), Math.cos(a) * 0.088]; }); k.tube('paint_green', P, 0.0065, 6, { tint: [0.35, 0.62, 0.34] }); for (const e of [-0.009, 0.009]) for (let j = 0; j < 8; j++) { const a = [e, 0.002, 0], b = [e, P[j][1], P[j][2]], c = [e, P[j + 1][1], P[j + 1][2]]; if (e > 0) k.quad('paint_red', a, c, b, b, { tint: [1.1, 0.5, 0.42] }); else k.quad('paint_red', a, b, c, c, { tint: [1.1, 0.5, 0.42] }); } })); }
  for (const [x, z] of [[0.05, -1.18], [-0.06, -1.32], [0.05, 2.28], [-0.05, 0.02]]) k.lathe('cloth_white', x, H + 0.003, z, [[0.001, 0], [0.034, 0], [0.040, 0.030], [0.036, 0.085], [0.014, 0.120], [0.013, 0.140], [0.021, 0.156], [0.015, 0.156], [0.010, 0.140]], 18, { tint: [0.62, 0.70, 0.80] });
};
// Las llamas van aparte: se apagan todas a la vez.
export const tableFlames = (k) => { for (const z of CANDLES) { const h = 0.10 + 0.03 * vnoise(z, 2), y = H + 0.036 + h; k.lathe('glow_warm', 0, y, z, [[0.001, 0], [0.0060, 0.008], [0.0068, 0.016], [0.0040, 0.032], [0.0008, 0.050]], 8); } };
export const FLAMES = CANDLES.map((z) => [0, H + 0.20, z]);
// El atado de velas que te llevas
export const candleBox = (k) => { for (const [x, y] of [[-0.030, 0.012], [0, 0.012], [0.030, 0.012], [-0.015, 0.037], [0.015, 0.037], [0, 0.062]]) k.at(chain(T(x, y, -0.085), RX(90)), () => { k.lathe('cloth_white', 0, 0, 0, [[0.001, 0], [0.0125, 0], [0.0145, 0.165], [0.004, 0.167], [0.001, 0.166]], 12, { tint: [1, 0.95, 0.84] }); k.tube('paint_black', [[0, 0.165, 0], [0.001, 0.178, 0]], 0.0012, 4); }); for (const z of [-0.04, 0.04]) k.tube('rope', [[-0.046, 0.002, z], [-0.050, 0.020, z], [-0.020, 0.064, z], [0, 0.078, z], [0.020, 0.064, z], [0.050, 0.020, z], [0.046, 0.002, z], [-0.046, 0.002, z]], 0.0028, 5); };
// Calzado a la puerta de cada casa: dos pares de sandalias y unos zapatos, con la punta hacia +z.
export const shoes = (k) => { for (const [x, m, t, q] of [[-0.34, 'wood', [0.9, 0.72, 0.5], 1], [0, 'wood', [0.55, 0.36, 0.26], 0.86], [0.33, 'paint_black', [0.5, 0.46, 0.44], 0]]) for (const s of [-1, 1]) k.at(chain(T(x + s * 0.060, 0, s * 0.006), RY(s * 3)), () => { if (!q) { k.bbox(m, 0, 0.012, 0, 0.088, 0.024, 0.255, 0.010, { tint: t }); k.bbox(m, 0, 0.045, -0.055, 0.080, 0.062, 0.135, 0.026, { tint: t }); k.sphere(m, 0, 0.032, 0.070, 0.046, 12, { sy: 0.70, sz: 1.2, tint: t }); return; } k.bbox(m, 0, 0.042 * q, 0, 0.092 * q, 0.018, 0.225 * q, 0.006, { tint: t }); for (const z of [-0.055, 0.045]) k.box(m, 0, 0.017 * q, z * q, 0.088 * q, 0.034 * q, 0.018, { tint: t.map((v) => v * 0.8) }); for (const e of [-1, 1]) k.tube('cloth_red', [[0, 0.050 * q, 0.062 * q], [e * 0.022, 0.078 * q, 0.030 * q], [e * 0.040, 0.050 * q, -0.030 * q]], 0.0062, 6, { tint: q === 1 ? [0.3, 0.3, 0.6] : [1, 1, 1] }); }); };

// Portilla del bambú: dos hojas de caña y travesaños, el letrero y la repisa con los cabos que dejaron otros. Ancho w, cerrada, mira a -z.
export const wicket = (k) => {
  const w = 2.42, h = 1.62; for (const s of [-1, 1]) { k.tube('bamboo', [[s * w / 2, 0, 0], [s * w / 2, h + 0.10, 0]], 0.042, 10, { tint: [0.95, 0.86, 0.62] }); k.tube('bamboo', [[s * 0.028, 0.06, 0], [s * 0.028, h, 0]], 0.026, 8, { tint: [0.90, 0.82, 0.58] }); }
  for (const y of [0.30, 0.86, 1.44]) k.tube('bamboo', [[-w / 2, y, 0.030], [w / 2, y, 0.030]], 0.021, 8, { tint: [0.82, 0.72, 0.50] }); pile(20, (i) => { const x = -w / 2 + 0.09 + i * (w - 0.18) / 19, y = h - 0.03 + 0.05 * vnoise(i * 1.7, 4); if (Math.abs(x) < 0.06) return; k.tube('bamboo', [[x, 0.05, -0.006], [x + 0.004 * Math.sin(i), y, -0.006]], 0.017, 7, { tint: [0.92 + 0.12 * vnoise(i, 1), 0.84, 0.56] }); }); for (const y of [0.30, 0.86, 1.44]) for (const x of [-0.95, -0.50, 0.50, 0.95]) k.tube('rope', [[x - 0.028, y - 0.026, -0.022], [x + 0.028, y + 0.026, -0.024], [x + 0.030, y + 0.022, 0.050], [x - 0.030, y - 0.022, 0.052], [x - 0.028, y - 0.026, -0.022]], 0.0055, 5);
  k.at(chain(T(0, 1.13, -0.052), RY(180), RZ(-2)), () => { k.bbox('wood', 0, 0, 0, 0.94, 0.30, 0.022, 0.006, { grain: 'x', tint: [0.52, 0.40, 0.30] }); centred(k, 'cloth_white', 'あかりのないもの', 0.018, 0.088, { bend: () => 0.0135 }); centred(k, 'cloth_white', 'いるな', -0.112, 0.098, { bend: () => 0.0135 }); });
  k.bbox('wood_dark', 0.72, 0.92, -0.10, 0.46, 0.022, 0.15, 0.005); for (const e of [-0.17, 0.17]) k.bbox('wood_dark', 0.72 + e, 0.865, -0.065, 0.022, 0.09, 0.085, 0.004); for (const [x, q] of [[0.56, 0.030], [0.67, 0.014], [0.77, 0.042], [0.87, 0.008]]) { k.lathe('cloth_white', x, 0.931, -0.10, [[0.001, 0], [0.026, 0], [0.019, 0.005], [0.013, 0.008], [0.0125, q], [0.006, q - 0.004], [0.001, q - 0.005]], 11, { tint: [0.92, 0.86, 0.72] }); k.tube('paint_black', [[x, 0.931 + q - 0.006, -0.10], [x + 0.002, 0.931 + q + 0.005, -0.10]], 0.0013, 4); } k.lathe('glow_warm', 0.77, 0.973, -0.10, [[0.001, 0], [0.0045, 0.006], [0.0050, 0.012], [0.0028, 0.022], [0.0006, 0.032]], 8); // el último cabo, a punto de acabarse
};
