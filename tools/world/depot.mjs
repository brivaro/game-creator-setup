// Depósito de objetos perdidos: la oficina de 1961 metida en el monte, junto al túnel viejo, con dos puertas a la vía.
// Marco local: origen en el suelo de la sala, x a lo largo del túnel (cuesta abajo), z hacia dentro del monte en negativo.
import { T, RY, RX, RZ, S, chain, xf, lerp, clamp, rng, linear, offset, norm, sub } from './lib.mjs';
import * as K from './kit.mjs';
import * as C from './clutter.mjs';
import { comb } from './lost.mjs';
import { TUNNEL } from './terrain.mjs';
import { write, centred, widthOf, lines } from './glyphs.mjs';

const DEG = 180 / Math.PI;
export const DEPOT = (() => {
  const D = linear(TUNNEL.map((p) => [...p]), 0.9), a = D[43], p = D[39], q = D[47];
  const ry = Math.atan2(-(q[2] - p[2]), q[0] - p[0]) * DEG, c = Math.cos(ry / DEG), s = Math.sin(ry / DEG);
  const o = [a[0], a[1] - 0.22, a[2]], m = chain(T(...o), RY(ry));
  const local = (v) => { const dx = v[0] - o[0], dz = v[2] - o[2]; return [dx * c - dz * s, v[1] - o[1], dx * s + dz * c]; };
  const axis = TUNNEL.map((v) => local(v));
  // Altura del suelo del túnel a lo largo de la sala.
  const yt = (x) => { let i = 0; while (i < axis.length - 2 && axis[i + 1][0] < x) i++; const u = axis[i], v = axis[i + 1]; return lerp(u[1], v[1], clamp((x - u[0]) / (v[0] - u[0]), 0, 1)); };
  return { o, ry, m, local, yt, world: (v) => xf(m, v), far: [D[20][0], D[20][1] + 1.5, D[20][2]] };
})();

const W = 4.0, FRONT = -2.84, BACK = -7.85, TOP = 3.0;
export const DOORS = [{ x: -2.7, w: 1.2 }, { x: 2.7, w: 1.2 }].map((d) => ({ ...d, x0: d.x - d.w / 2, x1: d.x + d.w / 2, top: DEPOT.yt(d.x) + 2.1 }));
const WIN = { x0: -1.0, x1: 1.0, y0: 1.0, y1: 2.0 };
export const COUNTER = { x0: -2.4, x1: 1.9, z: -5.25, d: 0.6, top: 1.0 };
// Bandejas: viajero, nombre y sitio en el mostrador.
export const TRAYS = [['kokeshi', 'はな'], ['watch', 'げんぞう'], ['bento', 'きよ'], ['harmonica', 'さとる'], ['comb', 'おつね']].map(([id, name], i) => ({ id, name, x: -1.96 + i * 0.86, z: -5.12, y: COUNTER.top }));

// Relojes de la pared del fondo: sitio, tipo y, en cinco de ellos, la bandera que lo para.
const CLOCKS = [
  ...TRAYS.map((t) => ({ x: t.x, y: 2.34, kind: 'school', s: 1.0, flag: 'back_' + t.id })),
  ...[[-3.42, 2.30, 'school', 0.9], [-2.93, 1.92, 'tall', 1.0], [-2.52, 1.52, 'school', 0.72], [-1.53, 1.78, 'tall', 0.82], [-0.67, 1.56, 'school', 0.76], [0.19, 1.78, 'tall', 0.88], [1.05, 1.54, 'school', 0.70], [1.93, 1.90, 'tall', 0.94], [2.46, 2.36, 'school', 0.82], [2.90, 1.62, 'school', 0.92], [3.40, 2.14, 'tall', 0.90]].map(([x, y, kind, s]) => ({ x, y, kind, s, flag: '' })),
];
const CLOCK_Z = BACK + 0.012;
export const PENDULA = CLOCKS.map((c, i) => ({ flag: c.flag, s: c.s, model: c.kind === 'tall' ? 'depot_pendulum_long' : 'depot_pendulum', p: [c.x, c.y - (c.kind === 'tall' ? 0.13 : 0.165) * c.s, CLOCK_Z + 0.055 * c.s], period: c.kind === 'tall' ? 1.5 : 1.0 + (i % 3) * 0.06, phase: (i * 0.37) % 1 }));

// ---------------------------------------------------------------- Modelos
const pendulum = (len, r) => (k) => { k.box('brass', 0, -len / 2, 0, 0.007, len, 0.004); k.at(chain(T(0, -len, 0), RX(90)), () => { k.cyl('brass', 0, -0.006, 0, r, r, 0.012, 18); k.cyl('steel_dark', 0, 0.006, 0, r * 0.35, r * 0.35, 0.002, 12); }); };
export const depotPendulum = pendulum(0.17, 0.036), depotPendulumLong = pendulum(0.40, 0.046);
export const depotTray = (k) => { k.bbox('steel_white', 0, 0.006, 0, 0.46, 0.012, 0.31, 0.004, { tint: [0.96, 0.95, 0.90] }); for (const z of [-0.150, 0.150]) k.tube('paint_blue', [[-0.225, 0.026, z], [0.225, 0.026, z]], 0.008, 7); for (const x of [-0.225, 0.225]) k.tube('paint_blue', [[x, 0.026, -0.150], [x, 0.026, 0.150]], 0.008, 7); for (const [x, z] of [[-0.225, -0.150], [0.225, -0.150], [-0.225, 0.150], [0.225, 0.150]]) k.sphere('paint_blue', x, 0.026, z, 0.009, 8); for (const z of [-0.147, 0.147]) k.box('steel_white', 0, 0.017, z, 0.44, 0.018, 0.005, { tint: [0.96, 0.95, 0.90] }); for (const x of [-0.222, 0.222]) k.box('steel_white', x, 0.017, 0, 0.005, 0.018, 0.29, { tint: [0.96, 0.95, 0.90] }); k.box('steel_dark', 0.168, 0.0125, -0.105, 0.032, 0.0008, 0.018, { ry: 24 }); };

// La peineta de Otsune clavada en el bambú (que queda en +z), con su hilo rojo y la tira de papel con el nombre.
export const combBamboo = (k) => { k.at(chain(RX(-50), S(1.35)), () => comb(k)); k.tube('paint_red', [[0.066, 0.030, -0.026], [0.082, -0.004, -0.032], [0.080, -0.042, -0.030]], 0.0022, 4); k.at(chain(T(0.080, -0.104, -0.030), RY(180), RZ(-7)), () => { k.box('paper', 0, 0, 0, 0.046, 0.126, 0.003, { tint: [1.08, 1.06, 1.0] }); [...'おつね'].forEach((c, i) => write(k, 'paint_black', c, -0.015, 0.022 - i * 0.038, 0.031, { w: 0.12, bend: () => 0.0022 })); }); };

// ---------------------------------------------------------------- Piezas
const tag = (k, x, y, z, r, o = {}) => { const rz = r.r(-14, 14), len = o.len || 0.07; k.tube('rope', [[x, y + len, z - 0.006], [x, y + 0.028, z]], 0.0018, 4); k.at(chain(T(x, y + 0.028, z + 0.002), RZ(rz), RY(r.r(-18, 18))), () => { k.box('paper', 0, -0.030, 0, 0.056, 0.068, 0.003, { tint: o.blank ? [1.06, 1.05, 1.0] : [0.94, 0.86, 0.66] }); if (!o.blank) { k.box('paint_red', 0, -0.006, 0.0022, 0.040, 0.008, 0.001); for (let i = 0; i < 3; i++) k.box('paint_black', r.r(-0.006, 0.006), -0.024 - i * 0.013, 0.0022, r.r(0.022, 0.040), 0.004, 0.001); } }); };
const trunk = (k, r, w, h, d) => { const m = r.pick(['wood', 'wood_dark', 'paint_red', 'cloth_indigo', 'bark', 'wood']), t = [r.r(0.75, 1.05), r.r(0.7, 0.95), r.r(0.65, 0.9)]; k.bbox(m, 0, h / 2, 0, w, h, d, 0.022, { tint: t }); for (const x of [-w * 0.27, w * 0.27]) k.tube('rope', [[x, 0.008, d / 2 + 0.004], [x, h + 0.004, d / 2 + 0.004], [x, h + 0.004, -d / 2 - 0.004], [x, 0.008, -d / 2 - 0.004]], 0.007, 5); k.tube('rope', [[-w / 2 - 0.004, h * 0.52, -d / 2], [-w / 2 - 0.004, h * 0.52, d / 2 + 0.006], [w / 2 + 0.004, h * 0.52, d / 2 + 0.006], [w / 2 + 0.004, h * 0.52, -d / 2]], 0.006, 5); k.sphere('rope', -w * 0.27, h * 0.52, d / 2 + 0.012, 0.014, 7); k.tube('wood_dark', [[-0.05, h, 0], [-0.035, h + 0.035, 0], [0.035, h + 0.035, 0], [0.05, h, 0]], 0.009, 6); for (const x of [-1, 1]) for (const y of [0.018, h - 0.018]) k.box('brass', x * (w / 2 - 0.018), y, d / 2 - 0.002, 0.030, 0.030, 0.010); };
const hat = (k, r, kind = r.pick(['felt', 'boater', 'cap', 'straw'])) => k.at(T(0, 0.007, 0), () => { if (kind === 'cap') { k.lathe('cloth_indigo', 0, 0, 0, [[0.095, 0], [0.100, 0.045], [0.118, 0.085], [0.07, 0.108], [0.001, 0.112]], 18); k.lathe('paint_black', 0, 0.012, 0, [[0.097, 0], [0.101, 0.026]], 18); k.box('paint_black', 0, 0.008, 0.115, 0.12, 0.008, 0.055, { rx: 10 }); k.sphere('brass', 0, 0.030, 0.104, 0.011, 8); return; }
  const m = kind === 'felt' ? 'cloth_plain' : 'bamboo', t = kind === 'felt' ? [0.30, 0.24, 0.18] : kind === 'boater' ? [1.15, 1.0, 0.68] : [1.0, 0.82, 0.48], R = kind === 'straw' ? 0.175 : 0.148; k.lathe(m, 0, 0, 0, [[R, 0.012], [R - 0.01, 0.004], [0.092, 0.012], [0.088, 0.018], [0.082, 0.085], [kind === 'boater' ? 0.080 : 0.062, kind === 'boater' ? 0.088 : 0.112], [0.001, kind === 'boater' ? 0.092 : 0.100]], 22, { tint: t }); k.lathe(kind === 'felt' ? 'paint_black' : 'cloth_indigo', 0, 0.016, 0, [[0.0895, 0], [0.0878, 0.026]], 22); });
const wagasa = (k, r) => { const m = r.pick(['paper', 'paint_red', 'cloth_indigo', 'paper', 'paint_teal']), t = m === 'paper' ? [1.05, 0.80, 0.48] : [0.80, 0.75, 0.72]; k.tube('bamboo', [[0, 0, 0], [0, 0.86, 0]], 0.011, 7, { tint: [0.9, 0.72, 0.45] }); k.lathe(m, 0, 0.17, 0, [[0.013, 0], [0.046, 0.40], [0.050, 0.52], [0.030, 0.60], [0.008, 0.64]], 11, { tint: t }); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; k.tube('bamboo', [[Math.cos(a) * 0.016, 0.17, Math.sin(a) * 0.016], [Math.cos(a) * 0.051, 0.57, Math.sin(a) * 0.051], [Math.cos(a) * 0.012, 0.82, Math.sin(a) * 0.012]], 0.0035, 4, { tint: [0.6, 0.45, 0.28] }); } k.lathe('wood_dark', 0, 0.80, 0, [[0.016, 0], [0.018, 0.035], [0.006, 0.07]], 9); k.lathe('rope', 0, 0.40, 0, [[0.052, 0], [0.052, 0.018]], 11); };
const cage = (k) => { const R = 0.13, n = 16; k.cyl('wood', 0, 0, 0, R + 0.01, R + 0.01, 0.03, 20); for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a); k.tube('bamboo', [[c * R, 0.03, s * R], [c * R, 0.24, s * R], [c * R * 0.72, 0.32, s * R * 0.72], [0, 0.355, 0]], 0.003, 4); } for (const y of [0.09, 0.23]) k.tube('bamboo', Array.from({ length: 21 }, (_, i) => [Math.cos(i * 0.314) * R, y, Math.sin(i * 0.314) * R]), 0.004, 4); k.tube('wood', [[-R, 0.14, 0], [R, 0.14, 0]], 0.006, 6); k.tube('brass', Array.from({ length: 11 }, (_, i) => [Math.cos(i * 0.628) * 0.024, 0.38 + Math.sin(i * 0.628) * 0.024, 0]), 0.0035, 4); k.cyl('tile', 0.05, 0.03, 0.04, 0.022, 0.028, 0.02, 10); };
const satchel = (k, r) => { const t = r() < 0.5 ? [0.95, 0.9, 0.9] : [0.75, 0.6, 0.45], m = r() < 0.5 ? 'paint_red' : 'wood_dark'; k.bbox(m, 0, 0.14, 0, 0.26, 0.28, 0.13, 0.035, { tint: t }); k.bbox(m, 0, 0.19, 0.070, 0.27, 0.19, 0.020, 0.008, { tint: t.map((v) => v * 0.86) }); for (const x of [-0.06, 0.06]) { k.box('brass', x, 0.105, 0.083, 0.022, 0.034, 0.008); k.tube('wood_dark', [[x, 0.27, -0.07], [x * 1.4, 0.18, -0.095], [x * 1.5, 0.04, -0.07]], 0.009, 5); } };
const ragDoll = (k, r) => { const dress = r.pick(['cloth_red', 'cloth_indigo']); k.lathe(dress, 0, 0, 0, [[0.085, 0], [0.070, 0.04], [0.036, 0.15], [0.018, 0.17]], 14); k.sphere('paper', 0, 0.215, 0, 0.052, 14); k.sphere('paint_black', 0, 0.228, -0.010, 0.056, 14); k.box('paint_black', 0, 0.236, 0.040, 0.078, 0.022, 0.012); for (const x of [-0.017, 0.017]) k.sphere('paint_black', x, 0.210, 0.050, 0.0045, 6); for (const s of [-1, 1]) { k.tube(dress, [[s * 0.028, 0.14, 0.01], [s * 0.085, 0.075, 0.03]], 0.016, 7); k.sphere('paper', s * 0.088, 0.070, 0.032, 0.015, 7); } k.box('rope', 0, 0.105, 0.045, 0.06, 0.016, 0.012); };
const bundle = (k, r) => { const m = r.pick(['cloth_indigo', 'cloth_red', 'cloth_plain']), w = r.r(0.14, 0.18); k.at(S(1, 0.62, 0.82), () => k.sphere(m, 0, w, 0, w, 16)); k.sphere(m, 0, w * 1.24, 0, 0.032, 9); for (const s of [-1, 1]) k.tube(m, [[0, w * 1.24, 0], [s * 0.05, w * 1.38, 0.008], [s * 0.095, w * 1.27, 0.016]], [0.022, 0.018, 0.004], 7); };
const books = (k, r) => { let y = 0; for (let i = 0; i < 4; i++) { const h = r.r(0.028, 0.048); k.at(chain(T(r.r(-0.02, 0.02), y, 0), RY(r.r(-12, 12))), () => { k.bbox(r.pick(['paint_teal', 'paint_red', 'cloth_indigo', 'bark']), 0, h / 2, 0, 0.19, h, 0.14, 0.004); k.box('paper', 0.004, h / 2, 0.002, 0.188, h - 0.010, 0.140); }); y += h; } k.tube('rope', [[-0.02, 0.002, 0.074], [-0.02, y + 0.003, 0.074], [-0.02, y + 0.003, -0.074]], 0.004, 5); };
const pair = (k, r) => (r() < 0.5 ? C.geta(k) : C.zori(k));
const THINGS = {
  trunk: (k, r) => trunk(k, r, r.r(0.40, 0.50), r.r(0.22, 0.32), r.r(0.20, 0.28)),
  trunks: (k, r) => { const h = r.r(0.17, 0.22); trunk(k, r, 0.50, h, 0.28); k.at(chain(T(0.01, h - 0.004, 0), RY(r.r(-7, 7))), () => trunk(k, r, 0.38, r.r(0.15, 0.20), 0.24)); },
  hats: (k, r) => { k.at(T(-0.14, 0, -0.02), () => hat(k, r)); k.at(chain(T(0.17, 0, 0.02), RY(r.r(-30, 30))), () => hat(k, r)); },
  geta: (k, r) => { k.at(T(-0.14, 0, 0), () => pair(k, r)); k.at(T(0.14, 0, 0.01), () => pair(k, r)); },
  brollies: (k, r) => { for (let i = 0; i < 4; i++) k.at(chain(T(-0.42, 0.064 + (i === 3 ? 0.09 : 0), -0.08 + (i % 3) * 0.09), RZ(-90), RY(r.r(0, 90))), () => wagasa(k, r)); },
  satchel: (k, r) => { satchel(k, r); k.at(T(0.20, 0, 0.03), () => C.kokeshi(k, 0.15)); },
  dolls: (k, r) => { k.at(chain(T(-0.15, 0, 0), RY(r.r(-20, 20))), () => ragDoll(k, r)); C.kokeshi(k, 0.22); k.at(T(0.15, 0, 0.02), () => C.daruma(k, 0.065)); },
  bundle: (k, r) => { k.at(T(-0.09, 0, 0), () => bundle(k, r)); k.at(T(0.18, 0, 0.04), () => C.ramune(k)); },
  books: (k, r) => { k.at(T(-0.12, 0, 0), () => books(k, r)); k.at(T(0.14, 0, 0), () => C.kettle(k)); },
  cage: (k) => cage(k),
};
const SMALL = [(k) => C.ramune(k), (k) => C.kokeshi(k, 0.12), (k, r) => { k.bbox(r.pick(['cloth_indigo', 'cloth_red', 'cloth_plain']), 0, 0.028, 0, 0.13, 0.055, 0.17, 0.018); k.tube('rope', [[-0.067, 0.03, 0], [-0.067, 0.058, 0], [0.067, 0.058, 0], [0.067, 0.03, 0]], 0.003, 4); }, (k) => { k.cyl('paint_teal', 0, 0, 0, 0.042, 0.042, 0.19, 14); k.cyl('steel', 0, 0.19, 0, 0.036, 0.030, 0.045, 14); }, (k, r) => k.at(RY(r.r(-40, 40)), () => C.zori(k))];
const shelves = (k, s, r) => {
  const x = s * 3.70, z0 = -7.52, z1 = -3.46, mid = (z0 + z1) / 2, len = z1 - z0, levels = [0.16, 0.86, 1.56, 2.26];
  for (const y of levels) { k.bbox('wood', x, y - 0.018, mid, 0.44, 0.036, len, 0.006, { tint: [0.62, 0.48, 0.36] }); k.bbox('wood_dark', x - s * 0.225, y - 0.018, mid, 0.022, 0.056, len, 0.004); }
  for (let i = 0; i <= 4; i++) { const z = lerp(z0, z1, i / 4); for (const dx of [-0.21, 0.19]) k.bbox('wood_dark', x + s * dx, 1.30, z, 0.055, 2.62, 0.055, 0.006); }
  k.solid('muro', x, 1.2, mid, 0.46, 2.4, len + 0.06);
  const PLAN = s < 0 ? [['trunks', 'geta', 'trunk', 'bundle', 'trunks', 'books', 'trunk'], ['dolls', 'hats', 'satchel', 'trunk', 'geta', 'hats', 'bundle'], ['hats', 'brollies', 'books', 'dolls', 'trunk', 'geta', 'satchel'], ['trunk', 'bundle', null, 'trunks', null, 'hats', 'trunk']]
    : [['trunk', 'trunks', 'geta', 'trunk', 'bundle', 'trunk', 'trunks'], ['geta', 'satchel', 'hats', 'brollies', 'books', 'dolls', 'hats'], ['bundle', 'dolls', 'cage', 'geta', 'hats', 'satchel', 'books'], ['hats', null, 'trunk', 'bundle', 'trunks', null, 'trunk']];
  levels.forEach((y, j) => PLAN[j].forEach((id, i) => { if (!id) return; const z = z0 + len * (i + 0.5) / 7 + r.r(-0.025, 0.025); k.at(chain(T(x + s * r.r(-0.01, 0.03), y - 0.002, z), RY(-s * 90 + r.r(-7, 7))), () => k.at(S(0.94), () => THINGS[id](k, r))); if (j < 3 || i % 2) k.at(chain(T(x - s * 0.237, y - 0.10, z + r.r(-0.08, 0.08)), RY(-s * 90)), () => tag(k, 0, 0, 0, r)); }));
  levels.forEach((y, j) => { for (let i = 1; i < 7; i++) if (r() < (j === 3 ? 0.25 : 0.6)) k.at(chain(T(x - s * r.r(0.08, 0.15), y - 0.002, z0 + len * i / 7 + r.r(-0.03, 0.03)), RY(-s * 90 + r.r(-20, 20))), () => r.pick(SMALL)(k, r)); });
};

// Reloj de péndulo: la caja es fija y el péndulo lo mueve su nodo.
const clockCase = (k, c, face) => k.at(chain(T(c.x, c.y, CLOCK_Z), S(c.s)), () => {
  const wood = { tint: [0.82, 0.66, 0.52] };
  if (c.kind === 'school') {
    k.at(RX(90), () => k.at(RY(22.5), () => { k.lathe('wood', 0, -0.005, 0, [[0.001, 0], [0.188, 0], [0.188, 0.045], [0.165, 0.062], [0.148, 0.045]], 8, wood); }));
    k.at(chain(T(0, 0, 0.022), S(0.50)), () => face(k, 17, 42, true));
    k.box('dark', 0, -0.275, 0.006, 0.15, 0.20, 0.008);
    for (const x of [-0.083, 0.083]) k.bbox('wood', x, -0.275, 0.044, 0.022, 0.21, 0.088, 0.004, wood);
    k.bbox('wood', 0, -0.388, 0.044, 0.19, 0.026, 0.092, 0.006, wood); k.bbox('wood', 0, -0.412, 0.040, 0.12, 0.022, 0.070, 0.006, wood);
    for (const x of [-0.06, 0.06]) k.box('brass', x, -0.375, 0.089, 0.018, 0.004, 0.004);
  } else {
    k.bbox('wood_dark', 0, -0.20, 0.008, 0.28, 0.76, 0.016, 0.004, { tint: [1.5, 1.1, 0.85] });
    for (const x of [-0.130, 0.130]) k.bbox('wood', x, -0.20, 0.050, 0.030, 0.76, 0.084, 0.006, wood);
    k.bbox('wood', 0, 0.195, 0.052, 0.33, 0.045, 0.104, 0.010, wood); k.bbox('wood', 0, 0.235, 0.046, 0.22, 0.036, 0.085, 0.008, wood);
    k.bbox('wood', 0, -0.595, 0.052, 0.31, 0.040, 0.100, 0.008, wood); k.bbox('wood', 0, -0.630, 0.040, 0.18, 0.032, 0.070, 0.008, wood);
    k.bbox('wood', 0, -0.135, 0.060, 0.23, 0.020, 0.075, 0.004, wood);
    k.at(chain(T(0, 0.018, 0.040), S(0.40)), () => face(k, 17, 42, true));
    for (const x of [-0.05, 0.05]) k.box('brass', x, -0.57, 0.086, 0.006, 0.020, 0.004);
  }
});

// Dibujo de cada bandeja, a trazos de pincel sobre su tarjeta: se entiende sin leer el nombre.
const PICTURES = (() => {
  const ink = (k, pts, r = 0.0042, m = 'paint_black') => k.tube(m, pts.map(([x, y]) => [x, y, 0]), r, 5), ring = (k, x, y, R, m, r, sy = 1, a0 = 0, a1 = 6.2832) => ink(k, Array.from({ length: 21 }, (_, i) => { const a = lerp(a0, a1, i / 20); return [x + Math.cos(a) * R, y + Math.sin(a) * R * sy]; }), r, m), box = (k, x0, y0, x1, y1, r, m) => ink(k, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], r, m);
  return {
    kokeshi: (k) => { ring(k, 0, 0.040, 0.030); ink(k, [[-0.028, 0.052], [0, 0.068], [0.028, 0.052]], 0.008); ink(k, [[-0.014, 0.010], [-0.030, -0.062], [0.030, -0.062], [0.014, 0.010]]); for (const y of [-0.020, -0.040]) ink(k, [[-0.022, y], [0.022, y]], 0.005, 'paint_red'); },
    watch: (k) => { ring(k, 0, -0.006, 0.058); ring(k, 0, 0.066, 0.012); ink(k, [[0, -0.006], [-0.018, -0.030]]); ink(k, [[0, -0.006], [0.028, 0.012]], 0.003); for (let i = 0; i < 4; i++) { const a = i * 1.5708; ink(k, [[Math.cos(a) * 0.040, -0.006 + Math.sin(a) * 0.040], [Math.cos(a) * 0.050, -0.006 + Math.sin(a) * 0.050]], 0.003); } },
    bento: (k) => { box(k, -0.070, -0.045, 0.070, 0.028); ink(k, [[-0.070, 0.008], [0.070, 0.008]]); ink(k, [[-0.066, 0.046], [0.074, 0.058]], 0.003); ink(k, [[-0.066, 0.058], [0.074, 0.068]], 0.003); ring(k, 0, -0.018, 0.012, 'paint_red', 0.009); },
    harmonica: (k) => { box(k, -0.085, -0.030, 0.085, 0.028); for (let i = 0; i < 8; i++) box(k, -0.070 + i * 0.019, -0.014, -0.060 + i * 0.019, 0.000, 0.0028); ink(k, [[-0.085, 0.014], [0.085, 0.014]], 0.003); },
    comb: (k) => { ring(k, 0, -0.030, 0.076, 'paint_black', 0.006, 0.90, 0.22, 2.92); ink(k, [[-0.074, -0.015], [0.074, -0.015]]); for (let i = 0; i < 9; i++) ink(k, [[-0.062 + i * 0.0155, -0.015], [-0.062 + i * 0.0155, -0.062]], 0.0032); for (const x of [-0.026, 0.002, 0.030]) ring(k, x, 0.016, 0.006, 'paint_red', 0.005); },
  };
})();
const plate = (k, t) => { k.bbox('wood_dark', 0, 0, 0, 0.36, 0.44, 0.022, 0.006); k.box('paper', 0, 0, 0.012, 0.325, 0.405, 0.004, { tint: [1.04, 1.0, 0.90] }); k.at(T(0, 0.072, 0.017), () => k.at(S(1.15, 1.15, 0.5), () => PICTURES[t.id](k))); k.box('paint_red', 0, -0.046, 0.0145, 0.27, 0.005, 0.001);
  const s = Math.min(0.076, 0.29 / (widthOf(t.name, 1))); centred(k, 'paint_black', t.name, -0.150, s, { w: 0.11 }); for (const x of [-0.13, 0.13]) k.sphere('brass', x, 0.182, 0.016, 0.008, 8); };

// Rótulo esmaltado de letras blancas sobre azul.
const enamel = (k, text, w, h, s) => { k.bbox('paint_blue', 0, 0, 0, w, h, 0.018, 0.005); for (const y of [-h / 2 + 0.016, h / 2 - 0.016]) k.box('steel_white', 0, y, 0.0095, w - 0.04, 0.007, 0.002); k.at(T(0, 0, 0.0105), () => centred(k, 'steel_white', text, -s / 2, s, { w: 0.11 })); for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) k.sphere('rust', x, 0, 0.010, 0.009, 8); };

// La bóveda del lado del depósito: la misma que la del resto del túnel, con los huecos de las dos puertas y del cristal.
const vaultSide = (k, q, hw, h, wallSeg) => {
  const side = offset(q, -hw), lim = offset(q, -hw + 0.1), inward = offset(q, 1).map((p, i) => norm(sub(p, q[i]))), g = k.group('stone');
  const edges = [...DOORS.flatMap((d) => [d.x0, d.x1]), WIN.x0, WIN.x1], mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  let L = 0;
  for (let i = 0; i < q.length - 1; i++) {
    const A = side[i], B = side[i + 1], xa = DEPOT.local(A)[0], xb = DEPOT.local(B)[0], len = Math.hypot(...sub(q[i + 1], q[i]));
    const ts = [0, 1, ...edges.map((e) => (e - xa) / (xb - xa)).filter((t) => t > 0.001 && t < 0.999)].sort((a, b) => a - b);
    for (let j = 0; j < ts.length - 1; j++) {
      const [t0, t1] = [ts[j], ts[j + 1]], xm = lerp(xa, xb, (t0 + t1) / 2), door = DOORS.some((d) => xm > d.x0 && xm < d.x1), win = xm > WIN.x0 && xm < WIN.x1;
      if (door) continue;
      const P = mix(A, B, t0), Q = mix(A, B, t1), N = norm(mix(inward[i], inward[i + 1], (t0 + t1) / 2));
      // Franjas de muro de abajo arriba: [desde P, desde Q] de cada borde.
      const full = [[P[1], Q[1]], [P[1] + h / 2, Q[1] + h / 2]], sill = DEPOT.o[1] + WIN.y0, head = DEPOT.o[1] + WIN.y1;
      for (const [lo, hi] of win ? [[full[0], [sill, sill]], [[head, head], full[1]]] : [full]) {
        const v = (p, y, base, l) => k.vert(g, [p[0], y, p[2]], N, [-hw + (base + h / 2 - y), L + len * l]);
        const t = v(P, hi[0], P[1], t0), b = v(P, lo[0], P[1], t0), b1 = v(Q, lo[1], Q[1], t1), t1v = v(Q, hi[1], Q[1], t1);
        g.i.push(t, b, b1, t, b1, t1v);
      }
      const a = mix(lim[i], lim[i + 1], t0), c = mix(lim[i], lim[i + 1], t1);
      wallSeg(k, [a[0], a[2]], [c[0], c[2]], Math.min(a[1], c[1]) - 0.4, 3.4);
    }
    L += len;
  }
};

// ---------------------------------------------------------------- La sala
export function depot(k, { q, hw, h, clock, wallSeg }) {
  vaultSide(k, q, hw, h, wallSeg);
  const r = rng(1961), { yt } = DEPOT, [A, B] = DOORS, slope = Math.atan((yt(1) - yt(-1)) / 2) * DEG;
  k.at(DEPOT.m, () => {
    // Suelo de tarima, paredes y techo con vigas
    k.box('wood_floor', 0, -0.05, (FRONT + BACK) / 2, 2 * W + 0.2, 0.1, FRONT - BACK, { tess: 1.4, skip: 'd', tint: [0.72, 0.62, 0.52] }); k.solid('madera_hueca', 0, -0.5, (FRONT + BACK) / 2, 2 * W + 0.2, 1, FRONT - BACK);
    const dl = -W - 0.14, s = (x) => x - dl;
    k.wall([dl, -2.67], [W + 0.14, -2.67], -0.7, TOP + 0.1, 0.34, 'stone', 'stucco_warm', [...DOORS.map((d) => ({ s0: s(d.x0), s1: s(d.x1), y0: -0.7, y1: d.top + 0.02 })), { s0: s(WIN.x0), s1: s(WIN.x1), y0: WIN.y0, y1: WIN.y1, block: true }], { edge: 'stone' });
    for (const e of [-1, 1]) k.wall([e * (W + 0.08), FRONT + 0.02], [e * (W + 0.08), BACK - 0.1], -0.2, TOP + 0.1, 0.16, 'stucco_warm', 'stucco_warm');
    k.wall([-W - 0.14, BACK - 0.08], [W + 0.14, BACK - 0.08], -0.2, TOP + 0.1, 0.16, 'stucco_warm', 'stucco_warm');
    k.quad('stucco', [-W, TOP, BACK], [W, TOP, BACK], [W, TOP, FRONT], [-W, TOP, FRONT], { tess: 1.4, tint: [0.62, 0.55, 0.46] }); k.solid('muro', 0, TOP + 0.15, (FRONT + BACK) / 2, 2 * W, 0.3, FRONT - BACK);
    for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) k.bbox('wood_dark', x, TOP - 0.07, (FRONT + BACK) / 2, 0.13, 0.16, FRONT - BACK, 0.012);
    for (const z of [FRONT - 0.06, BACK + 0.06]) k.bbox('wood_dark', 0, TOP - 0.06, z, 2 * W, 0.14, 0.12, 0.012);
    // Zócalo de tablas
    const dado = (a, b, z, ry) => { const L = Math.abs(b - a); if (L < 0.05) return; k.at(chain(T((a + b) / 2, 0, z), RY(ry)), () => { for (let x = -L / 2; x < L / 2 - 0.02; x += 0.16) k.bbox('wood_dark', x + Math.min(0.16, L / 2 - x) / 2, 0.47, 0.008, Math.min(0.155, L / 2 - x), 0.94, 0.020, 0.005, { tint: [1.25, 1.0, 0.80] }); k.bbox('wood', 0, 0.96, 0.018, L, 0.050, 0.040, 0.008, { tint: [0.65, 0.48, 0.34] }); k.bbox('wood_dark', 0, 0.05, 0.022, L, 0.10, 0.030, 0.006); }); };
    for (const [a, b] of [[-W, A.x0 - 0.02], [A.x1 + 0.02, B.x0 - 0.02], [B.x1 + 0.02, W]]) dado(a, b, FRONT, 180);
    for (const e of [-1, 1]) k.at(chain(T(e * W, 0, 0), RY(-e * 90)), () => dado(-3.14 * e - 0.30, -3.14 * e + 0.30, 0, 0));
    k.at(chain(T(W, 0, 0), RY(-90)), () => dado(BACK, BACK + 0.3, 0, 0)); k.at(chain(T(-W, 0, 0), RY(90)), () => dado(-BACK - 0.3, -BACK, 0, 0));

    // Puertas: marco de cantería que remata el corte de la bóveda, peldaños y cortina
    for (const d of DOORS) {
      const y = yt(d.x);
      for (const [x, e] of [[d.x0 - 0.06, -1], [d.x1 + 0.06, 1]]) { const top = yt(x) + 2.12; k.bbox('stone_cut', x, (top - 0.6) / 2, -2.565, 0.16, top + 0.6, 0.57, 0.022, { tint: [0.80, 0.77, 0.72] }); k.solid('muro', x + e * 0.02, (top - 0.5) / 2, -2.565, 0.14, top + 0.5, 0.56); }
      k.bbox('stone_cut', d.x, y + 2.20, -2.565, d.w + 0.44, 0.21, 0.60, 0.028, { rz: slope, tint: [0.86, 0.82, 0.76] });
      // Rellano a la altura de la vía y escalones hasta la tarima; la colisión es una rampa que pasa por sus cantos
      const n = y > 0.2 ? 3 : 1, run = 0.32, w = d.w + 0.06;
      const stair = (x, z0, z1, top) => k.bbox('stone_cut', x, (top - 0.5) / 2, (z0 + z1) / 2, w, top + 0.5, Math.abs(z1 - z0), 0.018, { tint: [0.70, 0.67, 0.62] });
      stair(d.x, -2.31, FRONT, y - 0.004);
      if (y > 0) for (let i = 1; i < n; i++) stair(d.x, FRONT - (i - 1) * run, FRONT - i * run, y * (1 - i / n));
      const foot = y > 0 ? FRONT - n * run : FRONT;
      k.solidQuad('adoquin', [d.x0, yt(d.x0), -2.24], [d.x1, yt(d.x1), -2.24], [d.x1, y, FRONT], [d.x0, y, FRONT]);
      k.solidQuad('adoquin', [d.x0, y, FRONT], [d.x1, y, FRONT], [d.x1, 0, y > 0 ? foot : FRONT - 0.3], [d.x0, 0, y > 0 ? foot : FRONT - 0.3]);
      k.at(chain(T(d.x, d.top + 0.02, FRONT - 0.035), RY(180), S(1, 0.36, 1)), () => K.noren(k, 0, 0, 0.02, d.w - 0.08, 'cloth_indigo', 4, ''));
      // Fuera, sobre el dintel, un farol esmaltado
      const ly = y + 2.52; k.tube('steel_dark', [[d.x, ly, -2.36], [d.x, ly + 0.07, -2.20], [d.x, ly, -2.10]], 0.012, 6); k.lathe('paint_green', d.x, ly - 0.08, -2.10, [[0.13, 0], [0.07, 0.065], [0.025, 0.085]], 14, { both: true }); k.sphere('glow_warm', d.x, ly - 0.075, -2.10, 0.035, 10);
    }
    k.light(A.x, yt(A.x) + 2.3, -1.9, [1, 0.70, 0.38], 0.9, 6.5, { always: true }); k.light(B.x, yt(B.x) + 2.3, -1.9, [1, 0.70, 0.38], 0.7, 5.5, { always: true });

    // Cristal esmerilado a la vía, con su marco a ambos lados
    { const cy = (WIN.y0 + WIN.y1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0;
      k.quad('glass_frost', [WIN.x1, WIN.y0, -2.66], [WIN.x0, WIN.y0, -2.66], [WIN.x0, WIN.y1, -2.66], [WIN.x1, WIN.y1, -2.66]);
      for (const x of [WIN.x0 + 0.03, -ww / 6, ww / 6, WIN.x1 - 0.03]) k.bbox('wood_dark', x, cy, -2.66, Math.abs(x) > 0.5 ? 0.06 : 0.032, wh, Math.abs(x) > 0.5 ? 0.09 : 0.05, 0.006);
      for (const y of [WIN.y0 + 0.03, WIN.y0 + wh * 0.62, WIN.y1 - 0.03]) k.bbox('wood_dark', 0, y, -2.66, ww, y === WIN.y0 + wh * 0.62 ? 0.032 : 0.06, 0.056, 0.006);
      for (const e of [-1, 1]) k.bbox('stone_cut', e * (ww / 2 + 0.06), cy, -2.52, 0.13, wh + 0.04, 0.46, 0.018, { tint: [0.80, 0.77, 0.72] });
      k.bbox('stone_cut', 0, WIN.y0 - 0.055, -2.50, ww + 0.34, 0.14, 0.50, 0.024, { tint: [0.84, 0.80, 0.74] }); k.bbox('stone_cut', 0, WIN.y1 + 0.06, -2.51, ww + 0.34, 0.13, 0.48, 0.022, { tint: [0.84, 0.80, 0.74] });
      for (const e of [-1, 1]) k.bbox('wood', e * (ww / 2 + 0.035), cy, FRONT - 0.012, 0.07, wh + 0.14, 0.026, 0.006, { tint: [0.6, 0.45, 0.32] });
      for (const y of [WIN.y0 - 0.035, WIN.y1 + 0.035]) k.bbox('wood', 0, y, FRONT - 0.012, ww + 0.14, 0.07, 0.026, 0.006, { tint: [0.6, 0.45, 0.32] });
      k.bbox('wood', 0, WIN.y0 - 0.075, FRONT - 0.055, ww + 0.2, 0.030, 0.11, 0.008, { tint: [0.65, 0.48, 0.34] });
      // En la repisa, una gorra de niño y una botella de ramune
      k.at(chain(T(-0.52, WIN.y0 - 0.062, FRONT - 0.062), RY(200), S(0.82)), () => hat(k, r, 'cap'));
      k.at(chain(T(0.6, WIN.y0 - 0.062, FRONT - 0.058), RY(180)), () => C.ramune(k));
      k.at(T(0, WIN.y1 + 0.27, -2.285), () => enamel(k, 'おわすれもの', 1.30, 0.25, 0.135)); }
    // Fuera, junto a la primera puerta, lo que ya no cupo
    k.at(chain(T(-3.78, yt(-3.78) - 0.005, -2.13), RY(4)), () => THINGS.trunks(k, rng(5))); k.at(chain(T(-4.14, yt(-4.14), -2.10), RZ(6)), () => wagasa(k, rng(9)));

    // Mostrador con reja
    const { x0, x1, z, d, top } = COUNTER, cx = (x0 + x1) / 2, cw = x1 - x0, front = z + d / 2;
    k.box('wood_dark', cx, top / 2 - 0.02, z, cw - 0.06, top - 0.04, d - 0.08, { skip: 'd', tint: [1.1, 0.9, 0.75] });
    k.bbox('wood', cx, top - 0.028, z, cw + 0.08, 0.056, d + 0.04, 0.012, { tint: [0.78, 0.52, 0.34] });
    k.bbox('wood_dark', cx, 0.07, front - 0.025, cw, 0.14, 0.03, 0.008);
    for (let i = 0; i <= 5; i++) k.bbox('wood', x0 + 0.04 + i * (cw - 0.08) / 5, (top - 0.05) / 2, front - 0.030, 0.07, top - 0.06, 0.035, 0.008, { tint: [0.68, 0.48, 0.32] });
    for (const y of [0.20, 0.90]) k.bbox('wood', cx, y, front - 0.032, cw - 0.02, 0.07, 0.030, 0.008, { tint: [0.68, 0.48, 0.32] });
    k.solid('muro', cx, top / 2, z, cw + 0.08, top, d + 0.04);
    const gz = z - d / 2 + 0.06, gate = [-0.72, 0.28];
    for (const x of [x0 + 0.03, gate[0], gate[1], x1 - 0.03]) k.bbox('wood_dark', x, top + 0.55, gz, 0.055, 1.10, 0.055, 0.008);
    for (let x = x0 + 0.17; x < x1 - 0.08; x += 0.14) { if (x > gate[0] - 0.05 && x < gate[1] + 0.05) continue; k.cyl('brass', x, top, gz, 0.0065, 0.0065, 0.98, 7); k.sphere('brass', x, top + 0.60, gz, 0.014, 8); }
    k.bbox('wood', cx, top + 1.02, gz, cw, 0.085, 0.07, 0.012, { tint: [0.70, 0.50, 0.34] });
    k.tube('brass', Array.from({ length: 13 }, (_, i) => [lerp(gate[0], gate[1], i / 12), top + 0.80 + Math.sin(i / 12 * Math.PI) * 0.15, gz]), 0.011, 7);
    for (const t of TRAYS) k.at(T(t.x, 0.60, front - 0.006), () => plate(k, t));
    // Sobre el mostrador: libro registro, timbre, tampón y sello
    k.at(chain(T(x0 + 0.17, top, z - 0.04), RY(12)), () => { for (const e of [-1, 1]) { k.box('paper', e * 0.062, 0.016, 0, 0.12, 0.018, 0.22, { rz: e * -4, tint: [1.0, 0.96, 0.84] }); k.at(chain(T(e * 0.062, 0.027, 0), RZ(e * -4), RX(-90)), () => lines(k, 'paint_black', -0.05, 0.09, 0.10, 8, 0.022, r)); } k.box('cloth_indigo', 0, 0.004, 0, 0.27, 0.008, 0.235); });
    k.at(T(x1 - 0.13, top, z + 0.03), () => { k.cyl('wood_dark', 0, 0, 0, 0.055, 0.055, 0.014, 16); k.sphere('brass', 0, 0.028, 0, 0.044, 16, { sy: 0.7 }); k.cyl('brass', 0, 0.055, 0, 0.008, 0.008, 0.022, 8); });

    // Pared del fondo: aparador bajo y encima, todos los relojes
    k.box('wood_dark', 0, 0.38, BACK + 0.19, 6.8, 0.76, 0.36, { skip: 'd' }); k.bbox('wood', 0, 0.78, BACK + 0.20, 6.88, 0.045, 0.42, 0.010, { tint: [0.70, 0.50, 0.34] });
    for (let i = 0; i < 10; i++) { const x = -3.06 + i * 0.68; k.bbox('wood', x, 0.40, BACK + 0.375, 0.62, 0.60, 0.018, 0.006, { tint: [0.66, 0.46, 0.30] }); k.box('wood_dark', x, 0.40, BACK + 0.386, 0.60, 0.012, 0.006); for (const y of [0.55, 0.25]) k.bbox('brass', x, y, BACK + 0.390, 0.09, 0.016, 0.012, 0.004); }
    k.solid('muro', 0, 0.40, BACK + 0.20, 6.9, 0.80, 0.42);
    for (const [x, id] of [[-3.0, 'hats'], [-2.1, 'geta'], [-1.2, 'books'], [-0.2, 'dolls'], [0.75, 'hats'], [1.7, 'trunk'], [2.65, 'bundle']]) k.at(chain(T(x, 0.80, BACK + 0.21), S(0.92)), () => THINGS[id](k, r));
    for (const c of CLOCKS) clockCase(k, c, clock);

    // Estanterías de los lados
    for (const e of [-1, 1]) shelves(k, e, r);
    // Perchero: una percha vacía con la etiqueta en blanco, y al lado lo que otros dejaron colgado
    k.at(chain(T(2.75, 0, -6.35), RY(-16)), () => {
      k.cyl('wood_dark', 0, 0, 0, 0.026, 0.022, 1.78, 10); for (let i = 0; i < 4; i++) k.at(RY(i * 90 + 45), () => k.tube('wood_dark', [[0, 0.22, 0], [0.12, 0.11, 0], [0.24, 0.012, 0]], [0.018, 0.016, 0.014], 7)); k.sphere('wood_dark', 0, 1.80, 0, 0.040, 10);
      for (let i = 0; i < 4; i++) k.at(RY(i * 90), () => k.tube('brass', [[0, 1.66, 0], [0.09, 1.66, 0], [0.13, 1.71, 0]], 0.008, 6));
      k.tube('brass', [[0, 1.66, 0], [-0.02, 1.64, 0.13], [0, 1.57, 0.15], [0, 1.53, 0.135]], 0.005, 6);
      k.tube('wood', [[-0.23, 1.40, 0.135], [-0.12, 1.47, 0.135], [0, 1.50, 0.135], [0.12, 1.47, 0.135], [0.23, 1.40, 0.135]], [0.014, 0.019, 0.021, 0.019, 0.014], 9, { tint: [1.15, 0.9, 0.65] });
      k.tube('wood', [[-0.20, 1.415, 0.135], [0.20, 1.415, 0.135]], 0.007, 7, { tint: [1.15, 0.9, 0.65] });
      k.at(chain(T(0.17, 1.30, 0.15), S(1.7)), () => tag(k, 0, 0, 0, rng(3), { blank: true, len: 0.07 }));
      k.at(chain(T(-0.135, 1.62, -0.02), RZ(24)), () => hat(k, r, 'felt'));
      k.solid('muro', 0, 0.9, 0, 0.16, 1.8, 0.16);
    });
    // Paragüero junto a la primera puerta
    k.at(T(-3.66, 0, -3.12), () => { k.lathe('wood', 0, 0, 0, [[0.15, 0], [0.18, 0.20], [0.17, 0.46], [0.155, 0.46], [0.16, 0.30], [0.001, 0.05]], 18, { tint: [0.6, 0.45, 0.3] }); for (const y of [0.07, 0.40]) k.lathe('steel_dark', 0, y, 0, [[y < 0.2 ? 0.166 : 0.177, 0], [y < 0.2 ? 0.17 : 0.175, 0.03]], 18); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.at(chain(T(Math.cos(a) * 0.08 * (i ? 1 : 0), 0.05, Math.sin(a) * 0.08 * (i ? 1 : 0)), RZ(-Math.cos(a) * 7), RX(Math.sin(a) * 7)), () => wagasa(k, r)); } k.solid('muro', 0, 0.45, 0, 0.34, 0.9, 0.34); });
    // Pared de la entrada: almanaque de 1961 y el cuadro del reglamento (la hoja la pone su nota)
    k.at(chain(T(-1.55, 1.75, FRONT - 0.005), RY(180)), () => C.calendar(k));
    k.at(chain(T(1.55, 1.52, FRONT - 0.008), RY(180)), () => { k.bbox('wood_dark', 0, 0, 0, 0.58, 0.74, 0.016, 0.005); for (const [x, y, w, hh] of [[0, 0.355, 0.58, 0.04], [0, -0.355, 0.58, 0.04], [0.27, 0, 0.04, 0.72], [-0.27, 0, 0.04, 0.72]]) k.bbox('wood', x, y, 0.016, w, hh, 0.030, 0.006, { tint: [0.6, 0.45, 0.32] }); });
    // Maletas bajo el reglamento y dos perchas de pared con su sombrero
    k.at(chain(T(1.52, 0, FRONT - 0.17), RY(180)), () => THINGS.trunks(k, rng(11)));
    for (const x of [-1.9, -1.35]) { k.at(T(x, 1.36, FRONT), () => { k.tube('brass', [[0, 0, 0.02], [0, 0.005, -0.09], [0, 0.115, -0.140]], 0.007, 6); k.at(chain(T(0, -0.02, -0.115), RX(-34), RY(160)), () => hat(k, r, x < -1.6 ? 'boater' : 'cap')); }); tag(k, x + 0.004, 1.13, FRONT - 0.075, r, { len: 0.235 }); }

    // Lámparas colgantes
    for (const [x, zz, y] of [[-1.5, -4.35, 2.42], [1.0, -4.35, 2.42], [-0.3, -6.65, 2.62]]) { k.tube('paint_black', [[x, TOP, zz], [x, y + 0.06, zz]], 0.006, 5); k.lathe('paint_green', x, y - 0.04, zz, [[0.17, 0], [0.09, 0.075], [0.028, 0.10], [0.02, 0.13]], 18); k.lathe('steel_white', x, y - 0.042, zz, [[0.165, 0], [0.085, 0.07], [0.001, 0.09]].reverse(), 18); k.sphere('glow_warm', x, y - 0.035, zz, 0.035, 10); }
    k.light(-1.5, 2.3, -4.35, [1, 0.72, 0.40], 0.95, 5.5, { always: true }); k.light(1.4, 2.3, -4.35, [1, 0.72, 0.40], 0.85, 5.5, { always: true }); k.light(-0.3, 2.45, -6.7, [1, 0.68, 0.36], 1.15, 5.5, { always: true });
  });
}
