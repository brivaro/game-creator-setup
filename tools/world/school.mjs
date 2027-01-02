// La escuela del puerto por detrás: pasillo, sala de música y patio, y las piezas que se mueven allí.
// Todo en coordenadas de la escuela: y = 0 es la calle, +z mira al camino y -z al monte.
import { T, RX, RY, RZ, S, chain, rng } from './lib.mjs';
import { kawara, pot, crayon, stoneWall, EMBLEM } from './kit.mjs';
import { write, widthOf } from './glyphs.mjs';
import * as C from './clutter.mjs';

const F = 0.32; // suelo de la escuela (SCHOOL_FLOOR)
const WD = 'wood_dark';
/** Medidas que comparten la sala, su lógica y sus pruebas. */
export const MUSIC = {
  x0: 1.6, x1: 8, z0: -11, z1: -5.3, door: 2.7,
  piano: [5.4, -10.92], lid: [5.4, F + 0.752, -10.49], harmonica: [6.10, F + 0.805, -10.42],
  board: [1.72, F + 1.55, -8.4], metro: [7.35, -5.66], portraits: [4.25, 4.93, 5.61, 6.29, 6.97], portraitY: F + 2.03,
};
/** Sitio de cada una de las cuatro notas de la pizarra, de izquierda a derecha. */
export const NOTE_SLOTS = [-0.66, -0.22, 0.22, 0.66].map((x) => [MUSIC.board[0] + 0.035, MUSIC.board[1] + 0.27, MUSIC.board[2] - x]);
export const GATE = [-8, -7.7]; // cancela del patio al callejón (x, z)
const KINDS = ['wave', 'flower', 'leaf', 'sun']; // el mismo orden que las campanillas

// --- Auxiliares
const flat = (k, mat, pts, z, tint) => { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; k.tri(mat, [c[0], c[1], z], [a[0], a[1], z], [b[0], b[1], z], { tint }); } };
const oval = (x, y, rx, ry, n = 16, a0 = 0, a1 = 6.2832) => Array.from({ length: a1 - a0 > 6 ? n : n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
const line = (k, mat, pts, z, w, tint) => k.tube(mat, pts.map(([x, y]) => [x, y, z]), w, 5, { tint });
const ball = (k, mat, x, y, z, sx, sy, sz, tint, n = 14) => k.at(chain(T(x, y, z), S(sx, sy, sz)), () => k.sphere(mat, 0, 0, 0, 1, n, { tint }));
const slab = (k, mat, x0, x1, y0, y1, z0, z1, o = {}) => k.box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, o);
// Valla de tablas de a a b, con postes, albardilla y su colisión.
function fence(k, a, b, h = 1.8, seed = 3) {
  const r = rng(seed), W = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(W / 0.16));
  k.at(chain(T((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), RY(Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 57.2958)), () => {
    for (let i = 0; i < n; i++) { const t = r.r(0.82, 1.06), y = h + r.r(-0.025, 0.015); k.bbox('wood_grey', -W / 2 + (i + 0.5) * W / n, y / 2 - 0.04, r.r(-0.004, 0.004), W / n - 0.014, y + 0.06, 0.028, 0.006, { tint: [t, t * 0.96, t * 0.9], grain: 'y' }); }
    for (const y of [0.32, h - 0.28]) k.box(WD, 0, y, -0.028, W, 0.09, 0.04);
    for (let i = 0, m = Math.max(1, Math.round(W / 1.8)); i <= m; i++) k.bbox(WD, -W / 2 + i * W / m, h / 2, -0.065, 0.09, h + 0.14, 0.09, 0.012);
    k.bbox(WD, 0, h + 0.04, -0.015, W + 0.04, 0.05, 0.13, 0.012); k.solid('muro', 0, h / 2, 0, W, h, 0.1);
  });
}

// ---------------------------------------------------------------- Piezas que se mueven (modelos sueltos)
/** Tapa del teclado, con el origen en la bisagra y levantada; cerrada gira 100 grados hacia delante. */
export const pianoLid = (k) => k.at(RX(-100), () => {
  k.bbox(WD, 0, 0.009, 0.093, 1.33, 0.018, 0.186, 0.006, { tint: [0.60, 0.46, 0.42] }); k.bbox(WD, 0, 0.0, 0.180, 1.31, 0.026, 0.016, 0.004, { tint: [0.52, 0.40, 0.36] });
  k.tube('brass', [[-0.64, 0.006, 0.004], [0.64, 0.006, 0.004]], 0.006, 6); k.lathe('brass', 0, 0.017, 0.15, [[0.012, 0], [0.010, 0.003], [0.001, 0.004]], 10);
});
/** Varilla del metrónomo, con el origen en su eje. */
export const metroArm = (k) => { k.tube('brass', [[0, -0.012, 0], [0, 0.185, 0]], 0.0035, 6); k.bbox('brass', 0, 0.118, 0, 0.030, 0.026, 0.012, 0.004); k.sphere('steel_dark', 0, 0, 0, 0.009, 8); };
/** Hoja de la cancela del patio, centrada y apoyada en el suelo. */
export const schoolGate = (k) => {
  for (let i = 0; i < 8; i++) { const t = 0.84 + (i * 37 % 5) * 0.045; k.bbox('wood_grey', -0.525 + i * 0.15, 0.93 + (i % 3) * 0.008, 0, 0.138, 1.76, 0.03, 0.006, { tint: [t, t * 0.95, t * 0.9], grain: 'y' }); }
  for (const y of [0.34, 1.50]) k.bbox(WD, 0, y, -0.028, 1.18, 0.10, 0.03, 0.006);
  k.box(WD, 0, 0.92, -0.027, 0.08, 1.52, 0.028, { rz: 43 }); for (const y of [0.34, 1.50]) k.bbox('steel_dark', 0.46, y, 0.019, 0.24, 0.045, 0.008, 0.002);
  k.bbox('rust', -0.47, 1.05, 0.028, 0.20, 0.04, 0.024, 0.006); k.tube('rust', [[-0.53, 1.05, 0.045], [-0.53, 1.10, 0.05]], 0.009, 6);
};
/** Uno de los cuatro dibujos de la canción, en tiza de su color. */
export const chalkNote = (k, i) => { const [mat, shapes] = EMBLEM[KINDS[i]]; for (const P of shapes) k.tube(mat, [...P, P[0]].map(([x, y]) => [x * 2.3, y * 2.3, 0]), 0.0075, 5, { tint: [1.5, 1.5, 1.5] }); };

const SKIN = [1.02, 0.80, 0.66];
// Cinco compositores que no han existido: color de pelo, peinado y lo que llevan en la cara.
const FACES = [
  { hair: 'steel_white', style: 'wild', coat: 'paint_black', bg: [0.34, 0.26, 0.17] },
  { hair: 'paint_black', style: 'bald', coat: 'velvet', bg: [0.22, 0.28, 0.20], beard: true },
  { hair: 'steel_white', style: 'wig', coat: 'paint_red', bg: [0.20, 0.22, 0.30] },
  { hair: 'wood_dark', style: 'parted', coat: 'paint_black', bg: [0.36, 0.30, 0.22], glasses: true, moustache: true },
  { hair: 'paint_black', style: 'long', coat: 'cloth_indigo', bg: [0.30, 0.18, 0.15], moustache: true },
];
/** Retrato colgado, con el origen en el canto de abajo: el cuadro entero se inclina sobre ese canto. */
export function portrait(k, i) {
  const o = FACES[i], W = 0.58, H = 0.76;
  flat(k, 'paper', [[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], 0.014, o.bg); slab(k, WD, -W / 2, W / 2, 0, H, 0, 0.012);
  for (const [x, y, sx, sy] of [[0, 0.025, W + 0.03, 0.055], [0, H - 0.025, W + 0.03, 0.055], [-W / 2 + 0.018, H / 2, 0.05, H - 0.05], [W / 2 - 0.018, H / 2, 0.05, H - 0.05]]) k.bbox(WD, x, y, 0.028, sx, sy, 0.032, 0.012, { tint: [1.25, 0.95, 0.62] });
  for (const [x, y, sx, sy] of [[0, 0.056, W - 0.07, 0.007], [0, H - 0.056, W - 0.07, 0.007], [-W / 2 + 0.046, H / 2, 0.007, H - 0.11], [W / 2 - 0.046, H / 2, 0.007, H - 0.11]]) k.box('brass', x, y, 0.036, sx, sy, 0.012);
  // Hombros, cuello de camisa y cabeza
  flat(k, o.coat === 'cloth_indigo' ? 'paint_blue' : o.coat, [[-0.22, 0.05], [0.22, 0.05], [0.21, 0.17], [0.15, 0.25], [0.06, 0.29], [-0.06, 0.29], [-0.15, 0.25], [-0.21, 0.17]], 0.018, [0.55, 0.52, 0.52]);
  flat(k, 'paper', [[-0.07, 0.30], [0, 0.17], [0.07, 0.30], [0, 0.33]], 0.020, [1.15, 1.12, 1.05]); flat(k, o.coat === 'paint_red' ? 'steel_white' : 'paint_black', [[-0.015, 0.29], [0.015, 0.29], [0.026, 0.19], [0, 0.15], [-0.026, 0.19]], 0.022);
  ball(k, 'paper', 0, 0.33, 0.018, 0.046, 0.06, 0.016, SKIN.map((v) => v * 0.85));
  const hair = (x, y, sx, sy, sz = 0.022, z = 0.02) => ball(k, o.hair, x, y, z, sx, sy, sz, o.hair === 'paint_black' ? [1.6, 1.5, 1.4] : [0.92, 0.9, 0.86]);
  if (o.style === 'wild') for (const [x, y, s] of [[-0.10, 0.55, 0.06], [-0.05, 0.60, 0.065], [0.03, 0.61, 0.06], [0.09, 0.56, 0.065], [-0.125, 0.48, 0.045], [0.125, 0.48, 0.05]]) hair(x, y, s, s * 0.85);
  if (o.style === 'long') { hair(0, 0.545, 0.125, 0.085); for (const s of [-1, 1]) hair(s * 0.105, 0.43, 0.042, 0.13); }
  if (o.style === 'wig') { hair(0, 0.565, 0.115, 0.07); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) hair(s * (0.108 + j * 0.008), 0.50 - j * 0.058, 0.04, 0.032, 0.026, 0.022); }
  if (o.style === 'bald') for (const s of [-1, 1]) hair(s * 0.10, 0.455, 0.032, 0.062);
  if (o.style === 'parted') { hair(0.02, 0.55, 0.108, 0.062, 0.03); hair(-0.075, 0.53, 0.05, 0.05, 0.028); }
  ball(k, 'paper', 0, 0.44, 0.022, 0.102, 0.128, 0.024, SKIN, 22);
  for (const s of [-1, 1]) { ball(k, 'paper', s * 0.104, 0.44, 0.022, 0.016, 0.027, 0.012, SKIN.map((v) => v * 0.88), 8); flat(k, 'paper', oval(s * 0.043, 0.468, 0.028, 0.017), 0.0475, [1.18, 1.16, 1.08]); line(k, o.hair, [[s * 0.072, 0.492], [s * 0.045, 0.503], [s * 0.015, 0.494]], 0.048, 0.0042); }
  line(k, 'paper', [[0, 0.478], [0.003, 0.43], [-0.006, 0.413], [0.012, 0.408]], 0.048, 0.0055, SKIN.map((v) => v * 0.70));
  line(k, 'paint_red', [[-0.028, 0.372], [0, 0.375], [0.028, 0.372]], 0.046, 0.004, [0.55, 0.4, 0.4]);
  if (o.moustache) line(k, o.hair, [[-0.048, 0.372], [-0.02, 0.392], [0, 0.386], [0.02, 0.392], [0.048, 0.372]], 0.049, 0.0095);
  if (o.beard) { ball(k, o.hair, 0, 0.335, 0.032, 0.082, 0.062, 0.018, [1.7, 1.6, 1.5]); line(k, 'paint_red', [[-0.022, 0.372], [0.022, 0.372]], 0.052, 0.004, [0.5, 0.35, 0.35]); }
  if (o.glasses) { for (const s of [-1, 1]) line(k, 'brass', [...oval(s * 0.045, 0.466, 0.036, 0.028, 18), [s * 0.045 + 0.036, 0.466]], 0.056, 0.0028); line(k, 'brass', [[-0.01, 0.474], [0.01, 0.474]], 0.056, 0.0028); }
  k.bbox('brass', 0, 0.092, 0.03, 0.20, 0.042, 0.008, 0.002); const r = rng(40 + i); for (let x = -0.075; x < 0.07; x += 0.026) line(k, 'paint_black', [[x, 0.084 + r.r(0, 0.006)], [x + r.r(0.006, 0.016), 0.095 + r.r(-0.006, 0.006)], [x + 0.018, 0.088]], 0.036, 0.0018);
  for (const s of [-1, 1]) k.tube('rope', [[s * 0.2, H - 0.01, 0.016], [0, H + 0.10, 0.004]], 0.0035, 4);
}
/** Pupilas y párpados de los retratos: al bajar, el párpado cae con ellas. */
export function portraitEyes(k) {
  for (const s of [-1, 1]) { flat(k, 'paint_black', oval(s * 0.043, 0.466, 0.0105, 0.012, 12), 0.0495); flat(k, 'paper', oval(s * 0.043, 0.4785, 0.030, 0.013, 10, 0, Math.PI), 0.051, SKIN.map((v) => v * 0.86)); line(k, 'wood_dark', oval(s * 0.043, 0.4785, 0.029, 0.004, 8, 0, Math.PI), 0.052, 0.0024); flat(k, 'paper', oval(s * 0.046, 0.4695, 0.0028, 0.0028, 6), 0.0505, [1.3, 1.3, 1.3]); }
}

// ---------------------------------------------------------------- Lo que no se mueve
// Piano vertical de escuela con la espalda contra la pared (origen en el suelo, frente a +z). Una tecla blanca está hundida.
function piano(k) {
  const m = WD, t = { tint: [0.60, 0.46, 0.42] }, d = { tint: [0.44, 0.34, 0.31] };
  for (const s of [-1, 1]) { k.bbox(m, s * 0.715, 0.64, 0.18, 0.07, 1.28, 0.36, 0.012, t); k.bbox(m, s * 0.715, 0.40, 0.46, 0.07, 0.80, 0.24, 0.012, t); k.bbox(m, s * 0.715, 0.035, 0.52, 0.09, 0.07, 0.18, 0.01, d); k.bbox(m, s * 0.66, 0.33, 0.57, 0.06, 0.66, 0.06, 0.012, t); }
  k.box(m, 0, 0.66, 0.02, 1.38, 1.20, 0.03, d); k.bbox(m, 0, 1.295, 0.19, 1.54, 0.035, 0.42, 0.01, t);
  k.bbox(m, 0, 1.01, 0.34, 1.37, 0.52, 0.03, 0.006, t); for (const s of [-1, 1]) k.bbox(m, s * 0.34, 1.02, 0.36, 0.56, 0.36, 0.012, 0.004, d);
  k.bbox(m, 0, 0.35, 0.31, 1.37, 0.54, 0.03, 0.006, t); k.bbox(m, 0, 0.36, 0.33, 1.08, 0.38, 0.012, 0.004, d);
  k.bbox(m, 0, 0.665, 0.47, 1.36, 0.07, 0.30, 0.008, t); k.bbox(m, 0, 0.715, 0.605, 1.36, 0.05, 0.03, 0.008, t);
  k.box('velvet', 0, 0.741, 0.428, 1.26, 0.012, 0.022, { tint: [1.2, 0.4, 0.4] });
  const N = 44, w = 1.26 / N, DOWN = 19;
  for (let i = 0; i < N; i++) { const x = -0.63 + (i + 0.5) * w, dn = i === DOWN; k.bbox('steel_white', x, dn ? 0.708 : 0.725, 0.513, w - 0.0022, 0.022, 0.15, 0.0028, { tint: dn ? [0.62, 0.55, 0.40] : [1.04, 1.0, 0.86], ...(dn ? { rx: 7 } : {}) }); if ([0, 1, 3, 4, 5].includes(i % 7) && i < N - 1) k.bbox('paint_black', x + w / 2, 0.742, 0.48, w * 0.56, 0.022, 0.088, 0.003); }
  for (const x of [-0.10, 0.02, 0.14]) { k.bbox('brass', x, 0.07, 0.40, 0.045, 0.016, 0.12, 0.006); k.box(m, x, 0.07, 0.33, 0.09, 0.07, 0.03, d); }
  // Atril con una partitura abierta y, encima, una foto del curso boca abajo y un florero seco
  k.box(m, 0, 0.90, 0.385, 0.80, 0.022, 0.06, t); k.at(chain(T(0, 1.055, 0.372), RX(-7)), () => { for (const s of [-1, 1]) { k.box('paper', s * 0.155, 0, 0, 0.30, 0.28, 0.004, { ry: s * -3, tint: [1.02, 0.97, 0.84] }); for (let j = 0; j < 4; j++) for (let l = 0; l < 5; l += 2) k.box('paint_black', s * 0.155, 0.09 - j * 0.062 + l * 0.006, 0.006, 0.25, 0.0016, 0.001); for (let j = 0; j < 14; j++) k.box('paint_black', s * 0.155 - 0.11 + (j % 7) * 0.035, 0.092 - Math.floor(j / 7) * 0.062 - (j * 5 % 3) * 0.008, 0.007, 0.011, 0.009, 0.001); } });
  k.bbox('wood', -0.42, 1.322, 0.18, 0.24, 0.018, 0.18, 0.004, { ry: 14 }); k.lathe('terra', 0.48, 1.31, 0.16, [[0.045, 0], [0.065, 0.06], [0.03, 0.14], [0.042, 0.17]], 14);
  for (const [a, b] of [[-0.09, 0.02], [0.07, -0.03], [0.02, 0.08]]) { k.tube('rope', [[0.48, 1.46, 0.16], [0.48 + a * 0.5, 1.60, 0.16 + b * 0.5], [0.48 + a, 1.65 - Math.abs(a), 0.16 + b]], 0.004, 4); k.sphere('wood', 0.48 + a, 1.65 - Math.abs(a), 0.16 + b, 0.022, 7, { tint: [1.3, 0.9, 0.5], sy: 0.6 }); }
  k.solid('muro', 0, 0.66, 0.31, 1.52, 1.32, 0.64);
}
const stool = (k) => { for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; k.tube(WD, [[Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], [Math.cos(a) * 0.05, 0.24, Math.sin(a) * 0.05]], [0.026, 0.02], 8); } k.cyl(WD, 0, 0.20, 0, 0.045, 0.045, 0.14, 12); k.cyl('steel_dark', 0, 0.33, 0, 0.018, 0.018, 0.12, 8); k.lathe('steel_dark', 0, 0.428, 0, [[0.018, 0], [0.10, 0.012], [0.001, 0.014]], 22); k.lathe(WD, 0, 0.44, 0, [[0.10, 0], [0.175, 0.012], [0.18, 0.04], [0.165, 0.05]], 22); k.lathe('velvet', 0, 0.482, 0, [[0.162, 0], [0.15, 0.028], [0.09, 0.042], [0.001, 0.045]], 22, { tint: [1.1, 0.5, 0.45] }); k.solid('muro', 0, 0.27, 0, 0.34, 0.54, 0.34); };
const stand = (k, r) => { for (let i = 0; i < 3; i++) { const a = i * 2.094; k.tube('steel_dark', [[Math.cos(a) * 0.22, 0.008, Math.sin(a) * 0.22], [0, 0.22, 0]], 0.009, 6); } k.tube('steel_dark', [[0, 0.16, 0], [0, 1.135, 0]], 0.010, 7); k.at(chain(T(0, 1.14, 0), RX(-22)), () => { k.bbox('steel_dark', 0, 0, 0, 0.44, 0.28, 0.01, 0.003); k.box('steel_dark', 0, -0.15, 0.022, 0.46, 0.014, 0.04); if (r() < 0.8) { k.box('paper', 0, 0.005, 0.009, 0.30, 0.25, 0.003, { rz: r.r(-3, 3), tint: [1, 0.95, 0.82] }); for (let j = 0; j < 4; j++) k.box('paint_black', 0, 0.08 - j * 0.052, 0.012, 0.24, 0.005, 0.001); } }); k.solid('muro', 0, 0.6, 0, 0.16, 1.2, 0.16); };
// Cortina de terciopelo plegada, en el plano x = 0 entre z0 y z1, vista desde -x.
function curtain(k, z0, z1, y0, y1) {
  const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 0.07)), at = (i) => [(i % 2 ? -0.045 : 0.03), z0 + (z1 - z0) * i / n];
  for (let i = 0; i < n; i++) { const [xa, za] = at(i), [xb, zb] = at(i + 1), fl = (i % 3) * 0.012, tint = [1.5, 0.42, 0.40].map((v) => v * (i % 2 ? 1.15 : 0.82)); k.quad('velvet', [xa - fl, y0, za], [xb - fl, y0, zb], [xb, y1, zb], [xa, y1, za], { tint }); k.quad('velvet', [xb - fl, y0, zb], [xa - fl, y0, za], [xa, y1, za], [xb, y1, zb], { tint }); }
}
// Zapatilla de escuela (uwabaki): lona blanca, puntera y cinta de goma roja.
export const uwabaki = (k) => { k.bbox('paint_cream', 0, 0.011, 0, 0.082, 0.022, 0.20, 0.010); ball(k, 'steel_white', 0, 0.030, 0.035, 0.042, 0.030, 0.064); ball(k, 'paint_red', 0, 0.025, 0.080, 0.040, 0.024, 0.026); ball(k, 'steel_white', 0, 0.030, -0.058, 0.040, 0.028, 0.042); ball(k, 'dark', 0, 0.052, -0.040, 0.026, 0.008, 0.042); k.box('paint_red', 0, 0.060, 0.012, 0.074, 0.007, 0.018); };
// Maceta azul de curso con tres cañas y su etiqueta; viva es la única regada.
function asagao(k, r, alive) {
  k.bbox('paint_blue', 0, 0.085, 0, 0.19, 0.15, 0.19, 0.02, { tint: [0.9, 1, 1.1] }); k.bbox('paint_blue', 0, 0.163, 0, 0.215, 0.022, 0.215, 0.006); k.box('soil', 0, 0.182, 0, 0.17, 0.012, 0.17, { tint: alive ? [0.35, 0.27, 0.22] : [1.35, 1.2, 1] });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.tube('bamboo', [[Math.cos(a) * 0.07, 0.16, Math.sin(a) * 0.07], [Math.cos(a) * 0.05, 0.72, Math.sin(a) * 0.05]], 0.006, 5); }
  for (const y of [0.34, 0.54, 0.70]) k.tube('paint_blue', Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.5236) * 0.062, y, Math.sin(i * 0.5236) * 0.062]), 0.0035, 4);
  k.tube(alive ? 'leaf_plain' : 'rope', Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = t * 13; return [Math.cos(a) * 0.060, 0.18 + t * (alive ? 0.52 : 0.30), Math.sin(a) * 0.060]; }), 0.0045, 4, { tint: alive ? [0.8, 1, 0.7] : [0.8, 0.6, 0.4] });
  for (let i = 0; i < (alive ? 22 : 7); i++) { const q = r.r(0.04, 0.96), a = q * 13, y = 0.18 + q * (alive ? 0.52 : 0.30), s = r.r(0.025, 0.045), c = [Math.cos(a) * 0.060, y, Math.sin(a) * 0.060], u = [-Math.sin(a) * s, 0, Math.cos(a) * s], o = [Math.cos(a) * s, -s * 0.5, Math.sin(a) * s]; k.quad('leaf_plain', [c[0] - u[0], c[1], c[2] - u[2]], [c[0] + o[0], c[1] + o[1], c[2] + o[2]], [c[0] + u[0], c[1], c[2] + u[2]], [c[0], c[1] + s * 0.7, c[2]], { tint: alive ? [0.8, 1.05, 0.7] : [1.6, 0.95, 0.45] }); }
  if (alive) for (const q of [0.96, 0.82, 0.56, 0.44]) { const a = q * 13, y = 0.18 + q * 0.52; k.tube('leaf_plain', [[Math.cos(a) * 0.060, y - 0.006, Math.sin(a) * 0.060], [Math.cos(a) * 0.078, y - 0.006, Math.sin(a) * 0.078]], 0.004, 4); k.at(chain(T(Math.cos(a) * 0.095, y, Math.sin(a) * 0.095), RY(90 - a * 57.3), RX(72)), () => { k.lathe('petal', 0, -0.02, 0, [[0.005, 0], [0.012, 0.02], [0.040, 0.034]], 10, { tint: [0.14, 0.20, 1.15] }); k.sphere('paint_cream', 0, 0.002, 0, 0.007, 6); }); }
  k.tube('bamboo', [[0.075, 0.16, 0.085], [0.08, 0.30, 0.098]], 0.004, 4); k.at(chain(T(0.082, 0.285, 0.108), RX(-8)), () => { k.box('paper', 0, 0, 0, 0.055, 0.10, 0.004); for (let i = 0; i < 2; i++) line(k, 'paint_black', [[-0.012, 0.025 - i * 0.04], [0.008, 0.03 - i * 0.04], [-0.004, 0.012 - i * 0.04], [0.012, 0.008 - i * 0.04]], 0.004, 0.0022); });
}
function swing(k) {
  const m = 'paint_blue', t = { tint: [0.75, 0.85, 0.9] };
  for (const x of [-1.25, 1.25]) { for (const s of [-1, 1]) { k.tube(m, [[x, -0.05, s * 0.62], [x, 2.12, 0]], 0.034, 8, t); k.bbox('concrete_old', x, 0.03, s * 0.62, 0.18, 0.08, 0.18, 0.02); } k.tube(m, [[x, 0.72, -0.42], [x, 0.72, 0.42]], 0.022, 6, t); k.solid('muro', x, 0.8, 0, 0.14, 1.6, 1.0); }
  k.tube('rust', [[-1.38, 2.12, 0], [1.38, 2.12, 0]], 0.040, 10);
  for (const [x, ry, dz] of [[-0.55, 0, 0.02], [0.55, 24, 0.16]]) {
    const a = ry * Math.PI / 180;
    for (const e of [-0.19, 0.19]) { const top = [x + e, 2.12, 0], end = [x + e * Math.cos(a), 0.47, dz - e * Math.sin(a)]; k.tube('rust', [top, end], 0.007, 5); k.tube('steel_dark', [[x + e - 0.022, 2.12, 0], [x + e + 0.022, 2.12, 0]], 0.048, 10); for (let i = 1; i < 11; i++) k.sphere('rust', ...[0, 1, 2].map((j) => top[j] + (end[j] - top[j]) * i / 11), 0.012, 5); }
    k.at(chain(T(x, 0, dz), RY(ry)), () => { k.bbox('wood', 0, 0.45, 0, 0.44, 0.035, 0.17, 0.008, { tint: [0.9, 0.7, 0.55] }); k.solid('muro', 0, 0.45, 0, 0.44, 0.1, 0.18); });
  }
}
function hutch(k) {
  const w = 1.3, d = 0.72;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) k.bbox(WD, x, 0.55, z, 0.06, 1.10, 0.06, 0.008);
  k.bbox('wood', 0, 0.30, 0, w + 0.06, 0.04, d + 0.04, 0.008, { tint: [0.85, 0.75, 0.62] }); slab(k, 'wood_grey', -w / 2, w / 2, 0.32, 1.04, -d / 2 - 0.01, -d / 2 + 0.01);
  for (const x of [-w / 2, w / 2]) for (let y = 0.40; y < 1.0; y += 0.09) k.tube('steel_dark', [[x, y, -d / 2], [x, y, d / 2]], 0.0028, 3);
  for (let x = -w / 2 + 0.07; x < w / 2; x += 0.085) { if (x > 0.08) continue; k.tube('steel_dark', [[x, 0.32, d / 2], [x, 1.04, d / 2]], 0.0028, 3); }
  for (let y = 0.40; y < 1.0; y += 0.09) k.tube('steel_dark', [[-w / 2, y, d / 2], [0.08, y, d / 2]], 0.0028, 3);
  k.at(chain(T(0.10, 0.68, d / 2), RY(-112)), () => { for (const y of [-0.34, 0.34]) k.box(WD, 0.25, y, 0, 0.52, 0.035, 0.03); for (const x of [0.02, 0.50]) k.box(WD, x, 0, 0, 0.035, 0.70, 0.03); for (let x = 0.09; x < 0.48; x += 0.085) k.tube('steel_dark', [[x, -0.33, 0], [x, 0.33, 0]], 0.0028, 3); });
  k.at(chain(T(0, 1.18, 0), RX(13)), () => k.bbox('corrugated', 0, 0, 0, w + 0.26, 0.03, d + 0.30, 0.006));
  const r = rng(91); for (let i = 0; i < 90; i++) { const x = r.r(-0.58, 0.55), z = r.r(-0.3, 0.3), a = r.r(0, 3.14); k.tube('tatami', [[x, 0.321 + r.r(0, 0.006), z], [x + Math.cos(a) * 0.12, 0.322 + r.r(0, 0.006), z + Math.sin(a) * 0.12]], 0.003, 3, { tint: [1.5, 1.25, 0.6] }); }
  for (const [x, water] of [[-0.30, true], [0.28, false]]) { k.lathe('terra', x, 0.318, 0.14, [[0.07, 0], [0.095, 0.05], [0.082, 0.052], [0.07, 0.018], [0.001, 0.016]], 16); if (water) k.cyl('water_still', x, 0.337, 0.14, 0.078, 0.078, 0.022, 16); else for (let i = 0; i < 8; i++) k.sphere('paint_green', x + r.r(-0.04, 0.04), 0.352, 0.14 + r.r(-0.04, 0.04), 0.017, 6, { sy: 0.5 }); }
  k.bbox('wood', -0.30, 0.93, d / 2 + 0.012, 0.46, 0.15, 0.024, 0.005); k.at(T(0, 0, d / 2 + 0.026), () => { const x = -0.30 - widthOf('うさき', 0.105) / 2; write(k, 'paint_black', 'うさき', x, 0.878, 0.105); for (const e of [0, 0.014]) line(k, 'paint_black', [[x + 0.303 + e, 0.990], [x + 0.313 + e, 0.968]], 0, 0.0045); }); // き y sus dos puntos
  k.solid('muro', 0, 0.6, 0, w + 0.1, 1.2, d + 0.06);
}
function washStand(k) {
  k.bbox('concrete_old', 0, 0.28, 0, 1.30, 0.56, 0.30, 0.02); slab(k, 'concrete_white', -0.70, 0.70, 0.56, 0.60, -0.24, 0.24);
  for (const [x, y, z, sx, sz] of [[0, 0.65, 0.215, 1.40, 0.05], [0, 0.65, -0.215, 1.40, 0.05], [-0.675, 0.65, 0, 0.05, 0.38], [0.675, 0.65, 0, 0.05, 0.38]]) k.bbox('concrete_white', x, y, z, sx, 0.12, sz, 0.012);
  k.bbox('concrete_white', 0, 0.86, -0.20, 1.40, 0.34, 0.07, 0.012);
  for (const x of [-0.42, 0, 0.42]) { k.tube('brass', [[x, 0.90, -0.17], [x, 0.90, -0.06], [x, 0.84, -0.05]], 0.014, 8); k.box('brass', x, 0.919, -0.11, 0.07, 0.012, 0.014, { ry: x * 40 }); }
  k.sphere('paint_yellow', 0.57, 0.63, 0.06, 0.035, 8, { sy: 0.65 });
  k.solid('muro', 0, 0.45, 0, 1.42, 0.9, 0.5);
}

/** Pasillo, sala de música, patio y callejón de salida. */
export function annex(k) {
  const r = rng(2611), Y = F + 2.66, ZB = -5.3;
  // ---- Zócalo, suelo y colisión del pasillo y de la sala
  slab(k, 'stone_cut', -8.15, 8.15, -0.4, F - 0.004, -5.4, -3.352, { tess: 1.4 }); slab(k, 'stone_cut', 1.45, 8.15, -0.4, F - 0.006, -11.13, -5.402, { tess: 1.4 });
  slab(k, 'wood_floor', -7.93, 7.93, F - 0.002, F + 0.014, -5.24, -3.152, { grain: 'x', tess: 1.0, skip: 'd', tint: [0.66, 0.56, 0.46] }); slab(k, 'wood_floor', 1.66, 7.93, F - 0.002, F + 0.012, -10.94, -5.242, { tess: 1.0, skip: 'd', tint: [0.52, 0.40, 0.34] });
  k.solid('madera_hueca', 0, F - 0.5, -4.3, 16.2, 1, 2.2); k.solid('madera_hueca', 4.8, F - 0.5, -8.25, 6.5, 1, 5.7);
  // ---- Pared al patio: puerta corredera abierta y ventanas (s se mide desde x = 1,6)
  const win = (a, b) => ({ s0: 1.6 - b, s1: 1.6 - a, y0: F + 0.86, y1: F + 2.25, frame: 'wood', fill: 'glass', bars: 4, cross: 0.5, block: true });
  k.wall([1.6, ZB], [-8, ZB], F, Y, 0.14, 'wood_grey', 'stucco', [win(-1.35, 1.15), { s0: 1.6 + 1.75, s1: 1.6 + 3.05, y0: F, y1: F + 2.15, frame: 'wood', door: true }, win(-6.0, -4.4), win(-7.7, -6.4)]);
  k.at(T(-3.68, F, ZB - 0.11), () => { for (const x of [-0.58, 0.58]) k.bbox(WD, x, 1.05, 0, 0.09, 2.08, 0.035, 0.006); for (const y of [0.05, 0.78, 1.45, 2.06]) k.bbox(WD, 0, y, 0, 1.24, 0.09, 0.035, 0.006); k.quad('glass', [-0.55, 0.82, 0], [0.55, 0.82, 0], [0.55, 2.02, 0], [-0.55, 2.02, 0]); slab(k, 'wood_grey', -0.55, 0.55, 0.09, 0.74, -0.008, 0.008); });
  k.bbox('stone_cut', -2.4, 0.07, ZB - 0.36, 1.5, 0.18, 0.54, 0.03); k.solid('adoquin', -2.4, 0.07, ZB - 0.34, 1.5, 0.18, 0.5);
  // Extremos del pasillo, techo y vigas
  k.wall([-8, -3.2], [-8, ZB], F, Y, 0.16, 'stucco', 'wood_grey'); k.wall([8, ZB], [8, -3.2], F, Y, 0.16, 'stucco', 'wood_grey');
  for (const x of [-8, 8]) { const a = [x, Y, -3.28], b = [x, Y, ZB], c = [x, F + 2.94, -3.28]; k.tri('wood_grey', ...(x < 0 ? [a, b, c] : [b, a, c])); }
  slab(k, 'wood', -7.92, 7.92, F + 2.48, F + 2.52, -5.23, -3.28, { grain: 'x', tess: 1.4, tint: [0.72, 0.64, 0.55] }); for (let x = -6.6; x < 7.9; x += 1.65) slab(k, WD, x - 0.05, x + 0.05, F + 2.38, F + 2.482, -5.23, -3.28);
  // Tejadillo: hasta la sala llega a la pared; en el patio vuela medio metro
  for (const [x0, x1, z] of [[-8.3, 1.52, -5.78], [1.52, 8.3, -5.24]]) { const y = (q) => F + 2.92 - (-3.3 - q) * 0.116; const A = [x0, y(z), z], B = [x1, y(z), z], Cc = [x1, y(-3.3), -3.3], D = [x0, y(-3.3), -3.3], dn = (p) => [p[0], p[1] - 0.05, p[2]]; k.quad('corrugated', A, D, Cc, B, { tess: 1.0 }); k.quad(WD, dn(D), dn(A), dn(B), dn(Cc), { tess: 1.6 }); k.rim(WD, [B, A, D, Cc], 0.05, 'abcd'); for (let x = x0 + 0.08; x < x1; x += 0.22) k.tube('corrugated', [[x, y(z) + 0.004, z], [x, y(-3.3) + 0.004, -3.3]], 0.018, 5); slab(k, WD, x0, x1, y(z) - 0.09, y(z) - 0.012, z - 0.012, z + 0.02); }
  // Perchas bajas bajo las ventanas del aula, con lo que se quedó colgado
  for (const [x0, x1] of [[-2.6, 0.1], [1.0, 3.7], [4.6, 7.3]]) { slab(k, 'wood', x0, x1, F + 0.62, F + 0.72, -3.31, -3.275, { grain: 'x' }); for (let i = 0; i < 6; i++) { const x = x0 + 0.2 + i * (x1 - x0 - 0.4) / 5; k.tube('brass', [[x, F + 0.67, -3.31], [x, F + 0.65, -3.37], [x, F + 0.69, -3.385]], 0.008, 5); } }
  k.at(T(-2.40, F + 0.46, -3.40), () => { k.bbox('paint_red', 0, 0, 0, 0.27, 0.30, 0.13, 0.045); k.bbox('paint_red', 0, 0.05, -0.068, 0.275, 0.20, 0.022, 0.01, { tint: [0.8, 0.8, 0.8] }); k.box('brass', 0, -0.05, -0.084, 0.04, 0.03, 0.008); for (const e of [-0.07, 0.07]) k.tube('paint_red', [[e, 0.14, 0.02], [0, 0.22, 0.04]], 0.01, 5); });
  k.at(chain(T(2.58, F + 0.665, -3.40), RX(72)), () => { k.lathe('paint_yellow', 0, 0, 0, [[0.14, 0], [0.095, 0.012], [0.09, 0.07], [0.06, 0.10], [0.001, 0.11]], 20); });
  k.at(T(5.72, F + 0.42, -3.38), () => { k.box('paper', 0, 0.03, 0, 0.22, 0.34, 0.03, { tint: [0.9, 0.95, 1.0] }); for (let i = 0; i < 4; i++) k.box('paint_blue', 0, -0.1 + i * 0.08, -0.0155, 0.225, 0.018, 0.002); k.tube('rope', [[-0.08, 0.2, 0], [0, 0.26, 0], [0.08, 0.2, 0]], 0.005, 4); });
  // Tablas del lado del pasillo, sin cruzar la puerta
  for (let i = 0; i < 6; i++) for (const [x0, x1] of [[-7.92, -6.38], [-4.62, 7.92]]) slab(k, WD, x0, x1, F - 0.22 + i * 0.13 + 0.014, F - 0.22 + i * 0.13 + 0.026, -3.302, -3.28);
  // Fregonas, trapos y cubos colgados al fondo
  k.at(chain(T(7.92, F, -4.3), RY(-90)), () => {
    slab(k, 'wood', -0.85, 0.85, 1.62, 1.72, 0, 0.03, { grain: 'x' });
    for (const x of [-0.62, -0.28]) { k.tube('wood', [[x, 1.66, 0.06], [x + 0.03, 0.34, 0.09]], 0.016, 7); for (let i = 0; i < 16; i++) { const a = i * 0.39; k.tube('rope', [[x + 0.03, 0.34, 0.09], [x + 0.03 + Math.cos(a) * 0.08, 0.14 + (i % 3) * 0.02, 0.09 + Math.sin(a) * 0.05]], 0.011, 4, { tint: [1.25, 1.2, 1.1] }); } }
    for (const [x, c] of [[0.12, [0.9, 0.92, 0.95]], [0.44, [0.8, 0.86, 0.9]]]) { k.tube('brass', [[x, 1.66, 0.02], [x, 1.64, 0.07]], 0.007, 5); k.box('paper', x, 1.45, 0.065, 0.22, 0.36, 0.014, { rz: x * 6 - 2, tint: c }); }
    for (const x of [0.15, 0.62]) { k.lathe('steel_white', x, 0.014, 0.19, [[0.105, 0], [0.135, 0.24], [0.145, 0.25], [0.125, 0.245], [0.10, 0.03], [0.001, 0.025]], 18, { tint: [0.75, 0.8, 0.82] }); k.tube('steel_dark', [[x - 0.13, 0.25, 0.19], [x, 0.31, 0.30], [x + 0.13, 0.25, 0.19]], 0.006, 4); }
  });
  // Dibujos de verano: el tablón del curso y dos que se han despegado
  k.at(T(5.75, F, ZB + 0.07), () => { k.bbox('wood', 0, 1.45, 0.012, 1.9, 0.95, 0.03, 0.008, { tint: [0.9, 0.78, 0.62] }); for (let i = 0; i < 8; i++) { const x = -0.72 + (i % 4) * 0.48 + r.r(-0.04, 0.04), y = 1.67 - Math.floor(i / 4) * 0.44; k.at(chain(T(x, y, 0.034), RZ(r.r(-6, 6))), () => { k.box('paper', 0, 0, 0, 0.36, 0.28, 0.004, { tint: [0.95, 0.94, 0.86] }); k.at(chain(T(0, -0.10, 0.005), S(0.15)), () => crayon(k, ['train', 'hands', 'alone', 'man', 'train', 'man', 'hands', 'man'][i])); k.sphere('paint_red', 0, 0.125, 0.006, 0.009, 6); }); }
    for (const [x, y, a, p] of [[1.38, 1.45, -9, 'man'], [1.52, 0.019, 63, 'train']]) { if (y > 0.5) k.at(chain(T(x, y, 0.014), RZ(a)), () => { k.box('paper', 0, 0, 0, 0.34, 0.27, 0.004); k.at(chain(T(0, -0.095, 0.005), S(0.14)), () => crayon(k, p)); }); else k.box('paper', x, 0.017, 0.22, 0.34, 0.004, 0.27, { ry: a }); } });
  // Letrero de la sala de música y su puerta corredera, retirada a un lado
  k.bbox('wood', MUSIC.door, F + 2.30, ZB + 0.095, 0.62, 0.17, 0.03, 0.006, { tint: [1.1, 1, 0.85] }); k.at(T(0, 0, ZB + 0.113), () => write(k, 'paint_black', '音楽室', MUSIC.door - widthOf('音楽室', 0.12) / 2, F + 2.24, 0.12));
  k.at(T(3.98, F, ZB + 0.12), () => { for (const x of [-0.56, 0.56]) k.bbox(WD, x, 1.04, 0, 0.09, 2.08, 0.035, 0.006); for (const y of [0.05, 1.0, 1.52, 2.05]) k.bbox(WD, 0, y, 0, 1.20, 0.09, 0.035, 0.006); slab(k, 'wood_grey', -0.52, 0.52, 0.09, 0.97, -0.008, 0.008); k.quad('glass', [-0.52, 1.04, 0], [0.52, 1.04, 0], [0.52, 2.01, 0], [-0.52, 2.01, 0]); k.bbox('steel_dark', -0.45, 1.06, 0.025, 0.03, 0.12, 0.012, 0.003); });
  for (const y of [F + 2.17, F + 0.012]) slab(k, WD, 2.05, 4.6, y, y + 0.025, ZB + 0.07, ZB + 0.15);
  for (const x of [-4.4, 1.8]) { k.light(x, F + 2.15, -4.3, [1, 0.80, 0.54], 0.75, 5, { always: true }); k.at(T(x, F + 2.40, -4.3), () => { k.lathe('steel_dark', 0, 0.04, 0, [[0.09, 0], [0.085, 0.03], [0.001, 0.04]], 14, { both: true }); k.sphere('glow_warm', 0, 0.02, 0, 0.055, 10, { sy: 0.7 }); }); }

  // ---- Sala de música
  const H3 = F + 3.0, before = k.tint;
  k.tint = [0.48, 0.44, 0.48]; // penumbra: las cortinas están echadas
  k.wall([1.6, ZB], [8, ZB], F, H3, 0.14, 'wood_grey', 'stucco', [{ s0: 0.5, s1: 1.7, y0: F, y1: F + 2.15, frame: 'wood', door: true }]);
  k.wall([8, ZB], [8, -11], F, H3, 0.14, 'wood_grey', 'stucco', [{ s0: 1.3, s1: 3.9, y0: F + 0.9, y1: F + 2.4, frame: 'wood', fill: 'glass', bars: 4, cross: 0.5, block: true }]);
  k.wall([8, -11], [1.6, -11], F, H3, 0.14, 'wood_grey', 'stucco'); k.wall([1.6, -11], [1.6, ZB], F, H3, 0.14, 'wood_grey', 'stucco');
  slab(k, 'wood', 1.66, 7.93, H3 - 0.02, H3 + 0.03, -10.94, -5.37, { tess: 1.4, tint: [0.58, 0.50, 0.44] }); for (const z of [-6.8, -8.3, -9.8]) slab(k, WD, 1.67, 7.93, H3 - 0.16, H3 - 0.018, z - 0.07, z + 0.07);
  k.at(chain(T(4.8, H3 + 0.04, -8.15), RY(90)), () => kawara(k, 6.4, 7.5, 0, 1.25, 'roof', { gable: 'wood_grey', soffit: 0.04 }));
  // Zócalo de madera por dentro (sin tapar la puerta)
  for (const [x0, x1, z0, z1] of [[3.34, 7.93, -5.392, -5.372], [1.67, 2.06, -5.392, -5.372], [1.67, 7.93, -10.928, -10.908], [1.672, 1.692, -10.9, -5.4], [7.908, 7.928, -10.9, -5.4]]) { slab(k, WD, x0, x1, F + 0.012, F + 0.80, z0, z1, { tint: [0.9, 0.75, 0.66] }); slab(k, 'wood', x0 - 0.008, x1 + 0.008, F + 0.80, F + 0.84, z0 - 0.008, z1 + 0.008); }
  // Cortinas echadas con una rendija, barra y la raya de sol en el suelo
  k.at(T(7.80, 0, 0), () => { curtain(k, -6.25, -7.83, F + 0.16, F + 2.59); curtain(k, -8.04, -9.55, F + 0.16, F + 2.59); k.tube(WD, [[0, F + 2.59, -6.1], [0, F + 2.59, -9.7]], 0.028, 10); for (const z of [-6.15, -9.65]) k.tube('brass', [[0, F + 2.59, z], [0.13, F + 2.59, z]], 0.012, 6); });
  k.tint = [1, 1, 1]; k.quad('glow_warm', [7.905, F + 0.95, -8.06], [7.905, F + 0.95, -7.81], [7.905, F + 2.36, -7.81], [7.905, F + 2.36, -8.06]);
  k.quad('wood_floor', [3.9, F + 0.022, -8.40], [7.74, F + 0.022, -7.87], [7.74, F + 0.022, -8.00], [3.9, F + 0.022, -8.62], { tess: 0.5, tint: [2.1, 1.65, 1.05] }); k.tint = [0.48, 0.44, 0.48];
  k.light(7.35, F + 1.5, -7.93, [1, 0.66, 0.32], 0.9, 4.0, { always: true }); k.light(5.4, F + 2.1, -9.5, [1, 0.72, 0.44], 0.3, 3.0, { always: true }); k.light(5.4, F + 2.35, -6.5, [1, 0.74, 0.5], 0.22, 2.6, { always: true });
  // Piano y taburete
  k.at(T(MUSIC.piano[0], F, MUSIC.piano[1]), () => piano(k)); k.at(chain(T(4.86, F, -9.72), RY(20)), () => stool(k));
  // Atriles, una partitura caída y los clavos de los retratos
  for (const [x, z, a] of [[3.35, -9.35, 38], [6.75, -8.75, -44], [2.95, -7.2, 78]]) k.at(chain(T(x, F, z), RY(a)), () => stand(k, r));
  for (const [x, z] of [[3.7, -8.7], [3.25, -8.25], [5.9, -7.3]]) k.box('paper', x, F + 0.016, z, 0.21, 0.004, 0.29, { ry: r.r(0, 180), tint: [1, 0.95, 0.82] });
  for (const x of MUSIC.portraits) k.sphere('brass', x, MUSIC.portraitY + 0.86, ZB - 0.078, 0.014, 8);
  // Mesita con el metrónomo
  k.at(T(MUSIC.metro[0], F, MUSIC.metro[1]), () => { for (const x of [-0.2, 0.2]) for (const z of [-0.14, 0.14]) k.box(WD, x, 0.34, z, 0.035, 0.68, 0.035); k.bbox('wood', 0, 0.70, 0, 0.48, 0.035, 0.36, 0.008, { tint: [0.9, 0.75, 0.6] }); k.at(chain(T(0, 0.718, -0.02), RY(45)), () => k.lathe('wood', 0, 0, 0, [[0.095, 0], [0.095, 0.018], [0.082, 0.022], [0.030, 0.215], [0.001, 0.235]], 4, { tint: [0.8, 0.55, 0.4] })); k.box('paper', 0, 0.83, -0.075, 0.030, 0.12, 0.008, { rx: 12 }); k.solid('muro', 0, 0.36, 0, 0.48, 0.74, 0.36); });
  // Pizarra de solfeo: pentagrama, clave y cuatro notas; sus dibujos son piezas aparte
  k.at(chain(T(MUSIC.board[0], MUSIC.board[1], MUSIC.board[2]), RY(90)), () => {
    const white = { tint: [0.88, 0.9, 0.86] };
    k.bbox('wood', 0, 0, -0.02, 2.06, 1.16, 0.04, 0.01); k.box('paint_green', 0, 0, 0.006, 1.90, 1.00, 0.012, { tint: [0.52, 0.40, 0.56] }); k.box('wood', 0, -0.57, 0.035, 1.9, 0.028, 0.08); k.tube('steel_white', [[0.5, -0.545, 0.05], [0.58, -0.545, 0.056]], 0.007, 5);
    for (let i = 0; i < 5; i++) k.box('steel_white', 0, -0.30 + i * 0.07, 0.015, 1.76, 0.007, 0.002, white);
    k.tube('steel_white', [[-0.83, -0.27, 0.018], [-0.80, -0.32, 0.018], [-0.78, -0.24, 0.018], [-0.815, 0.04, 0.018], [-0.78, 0.07, 0.018], [-0.77, -0.02, 0.018], [-0.85, -0.12, 0.018], [-0.84, -0.21, 0.018], [-0.77, -0.23, 0.018], [-0.745, -0.17, 0.018], [-0.79, -0.12, 0.018]], 0.0065, 5, white);
    [[-0.66, -0.23], [-0.22, -0.125], [0.22, -0.195], [0.66, -0.09]].forEach(([x, y]) => { flat(k, 'steel_white', oval(x + 0.01, y, 0.046, 0.032), 0.019, white.tint); line(k, 'steel_white', [[x + 0.052, y], [x + 0.052, y + 0.22]], 0.019, 0.0065, white.tint); });
  });
  // Repisa con flautas, pandereta y triángulo; el reloj parado a las 17:42
  k.at(chain(T(1.68, F, -6.45), RY(90)), () => {
    k.bbox('wood', 0, 1.18, 0.09, 1.0, 0.03, 0.18, 0.006); for (const x of [-0.4, 0.4]) k.box(WD, x, 1.11, 0.04, 0.025, 0.12, 0.08);
    for (let i = 0; i < 4; i++) { k.tube('paint_cream', [[-0.42 + i * 0.012, 1.213, 0.04 + i * 0.038], [-0.07 + i * 0.012, 1.213, 0.045 + i * 0.038]], 0.015, 8); k.tube('paint_black', [[-0.10 + i * 0.012, 1.213, 0.045 + i * 0.038], [-0.05 + i * 0.012, 1.213, 0.046 + i * 0.038]], 0.017, 8); }
    k.lathe('wood', 0.28, 1.197, 0.09, [[0.085, 0], [0.085, 0.045], [0.075, 0.045], [0.075, 0.012], [0.001, 0.012]], 22); for (let i = 0; i < 6; i++) k.sphere('brass', 0.28 + Math.cos(i * 1.047) * 0.087, 1.22, 0.09 + Math.sin(i * 1.047) * 0.087, 0.012, 6, { sy: 0.4 });
    k.tube('steel', [[-0.02, 1.62, 0.025], [0.09, 1.43, 0.025], [-0.13, 1.43, 0.025], [-0.03, 1.60, 0.025]], 0.008, 7); k.tube('paint_red', [[-0.02, 1.62, 0.025], [-0.02, 1.70, 0.012]], 0.003, 4);
    k.at(T(0.06, 2.22, 0), () => { k.at(RX(90), () => { k.lathe(WD, 0, 0, 0, [[0.19, 0], [0.19, 0.05], [0.165, 0.062], [0.16, 0.04]], 28); k.cyl('paper', 0, 0.004, 0, 0.16, 0.16, 0.038, 28); }); for (let i = 0; i < 12; i++) { const a = i * 0.5236; k.box('paint_black', Math.sin(a) * 0.135, Math.cos(a) * 0.135, 0.045, 0.009, 0.026, 0.003, { rz: -a * 57.3 }); } for (const [len, a, w] of [[0.085, 171, 0.013], [0.125, 252, 0.008]]) k.at(RZ(-a), () => k.box('paint_black', 0, len / 2, 0.052, w, len, 0.004)); k.sphere('brass', 0, 0, 0.055, 0.012, 8); });
  });

  k.tint = before;

  // ---- Patio y callejón de salida
  slab(k, 'gravel', -8.15, 1.53, -0.22, 0.022, -11.5, -5.40, { tess: 1.6, skip: 'd' }); slab(k, 'gravel', -10.28, -8.152, -0.22, 0.016, -11.5, 5.9, { tess: 1.6, skip: 'd', tint: [0.86, 0.82, 0.74] });
  k.solid('grava_via', -3.3, -0.49, -8.45, 9.8, 1.02, 6.1); k.solid('grava_via', -9.22, -0.49, -2.8, 2.14, 1.01, 17.4);
  for (let z = 4.9; z > -10.6; z -= 0.86) k.bbox('slab', -9.15 + Math.sin(z * 2.3) * 0.22, 0.012, z, r.r(0.42, 0.56), 0.03, r.r(0.36, 0.46), 0.012, { ry: r.r(-18, 18) });
  stoneWall(k, [[-10.6, 0, -11.75], [-4, 0, -11.75], [2, 0, -11.75], [8.5, 0, -11.75]], 2.6, { t: 0.44 }); k.solid('muro', -1.05, 1.3, -11.66, 19.1, 2.8, 0.62);
  // Hiedra que baja por el muro: cada hoja nace de su tallo
  for (let v = 0; v < 30; v++) { let x = -10.3 + v * 0.62 + r.r(-0.3, 0.3); const len = r.r(0.25, 1.15), pts = Array.from({ length: 9 }, (_, i) => { x += r.r(-0.07, 0.07); const y = 2.62 - len * i / 8; return [x, y, -11.522 + (2.6 - y) * 0.08]; }); k.tube('rope', pts, 0.008, 4, { tint: [0.5, 0.55, 0.35] });
    for (const p of pts) for (const e of [-1, 1]) { const s = r.r(0.06, 0.11), t = r.r(0.75, 1.1); k.quad('leaf_plain', p, [p[0] + e * s * 0.7, p[1] - s * 0.7, p[2] + 0.018], [p[0] + e * s * 1.3, p[1] - s * 0.1, p[2] + 0.028], [p[0] + e * s * 0.5, p[1] + s * 0.4, p[2] + 0.014], { tint: [0.55 * t, 0.85 * t, 0.42 * t] }); } }
  fence(k, [-10.22, -11.5], [-10.22, -3.3], 1.85, 5);
  fence(k, [-8, -11.5], [-8, GATE[1] - 0.68], 1.85, 7); fence(k, [-8, GATE[1] + 0.68], [-8, -5.38], 1.85, 9);
  for (const z of [GATE[1] - 0.66, GATE[1] + 0.66]) { k.bbox(WD, -8, 1.02, z, 0.12, 2.12, 0.11, 0.015); k.solid('muro', -8, 1.0, z, 0.12, 2.0, 0.11); } k.bbox(WD, -8, 2.12, GATE[1], 0.14, 0.11, 1.52, 0.015);
  k.at(T(-2.6 - 2.1, 0.02, -8.7), () => swing(k)); k.at(chain(T(-0.05, 0.02, -10.85), RY(0)), () => hutch(k));
  k.at(chain(T(-7.05, 0.02, ZB - 0.32), RY(180)), () => washStand(k));
  // Campanillas de los alumnos en su banco, contra la sala; solo una sigue viva
  k.at(chain(T(1.30, 0, -8.2), RY(-90)), () => { k.bbox('wood_grey', 0, 0.30, 0, 2.5, 0.045, 0.30, 0.008); for (const x of [-1.1, 0, 1.1]) slab(k, WD, x - 0.04, x + 0.04, 0, 0.28, -0.12, 0.12); k.solid('muro', 0, 0.2, 0, 2.5, 0.4, 0.3); for (let i = 0; i < 6; i++) k.at(chain(T(-1.02 + i * 0.41, 0.322, 0), RY(r.r(-9, 9))), () => asagao(k, r, i === 3)); });
  // Regadera junto a la única regada, manguera, una escoba y dos tiestos
  k.at(chain(T(0.72, 0.02, -7.55), RY(-120)), () => { k.lathe('steel', 0, 0, 0, [[0.09, 0], [0.095, 0.17], [0.07, 0.21], [0.072, 0.215]], 18, { tint: [0.7, 0.85, 0.8] }); k.tube('steel', [[0.07, 0.05, 0], [0.23, 0.22, 0]], [0.018, 0.012], 8); k.lathe('steel', 0.235, 0.215, 0, [[0.012, 0], [0.032, 0.025]], 10); k.tube('steel', [[-0.085, 0.17, 0], [-0.13, 0.24, 0], [-0.02, 0.28, 0], [0.04, 0.21, 0]], 0.009, 6); });

  k.at(T(-7.5, 0.02, -10.9), () => { C.broom(k); }); pot(k, 1.25, 0.02, -10.0, r); pot(k, -6.9, 0.02, -11.0, r);
}
