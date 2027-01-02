// Lugares con mecánica propia: viaducto del mar, altavoces, escuela, baño público, armario de Mio, bici, vagoneta y señal.
// Cada función construye en coordenadas locales, con el frente hacia +z; regions.mjs decide dónde va.
import { T, RX, RY, RZ, S, chain, rng, lerp, norm, sub, add, mul, len, linear, offset, vnoise, smooth, Geo } from './lib.mjs';
import { kawara, noren, bush, pot, paperLamp } from './kit.mjs';
import { annex, uwabaki } from './school.mjs';
import { washStation, bathPlace, bathMural, bathSteam, bathExtra } from './fin_calle.mjs';

const heading = (a, b) => Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.2958;
// Trazos sueltos que parecen escritura a pincel. No forman palabras.
export const brush = (k, mat, x, y, s, r, w = 0.10) => { for (let i = 0, n = 4 + Math.floor(r() * 3); i < n; i++) { const h = r() < 0.55, q = y + r.r(0.1, 0.9) * s, p = x + r.r(0.1, 0.9) * s; k.tube(mat, h ? [[x + r.r(0, 0.15) * s, q, 0], [x + r.r(0.8, 1) * s, q + r.r(-0.05, 0.08) * s, 0]] : [[p, y + s * r.r(0.8, 1), 0], [p + r.r(-0.2, 0.2) * s, y + r.r(0, 0.2) * s, 0]], [s * w * 0.6, s * w * 0.3], 4); } };

// ------------------------------------------------------------------ Viaducto de la línea vieja
// Caballetes de madera y hormigón comidos por la sal. La vía entra y sale del mar por los dos extremos.
export function viaduct(k, track) {
  const r = rng(1961), t = linear(track, 0.78); let gap = 0;
  for (const s of [-1, 1]) {
    k.sweep('rust', offset(track, s * 0.535), [[-0.06, -0.17], [-0.034, -0.05], [-0.034, 0], [0.034, 0], [0.034, -0.05], [0.06, -0.17]]);
    k.sweep('rust', offset(track, s * 0.62), [[-0.16, -0.32], [0.16, -0.32], [0.16, -0.38], [0.04, -0.40], [0.04, -0.82], [0.16, -0.84], [0.16, -0.90], [-0.16, -0.90], [-0.16, -0.84], [-0.04, -0.82], [-0.04, -0.40], [-0.16, -0.38], [-0.16, -0.32]], { tint: [0.72, 0.70, 0.72] });
  }
  for (let i = 0; i < t.length - 1; i++) {
    const a = t[i], b = t[i + 1]; if (gap > 0) { gap--; continue; } if (r() < 0.035) gap = 1 + Math.floor(r() * 2);
    const v = r.r(0.62, 0.95); k.at(chain(T(a[0], a[1] - 0.245, a[2]), RY(heading(a, b) + r.r(-3, 3)), RZ(r.r(-1.5, 1.5))), () => k.box('wood_grey', 0, 0, 0, 0.24, 0.15, r.r(2.3, 2.7), { tint: [v, v * 0.97, v * 0.92] }));
  }
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i], b = track[i + 1], tilt = r() < 0.14 ? r.r(-5, 5) : r.r(-1, 1);
    k.at(chain(T(a[0], a[1], a[2]), RY(heading(a, b)), RX(tilt)), () => {
      k.box('wood_dark', 0, -1.08, 0, 0.42, 0.36, 3.5, { tint: [1.15, 1.1, 1.05] });
      for (const s of [-1, 1]) {
        k.tube('concrete_old', [[0, -1.0, s * 1.05], [0, -a[1] - 7.5, s * 1.75]], [0.21, 0.27], 10, { tint: [0.86, 0.86, 0.82] });
        // Lapa, óxido y algas a la altura del agua.
        const y = -a[1], z = s * (1.05 + 0.70 * (-1.0 - y) / (a[1] + 6.5) * -1); k.lathe('bark', 0, y - 0.55, z, [[0.25, 0], [0.31, 0.25], [0.30, 0.62], [0.235, 0.95]], 11, { tint: [0.55, 0.62, 0.48], wob: 0.5 });
      }
      k.tube('wood_dark', [[0.08, -1.2, -1.0], [0.08, -a[1] + 0.35, 1.30]], 0.075, 6); k.tube('wood_dark', [[-0.08, -1.2, 1.0], [-0.08, -a[1] + 0.35, -1.30]], 0.075, 6);
      if (i % 6 === 2) { k.tube('steel_dark', [[0, -1.0, 1.72], [0, 2.7, 1.80], [0, 2.95, 1.55]], [0.05, 0.035, 0.03], 7); k.lathe('steel_dark', 0, 2.80, 1.55, [[0.16, 0], [0.13, 0.06], [0.03, 0.16]], 12); }
    });
  }
}

// ------------------------------------------------------------------ Megafonía del pueblo
// Pintado sobre un fuste redondo: se dibuja en plano y se enrolla al radio que tiene a cada altura.
const wrapped = (k, mat, y0, radius, draw) => {
  const t = new Geo(); draw(t); const src = t.group(mat), g = k.group(mat), at = [];
  for (let i = 0; i < src.p.length; i += 3) { const y = y0 + src.p[i + 1], R = radius(y), a = src.p[i] / R, rim = R + 0.004 + src.p[i + 2] * 0.3, nx = src.n[i], nz = src.n[i + 2], c = Math.cos(a), s = Math.sin(a); at.push(k.vert(g, [s * rim, y, c * rim], [nx * c + nz * s, src.n[i + 1], nz * c - nx * s], [src.uv[i / 3 * 2], src.uv[i / 3 * 2 + 1]])); }
  for (const i of src.i) g.i.push(at[i]);
};
export const horn = (k, x, y, z, yaw) => k.at(chain(T(x, y, z), RY(yaw), RX(84)), () => { k.lathe('steel_white', 0, 0, 0, [[0.045, -0.20], [0.055, -0.02], [0.075, 0.06], [0.13, 0.18], [0.225, 0.30], [0.235, 0.31], [0.215, 0.305], [0.12, 0.17], [0.05, 0.05], [0.001, 0.04]], 18, { tint: [0.80, 0.82, 0.80] }); k.cyl('steel_dark', 0, -0.32, 0, 0.075, 0.075, 0.13, 12); });
export const speakerPole = (k, h = 6.4) => { k.cyl('concrete', 0, -0.5, 0, 0.13, 0.085, h + 0.5, 10); k.box('steel', 0, h - 0.35, 0, 0.75, 0.06, 0.06); k.box('steel', 0, h - 0.75, 0, 0.06, 0.06, 0.75); horn(k, 0.42, h - 0.20, 0, 70); horn(k, -0.42, h - 0.20, 0, -65); horn(k, 0, h - 0.58, 0.40, 0); for (const [from, to] of [[[0, h - 0.34, 0], [0.18, h - 0.227, -0.087]], [[0, h - 0.34, 0], [-0.19, h - 0.227, -0.107]], [[0, h - 0.74, 0.08], [0, h - 0.607, 0.146]]]) k.tube('steel', [from, to], 0.024, 6); k.bbox('steel_white', 0.12, 1.55, 0.10, 0.26, 0.40, 0.16, 0.01, { tint: [0.7, 0.75, 0.7] }); k.tube('paint_black', [[0.12, 1.75, 0.08], [0.10, h - 0.8, 0.08]], 0.012, 5); };

// ------------------------------------------------------------------ Escuela del puerto
export const DESKS = [4.5, 2.8, 1.1, -0.6].flatMap((x) => [-1.95, 0, 1.95].map((z) => [x, z])); // la última fila junto a la ventana es la tuya
export const SCHOOL_FLOOR = 0.32;
const desk = (k) => { k.bbox('wood', 0, 0.62, 0, 0.42, 0.03, 0.62, 0.006, { tint: [1, 0.92, 0.82] }); k.box('steel_dark', -0.02, 0.53, 0, 0.34, 0.12, 0.54); for (const x of [-0.17, 0.17]) for (const z of [-0.26, 0.26]) k.tube('steel_dark', [[x, 0.60, z], [x, 0, z]], 0.012, 5); };
export const schoolChair = (k) => { k.bbox('wood', 0, 0.36, 0, 0.34, 0.022, 0.34, 0.006, { tint: [1, 0.92, 0.82] }); k.bbox('wood', 0, 0.62, 0.155, 0.32, 0.17, 0.016, 0.005, { tint: [1, 0.92, 0.82] }); for (const x of [-0.14, 0.14]) { k.tube('steel_dark', [[x, 0, -0.14], [x, 0.35, -0.14], [x, 0.35, 0.14], [x, 0, 0.16]], 0.011, 5); k.tube('steel_dark', [[x, 0.35, 0.14], [x, 0.72, 0.17]], 0.011, 5); } };
export function school(k) {
  const F = SCHOOL_FLOOR, h = 3.0, X = 8, Z = 3.2, P = -3.4, wd = 'wood_dark', r = rng(1744), win = (a, b) => ({ s0: a, s1: b, y0: F + 0.78, y1: F + 2.35, frame: 'wood', fill: 'glass', bars: 4, cross: 0.55, block: true });
  k.box('stone_cut', 0, F / 2 - 0.5, 0, 2 * X + 0.3, F + 1, 2 * Z + 0.3, { tess: 1.4 }); k.box('wood_floor', 0, F + 0.004, 0, 2 * X - 0.1, 0.02, 2 * Z - 0.1, { grain: 'x', tess: 1.2, skip: 'd', tint: [0.72, 0.62, 0.52] }); k.solid('madera_hueca', 0, F - 0.49, 0, 2 * X, 1, 2 * Z);
  k.wall([-X, Z], [X, Z], F, F + h, 0.16, 'wood_grey', 'stucco', [{ s0: 1.5, s1: 3.5, y0: F, y1: F + 2.25, frame: wd, door: true }, win(5.3, 8.2), win(8.9, 11.8), win(12.5, 15.4)]); k.wall([X, Z], [X, -Z], F, F + h, 0.16, 'wood_grey', 'stucco');
  k.wall([X, -Z], [-X, -Z], F, F + h, 0.16, 'wood_grey', 'stucco', [win(0.6, 3.5), win(4.2, 7.1), win(7.8, 10.7), { s0: 12.7, s1: 14.3, y0: F, y1: F + 2.15, frame: 'wood', door: true }]); k.wall([-X, -Z], [-X, Z], F, F + h, 0.16, 'wood_grey', 'stucco', [win(2.0, 4.4)]);
  k.wall([P, Z], [P, -Z], F, F + h, 0.12, 'stucco', 'stucco', [{ s0: 1.0, s1: 2.6, y0: F, y1: F + 2.2, frame: 'wood', door: true }, { s0: 3.4, s1: 6.0, y0: F + 1.0, y1: F + 2.2, frame: 'wood', fill: 'glass', bars: 4, block: true }]);
  k.box('wood', 0, F + h + 0.03, 0, 2 * X, 0.06, 2 * Z, { grain: 'x', tess: 1.4, tint: [0.80, 0.70, 0.60] }); for (let x = -7; x < X; x += 2) k.box(wd, x, F + h - 0.09, 0, 0.14, 0.18, 2 * Z); k.at(T(0, F + h + 0.04, 0), () => kawara(k, 2 * X + 1.4, 2 * Z + 1.7, 0, 1.9, 'roof', { gable: 'wood_grey', soffit: 0.05 }));
  // Tablones por fuera, porche y campana
  for (let i = 0; i < 6; i++) k.box(wd, 0, F + 0.10 + i * 0.13, Z + 0.085, 2 * X, 0.012, 0.02); k.box('stone_cut', -5.5, 0.09, Z + 0.55, 2.6, 0.18, 0.9); k.solidQuad('adoquin', [-6.8, 0, Z + 1.05], [-4.2, 0, Z + 1.05], [-4.2, F, Z + 0.05], [-6.8, F, Z + 0.05]);
  for (const x of [-6.9, -4.1]) k.box(wd, x, 1.45, Z + 1.0, 0.13, 2.9, 0.13); k.at(T(-5.5, 2.75, Z + 0.55), () => kawara(k, 3.6, 1.9, 0, 0.55, 'roof', { gable: wd, soffit: 0 })); k.at(chain(T(-5.5, 2.60, Z + 1.08)), () => { k.bbox('wood', 0, 0, 0, 1.9, 0.34, 0.05, 0.01); k.at(T(-0.78, -0.13, 0.035), () => { for (let i = 0; i < 5; i++) brush(k, 'paint_black', i * 0.32, 0, 0.26, r); }); });
  // Zapatero de los niños, paraguas y papelera en la entrada
  k.at(chain(T(-7.75, F, -1.3), RY(90)), () => { for (const y of [0.05, 0.38, 0.71, 1.04]) k.box('wood', 0, y, 0.17, 2.6, 0.03, 0.34); for (let i = 0; i <= 8; i++) k.box('wood', -1.3 + i * 0.325, 0.55, 0.17, 0.025, 1.0, 0.34); k.solid('muro', 0, 0.55, 0.17, 2.6, 1.1, 0.36); for (let i = 0; i < 24; i++) k.box('paper', -1.14 + (i % 8) * 0.325, 0.062 + Math.floor(i / 8) * 0.33, 0.342, 0.09, 0.028, 0.004, { tint: [0.9, 0.88, 0.8] }); for (const e of [-0.052, 0.052]) k.at(chain(T(-0.165 + e, 0.395, 0.16), RY(e * 40)), () => uwabaki(k)); });
  k.light(-5.6, F + 2.3, 1.2, [1, 0.80, 0.52], 1.1, 6, { always: true }); k.at(T(-5.6, F + 2.5, 1.2), () => { k.tube('paint_black', [[0, 0.6, 0], [0, 0.1, 0]], 0.008, 5); k.lathe('steel_white', 0, -0.06, 0, [[0.19, 0], [0.18, 0.03], [0.05, 0.14], [0.001, 0.18]], 18); k.sphere('glow_warm', 0, -0.05, 0, 0.05, 10); });
  k.at(T(-3.62, F, -2.75), () => { k.bbox('wood_dark', 0, 0.28, 0, 0.30, 0.56, 0.62, 0.01); for (let i = 0; i < 5; i++) { const x = r.r(-0.09, 0.09), z = -0.22 + i * 0.11, m = r.pick(['paint_yellow', 'paint_red', 'cloth_indigo', 'paint_yellow']); k.tube(m, [[x, 0.30, z], [x * 1.4, 0.72, z]], [0.030, 0.014], 7); k.tube('wood', [[x * 1.4, 0.72, z], [x * 1.4, 0.83, z], [x * 1.4 + 0.04, 0.85, z], [x * 1.4 + 0.06, 0.81, z]], 0.008, 5); } }); k.at(T(-4.4, F, 2.75), () => { pot(k, 0, 0, 0, r); });
  // Pizarra, tarima, mesa del maestro y armonio
  k.at(chain(T(X - 0.10, F, 0), RY(-90)), () => { k.bbox('wood', 0, 1.62, 0, 4.4, 1.36, 0.05, 0.01); k.box('paint_green', 0, 1.62, 0.03, 4.2, 1.18, 0.012, { tint: [0.55, 0.42, 0.60] }); k.box('wood', 0, 0.985, 0.07, 4.2, 0.03, 0.10); for (const [x, m] of [[-1.2, 'steel_white'], [-1.05, 'paint_yellow'], [0.9, 'steel_white']]) k.tube(m, [[x, 1.008, 0.08], [x + 0.07, 1.008, 0.09]], 0.007, 5); k.bbox('cloth_indigo', 1.4, 1.022, 0.075, 0.14, 0.04, 0.06, 0.01); });
  k.box('wood', 7.0, F + 0.07, 0, 1.7, 0.14, 4.6, { tint: [0.9, 0.8, 0.7] }); k.solid('madera_hueca', 7.0, F + 0.07, 0, 1.7, 0.14, 4.6); k.bbox('wood_dark', 6.6, F + 0.60, -1.3, 0.62, 0.90, 1.2, 0.012); k.solid('muro', 6.6, F + 0.6, -1.3, 0.62, 0.95, 1.2); k.bbox('wood_dark', 7.2, F + 0.62, 2.35, 0.55, 0.95, 1.2, 0.015); k.solid('muro', 7.2, F + 0.6, 2.35, 0.55, 1, 1.2); for (let i = 0; i < 15; i++) k.box(i % 7 === 1 || i % 7 === 3 || i % 7 === 5 ? 'paint_black' : 'steel_white', 6.90, F + 0.86, 1.85 + i * 0.07, 0.14, 0.02, 0.062);
  k.at(T(6.6, F + 1.05, -1.65), () => { k.sphere('paint_blue', 0, 0.24, 0, 0.125, 18); for (const [a, b, q] of [[0.4, 0.3, 0.05], [1.7, -0.2, 0.06], [3.2, 0.1, 0.05], [4.6, 0.4, 0.04]]) k.sphere('paint_green', Math.cos(a) * 0.088, 0.24 + b * 0.11, Math.sin(a) * 0.088, q, 8, { tint: [1.4, 1.4, 1] }); k.lathe('wood_dark', 0, 0, 0, [[0.08, 0], [0.07, 0.02], [0.012, 0.035], [0.012, 0.11]], 14); });
  // Pupitres
  DESKS.forEach(([x, z], i) => { k.at(chain(T(x, F, z), RY(r.r(-3, 3))), () => { desk(k); if (i % 4 === 1) k.box(r.pick(['paint_blue', 'paper', 'paint_red']), 0.02, 0.645, 0.08, 0.18, 0.015, 0.25, { ry: r.r(-15, 15) }); }); k.solid('muro', x, F + 0.32, z, 0.42, 0.64, 0.62); }); k.at(T(DESKS[11][0], F + 0.64, DESKS[11][1]), () => { k.bbox('paint_red', 0.02, 0.05, 0.385, 0.30, 0.30, 0.16, 0.05); });
  // Caligrafías, mapa y horario en la pared del fondo
  k.at(chain(T(P + 0.07, F, -1.4), RY(90)), () => { for (let i = 0; i < 6; i++) k.at(T(-1.35 + i * 0.47 - 0.35, 2.28 - (i % 2) * 0.03, 0.012), () => { k.box('paper', 0, 0.18, 0, 0.34, 0.50, 0.004); for (let j = 0; j < 2; j++) k.at(T(-0.11, 0.20 - j * 0.21, 0.006), () => brush(k, 'paint_black', 0, 0, 0.20, r, 0.11)); }); });
  k.at(chain(T(2.0, F, Z - 0.09), RY(180)), () => {}); for (const x of [0.4, 4.0]) k.at(T(x, F + 2.55, 0), () => { k.tube('paint_black', [[-0.5, 0.47, 0], [-0.5, 0.05, 0]], 0.006, 4); k.tube('paint_black', [[0.5, 0.47, 0], [0.5, 0.05, 0]], 0.006, 4); k.box('steel_white', 0, 0.03, 0, 1.3, 0.05, 0.16, { tint: [0.8, 0.8, 0.76] }); k.tube('steel_white', [[-0.6, -0.015, 0], [0.6, -0.015, 0]], 0.018, 7, { tint: [0.6, 0.65, 0.65] }); });
  annex(k);
}
// Palotes de asistencia con tiza. En Japón se cuentan de cinco en cinco con un signo de cinco trazos; aquí, 17.
const FIVE = [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]], [[0.5, 0.52], [0.92, 0.52]], [[0.14, 0.60], [0.14, 0]], [[-0.05, 0], [1.05, 0]]];
const chalk = (k, x, y, s, n) => { for (let i = 0; i < n; i++) k.tube('steel_white', FIVE[i].map(([a, b]) => [x + a * s, y + b * s, 0]), 0.0075, 4, { tint: [0.86, 0.87, 0.84] }); };
export const chalkTally = (k) => { [5, 5, 5, 2].forEach((n, i) => chalk(k, -1.75 + i * 0.36, 0.18, 0.24, n)); };
export const chalkSeat = (k) => { const L = (p, w = 0.009) => k.tube('steel_white', p.map(([x, y]) => [x, y, 0]), w, 4, { tint: [0.86, 0.87, 0.84] }); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) L([[0.1 + i * 0.26, -0.30 + j * 0.24], [0.26 + i * 0.26, -0.30 + j * 0.24], [0.26 + i * 0.26, -0.18 + j * 0.24], [0.1 + i * 0.26, -0.18 + j * 0.24], [0.1 + i * 0.26, -0.30 + j * 0.24]]); k.tube('paint_red', Array.from({ length: 19 }, (_, i) => { const a = i / 18 * 6.6; return [0.96 + Math.cos(a) * 0.16, -0.24 + Math.sin(a) * 0.13, 0]; }), 0.010, 4); };
export const chalkMan = (k) => { const L = (p, w = 0.012) => k.tube('steel_white', p.map(([x, y]) => [x * 0.62 - 0.62, y * 0.62 - 0.52, 0]), w, 4, { tint: [0.86, 0.87, 0.84] }); L([[0.30, 0], [0.38, 0.85], [0.30, 1.05], [0.62, 1.05], [0.54, 0.85], [0.64, 0]]); L([[0.38, 1.05], [0.34, 1.30], [0.46, 1.42], [0.58, 1.30], [0.54, 1.05]]); L([[0.28, 1.38], [0.64, 1.38]]); L([[0.34, 1.38], [0.36, 1.52], [0.56, 1.52], [0.58, 1.38]]); for (const x of [0.41, 0.51]) L([[x, 1.27], [x + 0.012, 1.24]], 0.02); L([[0.32, 1.0], [0.10, 0.45], [0.02, 0.20]]); L([[0.60, 1.0], [0.86, 0.60], [1.16, 0.48]]); L([[1.18, 0.10], [1.20, 0.40], [1.12, 0.46], [1.20, 0.56], [1.28, 0.46], [1.20, 0.40]]); };

// ------------------------------------------------------------------ Baño público
// Entrada con mostrador; a cada lado, vestuario y sala de baños. Las dos mitades se unen al fondo, junto a las bañeras.
export const BATH = { floor: 0.32, w: 4.2, front: 3.0, desk: 0.4, change: -3.1, gap: -5.3, tub: -6.9, back: -8.9, door: 2.35 };
export function bath(k) {
  const { floor: F, w: X, front: Z, desk: D, change: C, gap: G, tub: B, back: Q, door: O } = BATH, h = 3.5, r = rng(26), wd = 'wood_dark', zm = (Z + Q) / 2, Lz = Z - Q, tile = 'tile_bath', pale = [0.78, 0.90, 0.90], open = (a, b, y = 2.4) => ({ s0: a, s1: b, y0: F, y1: F + y, frame: 'wood', door: true });
  k.box('stone_cut', 0, F / 2 - 0.6, zm, 2 * X + 0.3, F + 1.2, Lz + 0.3, { tess: 1.4 }); k.solid('madera_hueca', 0, F - 0.5, (Z + C) / 2, 2 * X, 1, Z - C); k.solid('adoquin', 0, F - 0.5, (C + Q) / 2, 2 * X, 1, C - Q);
  k.box('wood_floor', 0, F + 0.004, (Z + C) / 2, 2 * X - 0.1, 0.02, Z - C, { grain: 'y', tess: 1.2, skip: 'd', tint: [0.86, 0.72, 0.58] }); k.box(tile, 0, F + 0.004, (C + Q) / 2, 2 * X - 0.1, 0.02, C - Q, { tess: 1, skip: 'd', tint: [0.72, 0.84, 0.86] });
  const hi = (a, b, y0, y1) => ({ s0: a, s1: b, y0: F + y0, y1: F + y1, frame: 'wood', fill: 'shoji', bars: 4, block: true });
  k.wall([-X, Z], [X, Z], F, F + h, 0.16, 'stucco_warm', 'wood', [open(X - 1.0, X + 1.0), hi(0.7, 2.4, 1.2, 2.2), hi(6.0, 7.7, 1.2, 2.2)]); k.wall([X, Z], [X, Q], F, F + h, 0.16, 'stucco_warm', 'stucco', [hi(7.2, 10.6, 2.35, 3.1)]); k.wall([X, Q], [-X, Q], F, F + h, 0.16, 'stucco_warm', 'stucco'); k.wall([-X, Q], [-X, Z], F, F + h, 0.16, 'stucco_warm', 'stucco', [hi(0.4, 1.9, 2.35, 3.1), open(2.14, 3.02, 2.02), hi(3.3, 4.9, 2.35, 3.1)]);
  k.wall([-X, D], [X, D], F, F + h, 0.10, 'wood', 'stucco', [open(X - O - 0.75, X - O + 0.75), open(X + O - 0.75, X + O + 0.75)]); k.wall([-X, C], [X, C], F, F + h, 0.10, 'stucco', tile, [open(X - O - 0.75, X - O + 0.75), open(X + O - 0.75, X + O + 0.75)]); k.wall([0, D], [0, C], F, F + 2.3, 0.10, 'wood', 'wood'); k.wall([0, C], [0, G], F, F + 2.1, 0.14, tile, tile);
  k.at(T(0, 0, D + 0.12), () => { noren(k, -O, F + 2.40, 0, 1.5, 'cloth_indigo', 3, ' ゆ'); noren(k, O, F + 2.40, 0, 1.5, 'cloth_red', 3, ' ゆ'); }); noren(k, 0, F + 2.42, Z + 0.20, 2.0, 'cloth_indigo', 4, 'うみのゆ');
  k.box('wood', 0, F + h + 0.03, zm, 2 * X, 0.06, Lz, { grain: 'x', tess: 1.4, tint: [0.70, 0.62, 0.55] }); for (let z = Q + 0.8; z < Z; z += 1.9) k.box(wd, 0, F + h - 0.09, z, 2 * X, 0.18, 0.13); k.at(chain(T(0, F + h + 0.04, zm), RY(90)), () => kawara(k, Lz + 1.3, 2 * X + 1.0, 0, 2.3, 'roof', { gable: 'stucco', soffit: 0.05 })); k.at(T(0, F + 2.85, Z + 0.55), () => kawara(k, 4.4, 1.9, 0, 0.8, 'roof', { gable: wd, soffit: 0 })); for (const x of [-2.0, 2.0]) k.box(wd, x, F + 1.35, Z + 1.15, 0.15, 3.0, 0.15);
  k.box('stone_cut', 0, 0.10, Z + 0.62, 2.8, 0.20, 1.0); k.solidQuad('adoquin', [-1.4, 0, Z + 1.15], [1.4, 0, Z + 1.15], [1.4, F, Z + 0.05], [-1.4, F, Z + 0.05]);
  // Chimenea: se ve desde el puerto
  k.at(T(2.6, 0, Q - 1.1), () => { k.cyl('concrete', 0, -2.5, 0, 0.62, 0.42, 16.5, 16, { tint: [0.95, 0.90, 0.84] }); for (const y of [9.2, 11.8, 13.4]) k.lathe('paint_red', 0, y, 0, [[lerp(0.62, 0.42, (y + 2.5) / 16.5) + 0.01, 0], [lerp(0.62, 0.42, (y + 2.9) / 16.5) + 0.01, 0.4]], 16); for (let i = 0; i < 26; i++) k.box('steel_dark', 0, 0.8 + i * 0.5, lerp(0.62, 0.42, (3.3 + i * 0.5) / 16.5) + 0.006, 0.34, 0.03, 0.03); wrapped(k, 'paint_blue', 6.6, (y) => lerp(0.62, 0.42, (y + 2.5) / 16.5), (t) => brush(t, 'paint_blue', -0.42, 0, 0.84, r, 0.10)); });
  // Zapatero, mostrador elevado del encargado y nevera de botellas
  for (const s of [-1, 1]) k.at(chain(T(s * (X - 0.10), F, 1.75), RY(-s * 90)), () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { k.bbox('wood', -0.88 + i * 0.35, 0.24 + j * 0.37, 0.15, 0.33, 0.35, 0.30, 0.008, { tint: [1, 0.88, 0.74] }); k.box('wood_dark', -0.80 + i * 0.35, 0.24 + j * 0.37, 0.305, 0.05, 0.09, 0.012); } k.solid('muro', 0, 0.8, 0.15, 2.15, 1.6, 0.34); });
  k.bbox('wood', 0, F + 0.62, D + 0.55, 1.3, 1.24, 0.86, 0.015, { tint: [0.92, 0.76, 0.62] }); k.solid('muro', 0, F + 0.62, D + 0.55, 1.3, 1.24, 0.86); k.box('wood_dark', 0, F + 1.26, D + 0.55, 1.42, 0.05, 0.98); k.at(T(-0.36, F + 1.285, D + 0.70), () => { k.bbox('steel_dark', 0, 0.05, 0, 0.26, 0.10, 0.20, 0.01); for (let i = 0; i < 3; i++) k.cyl('brass', 0.20, 0.0, -0.08 + i * 0.05, 0.014, 0.014, 0.012 + i * 0.006, 10); }); k.at(T(0.34, F + 1.285, D + 0.62), () => { for (let i = 0; i < 4; i++) k.bbox('cloth_white', 0, 0.03 + i * 0.05, 0, 0.26, 0.045, 0.20, 0.015, { tint: i % 2 ? [0.7, 0.8, 0.95] : [1, 1, 1] }); });
  // Vestuarios: casillas con cestas, báscula, ventilador, banco y espejo
  for (const s of [-1, 1]) {
    const n = s < 0 ? 4 : 3, pitch = s < 0 ? 0.475 : 0.44, cw = n * pitch, slot = (i) => -cw / 2 + pitch * (0.5 + i % n);
    k.at(chain(T(s * (X - 0.09), F, s < 0 ? -1.75 : -2.375), RY(-s * 90)), () => { for (const y of [0.05, 0.58, 1.11, 1.64]) k.box('wood', 0, y, 0.21, cw, 0.03, 0.42); for (let i = 0; i <= n; i++) k.box('wood', -cw / 2 + i * pitch, 0.85, 0.21, 0.025, 1.6, 0.42); k.solid('muro', 0, 0.85, 0.21, cw, 1.7, 0.44); for (let i = 0; i < 3 * n; i++) if (r() < 0.8) { k.lathe('rope', slot(i), 0.07 + Math.floor(i / n) * 0.53, 0.21, [[0.13, 0], [0.17, 0.16], [0.18, 0.17], [0.16, 0.16], [0.12, 0.02], [0.001, 0.02]], 12); if (r() < 0.5) k.bbox(r.pick(['cloth_white', 'cloth_indigo', 'cloth_red']), slot(i), 0.15 + Math.floor(i / n) * 0.53, 0.21, 0.20, 0.10, 0.20, 0.03); } });
    for (let i = 0; i < 4; i++) k.bbox('wood', s * 0.42, F + 0.40, -1.75 - 0.165 + i * 0.11, 0.42, 0.03, 0.095, 0.006); for (const z of [-0.14, 0.14]) k.box('wood', s * 0.42, F + 0.19, -1.75 + z, 0.36, 0.38, 0.05); k.solid('muro', s * 0.42, F + 0.21, -1.75, 0.42, 0.42, 0.46);
    k.at(chain(T(s * 0.064, F + 1.45, -1.0), RY(s * 90)), () => { k.bbox('wood', 0, 0, 0, 0.72, 1.0, 0.03, 0.008); k.box('mirror', 0, 0, 0.018, 0.64, 0.92, 0.004); });
    k.at(T(s * 1.0, F, -2.75), () => { k.bbox('steel_white', 0, 0.06, 0, 0.42, 0.10, 0.34, 0.02); k.cyl('steel_white', 0, 0.1, -0.13, 0.03, 0.03, 0.9, 8); k.at(chain(T(0, 1.02, -0.10), RX(80)), () => k.lathe('steel_white', 0, 0, 0, [[0.001, 0], [0.13, 0], [0.14, 0.05], [0.125, 0.055], [0.001, 0.05]], 18)); });
    k.light(s * 2.2, F + 2.7, -1.3, [1, 0.80, 0.54], 0.85, 5.5, { always: true }); k.at(T(s * 2.2, F + 2.95, -1.3), () => { k.tube('paint_black', [[0, 0.6, 0], [0, 0.1, 0]], 0.008, 5); k.sphere('glow_warm', 0, 0, 0, 0.11, 14); });
    // Sala de baños: puestos de lavado con su banqueta y su barreño
    for (let i = 0; i < (s < 0 ? 3 : 4); i++) { const z = C - 0.65 - i * 0.85; k.at(chain(T(s * (X - 0.08), F, z), RY(-s * 90)), () => washStation(k, i + (s < 0 ? 0 : 3))); k.solid('muro', s * (X - 0.17), F + 0.32, z, 0.20, 0.66, 0.86); if (i !== 3) k.at(chain(T(s * (X - 0.70), F + 0.014, z), RY(-s * 90)), () => bathPlace(k, r)); }
    // Bañera
    const x0 = 0.35, x1 = X - 0.08, xm = (x0 + x1) / 2, w = x1 - x0; for (const [cx, cz, sx, sz] of [[xm, B, w, 0.24], [xm, Q + 0.18, w, 0.24], [x0 + 0.12, (B + Q) / 2, 0.24, B - Q - 0.1], [x1 - 0.10, (B + Q) / 2, 0.20, B - Q - 0.1]]) { k.bbox(tile, s * cx, F + 0.27, cz, sx, 0.54, sz, 0.02, { tint: [0.66, 0.82, 0.86] }); k.solid('muro', s * cx, F + 0.27, cz, sx, 0.54, sz); } k.box('water_still', s * xm, F + 0.45, (B + Q) / 2, w - 0.3, 0.01, B - Q - 0.2, { skip: 'd' }); k.solid('muro', s * xm, F + 0.30, (B + Q) / 2, w, 0.50, B - Q);
    for (let i = 0; i < 5; i++) k.sphere('paint_yellow', s * (0.9 + i * 0.55 + r.r(-0.2, 0.2)), F + 0.47, (B + Q) / 2 + r.r(-0.6, 0.6), 0.035, 9, { tint: [1, 0.95, 0.5] });
    k.light(s * 2.0, F + 2.6, -6.2, [0.95, 0.88, 0.74], 0.75, 6.5, { always: true });
  }
  for (const [x, z0, z1] of [[-X + 0.085, C, -5.84], [X - 0.085, C, B]]) for (let i = 0; i <= 4; i++) k.box('stone_cut', x, F + 0.70 + i * 0.32, (z0 + z1) / 2, 0.006, 0.010, z0 - z1);
  // Mural: el volcán, el mar y un torii en el agua
  k.at(T(0, F + 1.0, Q + 0.09), () => bathMural(k, X - 0.1));
  k.at(chain(T(...BATH_CLOSET), RY(-90)), () => { closet(k, { shelf: towels, floor: 'wood' }); k.box('wood', 0, 1.0, 0.014, 1.9, 2.0, 0.028, { grain: 'y', tint: [0.8, 0.68, 0.56] }); });
  bathSteam(k, F, X, Q, B, C); bathExtra(k, BATH);
  k.light(0, F + 2.3, 1.9, [1, 0.76, 0.46], 1.0, 6, { always: true }); k.at(T(0, F + 2.75, 1.9), () => { paperLamp(k, 0.17, 0.30); k.tube('paint_black', [[0, 0.29, 0], [0, 0.78, 0]], 0.006, 4); }); for (const x of [-1.55, 1.55]) pot(k, x, 0, Z + 1.35, r); k.at(T(-3.3, 0, Z + 0.75), () => bush(k, 91, 0.45));
}

// ------------------------------------------------------------------ Armario de una hoja fija y un hueco, que cierra la puerta de listones (closet.mjs). shelf: lo que guarda arriba; por defecto, los futones de Mio.
const futons = (k, d) => { for (const [y, m, t] of [[1.27, 'cloth_white', [1, 1, 1]], [1.39, 'cloth_indigo', [1.7, 1.5, 1.4]], [1.51, 'cloth_white', [0.95, 0.9, 0.86]], [1.63, 'cloth_red', [0.9, 0.8, 0.8]]]) k.bbox(m, 0.08, y, d / 2, 1.5, 0.115, 0.74, 0.045, { tint: t }); k.bbox('cloth_white', -0.55, 1.75, d / 2, 0.42, 0.11, 0.30, 0.05); };
export const closet = (k, { shelf = futons, floor = 'tatami' } = {}) => { const w = 1.9, d = 0.92, h = 2.0; for (const e of [-1, 1]) { k.box('wood_dark', e * (w / 2 + 0.03), h / 2, d / 2, 0.06, h, d); k.solid('muro', e * (w / 2 + 0.03), h / 2, d / 2, 0.08, h, d); } k.box('wood', 0, 1.18, d / 2, w, 0.05, d, { tint: [0.8, 0.7, 0.6] }); k.solid('muro', 0, 1.62, d / 2, w, 0.90, d); k.box('wood_dark', 0, h + 0.04, d / 2, w + 0.12, 0.08, d + 0.04); shelf(k, d);
  // Una hoja corrida tapa medio hueco
  k.box('wood_dark', -0.47, h / 2, d + 0.02, 0.98, h - 0.02, 0.030); k.box('paper', -0.47, h / 2, d + 0.037, 0.90, h - 0.12, 0.006, { tint: [0.92, 0.88, 0.78] }); k.lathe('steel_dark', -0.08, 1.0, d + 0.041, [[0.03, 0], [0.026, 0.002]], 12); k.solid('muro', -0.47, h / 2, d + 0.02, 0.98, h, 0.05); k.box(floor, 0, 0.016, d / 2, w, 0.03, d, { skip: 'd' }); };
// El del baño: toallas dobladas, barreños de madera y una fregona apoyada en la hoja fija.
const towels = (k, d) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 + (j < 2); i++) k.bbox('cloth_white', -0.72 + j * 0.34, 1.235 + i * 0.062, d / 2 + 0.02 * (i % 2), 0.28, 0.055, 0.44, 0.02, { tint: [[1, 1, 1], [0.72, 0.84, 1], [1, 0.86, 0.84]][(i + j) % 3] }); for (const [x, y] of [[0.45, 1.205], [0.45, 1.30], [0.72, 1.205]]) k.lathe('wood', x, y, d / 2, [[0.001, 0.012], [0.105, 0.012], [0.118, 0.115], [0.128, 0.115], [0.115, 0], [0.001, 0]], 18, { tint: [1, 0.86, 0.68] }); k.tube('bamboo', [[-0.80, 0.16, 0.24], [-0.86, 1.08, 0.10]], 0.013, 8); for (let i = 0; i < 9; i++) { const a = i * 0.7; k.tube('rope', [[-0.80, 0.20, 0.24], [-0.80 + Math.cos(a) * 0.05, 0.11, 0.24 + Math.sin(a) * 0.05], [-0.80 + Math.cos(a) * 0.09, 0.036, 0.24 + Math.sin(a) * 0.09]], 0.011, 5); } };
export const BATH_CLOSET = [BATH.w - 0.09, BATH.floor, -0.67]; // en el vestuario de mujeres, de cara al pasillo

// ------------------------------------------------------------------ La bici de Mio, en tres piezas. Mira hacia -z.
const wheel = (k, z) => k.at(chain(T(0, 0.33, z), RZ(90)), () => { k.lathe('paint_black', 0, 0, 0, [[0.305, -0.018], [0.335, 0], [0.305, 0.018], [0.298, 0], [0.305, -0.018]], 30); k.lathe('steel', 0, 0, 0, [[0.292, -0.012], [0.300, 0], [0.292, 0.012]], 30); for (let i = 0; i < 18; i++) { const a = i * 0.349; k.tube('steel', [[0, i % 2 ? 0.02 : -0.02, 0], [Math.cos(a) * 0.296, 0, Math.sin(a) * 0.296]], 0.0015, 3); } k.cyl('steel', 0, -0.045, 0, 0.022, 0.022, 0.09, 10); });
const pipe = (k, p, r = 0.015, m = 'paint_teal') => k.tube(m, p, r, 8);
export const bicycle = (k) => { wheel(k, 0.56); pipe(k, [[0, 0.33, 0.56], [0, 0.30, 0.12]], 0.011); pipe(k, [[0, 0.93, 0.36], [0, 0.29, 0.13], [0, 0.36, -0.10], [0, 0.78, -0.42]], 0.018); pipe(k, [[0, 0.33, 0.56], [0, 0.72, 0.30]], 0.011); for (const e of [-0.05, 0.05]) pipe(k, [[e, 0.70, 0.30], [e, 0.72, 0.74], [e, 0.33, 0.57]], 0.007, 'steel'); for (let i = 0; i < 4; i++) k.box('steel', 0, 0.725, 0.40 + i * 0.10, 0.17, 0.010, 0.014); k.at(chain(T(0, 0.33, 0.56), RZ(90)), () => k.lathe('steel_white', 0, 0, 0, [[0.356, -0.026], [0.362, 0], [0.356, 0.026]], 30)); k.lathe('steel_dark', 0, 0.90, 0.36, [[0.03, 0], [0.03, 0.04]], 8); k.at(T(0, 0.98, 0.38), () => { k.sphere('bark', 0, 0, 0.05, 0.115, 14, { sy: 0.36 }); k.sphere('bark', 0, 0.01, -0.09, 0.06, 12, { sy: 0.5 }); }); 
  // Piloto atornillado al travesaño trasero.
  k.bbox('steel_dark', 0, 0.710, 0.748, 0.125, 0.060, 0.032, 0.005);
  k.box('paint_red', 0, 0.710, 0.773, 0.068, 0.040, 0.020);
  for (const s of [-1, 1]) k.sphere('steel', s * 0.049, 0.710, 0.764, 0.004, 8);
  k.bbox('steel_white', 0.065, 0.36, 0.33, 0.02, 0.10, 0.50, 0.01, { tint: [0.8, 0.9, 0.9] }); };
// Manillar, horquilla, rueda delantera, cesta, faro y timbre: giran juntos. El origen es el eje de la dirección.
export const bicycleBars = (k) => k.at(T(0, 0, 0.44), () => { wheel(k, -0.56); for (const e of [-0.05, 0.05]) pipe(k, [[e, 0.33, -0.56], [e, 0.70, -0.46]], 0.009); k.at(chain(T(0, 0.33, -0.56), RZ(90)), () => k.lathe('steel_white', 0, 0, 0, [[0.356, -0.026], [0.362, 0], [0.356, 0.026]], 30)); 
  // Corona de horquilla, potencia y apoyo de la cesta.
  pipe(k, [[-0.05, 0.696, -0.46], [0.05, 0.696, -0.46]], 0.012);
  pipe(k, [[0, 0.68, -0.465], [0, 1.04, -0.385]], 0.017);
  pipe(k, [[0, 0.736, -0.45], [0, 0.755, -0.60], [0, 0.772, -0.60]], 0.009, 'steel');
  k.tube('steel', [[-0.33, 1.08, -0.235], [-0.19, 1.08, -0.290], [-0.12, 1.07, -0.345], [0, 1.04, -0.385], [0.12, 1.07, -0.345], [0.19, 1.08, -0.290], [0.33, 1.08, -0.235]], 0.011, 8); for (const s of [-1, 1]) { k.tube('paint_black', [[s * 0.345, 1.08, -0.229], [s * 0.215, 1.08, -0.280]], 0.017, 9); k.tube('steel', [[s * 0.17, 1.065, -0.33], [s * 0.21, 1.052, -0.335], [s * 0.32, 1.052, -0.290]], 0.0045, 5); }
  k.at(T(0.150, 1.088, -0.318), () => k.lathe('steel', 0, 0, 0, [[0.030, 0], [0.030, 0.012], [0.022, 0.024], [0.001, 0.029]], 16)); // timbre
  const R = 0.19; for (let j = 0; j < 6; j++) k.tube('rope', [[-R, 0.78 + j * 0.045, -0.46], [-R - j * 0.004, 0.78 + j * 0.045, -0.76], [R + j * 0.004, 0.78 + j * 0.045, -0.76], [R, 0.78 + j * 0.045, -0.46], [-R, 0.78 + j * 0.045, -0.46]], 0.007, 4); for (let i = 0; i < 9; i++) for (const z of [-0.46, -0.76]) k.tube('rope', [[-R + i * R / 4, 0.77, z], [-R + i * R / 4, 1.01, z]], 0.005, 4); for (let i = 0; i < 6; i++) for (const e of [-R, R]) k.tube('rope', [[e, 0.77, -0.48 - i * 0.052], [e, 1.01, -0.48 - i * 0.052]], 0.005, 4); k.box('wood', 0, 0.775, -0.61, 2 * R, 0.012, 0.30);
  k.at(chain(T(0, 0.70, -0.60), RX(-90)), () => { k.lathe('steel', 0, 0, 0, [[0.02, -0.06], [0.05, 0.0], [0.052, 0.03]], 16); k.cyl('glass', 0, 0.026, 0, 0.048, 0.048, 0.004, 16); }); k.tube('paint_black', [[0.17, 1.065, -0.33], [0.135, 1.045, -0.346], [0.089, 1.0, -0.37], [0.048, 0.94, -0.393], [0.018, 0.87, -0.416], [0, 0.815, -0.437]], 0.003, 6); });
export const bicycleCrank = (k) => { k.at(RZ(90), () => { k.lathe('steel', 0, -0.055, 0, [[0.088, 0], [0.092, 0.003], [0.088, 0.006], [0.03, 0.005]], 24); k.cyl('steel', 0, -0.07, 0, 0.018, 0.018, 0.14, 10); }); for (const s of [-1, 1]) { k.tube('steel', [[s * 0.075, 0, 0], [s * 0.085, s * -0.165, 0]], 0.010, 6); k.bbox('paint_black', s * 0.13, s * -0.165, 0, 0.09, 0.022, 0.075, 0.006); } };

// ------------------------------------------------------------------ Vagoneta de palanca, barrera de la señal y marca del revisor. La vía va por -z.
export const handcar = (k) => { for (const x of [-0.55, 0.55]) k.box('wood_dark', x, 0.40, 0, 0.12, 0.14, 1.9); for (let i = 0; i < 11; i++) k.bbox('wood_grey', 0, 0.49, -0.90 + i * 0.18, 1.46, 0.045, 0.165, 0.008, { tint: [0.92, 0.86, 0.78] }); for (const z of [-0.62, 0.62]) { k.at(chain(T(0, 0.255, z), RZ(90)), () => { k.cyl('steel_dark', 0, -0.62, 0, 0.025, 0.025, 1.24, 8); for (const y of [-0.565, 0.505]) k.lathe('rust', 0, y, 0, [[0.03, 0], [0.165, 0.006], [0.17, 0.05], [0.195, 0.055], [0.195, 0.066], [0.03, 0.064]], 20); }); } for (const x of [-0.16, 0.16]) { k.tube('paint_red', [[x, 0.50, 0.24], [x * 0.7, 1.12, 0]], 0.028, 7, { tint: [0.7, 0.6, 0.6] }); k.tube('paint_red', [[x, 0.50, -0.24], [x * 0.7, 1.12, 0]], 0.028, 7, { tint: [0.7, 0.6, 0.6] }); } k.at(chain(T(0, 1.12, 0), RZ(90)), () => k.cyl('steel_dark', 0, -0.16, 0, 0.022, 0.022, 0.32, 8)); };
export const handcarLever = (k) => { k.tube('steel_dark', [[0, 0.02, -0.72], [0, 0.05, 0], [0, 0.02, 0.72]], [0.020, 0.030, 0.020], 8); for (const z of [-0.72, 0.72]) { k.at(chain(T(0, 0.02, z), RZ(90)), () => k.cyl('wood', 0, -0.34, 0, 0.019, 0.019, 0.68, 10)); } k.tube('steel_dark', [[0, 0.02, 0.16], [0, -0.55, 0.22]], 0.014, 6); };
export const signalMark = (k) => { k.bbox('wood_grey', 0, 0.075, 0, 1.0, 0.05, 1.15, 0.01); k.box('paint_yellow', 0, 0.102, -0.50, 0.96, 0.006, 0.09); for (const s of [-1, 1]) k.at(chain(T(s * 0.15, 0.103, 0.02), RY(s * -6), S(1, 1, 2.35)), () => k.lathe('paint_yellow', 0, 0, 0, [[0.062, 0], [0.001, 0.004]], 18)); for (const x of [-0.42, 0.42]) for (const z of [-0.5, 0.5]) k.cyl('steel_dark', x, 0.10, z, 0.014, 0.014, 0.008, 8); };
export const signalPost = (k) => { k.cyl('steel_dark', 0, 0, 0, 0.055, 0.045, 2.5, 10); k.bbox('paint_black', 0, 2.25, 0.03, 0.30, 0.62, 0.10, 0.02); for (const y of [2.40, 2.10]) k.at(chain(T(0, y, 0.09), RX(90)), () => { k.lathe('steel_dark', 0, 0, 0, [[0.085, 0], [0.085, 0.10], [0.075, 0.10], [0.075, 0.01]], 16); }); k.bbox('steel_white', 0, 1.35, 0.052, 0.62, 0.44, 0.022, 0.006, { tint: [0.86, 0.82, 0.70] }); const r = rng(17); k.at(T(-0.24, 1.40, 0.075), () => { for (let i = 0; i < 4; i++) brush(k, 'paint_black', i * 0.125, 0, 0.10, r); }); k.at(T(-0.24, 1.22, 0.075), () => { for (let i = 0; i < 5; i++) brush(k, 'paint_red', i * 0.10, 0, 0.075, r); }); };
export const signalLens = (k) => k.at(RX(90), () => k.lathe('glow_red', 0, 0.02, 0, [[0.074, 0], [0.06, 0.02], [0.001, 0.028]], 16));
void sub; void add; void mul; void norm; void len; void vnoise; void smooth;
