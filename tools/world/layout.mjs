// Geografía y recorrido. Una sola costa continua: tren (sur) -> apeadero -> arrozales -> cruce ->
// puente (este) -> isla: puerto, escalera, calle, casa, bosque, túnel -> estación sumergida (mira al este).
import { clamp, lerp, smooth, fbm, vnoise, spline, linear, len, sub, rng } from './lib.mjs';

export const SEA = 0;
export const RAIL_Y = 3.2;                       // cabeza de carril en el llano
export const FLOOR = RAIL_Y + 0.95;              // suelo del vagón = andén
export const trackX = (z) => (z < -330 ? 24 - ((z + 330) ** 2) / 900 : 24 + 30 * smooth(70, 420, z) * Math.sin(z / 175));
export const trackY = (z) => RAIL_Y + 5.5 * smooth(180, 620, z);
export const SOUTH_PORTAL = 1246; // el tren nace dentro del cabo sur
export const TRAIN_TUNNEL = [790, 655]; // z de las dos bocas
export const TRAIN_START = 1210, TRAIN_STOP = -4;
export const TRACK = (() => { const p = []; for (let z = 1300; z >= -470; z -= 4) p.push([trackX(z), trackY(z), z]); return p; })();

// Recorrido a pie, en metros. El progreso del jugador sobre esta línea mueve la hora del día.
// Laberinto de bambú: rejilla N x N con bucles (sin callejones largos: siempre hay por dónde escapar).
// Entra por el norte (columna 1) y sale por el sur (columna 6). open[celda] = vecinos accesibles.
export const MAZE = (() => {
  const n = 7, c = 6, x = 581, z = -418, y = 32, r = rng(1746), id = (i, j) => j * n + i, open = Array.from({ length: n * n }, () => new Set()), seen = new Set(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]], ok = (i, j) => i >= 0 && j >= 0 && i < n && j < n;
  const link = (a, b) => { open[a].add(b); open[b].add(a); }, st = [[1, 0]]; seen.add(id(1, 0));
  while (st.length) { const [i, j] = st[st.length - 1], o = D.map(([a, b]) => [i + a, j + b]).filter(([a, b]) => ok(a, b) && !seen.has(id(a, b))); if (!o.length) { st.pop(); continue; } const q = r.pick(o); link(id(i, j), id(...q)); seen.add(id(...q)); st.push(q); }
  for (let k = 0; k < n * n; k++) if (open[k].size === 1 && r() < 0.8) { const i = k % n, j = (k - i) / n, o = D.map(([a, b]) => [i + a, j + b]).filter(([a, b]) => ok(a, b) && !open[k].has(id(a, b))); if (o.length) link(k, id(...r.pick(o))); }
  const pos = (k) => [x + (k % n - (n - 1) / 2) * c, y, z + (Math.floor(k / n) - (n - 1) / 2) * c], A = id(1, 0), B = id(6, 6), prev = new Map([[A, -1]]), q = [A]; while (q.length) { const k = q.shift(); for (const m of open[k]) if (!prev.has(m)) { prev.set(m, k); q.push(m); } }
  const sol = []; for (let k = B; k >= 0; k = prev.get(k)) sol.unshift(pos(k)); return { n, c, x, z, y, open, pos, id, sol, A, B, reach: prev.size };
})();
const MARKS = {}; // nombre -> índice en WALK
const W_ = [
  [20.6, FLOOR, -7.6, 'anden'], [17.8, FLOOR, -6], [13.8, FLOOR, -6], [10.2, FLOOR, -6, 'puerta'], [8.0, 3.2, -6], [2, 3.2, -8, 'plaza'], [-10, 3.05, -20, 'camino'], [-30, 2.95, -46], [-52, 2.95, -82, 'granja'],
  [-60, 2.95, -122, 'compuertas'], [-48, 2.95, -160], [-22, 2.95, -198], [2, 3.05, -228], [14, 3.2, -240, 'cruce'], [24, 3.25, -240], [36, 3.3, -240], [52, 4.1, -240.5, 'puente'],
  [70, 5.6, -242], [115, 8.4, -250], [170, 10.6, -266], [230, 11.4, -280, 'mirador'], [290, 10.8, -288], [346, 8.2, -288], [392, 5.0, -284], [412, 3.4, -283, 'isla'],
  [426, 2.5, -290], [435, 2.3, -306, 'puerto'], [440, 2.3, -324], [446, 2.4, -337], [452, 2.4, -340, 'escalera'],
  [464.8, 9.6, -340], [468.8, 9.6, -340], [481.6, 16.8, -340], [485.6, 16.8, -340], [498.4, 24, -340, 'cima'],
  [506, 24, -343], [512.5, 24.1, -356], [514.5, 24.4, -374, 'calle'], [511, 24.8, -394], [512, 25.2, -414], [519, 25.6, -430], [524, 25.8, -441, 'verja'],
  [524.4, 25.8, -445.0], [524.4, 26.4, -446.7], [524.6, 26.4, -450.2], [526.2, 26.4, -452], [531, 26.4, -452, 'casa'], [539.2, 26.4, -452], [540.6, 25.84, -452.2], [549, 26.6, -451, 'jardin'],
  [558, 29.4, -448], [566, 31.6, -445.5], [569, 32, -441, 'laberinto'], ...MAZE.sol.map((p) => [...p]), [599, 32, -395, 'salida'], [598.6, 34.4, -387], [598, 38.4, -374], [598, 40, -364, 'santuario'], [601, 40, -347], [616, 40, -341, 'campana'], [623.5, 40, -341],
  [631.5, 37.9, -333], [638, 34, -316], [642, 29.3, -297], [640, 24.5, -279], [642, 19.5, -264], [648, 15, -252, 'tunel'],
  [664, 13.2, -245.5], [692, 9.8, -234], [722, 6.2, -223.5], [752, 3.1, -215, 'orilla'], [766, 2.5, -213], [775, 2.35, -213, 'andenmar'], [806, 2.35, -213, 'fin'],
];
W_.forEach((p, i) => { if (p[3]) MARKS[p[3]] = i; });
export const WALK = W_.map((p) => p.slice(0, 3));
export const at = (n) => WALK[MARKS[n]];
const cut = (a, b) => WALK.slice(MARKS[a], MARKS[b] + 1);
export const ROUTE = (() => { // línea densa con distancia acumulada; las escaleras se dejan rectas
  const pts = linear(WALK, 1.0); let s = 0; return pts.map((p, i) => { if (i) s += len(sub(p, pts[i - 1])); return [...p, s]; });
})();
export const sAt = (x, z) => { let b = 1e9, s = 0; for (const p of ROUTE) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < b) { b = d; s = p[3]; } } return s; };

export const along = (d) => { const i = ROUTE.findIndex((p) => p[3] >= d), a = ROUTE[i - 1], b = ROUTE[i], t = (d - a[3]) / (b[3] - a[3] || 1); return [0, 1, 2].map((k) => lerp(a[k], b[k], t)); };
export const TUN = [sAt(648, -252) + 5, sAt(752, -215) - 5]; // tramo revestido del túnel viejo
// Superficies pisables: hw = medio ancho, mat = material, surf = sonido de pasos.
export const PATHS = [
  { id: 'camino', pts: [...spline([[0.6, 3.182, -9], ...cut('camino', 'cruce').slice(0, -1), [12, 3.17, -239.4]], 1.5), ...linear([[13.4, 3.18, -240], [22.3, 3.22, -240]], 1.5)], hw: 1.9, hw1: 2.6, mat: 'asphalt', surf: 'asfalto', fall: 7 },
  { id: 'costera', pts: linear([[25.7, 3.22, -240], [40, 3.4, -240], [56.5, 4.45, -240.7]], 1.5), hw: 2.6, mat: 'asphalt', surf: 'asfalto', fall: 6 },
  { id: 'muelle', pts: spline([[404, 3.95, -283.4], ...cut('isla', 'escalera')], 1.2), hw: 2.7, mat: 'cobble', surf: 'adoquin', fall: 8 },
  { id: 'calle', pts: spline(cut('cima', 'verja'), 1.0).slice(1), hw: 2.0, mat: 'cobble', surf: 'adoquin', fall: 9 },
  { id: 'senda', pts: spline(cut('jardin', 'laberinto'), 1.2), hw: 1.35, mat: 'stone', surf: 'adoquin', fall: 6 },
  { id: 'bosque', pts: spline(cut('salida', 'santuario'), 1.2), hw: 1.35, mat: 'stone', surf: 'adoquin', fall: 9 },
  { id: 'bajada', pts: spline([...cut('campana', 'tunel').slice(1), along(TUN[0])], 1.2), hw: 1.3, mat: 'gravel', surf: 'grava_via', fall: 7 },
  { id: 'orilla', pts: spline([along(TUN[1]), [752, 3.05, -215], [759, 2.74, -213.6], [766, 2.45, -213], [772.4, 2.32, -213]], 1.2), hw: 1.7, mat: 'gravel', surf: 'grava_via', fall: 6 },
];
// Callejón detrás de las casas del oeste: de la cima de la escalera al patio de la caldera, detrás del baño.
export const ALLEY = [[500.3, 23.97, -345.5], [501.5, 24.0, -350], [501.9, 24.06, -357], [502.7, 24.2, -366.5], [503.1, 24.35, -376], [501.6, 24.52, -385.5], [500.0, 24.72, -394], [499.4, 24.84, -397.2]];
PATHS.push({ id: 'trasera', pts: spline(ALLEY, 1.2), hw: 1.25, mat: 'stone', surf: 'adoquin', fall: 3.6 });
// Explanadas niveladas: centro, semiejes, giro, altura y anchura del talud.
export const PADS = [
  { id: 'estacion', x: 11, z: -7, hx: 12.6, hz: 10, y: 3.2, f: 9 }, { id: 'plaza', x: 1, z: -7, hx: 7, hz: 12, y: 3.2, f: 8 },
  { id: 'granja', x: -72, z: -86, hx: 13, hz: 12, y: 3.05, f: 9 }, { id: 'taller', x: -30, z: -172, hx: 7, hz: 7, y: 3.0, f: 6 },
  { id: 'casona', x: -30.4, z: -73.5, hx: 10, hz: 10, y: 2.82, f: 4 },
  { id: 'cruceW', x: 9, z: -243.5, hx: 10, hz: 7, y: 3.12, f: 6 },
  { id: 'puerto', x: 424, z: -304, hx: 15, hz: 26, y: 2.35, f: 5 }, { id: 'casas_puerto', x: 447, z: -309, hx: 7.5, hz: 17, y: 2.45, f: 6 },
  { id: 'escuela', x: 455, z: -310.25, hx: 4.6, hz: 12.0, y: 2.33, f: 1.6 },
  { id: 'pie', x: 447, z: -340, hx: 7, hz: 6, y: 2.4, f: 5 },
  { id: 'mio', x: 531.5, z: -452, hx: 12, hz: 9.5, y: 25.8, f: 9 },
  { id: 'laberinto', x: MAZE.x, z: MAZE.z, hx: 22.6, hz: 22.6, y: 31.95, f: 8 },
  { id: 'patio', x: 598, z: -344, hx: 24, hz: 19, y: 39.95, f: 10 },
  { id: 'andenmar', x: 776, z: -213, hx: 6, hz: 6, y: 2.2, f: 8 },
];
for (const [i, y] of [[0, 6.2], [1, 13.6], [2, 20.6]]) for (const s of [-1, 1]) PADS.push({ id: `terraza${i}${s}`, x: 459 + i * 16.6, z: -340 + s * 11.2, hx: 7.2, hz: 5.6, y, f: 3.2 });
// Casas de la calle: z, lado (+1 este), y opciones. La x sale de la propia calle.
const streetAt = (z) => { const c = cut('cima', 'verja'); for (let i = 1; i < c.length; i++) if (z >= c[i][2]) { const a = c[i - 1], b = c[i], t = (z - a[2]) / (b[2] - a[2] || 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; } return [c.at(-1)[0], c.at(-1)[1]]; };
export const STREET = [[-353, 1, { shop: 1, lit: true, seed: 21 }], [-362.5, 1, { seed: 22 }], [-372, 1, { seed: 23, lit: true }], [-381.5, 1, { shop: 1, lit: true, seed: 24, norenMat: 'cloth_red' }], [-391, 1, { seed: 25 }], [-400.5, 1, { seed: 26, lit: true }], [-410, 1, { seed: 27 }], [-419.5, 1, { seed: 28, floors: 1 }],
  [-357, -1, { seed: 31, lit: true }], [-366.5, -1, { seed: 32 }], [-376, -1, { shop: 1, lit: false, seed: 33 }], [-385.5, -1, { seed: 34, lit: true }], [-395, -1, { seed: 35 }], [-404.5, -1, { shop: 1, seed: 36, lit: true }], [-414, -1, { seed: 37 }], [-423.5, -1, { seed: 38, lit: true }], [-433, -1, { seed: 39, floors: 1 }]].map(([z, side, o]) => { const [x, y] = streetAt(z); return { x: x + side * 6.1, z, y, side, o: { w: 7.6, d: 6, ...o } }; });
PADS.push({ id: 'bano', x: STREET[13].x - 6.0, z: STREET[13].z + 1.6, hx: 9.4, hz: 6.6, y: STREET[13].y - 0.02, f: 5 });
STREET.forEach((q, i) => PADS.push({ id: `solar${i}`, x: q.x + q.side * 1, z: q.z, hx: 4.4, hz: 4.6, y: q.y - 0.02, f: 5 }));

export const coastX = (z) => { // línea de costa del continente
  const s = trackX(z) + 17 + 7 * Math.sin(z / 63) + 4 * Math.sin(z / 23 + 1);
  return lerp(47 + 2.5 * Math.sin(z / 40), s, smooth(60, 170, z)) + (z < -300 ? 26 * Math.sin((z + 300) / 120) - 10 * smooth(-330, -520, z) : 0);
};
const isl = (x, z) => { // elipses unidas: la isla y su cabo este
  const w = 16 * (fbm(x / 46, z / 46, 3) - 0.5), a = Math.hypot((x - 566) / 158, (z + 350) / 176), b = Math.hypot((x - 690) / 98, (z + 252) / 62);
  return Math.min((a - 1) * 160, (b - 1) * 70) + w;
};
export const FIELDS = []; // bancales de arroz: rectángulos girados con lámina de agua
{
  const F = (x, z, hx, hz, y) => FIELDS.push({ x, z, hx, hz, y });
  F(-25, -112, 23, 15, 2.62); F(-25, -146, 17, 15, 2.62); F(0, -62, 14, 19, 2.66); F(4, -104, 4.5, 17, 2.62); F(3, -150, 10, 21, 2.60); F(-6, -186, 5, 11, 2.60);
  F(-92, -128, 20, 14, 3.4); F(-92, -160, 24, 14, 3.4); F(-84, -194, 32, 16, 3.3); F(-64, -232, 28, 17, 3.1); F(-26, -240, 8, 16, 2.75); F(-112, -90, 15, 18, 4.3); F(-34, -10, 17, 15, 2.75); F(-73, -30, 9, 17, 3.0);
  F(-132, -128, 15, 20, 5.2); F(-138, -176, 17, 22, 5.6); F(-150, -92, 16, 17, 6.6); F(-168, -140, 14, 22, 7.6); F(-126, -222, 24, 18, 5.2);
}
export function base(x, z) {
  // Continente
  const c = coastX(z), d = c - x, tx = trackX(z), ty = trackY(z);
  let h;
  if (d < 0) h = -0.9 + d * 0.045 - 3.4 * smooth(0, 70, -d) - 9 * smooth(60, 260, -d) + 0.5 * (fbm(x / 9, z / 9, 3) - 0.5);
  else {
    const n = fbm(x / 95 + 3, z / 95, 5), r = Math.abs(fbm(x / 150, z / 150 + 9, 4) - 0.5) * 2;
    const plain = smooth(110, 40, z) * smooth(-470, -345, z), valley = smooth(400, 450, z) * smooth(590, 540, z);
    const steep = 6 + smooth(9, 130, tx - x) * (34 + 74 * n) * (1.12 - 0.5 * r) + 46 * smooth(120, 420, tx - x) * n;
    const flat = 2.7 + 0.035 * Math.max(0, -40 - x) + smooth(-150, -330, x) * (26 + 105 * n) * (1.1 - 0.5 * r) + 38 * smooth(-320, -520, x) * n;
    const vale = ty - 1.2 + smooth(60, 190, tx - x) * (30 + 80 * n);
    const south = lerp(steep, vale, valley);
    h = lerp(south * smooth(0, 16, d) + (ty - 2.2) * (1 - smooth(0, 16, d)), flat, plain);
    if (z < -345) h = lerp(h, 3 + smooth(6, 100, tx + 4 - x) * (30 + 70 * n) + smooth(6, 60, x - tx) * 14 * smooth(0, 30, d), smooth(-345, -470, z));
    h = lerp(-0.9, h, smooth(0, 5 + 5 * vnoise(x / 13, z / 13), d));
  }
  // Isla
  const q = isl(x, z);
  if (q < 60) {
    const n = fbm(x / 40, z / 40, 4), up = -q;
    let k = up < 0 ? -1.0 + up * 0.05 - 5 * smooth(0, 60, -up) + 0.5 * (fbm(x / 8, z / 8, 3) - 0.5)
      : lerp(-1.0, 3 + smooth(4, 118, up) * (30 + 20 * n) + 3 * (n - 0.5), smooth(0, 4 + 5 * vnoise(x / 9, z / 9), up));
    h = Math.max(h, k);
  }
  return Math.max(h, -16);
}
// Relieve lejano: islas de la bahía y cabos. [x, z, radio x, radio z, altura]
// Línea vieja sobre el mar: sale del agua al sur, pasa bajo el puente entre dos pilares y vuelve a hundirse al norte.
export const MIRAGE = Array.from({ length: 73 }, (_, i) => { const z = 92 - i * 8, d = z + 289; return [334.5 + (d > 0 ? 22 * (d / 253) ** 2 : -14 * (d / 180) ** 2), 2.25 - 7.9 * smooth(-2, 84, z) - 7.9 * smooth(-376, -462, z), z]; });
export const FAR = [[1080, 260, 150, 110, 62], [1300, 60, 210, 130, 84], [1190, -720, 190, 150, 96], [700, 640, 120, 90, 44], [300, 420, 46, 34, 17], [262, -640, 88, 62, 38], [900, -980, 260, 150, 120], [430, 1050, 170, 120, 70], [-60, -900, 330, 210, 135]];
export const farH = (x, z) => { let h = -16; for (const [cx, cz, rx, rz, y] of FAR) { const r = Math.hypot((x - cx) / rx, (z - cz) / rz) + 0.35 * (fbm(x / 60 + cx, z / 60, 4) - 0.5); if (r < 1) h = Math.max(h, -3 + (y + 3) * Math.pow(smooth(1, 0.0, r), 0.8) * (0.72 + 0.5 * fbm(x / 34, z / 34, 4))); } return h; };

// Horas del día ancladas al recorrido (s = metros caminados).
export const s = (n) => { const w = at(n); return sAt(w[0], w[2]); };
export const TOD = () => [[0, 'ride'], [s('camino'), 'ride'], [s('granja') + 20, 'noon'], [s('compuertas') + 30, 'noon'], [s('cruce'), 'afternoon'], [s('puente') + 20, 'afternoon'], [s('mirador'), 'golden'], [s('escalera'), 'golden'], [s('cima'), 'dusk'], [s('calle'), 'dusk'], [s('verja'), 'blue'], [s('casa'), 'blue'], [s('laberinto'), 'night'], [s('tunel'), 'night'], [s('orilla'), 'late'], [s('fin'), 'late']];
export const CHAPTERS = () => [
  { n: 1, s: -1, key: 'chapter.1.title' }, { n: 2, s: 0, key: 'chapter.2.title' }, { n: 3, s: s('camino'), key: 'chapter.3.title' }, { n: 4, s: s('puente'), key: 'chapter.4.title' },
  { n: 5, s: s('isla'), key: 'chapter.5.title' }, { n: 6, s: s('verja'), key: 'chapter.6.title' }, { n: 7, s: s('jardin'), key: 'chapter.7.title' }, { n: 8, s: s('tunel'), key: 'chapter.8.title' },
];
