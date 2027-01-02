// Remate del puerto, la escalera y la calle: barcas, muelle, escalones, miradores, la vida de cada casa y lo que llena los interiores.
// Todo se ve desde +z en su sistema local; las piezas de mundo reciben coordenadas absolutas.
import { T, RY, RX, RZ, S, chain, rng, lerp, clamp } from './lib.mjs';
import * as C from './clutter.mjs';
import * as K from './kit.mjs';
import * as L from './layout.mjs';
import { H } from './terrain.mjs';
import { lines, poster, centred } from './glyphs.mjs';

const WARM = [1, 0.72, 0.40], WD = 'wood_dark';
const shade = (v, a = 1) => [v * a, v * a, v * a];
// Esfera con las caras que pide su tamaño.
const ball = (k, mat, x, y, z, r, seg = 12, o) => k.sphere(mat, x, y, z, r, Math.min(seg, r < 0.065 ? 6 : r < 0.12 ? 10 : seg), o);
// Tubos y tornos: lo fino lleva pocos lados.
const pipe = (k, mat, pts, r, seg = 6, o) => { const m = Array.isArray(r) ? Math.max(...r) : r; return k.tube(mat, pts, r, Math.min(seg, m < 0.008 ? 3 : m < 0.018 ? 4 : m < 0.035 ? 5 : seg), o); };
const turned = (k, mat, x, y, z, prof, seg = 12, o) => { const m = Math.max(...prof.map((p) => p[0])); return k.lathe(mat, x, y, z, prof, Math.min(seg, m < 0.06 ? 7 : m < 0.14 ? 10 : seg), o); };

// ------------------------------------------------------------------ Trazos, carteles y piezas comunes
const STROKES = {
  '夏': [[[0.08, 0.96], [0.92, 0.96]], [[0.50, 0.96], [0.43, 0.86]], [[0.28, 0.84], [0.28, 0.42]], [[0.28, 0.84], [0.72, 0.84], [0.72, 0.42]], [[0.28, 0.70], [0.72, 0.70]], [[0.28, 0.56], [0.72, 0.56]], [[0.28, 0.42], [0.72, 0.42]], [[0.44, 0.40], [0.30, 0.24], [0.08, 0.10]], [[0.40, 0.30], [0.70, 0.30], [0.48, 0.14], [0.12, 0.0]], [[0.38, 0.22], [0.66, 0.06], [0.96, 0.02]]],
  '月': [[[0.28, 0.96], [0.28, 0.34], [0.14, 0.02]], [[0.28, 0.96], [0.76, 0.96], [0.76, 0.06], [0.64, 0.08]], [[0.28, 0.68], [0.76, 0.68]], [[0.28, 0.42], [0.76, 0.42]]],
  '日': [[[0.24, 0.94], [0.24, 0.04]], [[0.24, 0.94], [0.76, 0.94], [0.76, 0.04]], [[0.24, 0.50], [0.76, 0.50]], [[0.24, 0.08], [0.76, 0.08]]],
  '8': [[[0.50, 0.52], [0.24, 0.66], [0.26, 0.88], [0.50, 1.0], [0.74, 0.88], [0.76, 0.66], [0.50, 0.52], [0.20, 0.34], [0.22, 0.10], [0.50, 0.0], [0.78, 0.10], [0.80, 0.34], [0.50, 0.52]]],
  '1': [[[0.30, 0.80], [0.52, 1.0], [0.52, 0.0]]],
  '5': [[[0.74, 1.0], [0.26, 1.0], [0.20, 0.56], [0.52, 0.64], [0.76, 0.48], [0.76, 0.18], [0.48, 0.0], [0.18, 0.10]]],
};
// Cinta plana entre dos puntos del plano xy, mirando a +z.
const dash = (k, mat, a, b, t, z, o) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * t / 2, ny = dx / l * t / 2, ex = dx / l * t * 0.4, ey = dy / l * t * 0.4; k.quad(mat, [a[0] - ex - nx, a[1] - ey - ny, z], [b[0] + ex - nx, b[1] + ey - ny, z], [b[0] + ex + nx, b[1] + ey + ny, z], [a[0] - ex + nx, a[1] - ey + ny, z], o); };
const glyph = (k, mat, ch, x, y, s, z, t = 0.085) => STROKES[ch].forEach((st, j) => { for (let i = 1; i < st.length; i++) dash(k, mat, [x + st[i - 1][0] * s * 0.9, y + st[i - 1][1] * s], [x + st[i][0] * s * 0.9, y + st[i][1] * s], s * t, z + j * 0.00003 + i * 0.000002); });
const word = (k, mat, text, x, y, s, z) => [...text].forEach((c, i) => glyph(k, mat, c, x + (i - text.length / 2) * s * 1.02, y, s, z));
const fill = (k, mat, pts, z, tint) => { for (let i = 1; i < pts.length - 1; i++) k.tri(mat, [pts[0][0], pts[0][1], z], [pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z], { tint }); };
const ring = (x, y, rx, ry, n = 18, a0 = 0, a1 = 6.2832) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

/** Cartel de la Noche de la Marea: luna, olas y la fecha. Ancho 0,58 y alto 0,84, mirando a +z. */
export const tidePoster = (k, x, y, z, o = {}) => k.at(chain(T(x, y, z), RZ(o.tilt || 0), S(o.s || 1)), () => {
  const t = o.faded ?? 1, c = (r, g, b) => [r * t, g * t, b * t];
  k.box('paper', 0, 0, 0, 0.58, 0.84, 0.006, { tint: c(1, 0.96, 0.86) });
  k.quad('petal', [-0.26, -0.16, 0.0042], [0.26, -0.16, 0.0042], [0.26, 0.38, 0.0042], [-0.26, 0.38, 0.0042], { tint: c(0.06, 0.10, 0.30) });
  fill(k, 'petal', ring(0.12, 0.27, 0.075, 0.075), 0.0050, c(1.0, 0.86, 0.46));
  for (let j = 0; j < 4; j++) { const yy = -0.12 + j * 0.055; for (let i = 0; i < 4 + (j % 2); i++) { const xx = -0.25 + i * 0.12 + (j % 2) * -0.0; const p = ring(xx + 0.055, yy, 0.055, 0.035, 8, 0.25, 2.9).filter(([px]) => px > -0.255 && px < 0.255); for (let q = 1; q < p.length; q++) dash(k, 'paper', p[q - 1], p[q], 0.011, 0.0056 + j * 0.0002, { tint: c(0.75, 0.88, 1.0) }); } }
  word(k, 'paint_cream', '夏', -0.02, 0.15, 0.17, 0.0068);
  k.at(T(0, -0.30, 0.0045), () => word(k, 'paint_red', '8月15日', 0, 0, 0.088, 0));
  lines(k, 'paint_black', -0.22, -0.345, 0.44, 2, 0.030, rng(o.seed || 8));
  centred(k, 'paint_black', '海島', -0.235, 0.060, { w: 0.09 });
});

/** Ventilador de pie o de mesa: base con botones, columna, motor, jaula de varillas y aspas. Mira a +z. */
export const standFan = (k, h = 1.02, s = 1, mat = 'paint_blue') => k.at(S(s), () => {
  turned(k, 'steel_white', 0, 0, 0, [[0.001, 0], [0.18, 0], [0.185, 0.015], [0.16, 0.04], [0.05, 0.065], [0.03, 0.08]], 20);
  for (let i = -1; i <= 1; i++) k.cyl(i ? 'steel' : 'paint_red', i * 0.035, 0.05, 0.11, 0.012, 0.012, 0.022, 8);
  k.cyl('steel', 0, 0.06, 0, 0.018, 0.018, h - 0.14, 10); k.cyl('steel_white', 0, 0.06, 0, 0.027, 0.027, (h - 0.14) * 0.5, 10);
  k.at(T(0, h, 0), () => {
    k.at(chain(T(0, 0, -0.07), RX(90)), () => turned(k, 'steel_white', 0, -0.08, 0, [[0.001, 0], [0.05, 0.012], [0.072, 0.06], [0.072, 0.12], [0.03, 0.14]], 16));
    pipe(k, 'steel_white', [[0, -0.09, -0.07], [0, 0, -0.08]], 0.02, 8);
    const R = 0.215, hoop = (r, z, t) => pipe(k, 'steel', ring(0, 0, r, r, 28).map(([x, y]) => [x, y, z]), t, 5);
    hoop(R, 0.05, 0.006); hoop(R * 0.62, 0.092, 0.0028); hoop(R * 0.62, -0.002, 0.0028);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, c = Math.cos(a), q = Math.sin(a); pipe(k, 'steel', [[c * 0.04, q * 0.04, 0.108], [c * R * 0.65, q * R * 0.65, 0.096], [c * R, q * R, 0.05], [c * R * 0.62, q * R * 0.62, -0.002], [c * 0.07, q * 0.07, -0.012]], 0.0022, 3); }
    k.at(chain(T(0, 0, 0.11), RX(90)), () => turned(k, 'paint_teal', 0, -0.006, 0, [[0.048, 0], [0.042, 0.012], [0.001, 0.016]], 16));
    k.at(chain(T(0, 0, 0.045), RX(90)), () => turned(k, mat, 0, -0.03, 0, [[0.035, 0], [0.032, 0.05], [0.001, 0.055]], 12));
    for (let i = 0; i < 3; i++) k.at(chain(T(0, 0, 0.045), RZ(i * 120 + 14)), () => { const b = [[0.028, -0.012], [0.08, -0.058], [0.145, -0.062], [0.178, -0.018], [0.170, 0.036], [0.115, 0.055], [0.06, 0.032], [0.028, 0.014]], P = (p) => [p[0], p[1], p[1] * 0.28];
      for (let j = 1; j < b.length - 1; j++) { k.tri(mat, P(b[0]), P(b[j]), P(b[j + 1])); k.tri(mat, P(b[0]), P(b[j + 1]), P(b[j])); } });
  });
});

// Tallos de hierba suelta para grietas y rincones.
const weeds = (k, x, y, z, r, n = 14) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, q = r() * 0.09, h = r.r(0.07, 0.20), px = x + Math.cos(a) * q * 2.4, pz = z + Math.sin(a) * q; pipe(k, 'leaf_plain', [[px, y - 0.02, pz], [px + Math.cos(a) * h * 0.18, y + h * 0.7, pz + Math.sin(a) * h * 0.12], [px + Math.cos(a) * h * 0.52, y + h, pz + Math.sin(a) * h * 0.3]], [0.006, 0.0045, 0.001], 4, { tint: [1, r.r(0.9, 1.15), 0.8] }); } };
// Marco de hueco sobre un paño (cara en z): cuatro listones.
const frame = (k, x0, x1, y0, y1, z, t = 0.07, mat = WD) => { for (const y of [y0, y1]) k.box(mat, (x0 + x1) / 2, y, z, x1 - x0 + t, t, 0.09); for (const x of [x0, x1]) k.box(mat, x, (y0 + y1) / 2, z + 0.001, t * 0.94, y1 - y0 - t * 0.5, 0.092); };
// Ventana adosada al paño z: luz de papel o vidrio oscuro con sus cuarterones.
const pane = (k, x0, x1, y0, y1, z, mat = 'shoji', nx = 3, ny = 2) => {
  k.quad(mat, [x0, y0, z + 0.006], [x1, y0, z + 0.006], [x1, y1, z + 0.006], [x0, y1, z + 0.006]); frame(k, x0, x1, y0, y1, z + 0.03);
  for (let i = 1; i < nx; i++) k.box(WD, lerp(x0, x1, i / nx), (y0 + y1) / 2, z + 0.022, 0.028, y1 - y0, 0.03); for (let i = 1; i < ny; i++) k.box(WD, (x0 + x1) / 2, lerp(y0, y1, i / ny), z + 0.020, x1 - x0, 0.026, 0.03);
};
// Hueco con fondo: paredes, suelo y techo vistos desde dentro. f = paño de fachada, dp = hondura.
const alcove = (k, x0, x1, y0, y1, f, dp, o = {}) => {
  const b = f - dp, w = o.wall || 'stucco_warm', s = { tint: o.side || [0.72, 0.66, 0.58] };
  k.quad(w, [x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b], { tint: o.back || [0.86, 0.80, 0.70], tess: 1.2 });
  k.quad(w, [x0, y0, f], [x0, y0, b], [x0, y1, b], [x0, y1, f], s); k.quad(w, [x1, y0, b], [x1, y0, f], [x1, y1, f], [x1, y1, b], s);
  k.quad(o.floor || 'wood_floor', [x0, y0 + 0.004, f], [x1, y0 + 0.004, f], [x1, y0 + 0.004, b], [x0, y0 + 0.004, b], { tess: 1 });
  k.quad(WD, [x0, y1, b], [x1, y1, b], [x1, y1, f], [x0, y1, f]);
};
// Ventana con cuarto detrás: el vidrio va delante y deja ver lo que haya dentro.
const showcase = (k, x0, x1, y0, y1, f, dp, inside, o = {}) => {
  alcove(k, x0, x1, y0, y1, f, dp, o); inside(); k.quad('glass', [x0, y0, f + 0.012], [x1, y0, f + 0.012], [x1, y1, f + 0.012], [x0, y1, f + 0.012]);
  frame(k, x0, x1, y0, y1, f + 0.02, 0.09); for (let i = 1; i < (o.mull || 3); i++) k.box(WD, lerp(x0, x1, i / (o.mull || 3)), (y0 + y1) / 2, f + 0.022, 0.035, y1 - y0, 0.035);
  k.box('wood', (x0 + x1) / 2, y0 - 0.06, f + 0.10, x1 - x0 + 0.2, 0.05, 0.20);
};
// Puerta corredera de listones con papel detrás y su peldaño.
const slidingDoor = (k, x, w, y, f, o = {}) => {
  k.quad(o.dark ? 'dark' : 'shoji_dim', [x - w / 2, y, f + 0.008], [x + w / 2, y, f + 0.008], [x + w / 2, y + 2.05, f + 0.008], [x - w / 2, y + 2.05, f + 0.008]);
  for (const s of [-1, 1]) { const cx = x + s * w / 4, z = f + 0.035 + (s > 0 ? 0.022 : 0); frame(k, cx - w / 4 + 0.03, cx + w / 4 - 0.01, y + 0.04, y + 2.02, z, 0.05, 'wood'); k.box('wood', cx, y + 0.40, z, w / 2 - 0.08, 0.62, 0.03, { grain: 'y' }); for (let i = 1; i < 5; i++) k.box('wood', cx - w / 4 + 0.02 + i * (w / 2 - 0.04) / 5, y + 1.37, z, 0.022, 1.30, 0.025); k.box('wood', cx, y + 1.37, z + 0.003, w / 2 - 0.08, 0.025, 0.025); k.box('dark', cx - s * (w / 4 - 0.052), y + 1.02, z + 0.026, 0.030, 0.12, 0.008); }
  frame(k, x - w / 2 - 0.03, x + w / 2 + 0.03, y + 0.02, y + 2.10, f + 0.05, 0.08);
};
const step = (k, x, w, f, y = 0.32) => { k.bbox('stone_cut', x, y / 2 - 0.08, f + 0.30, w, y * 0.62 + 0.06, 0.40, 0.025, { tint: [0.9, 0.9, 0.88] }); };
// Toldo de lona a rayas con faldón y dos brazos.
const awning = (k, x0, x1, y, f, out, cols, drop = 0.42) => {
  const n = Math.round((x1 - x0) / 0.34), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * w, b = a + w, m = cols[i % cols.length], z = f + out, yy = y - drop;
    K.sway(k, 0.9, () => { k.quad(m[0], [a, yy, z], [b, yy, z], [b, y, f + 0.02], [a, y, f + 0.02], { tint: m[1] }); k.quad(m[0], [a, yy - 0.16, z + 0.004], [b, yy - 0.16, z + 0.004], [b, yy, z], [a, yy, z], { tint: m[1] }); k.tri(m[0], [a, yy - 0.16, z + 0.004], [(a + b) / 2, yy - 0.23, z + 0.006], [b, yy - 0.16, z + 0.004], { tint: m[1] }); }); }
  pipe(k, 'steel_dark', [[x0 - 0.02, y - drop, f + out], [x1 + 0.02, y - drop, f + out]], 0.018, 6);
  for (const x of [x0 + 0.03, x1 - 0.03]) { pipe(k, 'steel_dark', [[x, y - drop - 0.35, f + 0.06], [x, y - drop - 0.015, f + out - 0.02]], 0.012, 5); k.box('steel_dark', x, y - drop - 0.35, f + 0.06, 0.05, 0.10, 0.05); }
};
const PLANTS = ['asagao', 'ajisai', 'haran', 'aloe', 'geranio', 'matsu', 'negi'];
const potAt = (k, x, y, z, r, kind) => K.pot(k, x, y, z, r, PLANTS[kind % PLANTS.length]);
const sudare = (k, x0, x1, y0, y1, z) => { for (const x of [x0 + 0.05, x1 - 0.05]) k.box('wood_dark', x, y1 + 0.03, z - 0.08, 0.05, 0.05, 0.17); for (let y = y0; y < y1; y += 0.038) pipe(k, 'bamboo', [[x0, y, z], [x1, y, z]], 0.016, 5, { tint: [1.05, 0.9 + 0.12 * Math.sin(y * 40), 0.7] }); for (const x of [lerp(x0, x1, 0.18), (x0 + x1) / 2, lerp(x0, x1, 0.82)]) pipe(k, 'rope', [[x, y1 + 0.06, z + 0.012], [x, y0, z + 0.020]], 0.006, 4); pipe(k, 'wood', [[x0 - 0.03, y1 + 0.03, z], [x1 + 0.03, y1 + 0.03, z]], 0.022, 6); };
const clock = (k, x, y, z, R, hr = 5.28) => { k.at(chain(T(x, y, z), RX(90)), () => { turned(k, WD, 0, -0.03, 0, [[0.001, 0], [R * 1.16, 0], [R * 1.16, 0.045], [R * 1.02, 0.055], [R, 0.04]], 22); k.cyl('paper', 0, 0.002, 0, R, R, 0.040, 22); }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.box('paint_black', x + Math.sin(a) * R * 0.82, y + Math.cos(a) * R * 0.82, z + 0.014, R * 0.04, R * 0.14, 0.002, { rz: -i * 30 }); } for (const [a, l, t] of [[hr / 12 * 6.283, 0.48, 0.07], [(hr % 1) * 6.283, 0.74, 0.045]]) dash(k, 'paint_black', [x, y], [x + Math.sin(a) * R * l, y + Math.cos(a) * R * l], R * t, z + 0.017 + t * 0.02); };
const shoes = (k, x, y, z, turn, mat, o = {}) => k.at(chain(T(x, y, z), RY(turn), S(o.s || 1)), () => { for (const e of [-0.065, 0.065]) k.at(chain(T(e, 0, e * 0.5), RY(e * 60), RZ(o.flip && e > 0 ? 180 : 0), T(0, o.flip && e > 0 ? -0.06 : 0, 0)), () => { k.bbox('paper', 0, 0.012, 0, 0.095, 0.024, 0.235, 0.010, { tint: [0.9, 0.9, 0.86] }); k.bbox(mat, 0, 0.045, -0.012, 0.090, 0.050, 0.20, 0.022, { tint: o.tint }); k.box('dark', 0, 0.071, -0.035, 0.055, 0.006, 0.085); }); });

// ------------------------------------------------------------------ Barcas de pesca
const HULLS = [
  { body: ['paint_cream', [1.08, 1.1, 1.1]], stripe: ['paint_blue', [0.8, 0.9, 1.0]], low: ['paint_teal', [0.9, 1.0, 1.0]], cab: ['steel_white', [0.96, 0.98, 0.94]], trim: 'paint_blue', name: 'うみねこ', lamps: true },
  { body: ['steel_white', [1.0, 1.0, 0.98]], stripe: ['paint_red', [1, 1, 1]], low: ['paint_blue', [0.55, 0.65, 0.75]], cab: ['paint_cream', [1.0, 1.04, 1.02]], trim: 'paint_red', name: 'かもめ', flag: true },
  { body: ['paint_teal', [1.35, 1.25, 1.2]], stripe: ['paint_cream', [1, 1, 1]], low: ['paint_red', [0.6, 0.5, 0.45]], cab: ['steel_white', [0.9, 0.93, 0.92]], trim: 'paint_teal', name: 'しおみ', awn: true },
];
/** Barca de madera amarrada: casco por cuadernas, regala, cubierta, caseta con ventanas, mástil y aparejos. Proa en +z; la flotación queda en y = 0,05. */
export function harborBoat(k, len, v) {
  const o = HULLS[v % HULLS.length], r = rng(71 + v * 13), N = 22, h2 = len / 2;
  const S_ = (t) => { const bow = clamp((t - 0.55) / 0.45, 0, 1), aft = clamp((0.25 - t) / 0.25, 0, 1);
    return { z: -h2 + t * len, b: Math.max(0.035, 1.22 * (1 - 0.30 * aft * aft) * Math.sqrt(Math.max(0, 1 - bow ** 2.6))), g: 0.64 + 0.46 * bow ** 2 + 0.16 * aft ** 2, d: -0.34 + 0.40 * bow ** 3 + 0.14 * aft ** 2 }; };
  // Perfil de media cuaderna, de la regala a la quilla: [fracción de manga, altura].
  const prof = (s) => [[1.0, s.g], [1.0, s.g - 0.13], [0.975, s.g - 0.22], [0.935, 0.20], [0.90, 0.07], [0.62, Math.min(-0.16, 0.05)], [0.05, s.d]];
  const MATS = [o.body, o.stripe, o.body, ['paint_black', [1.4, 1.4, 1.4]], o.low, o.low];
  const P = Array.from({ length: N + 1 }, (_, i) => { const s = S_(i / N); return prof(s).map(([w, y]) => [s.b * w, y, s.z]); });
  for (let i = 0; i < N; i++) for (const e of [-1, 1]) for (let j = 0; j < 6; j++) {
    const m = (p) => [p[0] * e, p[1], p[2]], a = m(P[i][j + 1]), b = m(P[i + 1][j + 1]), c = m(P[i + 1][j]), d = m(P[i][j]);
    if (e > 0) k.quad(MATS[j][0], b, a, d, c, { tint: MATS[j][1] }); else k.quad(MATS[j][0], a, b, c, d, { tint: MATS[j][1] });
  }
  // Interior de la borda, tapa de la regala y verduguillo
  for (let i = 0; i < N; i++) for (const e of [-1, 1]) { const s = S_(i / N), t = S_((i + 1) / N), a = [e * (s.b - 0.07), 0.38, s.z], b = [e * (t.b - 0.07), 0.38, t.z], c = [e * Math.max(0.01, t.b - 0.06), t.g, t.z], d = [e * Math.max(0.01, s.b - 0.06), s.g, s.z];
    if (t.b > 0.09) { if (e > 0) k.quad('wood', a, b, c, d, { tint: [0.9, 0.8, 0.68] }); else k.quad('wood', b, a, d, c, { tint: [0.9, 0.8, 0.68] }); } }
  for (const e of [-1, 1]) { const rail = (dy, dx) => Array.from({ length: N + 1 }, (_, i) => { const s = S_(i / N); return [e * Math.max(0.0, s.b - dx), s.g + dy, s.z]; });
    pipe(k, 'wood', rail(0.015, 0.025), 0.052, 7, { tint: [1.05, 0.85, 0.66] }); pipe(k, o.trim, rail(-0.15, -0.015), 0.032, 6); pipe(k, 'wood_dark', Array.from({ length: N + 1 }, (_, i) => { const s = S_(i / N); return [e * s.b * 0.945, 0.22, s.z]; }), 0.022, 5); }
  // Espejo de popa y roda
  { const s = S_(0), p = prof(s).map(([w, y]) => [s.b * w, y]); for (let j = 0; j < 6; j++) k.quad(MATS[j][0], [p[j + 1][0], p[j + 1][1], s.z], [-p[j + 1][0], p[j + 1][1], s.z], [-p[j][0], p[j][1], s.z], [p[j][0], p[j][1], s.z], { tint: MATS[j][1] }); pipe(k, 'wood', [[-s.b, s.g + 0.015, s.z], [s.b, s.g + 0.015, s.z]], 0.052, 7, { tint: [1.05, 0.85, 0.66] }); k.bbox('wood_dark', 0, 0.02, s.z - 0.10, 0.09, 0.62, 0.20, 0.02); }
  pipe(k, 'wood', [[0, -0.05, h2 - 0.34], [0, 0.30, h2 - 0.08], [0, 0.75, h2 + 0.015], [0, 1.24, h2 + 0.05]], [0.05, 0.065, 0.075, 0.055], 8, { tint: [1.0, 0.78, 0.6] });
  turned(k, 'paint_red', 0, 1.24, h2 + 0.05, [[0.062, 0], [0.068, 0.04], [0.04, 0.08], [0.001, 0.09]], 10);
  // Cubierta de tablas, con juntas
  for (let i = 0; i < N - 1; i++) { const s = S_(i / N), t = S_((i + 1) / N), wa = Math.max(0.01, s.b - 0.07), wb = Math.max(0.01, t.b - 0.07);
    for (let q = 0; q < 6; q++) { const u = (q / 6) * 2 - 1, w = ((q + 0.94) / 6) * 2 - 1; k.quad('wood_grey', [w * wa, 0.385, s.z], [u * wa, 0.385, s.z], [u * wb, 0.385, t.z], [w * wb, 0.385, t.z], { tint: shade(0.86 + 0.16 * ((q * 5 + v) % 3) / 2) }); }
    k.quad('dark', [wa, 0.372, s.z], [-wa, 0.372, s.z], [-wb, 0.372, t.z], [wb, 0.372, t.z]); }
  // Escotillas con su brazola
  for (const [z, w, d] of [[0.10, 0.9, 0.85], [0.235, 0.62, 0.55]]) { k.bbox('wood', 0, 0.45, len * z, w, 0.13, d, 0.015, { tint: [0.9, 0.74, 0.56] }); for (let i = 0; i < 4; i++) k.bbox('wood_grey', 0, 0.525, len * z - d / 2 + d / 8 + i * d / 4, w - 0.09, 0.025, d / 4 - 0.018, 0.005); pipe(k, 'steel_dark', [[-0.08, 0.545, len * z], [0, 0.575, len * z], [0.08, 0.545, len * z]], 0.009, 5); }
  // Caseta a popa: zócalo, paños con ventanas de verdad, techo volado y chimenea
  const cz = -len * 0.23, cw = 1.34, cd = 1.25, y0 = 0.38, y1 = 1.80, [cm, ct] = o.cab, c = { tint: ct };
  k.bbox(o.trim, 0, y0 + 0.09, cz, cw + 0.04, 0.18, cd + 0.04, 0.015);
  k.bbox(cm, 0, y0 + 0.46, cz, cw, 0.60, cd, 0.04, c);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.bbox(cm, x * (cw / 2 - 0.05), 1.40, cz + z * (cd / 2 - 0.05), 0.09, 0.66, 0.09, 0.02, c);
  k.bbox(cm, 0, y1 - 0.09, cz, cw, 0.16, cd, 0.03, c);
  for (const z of [1, -1]) { k.box('glass', 0, 1.39, cz + z * (cd / 2 - 0.035), cw - 0.14, 0.58, 0.008); for (const x of [-0.21, 0.21]) k.box(cm, x, 1.39, cz + z * (cd / 2 - 0.03), 0.045, 0.60, 0.03, c); }
  for (const x of [1, -1]) { k.box('glass', x * (cw / 2 - 0.035), 1.39, cz, 0.008, 0.58, cd - 0.14); k.box(cm, x * (cw / 2 - 0.03), 1.39, cz, 0.03, 0.60, 0.045, c); }
  k.box('wood_dark', -0.22, 1.10, cz + 0.28, 0.5, 0.06, 0.24); k.at(chain(T(-0.22, 1.24, cz + 0.22), RX(72)), () => { pipe(k, 'wood', ring(0, 0, 0.15, 0.15, 16).map(([x, y]) => [x, 0, y]), 0.016, 5); for (let i = 0; i < 4; i++) pipe(k, 'wood', [[0, 0, 0], [Math.cos(i * 0.785) * 0.20, 0, Math.sin(i * 0.785) * 0.20]], 0.008, 4); pipe(k, 'wood', [[0, 0, 0], [-Math.cos(0.4) * 0.2, 0, -Math.sin(0.4) * 0.2]], 0.008, 4); });
  k.bbox(o.trim, 0, y1 + 0.03, cz, cw + 0.30, 0.07, cd + 0.34, 0.03); k.bbox(cm, 0, y1 + 0.085, cz, cw + 0.06, 0.05, cd + 0.10, 0.02, c);
  k.box(WD, 0, 0.98, cz - cd / 2 - 0.012, 0.52, 1.14, 0.02); k.box('glass', 0, 1.30, cz - cd / 2 - 0.024, 0.34, 0.34, 0.006); ball(k, 'brass', 0.18, 0.98, cz - cd / 2 - 0.035, 0.022, 8);
  k.cyl('steel_dark', 0.48, y1 + 0.08, cz - 0.38, 0.055, 0.055, 0.44, 10); turned(k, 'rust', 0.48, y1 + 0.50, cz - 0.38, [[0.085, 0], [0.08, 0.03], [0.001, 0.07]], 12);
  k.at(chain(T(-0.40, y1 + 0.17, cz + 0.42), RX(86)), () => turned(k, 'steel', 0, -0.06, 0, [[0.03, 0], [0.045, 0.07], [0.085, 0.13]], 14));
  for (const x of [-1, 1]) { k.at(chain(T(x * (cw / 2 + 0.02), 1.02, cz - 0.1), RZ(x * -90)), () => { pipe(k, 'paint_red', ring(0, 0, 0.17, 0.17, 20).map(([a, b]) => [a, 0.03, b]), 0.045, 7, { tint: [1.1, 0.9, 0.9] }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; ball(k, 'steel_white', Math.cos(a) * 0.17, 0.03, Math.sin(a) * 0.17, 0.048, 7); } }); }
  // Mástil, cruceta, estays y faroles de pesca
  const mz = cz + cd / 2 + 0.14, top = 3.55;
  k.cyl('wood', 0, 0.38, mz, 0.055, 0.032, top - 0.38, 10, { tint: [1.05, 0.9, 0.72] }); pipe(k, 'wood', [[-0.55, 3.05, mz], [0.55, 3.05, mz]], 0.022, 6); ball(k, 'brass', 0, top + 0.02, mz, 0.04, 8);
  const stay = [[0, top - 0.08, mz], [0, 1.26, h2 + 0.03]]; pipe(k, 'rope', stay, 0.007, 4); for (const x of [-1, 1]) pipe(k, 'rope', [[x * 0.53, 3.05, mz], [x * 1.1, 0.66, cz - 0.1]], 0.007, 4); pipe(k, 'rope', [[0, top - 0.08, mz], [0, 0.72, -h2 + 0.03]], 0.007, 4);
  if (o.lamps) { const a = [0, 2.86, mz + 0.05], b = [0, 1.72, h2 - 0.25], at = (t) => [0, lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * 0.22, lerp(a[2], b[2], t)]; pipe(k, 'paint_black', Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.009, 5); for (let i = 1; i < 8; i++) { const p = at(i / 8); k.cyl('paint_black', 0, p[1] - 0.16, p[2], 0.012, 0.03, 0.165, 8); ball(k, 'glass_gold', 0, p[1] - 0.15, p[2], 0.088, 12, { sy: 1.15 }); ball(k, 'shoji', 0, p[1] - 0.15, p[2], 0.03, 6); } pipe(k, 'wood', [[0, 0.40, h2 - 0.28], [0, 1.74, h2 - 0.25]], 0.035, 8); }
  if (o.flag) K.sway(k, 1.4, () => { const y = 2.25, z = mz - 0.06; k.quad('cloth_red', [0, y, z - 1.15], [0, y - 0.05, z], [0, y + 0.70, z], [0, y + 0.72, z - 1.15], { tess: 0.25, tint: [1.1, 1.0, 1.0] }); for (const [dz, dy, R, m] of [[-0.55, 0.36, 0.24, 'cloth_white']]) for (const e of [-1, 1]) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283; const p = (q) => [e * 0.006, y + dy + Math.sin(q) * R, z + dz + Math.cos(q) * R]; if (e > 0) k.tri(m, [e * 0.006, y + dy, z + dz], p(b), p(a)); else k.tri(m, [e * 0.006, y + dy, z + dz], p(a), p(b)); } });
  if (o.awn) { const z0 = len * 0.02, z1 = len * 0.30; for (const x of [-0.78, 0.78]) for (const z of [z0, z1]) pipe(k, 'steel', [[x, 0.39, z], [x, 1.98, z]], 0.022, 7); for (const x of [-0.78, 0.78]) pipe(k, 'steel', [[x, 1.98, z0], [x, 1.98, z1]], 0.018, 6); for (const z of [z0, z1]) pipe(k, 'steel', [[-0.78, 1.98, z], [0, 2.10, z], [0.78, 1.98, z]], 0.018, 6);
    K.sway(k, 9, () => { for (const e of [-1, 1]) k.quad('cloth_indigo', e > 0 ? [0.86, 1.99, z1 + 0.08] : [0, 2.125, z1 + 0.08], e > 0 ? [0.86, 1.99, z0 - 0.08] : [0, 2.125, z0 - 0.08], e > 0 ? [0, 2.125, z0 - 0.08] : [-0.86, 1.99, z0 - 0.08], e > 0 ? [0, 2.125, z1 + 0.08] : [-0.86, 1.99, z1 + 0.08], { tess: 0.4, tint: [1.5, 2.0, 1.8] }); }); }
  // Bitas de amarre (en las puntas a las que llegan las estachas) y ancla
  k.cyl('wood_dark', 0, 0.38, -len * 0.44, 0.06, 0.05, 0.34, 8); pipe(k, 'steel_dark', [[-0.12, 0.66, -len * 0.44], [0.12, 0.66, -len * 0.44]], 0.022, 7);
  pipe(k, 'steel_dark', ring(0, 0, 0.07, 0.07, 12).map(([x, y]) => [x, 0.72 + y * 0.6, h2 + 0.09 + y * 0.3]), 0.014, 6);
  k.at(chain(T(0.22, 0.40, len * 0.34), RY(35), RX(-90)), () => { pipe(k, 'rust', [[0, 0, 0.03], [0, 0.55, 0.05]], 0.022, 7); pipe(k, 'rust', [[-0.22, 0.14, 0.04], [-0.14, 0.01, 0.03], [0, -0.03, 0.03], [0.14, 0.01, 0.03], [0.22, 0.14, 0.04]], 0.022, 6); pipe(k, 'rust', [[-0.14, 0.46, 0.05], [0.14, 0.46, 0.05]], 0.016, 5); });
  // Lo de cada día: cabos adujados, cajas, cubo, red, boyas y remo
  for (let i = 0; i < 4; i++) pipe(k, 'rope', ring(0, 0, 0.19 - i * 0.012, 0.19 - i * 0.012, 20).map(([x, y]) => [-0.48 + x, 0.40 + i * 0.026, len * 0.31 + y]), 0.017, 5);
  for (const [x, z, n] of [[0.62, -0.02, 2], [-0.66, 0.17, 1]]) for (let i = 0; i < n; i++) k.at(chain(T(x, 0.39 + i * 0.172, len * z), RY(r.r(-12, 12))), () => fishBox(k, r.pick([o.trim, 'wood', 'paint_yellow']), i === n - 1 && n > 1));
  k.at(T(0.5, 0.38, cz - 1.05), () => C.bucket(k));
  k.at(T(-0.45, 0.39, cz - 1.0), () => netHeap(k, 0.38, 31 + v));
  for (let i = 0; i < 3; i++) k.at(T(-0.25 + i * 0.27, 0.54, -len * 0.39), () => buoy(k, i % 2 ? 'paint_red' : 'paint_yellow'));
  pipe(k, 'wood', [[0.80, 0.405, -len * 0.10], [0.66, 0.405, len * 0.24]], 0.022, 7); k.at(chain(T(0.64, 0.40, len * 0.27), RY(-7)), () => k.bbox('wood', 0, 0, 0, 0.12, 0.025, 0.46, 0.01));
  // Neumáticos de defensa colgados por fuera, al lado del muelle, y nombre en las amuras
  for (const t of [0.18, 0.44, 0.68]) { const s = S_(t); k.at(T(-(s.b + 0.085), 0.30, s.z), () => { pipe(k, 'paint_black', ring(0, 0, 0.19, 0.19, 18).map(([a, b]) => [0, b, a]), 0.065, 7); pipe(k, 'rope', [[0, 0.17, 0], [0.085, s.g - 0.22, 0]], 0.009, 4); }); }
  for (const e of [-1, 1]) { const a = S_(0.70), b = S_(0.86), p = [e * (a.b * 0.99), a.g - 0.40, a.z], q = [e * (b.b * 0.99), b.g - 0.42, b.z]; const yaw = Math.atan2(-(q[2] - p[2]) * e, (q[0] - p[0]) * e) * 57.2958;
    k.at(chain(T((p[0] + q[0]) / 2 + e * 0.022, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), RY(yaw)), () => { k.bbox('paper', 0, 0, 0, 0.94, 0.20, 0.02, 0.006); centred(k, 'paint_black', o.name, -0.075, 0.15, { w: 0.09, gap: 0.22 }); const back = 0; void back; }); }
}
export const fishBox = (k, mat, open) => { for (const [x, z, a, b] of [[-0.24, 0, 0.022, 0.34], [0.24, 0, 0.022, 0.34], [0, -0.17, 0.50, 0.022], [0, 0.17, 0.50, 0.022]]) k.bbox(mat, x, 0.09, z, a, 0.17, b, 0.005); k.box(mat, 0, 0.015, 0, 0.47, 0.025, 0.33); if (open) { k.box('steel_white', 0, 0.12, 0, 0.44, 0.02, 0.30, { tint: [0.85, 0.92, 1.0] }); for (let i = 0; i < 5; i++) k.at(chain(T(-0.16 + i * 0.08, 0.145, (i % 2) * 0.03 - 0.015), RY(90 + (i % 3) * 7)), () => { pipe(k, 'steel', [[-0.11, 0, 0], [-0.06, 0.006, 0], [0.01, 0.008, 0], [0.075, 0.003, 0]], [0.004, 0.021, 0.026, 0.006], 7, { tint: [0.6, 0.72, 0.85] }); k.tri('steel', [0.07, 0.004, 0], [0.12, 0.004, 0.028], [0.12, 0.004, -0.028], { tint: [0.5, 0.6, 0.7] }); }); } };
const buoy = (k, mat) => { ball(k, mat, 0, 0, 0, 0.15, 12, { sy: 1.08, tint: [1, 0.8, 0.7] }); k.cyl('paint_black', 0, 0.14, 0, 0.035, 0.028, 0.05, 8); pipe(k, 'rope', ring(0, 0, 0.152, 0.152, 16).map(([x, z]) => [x, 0, z]), 0.008, 4); };
export const netHeap = (k, R, seed) => { const r = rng(seed); for (let i = 0; i < 34; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * R * 0.75, x = Math.cos(a) * q, z = Math.sin(a) * q, b = r() * 6.283, l = r.r(0.14, 0.30), y = (R - q) * 0.32 + 0.015; pipe(k, 'rope', [[x - Math.cos(b) * l, 0.012, z - Math.sin(b) * l], [x - Math.cos(b + 0.6) * l * 0.4, y, z - Math.sin(b + 0.6) * l * 0.4], [x + Math.cos(b - 0.5) * l * 0.5, y * r.r(0.6, 1.1), z + Math.sin(b - 0.5) * l * 0.5], [x + Math.cos(b) * l, 0.012, z + Math.sin(b) * l]], r.r(0.007, 0.012), 4, { tint: [0.45, 0.72, 0.62] }); }
  for (let i = 0; i < 6; i++) { const a = i * 1.1; ball(k, 'bark_cedar', Math.cos(a) * R * 0.8, 0.045, Math.sin(a) * R * 0.8, 0.045, 8, { tint: [1.6, 1.2, 0.8] }); } };

// ------------------------------------------------------------------ El muelle, entre las barcas y la lonja
const QY = 2.322;
const blot = (k, mat, x, y, z, R, r, tint, sx = 1) => { const n = 11, p = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, q = R * r.r(0.45, 1.25); return [x + Math.cos(a) * q * sx, y, z + Math.sin(a) * q]; }); for (let i = 0; i < n; i++) k.tri(mat, [x, y, z], p[(i + 1) % n], p[i], { tint }); };
export function quayFinish(k) {
  const r = rng(517);
  // Losas con junta; donde el terreno sube por encima no hay losa
  for (let x = 405.52; x < 416.9;) { const w = Math.min(r.r(1.25, 1.75), 417.0 - x); for (let z = -325.6; z < -286;) { const d = Math.min(r.r(1.1, 2.3), -286 - z);
    if ([[x, z], [x + w, z], [x, z + d], [x + w, z + d]].every(([a, b]) => H(a, b) < 2.31)) { const t = r.r(0.86, 1.04); k.box('concrete_old', x + w / 2, QY - 0.05, z + d / 2, w - 0.03, 0.10, d - 0.03, { tess: 0, skip: 'd', tint: [t, t * 0.985, t * 0.95] }); } z += d; } x += w; }
  // Óxido alrededor de los norayes y escurrido por el canto; costras de sal
  for (let i = 0; i < 6; i++) { const z = -291 - i * 6; blot(k, 'rust', 406.1, QY + 0.004 + i * 0.0001, z, 0.26, r, [0.75, 0.62, 0.5]); blot(k, 'rust', 405.78, QY + 0.007, z + r.r(-0.2, 0.2), 0.15, r, [0.9, 0.7, 0.55], 2.4);
    for (let j = 0; j < 4; j++) { const zz = z + r.r(-0.5, 0.5), w = r.r(0.02, 0.09), h = r.r(0.25, 1.1); k.quad('rust', [404.992, 2.28 - h, zz - w * 0.25], [404.992, 2.28 - h, zz + w * 0.25], [404.992, 2.30, zz + w], [404.992, 2.30, zz - w], { tint: [0.85, 0.65, 0.5] }); } }
  for (let i = 0; i < 46; i++) { const x = 405.6 + r() ** 2 * 7.5, z = r.r(-324.8, -292); if (H(x, z) < 2.3) blot(k, 'concrete_white', x, QY + 0.009 + i * 0.00012, z, r.r(0.05, 0.28), r, [1.08, 1.07, 1.02], r.r(0.7, 1.8)); }
  for (const [x, z, R] of [[408.2, -300.4, 0.55], [413.4, -311.8, 0.7], [407.1, -315.6, 0.45]]) { blot(k, 'water_still', x, QY + 0.016, z, R, r, [1, 1, 1], 1.5); }
  // Defensas de neumático en el paramento y escala de gato
  for (let z = -293.5; z > -325; z -= 5.6) { pipe(k, 'paint_black', ring(0, 0, 0.30, 0.30, 20).map(([a, b]) => [404.80, 1.70 + b, z + a]), 0.095, 8); pipe(k, 'rope', [[404.82, 2.0, z], [405.02, 2.36, z]], 0.012, 5); k.box('steel_dark', 405.04, 2.372, z, 0.10, 0.03, 0.06); }
  for (const s of [-0.22, 0.22]) pipe(k, 'rust', [[405.28, 2.34, -313.4 + s], [405.06, 2.66, -313.4 + s], [404.82, 2.42, -313.4 + s], [404.86, -0.2, -313.4 + s]], 0.024, 7);
  for (let y = 0.15; y < 2.3; y += 0.3) pipe(k, 'rust', [[404.87, y, -313.62], [404.87, y, -313.18]], 0.016, 6);
  // Altar de Ebisu, mirando a quien llega
  k.at(chain(T(409.3, QY, -297.9), RY(52)), () => ebisu(k));
  // Piedras y matas donde la ladera se echa sobre las losas
  for (let x = 407.3; x < 416.8; x += 0.34) { let z = -289; while (z > -299 && H(x, z) >= 2.33) z -= 0.08; const R = r.r(0.07, 0.2), t = r.r(0.7, 1.0);
    ball(k, 'stone', x + r.r(-0.1, 0.1), QY + R * 0.18, z + r.r(-0.06, 0.12), R, 9, { sy: 0.55, tint: [t, t, t * 0.95] }); if (r() < 0.75) weeds(k, x + r.r(-0.15, 0.15), Math.max(QY, H(x, z + 0.18)) - 0.01, z + 0.18, r, 6); }
  // Gato de piedra sentado en el canto, mirando al mar
  k.at(chain(T(405.62, 2.35, -299.9), RY(-96)), () => stoneCat(k));
  // Aparejos
  k.at(chain(T(409.4, QY, -322.6), RY(4)), () => { for (const x of [-1.7, 0, 1.7]) { for (const z of [-0.35, 0.35]) pipe(k, 'bamboo', [[x, -0.01, z], [x, 1.75, z * 0.08]], 0.028, 7); } pipe(k, 'bamboo', [[-1.95, 1.72, 0], [1.95, 1.72, 0]], 0.030, 7);
    const q = rng(6); for (let i = 0; i <= 26; i++) { const x = -1.55 + i * 0.12, sag = 0.20 * Math.sin(i * 0.52) ** 2; pipe(k, 'rope', [[x, 1.73, 0.02], [x + 0.03, 1.1 - sag, 0.16], [x - 0.02, 0.48 + sag * q.r(0.4, 1.4), 0.12]], 0.0045, 3, { tint: [0.5, 0.75, 0.65] }); }
    for (let j = 0; j < 9; j++) { const y = 1.6 - j * 0.125; pipe(k, 'rope', Array.from({ length: 29 }, (_, i) => (i === 0 ? [-1.7, y, 0.35 - 0.184 * y] : i === 28 ? [1.7, y, 0.35 - 0.184 * y] : [-1.55 + (i - 1) * 0.115, y - 0.05 * Math.sin(i * 0.52) ** 2 * (j / 4), 0.035 + (j / 8) * 0.11])), 0.0045, 3, { tint: [0.5, 0.75, 0.65] }); }
    for (let i = 0; i < 8; i++) ball(k, 'paint_yellow', -1.45 + i * 0.41, 1.72, 0.035, 0.055, 8, { tint: [1, 0.75, 0.4] }); k.solid('muro', 0, 0.9, 0, 3.6, 1.8, 0.7); });
  for (const [x, z, n] of [[406.9, -297.2, 5], [413.6, -295.4, 3]]) for (let i = 0; i < n; i++) pipe(k, 'rope', ring(0, 0, 0.30 - i * 0.016, 0.30 - i * 0.016, 24).map(([a, b]) => [x + a, QY + 0.028 + i * 0.038, z + b]), 0.026, 4);
  for (const [x, z, n, a] of [[413.6, -308.6, 3, 8], [413.75, -309.35, 2, -10], [407.6, -309.6, 1, 40]]) for (let i = 0; i < n; i++) k.at(chain(T(x, QY + i * 0.173, z), RY(a + i * 5)), () => fishBox(k, ['wood', 'paint_blue', 'wood_grey'][(i + n) % 3], i === n - 1));
  k.solid('muro', 413.65, QY + 0.3, -308.95, 0.65, 0.6, 1.25);
  k.at(chain(T(408.3, QY, -312.2), RY(-25), RZ(90)), () => { pipe(k, 'rust', [[0.05, 0, 0], [0.05, 0.9, 0]], 0.04, 8); pipe(k, 'rust', [[-0.0, 0.26, -0.38], [0.04, 0.02, -0.22], [0.05, -0.06, 0], [0.04, 0.02, 0.22], [0.0, 0.26, 0.38]], 0.042, 7); pipe(k, 'rust', [[0.05, 0.74, -0.24], [0.05, 0.74, 0.24]], 0.028, 6); pipe(k, 'rust', ring(0.05, 0.98, 0.09, 0.09, 12).map(([a, b]) => [a, b, 0]), 0.022, 6); });
  for (let i = 0; i < 4; i++) k.at(chain(T(412.9 - (i % 2) * 0.05, QY + (i > 1 ? 0.33 : 0), -318.6 - (i % 2) * 0.72), RY(i * 7)), () => { for (const x of [-0.3, 0.3]) for (const y of [0.02, 0.31]) pipe(k, 'steel_dark', [[x, y, -0.3], [x, y, 0.3]], 0.012, 5); for (const z of [-0.3, 0, 0.3]) { for (const y of [0.02, 0.31]) pipe(k, 'steel_dark', [[-0.3, y, z], [0.3, y, z]], 0.012, 5); for (const x of [-0.3, 0.3]) pipe(k, 'steel_dark', [[x, 0.02, z], [x, 0.31, z]], 0.012, 5); } for (let j = -2; j <= 2; j++) { pipe(k, 'rope', [[j * 0.11, 0.02, -0.3], [j * 0.11, 0.31, -0.3], [j * 0.11, 0.31, 0.3], [j * 0.11, 0.02, 0.3]], 0.004, 3, { tint: [0.5, 0.75, 0.65] }); } });
  k.solid('muro', 412.88, QY + 0.33, -318.96, 0.66, 0.66, 1.36);
  k.at(chain(T(414.2, QY, -322.9), RY(-8)), () => { k.bbox('wood', 0, 0.72, 0, 1.5, 0.06, 0.62, 0.012, { tint: [0.8, 0.72, 0.62] }); for (const x of [-0.66, 0.66]) for (const z of [-0.24, 0.24]) k.box('wood_dark', x, 0.35, z, 0.07, 0.70, 0.07); k.bbox('wood_grey', -0.2, 0.775, 0, 0.55, 0.05, 0.34, 0.01); k.box('steel', -0.12, 0.806, 0.03, 0.24, 0.006, 0.05, { ry: 18 }); k.bbox('wood_dark', 0.055, 0.815, -0.03, 0.13, 0.024, 0.032, 0.008, { ry: 18 }); k.at(T(0.48, 0.75, -0.05), () => C.bucket(k)); k.solid('muro', 0, 0.4, 0, 1.5, 0.8, 0.62); });
  for (let i = 0; i < 5; i++) k.at(T(416.75, QY + 0.15, -309.4 - i * 0.29), () => buoy(k, i % 2 ? 'paint_yellow' : 'paint_red'));
  k.at(chain(T(408.4, QY, -301.4), RY(15)), () => netHeap(k, 0.75, 91));
  for (const [x, z, R, m] of [[408.0, -302.2, 0.17, 'glass_green'], [407.65, -301.9, 0.13, 'glass_blue'], [408.25, -302.6, 0.12, 'glass_green']]) k.at(T(x, QY - 0.006, z), () => C.glassFloat(k, R, m));
}
// Ebisu en su capilla de madera: zócalo de piedra, tejadillo, la figura con la caña y el besugo, y lo que le dejan.
const ebisu = (k) => {
  k.bbox('stone_cut', 0, 0.06, 0, 1.25, 0.14, 1.0, 0.025); k.bbox('stone', 0, 0.35, -0.05, 0.85, 0.46, 0.68, 0.03); k.bbox('stone_cut', 0, 0.62, -0.05, 0.98, 0.09, 0.80, 0.02);
  for (const x of [-0.34, 0.34]) for (const z of [-0.30, 0.18]) k.box('wood', x, 0.99, z, 0.055, 0.68, 0.055);
  k.box('wood', 0, 0.99, -0.32, 0.70, 0.68, 0.04, { grain: 'y' }); for (const x of [-0.35, 0.35]) k.box('wood', x, 0.99, -0.06, 0.04, 0.66, 0.50, { grain: 'y' });
  k.at(T(0, 1.34, -0.06), () => k.at(RY(0), () => K.kawara(k, 1.15, 0.92, 0, 0.30, 'roof', { gable: WD, soffit: 0.0 })));
  k.at(T(0, 0.665, -0.08), () => { turned(k, 'stone_cut', 0, 0, 0, [[0.19, 0], [0.20, 0.07], [0.15, 0.20], [0.09, 0.30], [0.001, 0.32]], 14, { tint: [1.05, 1.0, 0.9] }); ball(k, 'stone_cut', 0, 0.37, 0.01, 0.085, 12, { tint: [1.15, 1.05, 0.95] }); turned(k, 'stone', 0, 0.42, 0, [[0.095, 0], [0.065, 0.06], [0.02, 0.09], [0.001, 0.095]], 12);
    for (const e of [-1, 1]) k.box('dark', e * 0.028, 0.385, 0.088, 0.022, 0.005, 0.006, { rz: e * 12 }); pipe(k, 'dark', [[-0.026, 0.348, 0.086], [0, 0.338, 0.092], [0.026, 0.348, 0.086]], 0.004, 4);
    pipe(k, 'bamboo', [[0.12, 0.10, 0.13], [-0.13, 0.52, 0.02]], 0.008, 5); pipe(k, 'rope', [[-0.13, 0.52, 0.02], [-0.16, 0.20, 0.14]], 0.0025, 3);
    k.at(chain(T(-0.11, 0.15, 0.16), RZ(25)), () => { ball(k, 'paint_red', 0, 0, 0, 0.065, 12, { sy: 0.62, tint: [1.05, 0.9, 0.9] }); k.tri('paint_red', [-0.055, 0, 0.001], [-0.12, 0.05, 0.001], [-0.12, -0.045, 0.001]); k.tri('paint_red', [-0.12, -0.045, 0], [-0.12, 0.05, 0], [-0.055, 0, 0]); ball(k, 'dark', 0.032, 0.012, 0.046, 0.008, 6); }); });
  k.at(chain(T(0, 1.355, 0.215), S(0.3)), () => K.shimenawa(k, 2.2, 0, 0));
  for (const x of [-0.30, 0.30]) { turned(k, 'paper', x, 0.665, 0.24, [[0.03, 0], [0.045, 0.05], [0.018, 0.10], [0.02, 0.14]], 10); for (let i = 0; i < 5; i++) pipe(k, 'leaf_plain', [[x, 0.79, 0.24], [x + Math.cos(i * 1.9) * 0.06, 0.93 + (i % 2) * 0.03, 0.24 + Math.sin(i * 1.9) * 0.05]], [0.005, 0.014], 4); }
  turned(k, 'paper', 0, 0.665, 0.27, [[0.001, 0], [0.085, 0], [0.095, 0.014]], 14); for (const [x, z] of [[-0.03, 0.27], [0.035, 0.255], [0.0, 0.30]]) ball(k, 'paint_yellow', x, 0.70, z, 0.030, 8, { tint: [1, 0.65, 0.25] });
  k.bbox('wood', 0, 0.20, 0.42, 0.34, 0.16, 0.18, 0.012, { tint: [0.8, 0.65, 0.5] }); for (let i = 0; i < 5; i++) k.box('wood_dark', -0.12 + i * 0.06, 0.285, 0.42, 0.014, 0.012, 0.15);
  k.solid('muro', 0, 0.8, 0, 1.2, 1.6, 1.0);
};
// Gato de piedra sentado: ancas, pecho, cabeza, orejas, cola y un babero rojo.
const stoneCat = (k) => {
  const m = 'stone_cut', t = { tint: [0.92, 0.92, 0.88] };
  k.bbox('stone', 0, 0.035, 0, 0.36, 0.08, 0.40, 0.02); ball(k, m, 0, 0.17, -0.04, 0.125, 14, { sy: 0.92, ...t }); turned(k, m, 0, 0.12, 0.03, [[0.095, 0], [0.09, 0.10], [0.065, 0.19], [0.04, 0.24]], 12, t);
  ball(k, m, 0, 0.40, 0.055, 0.088, 14, { sy: 0.92, ...t }); for (const e of [-1, 1]) { k.tri(m, [e * 0.078, 0.43, 0.05], [e * 0.025, 0.475, 0.06], [e * 0.07, 0.525, 0.045], t); k.tri(m, [e * 0.025, 0.475, 0.048], [e * 0.078, 0.43, 0.038], [e * 0.07, 0.525, 0.043], t); ball(k, 'dark', e * 0.032, 0.41, 0.135, 0.008, 6); pipe(k, m, [[e * 0.052, 0.22, 0.10], [e * 0.052, 0.07, 0.13]], 0.030, 8, t); ball(k, m, e * 0.052, 0.088, 0.145, 0.034, 8, t); }
  ball(k, 'dark', 0, 0.383, 0.14, 0.007, 6); pipe(k, m, [[0.06, 0.09, -0.14], [0.15, 0.09, -0.06], [0.15, 0.09, 0.06], [0.08, 0.09, 0.13]], [0.032, 0.030, 0.026, 0.02], 8, t);
  fill(k, 'paint_red', [[-0.075, 0.33], [-0.05, 0.235], [0, 0.20], [0.05, 0.235], [0.075, 0.33], [0, 0.305]], 0.137, [1, 0.9, 0.9]); ball(k, 'brass', 0, 0.312, 0.150, 0.016, 8);
};

// ------------------------------------------------------------------ La escalera
const FLIGHTS = (() => { const w = L.WALK.slice(L.WALK.indexOf(L.at('escalera')), L.WALK.indexOf(L.at('cima')) + 1); return [[w[0], w[1]], [w[2], w[3]], [w[4], w[5]]]; })();
export const stairY = (x) => { for (const [a, b] of FLIGHTS) { if (x < a[0]) return a[1]; if (x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return FLIGHTS[2][1][1]; };
/** Miradores: tarima a la altura del rellano, sobre las terrazas bajas. side = +1 al sur, −1 al norte. */
export const DECKS = [
  { side: 1, y: 9.6, x0: 463.9, x1: 466.6, e0: 465.15, z0: -336.26, z1: -330.6 },
  { side: -1, y: 16.8, x0: 480.4, x1: 483.2, e0: 481.95, z0: -343.74, z1: -349.4 },
];
// Canto de peldaño gastado: huella, chaflán y frente, sin las caras que quedan dentro.
const nosing = (k, x, y, z0, z1, tint) => { const o = { tint, tess: 0 }, a = x + 0.082, b = x + 0.002, c = x - 0.010, h = y + 0.005, m = y - 0.007, l = y - 0.045;
  k.quad('stone_cut', [b, h, z0], [b, h, z1], [a, h, z1], [a, h, z0], o); k.quad('stone_cut', [c, m, z0], [c, m, z1], [b, h, z1], [b, h, z0], o); k.quad('stone_cut', [c, l, z0], [c, l, z1], [c, m, z1], [c, m, z0], o); k.quad('stone_cut', [a, l, z0], [a, l, z1], [c, l, z1], [c, l, z0], o); };
export function stairway(k, wallSeg) {
  const r = rng(929);
  // Vuelo: canto de cada peldaño gastado por el medio y musgo en los rincones
  for (const [a, b] of FLIGHTS) {
    const n = 40, run = (b[0] - a[0]) / n, rise = (b[1] - a[1]) / n;
    for (let j = 0; j < n; j++) { const x = a[0] + j * run, y = a[1] + (j + 1) * rise; let z = -343.14;
      while (z < -336.9) { const w = Math.min(r.r(1.1, 2.1), -336.86 - z), mid = clamp(1 - Math.abs(z + w / 2 + 340) / 3, 0, 1), t = 1.02 + mid * 0.22 + r.r(-0.06, 0.06); nosing(k, x, y, z + 0.007, z + w - 0.007, [t, t * 0.985, t * 0.94]); z += w; }
      for (const e of [-1, 1]) if (r() < 0.14) { const zz = -340 + e * r.r(2.78, 3.05); blot(k, 'leaf_plain', x + run * 0.72, y + 0.006, zz, r.r(0.05, 0.12), r, [0.75, 0.85, 0.5], 0.7); if (r() < 0.4) weeds(k, x + run * 0.9, y, zz, r, 7); }
      if (r() < 0.35) for (let i = 0; i < 3; i++) { const px = x + r.r(0.08, run), pz = r.r(-342.8, -337.2), s = r.r(0.02, 0.035), q = r() * 6.283; k.tri('petal', [px + Math.cos(q) * s, y + 0.007, pz + Math.sin(q) * s], [px + Math.cos(q + 4.2) * s, y + 0.007, pz + Math.sin(q + 4.2) * s], [px + Math.cos(q + 2.1) * s, y + 0.007, pz + Math.sin(q + 2.1) * s], { tint: r.pick([[0.55, 0.62, 0.22], [0.80, 0.62, 0.20], [0.45, 0.55, 0.20]]) }); }
    }
    // Barandilla: postes lacados y pasamanos de latón pulido por las manos
    for (const e of [-1, 1]) { const z = -340 + e * 3.08, run2 = b[0] - a[0], m = 5;
      for (let i = 0; i <= m; i++) { const x = a[0] + run2 * i / m, y = a[1] + (b[1] - a[1]) * i / m; k.cyl('paint_red', x, y - 0.18, z, 0.042, 0.036, 1.07, 10, { tint: [0.46, 0.34, 0.30] }); turned(k, 'brass', x, y + 0.885, z, [[0.040, 0], [0.052, 0.018], [0.036, 0.032], [0.050, 0.060], [0.028, 0.092], [0.001, 0.105]], 10); k.bbox('stone_cut', x, y + 0.01, z, 0.17, 0.07, 0.17, 0.014); }
      pipe(k, 'brass', [[a[0] - 0.02, a[1] + 0.88, z], [b[0] + 0.02, b[1] + 0.88, z]], 0.032, 9, { tint: [1.1, 1.05, 0.95] }); pipe(k, 'paint_red', [[a[0], a[1] + 0.46, z], [b[0], b[1] + 0.46, z]], 0.020, 7, { tint: [0.46, 0.34, 0.30] }); }
    // Faroles de madera sobre el pretil, alternos
    for (let i = 0; i < 3; i++) { const x = a[0] + 2.2 + i * 4.2, e = (i + (a[0] > 470 ? 1 : 0)) % 2 ? 1 : -1, y = stairY(x) + 0.30, z = -340 + e * 3.48; if (x > b[0]) continue;
      k.box('stone_cut', x, y + 0.01, z, 0.34, 0.12, 0.34); k.box('wood_dark', x, y + 0.38, z, 0.085, 0.70, 0.085); k.at(T(x, y + 0.72, z), () => { k.box(WD, 0, 0, 0, 0.30, 0.035, 0.30); k.box('shoji', 0, 0.17, 0, 0.22, 0.30, 0.22); for (const p of [-0.115, 0.115]) for (const q of [-0.115, 0.115]) k.box(WD, p, 0.17, q, 0.028, 0.33, 0.028); k.box(WD, 0, 0.17, 0, 0.245, 0.016, 0.245); turned(k, 'roof', 0, 0.33, 0, [[0.25, 0], [0.16, 0.06], [0.04, 0.13], [0.001, 0.14]], 4); ball(k, 'brass', 0, 0.48, 0, 0.022, 8); });
      if (i === 1) k.light(x, y + 0.95, z - e * 0.25, WARM, 1.1, 5.5); }
  }
  // Miradores
  for (const D of DECKS) {
    const s = D.side, y = D.y, mx = (D.x0 + D.x1) / 2, mz = (D.z0 + D.z1) / 2, dz = Math.abs(D.z1 - D.z0), w = D.x1 - D.x0;
    for (let x = D.x0; x < D.x1 - 0.01; x += 0.225) k.bbox('wood', x + 0.108, y - 0.036, mz, 0.214, 0.05, dz, 0.008, { grain: 'y', tint: shade(r.r(0.78, 0.96)) });
    // Umbral de piedra que salva el pretil
    k.bbox('stone_cut', (D.e0 + D.x1) / 2, y - 0.07, -340 + s * 3.46, D.x1 - D.e0, 0.15, 0.62, 0.012);
    for (const x of [D.x0 + 0.07, D.x1 - 0.07]) k.box(WD, x, y - 0.17, mz, 0.12, 0.22, dz);
    for (const z of [D.z0 + s * 0.07, mz, D.z1 - s * 0.07]) { k.box(WD, mx, y - 0.34, z, w, 0.14, 0.14);
      for (const x of [D.x0 + 0.08, D.x1 - 0.08]) { const g = H(x, z) - 0.35; if (g < y - 0.5) { k.box(WD, x, (g + y - 0.30) / 2, z, 0.16, y - 0.30 - g, 0.16, { grain: 'y' }); k.bbox('stone_cut', x, H(x, z) + 0.06, z, 0.34, 0.22, 0.34, 0.03); } }
      const g = Math.max(H(D.x0 + 0.14, z), H(D.x1 - 0.14, z)); if (y - g > 1.6) for (const [p, q] of [[D.x0 + 0.14, D.x1 - 0.14], [D.x1 - 0.14, D.x0 + 0.14]]) pipe(k, WD, [[p, g + 0.2, z + s * 0.015 * Math.sign(q - p)], [q, y - 0.42, z + s * 0.015 * Math.sign(q - p)]], 0.04, 6); }
    // Barandilla y límites
    const path = [[D.e0, D.z0], [D.x0 + 0.06, D.z0], [D.x0 + 0.06, D.z1 - s * 0.06], [D.x1 - 0.06, D.z1 - s * 0.06], [D.x1 - 0.06, -340 + s * 3.22]];
    for (let i = 1; i < path.length; i++) { const p = path[i - 1], q = path[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(l / 1.1));
      for (let j = 0; j <= m; j++) { const x = lerp(p[0], q[0], j / m), z = lerp(p[1], q[1], j / m); k.bbox(WD, x, y + 0.50, z, 0.085, 1.04, 0.085, 0.012); }
      for (const h of [1.03, 0.62, 0.30]) pipe(k, h > 1 ? 'wood' : WD, [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], h > 1 ? 0.042 : 0.022, 8, h > 1 ? { tint: [1.1, 0.9, 0.7] } : {});
      wallSeg(k, p, q, y, 2.4); }
    k.solid('madera_hueca', mx, y - 0.06, mz, w, 0.12, dz); k.solid('madera_hueca', (D.e0 + D.x1) / 2, y - 0.08, -340 + s * 3.46, D.x1 - D.e0, 0.16, 0.62);
    // Banco mirando al mar, catalejo de monedas y letrero
    k.at(chain(T(D.x0 + 0.55, y - 0.01, mz + s * 0.9), RY(-90)), () => K.bench(k, 1.5)); k.solid('muro', D.x0 + 0.55, y + 0.4, mz + s * 0.9, 0.45, 0.8, 1.5);
    k.at(chain(T(D.x0 + 0.55, y - 0.01, D.z1 - s * 0.55), RY(s > 0 ? -55 : -125)), () => { turned(k, 'steel_dark', 0, 0, 0, [[0.16, 0], [0.14, 0.03], [0.04, 0.08], [0.035, 1.05], [0.06, 1.10]], 12); k.at(chain(T(0, 1.22, 0), RX(94)), () => { turned(k, 'paint_teal', 0, -0.20, 0, [[0.06, 0], [0.085, 0.02], [0.085, 0.30], [0.065, 0.34], [0.07, 0.40]], 14); k.cyl('glass_blue', 0, 0.19, 0, 0.058, 0.058, 0.012, 12); }); k.box('brass', 0.10, 1.12, 0, 0.05, 0.10, 0.06); k.solid('muro', 0, 0.7, 0, 0.3, 1.4, 0.3); });
    k.at(chain(T(D.x1 - 0.20, y, mz + s * 1.6), RY(-90)), () => { k.bbox('wood', 0, 1.05, 0, 0.9, 0.34, 0.05, 0.01, { tint: [1.1, 0.95, 0.75] }); centred(k, 'paint_black', 'うみしま', 0.99, 0.15, { z: 0 }); k.at(T(0, 0, 0.028), () => centred(k, 'paint_black', 'うみしま', 0.975, 0.15, { w: 0.09 })); for (const x of [-0.3, 0.3]) k.box(WD, x, 0.44, -0.01, 0.06, 0.90, 0.05); });
    
  }
  // Rellano 1, al norte: la capilla del camino y un banco
  k.at(T(467.85, 9.6, -342.55), () => { hokora(k, r); });
  k.at(chain(T(465.85, 9.59, -342.80), RY(0)), () => K.bench(k, 1.55)); k.solid('muro', 465.85, 10.0, -342.82, 1.55, 0.8, 0.44);
  // Rellano 2, al sur: la fuente, con su paño de piedra, y un jizo
  k.at(chain(T(483.4, 16.8, -336.98), RY(180)), () => fountain(k, r));
  // Al pie: dos faroles de piedra y el tablón de avisos
  for (const z of [-344.0, -335.95]) { const x = 451.35; k.at(T(x, Math.min(2.42, H(x, z) + 0.01), z), () => { K.toro(k, { s: 0.8 }); }); }
  k.at(chain(T(450.55, 2.36, -334.6), RY(-118)), () => noticeBoard(k));
}
const hokora = (k, r) => {
  k.bbox('stone', 0, 0.14, 0, 0.95, 0.30, 0.72, 0.03); k.bbox('stone_cut', 0, 0.34, 0, 0.80, 0.12, 0.60, 0.02);
  k.box('wood', 0, 0.66, -0.06, 0.50, 0.54, 0.34, { grain: 'y' }); for (const x of [-0.25, 0.25]) for (const z of [-0.23, 0.11]) k.box(WD, x, 0.66, z, 0.055, 0.56, 0.055);
  for (const e of [-1, 1]) { k.box(WD, e * 0.105, 0.64, 0.118, 0.19, 0.44, 0.022); for (let i = 0; i < 4; i++) k.box('wood', e * 0.105, 0.50 + i * 0.10, 0.133, 0.17, 0.016, 0.008); ball(k, 'brass', e * 0.025, 0.64, 0.138, 0.016, 8); }
  k.at(T(0, 0.93, -0.06), () => K.kawara(k, 0.86, 0.68, 0, 0.24, 'roof', { gable: WD, soffit: 0 }));
  k.at(chain(T(0, 0.945, 0.15), S(0.28)), () => K.shimenawa(k, 1.75, 0, 0));
  turned(k, 'paper', -0.27, 0.40, 0.23, [[0.024, 0], [0.032, 0.05], [0.012, 0.09], [0.016, 0.12]], 10); turned(k, 'paper', 0.0, 0.40, 0.24, [[0.001, 0], [0.06, 0], [0.068, 0.012]], 12); for (const x of [-0.025, 0.03]) ball(k, 'paint_yellow', x, 0.43, 0.24, 0.026, 8, { tint: [1, 0.6, 0.2] });
  k.cyl('bamboo', 0.27, 0.40, 0.22, 0.034, 0.034, 0.14, 8); for (let i = 0; i < 6; i++) { const x = 0.27 + Math.cos(i) * 0.05, y = 0.64 + (i % 3) * 0.03, z = 0.22 + Math.sin(i) * 0.04; pipe(k, 'leaf_plain', [[0.27, 0.52, 0.22], [x, y, z]], 0.004, 4); ball(k, 'petal', x, y, z, 0.026, 7, { tint: i % 2 ? [0.9, 0.85, 0.3] : [0.85, 0.35, 0.45] }); }
  k.at(T(-0.72, 0, 0.12), () => K.jizo(k, 0.56)); weeds(k, 0.55, 0, 0.30, r); weeds(k, -0.46, 0, 0.36, r, 8);
  k.solid('muro', -0.15, 0.6, 0, 1.45, 1.2, 0.72);
};
const fountain = (k, r) => {
  // mira a +z; el paño queda detrás
  for (let j = 0; j < 4; j++) for (let x = -1.25 + (j % 2) * 0.18; x < 1.2;) { let w = r.r(0.34, 0.6); if (1.25 - x - w < 0.2) w = 1.25 - x; const t = r.r(0.8, 1.05); k.bbox('stone', x + w / 2, 0.16 + j * 0.31, -0.06 - r.r(0, 0.03), w - 0.02, 0.29, 0.26, 0.05, { tint: [t, t, t * 0.94] }); x += w; }
  k.bbox('stone_cut', 0, 1.30, -0.06, 2.6, 0.12, 0.36, 0.025);
  for (const [x, z, w, d] of [[0, 0.62, 1.1, 0.14], [0, 0.12, 1.1, 0.14], [-0.48, 0.37, 0.14, 0.38], [0.48, 0.37, 0.14, 0.38]]) k.bbox('stone_cut', x, 0.27, z, w, 0.54, d, 0.03, { tint: [0.82, 0.86, 0.78] });
  k.box('stone', 0, 0.20, 0.37, 0.84, 0.40, 0.38, { tint: [0.4, 0.46, 0.38] }); k.box('water_still', 0, 0.485, 0.37, 0.83, 0.01, 0.37, { skip: 'dlrfb' });
  pipe(k, 'bamboo', [[0.02, 0.92, 0.03], [0.02, 0.86, 0.30]], 0.034, 9); pipe(k, 'glass', [[0.02, 0.855, 0.31], [0.02, 0.74, 0.35], [0.02, 0.49, 0.36]], [0.018, 0.013, 0.010], 7);
  pipe(k, 'bamboo', [[-0.5, 0.565, 0.54], [0.3, 0.565, 0.54]], 0.012, 6); for (const x of [-0.28, 0.08]) pipe(k, 'bamboo', [[x, 0.555, 0.22], [x, 0.555, 0.64]], 0.016, 6); turned(k, 'bamboo', 0.34, 0.545, 0.54, [[0.001, 0], [0.05, 0], [0.056, 0.075], [0.048, 0.074], [0.044, 0.012]], 12);
  for (let i = 0; i < 9; i++) blot(k, 'leaf_plain', r.r(-0.52, 0.52), 0.546 + i * 0.0003, r() < 0.5 ? 0.12 : 0.62, r.r(0.025, 0.06), r, [0.55, 0.75, 0.4]);
  k.at(T(-0.88, 0, 0.16), () => K.jizo(k, 0.72)); weeds(k, 0.80, 0, 0.18, r); weeds(k, -0.6, 0, 0.66, r, 9); weeds(k, 1.1, 0, 0.1, r, 9);
  k.solid('muro', 0, 0.65, 0.12, 2.6, 1.3, 0.4); k.solid('muro', 0, 0.3, 0.45, 1.12, 0.6, 0.5); k.solid('muro', -0.88, 0.5, 0.16, 0.36, 1.0, 0.3);
};
const noticeBoard = (k) => {
  for (const x of [-0.78, 0.78]) k.bbox(WD, x, 0.97, 0, 0.10, 2.0, 0.10, 0.015);
  k.box('wood_grey', 0, 1.22, -0.012, 1.48, 0.98, 0.04, { grain: 'x' }); k.at(T(0, 1.86, 0), () => K.kawara(k, 1.9, 0.62, 0, 0.16, 'roof', { gable: WD, soffit: 0 }));
  tidePoster(k, -0.34, 1.22, 0.014, { tilt: -1.5 }); k.box('paper', 0.36, 1.34, 0.014, 0.52, 0.48, 0.006); k.at(T(0, 0, 0.019), () => lines(k, 'paint_black', 0.15, 1.52, 0.42, 6, 0.065, rng(91))); for (const [x, y] of [[0.13, 1.55], [0.59, 1.55], [-0.6, 1.62], [-0.08, 1.62]]) ball(k, 'paint_red', x, y, 0.022, 0.013, 6);
  k.box('paper', 0.40, 0.90, 0.014, 0.44, 0.26, 0.006, { tint: [0.95, 0.9, 0.68], rz: 3 }); k.at(T(0, 0, 0.019), () => lines(k, 'paint_red', 0.22, 0.97, 0.34, 3, 0.062, rng(17)));
};

// ------------------------------------------------------------------ La calle: una vida por casa
const cloths = [['cloth_white', [1.05, 1.02, 0.95]]], RED = [['cloth_red', [1, 1, 1]], ...cloths], BLUE = [['cloth_indigo', [2.0, 2.4, 1.9]], ...cloths], GREEN = [['cloth_plain', [0.22, 0.42, 0.30]]], OCHRE = [['cloth_plain', [0.85, 0.55, 0.20]]];
const bottle = (k, x, y, z, m) => { turned(k, m, x, y, z, [[0.038, 0], [0.040, 0.19], [0.015, 0.25], [0.014, 0.31]], 7); k.cyl('paper', x, y + 0.06, z, 0.0405, 0.0405, 0.08, 7); };
const jar = (k, x, y, z, r, mat) => { turned(k, 'glass', x, y, z, [[0.085, 0], [0.105, 0.05], [0.10, 0.16], [0.06, 0.20]], 14); for (let i = 0; i < 9; i++) ball(k, mat, x + Math.cos(i * 2.4) * 0.052, y + 0.035 + i * 0.013, z + Math.sin(i * 2.4) * 0.052, 0.026, 7); k.cyl('paint_red', x, y + 0.195, z, 0.07, 0.07, 0.03, 14); };
const zabuton = (k, x, y, z, ry, tint) => { k.bbox('velvet', x, y + 0.035, z, 0.48, 0.07, 0.48, 0.03, { ry, tint }); ball(k, 'velvet', x, y + 0.072, z, 0.018, 6, { tint: [tint[0] * 0.5, tint[1] * 0.5, tint[2] * 0.5] }); };
const lowTable = (k, x, y, z, w, d) => { k.bbox('wood', x, y + 0.31, z, w, 0.05, d, 0.012, { tint: [0.9, 0.7, 0.55] }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(WD, x + a * (w / 2 - 0.08), y + 0.14, z + b * (d / 2 - 0.08), 0.06, 0.30, 0.06); };
const bowl = (k, x, y, z, R, mat, inside) => { turned(k, mat, x, y, z, [[R * 0.4, 0], [R * 0.55, R * 0.12], [R, R * 0.85], [R * 0.9, R * 0.85], [R * 0.5, R * 0.3]], 14); if (inside) ball(k, inside, x, y + R * 0.6, z, R * 0.78, 10, { sy: 0.55 }); };
const mask = (k, x, y, z, kind) => k.at(T(x, y, z), () => { ball(k, 'steel_white', 0, 0, 0, 0.095, 14, { sy: kind === 2 ? 1.0 : 1.12 }); const m = kind === 1 ? 'paint_red' : 'steel_white';
  if (kind === 2) { for (const e of [-1, 1]) ball(k, 'paint_black', e * 0.085, 0.07, 0, 0.045, 8); } else for (const e of [-1, 1]) { k.tri('steel_white', [e * 0.085, 0.05, 0.045], [e * 0.03, 0.095, 0.06], [e * 0.08, 0.185, 0.02]); k.tri('paint_red', [e * 0.072, 0.07, 0.052], [e * 0.045, 0.094, 0.062], [e * 0.074, 0.15, 0.032]); }
  for (const e of [-1, 1]) { dash(k, 'paint_black', [e * 0.018, 0.010], [e * 0.06, 0.035], 0.011, 0.096); dash(k, m === 'paint_red' ? 'paint_yellow' : 'paint_red', [e * 0.02, -0.028], [e * 0.07, -0.018], 0.007, 0.094); }
  ball(k, 'paint_black', 0, -0.035, 0.094, 0.012, 7); dash(k, 'paint_red', [-0.025, -0.062], [0.025, -0.062], 0.010, 0.088); });
const yukata = (k, x, y, z, m, tint) => { pipe(k, 'wood', [[x - 0.34, y + 1.16, z], [x + 0.34, y + 1.16, z]], 0.014, 6); k.cyl(WD, x, y, z - 0.03, 0.012, 0.012, 1.2, 6); k.box(WD, x, y + 0.02, z - 0.03, 0.34, 0.04, 0.24);
  for (const [a, b, c, d, dz] of [[-0.34, -0.17, 0.72, 1.17, 0.012], [0.17, 0.34, 0.72, 1.17, 0.012], [-0.19, 0.19, 0.12, 1.17, 0.020]]) k.quad(m, [x + a * 1.02, y + c, z + dz], [x + b * 1.02, y + c, z + dz], [x + b, y + d, z + dz], [x + a, y + d, z + dz], { tint });
  for (const e of [-1, 1]) dash(k, 'paper', [x, y + 0.86], [x + e * 0.09, y + 1.17], 0.035, z + 0.028); k.box('cloth_red', x, y + 0.70, z + 0.030, 0.40, 0.10, 0.008); for (let i = 0; i < 14; i++) { const px = x - 0.15 + (i * 7 % 11) * 0.03, py = y + 0.18 + (i % 7) * 0.065 + (i % 3) * 0.02; ball(k, 'petal', px, py, z + 0.022, 0.018, 6, { tint: [1.0, 0.75, 0.75] }); } };
const drawing = (k, x, y, z, seed) => { const r = rng(seed); k.box('paper', x, y, z, 0.30, 0.22, 0.004, { rz: r.r(-5, 5) }); const c = r.pick(['paint_red', 'paint_blue', 'paint_green']); fill(k, 'paint_yellow', ring(x + 0.08, y + 0.05, 0.03, 0.03, 10), z + 0.004, [1, 0.8, 0.4]); dash(k, 'paint_green', [x - 0.13, y - 0.07], [x + 0.13, y - 0.065], 0.012, z + 0.0045); for (const [a, b] of [[[-0.07, -0.06], [-0.07, 0.02]], [[-0.11, -0.01], [-0.03, -0.01]], [[-0.07, -0.06], [-0.10, -0.075]], [[-0.07, -0.06], [-0.04, -0.075]]]) dash(k, c, [x + a[0], y + a[1]], [x + b[0], y + b[1]], 0.009, z + 0.005); fill(k, c, ring(x - 0.07, y + 0.04, 0.022, 0.022, 10), z + 0.0055, [1, 1, 1]); };
const crate = (k, x, y, z, ry, mat) => k.at(chain(T(x, y, z), RY(ry)), () => fishBox(k, mat, false));

// Planta baja de cada casa. c: { w, d, f, y (alto del zócalo), half, lit, r }
const FRONTS = {
  // Puesto de golosinas: abierto, con gradas de cajas, tarros, globos de papel y un banco fuera
  0: (k, c) => { const { f, y } = c, r = c.r; alcove(k, -2.6, 2.6, y, y + 2.12, f, 1.5);
    for (const sy of [y + 0.86, y + 1.30, y + 1.72]) { k.box('wood', 0, sy, f - 1.38, 5.0, 0.035, 0.24); for (let i = 0; i < 17; i++) { const x = -2.35 + i * 0.29; if (r() < 0.45) jar(k, x, sy + 0.017, f - 1.38, r, r.pick(['paint_red', 'paint_yellow', 'paint_green', 'petal'])); else if (r() < 0.75) bottle(k, x, sy + 0.017, f - 1.38, r.pick(['glass_blue', 'glass_green'])); else k.bbox(r.pick(['paint_red', 'paint_blue', 'paint_yellow', 'paint_cream']), x, sy + 0.115, f - 1.38, 0.20, 0.20, 0.16, 0.012); } }
    for (let t = 0; t < 3; t++) { const z = f - 0.18 - t * 0.26, h = y + 0.38 + t * 0.14; k.box('wood', 0, (y + h) / 2, z, 4.4, h - y, 0.25, { grain: 'x' }); for (let i = 0; i < 11; i++) { const x = -2.0 + i * 0.4; k.bbox('wood_grey', x, h + 0.035, z, 0.34, 0.07, 0.20, 0.008); for (let q = 0; q < 8; q++) { const m = ['paint_red', 'paint_yellow', 'paint_blue', 'paint_teal', 'paint_cream', 'petal', 'paint_green'][(i * 3 + t) % 7]; if ((i + t) % 3 === 0) ball(k, m, x - 0.105 + (q % 4) * 0.07, h + 0.095, z - 0.04 + Math.floor(q / 4) * 0.08, 0.032, 8); else k.bbox(m, x - 0.11 + (q % 4) * 0.073, h + 0.10, z - 0.045 + Math.floor(q / 4) * 0.085, 0.05, 0.065, 0.06, 0.008); } k.box('paper', x, h - 0.02, z + 0.13, 0.12, 0.08, 0.004, { rz: r.r(-7, 7) }); } }
    for (let i = 0; i < 7; i++) { const x = -2.1 + i * 0.7, yy = y + 1.86 - (i % 3) * 0.08; pipe(k, 'rope', [[x, y + 2.15, f - 0.5], [x, yy, f - 0.5]], 0.003, 4); ball(k, ['paint_red', 'paint_yellow', 'paint_blue', 'cloth_white'][i % 4], x, yy - 0.08, f - 0.5, 0.085, 10); }
    for (const x of [-2.66, 2.66]) k.bbox(WD, x, y + 1.06, f + 0.03, 0.13, 2.12, 0.12, 0.012);
        K.noren(k, 0, y + 2.12, f + 0.09, 5.0, 'cloth_red', 9);
    awning(k, -2.8, 2.8, y + 2.56, f, 0.85, RED, 0.22);
    k.at(T(-3.1, 0.02, f + 0.40), () => K.bench(k, 1.1)); k.solid('muro', -3.1, 0.45, f + 0.40, 1.1, 0.9, 0.44); k.at(T(-3.25, 0.49, f + 0.40), () => C.ramune(k));
    k.bbox('steel_white', 3.15, 0.40, f + 0.40, 0.92, 0.84, 0.50, 0.03); k.bbox('steel', 3.15, 0.83, f + 0.40, 0.94, 0.04, 0.52, 0.01); k.box('glass_blue', 3.15, 0.857, f + 0.40, 0.84, 0.012, 0.42); k.box('paint_blue', 3.15, 0.42, f + 0.655, 0.80, 0.30, 0.006); k.at(T(3.15, 0.38, f + 0.665), () => centred(k, 'paint_cream', 'かきごおり', 0, 0.12, { w: 0.09 })); k.solid('muro', 3.15, 0.5, f + 0.40, 0.95, 1.0, 0.52);
    step(k, 0, 4.2, f - 0.06);
  },
  // Los zapatos en la entrada: puerta a medio abrir, un par volcado, paraguas y persiana de caña
  1: (k, c) => { const { f, y } = c; alcove(k, -2.5, -0.5, y, y + 2.1, f, 0.9, { floor: 'stone_cut' });
    k.box('wood_floor', -1.5, y + 0.13, f - 0.62, 1.96, 0.24, 0.52); k.bbox(WD, -1.5, y + 0.255, f - 0.36, 1.98, 0.05, 0.08, 0.01);
    k.quad('shoji', [-2.35, y + 0.28, f - 0.89], [-0.65, y + 0.28, f - 0.89], [-0.65, y + 1.9, f - 0.89], [-2.35, y + 1.9, f - 0.89], { tint: [0.6, 0.56, 0.5] }); for (let i = 0; i <= 4; i++) k.box(WD, -2.35 + i * 0.425, y + 1.09, f - 0.875, 0.03, 1.62, 0.02); k.box(WD, -1.5, y + 1.3, f - 0.874, 1.7, 0.03, 0.02);
    shoes(k, -1.85, y + 0.006, f - 0.14, 184, 'paint_black'); shoes(k, -1.42, y + 0.006, f - 0.18, 172, 'cloth_white'); shoes(k, -1.02, y + 0.006, f - 0.12, 200, 'paint_red', { s: 0.68, flip: true }); k.at(chain(T(-1.65, y + 0.30, f - 0.55), RY(8)), () => C.zori(k));
    k.at(T(-0.72, y, f - 0.28), () => { turned(k, 'bark_cedar', 0, 0, 0, [[0.11, 0], [0.12, 0.42], [0.105, 0.43], [0.095, 0.02]], 14); for (const [m, a] of [['paint_blue', 0], ['paint_yellow', 2.3]]) { const x = Math.cos(a) * 0.04, z = Math.sin(a) * 0.04; pipe(k, m, [[x * 0.4, 0.06, z * 0.4], [x, 0.45, z], [x * 1.6, 0.74, z * 1.6]], [0.012, 0.045, 0.008], 8); pipe(k, 'wood', [[x * 1.6, 0.74, z * 1.6], [x * 2.1, 0.90, z * 2.1], [x * 2.1 + 0.05, 0.90, z * 2.1]], 0.012, 6); } });
    for (const x of [-2.55, -0.45]) k.bbox(WD, x, y + 1.08, f + 0.03, 0.12, 2.16, 0.12, 0.012); k.box(WD, -1.5, y + 2.14, f + 0.03, 2.25, 0.12, 0.13);
    // La hoja corrida, a la derecha
    k.at(T(0, 0, 0), () => { frame(k, -0.38, 0.55, y + 0.05, y + 2.06, f + 0.06, 0.06, 'wood'); k.quad('shoji_dim', [-0.35, y + 0.75, f + 0.045], [0.52, y + 0.75, f + 0.045], [0.52, y + 2.02, f + 0.045], [-0.35, y + 2.02, f + 0.045]); k.box('wood', 0.085, y + 0.40, f + 0.055, 0.88, 0.68, 0.025, { grain: 'y' }); for (let i = 1; i < 6; i++) k.box('wood', -0.38 + i * 0.155, y + 1.40, f + 0.062, 0.022, 1.28, 0.022); });
    K.noren(k, -1.5, y + 2.08, f + 0.12, 1.9, 'cloth_indigo', 3);
    pane(k, 1.0, 3.2, y + 0.75, y + 1.9, f, c.lit ? 'shoji' : 'glass', 4, 2); sudare(k, 0.95, 3.25, y + 1.05, y + 2.06, f + 0.16);
    k.bbox('wood', 0.74, y + 1.45, f + 0.03, 0.14, 0.36, 0.03, 0.008, { tint: [1.2, 1.05, 0.85] }); k.at(T(0, 0, f + 0.047), () => lines(k, 'paint_black', 0.70, y + 1.55, 0.08, 4, 0.07, rng(5)));
    k.at(T(1.35, 0.02, f + 0.34), () => C.bucket(k)); for (const [x, t] of [[2.1, 1], [2.55, 3], [3.0, 0]]) potAt(k, x, 0.02, f + 0.34, c.r, t);
    step(k, -1.5, 2.2, f);
  },
  // La tele encendida sin emisión, sola
  2: (k, c) => { const { f, y } = c;
    showcase(k, -3.0, -0.4, y + 0.42, y + 1.95, f, 1.25, () => { const fy = y + 0.43;
      k.quad('tatami', [-3.0, fy + 0.004, f], [-0.4, fy + 0.004, f], [-0.4, fy + 0.004, f - 1.25], [-3.0, fy + 0.004, f - 1.25], { tess: 0.9 });
      k.at(chain(T(-2.15, fy, f - 0.98), RY(10)), () => { k.bbox('wood', 0, 0.13, 0, 0.72, 0.26, 0.38, 0.01, { tint: [0.8, 0.62, 0.48] }); k.bbox('wood_dark', 0, 0.54, 0, 0.66, 0.54, 0.34, 0.03); k.box('dark', -0.06, 0.55, 0.172, 0.46, 0.40, 0.006);
        k.box('glow_cool', -0.06, 0.55, 0.177, 0.43, 0.37, 0.004, { tint: [0.34, 0.36, 0.40] }); const q = rng(99); for (let i = 0; i < 260; i++) { const a = q.r(-0.265, 0.135), b = q.r(0.372, 0.722); k.box(q() < 0.5 ? 'dark' : 'shoji', a, b, 0.181 + q() * 0.0004, q.r(0.012, 0.05), q.r(0.005, 0.012), 0.001); }
        for (const b of [0.66, 0.56]) k.at(chain(T(0.25, b, 0.175), RX(90)), () => k.cyl('steel', 0, 0, 0, 0.028, 0.028, 0.02, 10)); for (const e of [-1, 1]) pipe(k, 'steel', [[0.05, 0.81, -0.05], [0.05 + e * 0.22, 1.12, -0.08]], 0.005, 4); });
      zabuton(k, -1.25, fy, f - 0.48, -20, [2.4, 0.5, 0.6]); lowTable(k, -0.92, fy, f - 0.80, 0.52, 0.42); turned(k, 'paint_cream', -0.95, fy + 0.335, f - 0.80, [[0.025, 0], [0.032, 0.085], [0.028, 0.08], [0.022, 0.012]], 10); k.box('paper', -0.80, fy + 0.34, f - 0.74, 0.20, 0.006, 0.14, { ry: 25 });
      k.at(T(-1.0, y + 1.55, f - 1.235), () => C.calendar(k)); pipe(k, 'paint_black', [[-1.7, y + 1.95, f - 0.5], [-1.7, y + 1.62, f - 0.5]], 0.005, 4); turned(k, 'paper', -1.7, y + 1.50, f - 0.5, [[0.16, 0], [0.09, 0.10], [0.02, 0.13]], 14, { tint: [0.7, 0.68, 0.6] });
    });
    k.light(-2.1, y + 1.1, f - 0.55, [0.62, 0.74, 1.0], 0.9, 3.2, { always: true });
    slidingDoor(k, 1.6, 1.7, y, f, { dark: true }); step(k, 1.6, 1.9, f); pane(k, 2.75, 3.4, y + 1.1, y + 1.85, f, 'glass', 2, 2);
    potAt(k, -2.6, 0.02, f + 0.34, c.r, 2); potAt(k, -2.2, 0.02, f + 0.32, c.r, 4); k.at(chain(T(0.28, 0.02, f + 0.30), RY(15)), () => C.bottleCrate(k));
  },
  // Tapiada: tablas clavadas en puerta y ventanas, carteles viejos y hierba
  4: (k, c) => { const { f, y } = c, r = c.r, plank = (x, yy, w, rz, h = 0.17) => { const z = f + 0.087 + r() * 0.01; k.bbox('wood_grey', x, yy, z, w, h, 0.028, 0.006, { rz, tint: shade(r.r(0.8, 1.15)) }); const a = rz / 57.3; for (const e of [-1, 1]) ball(k, 'rust', x + Math.cos(a) * e * (w / 2 - 0.08), yy + Math.sin(a) * e * (w / 2 - 0.08), z + 0.017, 0.014, 6); };
    slidingDoor(k, -0.3, 1.7, y, f, { dark: true }); for (const [yy, a] of [[0.45, 4], [0.95, -14], [1.35, 11], [1.82, -3]]) plank(-0.3, y + yy, 2.1, a);
    for (const [a, b] of [[-3.35, -1.85], [1.2, 3.35]]) { pane(k, a, b, y + 0.8, y + 1.9, f, 'glass', 2, 2); for (let i = 0; i < 5; i++) plank((a + b) / 2 + r.r(-0.03, 0.03), y + 0.88 + i * 0.235, b - a + 0.22, r.r(-3, 3), 0.18); }
    tidePoster(k, 1.75, y + 1.35, f + 0.108, { tilt: 4, faded: 0.8 }); tidePoster(k, 2.55, y + 1.32, f + 0.110, { tilt: -6, faded: 0.7, seed: 3 });
    k.box('paper', -2.6, y + 1.45, f + 0.107, 0.40, 0.52, 0.006, { rz: -4, tint: [0.92, 0.88, 0.7] }); k.at(T(0, 0, f + 0.111), () => lines(k, 'paint_black', -2.75, y + 1.62, 0.30, 6, 0.068, rng(4)));
    for (const [x, n] of [[-2.9, 30], [-1.6, 16], [0.9, 22], [2.2, 30]]) weeds(k, x, 0.02, f + 0.17, r, n);
    turned(k, 'terra', 2.0, -0.10, f + 0.34, [[0.09, 0], [0.13, 0.16], [0.14, 0.17], [0.12, 0.16]], 12); k.cyl('soil', 2.0, -0.09, f + 0.34, 0.11, 0.115, 0.14, 10); pipe(k, 'bark', [[2.0, 0.02, f + 0.34], [2.03, 0.40, f + 0.32], [1.95, 0.55, f + 0.34]], 0.008, 4);
    k.at(chain(T(-0.9, -0.08, f + 0.33), RY(30), RX(90)), () => turned(k, 'terra', 0, -0.02, 0, [[0.12, 0], [0.14, 0.04]], 8));
    step(k, -0.3, 1.9, f);
  },
  // La cena servida: tres cojines, uno apartado, y nadie
  5: (k, c) => { const { f, y } = c;
    showcase(k, 0.0, 3.1, y + 0.40, y + 1.98, f, 1.45, () => { const fy = y + 0.41, tz = f - 0.72;
      k.quad('tatami', [0.0, fy + 0.004, f], [3.1, fy + 0.004, f], [3.1, fy + 0.004, f - 1.45], [0.0, fy + 0.004, f - 1.45], { tess: 0.9 });
      lowTable(k, 1.55, fy, tz, 1.25, 0.78); const ty = fy + 0.335;
      for (const [x, z] of [[1.12, tz + 0.22], [1.98, tz + 0.18], [1.55, tz - 0.22]]) { bowl(k, x - 0.07, ty, z, 0.062, 'paint_blue', 'steel_white'); bowl(k, x + 0.08, ty, z + 0.02, 0.055, 'paint_red', 'wood'); for (const e of [0, 0.018]) pipe(k, 'wood_red', [[x - 0.11, ty + 0.012, z + 0.10 + e], [x + 0.11, ty + 0.012, z + 0.10 + e]], 0.0045, 4); }
      for (const [x, z] of [[1.35, tz + 0.02], [1.80, tz - 0.08]]) { turned(k, 'steel_white', x, ty, z, [[0.001, 0], [0.11, 0], [0.135, 0.018]], 16); pipe(k, 'rust', [[x - 0.09, ty + 0.022, z], [x - 0.03, ty + 0.028, z + 0.01], [x + 0.05, ty + 0.025, z], [x + 0.085, ty + 0.018, z]], [0.006, 0.022, 0.018, 0.004], 7, { tint: [1.5, 1.1, 0.8] }); }
      bowl(k, 1.55, ty, tz + 0.10, 0.09, 'paint_cream', 'leaf_plain'); k.at(T(1.12, ty, tz - 0.16), () => C.teaSet(k));
      zabuton(k, 0.72, fy, tz + 0.05, 80, [0.5, 0.9, 2.0]); zabuton(k, 1.55, fy, tz - 0.48, 2, [0.5, 0.9, 2.0]); zabuton(k, 2.62, fy, tz + 0.24, 34, [0.5, 0.9, 2.0]);
      for (let i = 0; i < 4; i++) { const x = 0.06 + i * 0.75; k.quad('paper', [x, fy, f - 1.44], [x + 0.72, fy, f - 1.44], [x + 0.72, fy + 1.45, f - 1.44], [x, fy + 1.45, f - 1.44], { tint: [0.92, 0.85, 0.68] }); frame(k, x, x + 0.72, fy + 0.02, fy + 1.45, f - 1.425, 0.035); ball(k, 'dark', x + (i % 2 ? 0.08 : 0.64), fy + 0.75, f - 1.42, 0.022, 8); }
      for (let i = 0; i < 5; i++) dash(k, 'paint_teal', [0.3 + i * 0.45, fy + 0.35 + (i % 2) * 0.12], [0.75 + i * 0.45, fy + 0.40 + ((i + 1) % 2) * 0.12], 0.025, f - 1.435);
      pipe(k, 'paint_black', [[1.55, y + 1.98, tz], [1.55, y + 1.66, tz]], 0.005, 4); k.at(T(1.55, y + 1.38, tz), () => K.paperLamp(k, 0.17, 0.26, 'shoji'));
    }, { mull: 3 });
    k.light(1.55, y + 1.30, f - 0.6, [1, 0.70, 0.38], 1.2, 3.6, { always: true });
    slidingDoor(k, -1.9, 1.7, y, f); step(k, -1.9, 1.9, f); k.at(T(-3.3, 0.02, f + 0.36), () => C.broom(k)); for (const [x, t] of [[-0.7, 0], [-0.35, 3]]) potAt(k, x, 0.02, f + 0.34, c.r, t); shoes(k, -2.35, 0.32, f + 0.22, 160, 'paint_blue', { s: 0.9 });
  },
  // Casa de pescador: redes, boyas, calamares secándose, botas y cañas
  6: (k, c) => { const { f, y } = c;
    slidingDoor(k, 1.7, 1.7, y, f); step(k, 1.7, 1.9, f);
    for (let i = 0; i <= 16; i++) { const x = -3.4 + i * 0.16; pipe(k, 'rope', [[x, y + 2.25, f + 0.09], [x + 0.05, y + 1.5, f + 0.13 + 0.05 * Math.sin(i)], [x - 0.04, y + 0.75 + 0.2 * Math.sin(i * 0.7), f + 0.10]], 0.005, 3, { tint: [0.5, 0.75, 0.65] }); }
    for (let j = 0; j < 9; j++) pipe(k, 'rope', Array.from({ length: 17 }, (_, i) => [-3.4 + i * 0.16, y + 2.18 - j * 0.16 - 0.06 * Math.sin(i * 0.5) * (j / 5), f + 0.11 + 0.02 * Math.sin(i + j)]), 0.005, 3, { tint: [0.5, 0.75, 0.65] });
    pipe(k, 'bamboo', [[-3.5, y + 2.27, f + 0.09], [-0.7, y + 2.27, f + 0.09]], 0.024, 6); for (const x of [-3.42, -0.78]) k.box('wood_dark', x, y + 2.27, f + 0.045, 0.05, 0.07, 0.10);
    for (const [x, yy, R, m] of [[-2.9, 1.55, 0.14, 'glass_green'], [-2.55, 1.25, 0.11, 'glass_blue'], [-1.15, 1.6, 0.13, 'glass_green']]) k.at(T(x, y + yy, f + 0.18), () => C.glassFloat(k, R, m));
    for (const x of [-2.0, -1.65]) k.at(T(x, y + 1.15, f + 0.24), () => buoy(k, x < -1.8 ? 'paint_red' : 'paint_yellow'));
    pipe(k, 'bamboo', [[-0.55, y + 1.85, f + 0.34], [0.62, y + 1.85, f + 0.34]], 0.018, 6); for (const x of [-0.55, 0.62]) pipe(k, 'steel_dark', [[x, y + 1.85, f], [x, y + 1.85, f + 0.35]], 0.012, 5);
    for (let i = 0; i < 6; i++) { const x = -0.42 + i * 0.19, t = [1.1, 0.72, 0.52]; k.tri('paper', [x, y + 1.84, f + 0.34], [x - 0.06, y + 1.70, f + 0.34], [x + 0.06, y + 1.70, f + 0.34], { tint: t }); fill(k, 'paper', [[x - 0.045, y + 1.70], [x - 0.04, y + 1.55], [x + 0.04, y + 1.55], [x + 0.045, y + 1.70]], f + 0.341, t); for (let q = -2; q <= 2; q++) pipe(k, 'paper', [[x + q * 0.017, y + 1.55, f + 0.34], [x + q * 0.027, y + 1.38 - (q * q) * 0.008, f + 0.345]], 0.006, 4, { tint: t }); }
    for (let i = 0; i < 3; i++) crate(k, -2.9, i * 0.172, f + 0.34, i * 6 - 4, ['wood', 'paint_blue', 'wood_grey'][i]); crate(k, -2.3, 0.02, f + 0.34, 8, 'wood');
    for (const [x, a] of [[3.15, 4], [3.32, -3], [3.48, 8]]) { pipe(k, 'bamboo', [[x + a * 0.01, -0.08, f + 0.36], [x - a * 0.012, 2.55, f + 0.10]], [0.018, 0.006], 5); k.cyl('steel_dark', x + a * 0.006, 0.55, f + 0.315, 0.035, 0.035, 0.07, 8); }
    for (const x of [0.28, 0.52]) { pipe(k, 'paint_black', [[x, 0.06, f + 0.36], [x, 0.34, f + 0.34]], 0.062, 9); k.bbox('paint_black', x, 0.06, f + 0.42, 0.13, 0.09, 0.19, 0.035); }
    pane(k, -0.45, 0.55, y + 0.95, y + 1.30, f, 'shoji', 3, 1);
  },
  // Relojería: todos los relojes se pararon a la misma hora
  7: (k, c) => { const { f, y } = c, r = c.r;
    showcase(k, -3.1, 0.7, y + 0.52, y + 1.92, f, 0.55, () => { for (const [x, yy, R] of [[-2.65, 1.55, 0.17], [-2.1, 1.62, 0.12], [-1.55, 1.48, 0.21], [-0.95, 1.65, 0.11], [-0.40, 1.52, 0.16], [0.15, 1.62, 0.13], [-2.35, 1.10, 0.10], [-0.85, 1.10, 0.13], [0.3, 1.12, 0.10]]) clock(k, x, y + yy, f - 0.51, R);
      for (const x of [-1.95, -0.25]) { k.bbox(WD, x, y + 1.05, f - 0.50, 0.22, 0.46, 0.08, 0.02); clock(k, x, y + 1.17, f - 0.44, 0.075); ball(k, 'brass', x, y + 0.90, f - 0.455, 0.04, 10); pipe(k, 'brass', [[x, y + 1.06, f - 0.455], [x, y + 0.90, f - 0.455]], 0.006, 4); }
      k.box('velvet', -1.2, y + 0.60, f - 0.27, 3.6, 0.06, 0.48, { tint: [2.2, 0.35, 0.4] }); for (let i = 0; i < 13; i++) { const x = -2.9 + i * 0.28; if (i % 3) { k.at(chain(T(x, y + 0.72, f - 0.2), RX(-12)), () => clock(k, 0, 0, 0, 0.055 + (i % 2) * 0.015)); k.box(WD, x, y + 0.645, f - 0.22, 0.06, 0.03, 0.06); } else { pipe(k, 'brass', ring(0, 0, 0.032, 0.032, 12).map(([a, b]) => [x + a, y + 0.638, f - 0.15 + b]), 0.006, 4); k.cyl('paper', x, y + 0.632, f - 0.15, 0.027, 0.027, 0.006, 12); k.box('velvet', x, y + 0.633, f - 0.06, 0.035, 0.006, 0.12, { tint: [0.6, 0.6, 0.6] }); } } }, { mull: 4, back: [0.52, 0.44, 0.36] });
        slidingDoor(k, 2.2, 1.6, y, f); step(k, 2.2, 1.8, f); k.box('wood', -1.2, y + 2.24, f + 0.05, 3.0, 0.30, 0.05, { tint: [1.1, 0.9, 0.7] }); k.at(T(-1.2, y + 2.14, f + 0.078), () => lines(k, 'paint_black', -1.2, 0.08, 2.4, 1, 0.2, rng(7))); clock(k, 0.60, y + 2.24, f + 0.032, 0.115);
    awning(k, -3.3, 0.95, y + 2.55, f, 0.62, GREEN, 0.20); k.at(chain(T(0.98, 0.02, f + 0.32), RY(-12)), () => { for (const a of [-1, 1]) k.box('wood', a * 0.26, 0.38, 0, 0.035, 0.78, 0.035, { rz: a * 5 }); k.box('dark', 0, 0.48, 0.022, 0.50, 0.52, 0.012); lines(k, 'paper', -0.18, 0.64, 0.36, 5, 0.085, r); k.solid('muro', 0, 0.4, 0, 0.55, 0.8, 0.15); }); potAt(k, -3.35, 0.02, f + 0.32, r, 1);
  },
  // Bodega de sake: bola de cedro, barriles y botellas
  8: (k, c) => { const { f, y } = c, r = c.r; alcove(k, -2.3, 2.3, y, y + 2.12, f, 1.35);
    for (const sy of [y + 0.52, y + 1.02, y + 1.52]) { k.box('wood', 0, sy, f - 1.22, 4.4, 0.04, 0.24); for (let i = 0; i < 20; i++) if (r() < 0.86) bottle(k, -2.08 + i * 0.219, sy + 0.02, f - 1.22 + r.r(-0.03, 0.03), r.pick(['glass_green', 'glass_green', 'glass_blue', 'glass_gold'])); }
    for (const [x, z, s] of [[-1.75, f - 0.45, 1], [-1.1, f - 0.55, 0.9], [1.8, f - 0.5, 1]]) k.at(chain(T(x, y, z), S(s)), () => { turned(k, 'tatami', 0, 0, 0, [[0.23, 0], [0.28, 0.12], [0.29, 0.30], [0.27, 0.48], [0.23, 0.54], [0.001, 0.545]], 18); for (const yy of [0.08, 0.42]) turned(k, 'rope', 0, yy, 0, [[0.282, 0], [0.30, 0.02], [0.282, 0.04]], 18); fill(k, 'paper', ring(0, 0.27, 0.15, 0.15, 16), 0.293, [1, 0.96, 0.9]); k.at(T(0, 0.18, 0.297), () => centred(k, 'paint_red', 'うみ', 0, 0.13, { w: 0.10 })); });
    k.bbox('wood', 0.5, y + 0.44, f - 0.35, 1.3, 0.88, 0.45, 0.015, { tint: [0.8, 0.64, 0.5] }); for (let i = 0; i < 5; i++) turned(k, 'wood', 0.05 + i * 0.16, y + 0.885, f - 0.28, [[0.030, 0], [0.036, 0.055], [0.030, 0.054]], 8); k.at(T(0.95, y + 0.88, f - 0.34), () => C.sake(k));
    K.noren(k, 0, y + 2.12, f + 0.09, 4.4, 'cloth_indigo', 7, 'うみ');
    for (const x of [-2.36, 2.36]) k.bbox(WD, x, y + 1.06, f + 0.03, 0.13, 2.12, 0.12, 0.012);
    pipe(k, 'rope', [[-2.9, y + 2.50, f + 0.40], [-2.9, y + 2.20, f + 0.40]], 0.012, 5); pipe(k, WD, [[-2.9, y + 2.50, f], [-2.9, y + 2.50, f + 0.42]], 0.02, 6); ball(k, 'leaf_plain', -2.9, y + 1.96, f + 0.40, 0.26, 18, { tint: [0.62, 0.55, 0.22] }); for (let i = 0; i < 180; i++) { const a = i * 2.39996, u = 1 - 2 * (i + 0.5) / 180, q = Math.sqrt(1 - u * u), d = [Math.cos(a) * q, u, Math.sin(a) * q]; pipe(k, 'leaf_plain', [[-2.9 + d[0] * 0.24, y + 1.96 + d[1] * 0.24, f + 0.40 + d[2] * 0.24], [-2.9 + d[0] * 0.30, y + 1.96 + d[1] * 0.30, f + 0.40 + d[2] * 0.30]], [0.014, 0.002], 3, { tint: [0.6, r.r(0.5, 0.7), 0.24] }); }
    for (let i = 0; i < 2; i++) crate(k, 2.9, i * 0.172, f + 0.36, i * 6 - 3, 'wood'); k.at(chain(T(2.9, 0.34, f + 0.36), RY(5)), () => C.bottleCrate(k)); k.at(T(-3.1, 0.02, f + 0.36), () => C.barrel(k)); k.solid('muro', 2.9, 0.5, f + 0.36, 0.5, 1.0, 0.4); k.solid('muro', -3.1, 0.45, f + 0.36, 0.55, 0.9, 0.5);
    step(k, 0, 3.6, f - 0.06);
  },
  // La casa de las macetas: gradas de plantas, campanillas trepando y la regadera
  9: (k, c) => { const { f, y } = c, r = c.r;
    slidingDoor(k, -2.2, 1.6, y, f); step(k, -2.2, 1.8, f); pane(k, 0.2, 2.9, y + 0.85, y + 1.9, f, c.lit ? 'shoji' : 'glass', 4, 2); sudare(k, 0.15, 2.95, y + 1.45, y + 2.06, f + 0.14);
    for (let t = 0; t < 3; t++) { const yy = 0.20 + t * 0.27, z = f + 0.42 - t * 0.14; k.box('wood_grey', 1.6, yy, z, 2.8, 0.035, 0.16, { grain: 'x' }); for (const x of [0.3, 1.6, 2.9]) k.box(WD, x, yy / 2, z - 0.01, 0.05, yy, 0.05); for (let i = 0; i < 6; i++) if (r() < 0.7) potAt(k, 0.4 + i * 0.4 + r.r(-0.04, 0.04), yy + 0.017, z, r, Math.floor(r() * 5)); }
    for (let i = 0; i < 6; i++) { const x = -1.15 + i * 0.16; pipe(k, 'rope', [[x, 0.3, f + 0.22], [x - 0.04, y + 2.35, f + 0.05]], 0.004, 3); let px = x, py = 0.32; for (let j = 1; j <= 9; j++) { const nx = x + Math.sin(j * 1.7 + i) * 0.06, ny = 0.32 + j * 0.23, z = f + 0.22 - j * 0.018; pipe(k, 'leaf_plain', [[px, py, z + 0.018], [nx, ny, z]], 0.006, 3); for (const e of [-1, 1]) { const a = [nx, ny, z + 0.012]; k.tri('leaf_plain', a, [nx + e * 0.10, ny + 0.015, z + 0.02], [nx + e * 0.035, ny + 0.085, z + 0.012], { tint: [0.9, 1.1, 0.7] }); } if ((i + j) % 4 === 0) { fill(k, 'petal', ring(nx, ny + 0.02, 0.042, 0.042, 9), z + 0.035, j % 2 ? [0.35, 0.30, 0.95] : [0.85, 0.30, 0.70]); fill(k, 'petal', ring(nx, ny + 0.02, 0.014, 0.014, 7), z + 0.037, [1, 1, 0.9]); } px = nx; py = ny; } }
    k.bbox('wood', -0.75, 0.12, f + 0.24, 1.15, 0.22, 0.20, 0.02);
    k.at(chain(T(3.35, 0.02, f + 0.36), RY(40)), () => { turned(k, 'paint_green', 0, 0, 0, [[0.001, 0], [0.13, 0], [0.13, 0.22], [0.11, 0.235]], 14); pipe(k, 'paint_green', [[0.12, 0.06, 0], [0.28, 0.24, 0], [0.34, 0.29, 0]], [0.028, 0.018, 0.022], 7); pipe(k, 'paint_green', [[-0.11, 0.21, 0], [-0.04, 0.34, 0], [0.08, 0.235, 0]], 0.014, 6); });
    k.at(T(-3.35, 0.02, f + 0.36), () => C.bucket(k));
  },
  // Tienda cerrada: persiana a medio bajar, carteles pegados encima y el rótulo comido
  10: (k, c) => { const { f, y } = c, r = c.r; alcove(k, -2.7, 2.7, y, y + 0.72, f, 0.8, { back: [0.16, 0.14, 0.13], side: [0.14, 0.12, 0.11], floor: 'stone_cut' });
    k.quad('dark', [-2.7, y + 0.72, f - 0.02], [2.7, y + 0.72, f - 0.02], [2.7, y + 2.05, f - 0.02], [-2.7, y + 2.05, f - 0.02]);
    for (let i = 0; i < 20; i++) { const yy = y + 0.75 + i * 0.066, t = 0.74 + 0.08 * Math.sin(i * 5.1); k.bbox('steel', 0, yy, f + 0.035 + (i % 2) * 0.006, 5.36, 0.068, 0.03, 0.01, { tint: [t, t * 0.98, t * 0.94] }); }
    k.bbox('steel_dark', 0, y + 0.70, f + 0.04, 5.4, 0.06, 0.06, 0.012); for (const x of [-0.5, 0.5]) k.box('dark', x, y + 0.70, f + 0.075, 0.18, 0.025, 0.012);
    for (const x of [-2.74, 2.74]) k.box('steel_dark', x, y + 1.03, f + 0.05, 0.08, 2.06, 0.09); k.bbox('steel', 0, y + 2.14, f + 0.09, 5.6, 0.22, 0.18, 0.03, { tint: [0.8, 0.8, 0.76] });
    for (let i = 0; i < 18; i++) { const x = r.r(-2.6, 2.6), yy = y + r.r(0.84, 0.98); blot2(k, x, yy, f + 0.058 + i * 0.00008, r.r(0.02, 0.09), r); }
    tidePoster(k, -1.55, y + 1.42, f + 0.066, { tilt: 2 }); tidePoster(k, -0.88, y + 1.40, f + 0.068, { tilt: -2, seed: 5 }); tidePoster(k, 1.45, y + 1.38, f + 0.066, { tilt: 7, faded: 0.72 });
    k.box('paper', 0.25, y + 1.35, f + 0.064, 0.34, 0.24, 0.004); k.at(T(0, 0, f + 0.067), () => lines(k, 'paint_black', 0.12, y + 1.42, 0.26, 3, 0.055, rng(12)));
    for (const [x, n] of [[-3.1, 20], [2.3, 12]]) weeds(k, x, 0.04, f + 0.24, r, n); crate(k, 3.15, 0, f + 0.34, 12, 'paint_blue'); k.at(T(-3.2, 0.02, f + 0.36), () => { potAt(k, 0, 0, 0, r, 1); }); step(k, 0, 5.0, f - 0.06);
  },
  // Máscaras y ropa de fiesta, ya colgadas
  11: (k, c) => { const { f, y } = c;
    showcase(k, -0.9, 3.15, y + 0.34, y + 2.08, f, 0.95, () => { const fy = y + 0.35;
      yukata(k, -0.40, fy, f - 0.50, 'cloth_indigo', [2.2, 2.6, 2.2]); yukata(k, 2.65, fy, f - 0.50, 'cloth_white', [1.0, 0.78, 0.8]); yukata(k, 0.40, fy, f - 0.72, 'cloth_plain', [0.16, 0.42, 0.42]);
      k.box(WD, 1.55, y + 1.28, f - 0.92, 1.5, 1.35, 0.03); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) mask(k, 1.0 + i * 0.275, y + 1.80 - j * 0.33, f - 0.88, (i + j * 2) % 5 === 0 ? 1 : (i * 2 + j) % 7 === 0 ? 2 : 0);
      for (let i = 0; i < 4; i++) { const x = 1.05 + i * 0.34; k.cyl('bamboo', x, fy, f - 0.22, 0.05, 0.05, 0.22, 10); for (let q = 0; q < 3; q++) { const a = -0.25 + q * 0.25; pipe(k, 'bamboo', [[x, fy + 0.18, f - 0.22], [x + a * 0.14, fy + 0.42, f - 0.22]], 0.006, 4); fill(k, ['paint_red', 'paint_blue', 'paint_yellow'][(i + q) % 3], ring(x + a * 0.17, fy + 0.47, 0.075, 0.068, 12), f - 0.215 + q * 0.004, [1, 1, 1]); } }
    }, { mull: 3, back: [0.62, 0.50, 0.42] });
        slidingDoor(k, -2.3, 1.55, y, f); step(k, -2.3, 1.75, f); awning(k, -1.1, 3.35, y + 2.58, f, 0.70, BLUE, 0.24); K.noren(k, -2.3, y + 2.12, f + 0.12, 1.6, 'cloth_indigo', 3);
    potAt(k, 3.4, 0.02, f + 0.32, c.r, 2);
  },
  // La casa de los niños: dibujos en el cristal, la bici, la pelota y la rayuela
  14: (k, c) => { const { f, y } = c, r = c.r;
    slidingDoor(k, 2.0, 1.7, y, f); step(k, 2.0, 1.9, f); pane(k, -2.9, -0.2, y + 0.70, y + 1.90, f, c.lit ? 'shoji' : 'shoji_dim', 4, 2);
    for (const [x, yy, s] of [[-2.55, 1.50, 1], [-1.87, 1.06, 2], [-1.2, 1.52, 3], [-0.53, 1.08, 4], [-2.55, 0.98, 5]]) drawing(k, x, y + yy, f + 0.010, s);
    k.at(chain(T(-1.5, 0.02, f + 0.31), RX(-9), S(0.74)), () => K.bike(k)); k.solid('muro', -1.5, 0.4, f + 0.26, 1.3, 0.8, 0.3);
    ball(k, 'paint_red', 0.45, 0.03, f + 0.40, 0.115, 14); pipe(k, 'paper', ring(0, 0, 0.1155, 0.1155, 20).map(([a, b]) => [0.45 + a, 0.03 + b * 0.25, f + 0.40 + b * 0.97]), 0.008, 5);
    turned(k, 'paint_yellow', 0.9, 0.02, f + 0.38, [[0.07, 0], [0.10, 0.15], [0.105, 0.155], [0.095, 0.15], [0.068, 0.012]], 14); pipe(k, 'paint_blue', [[0.92, 0.05, f + 0.38], [1.06, 0.34, f + 0.30]], 0.012, 6); k.bbox('paint_blue', 1.075, 0.37, f + 0.29, 0.06, 0.09, 0.015, 0.006);
    pipe(k, 'rope', [[0.85, y + 2.40, f], [0.85, y + 2.40, f + 0.36]], 0.012, 5); pipe(k, 'rope', [[0.85, y + 2.40, f + 0.35], [0.85, y + 2.12, f + 0.35]], 0.003, 3); k.at(T(0.85, y + 2.12, f + 0.35), () => K.furin(k, 'glass_red'));
    pipe(k, 'steel_dark', [[0.2, y + 2.25, f + 0.14], [1.35, y + 2.25, f + 0.14]], 0.012, 5); for (const x of [0.24, 1.31]) pipe(k, 'steel_dark', [[x, y + 2.25, f - 0.01], [x, y + 2.25, f + 0.14]], 0.01, 5); for (const [x, m] of [[0.4, 'paint_yellow'], [1.15, 'paint_blue']]) { turned(k, m, x, y + 1.93, f + 0.14, [[0.11, 0], [0.09, 0.06], [0.05, 0.10], [0.001, 0.11]], 14); pipe(k, 'rope', [[x, y + 2.03, f + 0.14], [x, y + 2.25, f + 0.14]], 0.004, 3); }
    for (const [x, t] of [[-3.3, 0], [3.4, 3]]) potAt(k, x, 0.02, f + 0.34, r, t);
  },
  // La silla de la abuela, vacía, con la labor a medias
  15: (k, c) => { const { f, y } = c, r = c.r;
    pane(k, 0.3, 3.2, y + 0.72, y + 1.92, f, c.lit ? 'shoji' : 'glass', 5, 2); for (let x = 0.38; x < 3.2; x += 0.13) k.box(WD, x, y + 1.32, f + 0.10, 0.028, 1.28, 0.04); for (const yy of [0.70, 1.94]) k.box(WD, 1.75, y + yy, f + 0.10, 3.0, 0.06, 0.07);
    slidingDoor(k, -2.2, 1.6, y, f); step(k, -2.2, 1.8, f);
    k.at(chain(T(-0.75, 0.02, f + 0.36), RY(14)), () => { for (const [a, b] of [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]]) pipe(k, 'wood', [[a * 1.08, -0.01, b * 1.08], [a, 0.42, b]], 0.022, 7); k.bbox('wood', 0, 0.43, 0, 0.46, 0.04, 0.42, 0.012); for (const a of [-0.2, 0.2]) { pipe(k, 'wood', [[a, 0.43, -0.18], [a, 0.92, -0.25]], 0.022, 7); pipe(k, 'wood', [[a, 0.62, -0.20], [a, 0.64, 0.18]], 0.018, 6); } for (const yy of [0.66, 0.84]) k.box('wood', 0, yy, -0.205 - (yy - 0.43) * 0.13, 0.38, 0.08, 0.022);
      zabuton(k, 0, 0.44, 0.01, 6, [2.0, 0.55, 0.8]); k.at(chain(T(0.05, 0.525, 0.03), RY(35)), () => { fill2(k, 'paper', ring(0, 0, 0.11, 0.10, 16), 0, [1.0, 0.95, 0.85]); pipe(k, 'bamboo', [[0, 0.004, 0.09], [0, 0.004, 0.23]], 0.010, 6); for (let i = -3; i <= 3; i++) pipe(k, 'paint_blue', [[0, 0.005, 0.06], [i * 0.028, 0.005, -0.07 + Math.abs(i) * 0.01]], 0.003, 3); }); k.solid('muro', 0, 0.45, 0, 0.5, 0.9, 0.46); });
    turned(k, 'rope', -1.18, 0.02, f + 0.38, [[0.10, 0], [0.15, 0.13], [0.16, 0.14], [0.14, 0.13], [0.09, 0.015]], 14); for (const [x, z, m] of [[-1.21, 0.36, 'paint_red'], [-1.14, 0.41, 'paint_blue']]) ball(k, m, x, 0.15, f + z, 0.055, 10); for (const a of [-1, 1]) pipe(k, 'steel', [[-1.2, 0.12, f + 0.38], [-1.2 + a * 0.11, 0.30, f + 0.36]], 0.004, 4);
    k.at(T(-0.20, 0.02, f + 0.36), () => C.mosquitoPig(k));
    for (const [x, t] of [[0.6, 1], [1.05, 4], [1.5, 2]]) potAt(k, x, 0.02, f + 0.34, r, t);
  },
  // Aparejos de pesca: se traspasa
  16: (k, c) => { const { f, y } = c, r = c.r;
    showcase(k, -2.6, 0.6, y + 0.45, y + 1.95, f, 0.6, () => { for (let i = 0; i < 9; i++) { const x = -2.35 + i * 0.16; pipe(k, 'bamboo', [[x, y + 0.46, f - 0.18], [x + 0.03, y + 1.9, f - 0.52]], [0.012, 0.004], 4); } for (let i = 0; i < 5; i++) { const x = -0.65 + i * 0.24; pipe(k, 'rope', [[x, y + 1.95, f - 0.4], [x, y + 1.5 - (i % 2) * 0.15, f - 0.4]], 0.003, 3); k.at(T(x, y + 1.4 - (i % 2) * 0.15, f - 0.4), () => ball(k, ['paint_red', 'paint_yellow', 'paint_teal'][i % 3], 0, 0, 0, 0.07, 10, { sy: 1.3 })); } k.at(T(-0.2, y + 0.46, f - 0.28), () => netHeap(k, 0.30, 5)); }, { mull: 3, back: [0.4, 0.36, 0.3] });
    k.box('paper', -1.7, y + 1.45, f + 0.03, 0.46, 0.60, 0.004, { rz: 2 }); k.at(T(0, 0, f + 0.033), () => lines(k, 'paint_red', -1.88, y + 1.66, 0.36, 4, 0.14, rng(44)));
    slidingDoor(k, 2.1, 1.6, y, f, { dark: true }); step(k, 2.1, 1.8, f); weeds(k, 3.2, 0.04, f + 0.24, r, 24); weeds(k, -3.0, 0.04, f + 0.24, r, 18);
    crate(k, -3.05, 0.02, f + 0.34, 10, 'wood_grey'); k.at(T(0.95, 0.12, f + 0.34), () => buoy(k, 'paint_red'));
  },
};
const blot2 = (k, x, y, z, R, r) => fill(k, 'rust', Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, q = R * r.r(0.4, 1.2); return [x + Math.cos(a) * q * 0.22, y + Math.sin(a) * q * (Math.sin(a) < 0 ? 2.6 : 0.8)]; }), z, [1.15, 1.0, 0.85]);
// Polígono tumbado (mira arriba).
const fill2 = (k, mat, pts, y, tint) => { for (let i = 1; i < pts.length - 1; i++) k.tri(mat, [pts[0][0], y, pts[0][1]], [pts[i + 1][0], y, pts[i + 1][1]], [pts[i][0], y, pts[i][1]], { tint }); };

const WALLS = { 0: 'stucco_warm', 1: 'stucco', 2: 'wood_dark', 4: 'wood_grey', 5: 'stucco_warm', 6: 'corrugated', 7: 'stucco', 8: 'wood_dark', 9: 'stucco_warm', 10: 'stucco', 11: 'wood_dark', 14: 'stucco', 15: 'wood', 16: 'wood_grey' };
const HOLES = { 0: [-2.6, 2.6, 0, 2.12, 1.5], 1: [-2.5, -0.5, 0, 2.1, 0.9], 2: [-3.0, -0.4, 0.42, 1.95, 1.25], 5: [0.0, 3.1, 0.40, 1.98, 1.45], 7: [-3.1, 0.7, 0.52, 1.92, 0.55], 8: [-2.3, 2.3, 0, 2.12, 1.35], 10: [-2.7, 2.7, 0, 0.72, 0.8], 11: [-0.9, 3.15, 0.34, 2.08, 0.95], 16: [-2.6, 0.6, 0.45, 1.95, 0.6] };
/** Opciones propias de cada casa de la calle (índice de STREET). */
export const streetOpts = (i, o) => FRONTS[i] ? { ...o, front: FRONTS[i], wall: WALLS[i], hole: HOLES[i], pots: 0, ac: false } : o;

// ------------------------------------------------------------------ Lo que hay en la calle y no es de ninguna casa
// Centro de la calle a la altura z.
const mid = (z) => { const c = L.ROUTE; let best = c[0]; for (const p of c) if (p[0] > 490 && p[0] < 530 && Math.abs(p[2] - z) < Math.abs(best[2] - z)) best = p; return best; };
export const BOOTH_AT = () => { const p = mid(-371.25); return [p[0] - 3.48, p[1] - 0.05, -371.25]; };
export function street(k) {
  const r = rng(3131);
  // Guirnaldas de farolillos de un alero a otro
  for (const z of [-373.5, -408.6]) { const p = mid(z), a = [p[0] - 3.08, p[1] + 3.42, z], b = [p[0] + 3.08, p[1] + 3.42, z + 0.5], at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * 0.34, lerp(a[2], b[2], t)];
    pipe(k, 'rope', Array.from({ length: 17 }, (_, i) => at(i / 16)), 0.008, 4); for (const e of [a, b]) pipe(k, WD, [[e[0] + (e === a ? -0.35 : 0.35), e[1], e[2]], [e[0], e[1], e[2]]], 0.025, 6);
    for (let i = 1; i < 8; i++) { const q = at(i / 8); pipe(k, 'rope', [q, [q[0], q[1] - 0.07, q[2]]], 0.004, 3); k.at(T(q[0], q[1] - 0.385, q[2]), () => { K.paperLamp(k, 0.125, 0.25, i % 2 ? 'lantern_paper' : 'glow_red'); }); } }
  // Pasadizo de escalones entre dos casas: sube hasta una puerta cerrada
  { const z = -405.28, p = mid(z), x0 = p[0] + 3.12, y0 = p[1] - 0.04, W = 1.66;
    for (let i = 0; i < 11; i++) { const x = x0 + 0.75 + i * 0.30, top = y0 + (i + 1) * 0.175; k.bbox('stone_cut', x + 0.16, (y0 - 0.3 + top) / 2, z, 0.33, top - y0 + 0.3, W, 0.022, { tint: shade(r.r(0.78, 1.0)) }); if (r() < 0.5) weeds(k, x + 0.04, top, z + (r() < 0.5 ? -0.68 : 0.68), r, 8); }
    const xt = x0 + 0.75 + 11 * 0.30, yt = y0 + 11 * 0.175; k.box('stone', xt + 0.65, (y0 - 0.3 + yt) / 2, z, 1.0, yt - y0 + 0.3, W);
    k.box('wood_grey', xt + 1.18, yt + 1.17, z, 0.09, 2.34, W, { grain: 'y' }); k.at(chain(T(xt + 1.12, yt, z), RY(-90)), () => { slidingDoor(k, 0, 1.2, 0.02, 0, { dark: true }); });
    k.at(chain(T(xt + 0.9, yt + 2.22, z), RY(90)), () => K.kawara(k, W + 0.2, 0.85, 0, 0.24, 'roof', { gable: false, soffit: 0 }));
    k.at(T(xt + 0.72, yt + 1.55, z + 0.56), () => { K.paperLamp(k, 0.11, 0.24, 'shoji'); }); pipe(k, WD, [[xt + 0.72, yt + 1.86, z + 0.56], [xt + 0.72, yt + 1.86, z + 1.28]], 0.018, 6); pipe(k, 'rope', [[xt + 0.72, yt + 1.86, z + 0.56], [xt + 0.72, yt + 1.77, z + 0.56]], 0.006, 4); k.light(xt + 0.5, yt + 1.5, z + 0.3, WARM, 0.8, 3.6);
    pipe(k, 'steel_dark', [[x0 + 0.70, y0 + 1.05, z - 0.74], [xt, yt + 0.92, z - 0.74]], 0.022, 7); for (const t of [0.02, 0.5, 0.98]) { const x = lerp(x0 + 0.75, xt, t), y = lerp(y0 + 0.17, yt, t); pipe(k, 'steel_dark', [[x, y - 0.05, z - 0.74], [x, y + 0.92, z - 0.74]], 0.018, 6); }
    // Cañas cruzadas a la entrada y el dintel
    for (const e of [-1, 1]) { k.bbox(WD, x0 + 0.02, y0 + 1.07, z + e * 0.78, 0.12, 2.96, 0.12, 0.015); pipe(k, 'bamboo', [[x0 - 0.015, y0 + 0.42, z - e * 0.80], [x0 - 0.015, y0 + 0.95, z + e * 0.80]], 0.028, 8); }
    k.bbox(WD, x0 + 0.02, y0 + 2.50, z, 0.13, 0.13, 1.85, 0.015); k.at(chain(T(x0 - 0.042, y0 + 0.70, z), RY(-90)), () => { k.box('paper', 0, 0, 0, 0.36, 0.22, 0.01); k.at(T(0, 0, 0.006), () => lines(k, 'paint_red', -0.14, 0.03, 0.28, 2, 0.085, rng(2))); });
    for (let i = 0; i < 3; i++) potAt(k, x0 + 0.95 + i * 0.6, y0 + (i * 2 + 1) * 0.175, z + 0.62, r, i);
  }
  // Rayuela de tiza delante de la casa de los niños
  { const q = L.STREET[14], p = mid(q.z), x = p[0] - 1.15, y = p[1] + 0.012, chalk = (a, b) => pipe(k, 'steel_white', [[a[0], y - 0.004, a[1]], [b[0], y - 0.004, b[1]]], 0.009, 4, { tint: [0.9, 0.9, 0.86] });
    let z = q.z + 1.6; for (const n of [1, 1, 2, 1, 2, 1]) { const s = 0.42; for (let i = 0; i < n; i++) { const cx = x + (n === 2 ? (i - 0.5) * s : 0); chalk([cx - s / 2, z], [cx + s / 2, z]); chalk([cx - s / 2, z - s], [cx + s / 2, z - s]); chalk([cx - s / 2, z], [cx - s / 2, z - s]); chalk([cx + s / 2, z], [cx + s / 2, z - s]); } z -= s; }
    ball(k, 'stone_cut', x + 0.05, y + 0.02, q.z + 0.4, 0.045, 8, { sy: 0.6 }); }
  // Carteles de la fiesta en los muros del final
  for (const [zi, side, t] of [[-361.75, -1, 2], [-414.75, 1, -3]]) { const p = mid(zi); k.at(chain(T(p[0] + side * 3.0, p[1] + 1.35, zi), RY(-side * 90)), () => { k.box('wood_grey', 0, 0, -0.035, 0.72, 0.98, 0.035, { grain: 'y' }); for (const x of [-0.28, 0.28]) k.box(WD, x, -0.86, -0.045, 0.06, 1.0, 0.04); tidePoster(k, 0, 0, -0.012, { tilt: t }); }); }
}

// ------------------------------------------------------------------ Interiores. Origen en el suelo, centro de la sala; +z es la calle.
export function iceLayers(k) {
  const r = rng(88), B = -2.93;
  // Tiras de la carta por la pared de poniente y reloj parado
  k.box(WD, -3.715, 2.16, -0.3, 0.035, 0.045, 3.4);
  for (let i = 0; i < 9; i++) k.at(chain(T(-3.705, 1.86, 1.1 - i * 0.34), RY(90), RZ(r.r(-2, 2))), () => { k.box('paper', 0, 0, 0, 0.19, 0.54, 0.006, { tint: [1, 0.97, 0.86] }); k.box(['paint_red', 'paint_blue', 'paint_green'][i % 3], 0, 0.22, 0.005, 0.15, 0.05, 0.002); for (let j = 0; j < 4; j++) k.at(T(0, 0, 0.004), () => lines(k, 'paint_black', -0.045, 0.11 - j * 0.085, 0.09, 1, 0.075, r)); ball(k, 'brass', 0, 0.252, 0.008, 0.008, 6); });
  k.at(chain(T(-3.70, 2.38, 0.0), RY(90)), () => clock(k, 0, 0, 0, 0.14));
  k.at(chain(T(-3.72, 1.55, -2.0), RY(90)), () => poster(k, 'sandia', 0.52, 0.74, { seed: 2 }));
  k.at(chain(T(-3.72, 1.55, 2.25), RY(90)), () => poster(k, 'fiesta', 0.52, 0.74, { seed: 4 }));
  k.at(chain(T(3.72, 1.55, 1.5), RY(-90)), () => poster(k, 'mar', 0.72, 0.52, { seed: 3 }));
  k.at(chain(T(3.725, 1.62, 0.55), RY(-90)), () => C.calendar(k));
  // Tele en la esquina, apagada, sobre su repisa
  k.at(chain(T(3.34, 2.02, -2.54), RY(-45)), () => { k.box(WD, 0, -0.02, 0, 0.66, 0.04, 0.46); for (const x of [-0.26, 0.26]) pipe(k, 'steel_dark', [[x, -0.03, 0.14], [x, -0.30, -0.22]], 0.012, 5); k.bbox('wood', 0, 0.22, -0.02, 0.58, 0.44, 0.34, 0.04, { tint: [0.7, 0.5, 0.4] }); k.box('dark', -0.05, 0.23, 0.152, 0.40, 0.33, 0.006); k.box('glass', -0.05, 0.23, 0.160, 0.38, 0.31, 0.004); for (const y of [0.31, 0.22]) k.at(chain(T(0.22, y, 0.152), RX(90)), () => k.cyl('steel', 0, 0, 0, 0.028, 0.028, 0.022, 10)); });
  // Sobre el mostrador: caja de cuentas, bote de galletas, servilletero, radio y siropes
  const Y = 1.06;
  k.at(chain(T(-1.55, Y, -1.66), RY(8)), () => { k.bbox(WD, 0, 0.07, 0, 0.40, 0.14, 0.30, 0.015); k.bbox('wood', 0, 0.165, -0.05, 0.36, 0.05, 0.16, 0.01, { rx: 18 }); for (let i = 0; i < 12; i++) k.cyl(i % 5 ? 'paper' : 'paint_red', -0.13 + (i % 4) * 0.085, 0.17, -0.09 + Math.floor(i / 4) * 0.045, 0.016, 0.016, 0.03, 8); k.box('brass', 0, 0.06, 0.153, 0.09, 0.025, 0.008); });
  jar(k, 0.95, Y, -1.56, r, 'wood'); jar(k, 1.20, Y, -1.54, r, 'paint_yellow');
  k.at(T(-0.25, Y, -1.55), () => { k.bbox('steel', 0, 0.05, 0, 0.16, 0.10, 0.07, 0.012); k.box('paper', 0, 0.115, 0, 0.12, 0.07, 0.035); });
  for (let i = 0; i < 4; i++) bottle(k, -0.52 + i * 0.09, Y, -1.92, ['glass_red', 'glass_green', 'glass_gold', 'glass_blue'][i]);
  // En las mesas de la ventana: azucarero, bandeja y un tebeo abierto
  for (const s of [-1, 1]) { turned(k, 'paint_cream', s * 2.0, 0.825, 2.66, [[0.04, 0], [0.055, 0.06], [0.045, 0.08], [0.01, 0.095]], 12); k.bbox('wood_red', s * 2.75, 0.838, 2.68, 0.34, 0.022, 0.24, 0.008); turned(k, 'glass', s * 2.70, 0.849, 2.68, [[0.028, 0], [0.033, 0.11]], 10); }
  k.box('paper', -1.55, 0.833, 2.66, 0.30, 0.014, 0.21, { ry: 12 });
  // Estante de siropes en la pared, felpudo, paraguas, sombrero olvidado y una sandalia
  k.box('wood', -3.62, 1.30, -0.55, 0.22, 0.03, 1.3); for (let i = 0; i < 7; i++) bottle(k, -3.62, 1.315, -1.08 + i * 0.175, ['glass_red', 'glass_green', 'glass_gold', 'glass_blue', 'glass_red', 'glass_gold', 'glass_green'][i]);
  k.box('tatami', 0, 0.012, 2.52, 1.25, 0.022, 0.62, { tint: [0.75, 0.6, 0.4] });
  k.at(T(1.22, 0, 2.70), () => { turned(k, 'bark_cedar', 0, 0, 0, [[0.11, 0], [0.12, 0.40], [0.105, 0.41], [0.095, 0.02]], 14); pipe(k, 'paint_teal', [[0, 0.05, 0], [0.04, 0.48, -0.02], [0.08, 0.76, -0.03]], [0.01, 0.042, 0.008], 8); pipe(k, 'wood', [[0.08, 0.76, -0.03], [0.10, 0.92, -0.04], [0.05, 0.93, -0.04]], 0.012, 6); });
  k.at(chain(T(1.52, 0.46, 0.50), RY(30)), () => { turned(k, 'tatami', 0, 0, 0, [[0.001, 0.004], [0.19, 0], [0.195, 0.012], [0.095, 0.02], [0.085, 0.095], [0.001, 0.11]], 20, { tint: [1.3, 1.1, 0.7] }); turned(k, 'cloth_red', 0, 0.022, 0, [[0.097, 0], [0.093, 0.032]], 20); });
  shoes(k, -1.75, 0.0, -0.05, 70, 'paint_blue', { s: 0.72, flip: true });
  // Campanilla en la ventana y tiras de papel del ventilador del techo
  pipe(k, 'rope', [[2.3, 2.73, 2.70], [2.3, 2.02, 2.70]], 0.003, 3); k.at(T(2.3, 2.02, 2.70), () => K.furin(k, 'glass_blue'));
  for (const s of [-1, 1]) for (let y = 0; y < 5; y++) pipe(k, 'bamboo', [[s * 2.35 - 1.1, 2.02 + y * 0.022, 2.925 - y * 0.002], [s * 2.35 + 1.1, 2.02 + y * 0.022, 2.925 - y * 0.002]], 0.014, 5, { tint: [1.0, 0.85, 0.65] });
  k.at(T(2.6, 0, -0.30), () => standFan(k, 1.05, 1, 'paint_blue'));
  // El cable del ventilador, suelto, con la clavija en el suelo
  pipe(k, 'paint_black', [[2.6, 0.03, -0.45], [2.75, 0.009, -0.75], [2.55, 0.009, -0.98], [2.72, 0.009, -1.12]], 0.007, 5); k.bbox('paint_black', 2.75, 0.018, -1.16, 0.04, 0.03, 0.06, 0.008, { ry: -35 }); for (const e of [-0.01, 0.01]) k.box('brass', 2.775 + e, 0.018, -1.20, 0.006, 0.006, 0.035, { ry: -35 });
}
// Un paño del biombo: sol, montes, olas y una rama de pino según el lado.
const screenPaint = (k, side) => {
  fill(k, 'paint_teal', [[-0.2, 0.09], [0.2, 0.09], [0.2, 0.34], [0.07, 0.30], [-0.05, 0.38], [-0.2, 0.31]], 0.0, [0.75, 0.9, 1.0]);
  for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) { const p = ring(i * 0.12 + (j % 2) * 0.05, 0.13 + j * 0.06, 0.055, 0.028, 8, 0.3, 2.84); for (let q = 1; q < p.length; q++) dash(k, 'paper', p[q - 1], p[q], 0.008, 0.0012); }
  if (side === 0) { fill(k, 'paint_red', ring(0, 1.22, 0.11, 0.11, 22), 0.001); fill(k, 'paint_blue', [[-0.2, 0.33], [-0.02, 0.70], [0.05, 0.70], [0.2, 0.42], [0.2, 0.31]], 0.0004, [0.7, 0.75, 0.9]); return; }
  const m = side < 0 ? 1 : -1; dash(k, 'paint_black', [-0.2 * m, 0.55], [-0.04 * m, 0.98], 0.028, 0.001); dash(k, 'paint_black', [-0.04 * m, 0.98], [0.13 * m, 1.12], 0.018, 0.0012); dash(k, 'paint_black', [-0.08 * m, 0.86], [0.08 * m, 0.80], 0.012, 0.0014);
  for (const [x, y, s] of [[0.10, 1.15, 1], [-0.07, 1.06, 0.8], [0.07, 0.82, 0.7], [-0.11, 1.30, 0.55]]) fill(k, 'paint_green', [...ring(x * m, y, 0.11 * s, 0.06 * s, 10, 0, 3.1416)], 0.0016 + s * 0.0004, [0.8, 0.85, 0.7]);
};
const lampStand = (k, x, z, turn, energy) => k.at(chain(T(x, 0, z), RY(turn)), () => {
  for (let i = 0; i < 3; i++) { const a = i * 2.094; pipe(k, 'steel_dark', [[Math.cos(a) * 0.30, 0.01, Math.sin(a) * 0.30], [0, 0.30, 0]], 0.014, 6); ball(k, 'dark', Math.cos(a) * 0.30, 0.016, Math.sin(a) * 0.30, 0.022, 6); }
  k.cyl('steel_dark', 0, 0.22, 0, 0.022, 0.022, 0.9, 10); k.cyl('steel', 0, 1.05, 0, 0.015, 0.015, 0.80, 8); k.cyl('steel_dark', 0, 1.08, 0, 0.030, 0.030, 0.06, 10);
  k.at(T(0, 1.86, 0), () => { pipe(k, 'steel_dark', [[-0.22, 0, 0], [-0.22, -0.05, 0], [0.22, -0.05, 0], [0.22, 0, 0]], 0.012, 6);
    k.at(RX(-74), () => { turned(k, 'steel_dark', 0, -0.06, 0, [[0.001, 0], [0.075, 0.01], [0.10, 0.07], [0.20, 0.19], [0.205, 0.20]], 22); turned(k, 'steel_white', 0, -0.052, 0, [[0.19, 0.185], [0.09, 0.068], [0.06, 0.02], [0.001, 0.015]], 22); ball(k, 'glow_warm', 0, 0.055, 0, 0.048, 12);
      for (const e of [-1, 1]) { k.quad('paint_black', [-0.13, 0.135, e * 0.198], [0.13, 0.135, e * 0.198], [0.17, 0.32, e * 0.25], [-0.17, 0.32, e * 0.25]); k.quad('paint_black', [0.13, 0.135, e * 0.198], [-0.13, 0.135, e * 0.198], [-0.17, 0.32, e * 0.25], [0.17, 0.32, e * 0.25]); } }); });
  k.light(0, 1.8, -0.35, [1, 0.82, 0.58], energy, 5.5, { always: true }); k.solid('muro', 0, 0.9, 0, 0.3, 1.8, 0.3);
});
const bellowsCamera = (k) => {
  // mira a −z, hacia la silla
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.571; pipe(k, 'wood', [[Math.cos(a) * 0.40, 0.015, Math.sin(a) * 0.40], [Math.cos(a) * 0.045, 1.14, Math.sin(a) * 0.045]], [0.020, 0.028], 8, { tint: [1.1, 0.85, 0.6] }); ball(k, 'brass', Math.cos(a) * 0.40, 0.02, Math.sin(a) * 0.40, 0.024, 8); pipe(k, 'brass', [[Math.cos(a) * 0.23, 0.58, Math.sin(a) * 0.23], [0, 0.58, 0]], 0.007, 5); }
  turned(k, 'brass', 0, 1.10, 0, [[0.07, 0], [0.085, 0.03], [0.04, 0.07], [0.035, 0.09]], 14); k.bbox('wood', 0, 1.21, -0.02, 0.26, 0.04, 0.42, 0.008, { tint: [0.9, 0.62, 0.42] });
  k.bbox('wood', 0, 1.38, 0.13, 0.30, 0.30, 0.07, 0.014, { tint: [0.9, 0.62, 0.42] }); k.box('dark', 0, 1.38, 0.17, 0.22, 0.22, 0.006);
  for (let i = 0; i < 7; i++) { const s = 0.255 - i * 0.012, z = 0.08 - i * 0.032; k.bbox('velvet', 0, 1.375, z, s, s, 0.019, 0.006, { tint: [1.5, 0.22, 0.24] }); k.box('dark', 0, 1.375, z - 0.016, s - 0.045, s - 0.045, 0.016); }
  k.bbox('wood', 0, 1.37, -0.155, 0.20, 0.22, 0.035, 0.008, { tint: [0.9, 0.62, 0.42] }); for (const e of [-0.11, 0.11]) k.box('brass', e, 1.31, -0.155, 0.018, 0.18, 0.022);
  k.at(chain(T(0, 1.375, -0.172), RX(-90)), () => { turned(k, 'brass', 0, 0, 0, [[0.062, 0], [0.064, 0.025], [0.048, 0.03], [0.05, 0.075], [0.056, 0.085], [0.044, 0.084]], 20); k.cyl('dark', 0, 0.05, 0, 0.044, 0.044, 0.008, 16); ball(k, 'glass_blue', 0, 0.056, 0, 0.034, 14, { sy: 0.35 }); });
  // Paño negro echado sobre la trasera, con sus pliegues
  K.sway(k, 7, () => { const n = 10, row = (t, i) => { const u = i / n * 2 - 1, fold = 0.018 * Math.sin(i * 2.4); return t === 0 ? [u * 0.16, 1.545, 0.11 + fold * 0.2] : t === 1 ? [u * 0.20, 1.54 - u * u * 0.05, 0.24 + fold] : t === 2 ? [u * 0.23, 1.30 - u * u * 0.08, 0.31 + fold * 2] : [u * 0.25, 1.02 + 0.07 * Math.sin(i * 1.3), 0.30 + fold * 2.6]; };
    for (let t = 0; t < 3; t++) for (let i = 0; i < n; i++) k.quad('cloth_indigo', row(t + 1, i), row(t + 1, i + 1), row(t, i + 1), row(t, i), { tint: [0.28, 0.20, 0.16] }); });
  pipe(k, 'paint_black', [[0.09, 1.30, -0.155], [0.24, 1.05, -0.05], [0.17, 0.92, 0.10], [0.22, 0.86, 0.16]], 0.005, 5); ball(k, 'paint_red', 0.22, 0.84, 0.165, 0.024, 10, { sy: 1.3, tint: [0.5, 0.4, 0.4] });
  k.solid('muro', 0, 0.75, 0, 0.5, 1.5, 0.5);
};
export function studioLayers(k) {
  const r = rng(404);
  k.at(chain(T(0.95, 0, 0.70), RY(18)), () => bellowsCamera(k));
  lampStand(k, -1.55, -0.55, 38, 1.7); lampStand(k, 1.95, -0.75, -38, 0.8);
  // Cables por el suelo hasta el enchufe
  for (const p of [[[-1.55, -0.55], [-1.95, -0.95], [-1.80, -1.75], [-2.55, -2.1], [-2.6, -2.90]], [[1.95, -0.75], [2.35, -1.15], [2.25, -1.95], [2.28, -2.90]]]) { pipe(k, 'paint_black', p.map(([x, z], i) => [x, i === p.length - 1 ? 0.25 : 0.028, z]), 0.008, 5); const e = p.at(-1); k.bbox('paper', e[0], 0.28, -2.92, 0.11, 0.11, 0.03, 0.008); }
  // Retratos sueltos en las paredes, cada uno con su marco
  const portrait = (x, y, z, ry, w, h, tone) => k.at(chain(T(x, y, z), RY(ry)), () => { k.bbox(r.pick([WD, 'brass', 'wood']), 0, 0, 0.012, w + 0.06, h + 0.06, 0.028, 0.008); k.box('paper', 0, 0, 0.028, w, h, 0.004, { tint: [0.86 * tone, 0.74 * tone, 0.54 * tone] }); fill(k, 'paint_black', ring(0, h * 0.12, w * 0.14, h * 0.13, 14), 0.032, [1.4, 1.0, 0.7]); fill(k, 'paint_black', [[-w * 0.30, -h * 0.48], [w * 0.30, -h * 0.48], [w * 0.24, -h * 0.10], [w * 0.10, h * 0.01], [-w * 0.10, h * 0.01], [-w * 0.24, -h * 0.10]], 0.0325, [1.6, 1.15, 0.8]); });
  for (const [x, y, w, h] of [[-2.45, 1.75, 0.42, 0.54], [-1.98, 1.90, 0.26, 0.32], [-2.02, 1.45, 0.30, 0.38]]) portrait(x, y, -2.93, 0, w, h, r.r(0.85, 1.1));
  for (const [z, y, w, h] of [[-0.55, 1.72, 0.36, 0.46], [-1.05, 1.55, 0.28, 0.36], [1.78, 1.85, 0.44, 0.34], [2.35, 1.62, 0.26, 0.34], [0.25, 2.20, 0.34, 0.26], [0.85, 2.20, 0.26, 0.26]]) portrait(3.72, y, z, -90, w, h, r.r(0.85, 1.1));
  // Perchero con kimono y sombreros, biombo y caballito de madera
  k.at(chain(T(-2.15, 0, -2.5), RY(12)), () => { yukata(k, 0, 0.26, 0, 'cloth_red', [1.0, 0.8, 0.8]); k.cyl(WD, 0, 0, -0.03, 0.02, 0.02, 0.3, 8); k.solid('muro', 0, 0.7, 0, 0.7, 1.4, 0.3); });
  k.at(chain(T(2.35, 0, -2.05), RY(-28)), () => { const m = 'wood'; for (const z of [-0.14, 0.14]) pipe(k, m, [[-0.42, 0.14, z], [-0.25, 0.04, z], [0, 0.015, z], [0.25, 0.04, z], [0.42, 0.14, z]], 0.028, 7); for (const x of [-0.16, 0.16]) for (const z of [-0.14, 0.14]) pipe(k, m, [[x * 1.3, 0.05, z], [x * 0.8, 0.40, z * 0.6]], 0.028, 7); k.bbox(m, 0, 0.45, 0, 0.52, 0.16, 0.20, 0.06); pipe(k, m, [[0.20, 0.50, 0], [0.30, 0.68, 0], [0.34, 0.74, 0]], 0.065, 10); k.bbox(m, 0.41, 0.74, 0, 0.24, 0.12, 0.13, 0.04, { rz: -18 }); k.bbox('velvet', 0, 0.545, 0, 0.24, 0.04, 0.22, 0.015, { tint: [2.4, 0.4, 0.4] }); pipe(k, 'paint_black', [[-0.26, 0.50, 0], [-0.36, 0.38, 0], [-0.37, 0.24, 0]], [0.035, 0.02, 0.004], 7); for (const z of [-0.06, 0.06]) { ball(k, 'dark', 0.45, 0.77, z, 0.012, 6); k.tri(m, [0.31, 0.79, z], [0.36, 0.80, z], [0.32, 0.88, z]); k.tri(m, [0.36, 0.80, z], [0.31, 0.79, z], [0.32, 0.88, z]); } k.solid('muro', 0, 0.4, 0, 0.8, 0.8, 0.35); });
  k.at(chain(T(-2.75, 0, 1.55), RY(62)), () => { for (const [x, z, a] of [[-0.44, -0.05, 24], [0, 0.04, -24], [0.44, -0.05, 24]]) k.at(chain(T(x, 0, z), RY(a)), () => { frame(k, -0.22, 0.22, 0.06, 1.55, 0, 0.045); k.box('paper', 0, 0.80, -0.01, 0.43, 1.45, 0.012, { tint: [1.0, 0.92, 0.70] }); k.at(T(0, 0, 0.0005), () => screenPaint(k, x)); k.at(RY(180), () => k.at(T(0, 0, 0.0205), () => screenPaint(k, -x))); for (const y of [0.03, 0.09]) k.box(WD, 0, y, 0, 0.05, 0.07, 0.07); }); k.solid('muro', 0, 0.8, 0, 1.3, 1.6, 0.35); });
  // Mesa del fotógrafo: álbumes, lupa, timbre, tira de negativos y un ventilador pequeño
  for (let i = 0; i < 3; i++) k.bbox(['velvet', WD, 'paint_black'][i], 2.42, 0.865 + i * 0.045, 1.46, 0.28, 0.042, 0.22, 0.008, { ry: i * 9 - 6, tint: i ? undefined : [2, 0.5, 0.5] });
  turned(k, 'brass', 2.80, 0.84, 1.62, [[0.07, 0], [0.065, 0.015], [0.05, 0.05], [0.01, 0.065], [0.012, 0.085]], 16);
  pipe(k, 'brass', ring(0, 0, 0.05, 0.05, 16).map(([a, b]) => [2.75 + a, 0.850, 1.36 + b]), 0.007, 5); pipe(k, WD, [[2.80, 0.850, 1.36], [2.93, 0.850, 1.38]], 0.012, 6);
  for (let i = 0; i < 4; i++) k.box('dark', 2.56 + i * 0.07, 0.8405, 1.68, 0.062, 0.002, 0.045);
  k.at(chain(T(3.13, 0.838, 1.38), RY(-105)), () => standFan(k, 0.34, 0.55, 'paint_teal'));
  // Bajo la luz roja: la mesa de revelado
  k.at(T(3.05, 0, -2.45), () => { k.bbox('wood', 0, 0.72, 0, 0.90, 0.05, 0.50, 0.01); for (const x of [-0.40, 0.40]) for (const z of [-0.20, 0.20]) k.box(WD, x, 0.36, z, 0.055, 0.72, 0.055); for (let i = 0; i < 3; i++) { const x = -0.28 + i * 0.28; for (const [dx, dz, w, d] of [[-0.11, 0, 0.012, 0.32], [0.11, 0, 0.012, 0.32], [0, -0.16, 0.23, 0.012], [0, 0.16, 0.23, 0.012]]) k.box('steel_white', x + dx, 0.775, dz, w, 0.06, d); k.box('water_still', x, 0.775, 0, 0.20, 0.004, 0.30, { skip: 'dlrfb' }); k.box('paper', x, 0.752, 0, 0.16, 0.004, 0.22, { ry: i * 8 - 8, tint: [0.8, 0.7, 0.6] }); } for (let i = 0; i < 3; i++) bottle(k, -0.34 + i * 0.12, 0.745, -0.20, 'glass_gold'); k.solid('muro', 0, 0.4, 0, 0.9, 0.8, 0.5); });
  // Tarima de la silla y cartel de precios junto a la puerta
  k.box('paper', -1.20, 1.55, 2.915, 0.34, 0.46, 0.008); k.at(chain(T(-1.20, 1.55, 2.905), RY(180)), () => lines(k, 'paint_black', -0.13, 0.15, 0.26, 6, 0.058, rng(3)));
}

// ------------------------------------------------------------------ Baño público
/** Barreño amarillo de baño, con su aro rojo. */
export const washBowl = (k) => { turned(k, 'paint_yellow', 0, 0, 0, [[0.001, 0.012], [0.085, 0.012], [0.095, 0], [0.105, 0], [0.132, 0.085], [0.150, 0.112], [0.150, 0.122], [0.136, 0.122], [0.118, 0.090], [0.096, 0.028], [0.001, 0.026]], 24, { tint: [1.05, 1.0, 0.8] }); turned(k, 'paint_red', 0, 0.062, 0, [[0.123, 0], [0.131, 0.020]], 24); };
// Banqueta de baño: asiento redondeado y dos patas con hueco.
const bathStool = (k) => { k.bbox('wood', 0, 0.235, 0, 0.34, 0.045, 0.23, 0.02, { tint: [1.35, 1.15, 0.85] }); for (const x of [-0.125, 0.125]) { for (const z of [-0.075, 0.075]) k.bbox('wood', x, 0.108, z, 0.045, 0.215, 0.05, 0.012, { tint: [1.25, 1.05, 0.78] }); k.bbox('wood', x, 0.19, 0, 0.040, 0.05, 0.16, 0.008, { tint: [1.25, 1.05, 0.78] }); } k.box('wood', 0, 0.18, 0, 0.23, 0.035, 0.028, { tint: [1.1, 0.95, 0.72] }); k.box('dark', 0, 0.259, 0, 0.10, 0.003, 0.028); };
export const bathPlace = (k, r) => {
  k.at(chain(T(0, 0, r.r(-0.08, 0.08)), RY(r.r(-25, 25))), () => bathStool(k));
  k.at(T(-0.36, 0, r.r(-0.08, 0.08)), () => { washBowl(k); if (r() < 0.5) { turned(k, 'water_still', 0, 0.075, 0, [[0.113, 0], [0.001, 0.001]], 20); } });
  if (r() < 0.6) k.bbox('cloth_white', 0.01, 0.272, 0, 0.16, 0.030, 0.18, 0.012, { ry: r.r(-30, 30) });
};
/** Puesto de lavado en la pared (z = 0, mira a +z): poyete de azulejo, espejo, repisa, grifos, ducha y anuncio. */
export const washStation = (k, n) => {
  const r = rng(61 + n);
  k.box('tile_bath', 0, 0.32, 0.09, 0.84, 0.64, 0.18, { tint: [0.78, 0.90, 0.90] }); k.bbox('stone_cut', 0, 0.655, 0.10, 0.86, 0.035, 0.22, 0.008);
  k.box('mirror', 0, 1.06, 0.012, 0.46, 0.56, 0.006); frame(k, -0.24, 0.24, 0.775, 1.345, 0.014, 0.028, 'steel');
  k.bbox('steel', 0, 0.735, 0.055, 0.50, 0.018, 0.09, 0.004);
  for (let i = 0; i < 3; i++) { const x = -0.16 + i * 0.13 + r.r(-0.02, 0.02); if (r() < 0.72) turned(k, r.pick(['paint_teal', 'paint_cream', 'paint_red', 'paint_green']), x, 0.744, 0.065, [[0.032, 0], [0.034, 0.10], [0.014, 0.125], [0.013, 0.16]], 10); }
  k.bbox('steel_white', 0.31, 0.68, 0.13, 0.13, 0.022, 0.09, 0.008); k.bbox('paint_cream', 0.31, 0.705, 0.13, 0.08, 0.035, 0.05, 0.014);
  for (const e of [-0.13, 0.13]) { pipe(k, 'steel', [[e, 0.46, 0.175], [e, 0.46, 0.25], [e, 0.42, 0.285], [e, 0.375, 0.285]], [0.022, 0.018, 0.015, 0.013], 8); k.cyl('steel', e, 0.46, 0.215, 0.012, 0.012, 0.05, 8); k.box(e < 0 ? 'paint_red' : 'paint_blue', e, 0.515, 0.215, 0.07, 0.016, 0.018); k.box(e < 0 ? 'paint_red' : 'paint_blue', e, 0.515, 0.215, 0.018, 0.015, 0.07); }
  pipe(k, 'steel', [[0.30, 0.66, 0.06], [0.37, 0.90, 0.05], [0.34, 1.25, 0.05], [0.30, 1.40, 0.07]], 0.010, 6); k.at(chain(T(0.30, 1.42, 0.09), RX(55)), () => turned(k, 'steel', 0, -0.03, 0, [[0.016, 0], [0.050, 0.04], [0.048, 0.055], [0.001, 0.055]], 14)); k.box('steel', 0.30, 1.37, 0.03, 0.05, 0.07, 0.06);
  // Anuncio pintado sobre el espejo
  const col = [['paint_blue', [1, 1, 1]], ['paint_red', [0.9, 0.9, 0.9]], ['paint_green', [1.2, 1.2, 1.2]], ['paint_black', [1.5, 1.5, 1.5]]][n % 4];
  k.box('paper', 0, 1.66, 0.012, 0.66, 0.34, 0.012, { tint: [1, 0.96, 0.84] }); frame(k, -0.335, 0.335, 1.49, 1.83, 0.012, 0.026, 'steel');
  k.at(T(0, 0, 0.020), () => { fill(k, col[0], ring(-0.20, 1.66, 0.085, 0.085, 16), 0, col[1]); lines(k, col[0], -0.07, 1.73, 0.34, 1, 0.14, rng(n + 2)); lines(k, 'paint_black', -0.07, 1.57, 0.34, 2, 0.05, rng(n + 9)); });
};
/** Mural pintado del fondo: cielo, nubes, el volcán nevado, cabo con pinos, mar, torii y velas. Ancho 2W, alto 2,35. */
export function bathMural(k, W) {
  const r = rng(1902), M = 'cloth_plain', STEP = 0.09;
  // Franja entre bottom(x) y top(x), con degradado vertical de c0 a c1.
  const band = (z, x0, x1, bottom, top, c0, c1, rows = 1) => { const n = Math.max(1, Math.ceil((x1 - x0) / STEP)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, ba = bottom(a), bb = bottom(b), ta = top(a), tb = top(b); if (ta <= ba && tb <= bb) continue;
    for (let j = 0; j < rows; j++) { const u = j / rows, v = (j + 1) / rows, t = [0, 1, 2].map((q) => lerp(c0[q], c1[q], (u + v) / 2)); k.quad(M, [a, lerp(ba, Math.max(ba, ta), u), z], [b, lerp(bb, Math.max(bb, tb), u), z], [b, lerp(bb, Math.max(bb, tb), v), z], [a, lerp(ba, Math.max(ba, ta), v), z], { tint: t, tess: 50 }); } } };
  const flat = (v) => () => v;
  band(0.000, -W, W, flat(0.70), flat(2.35), [1.06, 0.94, 0.78], [0.34, 0.58, 0.92], 9);
  fill(k, M, ring(2.35, 1.93, 0.19, 0.19, 28), 0.0012, [1.25, 0.62, 0.32]);
  const puff = (cx, cy, s, z) => band(z, cx - 0.9 * s, cx + 0.9 * s, (x) => cy - 0.035 * s * Math.sin((x - cx) * 9 / s), (x) => { let t = cy; for (const [dx, R] of [[-0.55, 0.22], [-0.2, 0.34], [0.2, 0.28], [0.55, 0.18]]) { const d = (x - cx - dx * s) / (R * s * 1.15); if (Math.abs(d) < 1) t = Math.max(t, cy + Math.sqrt(1 - d * d) * R * s * 0.75); } return t; }, [0.98, 0.94, 0.92], [1.22, 1.18, 1.10], 5);
  puff(-3.1, 1.72, 0.85, 0.0024); puff(1.55, 1.52, 0.62, 0.0028); puff(3.45, 1.30, 0.55, 0.0032); puff(-1.9, 2.05, 0.40, 0.0036);
  band(0.0048, -W, W, flat(0.70), (x) => 0.95 + 0.09 * Math.sin(x * 2.1) + 0.06 * Math.sin(x * 5.3 + 1), [0.52, 0.66, 0.86], [0.42, 0.58, 0.82], 3);
  const X = -0.45, fuji = (x) => { const d = Math.abs(x - X); if (d < 0.30) return 2.10 - 0.035 * Math.max(0, Math.sin((x - X) * 21)); return 0.70 + 1.40 * Math.max(0, 1 - (d - 0.30) / 2.9) ** 1.75; };
  band(0.0060, -3.6, 2.7, flat(0.70), fuji, [0.50, 0.60, 0.86], [0.20, 0.27, 0.58], 14);
  const snow = (x) => 1.56 + 0.14 * Math.abs(Math.sin(x * 7.3)) - 0.10 * Math.abs(Math.sin(x * 12.9 + 1)) + 0.08 * Math.abs(x - X);
  band(0.0072, -1.7, 0.8, snow, fuji, [1.20, 1.22, 1.24], [1.32, 1.30, 1.28], 3);
  band(0.0080, X + 0.06, 0.6, (x) => Math.max(snow(x), 1.66 + (x - X) * 0.5), (x) => fuji(x) - 0.03 - (x - X) * 0.06, [0.80, 0.88, 1.08], [0.88, 0.96, 1.14], 2);
  for (const [a, b] of [[-0.75, -1.35], [-0.35, -0.55], [0.0, 0.65]]) { for (let i = 0; i < 12; i++) { const t = i / 12, u = (i + 1) / 12, x = (q) => lerp(a, b, q) + 0.03 * Math.sin(q * 11); dash(k, M, [x(t), lerp(1.62, 0.95, t)], [x(u), lerp(1.62, 0.95, u)], 0.022 * (1 - t * 0.6), 0.0090, { tint: [0.28, 0.36, 0.68] }); } }
  band(0.0104, -W, W, flat(0.0), flat(0.78), [0.06, 0.24, 0.48], [0.46, 0.76, 0.90], 14);
  // Reflejo del volcán y crestas
  for (let i = 0; i < 60; i++) { const y = r.r(0.34, 0.74), w = (0.76 - y) * 2.4 + 0.1, x = X + r.r(-w, w); dash(k, M, [x - r.r(0.05, 0.22), y], [x + r.r(0.05, 0.22), y], 0.014, 0.0112 + i * 0.000004, { tint: r() < 0.5 ? [0.80, 0.90, 1.12] : [0.20, 0.34, 0.66] }); }
  for (let i = 0; i < 90; i++) { const x = r.r(-W + 0.2, W - 0.2), y = r.r(0.05, 0.62), s = r.r(0.06, 0.17) * (1.15 - y); const p = ring(x, y, s, s * 0.35, 7, 0.35, 2.8); for (let j = 1; j < p.length; j++) dash(k, M, p[j - 1], p[j], 0.016 * (1.2 - y), 0.0124 + i * 0.000004, { tint: [1.12, 1.18, 1.22] }); }
  // Cabo de poniente con pinos
  const cape = (x) => x > -2.05 ? 0 : 0.52 + 0.30 * clamp((-2.05 - x) / 1.4, 0, 1) + 0.04 * Math.sin(x * 11);
  band(0.0138, -W, -2.05, flat(0.40), cape, [0.16, 0.24, 0.14], [0.30, 0.46, 0.22], 4);
  band(0.0153, -W, -1.95, (x) => 0.36 + 0.03 * Math.sin(x * 13), flat(0.47), [0.46, 0.38, 0.30], [0.62, 0.52, 0.40], 2);
  for (const [x, h, z] of [[-3.75, 1.35, 0.0168], [-3.15, 1.05, 0.0196], [-2.55, 0.78, 0.0224]]) { const y = cape(x) - 0.05, top = y + h * 0.62; for (let i = 0; i < 8; i++) dash(k, M, [x + 0.10 * Math.sin(i / 8 * 3), y + i / 8 * (top - y)], [x + 0.10 * Math.sin((i + 1) / 8 * 3), y + (i + 1) / 8 * (top - y)], 0.055 - i * 0.004, z, { tint: [0.30, 0.20, 0.14] });
    for (let j = 0; j < 4; j++) { const cx = x + (j % 2 ? 0.20 : -0.14) * h * 0.7, cy = top - 0.24 * h + j * 0.14 * h, R = (0.34 - j * 0.045) * h; fill(k, M, [[cx - R, cy], ...ring(cx, cy, R, R * 0.38, 12, 0, 3.1416).reverse().map(([a, b], q) => [a, b + (q % 2) * 0.025]), [cx + R, cy]].reverse(), z + 0.0009 + j * 0.0004, [0.10, 0.28 + j * 0.03, 0.14]); } }
  // Torii en el agua, con su reflejo
  const T_ = (x, y, w, h, c, z, rz = 0) => k.box(M, x, y, z, w, h, 0.002, { tint: c, rz });
  const red = [1.05, 0.20, 0.10]; for (const e of [-0.24, 0.24]) { T_(2.65 + e, 0.86, 0.075, 0.74, red, 0.018); for (let i = 0; i < 5; i++) T_(2.65 + e + 0.015 * Math.sin(i * 2), 0.43 - i * 0.065, 0.08 - i * 0.008, 0.03, [0.72, 0.22, 0.22], 0.019); }
  T_(2.65, 1.22, 0.78, 0.075, red, 0.0192); T_(2.65, 1.02, 0.60, 0.050, red, 0.0194); T_(2.65, 1.30, 0.90, 0.05, [0.16, 0.14, 0.18], 0.0196); T_(2.65, 1.12, 0.06, 0.16, red, 0.0198);
  for (const [x, s] of [[1.15, 1], [1.72, 0.66], [-1.85, 0.5]]) { const y = 0.60; fill(k, M, [[x - 0.20 * s, y], [x - 0.13 * s, y - 0.07 * s], [x + 0.15 * s, y - 0.07 * s], [x + 0.22 * s, y]], 0.0206, [0.36, 0.22, 0.14]); fill(k, M, [[x - 0.14 * s, y + 0.02], [x + 0.005, y + 0.02], [x + 0.005, y + 0.40 * s]], 0.0208, [1.30, 1.26, 1.14]); fill(k, M, [[x + 0.035, y + 0.02], [x + 0.17 * s, y + 0.02], [x + 0.035, y + 0.31 * s]], 0.0210, [1.22, 1.16, 1.02]); }
  for (const [x, y, s] of [[-1.9, 1.62, 1], [-1.62, 1.72, 0.8], [1.0, 1.98, 0.7]]) for (const e of [-1, 1]) dash(k, M, [x, y], [x + e * 0.08 * s, y + 0.035 * s], 0.014, 0.022, { tint: [0.12, 0.16, 0.30] });
  for (const [y, h] of [[-0.03, 0.06], [2.37, 0.06]]) k.box('wood_dark', 0, y, 0.015, 2 * W, h, 0.05);
}
/** Vapor: bocanadas sueltas sobre las bañeras y el suelo de la sala. El shader las redondea y las apaga de canto. */
export function bathSteam(k, F, X, Q, B, C_) {
  const r = rng(266), puff = (x, y, z, s, yaw, tilt) => k.at(chain(T(x, y, z), RY(yaw), RX(tilt)), () => k.quad('steam', [-s / 2, -s / 2, 0], [s / 2, -s / 2, 0], [s / 2, s / 2, 0], [-s / 2, s / 2, 0], { us: 1 / s, uo: [2, 1], tess: 4 }));
  for (let i = 0; i < 44; i++) { const s = r.r(1.1, 2.0); puff(r.r(-X + 0.7, X - 0.7), F + 0.45 + r() * r() * 1.7 + s * 0.15, r.r(Q + 0.45, B + 0.5), s, r.r(-80, 80), 0); }
  for (let i = 0; i < 16; i++) { const s = r.r(0.9, 1.5); puff(r.r(-X + 0.8, X - 0.8), F + 0.5 + r() * 1.2, r.r(B + 0.4, C_ - 0.6), s, r.r(-80, 80), 0); }
  for (let i = 0; i < 18; i++) { const s = r.r(1.2, 1.9); puff((i % 2 ? 1 : -1) * r.r(0.8, X - 1.0), F + 0.62 + (i % 5) * 0.06, r.r(Q + 0.9, B + 0.2), s, r.r(0, 180), -90); }
}
/** Lo que llena el baño: entrada, vestuarios, sala de lavado y bañeras. */
export function bathExtra(k, B) {
  const { floor: F, w: X, front: Z, desk: D, change: C_, tub: Tb, back: Q } = B, r = rng(517);
  // Entrada: tarima junto a los zapateros, calzado, paraguas, tablón de precios, cartel y reloj
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) k.bbox('wood', s * (X - 0.92) + (i - 2.5) * 0.095, F + 0.030, 1.75, 0.08, 0.035, 2.1, 0.006, { grain: 'y' }); for (const z of [0.9, 2.6]) k.box(WD, s * (X - 0.92), F + 0.022, z, 0.58, 0.03, 0.06); }
  shoes(k, -3.35, F + 0.062, 1.35, 95, 'paint_black'); k.at(chain(T(-3.2, F + 0.062, 2.25), RY(70)), () => C.geta(k)); shoes(k, 3.4, F + 0.062, 2.2, -88, 'paint_red', { s: 0.7 });
  k.at(T(1.45, F, 2.65), () => { turned(k, 'bark_cedar', 0, 0, 0, [[0.12, 0], [0.13, 0.42], [0.115, 0.43], [0.10, 0.02]], 14); for (const [m, a] of [['paint_blue', 0], ['paint_cream', 2.1], ['paint_black', 4.2]]) { const x = Math.cos(a) * 0.04, z = Math.sin(a) * 0.04; pipe(k, m, [[x * 0.4, 0.06, z * 0.4], [x * 1.2, 0.5, z * 1.2], [x * 1.8, 0.78, z * 1.8]], [0.01, 0.042, 0.007], 8); pipe(k, 'wood', [[x * 1.8, 0.78, z * 1.8], [x * 2.2, 0.95, z * 2.2]], 0.012, 6); } });
  k.at(T(-2.35 + 0.0, F + 2.78, D + 0.075), () => clock(k, 0, 0, 0, 0.19));
  k.at(T(0.2, F + 2.02, D + 0.065), () => { k.box('wood', 0, 0, 0, 1.0, 0.56, 0.02, { tint: [1.2, 1.05, 0.85] }); for (let i = 0; i < 5; i++) { k.box('paper', -0.38 + i * 0.19, -0.01, 0.014, 0.14, 0.44, 0.004); k.at(T(0, 0, 0.017), () => lines(k, 'paint_black', -0.415 + i * 0.19, 0.15, 0.07, 4, 0.085, rng(i + 60))); } });
  k.at(T(-3.62, F + 1.55, D + 0.065), () => poster(k, 'sandia', 0.52, 0.74, { seed: 6 })); k.at(T(3.62, F + 1.55, D + 0.065), () => poster(k, 'mar', 0.72, 0.52, { seed: 7 }));
  // Vestuarios: ropa doblada sobre las casillas, báscula, nevera de leche y avisos
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const z = -2.4 + i * 0.62; turned(k, 'rope', s * (X - 0.32), F + 1.66, z, [[0.15, 0], [0.19, 0.17], [0.20, 0.18], [0.18, 0.17], [0.13, 0.02], [0.001, 0.02]], 14); if (i !== 1) for (let j = 0; j < 3; j++) k.bbox(['cloth_indigo', 'cloth_white', 'cloth_red'][(i + j) % 3], s * (X - 0.32), F + 1.69 + j * 0.052, z, 0.27 - j * 0.02, 0.048, 0.22, 0.016, { ry: j * 7 - 6 }); }
    k.box('cloth_plain', s * 2.35, F + 0.026, C_ + 0.45, 1.1, 0.014, 0.55, { skip: 'd', tint: [0.25, 0.45, 0.40] });
    k.at(chain(T(s * 0.07, F + 1.9, -2.3), RY(s * 90)), () => poster(k, s < 0 ? 'fiesta' : 'gato', 0.50, 0.70, { seed: 9 + s })); }
  k.at(chain(T(-3.6, F, C_ + 0.34), RY(0)), () => { k.bbox('steel_white', 0, 0.05, 0.04, 0.46, 0.09, 0.52, 0.015); k.box('dark', 0, 0.10, 0.08, 0.34, 0.012, 0.36); k.bbox('steel_white', 0, 0.68, -0.16, 0.09, 1.2, 0.08, 0.02); k.at(chain(T(0, 1.38, -0.14), RX(90)), () => { turned(k, 'paint_teal', 0, -0.06, 0, [[0.001, 0], [0.18, 0], [0.19, 0.07], [0.165, 0.085]], 22); k.cyl('paper', 0, 0.008, 0, 0.165, 0.165, 0.01, 22); }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; k.box('paint_black', Math.sin(a) * 0.135, 1.38 + Math.cos(a) * 0.135, -0.118, 0.007, 0.025, 0.002, { rz: -i * 22.5 }); } dash(k, 'paint_red', [0, 1.38], [0.02, 1.50], 0.009, -0.114); k.solid('muro', 0, 0.75, -0.06, 0.46, 1.5, 0.4); });
  k.at(T(3.62, F, C_ + 0.30), () => { for (const x of [-0.34, 0.34]) k.bbox('steel_white', x, 0.76, 0, 0.05, 1.52, 0.40, 0.012); for (const y of [0.04, 1.54]) k.bbox('steel_white', 0, y, 0, 0.73, 0.09, 0.42, 0.015); k.box('steel_white', 0, 0.76, -0.19, 0.66, 1.46, 0.02); k.box('glow_cool', 0, 1.47, -0.02, 0.56, 0.014, 0.18, { tint: [0.7, 0.75, 0.8] });
    for (let j = 0; j < 4; j++) { const y = 0.10 + j * 0.34; k.box('steel', 0, y, -0.01, 0.64, 0.012, 0.36); for (let i = 0; i < 6; i++) { if ((i + j) % 5 === 4) continue; const x = -0.25 + i * 0.10; turned(k, 'paper', x, y + 0.006, 0.05, [[0.032, 0], [0.034, 0.12], [0.022, 0.17], [0.024, 0.19]], 10, { tint: j % 2 ? [1.0, 0.86, 0.72] : [1.1, 1.1, 1.05] }); k.cyl(j % 2 ? 'paint_red' : 'paint_blue', x, y + 0.196, 0.05, 0.026, 0.026, 0.012, 10); } }
    k.box('glass', 0, 0.79, 0.202, 0.64, 1.40, 0.008); k.bbox('steel', 0.27, 0.80, 0.225, 0.025, 0.44, 0.025, 0.006); k.solid('muro', 0, 0.8, 0, 0.74, 1.6, 0.42); });
  // Sala de lavado: desagüe con rejilla, suelo mojado, barreños apilados y toalleros
  k.box('dark', 0, F + 0.0165, Tb + 0.38, 2 * X - 0.3, 0.004, 0.13); for (let x = -X + 0.2; x < X - 0.2; x += 0.075) k.box('steel', x, F + 0.022, Tb + 0.38, 0.018, 0.008, 0.13);
  for (const [x, z, R] of [[-3.0, -3.9, 0.55], [3.1, -5.0, 0.7], [-1.4, -6.2, 0.5], [2.0, -3.6, 0.35], [-3.1, -5.4, 0.45]]) blot(k, 'water_still', x, F + 0.019, z, R, r, [1, 1, 1], 1.3);
  for (const s of [-1, 1]) { k.box('wood', s * 0.33, F + 0.14, C_ - 0.38, 0.40, 0.28, 0.40, { grain: 'y' }); for (let i = 0; i < 6; i++) k.at(chain(T(s * 0.33 + r.r(-0.012, 0.012), F + 0.28 + i * 0.045, C_ - 0.38), RY(r.r(0, 90))), () => washBowl(k)); k.solid('muro', s * 0.33, F + 0.35, C_ - 0.38, 0.42, 0.7, 0.42);
    k.at(chain(T(s * 0.09, F, -4.35), RY(s * 90)), () => { pipe(k, 'steel', [[-0.6, 1.42, 0.08], [0.6, 1.42, 0.08]], 0.014, 7); for (const x of [-0.6, 0.6]) pipe(k, 'steel', [[x, 1.42, 0], [x, 1.42, 0.09]], 0.012, 6); K.sway(k, 1.5, () => { for (const [x, m] of [[-0.3, 'cloth_white'], [0.22, 'cloth_indigo']]) { k.quad(m, [x - 0.16, 0.92, 0.105], [x + 0.16, 0.92, 0.105], [x + 0.16, 1.43, 0.10], [x - 0.16, 1.43, 0.10], { tess: 0.2 }); k.quad(m, [x + 0.16, 1.43, 0.06], [x + 0.16, 1.14, 0.055], [x - 0.16, 1.14, 0.055], [x - 0.16, 1.43, 0.06], { tess: 0.2 }); } }); });
    // Caño de bambú que llena cada bañera, peldaño de azulejo y termómetro
    const xm = s * 2.25; pipe(k, 'bamboo', [[xm, F + 0.98, Q + 0.09], [xm, F + 0.90, Q + 0.50]], 0.045, 10); k.bbox('wood_dark', xm, F + 0.99, Q + 0.12, 0.16, 0.14, 0.06, 0.015); pipe(k, 'glass', [[xm, F + 0.895, Q + 0.51], [xm, F + 0.74, Q + 0.58], [xm, F + 0.45, Q + 0.60]], [0.028, 0.020, 0.016], 8);
    k.bbox('tile_bath', xm, F + 0.075, Tb + 0.22, 1.5, 0.15, 0.22, 0.012, { tint: [0.6, 0.76, 0.82] }); k.box('wood', s * 0.47, F + 0.565, Tb - 0.02, 0.07, 0.018, 0.22);
    k.at(T(s > 0 ? 1.05 : -3.4, F + 0.55, Tb), () => washBowl(k)); }
  // Zócalo de azulejo bajo el mural
  k.box('tile_bath', 0, F + 0.50, Q + 0.10, 2 * X - 0.18, 1.0, 0.04, { tess: 1, tint: [0.62, 0.80, 0.86] }); k.bbox('stone_cut', 0, F + 1.005, Q + 0.115, 2 * X - 0.18, 0.05, 0.08, 0.01);
}
