// La lonja del muelle y su cámara de hielo: nave abierta de pescadores, cuarto de paredes gruesas y lo que el pueblo guarda allí.
// Las medidas mandan en MARKET: story.mjs coloca sobre ellas lo que se toca, se oye o se teme.
import { T, RY, RX, RZ, S, chain, xf, rng, lerp } from './lib.mjs';
import * as C from './clutter.mjs';
import { write, widthOf, lines } from './glyphs.mjs';
import { sway } from './kit.mjs';

const F = 2.37;
export const MARKET = {
  F, cx: 421.7,
  nave: { x0: 417.2, x1: 426.2, z0: -321.8, z1: -300.0 },
  // Interior de la cámara (entre paredes de 0,40) y hueco de la puerta, en la pared sur.
  room: { x0: 418.6, x1: 424.8, z0: -321.0, z1: -316.4, h: 2.6 },
  door: { x0: 421.0, x1: 422.15, h: 2.12, p: [421.575, F, -315.92] },
  lever: [422.52, F + 1.12, -315.96],
  tablets: [421.7, F + 1.32, -320.84],
  note: [423.22, F + 1.085, -320.76],
  // Barra de los chubasqueros: cinco de siempre y el sitio del sexto.
  rail: { x: 417.86, y: F + 1.98, z: [-314.4, -313.68, -312.96, -312.24, -311.52], extra: -310.78 },
};
const M = MARKET, ROOF = { eave: F + 3.06, ridge: F + 4.46, west: 416.55, east: 426.85, z0: -322.1, z1: -299.4 };
const NAMES = ['はな', 'げんぞう', 'きよ', 'さとる', 'おつね'];
const YELLOW = [0.80, 0.55, 0.05], BLACK = [0.055, 0.060, 0.068];

// Cuadrilátero que mira hacia `out`, en el orden que venga.
const face = (k, mat, a, b, c, d, out, o) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const s = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2];
  if (s >= 0) k.quad(mat, a, b, c, d, o); else k.quad(mat, a, d, c, b, o);
};
const block = (k, mat, x0, x1, y0, y1, z0, z1, o) => k.box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, o);
const solid = (k, x0, x1, y0, y1, z0, z1, surf = 'muro') => k.solid(surf, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
// Mancha de suelo mojado: un abanico irregular, cada una a su altura.
const wet = (k, x, z, rx, rz, seed, y, tint = [0.16, 0.18, 0.2]) => {
  const r = rng(seed), n = 18, P = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, q = r.r(0.62, 1.12); return [x + Math.cos(a) * rx * q, y, z + Math.sin(a) * rz * q]; });
  for (let i = 0; i < n; i++) k.tri('glass', [x, y, z], P[(i + 1) % n], P[i], { tint });
};

// ------------------------------------------------------------------ Chubasqueros
// Cuelga de su gancho (origen) y mira a +z. Los de la fila son de tela y los mece el aire.
export function raincoat(k, mat, tint, seed = 1) {
  const r = rng(seed), N = 30, ph = r.r(0, 6), dark = tint.map((v) => v * 0.55);
  // [altura, medio ancho, medio fondo, pliegue]
  const R = [[-0.13, 0.070, 0.050, 0], [-0.17, 0.140, 0.062, 0.02], [-0.23, 0.232, 0.072, 0.03], [-0.36, 0.215, 0.092, 0.06], [-0.52, 0.205, 0.092, 0.08], [-0.70, 0.200, 0.090, 0.10], [-0.90, 0.232, 0.105, 0.13], [-1.12, 0.272, 0.122, 0.17]];
  const P = (j, i) => { const [y, a, b, f] = R[j], t = i / N * 6.283, q = 1 + f * Math.sin(t * 6 + ph) + f * 0.45 * Math.sin(t * 11 + ph * 2); return [Math.cos(t) * a * q, y + (j === R.length - 1 ? 0.022 * Math.sin(t * 3 + ph) : 0), Math.sin(t) * b * q]; };
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const t = (i + 0.5) / N * 6.283; face(k, mat, P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i), [Math.cos(t), 0.1, Math.sin(t)], { tint }); }
  // Hombros y cuello
  for (let i = 0; i < N; i++) k.tri(mat, [0, -0.115, 0], P(0, (i + 1) % N), P(0, i), { tint: dark });
  k.tube(mat, Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.283; return [Math.cos(a) * 0.082, -0.135 + 0.016 * Math.sin(a), Math.sin(a) * 0.060]; }), 0.017, 7, { tint });
  // Tapeta con sus corchetes, bolsillos y dobladillo
  const front = R.map((q, j) => { const p = P(j, Math.round(N / 4)); return [0.012, p[1], p[2] + 0.010]; });
  for (let j = 0; j < front.length - 1; j++) { const a = front[j], b = front[j + 1]; face(k, mat, [a[0] - 0.040, a[1], a[2]], [a[0] + 0.012, a[1], a[2] + 0.004], [b[0] + 0.012, b[1], b[2] + 0.004], [b[0] - 0.040, b[1], b[2]], [0, 0, 1], { tint: tint.map((v) => v * 0.82) }); }
  k.tube('dark', front.map((p) => [p[0] + 0.016, p[1], p[2] + 0.003]), 0.0045, 4);
  for (const y of [-0.30, -0.47, -0.64, -0.81, -0.98]) { const j = R.findIndex((q) => q[0] < y), a = front[j - 1], b = front[j], t = (y - a[1]) / (b[1] - a[1]); k.sphere('steel', -0.012, y, lerp(a[2], b[2], t) + 0.006, 0.0095, 7, { sy: 0.8 }); }
  for (const s of [-1, 1]) { const y = -0.80, z = 0.100; face(k, mat, [s * 0.05, y + 0.06, z - 0.004], [s * 0.18, y + 0.055, z - 0.020], [s * 0.18, y, z - 0.014], [s * 0.05, y + 0.005, z + 0.004], [s * 0.2, 0.2, 1], { tint: tint.map((v) => v * 0.9) }); }
  k.tube(mat, Array.from({ length: N + 1 }, (_, i) => P(R.length - 1, i % N)), 0.0085, 5, { tint: dark });
  // Mangas que caen, con el puño vuelto
  for (const s of [-1, 1]) {
    const e = r.r(-0.03, 0.03), pts = [[s * 0.185, -0.225, 0], [s * 0.272, -0.36, 0.004], [s * 0.305, -0.58, 0.012 + e], [s * 0.295, -0.75, 0.030 + e], [s * 0.292, -0.90, 0.052 + e]];
    k.tube(mat, pts, [0.052, 0.072, 0.060, 0.052, 0.047], 11, { tint });
    k.tube(mat, [pts[4], [s * 0.292, -0.935, 0.056 + e]], [0.050, 0.050], 11, { tint: dark });
    k.cyl('dark', s * 0.292, -0.937, 0.056 + e, 0.040, 0.040, 0.004, 10);
  }
  // Capucha echada a la espalda
  k.at(chain(T(0, -0.285, -0.088), RX(-8), S(1, 1.22, 0.55)), () => { k.sphere(mat, 0, 0, 0, 0.128, 16, { tint: tint.map((v) => v * 0.86) }); });
  k.tube(mat, Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.05 + i / 12 * 0.9); return [Math.cos(a) * 0.118, -0.20 - Math.sin(a) * 0.215, -0.135]; }), 0.012, 6, { tint: dark });
}
const hanger = (k) => {
  k.tube('steel', [[0, -0.085, 0], [0, -0.032, 0], [0.024, -0.006, 0], [0.016, 0.022, 0], [-0.012, 0.024, 0], [-0.024, 0.006, 0]], 0.0048, 6);
  k.tube('wood', [[-0.19, -0.185, 0], [-0.07, -0.115, 0], [0, -0.085, 0], [0.07, -0.115, 0], [0.19, -0.185, 0]], 0.011, 7);
};
// El sexto: oscuro de agua, cuajado de gotas y con su charco. Origen en el gancho.
export function wetCoat(k) {
  const r = rng(61), tint = [0.40, 0.30, 0.15];
  hanger(k); raincoat(k, 'paint_yellow', tint, 9);
  for (let i = 0; i < 170; i++) { const y = r.r(-1.10, -0.22), a = r.r(0.2, 2.94), w = y > -0.75 ? 0.212 : lerp(0.21, 0.27, (-0.75 - y) / 0.37), d = y > -0.75 ? 0.102 : 0.125; k.sphere('glass', Math.cos(a) * w * 1.02, y, Math.sin(a) * d * 1.06, r.r(0.004, 0.010), 6, { sy: 1.6, tint: [2.2, 2.3, 2.4] }); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + 0.1, x = Math.cos(a) * 0.268, z = Math.sin(a) * 0.120; k.lathe('glass', x, -1.175, z, [[0.001, 0], [0.007, 0.012], [0.004, 0.030], [0.001, 0.052]], 6, { tint: [1.5, 1.6, 1.7] }); }
  for (const s of [-1, 1]) k.lathe('glass', s * 0.292, -0.99, 0.058, [[0.001, 0], [0.008, 0.014], [0.004, 0.034], [0.001, 0.056]], 6, { tint: [1.5, 1.6, 1.7] });
  const floor = F - M.rail.y;
  for (let i = 0; i < 4; i++) wet(k, 0.02 * i, 0.03 + 0.05 * i, 0.38 - 0.05 * i, 0.32 - 0.02 * i, 71 + i, floor + 0.007 + i * 0.0016, [0.07, 0.09, 0.12]);
  k.tube('glass', Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 6.283; return [Math.cos(a) * 0.40, floor + 0.012, 0.04 + Math.sin(a) * 0.34]; }), 0.0045, 3, { tint: [2.2, 2.3, 2.4] });
}
export const waterDrop = (k) => k.lathe('glass', 0, -0.014, 0, [[0.001, 0], [0.0085, 0.009], [0.0055, 0.022], [0.001, 0.038]], 8, { tint: [1.9, 2.0, 2.1] });

// ------------------------------------------------------------------ Puerta, palanca y fluorescente
// Hoja aislante: origen en el centro del hueco, a ras de suelo; +z es la cara de fuera.
export function iceDoor(k) {
  const white = [0.84, 0.86, 0.85], H = 2.17;
  k.bbox('steel_white', 0, H / 2 + 0.005, 0, 1.30, H, 0.15, 0.028, { tint: white });
  for (const z of [0.079, -0.079]) {
    for (const x of [-0.55, 0.55]) k.bbox('steel', x, H / 2, z, 0.035, H - 0.16, 0.012, 0.004);
    for (const y of [0.09, H - 0.08]) k.bbox('steel', 0, y, z, 1.135, 0.035, 0.012, 0.004);
    k.box('steel', 0, 0.31, z, 1.06, 0.34, 0.006, { tint: [0.72, 0.73, 0.72] });
    for (let i = 0; i < 9; i++) k.sphere('steel_dark', -0.48 + i * 0.12, 0.44, z * 1.06, 0.007, 6);
  }
  for (const y of [0.42, 1.74]) { k.bbox('steel_dark', -0.52, y, 0.092, 0.26, 0.075, 0.022, 0.006); k.cyl('steel_dark', -0.665, y - 0.07, 0.085, 0.022, 0.022, 0.14, 10); }
  // Tirador de palanca por fuera
  k.bbox('steel', 0.46, 1.10, 0.096, 0.10, 0.34, 0.028, 0.008); k.tube('steel_dark', [[0.46, 1.17, 0.10], [0.46, 1.17, 0.165], [0.28, 1.15, 0.165]], 0.017, 9); k.tube('paint_red', [[0.33, 1.154, 0.165], [0.22, 1.144, 0.165]], 0.023, 10);
  k.bbox('paint_blue', 0, 1.52, 0.086, 0.34, 0.34, 0.010, 0.004); k.at(T(0, 0, 0.0935), () => write(k, 'paper', '氷', -0.115, 1.405, 0.24, { w: 0.10 }));
  k.at(T(0, 0, 0.0925), () => { for (const [x, y, w, h] of [[-0.3, 0.10, 0.20, 0.06], [0.28, 0.13, 0.30, 0.10], [-0.50, 0.40, 0.05, 0.22]]) k.box('rust', x, y, -0.006, w, h, 0.002); });
  // Por dentro: junta de goma y placa de empuje
  for (const x of [-0.60, 0.60]) k.box('paint_black', x, H / 2, -0.080, 0.035, H - 0.05, 0.012);
  k.bbox('steel', 0.36, 1.10, -0.084, 0.16, 0.44, 0.018, 0.006, { tint: [0.9, 0.92, 0.93] });
}
// Maneta que gira sobre su eje (origen); sobresale hacia +z.
export function doorLever(k) {
  k.at(RX(90), () => k.cyl('steel_dark', 0, 0, 0, 0.040, 0.034, 0.045, 14));
  k.tube('steel_dark', [[0, 0, 0.038], [0, 0.10, 0.062], [0, 0.25, 0.066]], 0.016, 9); k.tube('paint_red', [[0, 0.17, 0.065], [0, 0.29, 0.067]], 0.024, 11); k.sphere('paint_red', 0, 0.29, 0.067, 0.025, 10);
}
export const iceTube = (k) => { k.tube('glow_cool', [[-0.58, 0, 0], [0.58, 0, 0]], 0.019, 10); };

// ------------------------------------------------------------------ Cosas de la nave
const fish = (k, x, y, z, ry, len, tint) => k.at(chain(T(x, y, z), RY(ry), S(1, 0.55, 1)), () => {
  k.at(RZ(-90), () => k.lathe('steel', 0, -len / 2, 0, [[0.004, 0], [len * 0.035, len * 0.10], [len * 0.115, len * 0.42], [len * 0.125, len * 0.66], [len * 0.085, len * 0.88], [0.004, len]], 10, { tint }));
  for (const s of [-1, 1]) k.tri('steel', [-len * 0.46, 0.002 * s, 0], [-len * 0.66, 0.002 * s, -len * 0.14 * s], [-len * 0.66, 0.002 * s, len * 0.14 * s], { tint: tint.map((v) => v * 0.7) });
  for (const s of [-1, 1]) k.sphere('dark', len * 0.34, len * 0.05, s * len * 0.085, len * 0.022, 6);
});
// Caja de poliespán: origen en la base.
const foam = (k, o = {}) => {
  const t = o.tint || [0.94, 0.95, 0.95];
  k.bbox('steel_white', 0, 0.015, 0, 0.62, 0.03, 0.40, 0.008, { tint: t });
  for (const s of [-1, 1]) { k.bbox('steel_white', 0, 0.115, s * 0.185, 0.62, 0.20, 0.03, 0.008, { tint: t }); k.bbox('steel_white', s * 0.295, 0.115, 0, 0.03, 0.20, 0.34, 0.008, { tint: t }); k.box('paint_blue', 0, 0.17, s * 0.201, 0.30, 0.035, 0.002); }
  if (!o.open) return k.bbox('steel_white', 0, 0.232, 0, 0.64, 0.045, 0.42, 0.010, { tint: t });
  const r = rng(o.seed || 3);
  for (let i = 0; i < 26; i++) k.bbox('glass', r.r(-0.24, 0.24), 0.13 + r.r(0, 0.03), r.r(-0.13, 0.13), r.r(0.04, 0.09), r.r(0.025, 0.05), r.r(0.04, 0.08), 0.008, { tint: [1.5, 1.55, 1.6], ry: r.r(0, 90) });
  k.box('steel_white', 0, 0.09, 0, 0.56, 0.06, 0.34, { tint: [0.80, 0.86, 0.90] });
  for (let i = 0; i < 5; i++) fish(k, r.r(-0.04, 0.04), 0.182, -0.12 + i * 0.06, r.r(-14, 14) + (i % 2) * 180, r.r(0.28, 0.36), [0.52, 0.60, 0.68]);
};
const boot = (k, x, z, ry, mat, tint) => k.at(chain(T(x, F, z), RY(ry)), () => {
  k.bbox(mat, 0, 0.048, 0.045, 0.115, 0.085, 0.24, 0.036, { tint }); k.box('dark', 0, 0.008, 0.045, 0.117, 0.018, 0.242);
  k.lathe(mat, 0, 0.06, -0.025, [[0.058, 0], [0.052, 0.07], [0.060, 0.20], [0.066, 0.31], [0.070, 0.315], [0.070, 0.33], [0.058, 0.33], [0.055, 0.26]], 14, { tint });
  k.cyl('dark', 0, 0.30, -0.025, 0.055, 0.055, 0.004, 12);
});
const stool = (k) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.tube('wood_dark', [[x * 0.14, 0, z * 0.14], [x * 0.11, 0.41, z * 0.11]], 0.019, 7); for (const s of [-1, 1]) { k.box('wood_dark', 0, 0.16, s * 0.128, 0.25, 0.03, 0.018); k.box('wood_dark', s * 0.128, 0.22, 0, 0.018, 0.03, 0.25); } k.bbox('wood', 0, 0.43, 0, 0.32, 0.045, 0.32, 0.012); };

// La mesa del patrón: la radio, el libro de cuentas, el termo y el cenicero. Mira a +z.
function desk(k) {
  k.bbox('wood', 0, 0.74, 0, 1.10, 0.045, 0.56, 0.008, { tint: [0.9, 0.8, 0.68] });
  for (const x of [-0.50, 0.50]) for (const z of [-0.23, 0.23]) k.bbox('wood_dark', x, 0.36, z, 0.055, 0.73, 0.055, 0.008);
  for (const z of [-0.23, 0.23]) k.box('wood_dark', 0, 0.66, z, 0.96, 0.09, 0.022); k.box('wood_dark', 0, 0.20, -0.23, 0.96, 0.03, 0.03);
  // Radio
  k.at(chain(T(0.24, 0.763, -0.08), RY(-10)), () => {
    k.bbox('wood_red', 0, 0.115, 0, 0.40, 0.23, 0.15, 0.022, { tint: [0.9, 0.8, 0.7] }); k.box('paper', -0.07, 0.115, 0.076, 0.21, 0.17, 0.003, { tint: [0.6, 0.52, 0.38] });
    for (let i = 0; i < 9; i++) k.box('wood_dark', -0.07, 0.045 + i * 0.018, 0.079, 0.21, 0.006, 0.004);
    k.bbox('brass', 0.115, 0.16, 0.076, 0.13, 0.065, 0.008, 0.002); k.box('glow_warm', 0.115, 0.16, 0.081, 0.11, 0.046, 0.002, { tint: [0.4, 0.34, 0.22] }); k.box('paint_red', 0.135, 0.16, 0.083, 0.004, 0.046, 0.002);
    for (const x of [0.08, 0.15]) k.at(chain(T(x, 0.067, 0.075), RX(90)), () => k.cyl('dark', 0, 0, 0, 0.022, 0.018, 0.022, 14));
    k.tube('steel', [[0.17, 0.228, -0.04], [0.30, 0.52, -0.06]], 0.004, 5);
  });
  // Libro abierto, lápiz, termo, taza y cenicero
  k.at(chain(T(-0.22, 0.766, 0.08), RY(7)), () => { for (const s of [-1, 1]) { k.bbox('paper', s * 0.105, 0.012, 0, 0.205, 0.022, 0.28, 0.004, { tint: [0.94, 0.88, 0.74], rz: s * 2.5 }); k.at(chain(T(s * 0.105 - 0.075, 0.0255, -0.09), RX(-90)), () => lines(k, 'dark', 0, 0, 0.15, s < 0 ? 8 : 4, 0.022, rng(5 + s))); } k.tube('paint_green', [[0.02, 0.032, 0.10], [0.17, 0.032, 0.02]], 0.0048, 7); });
  k.lathe('paint_green', -0.43, 0.762, -0.10, [[0.055, 0], [0.058, 0.01], [0.058, 0.23], [0.045, 0.25], [0.045, 0.29], [0.001, 0.292]], 18); k.lathe('steel', -0.43, 1.045, -0.10, [[0.046, 0], [0.044, 0.045], [0.001, 0.047]], 16);
  k.lathe('steel_white', -0.46, 0.762, 0.13, [[0.001, 0.004], [0.030, 0], [0.038, 0.075], [0.033, 0.075], [0.026, 0.01], [0.001, 0.01]], 16);
  k.lathe('glass_green', 0.43, 0.762, 0.14, [[0.001, 0.006], [0.055, 0], [0.064, 0.028], [0.050, 0.028], [0.040, 0.010], [0.001, 0.010]], 16); for (let i = 0; i < 4; i++) k.tube('paper', [[0.43 + Math.cos(i * 1.9) * 0.01, 0.778, 0.14 + Math.sin(i * 1.9) * 0.01], [0.43 + Math.cos(i * 1.9) * 0.048, 0.792, 0.14 + Math.sin(i * 1.9) * 0.048]], 0.0045, 5);
}

// Pizarra de precios de hace días: mira a +z, origen en su centro.
function board(k) {
  k.bbox('wood', 0, 0, 0, 1.90, 1.12, 0.05, 0.010, { tint: [0.85, 0.72, 0.58] }); k.box('paint_green', 0, 0.01, 0.028, 1.76, 0.96, 0.008, { tint: [0.34, 0.36, 0.36] });
  const W = (t, x, y, s, m = 'paper') => k.at(T(0, 0, 0.0335), () => write(k, m, t, x, y, s, { w: 0.10 }));
  W('8/9', -0.80, 0.30, 0.13); W('さば', -0.74, 0.07, 0.15); W('250', 0.20, 0.07, 0.15); W('いか', -0.74, -0.15, 0.15); W('500', 0.20, -0.15, 0.15); W('たい', -0.74, -0.37, 0.15); W('900', 0.20, -0.37, 0.15);
  k.tube('paper', [[0.14, -0.08, 0.035], [0.70, -0.06, 0.035]], 0.005, 4);
  for (const [x, y, l] of [[0.35, 0.36, 0.34], [0.42, 0.31, 0.26], [-0.2, -0.43, 0.3]]) k.box('paper', x, y, 0.0335, l, 0.022, 0.001, { tint: [0.30, 0.33, 0.33], rz: 3 });
  k.bbox('wood', 0, -0.575, 0.045, 1.70, 0.035, 0.08, 0.006); for (const x of [-0.5, -0.42]) k.tube('paper', [[x, -0.548, 0.055], [x + 0.06, -0.548, 0.062]], 0.008, 6); k.bbox('cloth_indigo', 0.5, -0.535, 0.05, 0.14, 0.045, 0.06, 0.010);
}

// Balanza de muelle colgada de la viga; origen en el punto de cuelgue, h hasta el suelo. La esfera mira a −x.
function scale(k, h) {
  const chainRun = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.045); for (let i = 0; i < n; i++) { const p = [0, 1, 2].map((e) => lerp(a[e], b[e], (i + 0.5) / n)); k.at(chain(T(...p), RY(i % 2 ? 90 : 0)), () => k.tube('steel_dark', Array.from({ length: 9 }, (_, j) => { const q = j / 8 * 6.283; return [Math.cos(q) * 0.012, Math.sin(q) * 0.028, 0]; }), 0.0042, 4)); } };
  chainRun([0, 0, 0], [0, -0.62, 0]);
  k.at(chain(T(0, -0.80, 0), RY(-90)), () => {
    k.at(RX(90), () => k.cyl('paint_blue', 0, -0.06, 0, 0.19, 0.19, 0.12, 28));
    // Doble esfera: se lee desde la nave y desde el camino
    for (const side of [0, 180]) k.at(RY(side), () => {
      k.at(RX(90), () => k.cyl('steel_white', 0, 0.062, 0, 0.160, 0.160, 0.006, 28));
      k.tube('steel', Array.from({ length: 29 }, (_, i) => { const a = i / 28 * 6.283; return [Math.cos(a) * 0.170, Math.sin(a) * 0.170, 0.070]; }), 0.011, 6);
      for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; k.box('dark', Math.cos(a) * 0.132, Math.sin(a) * 0.132, 0.0695, 0.005, i % 5 ? 0.016 : 0.030, 0.002, { rz: a * 57.3 - 90 }); }
      k.tube('paint_red', [[0.020, -0.016, 0.076], [-0.092, 0.080, 0.076]], 0.0055, 5); k.sphere('brass', 0, 0, 0.076, 0.016, 10);
    });
    k.bbox('steel_dark', 0, 0.20, 0, 0.07, 0.06, 0.07, 0.012); k.bbox('steel_dark', 0, -0.20, 0, 0.07, 0.06, 0.07, 0.012);
  });
  const y = -h + 1.02;
  chainRun([0, -1.02, 0], [0, -1.22, 0]);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; k.tube('steel', [[0, -1.22, 0], [Math.cos(a) * 0.28, y + 0.05, Math.sin(a) * 0.28]], 0.0055, 5); }
  k.lathe('steel', 0, y, 0, [[0.001, 0], [0.22, 0.008], [0.30, 0.055], [0.312, 0.062], [0.298, 0.068], [0.215, 0.022], [0.001, 0.016]], 28, { tint: [0.86, 0.88, 0.88] });
}

// Red a medio remendar tendida en su caballete, con la lanzadera colgando del hilo. Plano xy, mira a +z.
function netRack(k) {
  const r = rng(83), teal = [0.52, 0.66, 0.62], W = 2.2;
  for (const x of [-W / 2, W / 2]) { k.bbox('wood_grey', x, 0.80, 0, 0.085, 1.60, 0.085, 0.012); k.box('wood_grey', x, 0.04, 0, 0.09, 0.08, 0.52); }
  k.tube('bamboo', [[-W / 2 - 0.16, 1.55, 0], [W / 2 + 0.16, 1.55, 0]], 0.026, 9);
  const P = (u, v) => { const x = lerp(-W / 2 + 0.07, W / 2 - 0.07, u) + 0.03 * Math.sin(v * 9 + u * 5); return [x, 1.58 - v * (1.25 + 0.14 * Math.sin(u * 7)) + v * 0.05 * Math.sin(u * 23), 0.035 + v * 0.16 * Math.sin(u * 12.5) + v * v * 0.08]; };
  const torn = (u, v) => Math.hypot((u - 0.68) * 2.2, (v - 0.55) * 1.4) < 0.28;
  for (const s of [-1, 1]) for (let i = -11; i < 22; i++) { let run = []; const flush = () => { if (run.length > 1) k.tube('rope', run, 0.0048, 3, { tint: teal }); run = []; };
    for (let j = 0; j <= 20; j++) { const v = j / 20, u = i / 21 + s * v * 0.52 + (s < 0 ? 0.5 : 0); if (u < 0 || u > 1 || torn(u, v)) flush(); else run.push(P(u, v)); } flush(); }
  k.tube('rope', Array.from({ length: 23 }, (_, i) => P(i / 22, 1)), 0.010, 5); for (let i = 0; i < 12; i++) { const p = P(i / 11, 1); k.sphere('wood', p[0], p[1] - 0.02, p[2], 0.032, 8, { sy: 0.7 }); }
  const q = [0.46, 1.575, 0]; k.tube('rope', [q, [q[0] + 0.04, 1.54, 0.06], [q[0] + 0.08, q[1] - 0.56, q[2] + 0.12]], 0.0032, 3); k.at(chain(T(q[0] + 0.08, q[1] - 0.64, q[2] + 0.12), RZ(12)), () => { k.bbox('bamboo', 0, 0, 0, 0.042, 0.17, 0.012, 0.005, { tint: [1.4, 1.1, 0.8] }); k.box('rope', 0, -0.01, 0.008, 0.026, 0.09, 0.006, { tint: teal }); });
  // La red que falta por coser, amontonada al pie
  for (let i = 0; i < 16; i++) { const cx = r.r(-0.45, 0.55), cz = r.r(0.18, 0.34), R = r.r(0.07, 0.24), a0 = r.r(0, 6.283), y = 0.006 + i * 0.0022; k.tube('rope', Array.from({ length: 10 }, (_, j) => { const a = a0 + j * 0.42; return [cx + Math.cos(a) * R, y + 0.008 * Math.sin(j * 1.4 + i), cz + Math.sin(a) * R * 0.6]; }), 0.0052, 4, { tint: teal }); }
}

// ------------------------------------------------------------------ La nave
function shed(k) {
  const r = rng(2609), { x0, x1 } = M.nave, cx = M.cx, ROWS = [-321.5, -317.4, -313.3, -309.0, -304.6, -300.2];
  // Solera de cemento, mojada, con su canalillo y la rejilla
  block(k, 'concrete', 416.8, 427.2, F - 0.16, F, -321.95, -299.4, { tess: 1.1, tint: [0.58, 0.64, 0.70] }); solid(k, 416.8, 427.2, F - 0.20, F, -321.95, -299.4, 'asfalto');
  // Rampa corta de cemento hasta el camino, por donde entraban los carros
  block(k, 'concrete_old', 427.19, 429.7, F - 0.16, F - 0.012, -308.9, -305.3, { tess: 0.9, tint: [0.7, 0.74, 0.78] }); solid(k, 427.19, 429.7, F - 0.2, F - 0.012, -308.9, -305.3, 'asfalto');
  for (let i = 0; i < 6; i++) block(k, 'dark', 427.5 + i * 0.36, 427.53 + i * 0.36, F - 0.05, F - 0.003, -308.9, -305.3, { tess: 0.9 });
  block(k, 'dark', cx - 0.085, cx + 0.085, F - 0.02, F + 0.008, -315.7, -299.41);
  for (const s of [-1, 1]) block(k, 'steel_dark', cx + s * 0.095 - 0.012, cx + s * 0.095 + 0.012, F - 0.02, F + 0.022, -315.7, -299.41, { tess: 2 });
  for (let z = -315.6; z < -299.5; z += 0.11) k.box('steel_dark', cx, F + 0.013, z, 0.17, 0.008, 0.028, { tint: [0.9, 0.86, 0.8] });
  [[420.6, -303.0, 1.1, 1.6], [422.9, -307.4, 0.8, 1.9], [419.4, -311.6, 0.9, 0.7], [423.8, -302.0, 1.3, 0.8], [421.9, -312.9, 0.55, 1.5], [424.9, -312.5, 0.7, 1.4], [426.6, -303.2, 0.8, 1.1], [421.6, -315.2, 0.9, 0.6]].forEach(([x, z, a, b], i) => wet(k, x, z, a, b, 30 + i, F + 0.0035 + i * 0.0006));
  // Regueros hacia el canalillo
  for (const [x, z] of [[418.6, -305.5], [424.9, -309.4], [419.0, -309.8], [425.3, -301.8]]) { const pts = Array.from({ length: 9 }, (_, i) => [lerp(x, cx + (x < cx ? -0.11 : 0.11), i / 8), F + 0.003, z + 0.5 * (i / 8) ** 2 + 0.05 * Math.sin(i * 2.3)]); for (let i = 0; i < 8; i++) { const a = pts[i], b = pts[i + 1], w = 0.028 + 0.02 * Math.sin(i * 1.7) ** 2; face(k, 'glass', [a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w], [a[0], a[1], a[2] + w], [0, 1, 0], { tint: [0.12, 0.14, 0.16] }); } }

  // Pilares sobre su piedra, soleras, cerchas y cumbrera
  for (const z of ROWS) for (const x of [x0 + 0.1, x1 - 0.1]) {
    const t = r.r(0.8, 1.05);
    k.bbox('stone_cut', x, F + 0.065, z, 0.34, 0.15, 0.34, 0.025); k.bbox('wood_dark', x, F + 1.57, z, 0.19, 2.92, 0.19, 0.016, { tint: [t, t * 0.97, t * 0.94], grain: 'y' }); solid(k, x - 0.11, x + 0.11, F, F + 3.0, z - 0.11, z + 0.11);
    for (const y of [0.22, 2.72]) k.bbox('steel_dark', x, F + y, z, 0.215, 0.07, 0.215, 0.008, { tint: [1, 0.86, 0.74] });
    const s = x < cx ? 1 : -1; k.tube('wood_dark', [[x, F + 2.34, z], [x + s * 0.62, F + 2.96, z]], 0.045, 6);
  }
  for (const x of [x0 + 0.1, x1 - 0.1]) k.bbox('wood_dark', x, F + 3.06, -310.85, 0.15, 0.17, 21.75, 0.014);
  const yAt = (x) => lerp(ROOF.eave, ROOF.ridge, 1 - Math.abs(x - cx) / (cx - ROOF.west));
  for (const z of ROWS) {
    k.bbox('wood_dark', cx, F + 2.99, z, 9.0, 0.15, 0.12, 0.012); k.bbox('wood_dark', cx, (F + 3.06 + ROOF.ridge - 0.2) / 2, z, 0.12, ROOF.ridge - 0.2 - F - 3.06, 0.10, 0.012);
    for (const s of [-1, 1]) { const ex = s < 0 ? ROOF.west + 0.2 : ROOF.east - 0.2; k.tube('wood_dark', [[ex, yAt(ex) - 0.13, z], [cx, ROOF.ridge - 0.13, z]], 0.062, 4); k.tube('wood_dark', [[cx, F + 3.0, z], [cx + s * 2.3, yAt(cx + s * 2.3) - 0.15, z]], 0.040, 4); }
  }
  for (const u of [0.06, 0.52, 0.97]) for (const s of [-1, 1]) { const x = s < 0 ? lerp(ROOF.west, cx, u) : lerp(ROOF.east, cx, u); k.bbox('wood', x, yAt(x) - 0.055, (ROOF.z0 + ROOF.z1) / 2, 0.08, 0.06, ROOF.z1 - ROOF.z0 - 0.1, 0.008, { tint: [0.62, 0.52, 0.42] }); }

  // Chapa ondulada: planchas de 1,14 que bajan de la cumbrera; falta una y otra se ha escurrido
  const NS = 20, SW = (ROOF.z1 - ROOF.z0) / NS;
  for (const s of [-1, 1]) for (let i = 0; i < NS; i++) {
    const za = ROOF.z0 + i * SW, edge = s < 0 ? ROOF.west : ROOF.east;
    if (s > 0 && i === 17) continue;
    const slip = s > 0 && i === 9 ? 0.36 : r.r(-0.03, 0.03), rusty = r() < 0.16, mat = rusty ? 'rust' : 'corrugated', t = r.r(0.74, 1.0), tint = rusty ? [t * 1.1, t, t] : [t * 0.90, t * 0.94, t * 0.96];
    const xe = edge - s * -slip * 1.0, ye = ROOF.eave - slip * 0.27, xr = cx + s * -0.01 + s * slip * 0.9, yr = ROOF.ridge + slip * 0.24;
    const N = 12;
    for (let j = 0; j < N; j++) {
      const z = za + j / N * (SW + 0.035), z2 = za + (j + 1) / N * (SW + 0.035), h = (n) => (n % 2 ? 0.032 : 0) + (i % 2) * 0.006;
      for (const [d, up, tn] of [[0, 1, tint], [-0.007, -1, tint.map((v) => v * 0.56)]]) face(k, mat, [xe, ye + h(j) + d, z], [xe, ye + h(j + 1) + d, z2], [xr, yr + h(j + 1) + d, z2], [xr, yr + h(j) + d, z], [s * 0.27 * up, up, 0], { tint: tn, tess: 1.4 });
    }
    k.sphere('rust', lerp(xe, xr, 0.06), lerp(ye, yr, 0.06) + 0.038, za + SW / 2, 0.016, 6);
  }
  for (const s of [-1, 1]) { const e = s < 0 ? ROOF.west : ROOF.east; const spans = s > 0 ? [[ROOF.z0, ROOF.z0 + 17 * SW], [ROOF.z0 + 18 * SW, ROOF.z1]] : [[ROOF.z0, ROOF.z1]]; for (const [a, b] of spans) k.solidQuad('muro', ...(s < 0 ? [[e, ROOF.eave, b], [cx, ROOF.ridge, b], [cx, ROOF.ridge, a], [e, ROOF.eave, a]] : [[e, ROOF.eave, a], [cx, ROOF.ridge, a], [cx, ROOF.ridge, b], [e, ROOF.eave, b]])); }
  k.tube('steel_dark', [[cx, ROOF.ridge + 0.04, ROOF.z0], [cx, ROOF.ridge + 0.045, (ROOF.z0 + ROOF.z1) / 2], [cx, ROOF.ridge + 0.04, ROOF.z1]], 0.085, 10, { tint: [1.5, 1.5, 1.5] });

  // Hastiales de tabla con el nombre de la isla
  for (const [z, n] of [[-300.145, 1], [-321.555, -1]]) for (let x = ROOF.west + 0.14; x < ROOF.east - 0.1; x += 0.22) {
    const a = x, b = Math.min(ROOF.east - 0.1, x + 0.205), t = r.r(0.66, 0.96), zz = z + r.r(-0.004, 0.004);
    for (const [d, dir] of [[0.012, 1], [-0.012, -1]]) face(k, 'wood_grey', [a, F + 3.04, zz + d], [b, F + 3.04, zz + d], [b, yAt(b) - 0.05, zz + d], [a, yAt(a) - 0.05, zz + d], [0, 0, dir], { tint: [t, t * 0.95, t * 0.9] });
  }
  k.at(T(cx, F + 3.42, -300.11), () => { k.bbox('wood', 0, 0, 0, 1.70, 0.58, 0.06, 0.012, { tint: [0.98, 0.88, 0.70] }); k.at(T(0, 0, 0.033), () => write(k, 'paint_black', '海島', -widthOf('海島', 0.40) / 2, -0.20, 0.40, { w: 0.10 })); for (const x of [-0.75, 0.75]) k.sphere('rust', x, 0, 0.035, 0.022, 8); });

  // Canalones, bajantes y el roto que chorrea junto a la entrada
  const gy = ROOF.eave - 0.085;
  for (const [x, a, b] of [[ROOF.west - 0.02, ROOF.z0, ROOF.z1], [ROOF.east + 0.02, ROOF.z0, -303.1]]) { k.tube('steel', [[x, gy + 0.02, a], [x, gy - 0.02, b]], 0.062, 9, { tint: [0.52, 0.55, 0.56] }); for (let z = a + 0.5; z < b; z += 1.9) k.tube('steel_dark', [[x, gy - 0.07, z], [x + (x < cx ? 0.16 : -0.16), gy + 0.10, z]], 0.009, 5); }
  k.tube('steel', [[ROOF.east + 0.02, gy - 0.02, -303.1], [ROOF.east + 0.05, gy - 0.16, -302.3], [ROOF.east + 0.09, gy - 0.46, -301.6]], 0.062, 9, { tint: [0.58, 0.50, 0.44] });
  k.tube('steel', [[ROOF.east + 0.02, gy, -300.5], [ROOF.east + 0.02, gy - 0.01, ROOF.z1]], 0.062, 9, { tint: [0.52, 0.55, 0.56] });
  k.tube('steel_dark', [[ROOF.east + 0.02, gy - 0.05, -300.2], [x1 - 0.14, gy + 0.08, -300.2]], 0.011, 5);
  for (const [x, z] of [[ROOF.west - 0.02, ROOF.z1 - 0.1], [ROOF.east + 0.02, ROOF.z0 + 0.2]]) { k.tube('steel', [[x, gy, z], [x + (x < cx ? 0.22 : -0.22), gy - 0.32, z], [x + (x < cx ? 0.24 : -0.24), F + 0.20, z], [x + (x < cx ? 0.06 : -0.06), F + 0.05, z]], 0.045, 9, { tint: [0.5, 0.53, 0.55] }); }
  { const top = [ROOF.east + 0.09, gy - 0.48, -301.58];
    for (const [dx, dz, w] of [[0, 0, 0.032], [0.03, 0.04, 0.014], [-0.02, -0.03, 0.009], [0.012, -0.015, 0.006]]) k.tube('glass', Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [top[0] + dx * t + 0.16 * t, lerp(top[1], F + 0.02, t * t), top[2] + dz * t + 0.34 * t]; }), w, 7, { tint: [2.3, 2.5, 2.7] });
    wet(k, top[0] + 0.14, top[2] + 0.36, 0.60, 0.52, 47, F + 0.009, [0.14, 0.17, 0.2]);
    for (let i = 0; i < 3; i++) k.tube('glass', Array.from({ length: 21 }, (_, j) => { const a = j / 20 * 6.283; return [top[0] + 0.16 + Math.cos(a) * (0.07 + i * 0.09), F + 0.012, top[2] + 0.34 + Math.sin(a) * (0.07 + i * 0.09)]; }), 0.004, 3, { tint: [1.6, 1.7, 1.8] }); }
  // La plancha que falta, caída y apoyada contra el poste de fuera
  k.at(chain(T(427.05, F + 0.02, -300.9), RY(8), RZ(27)), () => { for (let j = 0; j < 12; j++) { const z = -0.56 + j * 0.095, h = (n) => (n % 2 ? 0.032 : 0); for (const [d, dir] of [[0, 1], [-0.007, -1]]) face(k, 'rust', [h(j) + d, 0, z], [h(j + 1) + d, 0, z + 0.095], [h(j + 1) + d, 1.62, z + 0.095], [h(j) + d, 1.62 - (j > 8 ? (j - 8) * 0.13 : 0), z], [dir, 0, 0], { tint: [1.1, 0.98, 0.92] }); } });

  // Bombillas con pantalla de esmalte
  for (const z of [-313.3, -304.6]) { k.tube('paint_black', [[cx, F + 2.93, z], [cx + 0.015, F + 2.55, z]], 0.006, 4); k.lathe('paint_green', cx + 0.015, F + 2.43, z, [[0.19, 0], [0.175, 0.02], [0.09, 0.085], [0.035, 0.11], [0.028, 0.15], [0.001, 0.152]], 20, { both: true }); k.sphere('glow_warm', cx + 0.015, F + 2.44, z, 0.042, 10); k.light(cx, F + 2.28, z, [1, 0.72, 0.40], 1.1, 7, { always: true }); }
}

// ------------------------------------------------------------------ Lo que hay en la nave
function gear(k) {
  const r = rng(4127), R = M.rail;
  // Barra de los chubasqueros y las botas alineadas debajo
  k.tube('steel', [[R.x, R.y + 0.012, -314.95], [R.x, R.y + 0.012, -310.25]], 0.016, 9, { tint: [0.7, 0.72, 0.74] });
  for (const z of [-314.92, -313.3, -310.3]) { k.tube('steel_dark', [[M.nave.x0 + 0.1, R.y + 0.012, z === -314.92 ? -314.92 : z], [R.x + 0.02, R.y + 0.012, z]], 0.012, 7); k.tube('steel_dark', [[R.x, R.y + 0.012, z], [R.x, F + 3.0, z]], 0.008, 5); }
  k.bbox('wood_dark', R.x - 0.28, F + 3.0, -312.6, 0.12, 0.10, 4.9, 0.01);
  R.z.forEach((z, i) => k.at(chain(T(R.x, R.y, z), RY(90 + r.r(-7, 7))), () => { hanger(k); sway(k, 3.4, () => raincoat(k, 'cloth_white', i % 2 ? BLACK : YELLOW, 3 + i)); }));
  R.z.forEach((z, i) => { for (const e of [-1, 1]) boot(k, R.x + 0.10 + r.r(-0.012, 0.012), z + e * 0.085, -90 + r.r(-5, 5), i % 3 === 1 ? 'paint_green' : 'paint_black', i % 3 === 1 ? [0.35, 0.4, 0.38] : [1, 1, 1]); });

  // Balanza, pizarra y la mesa del patrón
  k.at(T(424.25, F + 2.92, -309.0), () => scale(k, 2.92)); solid(k, 423.95, 424.55, F, F + 1.1, -309.3, -308.7);
  k.at(T(419.6, F + 1.56, -315.965), () => board(k));
  k.at(T(423.75, F, -315.68), () => desk(k)); solid(k, 423.18, 424.32, F, F + 0.8, -315.98, -315.38);
  k.at(chain(T(423.5, F, -314.95), RY(22)), () => stool(k));

  // Cajas de pescado apiladas, llenas y vacías
  const stack = (x, z, a, list) => { k.at(chain(T(x, F, z), RY(a)), () => list.forEach((o, i) => k.at(chain(T(r.r(-0.015, 0.015), i * 0.245, r.r(-0.015, 0.015)), RY(r.r(-4, 4))), () => foam(k, o)))); solid(k, x - 0.34, x + 0.34, F, F + list.length * 0.25, z - 0.25, z + 0.25); };
  stack(425.35, -314.4, 88, [{}, {}, {}, { tint: [0.9, 0.9, 0.86] }, { open: true, seed: 8 }]);
  stack(425.38, -313.55, 95, [{}, {}, {}]); stack(425.3, -312.7, 84, [{}, { open: true, seed: 12 }]);
  stack(424.4, -301.0, 6, [{}, {}]); stack(423.65, -300.95, -9, [{ open: true, seed: 22 }]);
  k.at(chain(T(424.9, F, -311.75), RY(70)), () => { for (let i = 0; i < 3; i++) k.at(chain(T(0, i * 0.31, 0), RY(i * 5 - 4)), () => C.woodCrate(k, { seed: 31 + i })); }); solid(k, 424.6, 425.2, F, F + 0.93, -312.1, -311.4);
  k.at(chain(T(419.0, F, -315.35), RY(12)), () => { C.woodCrate(k, { seed: 40 }); k.at(T(0.02, 0.31, 0), () => C.woodCrate(k, { seed: 41 })); }); solid(k, 418.65, 419.35, F, F + 0.62, -315.62, -315.08);
  // Mostrador de subasta: tablero bajo con las cajas del último lote
  k.at(chain(T(424.55, F, -305.4), RY(90)), () => { k.bbox('wood', 0, 0.50, 0, 2.30, 0.07, 0.80, 0.012, { tint: [0.72, 0.66, 0.58] }); for (const x of [-1.02, 0, 1.02]) for (const z of [-0.30, 0.30]) k.bbox('wood_dark', x, 0.24, z, 0.08, 0.48, 0.08, 0.01);
    for (const [x, s] of [[-0.74, 51], [0.0, 52], [0.72, 53]]) k.at(chain(T(x, 0.537, r.r(-0.04, 0.04)), RY(90 + r.r(-7, 7))), () => foam(k, { open: true, seed: s }));
    for (const x of [-0.37, 0.37]) { k.box('paper', x, 0.54, 0.31, 0.16, 0.002, 0.10, { ry: r.r(-12, 12) }); } });
  solid(k, 424.14, 424.96, F, F + 0.62, -306.56, -304.24);
  // Bieldos y bicheros apoyados en el poste, y una manguera enroscada
  for (const [z, a] of [[-304.44, 0.22], [-304.78, 0.30]]) { k.tube('bamboo', [[x1hook(a), F + 0.01, z], [M.nave.x1 - 0.22, F + 2.25, z + 0.10]], 0.019, 7, { tint: [1.2, 0.95, 0.7] }); k.tube('steel_dark', [[M.nave.x1 - 0.22, F + 2.25, z + 0.10], [M.nave.x1 - 0.215, F + 2.40, z + 0.11], [M.nave.x1 - 0.30, F + 2.43, z + 0.11], [M.nave.x1 - 0.34, F + 2.35, z + 0.11]], 0.011, 6); }
  for (let j = 0; j < 4; j++) k.tube('paint_blue', Array.from({ length: 29 }, (_, i) => { const a = i / 28 * 6.283; return [422.75 + Math.cos(a) * (0.30 - j * 0.028) + j * 0.01, F + 0.022 + j * 0.030, -300.75 + Math.sin(a) * (0.30 - j * 0.028)]; }), 0.021, 6);
  k.tube('paint_blue', [[423.05, F + 0.022, -300.75], [423.0, F + 0.022, -301.5], [422.3, F + 0.028, -302.2], [421.95, F + 0.022, -302.9]], 0.021, 6);
  // El rincón de las redes: caballete, montón, flotadores, banqueta y vasijas de pulpo
  k.at(chain(T(419.15, F, -303.5), RY(62)), () => netRack(k)); solid(k, 418.55, 419.75, F, F + 1.5, -304.5, -302.5);
  k.at(chain(T(418.35, F, -301.4), S(0.85)), () => C.netPile(k, rng(57))); solid(k, 417.9, 418.9, F, F + 0.4, -301.8, -300.95);
  k.at(chain(T(420.45, F, -303.3), RY(-25)), () => stool(k));
  [[419.6, -300.8, 0.17], [419.95, -301.05, 0.12], [419.5, -301.25, 0.11], [420.3, -300.7, 0.10]].forEach(([x, z, R], i) => k.at(T(x, F - 0.005, z), () => C.glassFloat(k, R, i % 2 ? 'glass_blue' : 'glass_green')));
  for (let i = 0; i < 9; i++) { const lay = i < 5 ? 0 : i < 8 ? 1 : 2, n = i - [0, 5, 8][lay]; k.at(chain(T(425.55 - lay * 0.01, F + lay * 0.205, -302.9 - n * 0.27 - lay * 0.135), RY(r.r(-40, 40))), () => C.octopusPot(k)); }
  solid(k, 425.4, 425.72, F, F + 0.6, -304.1, -302.75);
  for (const [x, z, m] of [[423.35, -311.6, 'paint_blue'], [418.9, -307.6, 'paint_teal']]) { k.at(T(x, F, z), () => C.bucket(k, { mat: m, water: true })); }
}
function x1hook(a) { return M.nave.x1 - 0.22 - a * 2.4; }

// ------------------------------------------------------------------ La cámara
const shoes = [
  // はな: sandalias rojas de niña
  (k) => { for (const s of [-1, 1]) k.at(T(s * 0.050, 0, 0), () => { k.bbox('wood_dark', 0, 0.011, 0, 0.062, 0.022, 0.15, 0.009); k.bbox('paint_red', 0, 0.026, 0, 0.060, 0.010, 0.146, 0.004); k.tube('paint_red', [[-0.028, 0.028, -0.025], [0, 0.056, -0.022], [0.028, 0.028, -0.025]], 0.0055, 6); k.tube('paint_red', [[-0.028, 0.028, 0.050], [0, 0.062, 0.052], [0.028, 0.028, 0.050]], 0.0048, 6); k.sphere('brass', 0.024, 0.040, -0.024, 0.005, 6); }); },
  // げんぞう: botas de goma
  (k) => { for (const s of [-1, 1]) k.at(chain(T(s * 0.068, 0, 0), RY(180)), () => { k.bbox('paint_black', 0, 0.046, 0.04, 0.112, 0.082, 0.24, 0.035); k.lathe('paint_black', 0, 0.06, -0.028, [[0.056, 0], [0.052, 0.07], [0.060, 0.20], [0.068, 0.30], [0.056, 0.31], [0.053, 0.24]], 14); k.cyl('dark', 0, 0.28, -0.028, 0.054, 0.054, 0.004, 12); }); },
  // きよ: geta
  (k) => C.geta(k, { mat: 'paint_black', turn: 0 }),
  // さとる: zapatos de lona con cordones
  (k) => { for (const s of [-1, 1]) k.at(T(s * 0.066, 0, 0), () => { k.bbox('steel_white', 0, 0.015, 0, 0.098, 0.030, 0.255, 0.012, { tint: [0.9, 0.87, 0.78] }); k.bbox('cloth_indigo', 0, 0.056, -0.035, 0.090, 0.056, 0.17, 0.027, { tint: [0.8, 0.8, 0.8] }); k.bbox('cloth_indigo', 0, 0.074, 0.062, 0.088, 0.085, 0.105, 0.030, { tint: [0.8, 0.8, 0.8] }); k.cyl('dark', 0, 0.116, 0.068, 0.030, 0.030, 0.003, 12); for (let i = 0; i < 4; i++) k.tube('paper', [[-0.028, 0.087, -0.075 + i * 0.024], [0.028, 0.087, -0.063 + i * 0.024]], 0.0032, 4); }); },
  // おつね: zori
  (k) => C.zori(k),
];
function coldRoom(k) {
  const r = rng(1961), Q = M.room, D = M.door, H = Q.h, T_ = 0.40, cx = M.cx;
  const wall = { tess: 1.0, tint: [0.66, 0.73, 0.82] };
  // Paredes gruesas con su puerta y el techo
  const W = (a, b, c, d, y0 = F - 0.02, y1 = F + H) => { block(k, 'concrete_white', a, b, y0, y1, c, d, wall); solid(k, a, b, y0, y1, c, d); };
  W(Q.x0 - T_, Q.x0, Q.z0 - T_, Q.z1 + T_); W(Q.x1, Q.x1 + T_, Q.z0 - T_, Q.z1 + T_); W(Q.x0, Q.x1, Q.z0 - T_, Q.z0);
  W(Q.x0, D.x0, Q.z1, Q.z1 + T_); W(D.x1, Q.x1, Q.z1, Q.z1 + T_); W(D.x0, D.x1, Q.z1, Q.z1 + T_, F + D.h, F + H);
  block(k, 'concrete_old', Q.x0 - T_ - 0.04, Q.x1 + T_ + 0.04, F + H - 0.01, F + H + 0.22, Q.z0 - T_ - 0.04, Q.z1 + T_ + 0.04, { tess: 1.1, tint: [0.86, 0.9, 0.92] }); solid(k, Q.x0 - T_, Q.x1 + T_, F + H, F + H + 0.22, Q.z0 - T_, Q.z1 + T_);
  // Zócalo manchado, humedades y marco de acero del hueco
  for (const [a, b] of [[Q.x0 - T_, D.x0 - 0.10], [D.x1 + 0.10, Q.x1 + T_]]) block(k, 'concrete_old', a - 0.004, b + 0.004, F, F + 0.24, Q.z1 + T_ - 0.01, Q.z1 + T_ + 0.014, { tess: 1.0 });
  for (const x of [D.x0 - 0.045, D.x1 + 0.045]) k.bbox('steel', x, F + D.h / 2, Q.z1 + T_ + 0.006, 0.09, D.h + 0.02, 0.028, 0.006, { tint: [0.7, 0.72, 0.74] });
  k.bbox('steel', (D.x0 + D.x1) / 2, F + D.h + 0.05, Q.z1 + T_ + 0.007, D.x1 - D.x0 + 0.20, 0.10, 0.03, 0.006, { tint: [0.7, 0.72, 0.74] });
  k.bbox('steel_dark', (D.x0 + D.x1) / 2, F + 0.004, Q.z1 + T_ / 2, D.x1 - D.x0, 0.012, T_, 0.004);
  // Base de la palanca, junto a la puerta
  const L = M.lever; k.bbox('steel_dark', L[0], L[1], Q.z1 + T_ + 0.012, 0.15, 0.24, 0.028, 0.006); for (const y of [-0.09, 0.09]) for (const x of [-0.05, 0.05]) k.sphere('steel', L[0] + x, L[1] + y, Q.z1 + T_ + 0.028, 0.008, 6);
  k.tube('steel_dark', [[L[0], L[1] + 0.14, Q.z1 + T_ + 0.01], [L[0], F + D.h + 0.14, Q.z1 + T_ + 0.015], [D.x1 - 0.2, F + D.h + 0.15, Q.z1 + T_ + 0.015]], 0.011, 6);
  // Suelo de dentro
  block(k, 'concrete', Q.x0, Q.x1, F - 0.02, F + 0.006, Q.z0, Q.z1, { tess: 1.0, tint: [0.52, 0.59, 0.68] });
  [[420.2, -318.4, 0.8, 0.9], [422.8, -317.6, 1.0, 0.6], [421.6, -320.0, 0.7, 0.45]].forEach(([x, z, a, b], i) => wet(k, x, z, a, b, 90 + i, F + 0.008 + i * 0.0006, [0.2, 0.23, 0.27]));

  // Cortina de tiras, con dos apartadas
  k.bbox('steel', (D.x0 + D.x1) / 2, F + D.h + 0.015, Q.z1 - 0.025, D.x1 - D.x0 + 0.16, 0.07, 0.07, 0.01);
  for (let i = 0; i < 10; i++) {
    const x = D.x0 - 0.02 + i * 0.132, z = Q.z1 - 0.02 - (i % 2) * 0.014, part = i === 4 ? -0.20 : i === 5 ? 0.19 : i === 3 ? -0.09 : i === 6 ? 0.08 : r.r(-0.012, 0.012);
    const P = (dx, v) => [x + dx + part * v * v, F + D.h - v * (D.h - 0.07), z - v * v * Math.abs(part) * 0.5];
    for (let j = 0; j < 5; j++) { const a = j / 5, b = (j + 1) / 5; face(k, 'glass', P(0, b), P(0.145, b), P(0.145, a), P(0, a), [0, 0, 1], { tint: [1.35, 1.4, 1.45] }); face(k, 'glass', P(0.02, b), P(0.125, b), P(0.125, a), P(0.02, a), [0, 0, -1], { tint: [1.6, 1.65, 1.7] }); }
    for (const dx of [0.002, 0.143]) k.tube('glass', Array.from({ length: 6 }, (_, j) => P(dx, j / 5)), 0.0035, 3, { tint: [1.8, 1.9, 2.0] });
  }

  // Bloques de hielo sobre tarima, envueltos en paja
  const ice = (x, y, z, sx, sy, sz, ry) => k.at(chain(T(x, y, z), RY(ry)), () => { k.bbox('tile', 0, sy / 2, 0, sx * 0.62, sy * 1.02, sz * 0.62, 0.05, { tint: [0.80, 0.86, 0.93] }); k.bbox('glass_blue', 0, sy / 2, 0, sx, sy, sz, 0.035, { tint: [1.55, 1.25, 1.10] }); });
  const straw = (x, y, z, rx, rz, n, h = 0.006) => { for (let i = 0; i < n; i++) { const px = x + r.r(-rx, rx), pz = z + r.r(-rz, rz), a = r.r(0, 6.283), l = r.r(0.05, 0.14), py = y + r.r(0, h); k.tube('bamboo', [[px - Math.cos(a) * l, py, pz - Math.sin(a) * l], [px, py + r.r(0.004, 0.02), pz], [px + Math.cos(a) * l, py, pz + Math.sin(a) * l]], 0.0034, 3, { tint: [1.75, 1.35, 0.62] }); } };
  for (let i = 0; i < 9; i++) k.box('wood_grey', Q.x0 + 0.48, F + 0.075, -320.55 + i * 0.40, 0.86, 0.035, 0.30, { tint: [0.8, 0.8, 0.82] });
  for (const x of [Q.x0 + 0.12, Q.x0 + 0.80]) k.box('wood_dark', x, F + 0.03, -318.95, 0.09, 0.062, 3.6);
  for (const [z, n] of [[-320.45, 3], [-319.72, 3], [-318.99, 2], [-318.26, 2], [-317.53, 1]]) for (let j = 0; j < n; j++) { ice(Q.x0 + 0.46 + r.r(-0.03, 0.03), F + 0.09 + j * 0.375, z + r.r(-0.02, 0.02), 0.58, 0.37, 0.66, r.r(-3, 3)); if (j === n - 1) straw(Q.x0 + 0.48, F + 0.086 + n * 0.375, z, 0.24, 0.26, 55, 0.006); }
  solid(k, Q.x0, Q.x0 + 0.92, F, F + 1.2, -320.85, -317.15);
  straw(Q.x0 + 0.78, F + 0.012, -318.9, 0.34, 1.9, 170);
  // Arcón de serrín y un bloque a medio cortar con la sierra
  ice(424.25, F + 0.09, -317.25, 0.62, 0.40, 0.55, 8); k.box('wood_grey', 424.25, F + 0.045, -317.25, 0.74, 0.09, 0.64); straw(424.25, F + 0.012, -317.25, 0.46, 0.44, 90, 0.012); solid(k, 423.9, 424.6, F, F + 0.5, -317.6, -316.9);
  k.at(chain(T(424.2, F + 0.52, -317.2), RY(30), RZ(-4)), () => { k.box('steel', 0, 0, 0, 0.52, 0.09, 0.004); for (let i = 0; i < 24; i++) k.tri('steel', [-0.25 + i * 0.0208, -0.045, 0], [-0.24 + i * 0.0208, -0.068, 0], [-0.229 + i * 0.0208, -0.045, 0]); k.tube('wood', [[0.26, 0.045, 0], [0.34, 0.05, 0], [0.34, -0.05, 0], [0.26, -0.045, 0]], 0.016, 7); });

  // Barras de ganchos colgadas del techo
  for (const x of [424.25, 419.5]) {
    const y = F + 2.18; k.tube('steel', [[x, y, -320.7], [x, y, -317.0]], 0.018, 9);
    for (const z of [-320.5, -318.85, -317.2]) k.tube('steel_dark', [[x, y, z], [x, F + H, z]], 0.009, 6);
    for (let i = 0; i < 8; i++) { const z = -320.3 + i * 0.44 + r.r(-0.05, 0.05), l = i % 3 === 1 ? 0.30 : 0.14; k.tube('steel', [[x - 0.03, y - 0.005, z], [x - 0.012, y + 0.026, z], [x + 0.012, y + 0.026, z], [x + 0.022, y - 0.002, z], [x + 0.002, y - 0.05, z], [x, y - l, z], [x + 0.012, y - l - 0.045, z], [x + 0.045, y - l - 0.052, z], [x + 0.062, y - l - 0.02, z], [x + 0.058, y - l + 0.012, z]], 0.0065, 6); if (i === 2) k.tube('rope', [[x + 0.04, y - l - 0.04, z], [x + 0.07, y - 0.52, z + 0.02], [x + 0.03, y - 0.74, z - 0.03], [x + 0.06, y - 0.95, z + 0.01]], 0.011, 6); }
  }

  // Serpentín escarchado en la pared del este, con sus carámbanos, y debajo dos cajas olvidadas
  { const x = Q.x1 - 0.07, pts = []; for (let i = 0; i < 6; i++) { const y = F + 1.05 + i * 0.16, a = i % 2 ? -318.35 : -320.45, b = i % 2 ? -320.45 : -318.35; pts.push([x, y, a], [x, y, b]); }
    k.tube('steel', pts, 0.028, 8, { tint: [0.78, 0.84, 0.9] }); k.tube('steel', [pts[11], [x, F + 2.4, pts[11][2]], [Q.x1 + 0.02, F + 2.42, pts[11][2]]], 0.028, 8);
    for (const z of [-320.3, -319.4, -318.5]) { k.box('steel_dark', Q.x1 - 0.035, F + 1.45, z, 0.05, 1.02, 0.045); }
    for (let i = 0; i < 260; i++) k.sphere('paper', x + r.r(-0.03, 0.01), F + 1.05 + Math.floor(r() * 6) * 0.16 + r.r(0.012, 0.032), r.r(-320.4, -318.4), r.r(0.006, 0.017), 5, { sy: 0.7, tint: [1.35, 1.45, 1.55] });
    for (let i = 0; i < 38; i++) { const h = r.r(0.04, 0.17); k.lathe('glass_blue', x + r.r(-0.015, 0.015), F + 1.03 - h, r.r(-320.4, -318.4), [[0.001, 0], [0.005, h * 0.45], [0.012, h]], 6, { tint: [1.6, 1.35, 1.15] }); } }
  for (const [y, a, o] of [[0, 92, {}], [0.245, 86, { open: true, seed: 66 }]]) k.at(chain(T(Q.x1 - 0.27, F + 0.006 + y, -319.55), RY(a)), () => foam(k, o));
  solid(k, Q.x1 - 0.5, Q.x1, F, F + 0.5, -319.9, -319.2);
  // Escarcha que trepa por las esquinas
  { let n = 0; const rime = (p, u, out, h) => { for (let i = 0; i < 46; i++) { const a = r() ** 1.5, b = r() ** 1.8 * (1 - a * 0.7), R = r.r(0.05, 0.17) * (1 - b * 0.55), d = 0.0025 + (n++ % 97) * 0.00011, c = [p[0] + u[0] * a + out[0] * d, p[1] + h * b + 0.04, p[2] + u[2] * a + out[2] * d], side = [u[0] && Math.sign(u[0]), u[2] && Math.sign(u[2])], P = Array.from({ length: 9 }, (_, j) => { const q = j / 9 * 6.283, m = R * r.r(0.35, 1.25); return [c[0] + side[0] * Math.cos(q) * m, Math.max(F + 0.01, c[1] + Math.sin(q) * m), c[2] + side[1] * Math.cos(q) * m]; }), t = r.r(1.9, 2.5); for (let j = 0; j < 9; j++) face(k, 'glass', c, P[j], P[(j + 1) % 9], c, out, { tint: [t * 0.95, t, t * 1.05] }); } };
    rime([Q.x0, F, Q.z0], [1.7, 0, 0], [0, 0, 1], 1.5); rime([Q.x1, F, Q.z0], [-1.7, 0, 0], [0, 0, 1], 1.7);
    rime([Q.x0, F, Q.z1], [0, 0, -1.4], [1, 0, 0], 1.2); rime([Q.x1, F, Q.z1], [0, 0, -1.4], [-1, 0, 0], 1.4); }
  // Termómetro de esfera junto a la puerta, bajo cero
  k.at(chain(T(422.75, F + 1.52, Q.z1), RY(180)), () => { k.at(RX(90), () => { k.cyl('steel_dark', 0, 0, 0, 0.13, 0.13, 0.04, 24); k.cyl('steel_white', 0, 0.038, 0, 0.108, 0.108, 0.006, 24); }); for (let i = 0; i < 13; i++) { const a = (210 - i * 20) / 57.2958; k.box('dark', Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0.046, 0.005, i % 3 ? 0.014 : 0.026, 0.002, { rz: a * 57.2958 - 90 }); } k.tube('paint_red', [[0.018, 0.012, 0.050], [-0.070, -0.040, 0.050]], 0.0045, 5); k.sphere('brass', 0, 0, 0.05, 0.012, 8); k.at(T(0, 0, 0.0475), () => write(k, 'paint_black', '-9', -0.030, -0.065, 0.032, { w: 0.14 })); });

  // La repisa: cinco tablillas, sal y el arroz de hoy
  const y = F + 1.06, z0 = Q.z0;
  k.bbox('wood', cx + 0.05, y, z0 + 0.19, 3.30, 0.045, 0.40, 0.008, { tint: [1.05, 0.92, 0.74] });
  for (const x of [cx - 1.45, cx + 0.05, cx + 1.55]) { k.box('wood', x, y - 0.16, z0 + 0.015, 0.06, 0.28, 0.035); k.tube('wood', [[x, y - 0.29, z0 + 0.02], [x, y - 0.03, z0 + 0.30]], 0.022, 5); }
  const top = y + 0.021;
  NAMES.forEach((name, i) => {
    const x = cx - 1.20 + i * 0.60;
    k.at(T(x, top, z0 + 0.13), () => {
      k.bbox('wood_dark', 0, 0.022, 0, 0.18, 0.046, 0.11, 0.008); k.bbox('wood', 0, 0.225, 0, 0.14, 0.37, 0.028, 0.008, { tint: [1.35, 1.18, 0.92] });
      k.at(chain(T(0, 0.408, 0), RX(90)), () => k.cyl('wood', 0, -0.014, 0, 0.070, 0.070, 0.028, 20, { tint: [1.35, 1.18, 0.92] }));
    });
  });
  // Los nombres, escritos de arriba abajo sobre la cara de cada tablilla
  NAMES.forEach((name, i) => { const x = cx - 1.20 + i * 0.60, s = Math.min(0.076, 0.33 / name.length / 1.10); k.at(T(x, top, z0 + 0.1465), () => [...name].forEach((ch, j) => write(k, 'paint_black', ch, -s * 0.46, 0.215 + (name.length / 2 - j - 1) * s * 1.10 + s * 0.08, s, { w: 0.11 }))); });
  for (const x of [cx - 1.50, cx + 1.22]) { k.lathe('steel_white', x, top - 0.003, z0 + 0.27, [[0.001, 0.004], [0.048, 0], [0.066, 0.016], [0.056, 0.016], [0.001, 0.010]], 18); k.lathe('paper', x, top + 0.008, z0 + 0.27, [[0.040, 0], [0.026, 0.028], [0.001, 0.068]], 14, { tint: [1.25, 1.27, 1.3] }); }
  k.at(T(cx, top, z0 + 0.29), () => {
    k.lathe('steel_white', 0, -0.003, 0, [[0.001, 0.006], [0.036, 0], [0.038, 0.018], [0.080, 0.075], [0.084, 0.085], [0.074, 0.085], [0.060, 0.060], [0.001, 0.050]], 24);
    k.tube('paint_blue', Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 6.283; return [Math.cos(a) * 0.080, 0.072, Math.sin(a) * 0.080]; }), 0.0042, 4);
    k.lathe('paper', 0, 0.062, 0, [[0.072, 0], [0.060, 0.035], [0.030, 0.056], [0.001, 0.062]], 18, { tint: [1.3, 1.3, 1.28] });
    for (let i = 0; i < 90; i++) { const a = r.r(0, 6.283), q = Math.sqrt(r()) * 0.062; k.sphere('paper', Math.cos(a) * q, 0.066 + 0.055 * (1 - (q / 0.072) ** 2), Math.sin(a) * q, 0.0062, 5, { sy: 0.65, tint: [1.4, 1.4, 1.36] }); }
  });
  for (let i = 0; i < 60; i++) k.box('paper', cx + r.r(-1.6, 1.7), top + 0.001, z0 + r.r(0.27, 0.37), 0.007, 0.004, 0.007, { ry: r.r(0, 90), tint: [1.5, 1.5, 1.55] });
  // Cuerda con sus papeles sobre las tablillas
  const rope = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [cx - 1.6 + t * 3.3, F + 2.02 - 0.15 * 4 * t * (1 - t), z0 + 0.018 + 0.03 * 4 * t * (1 - t)]; }); k.tube('rope', rope, 0.020, 7, { tint: [1.3, 1.15, 0.8] });
  for (const i of [4, 8, 12, 16, 20]) { const p = rope[i], z = p[2] + 0.018, X = (j) => p[0] - 0.03 + (j % 2) * 0.034; for (let j = 0; j < 3; j++) { const yy = p[1] - 0.008 - j * 0.07; face(k, 'paper', [X(j), yy, z], [X(j) + 0.055, yy, z], [X(j + 1) + 0.055, yy - 0.07, z], [X(j + 1), yy - 0.07, z], [0, 0, 1], { tint: [1.2 - j * 0.05, 1.2 - j * 0.05, 1.18 - j * 0.05] }); } }
  // Los zapatos, alineados y mirando a la pared
  shoes.forEach((fn, i) => k.at(T(cx - 1.20 + i * 0.60, F + 0.006, z0 + 0.52), () => fn(k)));
  solid(k, cx - 1.65, cx + 1.75, F, F + 1.1, z0, z0 + 0.40);

  // Fluorescente del techo: la carcasa; el tubo y su luz los gobierna IceStore
  k.bbox('steel_white', cx, F + H - 0.035, -318.9, 1.30, 0.06, 0.16, 0.012, { tint: [0.8, 0.82, 0.84] }); for (const x of [-0.61, 0.61]) k.bbox('steel', cx + x, F + H - 0.085, -318.9, 0.045, 0.06, 0.07, 0.008);
  // Bruma a ras de suelo, en capas bajas de cara a la puerta
  for (let i = 0; i < 9; i++) { const z = Q.z0 + 0.55 + i * 0.45, h = 0.20 + 0.07 * Math.sin(i * 2.1); face(k, 'steam', [Q.x0 + 0.04 + 0.5 * (i % 3) * 0.3, F, z], [Q.x1 - 0.04 - 0.4 * ((i + 1) % 3) * 0.3, F, z], [Q.x1 - 0.04 - 0.4 * ((i + 1) % 3) * 0.3, F + h, z], [Q.x0 + 0.04 + 0.5 * (i % 3) * 0.3, F + h, z], [0, 0, 1], { unit: true }); }

  // Lo arrimado por fuera: remos y boyas en el costado de poniente, cajas y un rollo de cabo detrás
  { const x = Q.x0 - T_, z = Q.z0 - T_;
    for (const [dz, lean] of [[-319.9, 0.30], [-319.55, 0.36]]) { k.tube('wood', [[x - lean, F + 0.01, dz], [x - 0.02, F + 2.25, dz + 0.05]], 0.022, 8, { tint: [0.9, 0.76, 0.6] }); k.at(chain(T(x - lean * 0.9, F + 0.24, dz + 0.005), RZ(-lean * 25)), () => k.bbox('wood', 0, 0, 0, 0.030, 0.52, 0.13, 0.012, { tint: [0.8, 0.66, 0.5] })); }
    k.tube('steel_dark', [[x, F + 1.86, -318.7], [x, F + 1.86, -317.0]], 0.012, 6);
    [[-318.5, 0.15], [-318.08, 0.12], [-317.7, 0.17], [-317.25, 0.11]].forEach(([dz, R], i) => { k.tube('rope', [[x - 0.012, F + 1.86, dz], [x - R * 0.9, F + 1.62, dz]], 0.007, 4); k.at(T(x - R - 0.012, F + 1.62 - R * 2, dz), () => C.glassFloat(k, R, i % 2 ? 'glass_blue' : 'glass_green')); });
    for (const [dx, h, a] of [[420.2, 3, 2], [420.95, 2, -6]]) { for (let i = 0; i < h; i++) k.at(chain(T(dx, F + i * 0.305, z - 0.19), RY(a + i * 3)), () => C.woodCrate(k, { seed: 70 + i + h })); solid(k, dx - 0.32, dx + 0.32, F, F + h * 0.3, z - 0.36, z); }
    for (let j = 0; j < 5; j++) k.tube('rope', Array.from({ length: 29 }, (_, i) => { const a = i / 28 * 6.283; return [423.4 + Math.cos(a) * (0.34 - j * 0.028), F + 0.02 + j * 0.036, z - 0.40 + Math.sin(a) * (0.34 - j * 0.028)]; }), 0.022, 6);
    k.tube('steel', [[x + 0.3, F + H + 0.1, z - 0.045], [x + 0.3, F + 0.18, z - 0.06], [x + 0.24, F + 0.04, z - 0.2]], 0.036, 8, { tint: [0.55, 0.58, 0.6] });
    wet(k, x + 0.2, z - 0.42, 0.42, 0.28, 101, F + 0.007, [0.14, 0.17, 0.2]); }

  // El compresor, fuera, con sus tubos y el goteo
  k.at(T(Q.x1 + T_ + 0.31, F, -318.9), () => {
    k.box('concrete_old', 0, 0.06, 0, 0.62, 0.13, 1.25); k.bbox('steel_white', 0, 0.55, 0, 0.56, 0.86, 1.15, 0.03, { tint: [0.66, 0.70, 0.68] });
    k.at(chain(T(0.288, 0.58, -0.22), RZ(-90)), () => { k.cyl('dark', 0, -0.01, 0, 0.27, 0.27, 0.014, 24); for (const q of [0.08, 0.15, 0.22, 0.27]) k.tube('steel', Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 6.283; return [Math.cos(a) * q, 0.022, Math.sin(a) * q]; }), 0.006, 4); for (let i = 0; i < 4; i++) { const a = i / 4 * 3.1416; k.tube('steel', [[Math.cos(a) * 0.27, 0.024, Math.sin(a) * 0.27], [-Math.cos(a) * 0.27, 0.024, -Math.sin(a) * 0.27]], 0.005, 4); } });
    for (let i = 0; i < 9; i++) k.box('dark', 0.282, 0.30 + i * 0.065, 0.32, 0.006, 0.022, 0.36);
    for (const [z, y0, m] of [[0.30, 1.30, 'brass'], [0.44, 1.60, 'rust']]) k.tube(m, [[0.05, 0.96, z], [0.05, y0, z], [-0.33, y0 + 0.04, z]], 0.022, 9);
    k.tube('paint_black', [[-0.1, 0.9, -0.5], [-0.2, 1.25, -0.72], [-0.30, 2.1, -0.75]], 0.014, 7);
  });
  solid(k, Q.x1 + T_, Q.x1 + T_ + 0.62, F, F + 1.0, -319.5, -318.3);
  wet(k, Q.x1 + T_ + 0.55, -318.1, 0.35, 0.5, 99, F + 0.006);
}

export function market(k) { shed(k); gear(k); coldRoom(k); }
