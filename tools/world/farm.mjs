// La casona de la cosecha: casa de paja transitable (doma, hogar, zashiki, nando, desván y gateo),
// su patio, la niebla del arrozal y las coordenadas que usa la noche. Local: +z es la fachada, +x el extremo del doma.
import { T, RY, RX, RZ, S, chain, xf, lerp, rng } from './lib.mjs';
import * as L from './layout.mjs';
import * as C from './clutter.mjs';
import { logTrough } from './kit.mjs';
import { H } from './terrain.mjs';
import { write } from './glyphs.mjs';

// ---------------------------------------------------------------- Emplazamiento
const AT_S = 93, LATERAL = 14.0;
const SITE = (() => { const a = L.along(AT_S), b = L.along(AT_S + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l, x = a[0] - dz * LATERAL, z = a[2] + dx * LATERAL; return { x, z, y: H(x, z), ry: Math.atan2(dz, -dx) * 57.2958 }; })();
const HOUSE = chain(T(SITE.x, SITE.y, SITE.z), RY(SITE.ry));
// Altura del terreno bajo un punto local: el patio sube hacia la carretera.
const gy = (x, z) => { const p = xf(HOUSE, [x, 0, z]); return H(p[0], p[2]) - SITE.y; };

// ---------------------------------------------------------------- Cotas (locales)
const X = 6.7, Z = 4.3, DX = 2.5;                       // medio ancho, medio fondo y borde de la tarima
const FL = 0.86, CE = 3.30, AT = 3.36;                  // tarima, cara inferior del desván y suelo del desván
const ZE = 5.55, YE = 3.05, SL = 1.05, XE = 7.35, TH = 0.40; // alero, pendiente, vuelo lateral y grueso de la paja
const roofTop = (z) => YE + (ZE - Math.abs(z)) * SL, under = (z) => roofTop(z) - TH, RIDGE = roofTop(0);
const HATCH = { x: -4.4, z: -2.2, h: 0.42 }, IRORI = { x: 0.3, z: 1.8, h: 0.53 };
const STAIR = { x0: 1.4, run: 0.30, n: 10, z0: -3.50, z1: -2.70, rise: (AT - FL) / 11 }, HOLE = [-1.6, 1.75, -3.55, -2.65];
const ODO = { x: 4.65, y: 0.02, z: Z - 0.13, w: 1.96 }, LATTICE = { x: -3.4, z: 5.30, w: 1.0 };
const EMBER = [1, 0.62, 0.34], LAMP = [1, 0.78, 0.52], MOONLIGHT = [0.95, 0.84, 0.62];

// ---------------------------------------------------------------- Coordenadas que usa la noche (mundo)
const P = (x, y, z) => xf(HOUSE, [x, y, z]).map((v) => +v.toFixed(3));
const yaw = (deg) => +(((SITE.ry + deg) % 360 + 360) % 360).toFixed(2);
// Giro con el que un nodo de cara a +z local de la casa mira hacia (dx, dz) locales.
const look = (dx, dz) => yaw(Math.atan2(dx, dz) * 57.2958);
const GRAPH = [
  ['porch', 4.65, 0, 6.2], ['door', 4.65, 0.02, 3.4], ['doma', 4.4, 0.02, 1.9], ['step', 3.1, 0.45, 1.9], ['hearth_e', 1.75, FL, 1.9], ['hearth_s', 0.3, FL, 3.35], ['hearth_w', -1.2, FL, 1.8], ['hearth_n', 0.9, FL, 0.35],
  ['zashiki_door', -2.75, FL, 1.8], ['zashiki_s', -2.75, FL, 3.35], ['zashiki_n', -3.4, FL, 0.75], ['zashiki_w', -5.05, FL, 0.3], ['nando_door', -5.05, FL, -0.65], ['nando', -5.05, FL, -1.55], ['nando_e', -3.4, FL, -1.55],
  ['stair_w', -1.7, FL, -1.55], ['stair_mid', 0.3, FL, -1.6], ['stair_door', 1.5, FL, -0.65], ['stair_foot', 2.0, FL, -2.7], ['back_door', 1.9, FL, -1.9], ['back_step', 3.1, 0.45, -1.9], ['doma_n', 4.4, 0.02, -1.9],
];
const EDGES = [
  ['porch', 'door'], ['door', 'doma'], ['doma', 'step'], ['step', 'hearth_e'], ['hearth_e', 'hearth_s'], ['hearth_s', 'hearth_w'], ['hearth_e', 'hearth_n'], ['hearth_n', 'hearth_w'], ['hearth_w', 'zashiki_door'], ['zashiki_door', 'zashiki_s'], ['zashiki_door', 'zashiki_n'],
  ['zashiki_n', 'zashiki_w'], ['zashiki_w', 'nando_door'], ['nando_door', 'nando'], ['nando', 'nando_e'], ['nando_e', 'stair_w'], ['stair_w', 'stair_mid'], ['stair_mid', 'stair_door'], ['stair_door', 'hearth_n'], ['stair_mid', 'back_door'], ['back_door', 'stair_foot'], ['back_door', 'back_step'], ['back_step', 'doma_n'], ['doma_n', 'doma'],
];
const W = (pts) => pts.map(([x, y, z]) => P(x, y, z));
const hide = (p, sx, sy, sz, face) => ({ p: P(...p), box: [sx, sy, sz], ry: look(...face) });

export const FARMHOUSE = {
  site: { p: P(0, 0, 0), ry: +SITE.ry.toFixed(2), s: AT_S },
  floor: +(SITE.y + FL).toFixed(3), attic: +(SITE.y + AT).toFixed(3), ground: +SITE.y.toFixed(3),
  rooms: { doma: { p: P(4.6, 0.02, 0), half: [2.0, 1.5, 4.2] }, hearth: { p: P(0.3, FL, 1.85), half: [2.15, 1.2, 2.4] }, zashiki: { p: P(-4.3, FL, 1.85), half: [2.35, 1.2, 2.4] }, nando: { p: P(-4.65, FL, -2.45), half: [2.0, 1.2, 1.8] }, stairs: { p: P(-0.05, FL, -2.45), half: [2.5, 1.2, 1.8] }, attic: { p: P(-2.1, AT, 0), half: [4.5, 1.6, 4.0] }, crawl: { p: P(-2.9, 0, 0.6), half: [3.6, 0.4, 4.6] } },
  wake: { p: P(-5.15, FL + 0.12, 1.05), head: P(-5.9, FL + 0.22, 1.05), stand: P(-4.15, FL, 1.05), ry: look(1, 0) },
  kokeshi: { p: P(-5.85, FL + 0.162, 2.75), ry: look(1, 0) },
  note: { p: P(-4.55, FL + 0.375, 3.72), ry: look(0, -1) },
  day_look: { p: P(ODO.x, 1.35, Z + 0.22), box: [2.0, 1.9, 0.3], ry: yaw(0) }, // de día, la puerta atrancada: vo.ch3.farmhouse
  barred: { odo: { p: P(ODO.x, 1.2, Z - 0.22), box: [2.0, 2.2, 0.3] }, zashiki: { p: P(-5.15, FL + 0.9, Z - 0.16), box: [1.5, 1.8, 0.3] }, hearth: { p: P(1.55, FL + 0.9, Z - 0.16), box: [1.3, 1.8, 0.3] } },
  steps_above: P(0.4, AT + 0.1, 1.6),
  creaks: [P(0.4, FL, -1.6), P(1.45, FL, 0.75), P(-2.75, FL, 2.4)],
  wet_trail: W([[4.65, 0.03, 3.2], [4.4, 0.03, 1.9], [1.75, FL + 0.004, 1.9], [0.9, FL + 0.004, 0.35], [-1.2, FL + 0.004, 1.8], [-2.75, FL + 0.004, 1.8]]),
  hides: {
    closet: hide([-2.85, FL + 0.4, -0.12], 1.3, 0.8, 0.75, [0, 1]),
    screen: hide([-6.28, FL + 0.5, -0.22], 0.7, 1.0, 0.6, [1, 0.6]),
    jar: hide([6.05, 0.55, 3.55], 1.0, 1.1, 1.0, [-1, -0.3]),
    sacks: hide([-6.25, FL + 0.4, -3.85], 0.8, 0.8, 0.8, [1, 0.5]),
    stair_nook: hide([-1.0, FL + 0.4, -3.90], 1.4, 0.8, 0.75, [1, 0]),
  },
  stair: { foot: P(1.9, FL, -3.1), top: P(-2.1, AT, -3.1), look_up: P(2.0, FL, -2.7), ry: look(-1, -0.3) },
  window: { p: P(-X, AT + 0.88, 0), stand: P(-6.15, AT, 0), ry: look(-1, 0), sight: L.along(168).map((v, i) => +(v + (i === 1 ? 1.6 : 0)).toFixed(2)), approach_s: [215, 100] },
  handle_spots: [{ p: P(-6.555, AT + 0.945, 0.85), ry: look(1, 0) }, { p: P(-3.55, AT + 0.945, 2.205), ry: look(0, -1) }, { p: P(0.2, AT + 0.945, 1.925), ry: look(0, -1) }],
  hatch: { p: P(HATCH.x, FL, HATCH.z), ry: yaw(0), size: 0.84, below: P(HATCH.x, 0, HATCH.z) },
  crawl: { height: 0.74, route: W([[HATCH.x, 0, HATCH.z], [-4.3, 0, -1.2], [-3.0, 0, -0.35], [-2.75, 0, 1.0], [-2.75, 0, 3.3], [-3.4, 0, 4.4], [-3.4, 0, 6.0]]) },
  slits: W([[-4.4, FL, -1.2], [-2.671, FL, 0.2], [-2.671, FL, 1.4], [-2.671, FL, 2.4], [-2.671, FL, 3.4]]),
  eye: { p: P(-2.671, FL - 0.048, 2.4), ry: yaw(0) },
  doors: {
    odo: { p: P(ODO.x, ODO.y, ODO.z), ry: yaw(0), body: [0, 1.14, 0, ODO.w, 2.28, 0.10], turn: [0, 95, 0], pivot: [-ODO.w / 2, 0, 0] },
    closet: { p: P(-2.40, FL + 0.01, 0.200), ry: yaw(0), body: [0, 0.425, 0, 0.90, 0.85, 0.04] },
    lattice: { p: P(LATTICE.x, 0, LATTICE.z + 0.06), ry: yaw(0), body: [0, 0.39, 0, LATTICE.w, 0.76, 0.06], move: [1.06, 0, 0.03] },
  },
  exit: P(-3.4, gy(-3.4, 6.0), 6.0),
  bike: { p: P(-5.6, gy(-5.6, 8.4) + 0.03, 8.4), ry: (() => { const a = L.along(100), b = L.along(104); return +(Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * 57.2958).toFixed(2); })() },
  graph: { names: GRAPH.map((g) => g[0]), points: W(GRAPH.map((g) => g.slice(1))), edges: EDGES.map(([a, b]) => [a, b].map((n) => GRAPH.findIndex((g) => g[0] === n))) },
  scarecrows: [], // cinco, pegados a la cuerda de la carretera; los fija farm() con los postes ya plantados
};

// Recorridos que comprueba reach.mjs: de pie con estatura de niño, y a gatas.
export const WALKS = {
  'casa: porche, doma y hogar': W([[4.65, 0, 6.2], [4.65, 0.02, 2.4], [3.9, 0.02, 1.9], [1.75, FL, 1.9], [0.3, FL, 3.35], [-1.2, FL, 1.8], [-2.75, FL, 1.8], [-2.75, FL, 3.35]]),
  'casa: anillo zashiki, nando y escalera': W([[-2.75, FL, 1.8], [-3.4, FL, 0.75], [-5.05, FL, 0.3], [-5.05, FL, -1.55], [-3.4, FL, -1.55], [-1.7, FL, -1.55], [0.3, FL, -1.6], [1.5, FL, -0.65], [0.9, FL, 0.35], [1.75, FL, 1.9]]),
  'casa: puerta trasera al doma': W([[0.3, FL, -1.6], [1.9, FL, -1.9], [3.9, 0.02, -1.9], [4.4, 0.02, 1.9]]),
  'casa: futones': W([[-2.75, FL, 1.8], [-3.6, FL, 1.05], [-4.35, FL, 1.05]]),
  'casa: nicho de la escalera': W([[2.0, FL, -2.0], [2.0, FL, -3.9], [-1.4, FL, -3.9]]),
  'casa: escalera al desván': W([[2.1, FL, -3.1], [1.7, FL, -3.1], [-1.6, AT, -3.1], [-2.3, AT, -3.1], [-2.3, AT, -1.6]]),
  'desván: ventanuco y asideros': W([[-2.3, AT, -1.6], [-2.3, AT, 0], [-6.15, AT, 0], [-6.15, AT, 0.9], [-4.4, AT, 1.4], [-3.55, AT, 1.85], [-1.0, AT, 1.8], [0.2, AT, 1.75], [1.9, AT, 0]]),
};
export const CRAWL_WALK = [...FARMHOUSE.crawl.route.slice(0, -1), P(-3.4, 0, 5.9)];

// ---------------------------------------------------------------- Piezas
const tinted = (k, t, fn) => { const o = k.tint; k.tint = t; fn(); k.tint = o; };
// Muro de yeso: k.wall no admite tinte, así que se fija en el Kit.
const wall = (k, a, b, y0, y1, th, holes = [], t = [0.80, 0.70, 0.56], mat = 'stucco_warm') => tinted(k, t, () => k.wall(a, b, y0, y1, th, mat, mat, holes.map((h) => ({ frame: 'wood_dark', door: true, ...h }))));

// Tablas sueltas con junta, recortadas alrededor de los huecos [x0,x1,z0,z1]. along: eje en el que corre la tabla.
function planks(k, mat, x0, x1, z0, z1, top, o = {}) {
  const r = rng(o.seed || 17), w = o.w || 0.22, gap = o.gap ?? 0.006, th = o.th || 0.055, ax = o.along === 'x', holes = o.holes || [];
  const [a0, a1, b0, b1] = ax ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  for (let b = b0; b < b1 - 0.02; b += w) {
    const e = Math.min(b + w - gap, b1), t = r.r(0.78, 1.10), tint = [t * (o.tint?.[0] ?? 0.80), t * (o.tint?.[1] ?? 0.66), t * (o.tint?.[2] ?? 0.54)];
    let spans = [[a0, a1]];
    for (const h of holes) { const [ha0, ha1, hb0, hb1] = ax ? h : [h[2], h[3], h[0], h[1]]; if (e <= hb0 || b >= hb1) continue; spans = spans.flatMap(([s, f]) => (f <= ha0 || s >= ha1 ? [[s, f]] : [[s, ha0], [ha1, f]].filter(([p, q]) => q - p > 0.03))); }
    const cut = r.r(0.3, 0.7);
    for (const [s, f] of spans) for (const [p, q] of f - s > 2.4 ? [[s, lerp(s, f, cut) - 0.002], [lerp(s, f, cut) + 0.002, f]] : [[s, f]]) {
      const mid = (p + q) / 2, n = (b + e) / 2;
      if (ax) k.box(mat, mid, top - th / 2, n, q - p, th, e - b, { tint }); else k.box(mat, n, top - th / 2, mid, e - b, th, q - p, { tint, grain: 'y' });
    }
  }
}
const slab = (k, surf, x0, x1, z0, z1, top, th = 0.06) => k.solid(surf, (x0 + x1) / 2, top - th / 2, (z0 + z1) / 2, x1 - x0, th, z1 - z0);

// Futón extendido: colchón, edredón con vuelo y almohada. La cabecera mira a -x.
function laidFuton(k, made, seed) {
  const r = rng(seed);
  k.bbox('cloth_plain', 0, 0.045, 0, 1.75, 0.09, 0.86, 0.035, { tint: [0.80, 0.76, 0.66] });
  const q = (u, v) => { const x = made ? lerp(-0.42, 0.90, u) : lerp(0.02, 0.92, u), z = lerp(-0.50, 0.50, v), edge = Math.max(0, Math.abs(z) - 0.38) / 0.12; return [x, 0.108 - edge * edge * 0.085 + (made ? 0.003 * Math.sin(u * 21) : 0.010 * Math.sin(u * 13 + v * 5) + 0.006 * r()), z]; };
  for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const a = q(i / 10, j / 8), b = q(i / 10, (j + 1) / 8), c = q((i + 1) / 10, (j + 1) / 8), d = q((i + 1) / 10, j / 8), check = (i + j) % 2; k.quad('cloth_plain', a, b, c, d, { tint: check ? [0.17, 0.20, 0.36] : [0.24, 0.28, 0.46] }); }
  k.bbox('cloth_plain', made ? -0.43 : 0.02, 0.110, 0, 0.16, 0.05, 1.0, 0.022, { tint: [0.86, 0.83, 0.74] });
  if (!made) k.at(chain(T(0.30, 0.10, 0.36), RY(24), RZ(6)), () => k.bbox('cloth_plain', 0, 0.028, 0, 0.62, 0.075, 0.42, 0.03, { tint: [0.24, 0.28, 0.46] }));
  k.at(T(-0.70, 0.118, made ? 0 : 0.03), () => { k.bbox('cloth_plain', 0, 0.0, 0, 0.22, 0.09, 0.36, 0.04, { tint: [0.74, 0.62, 0.50] }); if (!made) k.sphere('cloth_plain', 0.0, 0.035, 0, 0.075, 10, { sy: 0.22, tint: [0.60, 0.50, 0.42] }); });
}

// Tinaja de barro. open: sin tapa, con la boca negra y sitio para un niño detrás.
function jar(k, x, z, R, h, open, seed = 1) {
  const r = rng(seed), t = r.r(0.8, 1.05), tint = [0.62 * t, 0.46 * t, 0.36 * t];
  k.lathe('terra', x, 0, z, [[R * 0.62, 0], [R * 0.86, h * 0.14], [R, h * 0.45], [R * 0.93, h * 0.72], [R * 0.66, h * 0.90], [R * 0.64, h * 0.96], [R * 0.74, h], [R * 0.66, h * 1.01], [R * 0.56, h * 0.97]], 22, { tint, both: true });
  k.lathe('dark', x, h * 0.72, z, [[0.001, 0], [R * 0.94, 0.002]], 22);
  k.cyl('rope', x, h * 0.78, z, R * 0.86, R * 0.82, 0.035, 22);
  if (!open) { k.cyl('wood', x, h * 0.99, z, R * 0.80, R * 0.80, 0.045, 18, { tint: [0.7, 0.58, 0.46] }); k.box('wood_dark', x, h + 0.055, z, R * 1.1, 0.03, 0.07); k.sphere('rock', x, h + 0.12, z, 0.085, 9, { sy: 0.55 }); }
  k.solid('muro', x, h / 2, z, R * 1.7, h, R * 1.7);
}

// Máscara colgada de un cordel: óvalo abombado, ojos hundidos y boca. La cara mira a +z.
function mask(k, type) {
  const skin = [[0.74, 0.69, 0.60], [0.70, 0.50, 0.38], [0.72, 0.70, 0.64], [0.55, 0.12, 0.08], [0.58, 0.50, 0.38]][type];
  k.at(S(1, 1.28, 0.55), () => k.sphere('paper', 0, 0, 0, 0.115, 20, { tint: skin }));
  const z = (x, y) => 0.064 * Math.sqrt(Math.max(0.05, 1 - (x / 0.115) ** 2 - (y / 0.147) ** 2)) + 0.002;
  const line = (pts, r, mat, tint) => k.tube(mat, pts.map(([x, y]) => [x, y, z(x, y)]), r, 5, { tint });
  for (const s of [-1, 1]) {
    const e = type === 1 ? [[s * 0.065, 0.030], [s * 0.040, 0.044], [s * 0.018, 0.030]] : [[s * 0.066, 0.024], [s * 0.042, 0.034], [s * 0.018, 0.026]];
    line(e, type === 2 ? 0.0065 : 0.009, 'dark'); line([[s * 0.070, 0.070], [s * 0.038, 0.082 + (type === 3 ? -0.012 * s * s : 0)], [s * 0.014, 0.066]], 0.004, 'paint_black');
  }
  line([[0, 0.022], [0.004 * (type === 4 ? 2 : 0), -0.020], [0, -0.034]], 0.007, 'tile', skin.map((v) => v * 0.9));
  if (type === 1) line([[-0.020, -0.070], [0.012, -0.060], [0.040, -0.078]], 0.012, 'paint_red');
  else if (type === 2) for (const s of [-1, 1]) { line([[s * 0.022, -0.012], [s * 0.075, -0.030]], 0.0025, 'paint_red'); line([[s * 0.022, -0.030], [s * 0.072, -0.056]], 0.0025, 'paint_red'); }
  else line([[-0.034, -0.070], [0, -0.082], [0.034, -0.070]], 0.006, type === 3 ? 'dark' : 'paint_red');
  if (type === 2) for (const s of [-1, 1]) k.tri('tile', [s * 0.030, 0.12, 0.02], [s * 0.115, 0.215, 0.0], [s * 0.100, 0.07, 0.02], { tint: skin });
  if (type === 2) for (const s of [-1, 1]) k.tri('tile', [s * 0.100, 0.07, 0.019], [s * 0.115, 0.215, -0.001], [s * 0.030, 0.12, 0.019], { tint: skin });
  if (type === 3) for (const s of [-1, 1]) k.tube('tile', [[s * 0.06, 0.11, 0.03], [s * 0.09, 0.17, 0.035], [s * 0.085, 0.21, 0.02]], [0.018, 0.010, 0.001], 7, { tint: [0.9, 0.84, 0.66] });
}

// Estantería de gusanos de seda: bandejas de cedazo con hojas de morera y capullos.
function silkRack(k, seed) {
  const r = rng(seed);
  for (const x of [-0.50, 0.50]) for (const z of [-0.33, 0.33]) k.tube('bamboo', [[x, 0, z], [x, 1.22, z]], 0.018, 7, { tint: [0.55, 0.45, 0.30] });
  for (let i = 0; i < 4; i++) { const y = 0.16 + i * 0.32;
    for (const z of [-0.33, 0.33]) k.tube('bamboo', [[-0.52, y - 0.03, z], [0.52, y - 0.03, z]], 0.012, 5, { tint: [0.55, 0.45, 0.30] });
    k.box('rope', 0, y - 0.008, 0, 0.94, 0.012, 0.62, { tint: [0.62, 0.52, 0.34] });
    for (const z of [-0.31, 0.31]) k.box('wood', 0, y + 0.018, z, 0.96, 0.045, 0.018, { tint: [0.8, 0.66, 0.46] }); for (const x of [-0.47, 0.47]) k.box('wood', x, y + 0.017, 0, 0.018, 0.043, 0.60, { tint: [0.8, 0.66, 0.46] });
    for (let n = 0; n < 11; n++) k.at(chain(T(r.r(-0.40, 0.40), y + 0.004 + r() * 0.012, r.r(-0.24, 0.24)), RY(r() * 180)), () => k.quad('leaf_plain', [-0.06, 0, 0], [0, 0.004, 0.035], [0.065, 0, 0], [0, 0.006, -0.035], { tint: [0.45, 0.55, 0.35] }));
    for (let n = 0; n < (i % 2 ? 22 : 12); n++) k.at(chain(T(r.r(-0.42, 0.42), y + 0.022, r.r(-0.26, 0.26)), RY(r() * 180), S(1.7, 1, 1)), () => k.sphere('tile', 0, 0, 0, 0.015, 7, { tint: [0.96, 0.94, 0.84] }));
  }
  k.solid('muro', 0, 0.62, 0, 1.05, 1.24, 0.68);
}

// Biombo de cuatro hojas en zigzag, de papel oscurecido y cerco lacado.
function screen(k) {
  let x = 0, z = 0;
  [24, -30, 28, -22].forEach((a, i) => { const w = 0.34, dx = Math.cos(a * Math.PI / 180) * w, dz = -Math.sin(a * Math.PI / 180) * w; k.at(chain(T(x + dx / 2, 0, z + dz / 2), RY(a)), () => {
    k.box('paper', 0, 0.70, 0, w - 0.03, 1.24, 0.016, { tint: [0.64, 0.54, 0.36] });
    for (const e of [-1, 1]) k.box('paint_black', e * (w / 2 - 0.012), 0.69, 0, 0.022, 1.36, 0.028); for (const y of [0.05, 0.38, 1.34]) k.box('paint_black', 0, y, 0, w - 0.02, 0.022, 0.026);
    for (const s of [1, -1]) { k.tube('bark', [[-0.10, 0.44, s * 0.010], [-0.02 + i * 0.01, 0.70, s * 0.010], [0.05, 0.92 + (i % 2) * 0.1, s * 0.010]], [0.007, 0.004, 0.001], 4, { tint: [0.35, 0.28, 0.22] }); for (let q = 0; q < 3; q++) k.sphere('paint_red', -0.05 + q * 0.06, 0.74 + q * 0.09, s * 0.011, 0.011, 6, { sy: 1 }); }
  }); x += dx; z += dz; });
  k.solid('muro', x / 2, 0.70, z / 2, x, 1.36, 0.16);
}

// Daikon colgado de dos en dos por las hojas.
const daikon = (k, x, y, z, r) => { for (const e of [-1, 1]) k.at(chain(T(x + e * 0.045, y, z), RZ(e * r.r(3, 9)), RX(r.r(-6, 6))), () => { const l = r.r(0.28, 0.40); k.lathe('paper', 0, -0.14 - l, 0, [[0.002, 0], [0.014, 0.05], [0.032, l * 0.5], [0.040, l * 0.86], [0.030, l], [0.010, l + 0.02]], 10, { tint: [0.98, 0.94, 0.80] }); for (let i = 0; i < 4; i++) k.tube('leaf_plain', [[0, -0.14, 0], [Math.cos(i * 1.7) * 0.02, -0.06, Math.sin(i * 1.7) * 0.02], [e * -0.035, 0.015, 0]], [0.008, 0.005, 0.003], 4, { tint: [0.7, 0.66, 0.30] }); }); };

// Contraventana cerrada por fuera: tablas verticales con juntas, travesaños, dos tablas en aspa y clavos.
function amado(k, x0, x1, seed) {
  const r = rng(seed), n = Math.round((x1 - x0) / 0.20), w = (x1 - x0) / n, y0 = FL - 0.02, y1 = FL + 1.87, z = Z + 0.085;
  for (let i = 0; i < n; i++) { const t = r.r(0.70, 1.02); k.box('wood_grey', x0 + (i + 0.5) * w, (y0 + y1) / 2, z, w - 0.014, y1 - y0, 0.026, { grain: 'y', tint: [t, t * 0.94, t * 0.84] }); }
  for (let i = 2; i < n; i += 3) k.quad('moon_slit', [x0 + i * w + 0.005, FL + 0.25, z - 0.004], [x0 + i * w - 0.005, FL + 0.25, z - 0.004], [x0 + i * w - 0.005, FL + 0.25 + r.r(0.5, 1.4), z - 0.004], [x0 + i * w + 0.005, FL + 0.25 + r.r(0.5, 1.4), z - 0.004]);
  for (const y of [FL + 0.14, FL + 1.70]) k.bbox('wood_dark', (x0 + x1) / 2, y, z + 0.028, x1 - x0 - 0.02, 0.085, 0.03, 0.006);
  const len = Math.hypot(x1 - x0, 1.05), a = Math.atan2(1.05, x1 - x0) * 57.2958;
  for (const [s, dz] of [[1, 0.024], [-1, 0.044]]) k.bbox('wood', (x0 + x1) / 2 + r.r(-0.04, 0.04), FL + 0.94 + r.r(-0.05, 0.05), z + dz, len * 0.96, 0.12, 0.024, 0.005, { rz: s * a, tint: [0.66, 0.56, 0.44] });
  for (const x of [x0 + 0.08, x1 - 0.08, (x0 + x1) / 2]) for (const y of [FL + 0.14, FL + 1.70]) k.sphere('rust', x, y, z + 0.048, 0.013, 6);
}
// Shoji interior medio corrido delante de la contraventana. No brilla: dentro no hay sol.
function innerShoji(k, x0, x1) {
  const z = Z - 0.105, y0 = FL + 0.02, y1 = FL + 1.83, w = x1 - x0;
  k.box('paper', (x0 + x1) / 2, (y0 + y1) / 2, z, w, y1 - y0, 0.008, { tint: [0.74, 0.68, 0.54] });
  for (let i = 0; i <= 3; i++) k.box('wood_dark', lerp(x0 + 0.015, x1 - 0.015, i / 3), (y0 + y1) / 2, z - 0.010, i % 3 ? 0.016 : 0.032, y1 - y0, 0.016);
  for (let i = 0; i <= 5; i++) k.box('wood_dark', (x0 + x1) / 2, lerp(y0 + 0.015, y1 - 0.015, i / 5), z - 0.011, w, i % 5 ? 0.016 : 0.034, 0.014);
}

// ---------------------------------------------------------------- Tejado de paja
function thatchRoof(k) {
  const r = rng(1908), N = 7;
  for (const s of [1, -1]) k.at(RY(s > 0 ? 0 : 180), () => {
    for (let i = 0; i < N; i++) {
      const z0 = lerp(ZE, 0, i / N), z1 = lerp(ZE, 0, (i + 1) / N), y0 = roofTop(z0) + (i ? 0.075 : 0.04), y1 = roofTop(z1);
      let x = -XE; while (x < XE - 0.01) { const nx = Math.min(XE, x + r.r(1.4, 2.6)), t = r.r(0.84, 1.10) * (1 - i * 0.012), d0 = r.r(-0.025, 0.025);
        k.quad('thatch', [x, y0 + d0, z0], [nx, y0 + d0, z0], [nx, y1, z1], [x, y1, z1], { tess: 0.7, tint: [t, t * 0.97, t * 0.94], uo: [x, i * 0.41] });
        if (i) k.quad('thatch', [x, y0 - 0.085, z0 + 0.004], [nx, y0 - 0.085, z0 + 0.004], [nx, y0 + d0, z0], [x, y0 + d0, z0], { tint: [t * 0.46, t * 0.40, t * 0.34], uo: [x, i * 0.7] });
        x = nx; }
    }
    // Canto del alero: las puntas cortadas, más claras arriba, y un haz que lo cose.
    k.quad('thatch', [-XE, under(ZE - 0.15), ZE - 0.15], [XE, under(ZE - 0.15), ZE - 0.15], [XE, YE + 0.04, ZE], [-XE, YE + 0.04, ZE], { tint: [0.82, 0.68, 0.48], tess: 0.8, us: 2.4 });
    k.tube('thatch', [[-XE, under(ZE - 0.16) + 0.04, ZE - 0.17], [XE, under(ZE - 0.16) + 0.04, ZE - 0.17]], 0.055, 7, { tint: [0.55, 0.44, 0.32] });
    for (let x = -XE + 0.05; x < XE; x += 0.105) k.tube('rope', [[x, under(ZE - 0.12) + 0.08, ZE - 0.12], [x + r.r(-0.03, 0.03), under(ZE) - r.r(-0.02, 0.07), ZE + r.r(-0.02, 0.03)]], [0.014, 0.004], 3, { tint: [0.95, 0.80, 0.52] });
    // Cara inferior ahumada, con cabios de bambú y correas.
    k.quad('thatch', [XE, under(ZE - 0.15), ZE - 0.15], [-XE, under(ZE - 0.15), ZE - 0.15], [-XE, under(0), 0], [XE, under(0), 0], { tess: 1.2, tint: [0.36, 0.28, 0.22] });
    for (let x = -XE + 0.3; x < XE; x += 0.62) k.tube('bamboo', [[x, under(ZE - 0.2) - 0.015, ZE - 0.2], [x + r.r(-0.04, 0.04), under(0) - 0.02, 0]], 0.032, 6, { tint: [0.46, 0.33, 0.20] });
    for (const z of [4.6, 2.9, 1.3]) k.tube('bark', [[-XE + 0.1, under(z) - 0.07, z], [XE - 0.1, under(z) - 0.07, z]], 0.055, 8, { tint: [0.6, 0.46, 0.34] });
    // Costados del faldón y la punta del alero
    for (const e of [-1, 1]) { const t = [[e * XE, under(ZE - 0.15), ZE - 0.15], [e * XE, YE + 0.04, ZE], [e * XE, roofTop(ZE - 0.15) + 0.06, ZE - 0.15]]; for (const s of [t, [...t].reverse()]) k.tri('thatch', ...s, { tint: [0.62, 0.50, 0.36] }); }
    for (let i = 0; i < 8; i++) { const z0 = lerp(ZE - 0.15, 0, i / 8), z1 = lerp(ZE - 0.15, 0, (i + 1) / 8); for (const e of [-1, 1]) { const q = [[e * XE, under(z0), z0], [e * XE, under(z1), z1], [e * XE, roofTop(z1) + 0.04, z1], [e * XE, roofTop(z0) + 0.06, z0]]; for (const s of [q, [...q].reverse()]) k.quad('thatch', ...s, { tint: [0.62, 0.50, 0.36] }); } }
  });
  // Cumbrera: lomo de paja atado, tablas y parejas de cañas cruzadas.
  k.tube('thatch', [[-XE - 0.08, RIDGE + 0.02, 0], [XE + 0.08, RIDGE + 0.02, 0]], 0.34, 12, { tint: [0.58, 0.50, 0.40] });
  for (const e of [-1, 1]) k.box('wood_dark', 0, RIDGE + 0.28, e * 0.16, XE * 2, 0.04, 0.20, { rx: e * 32 });
  for (let x = -XE + 0.55; x < XE; x += 1.23) { for (const e of [-1, 1]) k.tube('bamboo', [[x, RIDGE - 0.50, e * 0.66], [x + 0.03 * e, RIDGE + 0.72, -e * 0.30]], 0.042, 7, { tint: [0.55, 0.46, 0.30] }); k.tube('rope', [[x - 0.02, RIDGE + 0.28, -0.08], [x + 0.02, RIDGE + 0.44, 0], [x - 0.02, RIDGE + 0.28, 0.08]], 0.02, 5); }
}

// Hastial de tablas por encima de y0, con un hueco opcional [z0,z1,y0,y1]. side: -1 o 1.
function gable(k, side, y0, hole) {
  const x = side * (X - 0.01), half = (y) => Math.max(0.005, Math.min(Z + 0.07, ZE - (y + TH + 0.06 - YE) / SL)), top = under(0), r = rng(40 + side);
  const cuts = [...new Set([y0, ...(hole ? [hole[2], hole[3]] : []), under(Z), top])].sort((a, b) => a - b).filter((y) => y >= y0);
  for (let j = 0; j + 1 < cuts.length; j++) {
    const ya = cuts[j], yb = cuts[j + 1], wa = half(ya), wb = half(yb), inHole = hole && ya >= hole[2] - 1e-3 && yb <= hole[3] + 1e-3;
    const parts = inHole ? [[-1, hole[0]], [hole[1], 1]] : [[-1, 1]];
    for (const [a, b] of parts) { const za0 = a === -1 ? -wa : a, za1 = b === 1 ? wa : b, zb0 = a === -1 ? -wb : a, zb1 = b === 1 ? wb : b;
      for (const [face, off] of [[side, 0.05 * side], [-side, -0.05 * side]]) { const q = [[x + off, ya, za0], [x + off, ya, za1], [x + off, yb, zb1], [x + off, yb, zb0]]; if (face > 0) q.reverse(); k.quad('wood', ...q, { tess: 0.8, tint: [0.46 + side * 0.01, 0.36, 0.28], swap: true }); }
    }
  }
  for (let z = -Z + 0.2; z < Z; z += 0.34) { if (hole && z > hole[0] - 0.08 && z < hole[1] + 0.08) continue; const yt = Math.min(top, under(z) - 0.06); if (yt > y0 + 0.2) k.box('wood_dark', x + side * 0.064, (y0 + yt) / 2, z, 0.028, yt - y0, 0.045, { tint: [0.9 + r() * 0.2, 0.9, 0.85] }); }
  k.box('wood_dark', x + side * 0.075, under(Z) + 0.02, 0, 0.06, 0.13, 2 * half(under(Z)) - 0.1);
}

// ---------------------------------------------------------------- La casa
export function farm(k, { posts = [] } = {}) {
  k.at(HOUSE, () => { shell(k); floors(k); partitions(k); stairs(k); atticSpace(k); domaRoom(k); hearthRoom(k); zashikiRoom(k); storeRoom(k); crawlSpace(k); porch(k); yard(k); });
  mist(k);
  FARMHOUSE.scarecrows.length = 0;
  // Espantapájaros de la noche: un poste de la cuerda por cada punto, alternando lados, un paso por fuera.
  [[122, 1], [150, -1], [188, 1], [208, -1], [236, 1]].forEach(([s, side]) => {
    const post = posts.filter((p) => p[5] === side).reduce((a, p) => (!a || Math.abs(p[4] - s) < Math.abs(a[4] - s) ? p : a), null);
    if (!post) return;
    const road = L.along(post[4]), dx = post[0] - road[0], dz = post[2] - road[2], l = Math.hypot(dx, dz) || 1;
    FARMHOUSE.scarecrows.push({ p: [post[0] + dx / l * 0.42, post[1], post[2] + dz / l * 0.42].map((v) => +v.toFixed(2)), ry: +(Math.atan2(-dx, -dz) * 57.2958).toFixed(1), s: +post[4].toFixed(1) });
  });
}

function shell(k) {
  const win = (s0, w, y0, h, o = {}) => ({ s0, s1: s0 + w, y0, y1: y0 + h, door: false, bars: Math.round(w / 0.16), ...o });
  // Fachada sobre la tarima (debajo queda abierto al engawa) y frente del doma
  wall(k, [-X, Z], [DX, Z], FL - 0.06, under(Z), 0.14, [[-5.9, -4.4], [-3.9, -2.4], [-1.2, 0.4], [0.8, 2.3]].map(([a, b]) => ({ s0: a + X, s1: b + X, y0: FL, y1: FL + 1.85 })));
  wall(k, [DX, Z], [X, Z], 0, under(Z), 0.14, [{ s0: 3.66 - DX, s1: 5.64 - DX, y0: 0, y1: 2.32 }]);
  [[-5.9, -4.4], [-3.9, -2.4], [-1.2, 0.4], [0.8, 2.3]].forEach(([a, b], i) => { amado(k, a, b, 70 + i); innerShoji(k, i % 2 ? a + 0.02 : (a + b) / 2 + 0.06, i % 2 ? (a + b) / 2 - 0.06 : b - 0.02); k.solid('muro', (a + b) / 2, FL + 0.93, Z + 0.03, b - a, 1.86, 0.12); });
  // Testero, costado ciego y costado del doma, con sus ventanucos enrejados
  wall(k, [X, -Z], [-X, -Z], 0, under(Z), 0.14);
  wall(k, [-X, -Z], [-X, Z], 0, AT + 0.50, 0.14, [win(Z + 2.05, 0.9, FL + 1.35, 0.5)]);
  wall(k, [X, Z], [X, -Z], 0, under(Z), 0.14, [win(Z + 0.2, 1.3, 1.6, 0.7), win(Z - 2.6, 0.6, 1.9, 0.5)]);
  for (const [a, b] of [[[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]], [[X, Z], [X, -Z]]]) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx) * 57.2958;
    k.at(chain(T(a[0], 0, a[1]), RY(ry)), () => { const r = rng(l * 10 | 0); for (let s = 0.11; s < l; s += 0.22) { const t = r.r(0.75, 1.05); k.box('wood', s, 0.62, 0.090, 0.212, 1.16, 0.024, { grain: 'y', tint: [0.46 * t, 0.36 * t, 0.28 * t] }); } for (const y of [0.12, 1.22]) k.box('wood_dark', l / 2, y, 0.115, l, 0.09, 0.03); for (let s = 0; s <= l + 0.01; s += l / Math.round(l / 2.2)) k.box('wood_dark', s, under(Z) / 2, 0.086, 0.15, under(Z), 0.05); for (const y of [2.55, under(Z) - 0.09]) k.box('wood_dark', l / 2, y, 0.094, l, 0.11, 0.036); });
  }
  for (const x of [-X, -4.15, -2.15, 0.6, DX, 3.55, 5.76, X]) { k.box('wood_dark', x, (FL + under(Z)) / 2, Z + 0.075, 0.15, under(Z) - FL, 0.07, { grain: 'y' }); if (x >= DX) k.box('wood_dark', x, FL / 2, Z + 0.075, 0.15, FL, 0.07); k.box('stone', x, 0.04, Z + 0.10, 0.34, 0.14, 0.30); }
  for (const y of [FL + 1.93, under(Z) - 0.10]) k.box('wood_dark', 0, y, Z + 0.088, 2 * X, 0.14, 0.05);
  gable(k, -1, AT + 0.50, [-0.40, 0.40, AT + 0.56, AT + 1.20]); gable(k, 1, under(Z), null);
  // Ventanuco del hastial: cerco, dos barrotes y el tablero levantado por fuera
  k.at(T(-X, 0, 0), () => { for (const z of [-0.43, 0.43]) k.box('wood_dark', 0, AT + 0.88, z, 0.18, 0.72, 0.07); for (const y of [AT + 0.545, AT + 1.225]) k.box('wood_dark', 0, y, 0, 0.18, 0.07, 0.93); for (const z of [-0.135, 0.135]) k.box('wood_dark', -0.04, AT + 0.88, z, 0.024, 0.66, 0.024); k.box('wood_grey', -0.34, AT + 1.40, 0, 0.62, 0.028, 0.96, { rz: 28 }); for (const z of [-0.36, 0.36]) k.tube('wood', [[-0.08, AT + 0.62, z], [-0.56, AT + 1.25, z]], 0.012, 5); });
  k.solid('muro', -X, AT + 1.0, 0, 0.12, 1.2, 5.6);
  // Respiradero del humo en el hastial del doma y el hilo que sale
  k.at(T(X + 0.06, under(0) - 1.35, 0), () => { k.box('dark', 0.0, 0.38, 0, 0.04, 0.60, 0.92); for (let i = 0; i < 6; i++) k.box('wood_dark', 0.06, 0.12 + i * 0.105, 0, 0.11, 0.022, 1.0, { rz: -34 }); for (const z of [-0.50, 0.50]) k.box('wood_dark', 0.06, 0.38, z, 0.13, 0.70, 0.07); k.box('wood_grey', 0.22, 0.78, 0, 0.52, 0.035, 1.18, { rz: -18 }); });
  for (const a of [0, 70, 130]) k.at(chain(T(X + 0.95, under(0) - 0.75, 0), RY(a), RZ(-9)), () => k.quad('steam', [-0.32, 0, 0], [0.32, 0, 0], [0.48, 3.3, 0], [-0.16, 3.3, 0], { unit: true }));
  thatchRoof(k);
}

function floors(k) {
  const hatch = [HATCH.x - HATCH.h, HATCH.x + HATCH.h, HATCH.z - HATCH.h, HATCH.z + HATCH.h], irori = [IRORI.x - IRORI.h, IRORI.x + IRORI.h, IRORI.z - IRORI.h, IRORI.z + IRORI.h];
  // Suelo de tierra: apisonado claro en el doma, polvo oscuro bajo la tarima
  k.box('soil', (DX + X) / 2, -0.04, 0, X - DX, 0.11, 2 * Z, { tess: 0.8, tint: [1.15, 1.0, 0.82] });
  k.box('soil', (DX - X) / 2, -0.045, (5.3 - Z) / 2, DX + X, 0.11, 5.3 + Z, { tess: 0.9, tint: [0.52, 0.46, 0.40] });
  // Hogar y sala de la escalera: tarima pulida por los pies
  planks(k, 'wood', -1.85, DX, -0.6, Z - 0.07, FL, { along: 'x', holes: [irori], seed: 3, tint: [0.46, 0.46, 0.43] });
  planks(k, 'wood', -2.55, DX, -Z + 0.07, -0.6, FL, { along: 'x', seed: 4, tint: [0.43, 0.43, 0.41] });
  // Sobre el gateo las juntas son rendijas de verdad
  planks(k, 'wood', -3.6, -1.95, -0.6, Z - 0.07, FL, { along: 'z', gap: 0.022, w: 0.235, seed: 5, tint: [0.52, 0.48, 0.41] });
  planks(k, 'wood', -X + 0.07, -2.6, -Z + 0.07, -0.6, FL, { along: 'z', gap: 0.020, w: 0.245, holes: [hatch], seed: 6, tint: [0.48, 0.46, 0.41] });
  // Zashiki: seis esteras con su ribete sobre el entablado
  k.box('wood_dark', (-X - 3.6) / 2, FL - 0.048, (Z - 0.6) / 2, X - 3.6, 0.036, Z + 0.6, { tint: [0.6, 0.55, 0.5] });
  const mw = (X - 0.07 - 3.6) / 2, md = (Z - 0.07 + 0.6) / 3, r = rng(21);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = -X + 0.07 + mw * (i + 0.5), z = -0.6 + md * (j + 0.5), t = r.r(0.52, 0.66);
    k.box('tatami', x, FL - 0.016, z, mw - 0.008, 0.032, md - 0.008, { tint: [t, t * 0.98, t * 0.86] });
    for (const e of [-1, 1]) k.box('cloth_plain', x, FL - 0.008, z + e * (md / 2 - 0.028), mw - 0.012, 0.034, 0.045, { tint: [0.10, 0.11, 0.17] }); }
  k.box('wood_dark', -3.6, FL - 0.015, (Z - 0.6) / 2, 0.07, 0.054, Z + 0.52);
  // Colisión de la tarima, con el hueco de la trampilla
  slab(k, 'madera_hueca', -1.9, DX, -0.6, Z, FL); slab(k, 'madera_hueca', -3.6, -1.9, -0.6, Z, FL); slab(k, 'madera_hueca', -X, -3.6, -0.6, Z, FL);
  slab(k, 'madera_hueca', -X, hatch[0], -Z, -0.6, FL); slab(k, 'madera_hueca', hatch[1], DX, -Z, -0.6, FL); slab(k, 'madera_hueca', hatch[0], hatch[1], -Z, hatch[2], FL); slab(k, 'madera_hueca', hatch[0], hatch[1], hatch[3], -0.6, FL);
  for (const [x, z, sx, sz] of [[HATCH.x, hatch[2] - 0.035, 0.98, 0.07], [HATCH.x, hatch[3] + 0.035, 0.98, 0.07], [hatch[0] - 0.035, HATCH.z, 0.07, 0.84], [hatch[1] + 0.035, HATCH.z, 0.07, 0.84]]) k.box('wood_dark', x, FL - 0.017, z, sx, 0.058, sz);
  // Canto de la tarima hacia el doma (agari-kamachi) y cierre del hueco
  k.bbox('wood_dark', DX + 0.02, FL - 0.073, 0, 0.13, 0.17, 2 * Z - 0.1, 0.02, { tint: [1.2, 0.95, 0.72] });
  for (let z = -Z + 0.24; z < Z - 0.1; z += 0.46) { k.box('wood', DX + 0.025, (FL - 0.17) / 2 + 0.02, z, 0.04, FL - 0.22, 0.44, { tint: [0.42, 0.33, 0.25] }); k.box('wood_dark', DX + 0.052, (FL - 0.17) / 2 + 0.02, z + 0.23, 0.03, FL - 0.18, 0.04); }
  k.solid('muro', DX - 0.03, 0.40, 0, 0.06, 0.80, 2 * Z);
  // Escalones del doma: dos frente al hogar y dos frente a la puerta de atrás
  for (const [z0, z1] of [[0.9, 2.9], [-2.55, -1.25]]) {
    for (const [x0, w, h] of [[DX + 0.07, 0.42, 0.58], [DX + 0.49, 0.44, 0.30]]) { k.bbox('wood', x0 + w / 2, h - 0.035, (z0 + z1) / 2, w, 0.07, z1 - z0, 0.012, { tint: [0.62, 0.50, 0.38] }); for (const z of [z0 + 0.09, z1 - 0.09]) k.box('wood_dark', x0 + w / 2, (h - 0.07) / 2, z, w - 0.08, h - 0.07, 0.07); }
    k.solidQuad('madera_hueca', [DX + 1.15, 0, z0], [DX, FL, z0], [DX, FL, z1], [DX + 1.15, 0, z1]);
  }
}

function partitions(k) {
  const dark = [0.62, 0.52, 0.40], y0 = FL - 0.06, door = FL + 2.12;
  const hole = (s0, s1) => ({ s0, s1, y0: FL, y1: door });
  wall(k, [-X + 0.07, -0.6], [DX, -0.6], y0, CE - 0.02, 0.09, [hole(X - 0.07 - 5.6, X - 0.07 - 4.5), hole(X - 0.07 + 0.85, X - 0.07 + 2.15)], dark);
  wall(k, [-1.9, -0.6], [-1.9, Z - 0.07], y0, CE - 0.02, 0.09, [hole(1.6, 3.25)], dark);
  wall(k, [-2.6, -Z + 0.07], [-2.6, -0.6], y0, CE - 0.02, 0.09, [hole(Z - 0.07 - 2.2, Z - 0.07 - 0.95)], dark);
  // Entre la tarima y el doma: tabiques a los lados de los pasos, con el frente del hogar abierto
  wall(k, [DX, -Z + 0.07], [DX, -2.55], 0, CE - 0.02, 0.10, [], dark); wall(k, [DX, -1.25], [DX, 0.35], y0, CE - 0.02, 0.10, [], dark); wall(k, [DX, 3.75], [DX, Z - 0.07], y0, CE - 0.02, 0.10, [], dark);
  k.box('wood_dark', DX, door + 0.09, 2.05, 0.14, 0.18, 3.4); k.box('wood_dark', DX, door + 0.09, -1.9, 0.14, 0.18, 1.3);
  for (let z = 0.55; z < 3.7; z += 0.16) k.box('wood_dark', DX, (door + 0.18 + CE) / 2, z, 0.04, CE - door - 0.18, 0.045);
  // Daikokubashira: el pilar negro que sostiene la casa
  k.bbox('wood_dark', DX - 0.02, AT / 2, 0.42, 0.28, AT, 0.28, 0.03, { tint: [0.72, 0.55, 0.42], grain: 'y' }); k.solid('muro', DX - 0.02, 1.7, 0.42, 0.28, 3.4, 0.28);
  // Fusuma corridas junto a cada vano
  const fusuma = (x, z, ry) => k.at(chain(T(x, FL, z), RY(ry)), () => { k.box('paper', 0, 1.05, 0, 0.86, 2.06, 0.022, { tint: [0.62, 0.54, 0.38] }); for (const e of [-1, 1]) k.box('paint_black', e * 0.43, 1.05, 0, 0.032, 2.09, 0.034); for (const y of [0.018, 2.085]) k.box('paint_black', 0, y, 0, 0.89, 0.032, 0.034); k.lathe('steel_dark', 0.33 * (ry ? 1 : -1), 1.0, 0.0125, [[0.001, 0], [0.035, 0.001]], 12); k.sphere('paint_black', -0.30, 0.95, 0.012, 0.032, 10, { sy: 1 }); for (const s of [1, -1]) for (let i = 0; i < 7; i++) k.tube('bark', [[-0.30 + i * 0.05, 0.05, s * 0.0125], [-0.26 + i * 0.07, 0.35 + (i * 7 % 5) * 0.11, s * 0.0125]], [0.005, 0.001], 3, { tint: [0.4, 0.36, 0.22] }); });
  fusuma(-1.835, 3.05, 90); fusuma(-3.9, -0.535, 0.01); fusuma(-0.05, -0.665, 0.01); fusuma(-2.665, -2.75, 90);
  // Dinteles y vigas vistas del techo
  for (const z of [-2.3, 0.9, 2.9]) k.bbox('wood_dark', (DX - X) / 2, CE - 0.085, z, DX + X - 0.1, 0.17, 0.16, 0.02, { tint: [0.9, 0.75, 0.6] });
  k.bbox('wood_dark', 4.6, CE - 0.10, -0.9, 4.2, 0.22, 0.20, 0.03, { tint: [0.8, 0.66, 0.5] }); k.tube('bark', [[DX, CE + 0.20, 1.5], [4.4, CE + 0.40, 1.6], [X, CE + 0.22, 1.4]], [0.17, 0.20, 0.16], 10, { tint: [0.5, 0.38, 0.28] });
}

function stairs(k) {
  const { x0, run, n, z0, z1, rise } = STAIR, zc = (z0 + z1) / 2, d = z1 - z0, r = rng(55);
  for (let i = 1; i <= n; i++) {
    const x = x0 - run * (i - 0.5), top = FL + i * rise, h = top - FL, t = r.r(0.9, 1.1);
    k.bbox('wood_dark', x, FL + (h - 0.035) / 2, zc, run - 0.004, h - 0.035, d - 0.02, 0.006, { tint: [1.05 * t, 0.76 * t, 0.56 * t] });
    k.bbox('wood', x + 0.012, top - 0.019, zc, run + 0.022, 0.038, d + 0.02, 0.008, { tint: [0.60, 0.46, 0.34] });
    const rows = Math.max(1, Math.round(h / 0.36)), dh = (h - 0.05) / rows;
    for (let j = 0; j < rows; j++) for (const [zf, s] of [[z1 - 0.01, 1]]) { const y = FL + 0.02 + dh * (j + 0.5); k.bbox('wood', x, y, zf + s * 0.006, run - 0.05, dh - 0.03, 0.016, 0.004, { tint: [0.74 * t, 0.50 * t, 0.34 * t] }); k.tube('steel_dark', [[x - 0.045, y + 0.012, zf + 0.018], [x - 0.04, y - 0.022, zf + 0.030], [x + 0.04, y - 0.022, zf + 0.030], [x + 0.045, y + 0.012, zf + 0.018]], 0.006, 5); k.box('steel_dark', x, y + 0.03, zf + 0.017, 0.026, 0.034, 0.005); }
    k.solid('muro', x, FL + (h - 0.14) / 2, zc, run, Math.max(0.05, h - 0.14), d);
  }
  // La pendiente mira arriba y desemboca a ras del desván, antes del canto de la losa.
  const foot = x0 + run, landing = x0 - run * n;
  k.solidQuad('madera_hueca', [foot, FL, z0], [landing, AT, z0], [landing, AT, z1], [foot, FL, z1]);
}

function atticSpace(k) {
  planks(k, 'wood', -X + 0.07, DX, -Z + 0.07, Z - 0.07, AT, { along: 'x', w: 0.27, gap: 0.010, holes: [HOLE], seed: 11, tint: [0.40, 0.35, 0.28], th: 0.05 });
  const [hx0, hx1, hz0, hz1] = HOLE;
  slab(k, 'madera_hueca', -X, hx0, -Z, Z, AT); slab(k, 'madera_hueca', hx1, DX, -Z, Z, AT); slab(k, 'madera_hueca', hx0, hx1, -Z, hz0, AT); slab(k, 'madera_hueca', hx0, hx1, hz1, Z, AT);
  // Vigas maestras bajo las tablas
  for (let x = -6.1; x < DX; x += 1.75) for (const [a, b] of x > hx0 && x < hx1 ? [[-Z, hz0 - 0.06], [hz1 + 0.06, Z]] : [[-Z, Z]]) k.box('wood_dark', x, AT - 0.115, (a + b) / 2, 0.14, 0.13, b - a, { tint: [0.8, 0.66, 0.52] });
  // Antepechos: alrededor de la escalera y asomado al doma
  const rail = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx) * 57.2958; k.at(chain(T(a[0], AT, a[1]), RY(ry)), () => { for (let s = 0; s <= l + 0.01; s += l / Math.ceil(l / 0.8)) k.bbox('wood_dark', s, 0.24, 0, 0.07, 0.50, 0.07, 0.01); for (const y of [0.22, 0.45]) k.bbox('wood', l / 2, y, 0, l, 0.045, 0.05, 0.01, { tint: [0.5, 0.38, 0.28] }); k.solid('muro', l / 2, 0.45, 0, l, 0.90, 0.06); }); };
  rail([hx0 + 0.04, hz0 - 0.03], [hx1 + 0.04, hz0 - 0.03]); rail([hx0 + 0.04, hz1 + 0.04], [hx1 + 0.04, hz1 + 0.04]); rail([hx1 + 0.04, hz0 - 0.03], [hx1 + 0.04, hz1 + 0.04]); rail([DX - 0.06, -3.7], [DX - 0.06, 3.7]);
  // La paja por dentro también para el cuerpo
  for (const s of [1, -1]) { const a = [-X, under(Z) - 0.04, s * Z], b = [DX, under(Z) - 0.04, s * Z], c = [DX, under(0), 0], d = [-X, under(0), 0]; if (s > 0) k.solidQuad('muro', b, a, d, c); else k.solidQuad('muro', a, b, c, d); }
  // Vigas atirantadas: un adulto tiene que agacharse, un niño pasa de pie
  for (const x of [-4.95, -3.0, 0.2, 2.05]) { const half = 3.30; k.tube('bark', [[x, AT + 1.47, -half - 0.35], [x + 0.03, AT + 1.50, 0], [x, AT + 1.47, half + 0.35]], [0.085, 0.11, 0.09], 10, { tint: [0.55, 0.42, 0.30] }); k.solid('muro', x, AT + 1.47, 0, 0.18, 0.22, 2 * half); k.tube('wood_dark', [[x, AT + 1.5, 0], [x, under(0), 0]], 0.07, 8); for (const s of [-1, 1]) k.tube('rope', [[x - 0.10, AT + 1.55, s * 2.4], [x, AT + 1.39, s * 2.4], [x + 0.10, AT + 1.55, s * 2.4]], 0.014, 5); }
  // Las máscaras, colgadas en fila de la segunda viga, mirando a quien sube
  [[-1.35, 0], [-0.72, 2], [-0.08, 3], [0.62, 1], [1.28, 4], [1.90, 0]].forEach(([z, type], i) => { const y = AT + [0.98, 1.03, 0.94, 1.06, 0.97, 1.01][i]; k.tube('rope', [[-3.0, AT + 1.40, z], [-2.93, y + 0.13, z]], 0.004, 4); k.at(chain(T(-2.92, y, z), RY(90 + [5, -8, 3, -4, 9, -12][i]), RZ([3, -5, 2, 6, -3, 8][i])), () => mask(k, type)); });
  // Gusanos de seda junto al faldón sur y bandejas sueltas
  for (const [x, z, s] of [[-5.35, 2.75, 5], [-4.22, 2.75, 9]]) k.at(T(x, AT, z), () => silkRack(k, s));
  for (const [x, z, y, a] of [[-1.2, 3.0, 0, 0], [-1.15, 3.05, 0.07, 30], [1.1, 2.75, 0, 0]]) k.at(chain(T(x, AT + y, z), RY(a)), () => C.zaru(k, 0.30));
  // Paja en haces bajo los faldones, esteras enrolladas y un rincón de cosas de niño
  const r = rng(91);
  for (const [x, z, a] of [[-6.1, -3.35, 8], [-5.1, -3.5, -6], [-4.0, -3.3, 14], [0.9, 3.45, 2], [1.7, 3.2, -18], [-6.1, 3.4, 30], [-3.1, -3.45, 90]]) k.at(chain(T(x, AT, z), RY(a)), () => { for (let i = 0; i < 42; i++) { const ox = r.r(-0.06, 0.06), a0 = r.r(0, 6.28), R = r() * 0.115, y = 0.125 + Math.sin(a0) * R; k.tube('rope', [[-0.48 + ox, y + r.r(-0.03, 0.03), Math.cos(a0) * R * 1.4], [0, 0.13 + Math.sin(a0) * R * 0.6, Math.cos(a0) * R * 0.7], [0.50 + ox, y + r.r(-0.04, 0.04), Math.cos(a0) * R * 1.5]], [0.006, 0.008, 0.003], 4, { tint: [1.0, 0.84, 0.52] }); } k.tube('rope', [[0, 0.02, -0.10], [0, 0.22, 0], [0, 0.02, 0.10]], 0.016, 6, { tint: [0.6, 0.5, 0.34] }); k.tube('tatami', [[-0.44, 0.095, 0], [0.46, 0.095, 0]], 0.108, 10, { tint: [0.58, 0.48, 0.28] }); });
  for (const [x, z] of [[1.9, -1.6], [2.05, -1.4], [1.85, -1.25]]) k.cyl('tatami', x, AT, z, 0.10, 0.10, 0.92, 12, { tint: [0.62, 0.56, 0.38] });
  k.at(chain(T(-0.7, AT, -1.7), RY(12)), () => { C.woodCrate(k, { w: 0.62, d: 0.40, h: 0.28 }); k.bbox('wood', 0, 0.28, 0, 0.63, 0.025, 0.41, 0.005, { tint: [0.5, 0.40, 0.28] }); }); k.at(T(-0.82, AT + 0.29, -1.72), () => C.daruma(k, 0.07)); k.at(chain(T(-0.55, AT + 0.29, -1.66), RY(-30)), () => C.kokeshi(k, 0.12));
  k.at(chain(T(1.0, AT, -0.8), RY(-24)), () => C.tansu(k, { w: 0.82, h: 0.62, rows: 3 })); k.solid('muro', 1.0, AT + 0.31, -0.8, 0.85, 0.62, 0.55);
  // Vela sobre un cajón junto al ventanuco
  k.at(T(-6.25, AT, -0.85), () => { k.bbox('wood', 0, 0.14, 0, 0.44, 0.28, 0.34, 0.012, { tint: [0.46, 0.36, 0.26] }); for (const y of [0.05, 0.23]) k.box('wood_dark', 0, y, 0, 0.455, 0.03, 0.355); k.lathe('terra', 0, 0.274, 0, [[0.001, 0.006], [0.060, 0], [0.085, 0.026], [0.074, 0.028], [0.050, 0.012], [0.001, 0.012]], 16, { tint: [0.6, 0.5, 0.4] }); k.cyl('paper', 0, 0.278, 0, 0.022, 0.019, 0.13, 10, { tint: [1.0, 0.92, 0.72] }); k.lathe('glow_warm', 0, 0.412, 0, [[0.001, 0], [0.011, 0.013], [0.007, 0.030], [0.001, 0.052]], 8); k.solid('muro', 0, 0.16, 0, 0.46, 0.32, 0.36); });
  k.light(-6.2, AT + 0.55, -0.82, LAMP, 0.75, 3.8, { always: true });
  // Clavos donde puede colgar el asidero
  for (const [x, y, z, ry] of [[-6.58, AT + 0.99, 0.85, 90], [-3.55, AT + 0.99, 2.23, 180], [0.2, AT + 0.99, 1.95, 180]]) k.at(chain(T(x, y, z), RY(ry)), () => { k.tube('steel_dark', [[0, 0, -0.06], [0, 0.005, 0.015], [0, 0.022, 0.022]], 0.006, 5); k.box('wood_dark', 0, 0.0, -0.065, 0.09, 0.09, 0.02); });
  for (const [x, z] of [[-3.55, 2.34], [0.2, 2.06]]) { k.box('wood_dark', x, AT + 0.75, z, 0.10, 1.50, 0.10, { grain: 'y' }); k.solid('muro', x, AT + 0.75, z, 0.10, 1.5, 0.10); }
}

function domaRoom(k) {
  const r = rng(61);
  k.light(5.6, 2.0, -0.4, MOONLIGHT, 0.55, 4.8, { always: true }); // la luna que entra por la reja del doma
  k.quad('moon_slit', [ODO.x + 0.9, 2.355, Z - 0.075], [ODO.x - 0.9, 2.355, Z - 0.075], [ODO.x - 0.9, 2.40, Z - 0.075], [ODO.x + 0.9, 2.40, Z - 0.075]);
  k.at(T(4.45, 0, -3.80), () => { C.kamado(k); k.solid('muro', 0, 0.35, 0, 1.70, 0.72, 0.86); });
  k.at(T(4.05, 0.66, -3.80), () => C.ricePot(k)); k.at(T(4.86, 0.67, -3.80), () => C.kettle(k));
  // Leña apilada contra el costado
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9 - (j > 3 ? 3 : 0); i++) { const t = r.r(0.8, 1.2); k.tube('bark', [[X - 0.52, 0.07 + j * 0.125, -1.35 + i * 0.135 + (j % 2) * 0.06], [X - 0.09, 0.07 + j * 0.125, -1.35 + i * 0.135 + (j % 2) * 0.06]], r.r(0.055, 0.068), 7, { tint: [t, t * 0.9, t * 0.78] }); k.lathe('wood', 0, 0, 0, [[0.001, 0]], 3); k.at(chain(T(X - 0.522, 0.07 + j * 0.125, -1.35 + i * 0.135 + (j % 2) * 0.06), RZ(90)), () => k.lathe('wood', 0, 0, 0, [[0.001, 0.002], [0.056, 0]], 7, { tint: [1.2, 0.95, 0.66] })); }
  k.solid('muro', X - 0.31, 0.34, -0.78, 0.46, 0.68, 1.30);
  jar(k, 6.20, -2.85, 0.34, 0.76, false, 3); jar(k, 6.22, -2.10, 0.28, 0.62, false, 4);
  jar(k, 6.12, 2.20, 0.40, 0.96, false, 7); jar(k, 6.05, 3.55, 0.46, 1.08, true, 9);
  k.at(chain(T(5.55, 0.39, 3.15), RY(30), RZ(-72)), () => k.cyl('wood', 0, 0, 0, 0.40, 0.40, 0.05, 18, { tint: [0.7, 0.58, 0.46] }));
  // Aperos colgados del testero y apoyados
  k.at(chain(T(6.45, 0, -Z + 0.18), RZ(-4)), () => C.hoe(k)); k.at(chain(T(6.05, 0, -Z + 0.16), RZ(3)), () => C.hoe(k)); k.at(T(5.65, 1.35, -Z + 0.078), () => C.sickle(k));
  k.at(T(3.25, 0.78, -Z + 0.09), () => C.mino(k)); k.at(chain(T(5.25, 1.95, -Z + 0.068), RX(90)), () => C.zaru(k, 0.27)); k.at(chain(T(4.60, 2.25, -Z + 0.068), RX(90)), () => C.zaru(k, 0.21));
  // Arroz recién cosechado: manojos puestos a secar de una viga
  for (let i = 0; i < 11; i++) { const x = 3.0 + i * 0.33, y = CE - 0.22, z = -0.9; for (let s = 0; s < 16; s++) { const a = r.r(0, 6.28), q = r.r(0.02, 0.10), l = r.r(0.48, 0.66); k.tube('rope', [[x, y, z], [x + Math.cos(a) * q * 0.6, y - l * 0.6, z + Math.sin(a) * q * 0.6], [x + Math.cos(a) * q, y - l, z + Math.sin(a) * q]], [0.005, 0.005, 0.012], 3, { tint: [1.05, 0.86, 0.46] }); } }
  // Sacos de arroz, cubo, escoba, sandalias de paja y una artesa
  for (const [x, y, z, a] of [[3.05, 0, -3.95, 90], [3.06, 0.38, -3.95, 90]]) k.at(chain(T(x, y, z), RY(a)), () => C.tawara(k));
  k.solid('muro', 3.05, 0.4, -3.9, 0.46, 0.8, 0.76);
  k.at(T(5.65, 0, -3.35), () => C.bucket(k, { mat: 'wood' })); k.at(chain(T(6.52, 0, 0.55), RZ(7)), () => C.broom(k));
  k.at(chain(T(4.0, 0.016, 3.55), RY(14)), () => C.zori(k)); k.at(chain(T(5.2, 0.016, 3.5), RY(-8)), () => C.geta(k));
  // La tranca que cierra por dentro está caída a un lado: la puerta la han atrancado por fuera
  k.at(chain(T(3.35, 0.02, 3.95), RZ(-66)), () => k.bbox('wood', 0.0, 0, 0, 1.7, 0.09, 0.07, 0.012, { tint: [0.5, 0.4, 0.3] }));
  k.quad('moon_slit', [ODO.x + 1.0, 0.04, Z - 0.075], [ODO.x - 1.0, 0.04, Z - 0.075], [ODO.x - 1.0, 0.052, Z - 0.075], [ODO.x + 1.0, 0.052, Z - 0.075]);
}

function hearthRoom(k) {
  k.at(T(IRORI.x, FL - 0.012, IRORI.z), () => C.irori(k, { ember: true, roof: CE - FL + 0.05 }));
  k.solid('muro', IRORI.x, FL + 0.08, IRORI.z, 1.22, 0.16, 1.22); k.solid('muro', IRORI.x, FL + 0.45, IRORI.z, 0.40, 0.90, 0.40);
  k.light(IRORI.x, FL + 0.30, IRORI.z, EMBER, 1.15, 4.6, { always: true });
  const zabuton = (x, z, a) => k.at(chain(T(x, FL, z), RY(a)), () => { k.bbox('cloth_plain', 0, 0.035, 0, 0.52, 0.07, 0.52, 0.032, { tint: [0.30, 0.16, 0.22] }); k.sphere('cloth_plain', 0, 0.066, 0, 0.018, 8, { sy: 0.5, tint: [0.8, 0.7, 0.5] }); });
  zabuton(IRORI.x - 0.98, IRORI.z + 0.05, 8); zabuton(IRORI.x + 0.06, IRORI.z + 1.02, -14);
  // La mesa a medio cenar: dos cuencos, palillos y la tetera
  k.at(chain(T(IRORI.x + 0.98, FL, IRORI.z - 0.72), RY(30)), () => { k.bbox('wood', 0, 0.20, 0, 0.44, 0.035, 0.44, 0.008, { tint: [0.52, 0.36, 0.24] }); for (const x of [-0.17, 0.17]) k.box('wood_dark', x, 0.095, 0, 0.035, 0.18, 0.36); for (const [x, z] of [[-0.09, 0.08], [0.10, -0.08]]) { k.lathe('tile', x, 0.218, z, [[0.001, 0.004], [0.028, 0], [0.052, 0.045], [0.056, 0.052], [0.048, 0.050], [0.030, 0.012], [0.001, 0.012]], 16, { tint: [0.72, 0.76, 0.80] }); for (const d of [0.012, 0.028]) k.tube('wood', [[x - 0.10, 0.224, z + 0.07 + d], [x + 0.08, 0.224, z + 0.05 + d]], 0.004, 4, { tint: [0.8, 0.5, 0.3] }); } });
  k.at(chain(T(-1.30, FL, -0.33), RY(0)), () => { C.tansu(k, { w: 1.0, h: 0.90, rows: 3 }); k.solid('muro', 0, 0.45, 0, 1.0, 0.9, 0.42); });
  k.at(T(-1.50, FL + 0.90, -0.33), () => C.daruma(k, 0.09)); k.at(T(-1.08, FL + 0.90, -0.33), () => C.teaSet(k));
  k.at(chain(T(-1.84, FL + 1.55, 0.30), RY(90)), () => { C.calendar(k); write(k, 'paint_black', '八', -0.05, -0.10, 0.10, {}); });
  // Noren en el paso a la escalera
  for (const e of [-1, 1]) k.quad('cloth_indigo', [1.5 + e * 0.30 - 0.28, FL + 1.70, -0.54], [1.5 + e * 0.30 + 0.28, FL + 1.70, -0.54], [1.5 + e * 0.30 + 0.28, FL + 2.10, -0.54], [1.5 + e * 0.30 - 0.28, FL + 2.10, -0.54]);
  k.tube('bamboo', [[0.82, FL + 2.11, -0.535], [2.18, FL + 2.11, -0.535]], 0.014, 6);
}

function zashikiRoom(k) {
  k.at(T(-5.15, FL, 1.05), () => laidFuton(k, false, 4)); k.at(T(-5.15, FL, 2.75), () => laidFuton(k, true, 8));
  // Alcoba: tarima baja, pilar de tronco, rollo y un florero con una flor seca
  k.at(T(-X + 0.07, FL, 3.86), () => { k.bbox('wood_dark', 0.22, 0.045, 0, 0.44, 0.09, 0.80, 0.012, { tint: [1.1, 0.8, 0.6] }); k.at(chain(T(0.02, 1.86, 0), RY(90)), () => C.scroll(k, 0.40, 1.20)); k.lathe('terra', 0.22, 0.09, -0.18, [[0.001, 0], [0.060, 0.004], [0.078, 0.07], [0.034, 0.17], [0.030, 0.22], [0.040, 0.235]], 16, { tint: [0.34, 0.30, 0.34] }); k.tube('bark', [[0.22, 0.31, -0.18], [0.23, 0.48, -0.15], [0.30, 0.57, -0.07]], [0.005, 0.003, 0.002], 4); for (let i = 0; i < 6; i++) k.sphere('paint_red', 0.30 + Math.cos(i) * 0.022, 0.57, -0.07 + Math.sin(i) * 0.022, 0.013, 6, { tint: [0.5, 0.4, 0.4] }); });
  k.tube('bark', [[-X + 0.52, FL, 3.38], [-X + 0.50, FL + 1.2, 3.40], [-X + 0.52, CE, 3.38]], 0.065, 10, { tint: [1.0, 0.72, 0.5] }); k.solid('muro', -X + 0.5, FL + 1.1, 3.4, 0.13, 2.2, 0.13);
  // Escritorio bajo con los cuadernos de la cosecha
  k.at(T(-4.55, FL, 3.74), () => { k.bbox('wood', 0, 0.30, 0, 0.72, 0.04, 0.40, 0.008, { tint: [0.56, 0.38, 0.24] }); for (const x of [-0.31, 0.31]) k.bbox('wood_dark', x, 0.14, 0, 0.05, 0.28, 0.36, 0.008); for (const [x, y, a] of [[0.17, 0.33, 8], [0.18, 0.348, -5], [0.16, 0.366, 12], [0.175, 0.384, -2]]) k.at(chain(T(x, y, 0.02), RY(a)), () => { k.bbox('paper', 0, 0, 0, 0.17, 0.016, 0.23, 0.003, { tint: [0.74, 0.64, 0.46] }); k.box('cloth_plain', -0.073, 0, 0, 0.024, 0.019, 0.232, { tint: [0.10, 0.11, 0.18] }); }); k.at(T(-0.04, 0.322, 0), () => { k.bbox('paper', -0.085, 0.006, 0, 0.17, 0.012, 0.24, 0.002, { tint: [0.90, 0.82, 0.64] }); k.bbox('paper', 0.087, 0.006, 0, 0.17, 0.012, 0.24, 0.002, { tint: [0.93, 0.85, 0.66] }); for (let i = 0; i < 9; i++) k.box('paint_black', -0.15 + i * 0.034, 0.0135, -0.01 * (i % 3), 0.006, 0.002, i > 5 ? 0.05 : 0.17); }); k.tube('bamboo', [[-0.30, 0.33, 0.10], [-0.20, 0.33, -0.08]], 0.006, 5, { tint: [0.5, 0.36, 0.22] }); k.solid('muro', 0, 0.17, 0, 0.74, 0.34, 0.42); });
  // Andón encendido
  k.at(T(-3.88, FL, 3.72), () => { C.andon(k, { lit: true }); k.solid('muro', 0, 0.35, 0, 0.26, 0.70, 0.26); });
  k.light(-3.88, FL + 0.42, 3.72, LAMP, 0.9, 4.6, { always: true });
  // Biombo en el rincón, con sitio detrás
  k.at(chain(T(-6.62, FL, 0.28), RY(16)), () => screen(k));
  // Armario de los futones: abajo cabe un niño, arriba la ropa de cama
  const ax = -2.85, az = -0.14;
  for (const x of [-0.90, 0, 0.90]) k.bbox('wood_dark', ax + x, FL + 1.06, 0.255, 0.06, 2.12, 0.06, 0.008);
  for (const x of [-0.90, 0.90]) { k.box('wood_dark', ax + x, FL + 1.05, az - 0.02, 0.04, 2.10, 0.76); k.solid('muro', ax + x, FL + 1.05, az, 0.05, 2.1, 0.80); }
  for (const [y, h] of [[0.90, 0.07], [2.10, 0.09]]) { k.box('wood', ax, FL + y, az - 0.02, 1.80, h, 0.78, { tint: [0.52, 0.40, 0.30] }); k.box('wood_dark', ax, FL + y, 0.265, 1.84, h + 0.02, 0.05); } k.solid('muro', ax, FL + 0.93, az, 1.8, 0.10, 0.80); k.solid('muro', ax, FL + 1.55, az, 1.8, 1.14, 0.80);
  const door = (x, z, y, h) => { k.box('paper', x, y + h / 2, z, 0.90, h, 0.022, { tint: [0.56, 0.48, 0.34] }); for (const e of [-1, 1]) k.box('paint_black', x + e * 0.44, y + h / 2, z, 0.030, h, 0.032); k.sphere('paint_black', x - 0.32, y + h * 0.5, z + 0.013, 0.032, 10); };
  door(ax - 0.45, 0.235, FL + 0.01, 0.85); door(ax - 0.45, 0.235, FL + 0.94, 1.11); door(ax + 0.45, 0.205, FL + 0.94, 1.11);
  k.solid('muro', ax - 0.45, FL + 0.45, 0.22, 0.90, 0.90, 0.06);
  k.at(T(ax + 0.30, FL + 0.01, az - 0.18), () => k.bbox('cloth_plain', 0.22, 0.10, -0.02, 0.5, 0.20, 0.44, 0.07, { tint: [0.28, 0.30, 0.44] }));
}

function storeRoom(k) {
  // Sacos de la cosecha en el rincón, con un hueco detrás
  const sack = (x, y, z, a) => k.at(chain(T(x, FL + y, z), RY(a)), () => C.tawara(k));
  for (const [z, y] of [[-1.25, 0], [-1.72, 0], [-2.19, 0], [-1.48, 0.37], [-1.96, 0.37], [-1.72, 0.74]]) sack(-6.38, y, z, 3);
  k.solid('muro', -6.38, FL + 0.5, -1.72, 0.74, 1.0, 1.36);
  for (const [x, y] of [[-5.55, 0], [-5.55, 0.37], [-5.08, 0]]) sack(x, y, -3.33, 90);
  k.solid('muro', -5.35, FL + 0.40, -3.33, 0.90, 0.80, 0.70);
  k.at(T(-3.35, FL, -3.98), () => { C.tansu(k, { w: 1.05, h: 1.30, rows: 5 }); k.solid('muro', 0, 0.65, 0, 1.07, 1.3, 0.44); });
  k.at(T(-4.45, FL, -3.98), () => { C.tansu(k, { w: 0.86, h: 0.70, rows: 3 }); k.solid('muro', 0, 0.35, 0, 0.88, 0.7, 0.44); });
  k.at(T(-4.62, FL + 0.70, -3.98), () => C.woodCrate(k, { w: 0.40, d: 0.30, h: 0.24, seed: 14 })); k.at(T(-4.18, FL + 0.70, -3.96), () => C.barrel(k, { r: 0.15, h: 0.30 }));
  k.at(T(-2.94, FL, -3.0), () => { C.barrel(k, { r: 0.27, h: 0.58, seed: 31 }); k.solid('muro', 0, 0.3, 0, 0.5, 0.6, 0.5); });
  // Sala de la escalera: capas de paja, un banco y una cesta
  k.at(chain(T(-2.54, FL + 0.55, -0.80), RY(90)), () => C.mino(k, rng(5)));
  k.at(T(-0.9, FL, -0.86), () => { k.bbox('wood', 0, 0.26, 0, 0.90, 0.05, 0.30, 0.01, { tint: [0.5, 0.38, 0.28] }); for (const x of [-0.37, 0.37]) k.box('wood_dark', x, 0.12, 0, 0.06, 0.24, 0.27); k.at(T(-0.20, 0.283, 0), () => C.zaru(k, 0.17)); k.at(T(0.24, 0.28, 0), () => C.bucket(k, { mat: 'wood' })); k.solid('muro', 0, 0.16, 0, 0.92, 0.32, 0.32); });
}

function crawlSpace(k) {
  const r = rng(73), route = [[HATCH.x, HATCH.z], [-4.3, -1.2], [-3.0, -0.35], [-2.75, 1.0], [-2.75, 3.3], [-3.4, 4.4], [-3.4, 5.9]];
  const near = (x, z) => route.some((a, i) => { const b = route[i + 1] || a, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 0.52; });
  for (const x of [-6.35, -5.25, -3.65, -1.9, -0.25, 1.35, 2.3]) for (const z of [-4.0, -2.65, -1.35, 0.1, 1.55, 3.0, 4.15]) { if (near(x, z) || Math.hypot(x - IRORI.x, z - IRORI.z) < 0.8) continue; k.box('rock', x, 0.035, z, 0.27, 0.11, 0.25, { ry: r() * 90 }); k.box('wood_dark', x, 0.46, z, 0.11, 0.76, 0.11, { grain: 'y', tint: [0.8, 0.7, 0.55] }); k.solid('muro', x, 0.40, z, 0.12, 0.80, 0.12); }
  for (const z of [-3.4, -2.0, -0.6, 0.85, 2.3, 3.6]) k.box('wood_dark', (DX - X) / 2, FL - 0.092, z, DX + X - 0.15, 0.07, 0.09, { tint: [0.7, 0.58, 0.46] });
  // La caja hundida del hogar asoma por debajo
  k.box('stone_cut', IRORI.x, FL - 0.22, IRORI.z, 1.08, 0.30, 1.08, { tint: [0.5, 0.45, 0.4] });
  // Lo que se ha ido quedando debajo: guijarros, un cuenco roto, una pelota, una sandalia suelta y telarañas
  for (let i = 0; i < 90; i++) { const x = r.r(-6.4, 2.2), z = r.r(-4.0, 5.0); k.sphere('rock', x, 0.012, z, r.r(0.012, 0.045), 5, { sy: 0.5 }); }
  k.lathe('tile', -3.55, 0.018, 1.9, [[0.001, 0], [0.05, 0.002], [0.08, 0.05], [0.07, 0.045]], 11, { tint: [0.5, 0.6, 0.7] }); k.sphere('paint_red', -2.15, 0.085, 2.7, 0.07, 14, { tint: [0.6, 0.35, 0.3] }); k.at(chain(T(-3.25, 0.02, 3.35), RY(64)), () => { for (let i = 0; i < 9; i++) k.tube('rope', [[-0.04, 0.008, -0.09 + i * 0.022], [0.04, 0.008, -0.09 + i * 0.022]], 0.009, 4); k.tube('cloth_plain', [[-0.035, 0.015, 0], [0, 0.035, 0.06], [0.035, 0.015, 0]], 0.006, 4, { tint: [0.5, 0.1, 0.1] }); });
  for (const [x, z, a] of [[-3.66, 0.1, 30], [-1.9, 1.55, -40], [-3.65, -1.35, 70]]) k.at(chain(T(x + 0.08, 0.808, z + 0.08), RY(a)), () => { for (let i = 0; i < 6; i++) k.tube('paper', [[0, 0, 0], [0.16 - i * 0.012, -0.02 - i * 0.045, 0.04]], 0.0012, 3, { tint: [0.8, 0.8, 0.8] }); for (let i = 1; i < 4; i++) k.tube('paper', [[0.04 * i, -0.01, 0.01 * i], [0.03 * i, -0.07 * i, 0.012 * i]], 0.001, 3, { tint: [0.8, 0.8, 0.8] }); });
  // Cierre del lado del costado ciego y del testero ya lo hacen los muros; debajo del doma, el kamachi.
  k.box('wood', DX - 0.085, 0.40, 0, 0.03, 0.80, 2 * Z - 0.15, { tint: [0.30, 0.24, 0.18], tess: 1 });
}

function porch(k) {
  const x0 = -X, x1 = DX, z0 = Z + 0.07, z1 = 5.35, top = 0.82, r = rng(83);
  planks(k, 'wood', x0, x1, z0, z1, top, { along: 'x', w: 0.17, gap: 0.008, seed: 19, tint: [0.70, 0.60, 0.48], th: 0.05 });
  slab(k, 'madera_hueca', x0, x1, Z, z1, top); k.bbox('wood_dark', (x0 + x1) / 2, top - 0.075, z1 - 0.035, x1 - x0, 0.09, 0.07, 0.01);
  // Columnas del alero sobre el engawa
  for (const x of [-6.62, -4.75, -2.15, 0.9, 2.42]) { k.bbox('wood_dark', x, (top + under(5.25)) / 2, 5.24, 0.12, under(5.25) - top + 0.04, 0.12, 0.015, { grain: 'y' }); k.box('wood_dark', x, top / 2, 5.20, 0.11, top - 0.05, 0.11); k.box('stone', x, 0.03, 5.20, 0.27, 0.12, 0.25); k.solid('muro', x, 1.75, 5.24, 0.13, 1.9, 0.13); }
  k.bbox('wood_dark', (x0 + x1) / 2, under(5.25) - 0.09, 5.24, x1 - x0 + 0.1, 0.13, 0.11, 0.012);
  // Celosía de debajo: un paño se corre
  const slats = (a, b, z) => { for (let x = a + 0.05; x < b - 0.02; x += 0.115) k.box('wood_dark', x, 0.40, z, 0.038, 0.72, 0.028, { tint: [1.0, 0.85, 0.7] }); for (const y of [0.09, 0.70]) k.box('wood_dark', (a + b) / 2, y, z - 0.022, b - a, 0.055, 0.02); };
  const gap0 = LATTICE.x - LATTICE.w / 2, gap1 = LATTICE.x + LATTICE.w / 2;
  for (const [a, b] of [[x0, gap0], [gap1, x1]]) { slats(a, b, 5.30); k.solid('muro', (a + b) / 2, 0.40, 5.30, b - a, 0.80, 0.05); }
  for (const [x, ry] of [[x0 + 0.02, -90], [x1 - 0.02, 90]]) { k.at(chain(T(x, 0, (Z + 5.3) / 2), RY(ry)), () => slats(-(5.3 - Z) / 2, (5.3 - Z) / 2, 0)); k.solid('muro', x, 0.40, (Z + 5.3) / 2, 0.05, 0.80, 5.3 - Z); }
  // Piedra para descalzarse y escalón, con dos pares de sandalias pequeñas
  k.bbox('stone_cut', 0.1, 0.12, 5.92, 1.5, 0.32, 0.40, 0.05, { tint: [0.9, 0.9, 0.86] }); k.bbox('stone_cut', 0.1, 0.275, 5.55, 1.1, 0.56, 0.36, 0.04, { tint: [0.82, 0.82, 0.8] });
  k.solidQuad('madera_hueca', [-0.65, 0, 6.5], [0.85, 0, 6.5], [0.85, top, 5.33], [-0.65, top, 5.33]);
  k.at(chain(T(-0.35, 0.28, 5.93), RY(6), S(0.72)), () => C.zori(k)); k.at(chain(T(0.45, 0.28, 5.95), RY(-9), S(0.66)), () => C.zori(k));
  // Cosas en el engawa: un cedazo con caquis secándose, cestas y un cuchillo
  k.at(T(-5.65, top, 4.82), () => { C.zaru(k, 0.33); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.06 + (i % 5) * 0.045; k.sphere('paint_yellow', Math.cos(a) * q, 0.06, Math.sin(a) * q, 0.036, 8, { sy: 0.7, tint: [0.92, 0.42, 0.14] }); } });
  k.at(chain(T(1.75, top, 4.75), RY(20)), () => C.woodCrate(k, { w: 0.5, d: 0.34, h: 0.22, seed: 23 }));
  for (let i = 0; i < 7; i++) k.sphere('paint_yellow', 1.62 + r.r(0, 0.30), top + 0.22, 4.70 + r.r(0, 0.12), 0.042, 8, { sy: 0.85, tint: [0.95, 0.46, 0.14] });
}

function yard(k) {
  const r = rng(97);
  // Patio de tierra pisada, de borde irregular: de la puerta a la carretera no crece nada
  const N = 40, rim = Array.from({ length: N }, (_, i) => { const a = i / N * 6.283, c = Math.cos(a), s = Math.sin(a), q = 1 + r.r(-0.07, 0.07); return [0.4 + Math.sign(c) * Math.abs(c) ** 0.6 * 6.4 * q, 8.3 + Math.sign(s) * Math.abs(s) ** 0.6 * 3.4 * q]; });
  const at = (i, t) => { const x = lerp(0.4, rim[i % N][0], t), z = lerp(8.3, rim[i % N][1], t); return [x, gy(x, z) + 0.028 - (t > 0.99 ? 0.035 : 0), z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const o = { tint: [1.08, 0.96, 0.80] }; k.tri('soil', at(i, j / 6), at(i + 1, (j + 1) / 6), at(i, (j + 1) / 6), o); if (j) k.tri('soil', at(i, j / 6), at(i + 1, j / 6), at(i + 1, (j + 1) / 6), o); }
  for (let i = 0; i < N; i += 2) { const x = rim[i][0] + r.r(-0.2, 0.2), z = rim[i][1] + r.r(-0.2, 0.2); k.sphere('rock', x, gy(x, z), z, r.r(0.04, 0.10), 6, { sy: 0.55 }); }
  // Camino de losas desde la carretera hasta la piedra y hasta la puerta grande
  for (const [ax, az, bx, bz] of [[1.2, 11.9, 0.15, 6.55], [1.5, 11.9, 4.55, 5.2]]) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.62); for (let i = 0; i <= n; i++) { const x = lerp(ax, bx, i / n) + r.r(-0.12, 0.12), z = lerp(az, bz, i / n); k.lathe('slab', x, gy(x, z) + 0.035, z, [[r.r(0.22, 0.30), -0.06], [r.r(0.19, 0.26), 0.018], [0.001, 0.024]], 9, { tint: [0.76, 0.76, 0.72] }); } }
  // Leñera bajo el alero del costado ciego
  for (let j = 0; j < 7; j++) for (let i = 0; i < 24; i++) { if (j > 4 && (i < 3 || i > 20)) continue; const t = r.r(0.75, 1.15), z = -3.5 + i * 0.140 + (j % 2) * 0.07, y = 0.062 + j * 0.127; k.tube('bark', [[-X - 0.56, y, z], [-X - 0.14, y, z]], r.r(0.068, 0.078), 6, { tint: [t, t * 0.9, t * 0.8] }); k.at(chain(T(-X - 0.562, y, z), RZ(90)), () => k.lathe('wood', 0, 0, 0, [[0.001, 0.002], [0.068, 0]], 6, { tint: [1.15, 0.9, 0.62] })); }
  for (const z of [-3.62, 0.08]) k.box('wood_dark', -X - 0.35, 0.55, z, 0.09, 1.10, 0.09); k.solid('muro', -X - 0.35, 0.50, -1.75, 0.52, 1.0, 3.75);
  k.box('wood_grey', -X - 0.40, 1.16, -1.75, 0.68, 0.035, 3.9, { rz: 9 });
  // Daikon secándose junto al costado del doma
  for (const z of [-2.5, 0.3, 3.1]) { for (const e of [-1, 1]) k.tube('bamboo', [[7.55 + e * 0.28, 0, z], [7.55 - e * 0.05, 1.86, z]], 0.032, 7, { tint: [0.62, 0.52, 0.34] }); k.solid('muro', 7.55, 0.9, z, 0.5, 1.8, 0.12); }
  for (const y of [1.20, 1.76]) { k.tube('bamboo', [[7.55, y, -2.7], [7.55, y, 3.3]], 0.028, 7, { tint: [0.62, 0.52, 0.34] }); for (let z = -2.35; z < 3.0; z += 0.27) if (Math.abs(z - 0.3) > 0.12 && r() < 0.9) daikon(k, 7.55, y, z, r); }
  // Tinaja de agua de lluvia bajo el alero, junto a la puerta
  k.at(T(6.35, 0, 4.85), () => { k.lathe('terra', 0, -0.02, 0, [[0.24, 0], [0.40, 0.30], [0.42, 0.52], [0.36, 0.72], [0.40, 0.76], [0.34, 0.76]], 22, { tint: [0.42, 0.34, 0.32], both: true }); k.lathe('water_still', 0, 0.66, 0, [[0.001, 0], [0.345, 0]], 22); k.tube('wood', [[-0.30, 0.76, 0.1], [0.34, 0.80, -0.16]], 0.014, 6); k.lathe('wood', -0.30, 0.70, 0.1, [[0.001, 0], [0.07, 0.01], [0.085, 0.09], [0.075, 0.09]], 12); k.solid('muro', 0, 0.38, 0, 0.7, 0.76, 0.7); });
  // Pértiga de la colada, vacía salvo una camisa de niño
  for (const x of [4.2, 6.6]) { k.tube('wood_grey', [[x + 1.4, 0, 7.6], [x + 1.4, 1.65, 7.6]], 0.045, 8); k.solid('muro', x + 1.4, 0.8, 7.6, 0.1, 1.6, 0.1); }
  k.tube('bamboo', [[5.45, 1.62, 7.6], [8.15, 1.60, 7.6]], 0.024, 7, { tint: [0.62, 0.52, 0.34] });
  k.quad('cloth_white', [6.35, 1.08, 7.6], [6.87, 1.08, 7.6], [6.85, 1.62, 7.6], [6.37, 1.62, 7.6], { tint: [0.62, 0.62, 0.58] }); for (const e of [-1, 1]) k.quad('cloth_white', [6.61 + e * 0.24, 1.38, 7.601], [6.61 + e * 0.46, 1.30, 7.601], [6.61 + e * 0.48, 1.50, 7.601], [6.61 + e * 0.24, 1.61, 7.601], { tint: [0.60, 0.60, 0.56] });
  k.at(chain(T(9.3, 0, 1.4), RY(94)), () => logTrough(k, rng(12)));
  // Caballete con gavillas de arroz recién segadas, al borde del patio
  k.at(chain(T(-10.2, 0, -0.6), RY(82)), () => { for (const x of [-1.7, 0, 1.7]) { for (const e of [-1, 1]) k.tube('wood_grey', [[x, 0, e * 0.42], [x, 1.35, -e * 0.08]], 0.035, 7); k.solid('muro', x, 0.6, 0, 0.12, 1.2, 0.8); } k.tube('bamboo', [[-1.9, 1.20, 0], [1.9, 1.20, 0]], 0.035, 8, { tint: [0.6, 0.5, 0.32] }); for (let x = -1.6; x <= 1.6; x += 0.2) for (let s = 0; s < 22; s++) { const e = s % 2 ? 1 : -1, ox = r.r(-0.09, 0.09); k.tube('rope', [[x, 1.25, 0], [x + ox * 0.5, 1.0, e * r.r(0.05, 0.14)], [x + ox, r.r(0.40, 0.62), e * r.r(0.08, 0.24)]], [0.008, 0.006, 0.011], 3, { tint: [1.1, 0.90, 0.48] }); } k.solid('muro', 0, 0.9, 0, 3.6, 0.7, 0.4); });
}

// Láminas de niebla sobre los bancales cercanos a la carretera de la noche.
function mist(k) {
  const r = rng(29);
  for (const f of L.FIELDS) {
    if (![70, 110, 150, 190, 230, 260].some((s) => { const p = L.along(s); return Math.hypot(p[0] - f.x, p[2] - f.z) < 70; })) continue;
    for (let i = 0; i < 3; i++) { const hx = f.hx * r.r(0.75, 1.05), hz = f.hz * r.r(0.75, 1.05), x = f.x + r.r(-2.5, 2.5), z = f.z + r.r(-2.5, 2.5), y = f.y + 0.16 + i * 0.26;
      k.quad('mist', [x - hx, y, z + hz], [x + hx, y, z + hz], [x + hx, y, z - hz], [x - hx, y, z - hz], { unit: true }); }
  }
}

// ---------------------------------------------------------------- Piezas que se mueven (origen según FARMHOUSE)
export function farmDoor(k) {
  const w = ODO.w, h = 2.28, r = rng(44);
  for (let i = 0; i < 9; i++) { const t = r.r(0.8, 1.08); k.bbox('wood', -w / 2 + (i + 0.5) * w / 9, h / 2, 0, w / 9 - 0.006, h, 0.06, 0.006, { grain: 'y', tint: [0.46 * t, 0.36 * t, 0.27 * t] }); }
  for (const s of [-1, 1]) { for (const y of [0.18, 0.80, 1.52, 2.14]) k.bbox('wood_dark', 0, y, s * 0.040, w - 0.02, 0.11, 0.028, 0.006); for (const y of [0.18, 0.80, 1.52, 2.14]) for (let x = -0.85; x <= 0.86; x += 0.283) k.sphere('steel_dark', x, y, s * 0.056, 0.014, 6); }
  k.bbox('wood_dark', 0.62, 1.12, -0.066, 0.06, 0.22, 0.026, 0.006);
}
export function farmHatch(k) {
  const r = rng(45);
  for (let i = 0; i < 4; i++) { const t = r.r(0.85, 1.1); k.bbox('wood', -0.42 + (i + 0.5) * 0.21, -0.028, 0, 0.204, 0.052, 0.836, 0.005, { grain: 'y', tint: [0.54 * t, 0.42 * t, 0.31 * t] }); }
  for (const z of [-0.30, 0.30]) { k.box('wood_dark', 0, -0.062, z, 0.76, 0.022, 0.08); k.box('steel_dark', 0, 0.000, z - 0.05 * Math.sign(z), 0.80, 0.004, 0.035); }
  // Donde iba el asidero quedan las dos armellas y la marca
  k.box('dark', 0, -0.001, 0.10, 0.17, 0.003, 0.05);
  for (const x of [-0.062, 0.062]) { k.lathe('rust', x, -0.002, 0.10, [[0.001, 0], [0.020, 0.001], [0.014, 0.006], [0.008, 0.006], [0.007, 0.001]], 10); }
}
export function farmLattice(k) {
  const w = LATTICE.w;
  for (let x = -w / 2 + 0.05; x < w / 2; x += 0.113) k.box('wood_dark', x, 0.39, 0, 0.038, 0.70, 0.026, { tint: [1.12, 0.94, 0.76] });
  for (const y of [0.07, 0.38, 0.72]) k.box('wood_dark', 0, y, -0.020, w, 0.045, 0.018);
}
// Ojo turbio pegado a una rendija: mira hacia -y.
export function farmEye(k) {
  k.sphere('moon_slit', 0, 0, 0, 0.021, 14, { sy: 0.7, tint: [0.40, 0.40, 0.33] });
  k.lathe('tile', 0, -0.0156, 0, [[0.001, 0], [0.0085, 0.0012], [0.010, 0.0022]], 14, { tint: [0.34, 0.38, 0.32] });
  k.lathe('dark', 0, -0.0162, 0, [[0.001, 0], [0.0038, 0.0005]], 10);
}
