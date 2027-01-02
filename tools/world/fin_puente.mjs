// El puente de la carretera a la isla: celosía de hierro, apartadero con teléfono de socorro y la llegada en fiestas.
// Coordenadas como en works.mjs: x del mundo a lo largo del puente, lateral (+ al sur) y altura sobre la calzada.
import { T, RY, RX, RZ, S, chain, rng, lerp, xf } from './lib.mjs';
import * as K from './kit.mjs';
import * as C from './clutter.mjs';
import { write } from './glyphs.mjs';
import { deck } from './works.mjs';

const DEG = 57.2958;
export const BAY = [303, 313];                      // apartadero (lado norte)
export const ARCHES = [345.5, 370, 394.5];          // arcos de fiesta
export const FISHING_X = 84;
// La celosía tiene tres vanos apoyados en las pilas del tablero.
export const spans = (q) => [1, 2, 3, 4].map((n) => q[9 + 14 * n][0]);
export const inTruss = (q, x) => { const s = spans(q); return x > s[0] - 0.9 && x < s[3] + 0.9; };

// Tramos del eje con asfalto: todo menos la celosía, que lleva chapa.
export function offRoad(q) {
  const s = spans(q), D = deck(q), a = s[0], b = s[3];
  return [[...q.filter((p) => p[0] < a - 0.05), D.at(a)], [D.at(b), ...q.filter((p) => p[0] > b + 0.05)]];
}
export const roadSurface = (q, x) => { const s = spans(q); return x > s[0] && x < s[3] ? 'metal_estacion' : 'asfalto'; };

// Parte una línea paralela al tablero dejando libre la boca del apartadero.
export function northCut(pts) {
  const out = [[]], [a, b] = BAY, cut = (p, c, x) => { const t = (x - p[0]) / (c[0] - p[0]); return [x, lerp(p[1], c[1], t), lerp(p[2], c[2], t)]; };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], o = pts[i - 1];
    if (o && o[0] <= a && p[0] > a) { out.at(-1).push(cut(o, p, a)); out.push([]); }
    if (o && o[0] < b && p[0] >= b) out.at(-1).push(cut(o, p, b));
    if (p[0] <= a || p[0] >= b) out.at(-1).push(p);
  }
  return out.filter((s) => s.length > 1);
}

// Marco pegado a la calzada: +x avanza hacia la isla, y es la altura sobre el asfalto, +z el sur.
export function frame(q) {
  const D = deck(q), pitch = (x) => Math.atan2(D.at(Math.min(403.5, x + 1))[1] - D.at(Math.max(57, x - 1))[1], 2) * DEG;
  const F = (x, lat = 0, h = 0) => chain(D.M(x, lat, h), RZ(pitch(x)));
  return { D, F, P: (x, lat, v = [0, 0, 0]) => xf(F(x, lat), v), ry: D.ry };
}

// ------------------------------------------------------------------ Letras de los rótulos (trazos en 10 × 10)
const GL = {
  白: '5 10 3.9 8.4|2 8.2 8 8.2 8 0.5 2 0.5 2 8.2|2 4.4 8 4.4',
  波: '1 9 2.3 8|0.5 6.4 1.8 5.4|0.5 0.6 2.4 3.6|4 7.8 9 7.8 8.6 6|4 7.8 4 4 2.8 0.4|6.4 10 6.4 5|4.6 5 8.6 5 6.4 2 3.8 0.4|5 4 7 1.8 9.6 0.4',
  橋: '0.4 7 3.6 7|2 10 2 0.3|2 7 0.4 3.5|2 6.4 3.6 4.6|7.6 10 5 9|4.4 8.6 9.8 8.6|7 8.6 5.4 6.6|7 8.6 9.4 6.6|5.8 6.2 8.4 6.2 8.4 4.9 5.8 4.9 5.8 6.2|4.6 0.4 4.6 3.9 9.6 3.9 9.6 0.4 8.8 0.9|6 2.8 8.2 2.8 8.2 1.4 6 1.4 6 2.8',
  昭: '0.6 8.6 3.4 8.6 3.4 1.4 0.6 1.4 0.6 8.6|0.6 5 3.4 5|4.6 8.8 9.2 8.8 8.8 5.8 8 6.2|6.8 8.8 6 6.6 4.4 5|5 4.2 9 4.2 9 0.6 5 0.6 5 4.2',
  和: '3.6 9.8 1 8.8|0.4 6.8 4.8 6.8|2.6 8.8 2.6 0.3|2.6 6.8 0.4 3|2.6 6.2 4.6 4.2|5.8 7.4 9.4 7.4 9.4 1.6 5.8 1.6 5.8 7.4',
  三: '2 8.6 8 8.6|2.6 5 7.4 5|0.8 1 9.2 1', 十: '0.8 6 9.2 6|5 9.6 5 0.4', 七: '0.8 5 9.2 6.8|4 9.4 4 2 5 0.9 9 0.9 9.2 2.6',
  年: '3.4 10 1.4 7.4|2.8 8.6 8.6 8.6|3 8.6 3 5.4|3 5.6 8 5.6|0.6 3 9.4 3|5.6 8.6 5.6 0.2',
  架: '0.6 8.6 4 8.6 3.8 5.6 2.8 6|2.4 10 2 7 0.6 5.4|5.8 8.8 9 8.8 9 6 5.8 6 5.8 8.8|0.6 3.6 9.4 3.6|5 5.4 5 0.2|5 3.6 1 0.4|5 3.6 9 0.4',
  非: '3.8 9.8 3.8 2 2.8 0.4|1 7.8 3.8 7.8|1.4 5.4 3.8 5.4|0.6 2.6 3.8 3.2|6.2 9.8 6.2 0.2|6.2 7.8 9 7.8|6.2 5.4 8.6 5.4|6.2 2.8 9.4 2.8',
  常: '5 10 5 8.4|2.6 9.6 3.4 8.6|7.4 9.6 6.6 8.6|1 6.8 1 8 9 8 9 6.8|3 6.8 7 6.8 7 5.2 3 5.2 3 6.8|2.2 0.8 2.2 3.8 7.8 3.8 7.8 1.2 7 1.4|5 5.2 5 0',
  電: '2 9.6 8 9.6|1 7 1 8.4 9 8.4 9 7|5 9.6 5 6|2.2 7.2 3.8 7.2|6.2 7.2 7.8 7.2|2.2 6.2 3.8 6.2|6.2 6.2 7.8 6.2|2.2 5 7.8 5 7.8 2.4 2.2 2.4 2.2 5|2.2 3.7 7.8 3.7|5 5 5 1 6 0.4 9 0.5 9 1.6',
  話: '2 9.8 2.8 9|0.5 8.2 4.4 8.2|1 6.6 3.8 6.6|1 5.2 3.8 5.2|1 3.6 3.8 3.6 3.8 0.8 1 0.8 1 3.6|8.8 9.6 5.6 8.8|4.8 6.8 9.8 6.8|7.2 8.8 7.2 4.6|5.4 4 9 4 9 0.6 5.4 0.6 5.4 4',
  祭: '3.4 10 1 7.2|3 9 4.8 9 3 6.4 1 5.2|2 7.6 3.4 6.6|5.6 9.2 8.8 9.2 7 6.4 5 5.4|6 8 7.8 6.4 9.6 5.4|3 4.4 7 4.4|1 2.8 9 2.8|5 2.8 5 0.2 4 0.6|3 1.8 1.4 0.4|7 1.8 8.6 0.4',
  焼: '2 9.6 2 5 0.4 0.4|0.4 7 1 5.6|3.8 7.4 3 6|2.2 4 3.8 0.8|5 9 9.2 9|7 10 7 7.2|4.6 7 9.6 7|8.4 8.4 9.2 7.8|4.4 5.2 9.8 5.2|6 5.2 5.6 2 4.2 0.4|8 5.2 8 1 9 0.6 9.8 1.8',
  金: '5 10 2.6 7.4 0.4 5.8|5 10 7.4 7.4 9.6 5.8|2.8 6 7.2 6|1.8 3.8 8.2 3.8|5 6 5 0.8|2.6 2.8 3.4 1.4|7.4 2.8 6.6 1.4|0.8 0.8 9.2 0.8',
  魚: '4 10 2.2 7.8|3.6 9.2 6.6 9.2 5.8 7.8|2.2 7.6 7.8 7.6 7.8 3.4 2.2 3.4 2.2 7.6|5 7.6 5 3.4|2.2 5.5 7.8 5.5|1.4 2.2 0.6 0.4|3.8 2.2 4.2 0.6|6 2.2 6.8 0.6|8.4 2.2 9.6 0.4',
  そ: '2.6 9 7 9 2 5.8 8.8 6.4|8.8 6.4 5.4 5 4.4 2.8 5.4 1 7.4 0.6', く: '6.8 9.6 2.8 5 6.8 0.4',
  m: '1 0 1 6|1 5 3 6.2 5 5 5 0|5 5 7 6.2 9 5 9 0', '.': '4.6 0.4 5.4 0.4', '-': '2.4 4.6 7.6 4.6',
  ざ: '1.4 7 8 7.6|4 9.8 6.4 4.6|6.8 3.8 4 3 2.6 1.8 3.6 0.6 7 0.4|8 9.8 8.8 8.8|9 10.2 9.8 9.2', ぐ: '6.2 9.6 2.2 5 6.2 0.4|7 8 8 6.8|8.4 8.8 9.4 7.6',
};
// Texto centrado en (cx, cy), plano xy, mira a +z. Con v, en columna.
function txt(k, mat, str, cx, cy, s, z = 0.004, v = false) {
  const n = [...str].length;
  [...str].forEach((ch, i) => {
    const x = cx + (v ? 0 : (i - (n - 1) / 2) * s * 1.12), y = cy - (v ? (i - (n - 1) / 2) * s * 1.12 : 0), w = s * 0.085;
    if (!GL[ch]) { k.at(T(0, 0, z), () => write(k, mat, ch, x - s * 0.46, y - s / 2, s)); return; }
    for (const st of GL[ch].split('|')) { const a = st.split(' ').map(Number); for (let j = 0; j + 3 < a.length; j += 2) { const ax = x + (a[j] / 10 - 0.5) * s, ay = y + (a[j + 1] / 10 - 0.5) * s, bx = x + (a[j + 2] / 10 - 0.5) * s, by = y + (a[j + 3] / 10 - 0.5) * s; k.box(mat, (ax + bx) / 2, (ay + by) / 2, z, Math.hypot(bx - ax, by - ay) + w * 0.7, w, 0.006, { rz: Math.atan2(by - ay, bx - ax) * DEG }); } }
  });
}

// ================================================================== CELOSÍA
const IRON = 'iron_red';
const LAT = 3.55;
// Altura del cordón superior en los 16 nudos: sube sobre las pilas.
const TOP = [0, 4.8, 5.05, 5.05, 5.6, 6.5, 5.6, 5.05, 5.05, 5.6, 6.5, 5.6, 5.05, 5.05, 4.8, 0];
export function trussNodes(q) {
  const s = spans(q), x = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) x.push(lerp(s[i], s[i + 1], j / 5));
  x.push(s[3]);
  return x;
}
export const LADDER = 12, NEST_NODES = [3, 7, 11], NEST_LOW = 2;

// Marco de una barra de a a b: x local a lo largo, y en el plano vertical, z horizontal.
function along(k, a, b, fn, yaw) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = Math.hypot(d[0], d[2]), ry = yaw ?? Math.atan2(-d[2], d[0]) * DEG;
  k.at(chain(T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), RY(ry), RZ(Math.atan2(d[1], h) * DEG)), () => fn(Math.hypot(h, d[1])));
}
const bar = (k, mat, a, b, w, d, o = {}) => along(k, a, b, (L) => k.box(mat, 0, 0, 0, L, w, d, o), o.yaw);
// Perfil armado: dos alas y celosía de pletinas en las dos caras que se ven desde la calzada.
function built(k, a, b, w, d, tint, { yaw, step = 0.36, faces = [-1, 1] } = {}) {
  along(k, a, b, (L) => {
    const o = { tint };
    for (const s of [-1, 1]) k.bbox(IRON, 0, s * (w / 2 - 0.02), 0, L, 0.04, d, 0.008, o);
    const n = Math.max(1, Math.round((L - 0.5) / step)), st = (L - 0.5) / n, y = w / 2 - 0.035;
    for (const f of faces) for (let i = 0; i < n; i++) { const x = -L / 2 + 0.25 + (i + 0.5) * st, up = (i + (f > 0 ? 1 : 0)) % 2 ? 1 : -1; k.box(IRON, x, 0, f * (d / 2 - 0.012), Math.hypot(st, 2 * y), 0.046, 0.012, { rz: up * Math.atan2(2 * y, st) * DEG, tint, skip: 'lr' }); }
    for (const s of [-1, 1]) k.box(IRON, s * (L / 2 - 0.13), 0, 0, 0.26, w - 0.075, d - 0.004, o);
  }, yaw);
}
function rivet(k, x, y, z, s, tint) {
  k.at(chain(T(x, y, z), RX(90 * s)), () => k.lathe(IRON, 0, 0, 0, [[0.024, -0.004], [0.019, 0.011], [0.009, 0.018], [0.001, 0.019]], 7, { tint }));
}
// Cartela de un nudo, con su remachado hacia la calzada (s = lado).
function gusset(k, D, x, s, h, gw, gh, tint, r) {
  k.at(D.M(x, s * LAT, h), () => {
    const z = -s * 0.117;
    k.bbox(IRON, 0, 0, z, gw, gh, 0.022, 0.006, { tint });
    for (let i = 0; i < 5; i++) for (const y of [gh / 2 - 0.06, -gh / 2 + 0.06]) rivet(k, -gw / 2 + 0.07 + i * (gw - 0.14) / 4, y, z - s * 0.011, -s, tint);
    for (const y of [-0.08, 0.08]) for (const e of [-1, 1]) rivet(k, e * (gw / 2 - 0.07), y, z - s * 0.011, -s, tint);
    if (r() < 0.55) { const px = r.r(-gw / 3, gw / 3); k.box('iron_rust', px, -gh / 2 + 0.035, z - s * 0.012, r.r(0.14, 0.34), r.r(0.04, 0.09), 0.003); for (let i = 0; i < 2; i++) { const l = r.r(0.1, 0.34); k.box('iron_rust', px + r.r(-0.08, 0.08), -gh / 2 - l / 2 + 0.02, z - s * 0.012, r.r(0.008, 0.02), l, 0.002); } }
  });
}

function nest(k, r) {
  for (let j = 0; j < 46; j++) { const a = r.r(0, 6.283), v = r(), R = 0.06 + v * 0.085; k.sphere('soil', Math.cos(a) * R * 0.75, -0.22 + v * 0.17, Math.sin(a) * R, r.r(0.022, 0.036), 6, { tint: [1.1, 0.95, 0.8] }); }
  k.sphere('soil', 0, -0.17, 0, 0.09, 8, { sy: 0.7 });
  for (const [x, z] of [[-0.04, -0.06], [0.05, 0.01], [-0.02, 0.07]]) { k.sphere('steel_dark', x, -0.035, z, 0.035, 8, { tint: [0.5, 0.5, 0.6] }); k.box('paint_yellow', x - 0.032, -0.03, z, 0.03, 0.012, 0.022); }
  k.tube('rope', [[0.05, -0.12, 0.1], [0.08, -0.24, 0.16], [0.07, -0.33, 0.15]], 0.004, 4);
}

function truss(k, q) {
  const { D, F } = frame(q), X = trussNodes(q), r = rng(1962), N = X.length - 1;
  const tone = () => { const v = r.r(0.86, 1.12); return [v, v * r.r(0.96, 1.03), v * r.r(0.95, 1.02)]; };
  const node = (i, s, h) => D.at(X[i], s * LAT, h);
  const top = (i, s) => node(i, s, TOP[i]);
  for (const s of [-1, 1]) {
    // Cordón inferior y apoyos sobre las pilas
    for (let i = 0; i < N; i++) { const t = tone(); bar(k, IRON, node(i, s, 0.09), node(i + 1, s, 0.09), 0.42, 0.28, { tint: t }); bar(k, IRON, node(i, s, 0.315), node(i + 1, s, 0.315), 0.03, 0.36, { tint: t }); }
    for (let i = 0; i <= N; i++) {
      k.at(D.M(X[i], s * 3.38, 0), () => { k.box(IRON, 0, -0.34, 0, 0.24, 0.45, 0.76, { tint: tone() }); k.box('steel_dark', 0, -0.58, s * 0.16, 0.3, 0.04, 0.3); });
      if (i % 5 === 0) k.at(D.M(X[i], s * 3.5, 0), () => { k.box('steel_dark', 0, -0.9, 0, 0.5, 0.62, 0.5); k.box('concrete_old', 0, -1.36, -s * 0.2, 0.8, 0.34, 1.1); });
    }
    // Cordón superior y testeros inclinados
    for (let i = 1; i < N - 1; i++) { const t = tone(); bar(k, IRON, top(i, s), top(i + 1, s), 0.28, 0.30, { tint: t }); bar(k, IRON, node(i, s, TOP[i] + 0.15), node(i + 1, s, TOP[i + 1] + 0.15), 0.03, 0.40, { tint: t }); }
    for (const [a, b] of [[0, 1], [N, N - 1]]) { const p = node(a, s, 0.2), e = top(b, s); built(k, p, e, 0.38, 0.30, tone()); bar(k, IRON, [p[0], p[1] + 0.22, p[2]], [e[0], e[1] + 0.22, e[2]], 0.03, 0.40); }
    for (let i = 1; i < N; i++) {
      built(k, node(i, s, 0.28), node(i, s, TOP[i] - 0.12), 0.26, 0.22, tone(), { yaw: D.ry(X[i]) });
      gusset(k, D, X[i], s, 0.47, 0.92, 0.46, tone(), r);
      gusset(k, D, X[i], s, TOP[i] - 0.28, 0.86, 0.42, tone(), r);
    }
    // Diagonales: suben hacia la pila más cercana; el paño central de cada vano va en aspa
    for (let i = 1; i < N - 1; i++) {
      const j = i % 5, up = () => built(k, node(i, s, 0.4), node(i + 1, s, TOP[i + 1] - 0.3), 0.17, 0.15, tone(), { step: 0.44, faces: [-s] }), down = () => built(k, node(i, s, TOP[i] - 0.3), node(i + 1, s, 0.4), 0.17, 0.15, tone(), { step: 0.44, faces: [-s] });
      if (j < 2) down(); else if (j > 2) up(); else { bar(k, IRON, node(i, s * 1.018, 0.4), node(i + 1, s * 1.018, TOP[i + 1] - 0.3), 0.13, 0.03); bar(k, IRON, node(i, s * 0.982, TOP[i] - 0.3), node(i + 1, s * 0.982, 0.4), 0.13, 0.03); }
    }
  }
  // Arriostrado: travesaños en celosía, aspas dobles (rombos) y cartabones
  for (let i = 2; i < N - 1; i++) {
    const h = TOP[i], t = tone();
    k.at(D.M(X[i], 0, h), () => {
      for (const y of [-0.08, -0.56]) k.bbox(IRON, 0, y, 0, 0.16, 0.09, 6.92, 0.01, { tint: t });
      const n = 18, st = 6.8 / n;
      for (let j = 0; j < n; j++) { const z = -3.4 + (j + 0.5) * st, dy = j % 2 ? 0.44 : -0.44; k.box(IRON, j % 2 ? 0.012 : -0.012, -0.32, z, 0.014, 0.055, Math.hypot(st, dy), { rx: Math.atan2(-dy, st) * DEG, tint: t }); }
      for (const s of [-1, 1]) {
        bar(k, IRON, [0, -1.5, s * 3.44], [0, -0.6, s * 2.5], 0.09, 0.09);
        k.box(IRON, 0, -0.70, s * 3.28, 0.05, 0.28, 0.32, { tint: t });
        for (const z of [3.15, 2.85]) rivet(k, -0.02, -0.08, s * z, 1, t);
      }
    });
  }
  for (let i = 1; i < N - 1; i++) {
    const h0 = TOP[i], h1 = TOP[i + 1];
    for (const [a, b, dh] of [[-LAT, 0, -0.03], [0, -LAT, -0.07], [0, LAT, -0.03], [LAT, 0, -0.07]]) bar(k, IRON, D.at(X[i], a, h0 + dh), D.at(X[i + 1], b, h1 + dh), 0.05, 0.13, { tint: tone() });
    bar(k, IRON, D.at(X[i], 0, h0 - 0.12), D.at(X[i + 1], 0, h1 - 0.12), 0.11, 0.1);
  }
  // Portales de entrada y salida, con la placa del nombre y el año
  for (const [a, b, face] of [[0, 1, -90], [N, N - 1, 90]]) {
    const t = (4.05 - 0.2) / (TOP[b] - 0.2), xl = lerp(X[a], X[b], t), t2 = (5.0 - 4.05);
    const low = (z) => D.at(xl, z, 4.1), high = (z) => D.at(X[b], z, TOP[b] - 0.05);
    bar(k, IRON, low(-LAT), low(LAT), 0.14, 0.16); bar(k, IRON, high(-LAT), high(LAT), 0.18, 0.2);
    for (let j = 0; j < 8; j++) { const z0 = -3.4 + j * 0.85, z1 = z0 + 0.85; bar(k, IRON, low(z0), high(z1), 0.05, 0.07); bar(k, IRON, low(z1), high(z0), 0.07, 0.05); }
    for (const s of [-1, 1]) { bar(k, IRON, D.at(xl + (a ? 0.9 : -0.9), s * 3.46, 3.15), D.at(xl, s * 2.55, 4.08), 0.11, 0.1); }
    const out = a ? 0.16 : -0.16;
    k.at(chain(D.M(xl + out, 0, 4.5), RY(face)), () => {
      k.bbox('wood_dark', 0, 0, 0, 2.7, 0.78, 0.07, 0.015);
      for (const [x, y, w, h] of [[0, 0.37, 2.74, 0.05], [0, -0.37, 2.74, 0.05], [-1.345, 0, 0.05, 0.70], [1.345, 0, 0.05, 0.70]]) k.box('brass', x, y, 0.035, w, h, 0.02, { tint: [0.6, 0.55, 0.42] });
      txt(k, 'paint_cream', '白波橋', 0, 0.09, 0.40, 0.04); txt(k, 'paint_cream', '昭和三十七年架', 0, -0.23, 0.15, 0.04);
      for (const x of [-1.1, 1.1]) { k.box(IRON, x, 0.38, -0.02, 0.06, 0.1, 0.04); k.box(IRON, x, -0.36, -0.10, 0.07, 0.07, 0.17); }
    });
    void t2;
  }
  // Placa fundida en el primer montante, a la altura de los ojos
  k.at(chain(D.M(X[1], 3.345, 1.52), RY(180)), () => {
    k.bbox('iron_rust', 0, 0, -0.09, 0.30, 0.46, 0.05, 0.008);
    k.bbox('brass', 0, 0, -0.06, 0.25, 0.41, 0.012, 0.003, { tint: [0.5, 0.46, 0.36] });
    txt(k, 'dark', '白波橋', 0.055, 0, 0.085, -0.052, true); txt(k, 'dark', '昭和三十七年架', -0.055, 0, 0.047, -0.052, true);
    for (const x of [-0.1, 0.1]) for (const y of [-0.18, 0.18]) rivet(k, x, y, -0.055, 1, [0.8, 0.8, 0.8]);
  });
  // Escalera de mano que sube por encima de las vigas y no llega a ningún sitio
  k.at(D.M(X[LADDER], 0, 0), () => {
    const z = 3.34, H = TOP[LADDER] + 2.5;
    for (const x of [-0.22, 0.22]) { k.tube('iron_rust', [[x, 0.95, z], [x, H - 0.2, z], [x, H, z - 0.16], [x, H - 0.12, z - 0.34]], 0.022, 7); for (const y of [1.15, 2.6, 4.2]) k.box('iron_rust', x, y, z + 0.06, 0.035, 0.035, 0.14); }
    for (let y = 1.1; y < H - 0.25; y += 0.28) k.tube(y < 2.3 ? 'steel' : 'iron_rust', [[-0.22, y, z], [0.22, y, z]], 0.014, 6);
    for (let y = 2.7; y < H - 0.5; y += 0.9) { const hoop = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [-Math.cos(t) * 0.34, y, z - Math.sin(t) * 0.62]; }); k.tube('iron_rust', hoop, 0.014, 5); }
    for (const t of [1.05, 2.09]) k.tube('iron_rust', [[-Math.cos(t) * 0.34, 2.7, z - Math.sin(t) * 0.62], [-Math.cos(t) * 0.34, H - 0.65, z - Math.sin(t) * 0.62]], 0.01, 5);
    // En el cuarto peldaño, un cordón rojo atado
    k.tube('cloth_red', [[0.1, 1.94, z], [0.11, 1.955, z - 0.022], [0.12, 1.935, z - 0.022], [0.125, 1.80, z - 0.03], [0.15, 1.66, z - 0.025]], 0.006, 5);
  });
  // Nidos de golondrina bajo los travesaños, con sus polluelos callados y la cal debajo
  for (const [n, i] of NEST_NODES.entries()) {
    const s = n % 2 ? 1 : -1;
    k.at(D.M(X[i], s * 3.02, TOP[i] - 0.56), () => nest(k, r));
    k.at(D.M(X[i], s * 3.4, 0.316), () => { for (let j = 0; j < 7; j++) k.box('paint_cream', r.r(-0.2, 0.2), 0.002 + j * 0.0003, r.r(-0.08, 0.08), r.r(0.03, 0.09), 0.003, r.r(0.02, 0.06), { ry: r.r(0, 90), skip: 'd' }); });
  }
  // Otro a la altura de la vista, en el tercer montante
  k.at(chain(D.M(X[NEST_LOW], 3.335, 2.32), T(0, 0.2, 0)), () => nest(k, r));
  // Nido grande de ramas encima de un nudo alto
  k.at(D.M(X[5], -3.5, TOP[5] + 0.155), () => { for (let i = 0; i < 90; i++) { const a = r.r(0, 6.283), R = r.r(0.10, 0.24), y = r.r(0.01, 0.12), t = a + r.r(1.1, 2.1), l = r.r(0.15, 0.34); k.tube('bark', [[Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(a) * R + Math.cos(t) * l, y + r.r(-0.02, 0.04), Math.sin(a) * R + Math.sin(t) * l]], 0.011, 4); } k.sphere('bark', 0, 0.04, 0, 0.25, 9, { sy: 0.4 }); });
  // Lámparas colgadas de los travesaños (se encienden al anochecer)
  for (const i of [3, 8, 12]) k.at(D.M(X[i], 0, TOP[i] - 0.6), () => { k.cyl('steel_dark', 0, -0.22, 0, 0.012, 0.012, 0.24, 5); k.lathe('iron_rust', 0, -0.42, 0, [[0.24, 0], [0.2, 0.07], [0.07, 0.17], [0.03, 0.22]], 14, { both: true }); k.cyl('steel_dark', 0, -0.37, 0, 0.024, 0.024, 0.16, 6); k.sphere('lantern_paper', 0, -0.41, 0, 0.065, 8); k.light(0, -0.55, 0, [1, 0.72, 0.40], 1.6, 11); });
  // Cable de luz por dentro del cordón superior, con sus grapas
  for (let i = 1; i < N - 1; i++) { const a = D.at(X[i], 3.36, TOP[i] - 0.12), b = D.at(X[i + 1], 3.36, TOP[i + 1] - 0.12); k.tube('dark', Array.from({ length: 7 }, (_, j) => { const t = j / 6; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.16 * 4 * t * (1 - t), lerp(a[2], b[2], t)]; }), 0.011, 5); }

  // ---- Calzada de chapa: planchas remachadas con lágrimas, gastada por las rodadas
  const x0 = X[0] + 0.07, x1 = X[N] - 0.07, np = Math.round((x1 - x0) / 1.8), dx = (x1 - x0) / np;
  for (let i = 0; i < np; i++) {
    const a = x0 + i * dx, b = a + dx;
    k.quad('iron_joint', D.at(a, -2.64, -0.022), D.at(a, 2.64, -0.022), D.at(b, 2.64, -0.022), D.at(b, -2.64, -0.022));
    // Cada plancha en bandas: las dos rodadas están más claras y pulidas
    for (const s of [-1, 1]) {
      const v = r.r(0.86, 1.1);
      for (const [z0, z1, w] of [[0.012, 1.08, 1], [1.08, 1.62, 1.28], [1.62, 2.63, 1]]) {
        const [l0, l1] = s > 0 ? [z0, z1] : [-z1, -z0], t = [v * w, v * w * 0.98, v * w * 0.95];
        k.quad('iron_plate', D.at(a + 0.012, l0, 0), D.at(a + 0.012, l1, 0), D.at(b - 0.012, l1, 0), D.at(b - 0.012, l0, 0), { tint: t });
      }
    }
    k.at(F((a + b) / 2), () => {
      for (const x of [-dx / 2 + 0.07, dx / 2 - 0.07]) for (let z = -2.45; z < 2.5; z += 0.35) k.lathe('iron_plate', x, -0.003, z, [[0.022, 0], [0.015, 0.009], [0.001, 0.012]], 6, { tint: [1.35, 1.25, 1.15] });
    });
  }
  // Juntas dentadas a la entrada y a la salida
  for (const x of [X[0], X[N]]) k.at(F(x), () => fingerJoint(k, 2.75));
}
// Junta de dilatación dentada, de lado a lado de la calzada.
function fingerJoint(k, hw) {
  k.box('iron_joint', 0, 0.002, 0, 0.12, 0.022, hw * 2, { skip: 'd' });
  for (const s of [-1, 1]) {
    k.box('steel_dark', s * 0.117, 0.012, 0, 0.11, 0.016, hw * 2 - 0.004, { skip: 'd' });
    for (let z = -hw + 0.13 + (s > 0 ? 0.11 : 0); z < hw - 0.1; z += 0.22) k.box('steel_dark', s * 0.035, 0.015, z, 0.07, 0.016, 0.085, { skip: 'd' });
  }
}

// ================================================================== TABLERO: juntas, sumideros, pretiles y estelas
function fittings(k, q) {
  const { D, F } = frame(q), X = spans(q);
  for (let i = 9; i < q.length - 6; i += 14) { const x = q[i][0]; if (x > X[0] - 1 && x < X[3] + 1) continue; k.at(F(x), () => fingerJoint(k, 2.62)); }
  for (let x = 64; x < 398; x += 12) {
    if (x > X[0] - 1 && x < X[3] + 1) continue;
    for (const s of [-1, 1]) {
      k.at(F(x, s * 2.87), () => { k.box('dark', 0, 0.012, 0, 0.30, 0.008, 0.19, { skip: 'd' }); for (const z of [-0.105, 0.105]) k.box('steel_dark', 0, 0.022, z, 0.34, 0.014, 0.022, { skip: 'd' }); for (let j = 0; j < 5; j++) k.box('steel_dark', -0.14 + j * 0.07, 0.021, 0, 0.022, 0.012, 0.188, { skip: 'd' }); });
      k.at(D.M(x, s * 3.36, -0.22), () => k.tube('rust', [[0, 0, -s * 0.1], [0, -0.01, s * 0.06], [0, -0.09, s * 0.1]], 0.045, 8));
    }
  }
  // Pretiles de piedra en las dos cabezas, con la placa del nombre
  for (const [x, front] of [[57.9, 1], [398.6, -1]]) for (const s of [-1, 1]) k.at(F(x, s * 3.50), () => {
    k.bbox('concrete_old', 0, -0.42, 0, 0.62, 0.72, 0.56, 0.03);
    k.bbox('stone', 0, 0.02, 0, 0.54, 0.20, 0.50, 0.025);
    k.bbox('stone_cut', 0, 0.72, 0, 0.40, 1.24, 0.38, 0.03);
    k.bbox('stone', 0, 1.40, 0, 0.54, 0.14, 0.50, 0.035);
    k.lathe('brass', 0, 1.46, 0, [[0.14, 0], [0.15, 0.05], [0.10, 0.08], [0.085, 0.12], [0.15, 0.19], [0.14, 0.25], [0.07, 0.31], [0.015, 0.37], [0.001, 0.39]], 16, { tint: [0.45, 0.5, 0.42] });
    // La placa mira a la calzada
    k.at(chain(T(0, 0.76, -s * 0.196), RY(s > 0 ? 180 : 0)), () => { k.bbox('brass', 0, 0, 0, 0.22, 0.86, 0.016, 0.004, { tint: [0.42, 0.42, 0.34] }); txt(k, 'dark', s * front < 0 ? '白波橋' : '昭和三十七年架', 0, 0, s * front < 0 ? 0.17 : 0.096, 0.012, true); });
  });
  // Aviso de altura antes de la celosía
  k.at(F(X[0] - 7, -3.05), () => {
    k.cyl('steel_white', 0, -0.1, -0.22, 0.032, 0.032, 2.5, 8);
    k.at(chain(T(-0.04, 2.25, -0.14), RY(-90)), () => { k.at(RX(90), () => { k.cyl('paint_red', 0, -0.02, 0, 0.34, 0.34, 0.03, 24); k.cyl('paint_cream', 0, -0.005, 0, 0.27, 0.27, 0.022, 24); }); txt(k, 'dark', '3.8m', 0, 0, 0.125, 0.012); for (const e of [1, -1]) k.tri('dark', [-0.05, e * 0.20, 0.019], [0.05, e * 0.20, 0.019], [0, e * 0.12, 0.019]); k.tri('dark', [-0.05, -0.20, 0.019], [0, -0.12, 0.019], [0.05, -0.20, 0.019]); });
  });
}

// ================================================================== APARTADERO
export const PHONE = { x: -3.6, z: -5.34 }, BENCH = { x: 1.4, z: -4.9 };
function bay(k, q) {
  const { D, F } = frame(q), [a, b] = BAY, xm = (a + b) / 2, hl = (b - a) / 2, r = rng(112);
  k.at(F(xm), () => {
    k.bbox('concrete_white', 0, -0.02, -4.57, b - a, 0.30, 2.48, 0.03);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const v = r.r(0.86, 1.05); k.bbox('slab', -hl + 0.46 + i * 0.825, 0.138, -3.76 - j * 0.72, 0.80, 0.044, 0.70, 0.008, { tint: [v, v, v * 0.97] }); }
    k.solid('asfalto', 0, 0.06, -4.40, b - a, 0.20, 2.9);
    for (const x of [-4, 0, 4]) {
      k.box('iron_red', x, -0.30, -4.2, 0.22, 0.28, 3.1);
      bar(k, 'iron_red', [x, -0.40, -5.6], [x, -1.75, -1.35], 0.16, 0.14);
      bar(k, 'iron_red', [x, -0.40, -3.55], [x, -0.95, -3.0], 0.10, 0.08);
    }
    K.railing(k, [[-hl, 0.15, -3.22], [-hl, 0.15, -5.70]], { mat: 'steel_white', h: 0.80, step: 1.24, r: 0.032 });
    K.railing(k, [[-hl, 0.15, -5.70], [0, 0.15, -5.70], [hl, 0.15, -5.70]], { mat: 'steel_white', h: 0.80, step: 1.25, r: 0.032 });
    K.railing(k, [[hl, 0.15, -5.70], [hl, 0.15, -3.22]], { mat: 'steel_white', h: 0.80, step: 1.24, r: 0.032 });
    for (const [x, z, w, d] of [[-hl, -4.42, 0.12, 2.7], [0, -5.74, b - a, 0.12], [hl, -4.42, 0.12, 2.7]]) k.solid('limite', x, 1.2, z, w, 2.4, d);
    // Banco mirando al mar, y lo que alguien dejó encima
    k.at(chain(T(BENCH.x, 0.15, BENCH.z), RY(180)), () => K.bench(k));
    k.solid('muro', BENCH.x, 0.5, BENCH.z, 2.0, 0.8, 0.55);
    k.at(T(BENCH.x - 0.55, 0.60, BENCH.z - 0.03), () => { k.lathe('steel', 0, 0, 0, [[0.055, 0], [0.062, 0.02], [0.062, 0.22], [0.045, 0.26], [0.045, 0.30], [0.001, 0.31]], 16); k.lathe('paint_red', 0, 0.06, 0, [[0.0635, 0], [0.0635, 0.11]], 16); k.tube('dark', [[0.058, 0.2, 0], [0.095, 0.18, 0], [0.095, 0.09, 0], [0.06, 0.07, 0]], 0.009, 5); });
    k.at(T(BENCH.x + 0.35, 0.655, BENCH.z), () => { k.sphere('cloth_indigo', 0, 0, 0, 0.17, 12, { sy: 0.45 }); for (const s of [-1, 1]) k.tube('cloth_indigo', [[0, 0.07, 0], [s * 0.05, 0.13, s * 0.02], [s * 0.11, 0.10, s * 0.05]], [0.026, 0.018, 0.006], 6); });
    k.at(chain(T(BENCH.x - 0.12, 0.612, BENCH.z + 0.08), RY(35)), () => { k.at(RX(-90), () => { k.cyl('paper', 0, -0.002, 0, 0.11, 0.11, 0.006, 18); }); k.box('bamboo', 0.17, 0.001, 0, 0.13, 0.009, 0.018); });
    // Salvavidas colgado de la baranda
    k.at(T(3.4, 0.62, -5.66), () => {
      const ring = (R, n) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 6.283) * R, Math.sin(i / n * 6.283) * R, 0]);
      k.tube('paint_red', ring(0.24, 24), 0.055, 10); for (let i = 0; i < 4; i++) { const t = i * 1.5708 + 0.78; k.tube('paint_cream', [[Math.cos(t - 0.16) * 0.24, Math.sin(t - 0.16) * 0.24, 0], [Math.cos(t) * 0.24, Math.sin(t) * 0.24, 0], [Math.cos(t + 0.16) * 0.24, Math.sin(t + 0.16) * 0.24, 0]], 0.059, 10); }
      k.tube('rope', ring(0.31, 24).map(([x, y], i) => [x * (i % 6 ? 0.96 : 1.02), y * (i % 6 ? 0.96 : 1.02), 0.02]), 0.009, 5);
      k.box('steel_white', 0, 0.28, -0.04, 0.05, 0.08, 0.06);
    });
    // Teléfono de socorro: armario abierto y el auricular colgando
    k.at(T(PHONE.x, 0.15, PHONE.z), () => {
      k.cyl('steel_white', 0, -0.04, -0.06, 0.055, 0.055, 1.05, 10);
      const y = 1.28;
      for (const [x, yy, z, sx, sy, sz] of [[0, y, -0.12, 0.52, 0.66, 0.035], [-0.245, y, 0, 0.035, 0.66, 0.24], [0.245, y, 0, 0.035, 0.66, 0.24], [0, y - 0.315, 0, 0.47, 0.035, 0.24], [0, y + 0.315, 0, 0.47, 0.035, 0.24]]) k.bbox('paint_yellow', x, yy, z, sx, sy, sz, 0.008);
      k.bbox('paint_yellow', 0, y + 0.36, 0.01, 0.60, 0.05, 0.34, 0.012);
      k.box('dark', 0, y, -0.099, 0.44, 0.58, 0.006);
      k.bbox('steel_dark', -0.06, y + 0.04, -0.06, 0.20, 0.28, 0.06, 0.012);
      for (let i = 0; i < 12; i++) k.box('steel', -0.105 + (i % 3) * 0.045, y + 0.07 - Math.floor(i / 3) * 0.045, -0.027, 0.028, 0.028, 0.006);
      k.box('steel', -0.06, y + 0.195, -0.05, 0.16, 0.02, 0.06);
      k.box('paper', 0.14, y + 0.12, -0.093, 0.13, 0.20, 0.004); for (let i = 0; i < 6; i++) k.box('dark', 0.14, y + 0.19 - i * 0.03, -0.0895, i ? 0.10 : 0.07, 0.008, 0.002);
      // La puerta, abierta del todo
      k.at(chain(T(0.265, y, 0.12), RY(-18)), () => { k.bbox('paint_yellow', 0.25, 0, 0, 0.50, 0.64, 0.024, 0.006); k.box('glass', 0.25, 0.08, 0.016, 0.36, 0.30, 0.006); write(k, 'paint_red', 'SOS', 0.11, -0.23, 0.11, { w: 0.13 }); k.at(T(0.25, -0.18, 0), () => {}); });
      // Cable en espiral y auricular
      const cord = Array.from({ length: 91 }, (_, i) => { const t = i / 90, w = i * 0.9; return [lerp(-0.12, 0.08, t) + Math.cos(w) * 0.018, y - 0.08 - Math.sin(t * Math.PI * 0.75) * 0.74 + Math.sin(w) * 0.006, 0.04 + t * 0.12 + Math.sin(w) * 0.018]; });
      k.tube('dark', cord, 0.0065, 4);
      k.at(chain(T(0.09, y - 0.62, 0.17), RZ(24), RY(20)), () => { k.tube('paint_black', [[0, -0.11, 0.02], [0, -0.06, 0], [0, 0.06, 0], [0, 0.11, 0.02]], 0.02, 10); for (const e of [-1, 1]) k.at(chain(T(0, e * 0.105, 0.036), RX(90)), () => k.cyl('paint_black', 0, -0.018, 0, 0.038, 0.033, 0.036, 14)); });
      // Rótulo azul en alto, visible viniendo por cualquiera de los dos lados
      k.cyl('steel_white', 0, 1.6, -0.06, 0.03, 0.03, 1.0, 8);
      for (const f of [-90, 0, 90]) k.at(chain(T(0, 2.38, -0.06), RY(f)), () => { if (f === 0) { k.bbox('paint_blue', 0, 0, 0.045, 0.86, 0.30, 0.02, 0.005); txt(k, 'paint_cream', '非常電話', 0, 0, 0.17, 0.058); } else { k.bbox('paint_blue', 0, -0.34, 0.036, 0.22, 0.34, 0.016, 0.004); k.at(T(0, 0, 0.046), () => write(k, 'paint_cream', 'SOS', -0.09, -0.38, 0.065, { w: 0.14 })); } });
      k.sphere('glow_red', 0, 2.64, -0.06, 0.055, 10); k.cyl('steel_dark', 0, 2.55, -0.06, 0.06, 0.06, 0.05, 10);
      k.light(0, 2.7, 0.1, [1, 0.25, 0.18], 0.7, 4, { always: true });
    });
    k.solid('muro', PHONE.x, 0.85, PHONE.z, 0.62, 1.6, 0.34);
  });
  void D;
}

// ================================================================== LA LLEGADA: arcos, puestos y coches
const FEST_RED = [0.82, 0.16, 0.14], FEST_CREAM = [0.98, 0.92, 0.76];
// Farolillo de papel apagado, colgado de su cordel por arriba (origen).
function lantern(k, x, y, z, R, drop, tilt = 0) {
  k.at(chain(T(x, y, z), RX(tilt)), () => {
    k.tube('rope', [[0, 0.01, 0], [0, -drop, 0]], 0.005, 4);
    const H = R * 2.5, y0 = -drop - H;
    k.cyl('paint_black', 0, y0 + H - 0.012, 0, R * 0.55, R * 0.5, 0.032, 12);
    const prof = (t0, t1) => Array.from({ length: 4 }, (_, i) => { const t = lerp(t0, t1, i / 3); return [R * (0.52 + 0.48 * Math.sin(t * Math.PI)) , t * H]; });
    k.lathe('paper', 0, y0, 0, prof(0, 0.24), 14, { tint: FEST_RED });
    k.lathe('paper', 0, y0, 0, prof(0.24, 0.76), 14, { tint: FEST_CREAM });
    k.lathe('paper', 0, y0, 0, prof(0.76, 1), 14, { tint: FEST_RED });
    for (const t of [0.36, 0.5, 0.64]) k.lathe('wood_dark', 0, y0, 0, [[R * (0.52 + 0.48 * Math.sin(t * Math.PI)) + 0.002, t * H - 0.002], [R * (0.52 + 0.48 * Math.sin(t * Math.PI)) + 0.002, t * H + 0.002]], 14);
    k.cyl('paint_black', 0, y0 - 0.02, 0, R * 0.5, R * 0.55, 0.032, 12);
  });
}
const sag = (a, b, dip, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - dip * 4 * t * (1 - t), lerp(a[2], b[2], t)]; });
// Tira de papel en zigzag (shide), plano yz.
function shide(k, x, y, z, s = 1) {
  k.tube('rope', [[x, y + 0.01, z], [x, y - 0.05 * s, z]], 0.003, 3);
  for (let i = 0; i < 3; i++) { const yy = y - 0.05 * s - i * 0.085 * s, zz = z + (i % 2 ? 0.045 : 0) * s; k.quad('petal', [x, yy - 0.10 * s, zz - 0.028 * s], [x, yy - 0.10 * s, zz + 0.028 * s], [x, yy, zz + 0.028 * s], [x, yy, zz - 0.028 * s]); }
}
// Manojo de bambú y pino atado a lo alto de un poste: cada hoja nace de su rama.
function sprigs(k, z, s, r) {
  for (let i = 0; i < 15; i++) {
    const pine = i % 3 === 0, a = r.r(0, 6.283), out = r.r(0.14, 0.40), h = pine ? r.r(0.04, 0.22) : r.r(0.15, 0.68), base = [0, 4.98 + r.r(0, 0.1), z], tip = [Math.cos(a) * out * 0.7, 5.05 + h, z + Math.sin(a) * out + s * 0.06];
    const mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 + 0.09, (base[2] + tip[2]) / 2];
    k.tube('bamboo', [base, mid, tip], [0.016, 0.01, 0.004], 4, { tint: [0.75, 0.85, 0.6] });
    for (let j = 0; j < (pine ? 12 : 7); j++) {
      const p = j % 2 && !pine ? mid : tip, b = r.r(0, 6.283), l = pine ? r.r(0.10, 0.17) : r.r(0.16, 0.28), dx = Math.cos(b), dz = Math.sin(b), w = pine ? 0.008 : 0.026, drop = pine ? r.r(-0.08, 0.1) : r.r(-0.16, -0.02);
      const m = [p[0] + dx * l * 0.5, p[1] + drop * 0.3, p[2] + dz * l * 0.5], e = [p[0] + dx * l, p[1] + drop, p[2] + dz * l], v = r.r(0.75, 1.15), o = { tint: pine ? [v * 0.5, v * 0.7, v * 0.55] : [v, v, v * 0.8] };
      for (const [u, q] of [[m, 1], [m, -1]]) { const side = [u[0] - dz * w * q, u[1], u[2] + dx * w * q]; k.tri('leaf_plain', p, side, e, o); k.tri('leaf_plain', p, e, side, o); }
    }
  }
}
function arch(k, q, x, n) {
  const { F } = frame(q), r = rng(40 + n);
  k.at(F(x), () => {
    for (const s of [-1, 1]) {
      const z = s * 3.26;
      k.bbox('wood_dark', 0, 0.20, z, 0.34, 0.14, 0.24, 0.015);
      k.cyl('wood', 0, 0.2, z, 0.095, 0.08, 5.0, 10);
      for (let i = 0; i < 12; i++) k.lathe('cloth_white', 0, 0.55 + i * 0.28, z, [[0.103, 0], [0.108, 0.14], [0.102, 0.275]], 10, { tint: i % 2 ? FEST_CREAM : FEST_RED });
      bar(k, 'wood', [0.03, 0.35, z + s * 0.02], [0.75, -0.02, s * 3.27], 0.08, 0.06);
      bar(k, 'wood', [-0.03, 0.35, z + s * 0.02], [-0.75, -0.02, s * 3.27], 0.08, 0.06);
      // Pino y bambú atados en lo alto
      sprigs(k, z, s, r);
      for (const y of [4.34, 4.9]) k.lathe('rope', 0, y - 0.07, z, [[0.105, 0], [0.115, 0.03], [0.105, 0.06], [0.115, 0.09], [0.105, 0.12]], 10);
      // Cintas largas que mueve el aire, por fuera del paso
      K.sway(k, 2.8, () => { for (let i = 0; i < 5; i++) { const zz = s * (3.42 + i * 0.055), xx = -0.14 + i * 0.07, l = r.r(1.9, 2.7), c = r.pick([[0.8, 0.18, 0.16], [0.95, 0.9, 0.72], [0.16, 0.34, 0.62], [0.95, 0.66, 0.16]]); k.tube('rope', [[0, 4.9, s * 3.3], [xx, 4.82, zz]], 0.004, 3); k.quad('cloth_white', [xx - 0.03, 4.83 - l, zz], [xx + 0.03, 4.83 - l, zz], [xx + 0.03, 4.83, zz], [xx - 0.03, 4.83, zz], { tess: 0.3, tint: c }); } });
    }
    k.tube('bamboo', [[0, 4.34, -3.62], [0, 4.40, 0], [0, 4.34, 3.62]], 0.055, 9);
    k.tube('bamboo', [[0.02, 4.90, -3.5], [0.02, 4.98, 0], [0.02, 4.90, 3.5]], 0.05, 9);
    for (const z of [-2.5, -1.25, 1.25, 2.5]) k.tube('bamboo', [[0.01, 4.36, z], [0.01, 4.94, z]], 0.022, 6);
    // Tablero central: «fiesta»
    for (const f of [-1, 1]) k.at(chain(T(f * 0.075, 4.67, 0), RY(f * 90)), () => { k.bbox('paint_red', 0, 0, -0.008, 1.06, 0.94, 0.035, 0.012); k.bbox('paper', 0, 0, 0.012, 0.92, 0.80, 0.016, 0.004); txt(k, 'dark', '祭', 0, 0, 0.62, 0.024); });
    // Farolillos apagados y tiras de papel
    for (let i = 0; i < 10; i++) { const z = -2.88 + i * 0.64, yy = 4.37 + 0.05 * (1 - (z / 3.4) ** 2); lantern(k, 0, yy, z, 0.15, 0.10, r.r(-4, 4) + (n === 1 && i === 6 ? 24 : 0)); if (i < 9) shide(k, 0.05, yy, z + 0.32, 1.0); }
  });
}
// Ristra de farolillos a los dos lados, de un arco al siguiente.
function garland(k, q, x0, x1) {
  const { D } = frame(q), n = Math.max(1, Math.round((x1 - x0) / 8)), r = rng(Math.round(x0));
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) if (i && i < n) { const x = lerp(x0, x1, i / n); k.at(D.M(x, s * 3.28, 0), () => { k.cyl('bamboo', 0, 0.1, 0, 0.04, 0.032, 3.35, 8); k.sphere('bamboo', 0, 3.45, 0, 0.04, 8); }); }
    for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), pa = D.at(a, s * 3.28, 3.42), pb = D.at(b, s * 3.28, 3.42), pts = sag(pa, pb, 0.34);
      k.tube('rope', pts, 0.008, 4);
      for (let j = 1; j < 14; j += 2) lantern(k, ...pts[j], 0.095, 0.05, r.r(-6, 6));
    }
  }
}
// Caseta de feria de 2,4 × 1,3 abierta hacia +z. roof: toldo montado; si no, solo los palos.
function stall(k, sign, tint, { roof = true } = {}) {
  const W = 1.16, D = 0.6;
  for (const x of [-W, W]) for (const z of [-D, D]) k.bbox('wood', x, z < 0 ? 1.21 : 1.125, z, 0.075, z < 0 ? 2.46 : 2.29, 0.075, 0.01);
  for (const z of [-D, D]) k.bbox('wood', 0, z < 0 ? 2.41 : 2.25, z, 2.48, 0.06, 0.06, 0.008);
  for (const x of [-W, W]) bar(k, 'wood', [x, 2.39, -D], [x, 2.23, D], 0.05, 0.05);
  k.bbox('wood', 0, 0.84, D - 0.02, 2.40, 0.05, 0.34, 0.01, { grain: 'x' });
  for (const x of [-W, W]) k.box('wood', x, 0.80, 0, 0.055, 0.055, 1.2);
  // Faldón de lona a rayas
  for (let i = 0; i < 12; i++) k.quad('cloth_white', [-1.17 + i * 0.195, 0.10, D + 0.05], [-1.17 + (i + 1) * 0.195, 0.10, D + 0.05], [-1.17 + (i + 1) * 0.195, 0.815, D + 0.02], [-1.17 + i * 0.195, 0.815, D + 0.02], { tint: i % 2 ? FEST_CREAM : tint, tess: 0.3 });
  if (roof) { for (let i = 0; i < 12; i++) K.sway(k, 1.4, () => k.quad('cloth_white', [-1.16 + i * 0.1933, 1.22, -D - 0.062], [-1.16 + (i + 1) * 0.1933, 1.22, -D - 0.062], [-1.16 + (i + 1) * 0.1933, 2.40, -D - 0.062], [-1.16 + i * 0.1933, 2.40, -D - 0.062], { tint: i % 2 ? FEST_CREAM : tint, tess: 0.3 })); }
  if (!roof) { k.at(chain(T(0.1, 2.42, -D), RZ(2)), () => k.at(RZ(90), () => k.cyl('cloth_white', 0, -1.1, 0, 0.075, 0.075, 2.2, 10))); return; }
  for (let i = 0; i < 12; i++) {
    const x0 = -1.34 + i * 0.2233, x1 = x0 + 0.2233, c = i % 2 ? FEST_CREAM : tint;
    k.quad('cloth_white', [x0, 2.25, D + 0.34], [x1, 2.25, D + 0.34], [x1, 2.47, -D - 0.14], [x0, 2.47, -D - 0.14], { tint: c, tess: 0.4 });
    K.sway(k, 0.5, () => { k.quad('cloth_white', [x0 + 0.004, 2.03, D + 0.356], [x1 - 0.004, 2.03, D + 0.356], [x1 - 0.004, 2.252, D + 0.34], [x0 + 0.004, 2.252, D + 0.34], { tint: c, tess: 0.08 }); });
  }
  if (sign) {
    const n = [...sign].length, w = n * 0.34 + 0.2;
    k.at(T(0, 2.64, D - 0.1), () => { k.bbox('wood_dark', 0, 0, -0.012, w + 0.07, 0.46, 0.03, 0.008); k.bbox('paper', 0, 0, 0.008, w, 0.39, 0.016, 0.004); txt(k, 'paint_red', sign, 0, 0, 0.28, 0.02); for (const x of [-w / 3, w / 3]) k.box('wood', x, -0.28, -0.03, 0.035, 0.24, 0.035); });
  }
}
const stool = (k) => { k.bbox('paint_blue', 0, 0.40, 0, 0.30, 0.05, 0.30, 0.012); for (const x of [-1, 1]) for (const z of [-1, 1]) bar(k, 'paint_blue', [x * 0.11, 0.385, z * 0.11], [x * 0.15, 0.005, z * 0.15], 0.035, 0.035); };
function yakisoba(k) {
  const r = rng(88);
  stall(k, '焼きそば', FEST_RED);
  k.bbox('wood', 0.05, 0.845, 0.015, 2.24, 0.04, 0.765, 0.006);
  k.bbox('steel_dark', -0.22, 0.925, 0.05, 1.42, 0.12, 0.70, 0.015); k.box('dark', -0.22, 0.990, 0.05, 1.34, 0.006, 0.62);
  for (let i = 0; i < 4; i++) k.sphere('glow_red', -0.72 + i * 0.33, 0.91, 0.44, 0.018, 6);
  for (let i = 0; i < 90; i++) { const x = -0.45 + r.r(-0.34, 0.34) * r(), z = 0.02 + r.r(-0.24, 0.24), a = r.r(0, 6.283); k.tube('paper', Array.from({ length: 5 }, (_, j) => [x + Math.cos(a + j * 0.7) * j * 0.028, 1.004 + r.r(0, 0.05) * (1 - Math.abs(x + 0.45) * 2), z + Math.sin(a + j * 0.9) * j * 0.026]), 0.006, 4, { tint: [0.72, 0.46, 0.2] }); }
  for (let i = 0; i < 16; i++) k.box(i % 3 ? 'leaf_plain' : 'paint_red', -0.45 + r.r(-0.26, 0.26), 1.03 + r.r(0, 0.025), 0.02 + r.r(-0.2, 0.2), 0.05, 0.006, 0.035, { ry: r.r(0, 180), tint: [1.3, 1.2, 0.8] });
  for (const [x, z, a] of [[0.18, 0.16, -28], [0.26, -0.12, 40]]) k.at(chain(T(x, 1.012, z), RY(a)), () => { k.bbox('steel', 0, 0, 0, 0.13, 0.008, 0.10, 0.002); k.tube('steel', [[0.06, 0, 0], [0.14, 0.035, 0]], 0.008, 5); k.tube('wood', [[0.13, 0.03, 0], [0.26, 0.075, 0]], 0.017, 8); });
  for (const [x, c] of [[0.72, [0.30, 0.16, 0.08]], [0.85, [0.85, 0.75, 0.45]], [0.98, [0.7, 0.1, 0.06]]]) k.at(T(x, 0.865, 0.55), () => { k.lathe('paper', 0, 0, 0, [[0.045, 0], [0.048, 0.02], [0.048, 0.17], [0.018, 0.21], [0.018, 0.24], [0.001, 0.25]], 12, { tint: c }); k.cyl('paint_red', 0, 0.24, 0, 0.02, 0.016, 0.03, 8); });
  for (let i = 0; i < 7; i++) k.bbox('paper', 0.88, 0.868 + i * 0.012, 0.30 + r.r(-0.008, 0.008), 0.24, 0.010, 0.16, 0.002, { ry: r.r(-6, 6) });
  k.at(T(1.40, 0, -0.30), () => C.propane(k, 1));
  k.tube('dark', [[1.40, 1.22, -0.30], [1.25, 0.65, -0.25], [0.8, 0.62, -0.1], [0.45, 0.9, 0.0]], 0.012, 5);
  for (const [x, z, a] of [[-0.35, 0.06, 12], [-0.6, -0.08, 75], [-0.12, 0.1, -50]]) k.at(chain(T(x, 1.05, z), RY(a)), () => k.quad('steam', [-0.22, 0, 0], [0.22, 0, 0], [0.34, 0.95, 0], [-0.12, 0.95, 0], { unit: true }));
  lantern(k, -1.05, 2.255, 0.935, 0.12, 0.06); lantern(k, 1.05, 2.255, 0.935, 0.12, 0.06, 8);
}
function goldfish(k) {
  const r = rng(61);
  stall(k, '金魚すくい', [0.18, 0.40, 0.72]);
  // Pila azul sobre cajas, delante del mostrador
  for (const x of [-0.6, 0.6]) k.at(T(x, 0, 1.05), () => C.bottleCrate(k));
  k.at(T(0, 0.30, 1.05), () => {
    k.bbox('paint_blue', 0, 0.015, 0, 1.70, 0.04, 0.72, 0.008);
    for (const [x, z, w, d] of [[0, 0.355, 1.70, 0.035], [0, -0.355, 1.70, 0.035], [0.835, 0, 0.035, 0.68], [-0.835, 0, 0.035, 0.68]]) k.bbox('paint_blue', x, 0.13, z, w, 0.22, d, 0.01);
    k.quad('water_still', [-0.82, 0.17, 0.34], [0.82, 0.17, 0.34], [0.82, 0.17, -0.34], [-0.82, 0.17, -0.34]);
    for (let i = 0; i < 17; i++) { const x = r.r(-0.72, 0.72), z = r.r(-0.27, 0.27), black = i % 7 === 3, c = black ? [0.15, 0.15, 0.18] : [1, r.r(0.5, 0.9), 0.3], m = black ? 'dark' : 'paint_red';
      k.at(chain(T(x, 0.174, z), RY(r.r(0, 360)), S(1.45)), () => { k.sphere(m, 0, 0, 0, 0.024, 8, { sy: 0.45 }); k.sphere(m, 0.02, 0, 0, 0.018, 8, { sy: 0.45, tint: c }); k.tri(m, [-0.018, 0.004, 0], [-0.062, 0.004, 0.024], [-0.062, 0.004, -0.024]); k.tri(i % 3 ? m : 'petal', [-0.022, 0.003, 0], [-0.062, 0.003, 0.024], [-0.062, 0.003, -0.024]); });
    }
    // Cedazos de papel rotos y el cuenco
    for (const [x, z, a] of [[-0.55, 0.355, 20], [0.42, 0.355, -65], [0.15, -0.1, 130]]) k.at(chain(T(x, z > 0.3 ? 0.255 : 0.18, z), RY(a)), () => { k.tube('paint_cream', Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * 6.283) * 0.065, 0, Math.sin(i / 16 * 6.283) * 0.065]), 0.007, 5); k.box('paint_cream', 0.12, 0, 0, 0.11, 0.009, 0.018); k.tri('paper', [-0.06, 0, 0], [-0.01, 0, -0.06], [0.015, 0, -0.01]); });
    k.lathe('paint_cream', 0.62, 0.255, 0.355, [[0.001, 0], [0.05, 0.004], [0.08, 0.05], [0.085, 0.055], [0.072, 0.05], [0.045, 0.012], [0.001, 0.012]], 14);
  });
  // Bolsas con peces colgadas del larguero
  for (const [x, i] of [[-0.75, 0], [-0.52, 1], [0.7, 2]]) k.at(T(x, 2.25, 0.63), () => { k.tube('rope', [[0, 0, 0], [0, -0.38, 0]], 0.004, 3); k.lathe('glass', 0, -0.60, 0, [[0.001, 0], [0.055, 0.015], [0.07, 0.07], [0.05, 0.14], [0.012, 0.21], [0.03, 0.235]], 10); k.sphere('paint_red', 0.01 * i - 0.01, -0.55, 0, 0.022, 8, { sy: 0.55 }); k.tri('paint_red', [0.028, -0.55, 0], [0.055, -0.53, 0], [0.055, -0.57, 0]); });
  k.at(chain(T(0.35, 0, -0.1), RY(30)), () => stool(k));
}
// Puesto de molinillos: las cabezas giran solas (objetos aparte, en story). Aquí van los palos.
export const PINS = [[-0.86, 1.30], [-0.52, 1.62], [-0.17, 1.38], [0.17, 1.70], [0.52, 1.34], [0.86, 1.58], [-0.69, 1.95], [0.0, 2.0], [0.69, 1.93]].map(([x, y], i) => ({ x, y, z: i > 5 ? 0.52 : 0.72, c: i % 2 }));
function pinwheels(k) {
  stall(k, 'かざぐるま', [0.20, 0.55, 0.36]);
  for (const p of PINS) { k.tube('bamboo', [[p.x * 0.88, 0.87, p.z - 0.06], [p.x, p.y, p.z - 0.022]], 0.011, 6); }
  k.at(chain(T(0, 0.93, 0.63), RZ(90)), () => k.cyl('bamboo', 0, -1.05, 0, 0.085, 0.085, 2.1, 12, { tint: [1.2, 1.05, 0.7] }));
  for (const x of [-0.7, 0, 0.7]) k.lathe('rope', x, 0.93, 0.63, [[0.09, -0.02], [0.095, 0], [0.09, 0.02]], 12);
  for (let i = 0; i < 3; i++) k.at(chain(T(-0.55 + i * 0.5, i === 2 ? 0.15 : 0, i === 2 ? 0.05 : 0.1), RY(i * 11 - 8)), () => { k.bbox('paper', i === 2 ? -0.25 : 0, 0.08, 0, 0.40, 0.16, 0.30, 0.012, { tint: [0.9, 0.75, 0.55] }); });
  // Caretas colgadas del larguero
  for (const [x, c] of [[-0.75, 'paper'], [-0.25, 'paint_red'], [0.25, 'paper'], [0.75, 'paint_yellow']]) k.at(T(x, 1.92, -0.52), () => {
    k.sphere(c, 0, 0, 0, 0.12, 14, { sy: 1.12 });
    for (const s of [-1, 1]) { k.tri(c, [s * 0.04, 0.10, 0.08], [s * 0.13, 0.07, 0.05], [s * 0.115, 0.22, 0.05]); k.tri(c, [s * 0.04, 0.10, 0.08], [s * 0.115, 0.22, 0.05], [s * 0.13, 0.07, 0.05]); k.box('dark', s * 0.045, 0.025, 0.117, 0.035, 0.012, 0.008, { rz: s * 22 }); k.box('paint_red', s * 0.07, -0.025, 0.105, 0.04, 0.008, 0.008, { rz: s * -12 }); }
    k.sphere('dark', 0, -0.035, 0.125, 0.012, 6); k.tube('rope', [[0, 0.12, 0], [0, 0.50, -0.08]], 0.004, 3);
  });
}
function halfBuilt(k) {
  stall(k, null, [0.95, 0.66, 0.18], { roof: false });
  k.at(T(-0.55, 0, 0.1), () => C.woodCrate(k)); k.at(chain(T(0.1, 0, 0.2), RY(14)), () => C.woodCrate(k));
  k.at(T(-0.5, 0.25, 0.1), () => { for (let i = 0; i < 4; i++) lantern(k, -0.15 + i * 0.1, 0.28 + (i % 2) * 0.03, (i % 2) * 0.1 - 0.05, 0.09, 0.02, 0); });
  // Mesa plegada apoyada y escalera de tijera
  k.at(chain(T(0.75, 0.0, 0.76), RX(-12)), () => { k.bbox('wood_grey', 0, 0.45, 0, 0.9, 0.88, 0.035, 0.008); for (const x of [-0.38, 0.38]) k.box('steel_dark', x, 0.45, 0.03, 0.025, 0.72, 0.022); });
  k.at(chain(T(-1.55, 0, 0.35), RY(25)), () => { for (const z of [-1, 1]) for (const x of [-1, 1]) bar(k, 'paint_cream', [x * 0.2, 0.01, z * 0.34], [x * 0.14, 1.25, z * 0.04], 0.045, 0.03); for (let i = 1; i < 4; i++) for (const z of [-1, 1]) k.box('paint_cream', 0, i * 0.31, z * (0.34 - i * 0.075), 0.38 - i * 0.02, 0.03, 0.09); k.box('paint_cream', 0, 1.27, 0, 0.36, 0.035, 0.14); k.tube('steel_dark', [[0.08, 1.31, 0], [0.08, 1.31, 0.14]], 0.012, 5); k.box('steel_dark', 0.08, 1.31, 0.16, 0.10, 0.035, 0.035); });
}

// Prisma de perfil convexo (x, y), antihorario, con el canto achaflanado; half(y) es la semianchura a cada altura.
function prism(k, mat, prof, half, b, o) {
  const n = prof.length, cx = prof.reduce((s, p) => s + p[0], 0) / n, cy = prof.reduce((s, p) => s + p[1], 0) / n;
  const inner = prof.map(([x, y]) => { const dx = cx - x, dy = cy - y, l = Math.hypot(dx, dy); return [x + dx / l * b * 1.35, y + dy / l * b * 1.35]; });
  for (const s of [-1, 1]) {
    const F = inner.map(([x, y]) => [x, y, s * half(y)]), R = prof.map(([x, y]) => [x, y, s * (half(y) - b)]);
    for (let i = 1; i < n - 1; i++) k.tri(mat, F[0], F[s > 0 ? i : i + 1], F[s > 0 ? i + 1 : i], o);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (s > 0) k.quad(mat, R[i], R[j], F[j], F[i], o); else k.quad(mat, F[i], F[j], R[j], R[i], o); }
  }
  for (let i = 0; i < n; i++) { const a = prof[i], c = prof[(i + 1) % n], za = half(a[1]) - b, zc = half(c[1]) - b; k.quad(mat, [a[0], a[1], za], [a[0], a[1], -za], [c[0], c[1], -zc], [c[0], c[1], zc], o); }
}
function carWheel(k) { // eje en z, cara hacia +z
  k.at(RX(90), () => {
    k.lathe('dark', 0, -0.09, 0, [[0.19, 0.01], [0.25, 0], [0.285, 0.035], [0.29, 0.09], [0.285, 0.145], [0.25, 0.18], [0.19, 0.17]], 20);
    k.lathe('steel', 0, -0.09, 0, [[0.19, 0.17], [0.185, 0.19], [0.15, 0.165], [0.06, 0.175], [0.05, 0.20], [0.001, 0.205]], 20);
  });
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.box('dark', Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.078, 0.05, 0.05, 0.012, { rz: a * DEG }); }
}
// Furgoneta pequeña de pueblo, morro hacia +x. door: puerta del conductor abierta (lado +z).
function keiVan(k, tint, { door = false, hazard = false, plate = '35-19' } = {}) {
  const paint = { tint }, H0 = () => 0.72, H1 = (y) => 0.70 - (y - 0.98) * 0.09;
  prism(k, 'paint_car', [[-1.60, 0.38], [1.52, 0.38], [1.66, 0.52], [1.64, 0.86], [1.46, 0.99], [-1.62, 0.99], [-1.66, 0.66]], H0, 0.05, paint);
  prism(k, 'paint_car', [[-1.62, 0.975], [1.30, 0.975], [0.84, 1.72], [0.64, 1.83], [-1.50, 1.84], [-1.62, 1.72]], H1, 0.05, paint);
  // Cristales
  const pane = (pts, s) => { const v = pts.map(([x, y]) => [x, y, s * (H1(y) + 0.004)]), o = { tint: [0.10, 0.15, 0.21] }; if (s > 0) k.quad('tile', v[0], v[1], v[2], v[3], o); else k.quad('tile', v[1], v[0], v[3], v[2], o);
    // Junta de goma y un reflejo en diagonal
    k.tube('dark', [...v, v[0]], 0.016, 5);
    const at = (u, w) => { const p = [0, 1, 2].map((e) => lerp(lerp(v[0][e], v[1][e], u), lerp(v[3][e], v[2][e], u), w)); p[2] += s * 0.002; return p; };
    for (const [u0, u1] of [[0.18, 0.30], [0.36, 0.40]]) { const q = [at(u0, 0.06), at(u1, 0.06), at(u1 + 0.22, 0.94), at(u0 + 0.22, 0.94)]; if (s > 0) k.quad('tile', ...q, { tint: [0.30, 0.42, 0.55] }); else k.quad('tile', q[1], q[0], q[3], q[2], { tint: [0.30, 0.42, 0.55] }); } };
  for (const s of [-1, 1]) {
    if (!(door && s > 0)) pane([[0.16, 1.08], [1.13, 1.08], [0.80, 1.66], [0.16, 1.68]], s);
    pane([[-0.72, 1.08], [0.06, 1.08], [0.06, 1.68], [-0.72, 1.70]], s); pane([[-1.48, 1.08], [-0.82, 1.08], [-0.82, 1.70], [-1.48, 1.70]], s);
    for (const x of [0.11, -0.77]) k.box('dark', x, 0.70, s * 0.722, 0.008, 0.56, 0.003);
    if (!(door && s > 0)) { k.box('dark', 1.18, 0.70, s * 0.722, 0.008, 0.56, 0.003); k.bbox('steel', 0.34, 0.88, s * 0.728, 0.12, 0.028, 0.016, 0.004); }
    k.bbox('steel', -0.52, 0.88, s * 0.728, 0.12, 0.028, 0.016, 0.004);
    k.box('steel_dark', 0, 0.56, s * 0.724, 2.3, 0.045, 0.008);
    // Pasos de rueda y ruedas
    for (const x of [1.10, -1.12]) {
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI, b = (i + 1) / 10 * Math.PI, P = (t, R) => [x + Math.cos(t) * R, Math.max(0.38, 0.29 + Math.sin(t) * R), s * 0.7235]; const o = { n: [0, 0, s] }; if (s > 0) k.quad('dark', P(a, 0.0), P(a, 0.36), P(b, 0.36), P(b, 0.0), o); else k.quad('dark', P(a, 0.36), P(a, 0.0), P(b, 0.0), P(b, 0.36), o); }
      k.tube('paint_car', Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI; return [x + Math.cos(t) * 0.375, 0.34 + Math.sin(t) * 0.335, s * 0.722]; }), 0.022, 6, paint);
      k.at(chain(T(x, 0.29, s * 0.70), s > 0 ? T(0, 0, 0) : RY(180)), () => carWheel(k));
    }
    // Espejos
    k.tube('dark', [[1.16, 1.04, s * 0.69], [1.24, 1.12, s * 0.83]], 0.014, 5); k.bbox('paint_car', 1.24, 1.17, s * 0.85, 0.07, 0.17, 0.11, 0.025, paint); k.box('tile', 1.20, 1.17, s * 0.85, 0.005, 0.13, 0.08, { tint: [0.3, 0.4, 0.5] });
  }
  // Parabrisas, luna trasera y limpiaparabrisas
  { const a = [1.30, 0.975], c = [0.84, 1.72], P = (t, z) => [lerp(a[0], c[0], t) + 0.005, lerp(a[1], c[1], t) + 0.003, z]; k.quad('tile', P(0.10, 0.62), P(0.10, -0.62), P(0.93, -0.57), P(0.93, 0.57), { tint: [0.10, 0.15, 0.20] }); for (const z of [-0.05, 0.42]) k.tube('dark', [P(0.11, z).map((v, i) => v + [0.012, 0.012, 0][i]), P(0.34, z - 0.36).map((v, i) => v + [0.012, 0.012, 0][i])], 0.009, 4); }
  k.quad('tile', [-1.626, 1.12, -0.56], [-1.626, 1.12, 0.56], [-1.626, 1.66, 0.54], [-1.626, 1.66, -0.54], { tint: [0.09, 0.12, 0.16] });
  // Morro y trasera
  for (const [x, w] of [[1.665, 1.30], [-1.665, 1.34]]) k.bbox('steel_dark', x, 0.47, 0, 0.10, 0.18, w, 0.03);
  for (const s of [-1, 1]) {
    k.at(chain(T(1.65, 0.76, s * 0.47), RZ(-90)), () => { k.lathe('steel', 0, -0.02, 0, [[0.09, 0], [0.095, 0.04], [0.078, 0.052]], 16); k.lathe('glass', 0, 0.012, 0, [[0.078, 0.02], [0.05, 0.038], [0.001, 0.045]], 16); });
    k.bbox('paint_red', -1.645, 0.78, s * 0.60, 0.03, 0.24, 0.11, 0.008);
    if (hazard) { k.sphere('glow_warm', 1.665, 0.62, s * 0.62, 0.035, 8); k.sphere('glow_warm', -1.665, 0.63, s * 0.60, 0.035, 8); }
  }
  for (let i = 0; i < 4; i++) k.box('dark', 1.668, 0.80 - i * 0.03, 0, 0.006, 0.012, 0.42);
  for (const [x, f] of [[1.722, 90], [-1.722, -90]]) k.at(chain(T(x, 0.47, 0), RY(f)), () => { k.bbox('paint_yellow', 0, 0, 0, 0.34, 0.15, 0.008, 0.002); txt(k, 'dark', plate, 0, 0, 0.056, 0.007); });
  if (door) {
    // Hueco con el asiento y el volante, y la puerta abierta de par en par
    k.box('dark', 0.66, 0.70, 0.7245, 1.0, 0.56, 0.003); k.quad('dark', [0.16, 0.98, H1(0.98) + 0.004], [1.13, 0.98, H1(0.98) + 0.004], [0.80, 1.66, H1(1.66) + 0.004], [0.16, 1.68, H1(1.68) + 0.004]);
    k.bbox('cloth_indigo', 0.44, 0.72, 0.70, 0.46, 0.13, 0.10, 0.04); k.bbox('cloth_indigo', 0.25, 1.07, 0.69, 0.13, 0.58, 0.09, 0.04);
    k.tube('dark', Array.from({ length: 17 }, (_, i) => [0.93 - Math.sin(i / 16 * 6.283) * 0.07, 1.09 + Math.sin(i / 16 * 6.283) * 0.14, 0.66 + Math.cos(i / 16 * 6.283) * 0.08]), 0.018, 6);
    k.at(chain(T(1.18, 0, 0.73), RY(58)), () => {
      k.bbox('paint_car', -0.52, 0.71, 0, 1.03, 0.60, 0.07, 0.025, paint); k.box('cloth_indigo', -0.52, 0.72, -0.038, 0.86, 0.42, 0.006);
      k.tube('paint_car', [[-0.02, 1.0, 0], [-0.36, 1.64, -0.02], [-1.0, 1.66, -0.02], [-1.02, 1.0, 0]], 0.03, 7, paint);
      k.bbox('steel', -0.86, 0.88, 0.04, 0.12, 0.028, 0.016, 0.004);
    });
  }
  // Baca con lo que no cupo dentro
  for (const z of [-0.54, 0.54]) { k.tube('steel_dark', [[-1.35, 1.93, z], [0.45, 1.93, z]], 0.018, 6); for (const x of [-1.25, 0.35]) k.box('steel_dark', x, 1.87, z, 0.05, 0.11, 0.04); }
  for (const x of [-1.25, -0.5, 0.35]) k.tube('steel_dark', [[x, 1.93, -0.54], [x, 1.93, 0.54]], 0.015, 6);
}
const roofLoad = (k, r, n) => {
  k.at(chain(T(-0.85, 1.95, 0), RY(90)), () => K.suitcase(k, r));
  k.at(T(-0.25, 1.94, 0), () => { for (let i = 0; i < 2; i++) k.bbox(i ? 'cloth_plain' : 'cloth_indigo', 0, 0.09 + i * 0.16, 0, 0.62 - i * 0.06, 0.17, 0.92 - i * 0.08, 0.07); });
  if (n) k.at(chain(T(0.3, 1.94, -0.1), RY(70)), () => K.suitcase(k, r));
  for (const x of [-0.85, -0.25]) k.tube('rope', [[x, 1.92, -0.56], [x, 2.22 + (x > -0.5 ? 0.13 : 0.16), -0.2], [x, 2.22 + (x > -0.5 ? 0.13 : 0.16), 0.2], [x, 1.92, 0.56]], 0.009, 4);
};

// Posiciones de la llegada: [x, lateral, giro]. Los coches salían del pueblo, hacia la carretera.
export const STALLS = { soba: [354.5, -2.25], fish: [363.5, -2.25], pins: [377.5, -2.25], half: [383.5, 2.32] };
export const CARS = [[349.6, 1.45, 180], [358.4, 1.55, 173]];
export const SANDAL = [373.2, -0.35];
function arrival(k, q) {
  const { F } = frame(q), r = rng(211);
  ARCHES.forEach((x, i) => arch(k, q, x, i));
  garland(k, q, ARCHES[0], ARCHES[1]); garland(k, q, ARCHES[1], ARCHES[2]);
  const put = (key, fn, ry = 0, w = 2.4, d = 1.24) => k.at(chain(F(...STALLS[key]), RY(ry)), () => { fn(k); k.solid('muro', 0, 1.0, 0, w, 2.0, d); });
  put('soba', yakisoba); put('fish', (s) => { goldfish(s); s.solid('muro', 0, 0.3, 1.05, 1.75, 0.6, 0.72); }); put('pins', pinwheels); put('half', halfBuilt, 180);
  CARS.forEach(([x, z, ry], i) => k.at(chain(F(x, z), RY(ry)), () => {
    keiVan(k, i ? [0.34, 0.60, 0.80] : [1.0, 0.76, 0.40], { door: i === 1, hazard: true, plate: i ? '16-03' : '35-19' });
    roofLoad(k, r, i === 0);
    k.solid('muro', 0, 0.9, 0, 3.4, 1.8, 1.5);
  }));
  // Lo que se cayó con las prisas
  k.at(chain(F(346.9, 0.85), RY(-35)), () => K.suitcase(k, r));
  k.at(chain(F(347.4, 1.55), RY(60)), () => K.suitcase(k, r));
  k.at(chain(F(355.9, 0.05), RY(20), T(0, 0.15, 0), RZ(86), T(0, -0.02, 0)), () => stool(k));
  k.at(chain(F(361.2, -1.15), RY(40)), () => { k.at(RZ(0), () => k.cyl('paper', 0, 0.002, 0, 0.11, 0.11, 0.006, 18, { tint: [0.9, 0.5, 0.4] })); k.box('bamboo', 0.17, 0.007, 0, 0.13, 0.01, 0.018); });
  k.at(chain(F(368.2, 0.9), RY(120)), () => { k.at(chain(T(0, 0.045, 0), RZ(84)), () => k.lathe('paper', 0, -0.05, 0, [[0.001, 0], [0.028, 0], [0.045, 0.11], [0.048, 0.115], [0.04, 0.11], [0.025, 0.01], [0.001, 0.01]], 12)); k.sphere('paint_red', 0.12, 0.002, 0.04, 0.07, 10, { sy: 0.1 }); });
  // Una sandalia de niño, sola, en mitad de la calzada
  k.at(chain(F(...SANDAL), RY(-64)), () => {
    k.bbox('wood', 0, 0.036, 0, 0.085, 0.022, 0.185, 0.009, { tint: [1.25, 1.1, 0.9] });
    for (const z of [-0.045, 0.045]) k.box('wood_dark', 0, 0.014, z, 0.078, 0.026, 0.02);
    for (const s of [-1, 1]) k.tube('cloth_red', [[0, 0.05, 0.055], [s * 0.022, 0.072, 0.012], [s * 0.038, 0.048, -0.045]], 0.009, 6);
    k.tube('cloth_red', [[0, 0.045, 0.055], [0, 0.068, 0.04]], 0.007, 5);
  });
  // Mesa del recuento junto al último arco, con la hoja y el lápiz
  k.at(chain(F(388.4, -2.45), RY(8)), () => {
    k.bbox('wood', 0, 0.74, 0, 1.0, 0.04, 0.55, 0.01);
    for (const x of [-0.44, 0.44]) for (const z of [-0.22, 0.22]) k.box('steel_dark', x, 0.36, z, 0.03, 0.73, 0.03);
    k.at(chain(T(-0.12, 0.765, 0.03), RY(-7)), () => { k.bbox('wood_dark', 0, 0, 0, 0.25, 0.012, 0.34, 0.003); k.box('paper', 0, 0.009, 0.01, 0.22, 0.006, 0.29); for (let i = 0; i < 9; i++) k.box('dark', -0.01, 0.0125, -0.09 + i * 0.025, 0.14 + (i % 3) * 0.015, 0.001, 0.005); k.box('paint_red', 0.04, 0.013, 0.135, 0.07, 0.001, 0.03); k.box('steel', 0, 0.014, -0.15, 0.09, 0.012, 0.025); });
    k.tube('paint_yellow', [[0.08, 0.766, 0.1], [0.22, 0.766, -0.05]], 0.006, 6);
    k.at(T(0.34, 0.76, -0.08), () => { k.lathe('paint_cream', 0, 0, 0, [[0.03, 0], [0.04, 0.09], [0.036, 0.09], [0.028, 0.008], [0.001, 0.008]], 12); });
    k.at(chain(T(0.05, 0, 0.62), RY(-20)), () => stool(k));
    k.solid('muro', 0, 0.4, 0, 1.0, 0.8, 0.55);
  });
}

export function finPuente(k, q) {
  truss(k, q);
  fittings(k, q);
  bay(k, q);
  arrival(k, q);
}
