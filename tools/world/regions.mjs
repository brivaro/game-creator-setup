// Montaje de las zonas. Cada zona es un Kit con geometría fija, colisiones y luces en coordenadas del mundo.
import * as Puente from './fin_puente.mjs';
import { T, RY, RX, RZ, S, xf, chain, lerp, clamp, smooth, rng, fbm, spline, linear, offset, len, sub, norm } from './lib.mjs';
import * as L from './layout.mjs';
import * as K from './kit.mjs';
import { harborBoat, quayFinish, stairway, DECKS, street, streetOpts, BOOTH_AT, iceLayers, studioLayers } from './fin_calle.mjs';
import * as P_ from './places.mjs'; import * as V_ from './vehicles.mjs'; import * as D_ from './details.mjs'; import { alley } from './alley.mjs'; import { depot } from './depot.mjs'; import { mioRooms, mioGarden, mazePlaces } from './fin_casa.mjs'; import { stationSign, lines } from './glyphs.mjs'; import { works, gaps } from './works.mjs'; import { market } from './market.mjs'; import { farm } from './farm.mjs'; import * as Mar from './fin_mar.mjs'; import * as F_ from './fin_camino.mjs';
import { H, CANAL, TUNNEL, sample, forest, weights } from './terrain.mjs';

export const SCHOOL = [447.5, -310.25, -90], CLOSET = [527.50, 26.44, -455.9]; // x, z y giro de la escuela; rincón del armario de Mio
export const regions = {}; const R = (n) => (regions[n] ||= new K.Kit());
export const scatter = {}; // modelo -> [matrices]
const put = (m, x, y, z, ry = 0, s = 1, sy = s) => (scatter[m] ||= []).push(chain(T(x, y, z), RY(ry), S(s, sy, s)));
const on = (k, x, z, ry, fn, y) => k.at(chain(T(x, y ?? H(x, z), z), RY(ry)), fn);
const face = (dx, dz) => Math.atan2(dx, dz) * 57.2958; // giro que orienta +Z hacia (dx,dz)
const between = (a, b) => L.ROUTE.filter((p) => p[3] >= L.s(a) - 0.01 && p[3] <= L.s(b) + 0.01);

function ribbon(k, p) {
  let acc = 0; const hw = p.hw, q = p.pts, L_ = q.map((v, i) => (i ? (acc += len(sub(v, q[i - 1]))) : 0)), kk = p.hw1 ? L_.map((d) => 1 + (p.hw1 / hw - 1) * smooth(acc - 18, acc - 9, d)) : null, sw = (m, s) => k.sweep(m, q, s, { k: kk }), line = p.id === 'camino' || p.id === 'costera', cut = (m, a, b) => sw(m, [[a, 0], [b, 0]]);
  if (line) { cut(p.mat, -hw, -hw + 0.22); cut('line_paint', -hw + 0.22, -hw + 0.34); cut(p.mat, -hw + 0.34, hw - 0.34); cut('line_paint', hw - 0.34, hw - 0.22); cut(p.mat, hw - 0.22, hw); }
  else if (p.mat === 'cobble' || p.mat === 'concrete_old') { cut('stone_cut', -hw, -hw + 0.28); cut(p.mat, -hw + 0.28, hw - 0.28); cut('stone_cut', hw - 0.28, hw); } else cut(p.mat, -hw, hw);
  sw(p.mat === 'gravel' ? 'soil' : 'concrete_old', [[-hw - 0.05, -0.5], [-hw, 0]]); sw(p.mat === 'gravel' ? 'soil' : 'concrete_old', [[hw, 0], [hw + 0.05, -0.5]]);
  if (p.mat === 'gravel') { const r = rng(q.length), U = offset(q, 1); for (let i = 1; i < q.length - 1; i++) for (const e of [-1, 1]) for (let n = 0; n < 3; n++) { const t = hw * e * r.r(0.82, 1.16), v = q[i], x = v[0] + (U[i][0] - v[0]) * t + r.r(-0.5, 0.5), z = v[2] + (U[i][2] - v[2]) * t + r.r(-0.5, 0.5); put('pebbles', x, Math.abs(t) < hw ? v[1] : H(x, z), z, r.r(0, 360), r.r(0.8, 1.6)); } }
  const w = (i) => hw * (kk ? kk[i] : 1), U = offset(q, 1), l = q.map((v, i) => [v[0] - (U[i][0] - v[0]) * w(i), v[1], v[2] - (U[i][2] - v[2]) * w(i)]), r = q.map((v, i) => [v[0] + (U[i][0] - v[0]) * w(i), v[1], v[2] + (U[i][2] - v[2]) * w(i)]); for (let i = 0; i < q.length - 1; i++) k.solidQuad(p.surf, l[i], r[i], r[i + 1], l[i + 1]);
}
// Límite del recorrido: muro de colisión a dl/dr metros del eje. Siempre coincide con algo visible (valla, agua, seto, muro).
export const BOUNDS = [], MIRRORS = [];
// Calzada y acequia tienen curvas distintas. Las colisiones y los postes comparten el mismo borde.
const irrigation = spline(CANAL.map(([x, , z]) => [x, 2.5, z]), 1.6);
const channelDistance = (x, z) => {
  let best = Infinity;
  for (let i = 1; i < irrigation.length; i++) {
    const [a, , b] = irrigation[i - 1], dx = irrigation[i][0] - a, dz = irrigation[i][2] - b;
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - a - t * dx, z - b - t * dz));
  }
  return best;
};
// Misma triangulación que el terreno cercano. La malla de la orilla tapa el lecho excavado.
function postGround(x, z, d) {
  const a = 2 * Math.floor(x / 2), b = 2 * Math.floor(z / 2), u = (x - a) / 2, v = (z - b) / 2;
  const h00 = H(a, b), h10 = H(a + 2, b), h01 = H(a, b + 2), h11 = H(a + 2, b + 2);
  const ground = ((a + b) / 2 & 1)
    ? (u + v <= 1 ? h00 * (1 - u - v) + h10 * u + h01 * v : h11 * (u + v - 1) + h10 * (1 - v) + h01 * (1 - u))
    : h00 * (1 - Math.max(u, v)) + h11 * Math.min(u, v) + h10 * Math.max(u - v, 0) + h01 * Math.max(v - u, 0);
  const bank = lerp(2.72, sample(x, z, true).h + 0.015, smooth(0.2, 2.6, d - 1.4));
  return d < 5.4 ? Math.max(ground, bank) : ground;
}
export const FIELD_POSTS = [];
function fieldEdge(k, points, route, side) {
  let prev = null;
  for (let i = 0; i < points.length; i++) {
    const [x, , z] = points[i], s = route[i * 2][3], d = channelDistance(x, z);
    if (s > L.s('cruce') - 19 || d < 1.16 || (side > 0 && Math.abs(s - 226) < 2.2)) { prev = null; continue; }
    const y = postGround(x, z, d), top = [x, y + 0.79, z];
    if (i === 0) {
      const start = side < 0 ? [-5.5,-4] : [10.2,-13.4];
      K.guardrail(k, linear([[start[0],postGround(start[0], start[1], 99),start[1]], [x,y,z]], 1.2));
      wallSeg(k, start, [x,z], 1.7, 4);
    }
    FIELD_POSTS.push([x, y, z, d, s, side]);
    k.cyl('wood_grey', x, y - 0.22, z, 0.065, 0.052, 1.30, 10);
    k.cyl('rope', x, y + 0.785, z, 0.062, 0.062, 0.056, 9);
    if (i % 5 === 0) k.cyl('steel_white', x, y + 0.61, z, 0.061, 0.060, 0.085, 10);
    if (prev && channelDistance((prev[0] + x) / 2, (prev[2] + z) / 2) > 1.12) {
      const rope = [];
      for (let j = 0; j <= 6; j++) {
        const t = j / 6;
        rope.push([lerp(prev[0], x, t), lerp(prev[1], top[1], t) - 0.48 * t * (1 - t), lerp(prev[2], z, t)]);
      }
      k.tube('rope', rope, 0.017, 6);
    }
    prev = top;
  }
}
function bound(k, pts, dl, dr, h = 3, gaps = [], edge = null) {
  for (const [sg, f] of [[-1, dl], [1, dr]]) {
    if (f === null) continue; const o = []; for (let i = 0; i < pts.length; i += 2) { const p = pts[i], a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], t = norm([b[0] - a[0], 0, b[2] - a[2]]), d = typeof f === 'function' ? f(p[3]) : f; o.push([p[0] - t[2] * d * sg, p[1], p[2] + t[0] * d * sg]); }
    if (edge) edge(k, o, pts, sg);
    BOUNDS.push(o); for (let i = 0; i < o.length - 1; i++) { const a = o[i], b = o[i + 1], W = Math.hypot(b[0] - a[0], b[2] - a[2]); if (W > 0.05 && !gaps.some((g) => Math.hypot(g[0] - (a[0] + b[0]) / 2, g[1] - (a[2] + b[2]) / 2) < g[2])) k.at(chain(T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), RY(Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.2958)), () => k.solid('limite', 0, h / 2 - 1, 0, W + 0.12, h + 2, 0.2)); }
  }
}
const bump = (s, a, b, v, base, m = 6) => base + (v - base) * smooth(a - m, a, s) * smooth(b + m, b, s);

// ---------------------------------------------------------------- 1. LÍNEA SHIOKAZE
{
  const tr = L.TRACK, chunk = (a, b) => tr.filter((p) => p[2] <= a + 0.1 && p[2] >= b - 0.1);
  for (let z = 1300, i = 0; z > -470; z -= 220, i++) {
    const k = R('via_' + i), q = chunk(z, z - 220); if (q.length < 2) continue;
    k.sweep('gravel', q, [[-2.5, -1.15], [-1.55, -0.30], [1.55, -0.30], [2.5, -1.15]]); for (const s of [-1, 1]) k.sweep('rail', offset(q, s * 0.535), [[-0.06, -0.17], [-0.034, -0.05], [-0.034, 0], [0.034, 0], [0.034, -0.05], [0.06, -0.17]]);
    let c = 0.36; for (let j = 0; j < q.length - 1; j++) { const a = q[j], b = q[j + 1], D = len(sub(b, a)); for (; c < D; c += 0.72) { const p = [0, 1, 2].map((e) => lerp(a[e], b[e], c / D)); k.at(chain(T(p[0], p[1] - 0.235, p[2]), RY(Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * 57.3)), () => k.box('wood_grey', 0, 0, 0, 2.05, 0.15, 0.22, { skip: 'd', tint: [0.62, 0.55, 0.50] })); } c -= D; }
  }
  const pp = tr.filter((p, i) => i % 9 === 4 && !(p[2] < 795 && p[2] > 650) && !(p[2] < 34 && p[2] > -40) && !(p[2] < -225 && p[2] > -255) && p[2] > -440); let prev = null;
  for (const p of pp) { const k = R('via_' + Math.min(8, Math.max(0, Math.floor((1300 - p[2]) / 220)))), x = p[0] - 3.3, y = Math.max(H(x, p[2]), p[1] - 2); on(k, x, p[2], 0, () => { K.pole(k, 8.2 + p[1] - y - 0.9, { can: p[2] % 3 === 0 }); k.box('steel_dark', 1.7, 6.0 + p[1] - y - 0.9, 0, 3.4, 0.07, 0.07); k.tube('steel_dark', [[0.1, 5.2 + p[1] - y - 0.9, 0], [2.6, 6.0 + p[1] - y - 0.9, 0]], 0.025, 5); }, y); const c = [x, y, p[2], p[1]]; if (prev && Math.abs(prev[2] - p[2]) < 60) { K.wires(k, [prev[0], prev[3] + 7.3, prev[2]], [x, p[1] + 7.3, p[2]], 0.5); k.tube('paint_black', [[prev[0] + 3.3, prev[3] + 5.06, prev[2]], [(prev[0] + x) / 2 + 3.3, p[1] + 4.97, (prev[2] + p[2]) / 2], [x + 3.3, p[1] + 5.06, p[2]]], 0.014, 4); } prev = c; }
  // Malecón y barandilla del lado del mar
  for (const [a, b, i] of [[1240, 800, 0], [640, 440, 3], [438, 220, 4], [218, 40, 5], [-34, -222, 6]]) { const k = R('via_' + i), q = tr.filter((p) => p[2] <= a && p[2] >= b).map((p) => [p[0] + 4.6, p[1] - 0.72, p[2]]); if (q.length < 2) continue; k.sweep('concrete_old', q, [[-0.9, -1.2], [-0.35, 0.35], [0.30, 0.35], [0.9, -3.4]], { ends: true }); if (a <= 640) K.railing(k, q.map((p) => [p[0], p[1] + 0.35, p[2]]), { mat: 'steel_white', h: 0.7, step: 3.2 }); }
  const r = rng(3), shore = (z) => { const x0 = L.trackX(z) + 5; for (let x = x0; x < x0 + 46; x += 0.7) if (H(x, z) < 0.35) return x; return null; };
  for (let z = 1236; z > -225; z -= 1.5) { // roca natural en grupos; escolleras cortas solo junto al malecón
    if (z < 800 && z > 645 || z < 40 && z > -36) continue; const x = shore(z), g = fbm(z / 26, 4.2, 3); if (x === null) continue;
    if (g > 0.47) for (let i = 0, n = 1 + Math.floor(r() * 3 * smooth(0.47, 0.6, g)); i < n; i++) { const q = x + r.r(-2.6, 5.5) * (0.4 + g), s = Math.pow(r(), 2.2) * 1.5 + 0.35; put(r() < 0.5 ? 'rock_a' : 'rock_b', q, H(q, z) + s * 0.10, z + r.r(-0.9, 0.9), r.r(0, 360), s); }
    else if (g < 0.40 && z < 640) for (let i = 0; i < 2; i++) { const q = x + r.r(-1.0, 1.8); put('tetrapod', q, Math.max(-0.6, H(q, z)) + 0.3, z + r.r(-0.5, 0.5), r.r(0, 360), r.r(0.85, 1.15)); }
  }
  // Túnel del viaje
  const k = R('via_2'), [z0, z1] = L.TRAIN_TUNNEL; for (const z of [z0, z1]) { const p = tr.find((q) => q[2] <= z), s = z === z0 ? 1 : -1; k.at(chain(T(L.trackX(z), L.trackY(z) - 0.5, z), RY(s > 0 ? 0 : 180)), () => portal(k, 2.35, 4.3)); }
  { const z = L.SOUTH_PORTAL, k0 = R('via_0'); k0.at(T(L.trackX(z), L.trackY(z) - 0.5, z), () => k0.at(RY(180), () => portal(k0, 2.35, 4.3))); k0.sweep('stone', tr.filter((p) => p[2] >= z - 1).map((p) => [p[0], p[1] - 0.5, p[2]]), arch(2.35, 4.3).reverse());
    const cover = [[L.trackX(z), L.trackY(z) - 0.5, z], ...tr.filter(p => p[2] > z + 0.2).map(p => [p[0], p[1] - 0.5, p[2]])];
    k0.sweep('stone', cover, [[-3.85,-1],[-3.85,5.25],[3.85,5.25],[3.85,-1]]);
  }
  const tq = tr.filter((p) => p[2] <= z0 + 1 && p[2] >= z1 - 1).map((p) => [p[0], p[1] - 0.5, p[2]]); k.sweep('stone', tq, arch(2.35, 4.3).reverse());
  // Valle con aldea que se ve desde el tren, y torii en el mar
  const v = R('via_3'); [[-26, 470, 5], [-34, 500, 8], [-24, 528, 11], [-44, 478, 13], [-50, 520, 16]].forEach(([dx, z, sd]) => on(v, L.trackX(z) + dx, z, 90, () => K.house(v, { seed: sd, noLight: true, pots: 0 }))); on(R('via_4'), L.trackX(330) + 42, 330, 90, () => K.torii(R('via_4'), 8.4, 7), -1.3);
  const w = R('via_5'); [[-22, 300, 3], [-19, 150, 6], [-30, 128, 9]].forEach(([dx, z, sd]) => on(w, L.trackX(z) + dx, z, 90, () => K.house(w, { seed: sd, noLight: true, pots: 0 })));
}
export function arch(hw, h, n = 12) { const o = [[-hw, 0], [-hw, h * 0.5]]; for (let i = 1; i < n; i++) { const a = Math.PI - i / n * Math.PI; o.push([Math.cos(a) * hw, h * 0.5 + Math.sin(a) * h * 0.5]); } o.push([hw, h * 0.5], [hw, 0]); return o; }
function portal(k, hw, h) { const A = arch(hw, h, 14), W = hw + 2.2, top = h + 1.7; for (let i = 0; i < A.length - 1; i++) { const [x0, y0] = A[i], [x1, y1] = A[i + 1], q = (x, y) => (Math.abs(x) > hw - 0.01 ? [Math.sign(x) * W, y] : [clamp(x / hw * W * 1.02, -W, W), top]); const a = q(x0, y0), b = q(x1, y1); k.quad('stone', [x0, y0, 0.4], [x1, y1, 0.4], [b[0], b[1], 0.4], [a[0], a[1], 0.4]); k.quad('stone', [x0, y0, -1.6], [x1, y1, -1.6], [x1, y1, 0.4], [x0, y0, 0.4]); } for (const e of [-1, 1]) { k.tri('stone', [e * W, h * 0.5, 0.4], [e * W, top, 0.4], [e * hw * 0.99, h * 0.5, 0.4]); k.tri('stone', [e * W, top, 0.4], [e * W, h * 0.5, 0.4], [e * hw * 0.99, h * 0.5, 0.4]); k.box('stone', e * (W + 0.45), top / 2 - 0.8, -0.2, 0.9, top + 1.6, 1.7, { tess: 1.2 }); } k.box('stone_cut', 0, top + 0.12, 0, W * 2 + 2, 0.34, 1.3); for (let i = 0; i < A.length - 1; i++) { const m = [(A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2]; if (m[1] > h * 0.45) k.box('stone_cut', m[0] * 1.09, h * 0.5 + (m[1] - h * 0.5) * 1.09, 0.44, 0.44, 0.26, 0.14, { rz: Math.atan2(m[1] - h * 0.5, m[0]) * 57.3 }); } }

// ---------------------------------------------------------------- 2. APEADERO DE UMISHIMA
{
  const k = R('apeadero'), F = L.FLOOR, B = 3.2, X0 = 10.2, X1 = 17.6, Z0 = -13.4, Z1 = -1, ph = F - B;
  k.box('concrete_old', 20.0, B + ph / 2 - 0.4, -4, 4.7, ph + 0.8, 56, { tess: 1.4, skip: 'd' }); k.solid('metal_estacion', 20.0, F - 0.5, -4, 4.7, 1, 56); k.box('stone_cut', 22.22, F + 0.012, -4, 0.30, 0.03, 56, { skip: 'd' });
  for (let z = -31.4; z < 23.6; z += 0.6) k.box('line_yellow', 21.45, F + 0.012, z, 0.30, 0.024, 0.32, { skip: 'd' });
  k.box('wood_floor', 13.9, F - 0.55, -7.2, X1 - X0 + 0.16, 1.1, Z1 - Z0 + 0.16, { tess: 1.4, tint: [0.72, 0.68, 0.62] }); k.solid('madera_hueca', 13.925, F - 0.5, -7.2, X1 - X0 + 0.05, 1, Z1 - Z0);
  const wd = 'wood_dark', st = 'stucco', h = 2.75, win = (a, b) => ({ s0: a, s1: b, y0: F + 0.95, y1: F + 2.05, frame: 'wood_dark', fill: 'glass', cross: 0.5, bars: 3, block: true });
  k.wall([X1, Z1], [X1, Z0], F, F + h, 0.14, wd, st, [win(0.6, 2.9), { s0: 3.9, s1: 6.1, y0: F, y1: F + 2.15, frame: 'wood', door: true }, win(6.5, 7.75), win(9.0, 11.8)]);
  k.wall([X0, Z0], [X0, Z1], F, F + h, 0.14, wd, st, [win(0.7, 3.3), { s0: 6.3, s1: 8.5, y0: F, y1: F + 2.15, frame: 'wood', door: true }, win(9.3, 11.6)]); k.wall([X0, Z1], [X1, Z1], F, F + h, 0.14, wd, st, [win(1.6, 3.4), win(4.2, 6.0)]); k.wall([X1, Z0], [X0, Z0], F, F + h, 0.14, wd, st, [win(2.6, 4.8)]);
  k.wall([X0 + 0.07, -9.0], [X1 - 0.07, -9.0], F, F + h, 0.12, st, st, [{ s0: 0.5, s1: 1.5, y0: F, y1: F + 2.05, frame: 'wood', door: true }, { s0: 3.2, s1: 5.6, y0: F + 1.05, y1: F + 1.95, frame: 'wood', bars: 6, fill: 'glass' }]);
  k.box('wood', 13.9, F + h + 0.03, -7.2, X1 - X0, 0.06, Z1 - Z0, { grain: 'y', tess: 1.4 }); for (let z = -12.4; z < -1; z += 1.9) k.box(wd, 13.9, F + h - 0.08, z, X1 - X0, 0.18, 0.13);
  k.at(chain(T(13.9, F + h + 0.02, -7.2), RY(90)), () => K.kawara(k, 14.6, 10.2, 0, 2.5, 'roof_red', { gable: 'stucco', soffit: 0.05 }));
  // marquesina del andén
  for (const z of [-11.5, -6.5, -1.5, 3.5, 8.5]) { k.box(wd, 19.6, F + 1.18, z, 0.15, 2.36, 0.15); k.solid('muro', 19.6, F + 1.2, z, 0.18, 2.4, 0.18); k.box(wd, 19.7, F + 2.27, z, 3.6, 0.13, 0.11); for (const e of [-1, 1]) k.box(wd, 19.6 + e * 0.38, F + 1.95, z, 0.75, 0.08, 0.08, { rz: e * 42 }); } k.box('corrugated', 19.75, F + 2.40, -1.5, 3.9, 0.05, 23, { rz: 2, tess: 1.4 }); k.box('wood', 19.75, F + 2.34, -1.5, 3.7, 0.03, 22.6, { rz: 2 }); k.box('wood_red', 21.68, F + 2.44, -1.5, 0.06, 0.18, 23);
  // letrero (ficticio), reloj parado a las 17:42, bancos, campanillas
  for (const e of [-1, 1]) k.box('steel_dark', 20.0, F + 0.95, 15 + e * 0.95, 0.07, 1.9, 0.07); for (const s of [-1, 1]) k.at(chain(T(20.0, F + 1.45, 15), RY(s * 90), T(0, 0, 0.018)), () => stationSign(k, 1.9, 0.85));
  k.at(chain(T(19.6, F + 1.90, -6.5), RY(0)), () => clock(k, 17, 42)); k.at(chain(T(14.2, F + 2.2, -8.90), RY(0)), () => clock(k, 17, 42, true));
  for (const z of [-3.6, 5.9]) on(k, 18.35, z, 90, () => K.bench(k, 2.0), F); on(k, 12.0, -1.45, 180, () => K.bench(k, 2.4), F); on(k, 16.9, -3.0, -90, () => K.bench(k, 2.0), F);
  for (let i = 0; i < 7; i++) k.at(T(21.2, F + 2.37, -10 + i * 2.6), () => K.furin(k));
  // oficina: mesa, estantes, bastidor de palancas (las palancas son nodos aparte)
  k.bbox('steel_dark', 15.6, F + 0.42, -12.75, 2.2, 0.84, 0.5, 0.02); k.solid('muro', 15.6, F + 0.45, -12.75, 2.2, 0.9, 0.55); k.box('steel', 15.6, F + 0.86, -12.75, 2.1, 0.03, 0.42); k.bbox('wood', 11.4, F + 0.74, -12.6, 1.9, 0.05, 0.8, 0.01); for (const e of [-0.85, 0.85]) k.box('wood', 11.4 + e, F + 0.36, -12.6, 0.06, 0.72, 0.7); k.solid('muro', 11.4, F + 0.4, -12.6, 1.9, 0.8, 0.8); const r = rng(8);
  // Archivador bajo la ventana, con dos baldas y lomos apoyados.
  const shelfX = 17.27, shelfZ = -11.42;
  k.box('wood_dark', shelfX + 0.17, F + 0.44, shelfZ, 0.03, 0.88, 1.76);
  for (const end of [-1, 1]) k.box('wood_dark', shelfX, F + 0.44, shelfZ + end * 0.86, 0.31, 0.88, 0.04);
  k.solid('muro', shelfX, F + 0.44, shelfZ, 0.35, 0.88, 1.76);
  for (let s = 0; s < 3; s++) {
    const level = F + 0.08 + s * 0.39;
    k.box('wood', shelfX, level, shelfZ, 0.31, 0.04, 1.68);
    if (s === 2) break;
    let z = shelfZ - 0.82;
    for (let i = 0; i < 17; i++) {
      const height = r.r(0.23, 0.32), w = r.r(0.045, 0.083);
      k.box(r.pick(['paint_blue', 'paint_green', 'paper', 'paint_red', 'wood_dark']), shelfX, level + 0.02 + height / 2, z + w / 2, 0.25, height, w);
      k.box('paper', shelfX - 0.126, level + 0.09, z + w / 2, 0.003, 0.04, w * 0.7);
      z += w + 0.007;
    }
  }
  k.lathe('steel_white', 11.9, F + 0.77, -12.5, [[0.09, 0], [0.09, 0.03], [0.02, 0.05], [0.02, 0.30], [0.12, 0.33], [0.10, 0.42], [0.001, 0.43]], 14); k.light(11.9, F + 1.6, -12.0, [1, 0.8, 0.5], 0.8, 4, { always: true });
  k.bbox('wood', 13.4, F + 1.55, -8.92, 0.62, 0.84, 0.04, 0.008); D_.stationOffice(k, F); D_.waitingRoom(k, F); F_.stationExtras(k, F); k.light(12.0, F + 2.2, -5, [1, 0.90, 0.74], 1.5, 7.5, { always: true }); k.light(16.0, F + 2.2, -4.4, [0.86, 0.94, 1], 1.3, 6.5, { always: true });
  k.at(T(17.16, F, -8.58), () => { const r2 = rng(84); K.pot(k, 0, 0, 0, r2); K.blob(k, 'leaf_dark', 0, 0.75, 0, 0.30, 20, r2, { cs: 0.34, wind: 0.02 }); });
  // Zócalo, objetos perdidos, paragüero, mesa de lectura y lámparas del vestíbulo
  const wains = (x0, z0, x1, z1) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.abs(x1 - x0), d = Math.abs(z1 - z0); k.box('wood', cx, F + 0.43, cz, Math.max(w, 0.026), 0.86, Math.max(d, 0.026), { grain: 'y', tess: 1.1, tint: [0.80, 0.72, 0.64], skip: 'd' }); k.box(wd, cx, F + 0.885, cz, Math.max(w, 0.05), 0.05, Math.max(d, 0.05)); };
  for (const x of [X0 + 0.083, X1 - 0.083]) { wains(x, -1.10, x, -4.76); wains(x, -7.24, x, -8.90); } wains(X0 + 0.12, -1.083, X1 - 0.12, -1.083); wains(11.92, -8.927, X1 - 0.12, -8.927);
  for (let s = 0; s < 3; s++) k.box('wood', 10.52, F + 0.10 + s * 0.46, -8.08, 0.40, 0.03, 1.36); for (const e of [-0.68, 0.68]) k.box('wood', 10.52, F + 0.56, -8.08 + e, 0.40, 1.12, 0.03); k.solid('muro', 10.52, F + 0.56, -8.08, 0.44, 1.12, 1.4);
  k.lathe('bamboo', 10.52, F + 1.035, -8.38, [[0.21, 0], [0.20, 0.02], [0.105, 0.03], [0.095, 0.11], [0.001, 0.125]], 18, { tint: [1.5, 1.2, 0.9] }); k.bbox('paint_red', 10.52, F + 0.67, -7.72, 0.22, 0.20, 0.30, 0.03); k.bbox('cloth_indigo', 10.52, F + 0.68, -8.30, 0.26, 0.22, 0.40, 0.05); k.bbox('wood', 10.52, F + 0.21, -8.42, 0.28, 0.18, 0.36, 0.01); k.bbox('paper', 10.52, F + 0.18, -7.80, 0.24, 0.13, 0.32, 0.01); k.box('paper', 10.30, F + 1.42, -8.08, 0.012, 0.22, 0.80); k.box('wood', 10.285, F + 1.42, -8.08, 0.02, 0.27, 0.86);
  k.lathe('steel_dark', 10.55, F, -4.35, [[0.17, 0], [0.17, 0.46], [0.155, 0.46], [0.155, 0.04]], 14); for (const [a, b, m] of [[0.05, 0.03, 'cloth_indigo'], [-0.05, 0.06, 'paint_red'], [0.02, -0.07, 'paint_teal']]) { k.tube(m, [[10.55 + a, F + 0.05, -4.35 + b], [10.55 + a * 1.7, F + 0.66, -4.35 + b * 1.7]], [0.018, 0.045], 7); k.tube(m, [[10.55 + a * 1.7, F + 0.66, -4.35 + b * 1.7], [10.55 + a * 1.72, F + 0.672, -4.35 + b * 1.72]], [0.045, 0.008], 7); k.tube('wood', [[10.55 + a * 1.7, F + 0.66, -4.35 + b * 1.7], [10.55 + a * 2.1, F + 0.84, -4.35 + b * 2.1], [10.55 + a * 2.1 + 0.05, F + 0.87, -4.35 + b * 2.1], [10.55 + a * 2.1 + 0.08, F + 0.82, -4.35 + b * 2.1]], 0.012, 6); }
  k.bbox('wood', 12.1, F + 0.38, -2.65, 1.3, 0.045, 0.62, 0.01); for (const [a, b] of [[-0.56, -0.24], [0.56, -0.24], [-0.56, 0.24], [0.56, 0.24]]) k.box('wood', 12.1 + a, F + 0.18, -2.65 + b, 0.05, 0.36, 0.05); k.solid('muro', 12.1, F + 0.2, -2.65, 1.3, 0.42, 0.62); [['paper', -0.32, 0.02, 8], ['paint_blue', 0.02, -0.06, -14], ['paint_cream', 0.05, -0.05, 22]].forEach(([m, a, b, w], i) => k.at(chain(T(12.1 + a, F + 0.41 + (i === 2 ? 0.024 : 0), -2.65 + b), RY(w)), () => k.box(m, 0, 0.011, 0, 0.21, 0.02, 0.29))); k.lathe('paint_teal', 12.55, F + 0.403, -2.7, [[0.04, 0], [0.045, 0.09], [0.038, 0.09], [0.034, 0.01]], 12);
  for (const [x, z] of [[12.0, -5.0], [16.0, -4.4]]) { k.tube('paint_black', [[x, F + 2.80, z], [x, F + 2.34, z]], 0.008, 5); k.lathe('steel_white', x, F + 2.14, z, [[0.20, 0], [0.19, 0.03], [0.06, 0.15], [0.03, 0.21], [0.001, 0.215]], 20, { both: true }); k.sphere('glow_warm', x, F + 2.15, z, 0.055, 10); }
  k.box('cloth_indigo', 16.7, F + 0.011, -6, 0.9, 0.022, 1.7, { skip: 'd', tint: [0.8, 0.8, 0.8] });
  // escalones a la plaza
  for (let i = 0; i < 5; i++) k.box('stone_cut', X0 - 0.35 - i * 0.36, F - 0.095 - i * 0.19 - 0.4, -6, 0.37, 0.19 + 0.8, 3.4); k.solidQuad('adoquin', [X0 - 2.0, B, -4.3], [X0, F, -4.3], [X0, F, -7.7], [X0 - 2.0, B, -7.7]); for (const z of [-4.1, -7.9]) K.railing(k, [[X0 - 0.1, F, z], [X0 - 1.9, B, z]], { h: 0.85, step: 0.9 });
  k.at(chain(T(X0 - 0.06, F + 2.15, -6), RY(-90)), () => { shed(k, 3.9, 1.5, F + 2.15 - B + 0.05); for (const e of [-1.8, 1.8]) { k.box('wood_dark', e, -2.6, 1.35, 0.13, 1.06, 0.13); k.bbox('stone_cut', e, -3.09, 1.35, 0.26, 0.12, 0.26, 0.015); } }); k.box('wood', X0 - 0.11, F + 2.36, -6, 0.05, 0.42, 2.0); k.box('paper', X0 - 0.14, F + 2.36, -6, 0.012, 0.32, 1.86);
  // plaza
  { const road = L.PATHS.find((p) => p.id === 'camino').pts.slice(0, 8), C = [3.4, B, -6.6]; // contorno ovalado; se corta recto contra los escalones y no lleva bordillo en la boca del camino
    K.plaza(k, 'asphalt', 'asfalto', C, (a) => { const c = Math.cos(a), s = Math.sin(a), R = 1 / Math.pow(Math.pow(Math.abs(c) / 5.6, 2.6) + Math.pow(Math.abs(s) / 6.6, 2.6), 1 / 2.6); return c > 0.1 ? Math.min(R, (X0 - 2.0 - C[0]) / c) : R; }, (x, z) => x < X0 - 2.12 && road.every((p) => Math.hypot(p[0] - x, p[2] - z) > 2.2), (x, z, end) => { const [d, h] = road.reduce((m, p) => { const e = Math.hypot(p[0] - x, p[2] - z); return e < m[0] ? [e, p[1]] : m; }, [1e9, 0]); return (h + (end ? -0.30 : 0.013) - B) * smooth(2.7, 1.9, d); }); }
  // Acera de losas al este de la plaza: ahí se apoyan la máquina, las bicicletas, el buzón y la cabina.
  { const r = rng(318); for (let z = -13.4; z < 2.35; z += 0.92) for (const [x0, x1] of [[8.12, 8.86], [8.87, 9.62]]) { const t = r.r(0.84, 1.04); k.bbox('concrete_old', (x0 + x1) / 2, B - 0.19 + r.r(-0.003, 0.002), z + 0.455, x1 - x0, 0.36, 0.905, 0.014, { tint: [t, t, t * 0.97] }); } k.box('stone_cut', 9.70, B - 0.18, -5.52, 0.14, 0.36, 15.8, { tess: 1 }); k.solid('adoquin', 8.87, B - 0.19, -5.52, 1.5, 0.36, 15.75); }
  on(k, 8.7, -11.2, -90, () => D_.vending(k, { seed: 4 }), B); on(k, 8.6, -1.6, -90, () => K.mailbox(k), B); on(k, 6.45, -12.1, -90, () => K.bike(k), B); on(k, 7.45, -12.1, -90, () => K.bike(k), B); on(k, 8.9, 1.6, -90, () => D_.phoneBooth(k), B); K.pole; on(k, -2.5, 3.5, 0, () => K.pole(k, 8, { can: true, lamp: true }), B); on(k, 3.5, 5.4, 160, () => K.signDiamond(k), B);
  K.guardrail(k, linear([[9.8, B, 4.2], [3, B, 6.6], [-4.5, B, 4.2]], 1.2)); for (const [a, b] of [[[9.8, 4.2], [3, 6.6]], [[3, 6.6], [-4.5, 4.2]], [[-4.5, 4.2], [-5.5, -4]], [[9.9, -1], [9.8, 4.2]]]) wallSeg(k, a, b, B);
  for (const [z0, z1] of [[Z1 + 0.05, 24.3], [-32, Z0 - 0.05]]) { K.railing(k, linear([[17.75, F, z0], [17.75, F, z1]], 1.5), { mat: 'steel_white', h: 1.05, step: 1.5 }); wallSeg(k, [17.75, z0], [17.75, z1], F); } wallSeg(k, [22.44, 24.2], [22.44, -32], F); for (const z of [24.2, -32]) { K.railing(k, linear([[17.75, F, z], [22.3, F, z]], 1.5), { mat: 'steel_white', h: 1.05 }); wallSeg(k, [17.7, z], [22.4, z], F); }
  // Cierre de la plaza hasta el arranque de la cuerda, dejando libre la boca del camino.
  for (const [a,b] of [[[-4.5,4.2],[-5.5,-4]]]) {
    const line = linear([[a[0],0,a[1]], [b[0],0,b[1]]], 1.2).map(([x,,z]) => [x,postGround(x,z,99),z]);
    K.guardrail(k, line);
    wallSeg(k, a, b, 1.8, 4);
  }
}
function wallSeg(k, a, b, y, h = 2.6) { const W = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at(chain(T((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), RY(Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 57.2958)), () => k.solid('limite', 0, h / 2, 0, W, h, 0.16)); }
// Une dos límites que no se tocan con algo que se ve: murete, valla de bambú o quitamiedos.
function joint(k, a, b, kind, h = 0.95) { const q = linear([[a[0], 0, a[1]], [b[0], 0, b[1]]], 0.9).map(([x, , z]) => [x, H(x, z), z]); wallSeg(k, a, b, Math.min(q[0][1], q.at(-1)[1]) - 0.4, 3.2); if (kind === 'stone') K.stoneWall(k, q, h, { t: 0.32 }); else if (kind === 'bamboo') K.bambooFence(k, q, h + 0.3, Math.round(a[0] * 3)); else K.guardrail(k, q); }
// Cobertizo de una agua. drop: lo que miden los postes desde el alero.
function shed(k, w, d, drop = 2.1) { k.quad('roof_red', [-w / 2, 0, d], [w / 2, 0, d], [w / 2, 0.55, 0], [-w / 2, 0.55, 0]); k.quad('wood_dark', [w / 2, -0.07, d], [-w / 2, -0.07, d], [-w / 2, 0.48, 0], [w / 2, 0.48, 0]); k.rim('wood_dark', [[-w / 2, 0, d], [w / 2, 0, d], [w / 2, 0.55, 0], [-w / 2, 0.55, 0]], 0.07); for (const e of [-1, 1]) { k.box('wood_dark', e * (w / 2 - 0.15), -drop / 2, d - 0.15, 0.13, drop, 0.13); } k.box('wood_dark', 0, -0.06, d - 0.1, w, 0.13, 0.1); }
function clock(k, hh, mm, one) { for (const s of one ? [1] : [1, -1]) k.at(RY(s > 0 ? 0 : 180), () => k.at(chain(T(0, 0, one ? 0 : 0.05), RX(90)), () => { k.lathe('steel_dark', 0, 0, 0, [[0.28, 0], [0.29, 0.06], [0.265, 0.07], [0.26, 0.045]], 28); k.cyl('paper', 0, 0.02, 0, 0.262, 0.262, 0.022, 28); for (let i = 0; i < 12; i++) k.box('paint_black', Math.sin(i * 0.5236) * 0.222, 0.046, -Math.cos(i * 0.5236) * 0.222, i % 3 ? 0.010 : 0.018, 0.004, i % 3 ? 0.03 : 0.045, { ry: -i * 30 }); const hand = (deg, l, w) => k.at(RY(-deg), () => k.box('paint_black', 0, 0.052, -l / 2 + 0.03, w, 0.004, l)); hand(((hh % 12) + mm / 60) * 30, 0.15, 0.022); hand(mm * 6, 0.215, 0.014); })); if (!one) k.box('steel_dark', 0, 0.38, 0, 0.03, 0.26, 0.03); }

// ---------------------------------------------------------------- 3. ARROZALES Y CRUCE
{
  const k = R('arrozales'), r = rng(12); for (const id of ['camino', 'costera']) ribbon(k, L.PATHS.find((p) => p.id === id));
  // Bancales: lámina de agua, caballones y manto de arroz
  for (const f of L.FIELDS) { k.quad('paddy', [f.x - f.hx, f.y - 0.20, f.z + f.hz], [f.x + f.hx, f.y - 0.20, f.z + f.hz], [f.x + f.hx, f.y - 0.20, f.z - f.hz], [f.x - f.hx, f.y - 0.20, f.z - f.hz]); for (let x = f.x - f.hx + 0.55; x < f.x + f.hx - 0.3; x += 0.62) for (let z = f.z - f.hz + 0.5; z < f.z + f.hz - 0.3; z += 0.5) put('rice', x + r.r(-0.07, 0.07), f.y - 0.32, z + r.r(-0.07, 0.07), r.r(0, 360), r.r(0.85, 1.15), r.r(0.88, 1.12)); }
  // Acequia
  { const q = spline(CANAL.map(([x, , z]) => [x, 2.5, z]), 1.6); for (const s of [-1, 1]) { k.sweep('concrete_old', offset(q, s * 1.25), s < 0 ? [[-0.2, -0.4], [-0.16, 0.30], [0.16, 0.30], [0.16, -1.1]] : [[-0.16, -1.1], [-0.16, 0.30], [0.16, 0.30], [0.2, -0.4]], { ends: true }); }
    { // Orillas: nacen en el murete y se posan sobre el terreno natural, con su misma mezcla de hierba y tierra. Así no se ve dónde acaba cada una.
      const g = k.group('terrain'), Ls = [0, 0.35, 0.8, 1.4, 2.1, 2.8, 3.5, 4.1, 4.5, 4.9], land = (x, z) => sample(x, z, true).h, bank = (l, y, x, z) => lerp(y + 0.22, land(x, z) + 0.015, smooth(0.2, 2.6, l)) - 0.16 * smooth(4.0, 4.5, l) - 0.5 * smooth(4.5, 4.9, l), r = rng(91); // el último palmo se hunde: así no queda rendija con la malla del terreno

      for (const s of [-1, 1]) { const E = Ls.map((l) => offset(q, s * (1.4 + l))), base = g.p.length / 3, nl = Ls.length; q.forEach((c, i) => Ls.forEach((l, e) => { const [x, , z] = E[e][i], d = 0.5, Y = (u, v) => bank(l, c[1], u, v), N = l < 2.2 ? [0, 1, 0] : norm([land(x - d, z) - land(x + d, z), 2 * d, land(x, z - d) - land(x, z + d)]), w = weights(x, z, sample(x, z, true), 1 - N[1]); g.p.push(x, Y(x, z), z); g.n.push(...N); g.uv.push(x, z); g.c.push(...w.slice(0, 4)); g.uv2.push(w[4], 1); }));
        for (let i = 0; i < q.length - 1; i++) for (let e = 0; e < nl - 1; e++) { const a = base + i * nl + e, b = a + 1, c = a + nl, d = c + 1; if (s > 0) g.i.push(a, b, d, a, d, c); else g.i.push(a, d, b, a, c, d); if (e === nl - 2) continue;
          const point = (index) => g.p.slice(index * 3, index * 3 + 3);
          k.solidQuad('hierba', point(a), point(s > 0 ? b : c), point(d), point(s > 0 ? c : b)); }
        for (let e = 0; e < 7; e++) { const l = 0.4 + e * 0.5, o = offset(q, s * (1.4 + l)); o.forEach((p, i) => { if (r() > 0.7) return; const x = p[0] + r.r(-0.25, 0.25), z = p[2] + r.r(-0.8, 0.8); if (sample(x, z).near > 0.35) put(r() < 0.4 ? 'grass_b' : 'grass_a', x, bank(l, q[i][1], x, z) - 0.05, z, r.r(0, 360), r.r(0.8, 1.2)); }); } } } k.sweep('gravel', q, [[-1.1, -1.05], [1.1, -1.05]]); k.sweep('water_still', q.map((p) => [p[0], p[1] - 0.16, p[2]]), [[-1.09, 0], [1.09, 0]]); }
  // Pasarela de servicio. Los dos pretiles de la acequia tienen paso solo bajo el tablero.
  for (const side of [-1, 1]) {
    const lip = offset(irrigation, side * 1.23);
    for (let i = 1; i < lip.length; i++) {
      let [x,,z] = lip[i - 1], [xx,,zz] = lip[i];
      if (Math.max(z,zz) > -81 && Math.min(z,zz) < -77) {
        const cut = (a) => { const t = clamp((a - z) / (zz - z)); return [lerp(x, xx, t), a]; };
        if (z > -76.8 && zz < -76.8) [xx, zz] = cut(-76.8); else if (z > -81.2 && zz < -81.2) [x, z] = cut(-81.2); else continue;
      }
      wallSeg(k, [x,z], [xx,zz], 0.7, 2.13);
      if ((z < -59 && z > -108) || z < -212) {
        K.railing(k, [[x,2.78,z], [xx,2.78,zz]], { h: 0.87, mat: 'steel_dark' });
        wallSeg(k, [x,z], [xx,zz], 2.72, 1.2);
      }
    }
  }
  k.box('wood_grey', -65.2, 2.93, -79, 10.2, 0.20, 4.6, { tess: 1.2 });
  k.solid('madera_hueca', -65.2, 2.65, -79, 10.2, 0.76, 4.6);
  for (const z of [-81.2,-76.8]) {
    K.railing(k, [[-69,3.03,z], [-61,3.03,z]], {h:0.87, mat:'steel_dark'});
    wallSeg(k, [-69,z], [-61,z], 2.84, 1.2);
  }
  // Granja con noria
  on(k, -80, -86, 90, () => K.house(k, { seed: 41, w: 9, d: 7, lit: false, wall: 'stucco' })); on(k, -78, -97.5, 60, () => K.house(k, { seed: 44, w: 5.4, d: 5, floors: 1, wall: 'wood_dark', lit: false })); on(k, -71.5, -92.2, 90, () => K.bench(k)); on(k, -73.2, -78.5, 90, () => D_.vending(k, { mat: 'paint_red', band: 'paint_cream', seed: 9, ramune: true }), 3.05); k.box('concrete', -73.2, 3.05, -78.5, 1.4, 0.06, 2.9); on(k, -70.5, -76.2, 20, () => K.bike(k));
  // Mobiliario del camino
  const cam = L.PATHS.find((p) => p.id === 'camino').pts.map(([x,y,z]) => [x,y,z,L.sAt(x,z)]), road = (i) => cam[Math.floor(i * (cam.length - 1))], side = (p, i, d) => { const a = cam[Math.max(0, cam.indexOf(p) - 2)], b = cam[Math.min(cam.length - 1, cam.indexOf(p) + 2)], t = norm([b[0] - a[0], 0, b[2] - a[2]]); return [p[0] - t[2] * d, p[2] + t[0] * d]; };
  K.poleLine(k, Array.from({ length: 7 }, (_, i) => { const [x, z] = side(road(i / 6 * 0.97 + 0.01), i, 2.9); return { p: [x, H(x, z), z], ry: r.r(-8, 8), o: { can: i % 2 === 0, lamp: i % 2 === 1 } }; }), 0.8);
  for (const [s, lat, f] of F_.SIGNS) { const q = F_.Q(s, lat), y = postGround(q.x, q.z, channelDistance(q.x, q.z)); on(k, q.x, q.z, F_.signTurn(s, lat, f), () => f(k), y); if (f === F_.roadMirror) MIRRORS.push([q.x, y, q.z]); }
  on(k, -44, -56.5, 60, () => { k.box('stone', 0, 0.2, 0, 2.6, 0.6, 1.1); k.at(T(0, 0.5, 0), () => { for (const x of [-0.7, 0, 0.7]) k.at(T(x, 0, 0), () => K.jizo(k, x ? 0.62 : 0.8)); k.at(T(0, 1.35, 0), () => K.kawara(k, 2.9, 1.5, 0, 0.45, 'roof', { gable: 'wood_dark', soffit: -0.04 })); for (const x of [-1.2, 1.2]) k.box('wood_dark', x, 0.65, 0.35, 0.1, 1.35, 0.1); k.box('wood_dark', 0, 0.65, -0.42, 2.5, 1.35, 0.06); }); k.solid('muro', 0, 1, 0, 2.7, 2, 1.2); });
  // Paso a nivel
  k.sweep('wood_grey', linear([[22.35, 3.215, -240], [23.42, 3.215, -240]], 0.5), [[-2.7, -0.2], [-2.7, 0], [2.7, 0], [2.7, -0.2]]); k.sweep('wood_grey', linear([[23.52, 3.215, -240], [24.48, 3.215, -240]], 0.5), [[-2.7, -0.2], [-2.7, 0], [2.7, 0], [2.7, -0.2]]); k.sweep('wood_grey', linear([[24.58, 3.215, -240], [25.65, 3.215, -240]], 0.5), [[-2.7, -0.2], [-2.7, 0], [2.7, 0], [2.7, -0.2]]); k.solid('madera_hueca', 24, 2.7, -240, 3.6, 1.03, 5.4);
  on(k, 20.6, -236.7, -90, () => K.crossingMast(k), 3.2); on(k, 27.4, -243.3, 90, () => K.crossingMast(k), 3.2); for (const [x, z0, z1] of [[20.8, -236.2, -226], [20.8, -243.4, -254], [27.2, -243.8, -254], [27.2, -236.6, -226]]) { K.railing(k, linear([[x, H(x, z0) + 0.05, z0], [x, H(x, z1) + 0.05, z1]], 1.2), { mat: 'steel_white', h: 1.0 }); wallSeg(k, [x, z0], [x, z1], 2.8); }
  for (const [a, b] of [[[20.0, -237.9], [21.2, -236.0]], [[11, -234.6], [20.8, -235.8]], [[20.8, -235.8], [27.2, -236]], [[27.2, -236], [31, -236.7]], [[12, -249.6], [20.8, -244.2]], [[20.8, -244.2], [27.2, -244]], [[27.2, -244], [31, -243.4]]]) wallSeg(k, a, b, 3.1);
  k.at(T(7.6, 3.12, -246.6), () => { k.box('concrete_old', 0, -0.12, 0.1, 3.0, 0.3, 2.2, { skip: 'd' }); k.solid('asfalto', 0, -0.47, 0.1, 3.0, 1, 2.2); for (const x of [-1.35, 1.35]) for (const z of [-0.85, 1.05]) { k.box('wood_dark', x, 1.15, z, 0.12, 2.3, 0.12); k.solid('muro', x, 1.15, z, 0.14, 2.3, 0.14); } k.box('wood_grey', 0, 1.1, -0.86, 2.7, 2.1, 0.05, { grain: 'y', tess: 0.8 }); k.solid('muro', 0, 1.1, -0.86, 2.7, 2.2, 0.1); k.at(chain(T(0, 2.28, -0.95)), () => { k.quad('corrugated', [-1.7, 0, 2.35], [1.7, 0, 2.35], [1.7, 0.34, -0.15], [-1.7, 0.34, -0.15], { tess: 1 }); k.quad('corrugated', [1.7, -0.03, 2.35], [-1.7, -0.03, 2.35], [-1.7, 0.31, -0.15], [1.7, 0.31, -0.15]); }); k.box('paint_red', -1.0, 1.75, -0.80, 0.34, 0.34, 0.03, { rz: 45 }); k.light(0, 1.9, 0.4, [1, 0.72, 0.40], 0.8, 4.5); }); on(k, 45, -236.4, 200, () => K.mirror(k)); on(k, 39, -243.9, -20, () => K.pole(k, 8, { lamp: true }));
  K.guardrail(k, linear([[30, 3.2, -243.4], [56, 4.35, -244.2]], 1.2)); K.guardrail(k, linear([[30, 3.2, -236.8], [56, 4.35, -237.4]], 1.2));
  { const a = L.along(L.s('cruce') - 40), b = L.along(L.s('cruce') - 39), ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.2958 + 90; k.at(chain(T(...a), RY(ry)), () => { for (const s of [-1, 1]) { K.bambooFence(k, [[s * 2.75, -0.1, 0], [s * 5.2, -0.25, 0]], 1.45, 6 + s); k.solid('muro', s * 4.0, 1, 0, 2.6, 2.4, 0.2); k.box('wood_grey', s * 2.68, 0.7, 0, 0.16, 1.7, 0.16); } }); }
  const shoulder = (s) => lerp(6.7, 4.0, smooth(25, 40, s));
  const ditchSide = (s) => {
    const q = cam.reduce((a,b) => Math.abs(a[3]-s) < Math.abs(b[3]-s) ? a : b);
    const limit = Math.max(2.12, channelDistance(q[0], q[2]) - 1.31);
    return bump(s, 107, 124, 24.2, bump(s, L.s('cruce') - 12, L.s('cruce') + 20, 9.5, bump(s, 81, 87, 7.3, Math.min(shoulder(s), limit))), 12);
  };
  bound(k, cam, ditchSide, (s) => bump(s, 223, 229, 5.65, bump(s, L.s('cruce') - 6, L.s('cruce') + 20, 4.5, bump(s, 81, 103, 21, bump(s, 169, 177, 8, shoulder(s)), 13)), 3), 3, [], fieldEdge); bound(k, L.ROUTE.filter((p) => p[0] > 28 && p[0] < 58 && p[2] < -230), 3.7, 3.4);
}
export const RAMUNE = [], FARM = [], RING = [];
// Punto junto al recorrido: s metros, lat metros a la derecha. Devuelve posición y giro con +z mirando al camino.
export const beside = (s, lat) => { const a = L.along(s), b = L.along(s + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l; return { x: a[0] - dz * lat, z: a[2] + dx * lat, y: a[1], ry: Math.atan2(dz * Math.sign(lat), -dx * Math.sign(lat)) * 57.2958 }; };
export const WHEEL = (() => { const q = spline(CANAL.map(([x, , z]) => [x, 2.5, z]), 1.6), t = L.along(L.s('compuertas') + 34); let b = 1; q.forEach((p, i) => { if (i > 0 && i < q.length - 1 && Math.hypot(p[0] - t[0], p[2] - t[2]) < Math.hypot(q[b][0] - t[0], q[b][2] - t[2])) b = i; }); return { p: q[b], ry: face(q[b + 1][0] - q[b - 1][0], q[b + 1][2] - q[b - 1][2]) }; })();
{ // Huellas de gente entre arrozales
  const k = R('arrozales'), r = rng(808), put_ = (s, lat, fn, dy = 0) => { const q = beside(s, lat); on(k, q.x, q.z, q.ry, fn, H(q.x, q.z) + dy); };
  F_.grove(k); F_.roadLife(k);
  { farm(k, { posts: FIELD_POSTS }); const t = beside(82, 3.3); on(k, t.x, t.z, t.ry, () => K.springTub(k), H(t.x, t.z) - 0.04); const p = beside(104, 7.4); on(k, p.x, p.z, 0, () => K.persimmon(k), H(p.x, p.z) - 0.1); FARM.push(t.x, H(t.x, t.z), t.z, t.ry); }
  { const s = L.s('cruce') - 26; K.roadStop(k, (lat, d) => { const q = beside(s + d, lat || 0.001); return [q.x, q.y, q.z]; }); } { const q = spline(CANAL.map(([x, , z]) => [x, 2.5, z]), 1.6), t = L.along(148), p = q.reduce((m, v) => (Math.hypot(v[0] - t[0], v[2] - t[2]) < Math.hypot(m[0] - t[0], m[2] - t[2]) ? v : m)); RING.push(p[0], 2.36, p[2]); }
  put_(66, 3.15, () => D_.vegStand(k, r)); put_(173, 3.4, () => K.hokora(k), -0.05); put_(226, 4.5, () => D_.busStop(k, K.bench)); k.at(chain(T(WHEEL.p[0], 0, WHEEL.p[2]), RY(WHEEL.ry)), () => K.wheelFrame(k, 3.42));
  { const q = spline(CANAL.map(([x, , z]) => [x, 2.5, z]), 1.6), t = L.along(L.s('granja') + 8), p = q.reduce((m, v) => (Math.hypot(v[0] - t[0], v[2] - t[2]) < Math.hypot(m[0] - t[0], m[2] - t[2]) ? v : m)); RAMUNE.push(p[0], 2.34, p[2]); k.at(chain(T(p[0], 2.27, p[2]), RY(face(t[0] - p[0], t[2] - p[2]) - 90)), () => K.ramuneCrate(k, r)); }
}
// ---------------------------------------------------------------- 4. PUENTE BLANCO
export const BRIDGE = spline([[56.5, 4.45, -240.7], ...L.WALK.slice(L.WALK.indexOf(L.at('puente')) + 1, L.WALK.indexOf(L.at('isla'))), [404, 3.95, -283.4]], 2);
{
  const k = R('puente'), q = BRIDGE, hw = 3.0, w = 'concrete_white';
  k.sweep(w, q, [[-hw - 0.35, 0.16], [-hw, 0.16], [-hw, 0], [-hw + 0.25, 0]]); k.sweep('line_paint', q, [[-hw + 0.25, 0], [-hw + 0.37, 0]]); for (const s of Puente.offRoad(q)) k.sweep('asphalt', s, [[-hw + 0.37, 0], [hw - 0.37, 0]]); k.sweep('line_paint', q, [[hw - 0.37, 0], [hw - 0.25, 0]]); k.sweep(w, q, [[hw - 0.25, 0], [hw, 0], [hw, 0.16], [hw + 0.35, 0.16]]);
  k.sweep(w, q, [[hw + 0.35, 0.16], [hw + 0.35, -0.35], [1.7, -0.75], [1.3, -1.9], [-1.3, -1.9], [-1.7, -0.75], [-hw - 0.35, -0.35], [-hw - 0.35, 0.16]]);
  const l = offset(q, -hw), r = offset(q, hw); for (let i = 0; i < q.length - 1; i++) k.solidQuad(Puente.roadSurface(q, (q[i][0] + q[i + 1][0]) / 2), l[i], r[i], r[i + 1], l[i + 1]);
  const mi = q.reduce((b, p, i) => (Math.hypot(p[0] - 230, p[2] + 280) < Math.hypot(q[b][0] - 230, q[b][2] + 280) ? i : b), 0), up = (p) => [p[0], p[1] + 0.16, p[2]];
  for (const s of Puente.northCut(offset(q, -hw - 0.18, 0.16))) K.railing(k, s, { mat: 'steel_white', h: 1.0, step: 2, r: 0.035 }); for (const s of [...gaps(q, offset(q.slice(0, mi - 1), hw + 0.18, 0.16), hw + 0.18), ...gaps(q, offset(q.slice(mi + 3), hw + 0.18, 0.16), hw + 0.18)]) K.railing(k, s, { mat: 'steel_white', h: 1.0, step: 2, r: 0.035 }); void up;
  for (let i = 9; i < q.length - 6; i += 14) { const p = q[i], a = q[i - 1], b = q[i + 1], ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.3; k.at(chain(T(p[0], 0, p[2]), RY(ry)), () => { const top = p[1] - 1.9; k.box(w, 0, top / 2 - 9.2, 0, 1.5, top + 17.6, 3.2, { tess: 3 }); k.box(w, 0, top - 0.40, 0, 2.2, 0.9, 5.2); k.box('concrete_old', 0, 0.35, 0, 1.56, 1.3, 3.26); }); if (i % 28 === 9 && !Puente.inTruss(q, p[0])) k.at(chain(T(p[0], p[1], p[2]), RY(ry + 180), T(0, 0, 3.12)), () => { k.cyl('steel_white', 0, 0.1, 0, 0.07, 0.05, 5.2, 8); k.tube('steel_white', [[0, 5.25, 0], [0, 5.45, -0.5], [0, 5.42, -1.1]], 0.035, 6); k.box('steel_white', 0, 5.40, -1.3, 0.2, 0.08, 0.6); k.box('glow_cool', 0, 5.35, -1.3, 0.15, 0.03, 0.5); k.light(0, 5.0, -1.3, [1, 0.92, 0.78], 1.6, 13); }); }
  // Mirador (lado sur): balcón, banco y peana del telescopio
  { const p = q[mi], a = q[mi - 1], b = q[mi + 1]; k.at(chain(T(p[0], p[1], p[2]), RY(Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.3)), () => { k.box(w, 1, -0.10, hw + 1.97, 7.2, 0.52, 3.22, { tess: 1.6 }); k.solid('asfalto', 1, -0.15, hw + 1.7, 7.2, 0.6, 3.5); K.railing(k, linear([[-2.5, 0.16, hw + 0.2], [-2.5, 0.16, hw + 3.25], [4.5, 0.16, hw + 3.25], [4.5, 0.16, hw + 0.2]], 1.1), { mat: 'steel_white', h: 1.0, step: 1.1, r: 0.035 }); for (const [x0, z0, x1, z1] of [[-2.5, 3.1, -2.5, 6.3], [-2.5, 6.3, 4.5, 6.3], [4.5, 6.3, 4.5, 3.1]]) wallSeg(k, [x0, z0], [x1, z1], 0); k.at(chain(T(3.4, 0.16, hw + 1.6), RY(-90)), () => K.bench(k)); }); }
  // Lo que dejaron los que cruzaron, y los adornos de la fiesta
  { const r = rng(1742), b = (x, v, ry, fn) => { const i = q.findIndex((p) => p[0] > x), a = q[i - 1], c = q[i + 1]; k.at(chain(T(...q[i]), RY(Math.atan2(-(c[2] - a[2]), c[0] - a[0]) * 57.3), RZ(Math.atan2(c[1] - a[1], Math.hypot(c[0] - a[0], c[2] - a[2])) * 57.3), T(...v), RY(ry)), fn); };
    b(Puente.FISHING_X, [0, 0, 2.42], 0, () => K.fishing(k)); b(186, [0, 0, -2.0], 176, () => V_.keiTruck(k)); b(290, [0, 0.0, 2.62], 0, () => K.sandals(k, 12, r)); let n = 0; for (let x = 252; x < 340; x += 9) { if (x < Puente.BAY[0] - 2 || x > Puente.BAY[1] + 1) b(x, [0, 0.16, -3.12], 0, () => K.streamer(k, n, r)); n++; b(x + 4.5, [0, 0.16, 3.12], 180, () => K.streamer(k, n++, r)); } }
  const wl = (o) => { for (let i = 0; i < o.length - 1; i++) wallSeg(k, [o[i][0], o[i][2]], [o[i + 1][0], o[i + 1][2]], Math.min(o[i][1], o[i + 1][1]) - 0.2); }; Puente.northCut(offset(q, -hw - 0.1)).forEach(wl); for (const s of [...gaps(q, offset(q.slice(0, mi), hw + 0.1), hw + 0.1), ...gaps(q, offset(q.slice(mi + 2), hw + 0.1), hw + 0.1)]) wl(s);
  works(k, q);
  Puente.finPuente(k, q);
}
// ---------------------------------------------------------------- 5. PUERTO, ESCALERA Y CALLE DE LAS CAMPANAS
{
  const k = R('puerto'), r = rng(31); ribbon(k, L.PATHS.find((p) => p.id === 'muelle')); k.box('concrete_old', 413.9, 0.0, -306, 17.8, 4.62, 40, { tess: 2, skip: 'd' }); k.box('stone_cut', 405.2, 2.33, -306, 0.6, 0.05, 40, { skip: 'd' }); k.solid('asfalto', 413.9, 1.31, -306, 17.8, 2, 40); for (let i = 0; i < 6; i++) k.at(T(406.1, 2.3, -291 - i * 6), () => k.lathe('steel_dark', 0, 0, 0, [[0.16, 0], [0.12, 0.12], [0.12, 0.26], [0.20, 0.32], [0.20, 0.38], [0.001, 0.40]], 12)); wallSeg(k, [405.3, -286], [405.3, -325.7], 2.2); wallSeg(k, [405.3, -325.7], [422.7, -325.7], 2.2); joint(k, [422.7, -325.7], [436, -331], 'rail'); joint(k, [412.2, -280.1], [414.0, -279.6], 'rail'); joint(k, [451.4, -335.3], [449.9, -336.9], 'stone');
  [[402.7, -296, 178, 7.5], [402.4, -308, 184, 8.5], [402.8, -320, 172, 7]].forEach(([x, z, a, s], v) => { const M = chain(T(x, -0.05, z), RY(a)); k.at(M, () => harborBoat(k, s, v)); for (const c of [-0.44, 0.50]) { const p = xf(M, [0, c < 0 ? 0.66 : 0.72, s * c]), b = Array.from({ length: 6 }, (_, i) => [406.1, 2.55, -291 - i * 6]).reduce((m, q) => (Math.abs(q[2] - p[2]) < Math.abs(m[2] - p[2]) ? q : m)); k.tube('rope', Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [lerp(p[0], b[0], t), lerp(p[1], b[1], t) - 0.9 * t * (1 - t) * 1.6, lerp(p[2], b[2], t)]; }), 0.016, 6); k.tube('rope', Array.from({ length: 13 }, (_, i) => [b[0] + Math.cos(i * 1.05) * 0.145, b[1] - 0.02 + (i % 6) * 0.012, b[2] + Math.sin(i * 1.05) * 0.145]), 0.016, 5); } }); { const m = L.PATHS.find((p) => p.id === 'muelle').pts; for (let i = 8; i < m.length - 6; i += 7) { const u = offset(m, -3.05)[i]; on(k, u[0], u[2], 0, () => K.bollard(k), m[i][1] - 0.02); } const h = m[Math.round(m.length * 0.45)]; on(k, h[0] + 0.6, h[2], 30, () => K.manhole(k), h[1]); }
  D_.quay(k, 2.31); quayFinish(k); market(k); 
  for (const [z, o] of [[-296, { shop: 1, seed: 51, lit: true }], [-324.5, { seed: 54 }]]) on(k, 447.5, z, -90, () => K.house(k, { w: 8, d: 6.4, ...o }), 2.32);
  K.poleLine(k, [0, 1, 2].map((i) => ({ p: [442.2, 2.32, -300 - i * 10], o: { can: i === 1, lamp: i !== 1 } })), 0.7); on(k, ...SCHOOL, () => P_.school(k), 2.32); for (const z of [-314.2, -317.3, -320.62]) { wallSeg(k, [441.6, z], [444.3, z], 2.2); K.bambooFence(k, [[442.0, 2.25, z], [444.2, 2.25, z]], 1.1, 5); } on(k, 434.5, -331.6, 100, () => K.mirror(k), 2.32); on(k, 443.6, -331, -110, () => K.mailbox(k), 2.32); on(k, 440.6, -345.2, 30, () => K.signRound(k, 'paint_blue', 0), 2.32);
  bound(k, between('isla', 'escalera').filter((p) => p[2] > -330), null, (s) => bump(s, L.s('isla') + 22, L.s('escalera') - 16, 5.2, 3.6), 3, [[442.4, -315.75, 1.7], [444.0, -318.8, 0.5], [444.5, -320.6, 0.5]]); bound(k, between('isla', 'puerto').slice(0, 14), 3.5, null); bound(k, L.ROUTE.filter((p) => p[0] > 401 && p[0] < 413.5 && p[2] < -280 && p[2] > -286), 3.2, 3.2); wallSeg(k, [436, -331], [440, -347], 2.2); wallSeg(k, [440, -347], [451.5, -344.5], 2.2); wallSeg(k, [451.5, -335.5], [450.6, -329], 2.2); K.stoneWall(k, [[439.2, 2.3, -346.8], [451.2, 2.3, -344.2]], 1.3); k.box('cobble', 446, 2.09, -339.8, 13, 0.3, 11.5, { tess: 1.6 }); k.solid('adoquin', 446, 1.83, -339.8, 13, 1.0, 11.5);

  const e = R('escalera'), st = L.WALK.slice(L.WALK.indexOf(L.at('escalera')), L.WALK.indexOf(L.at('cima')) + 1), W = 6.4, tn = () => { const t = r.r(0.82, 1.05); return { tint: [t, t, t * 0.98] }; };
  for (let i = 0; i < 5; i += 2) { const a = st[i], b = st[i + 1], n = 40, run = (b[0] - a[0]) / n, rise = (b[1] - a[1]) / n; for (let j = 0; j < n; j++) { const x = a[0] + (j + 0.5) * run, y = a[1] + (j + 1) * rise; let z = -340 - W / 2; while (z < -340 + W / 2 - 0.05) { const wd = Math.min(r.r(0.9, 1.7), -340 + W / 2 - z); e.box('stone_cut', x + 0.02, y - 0.24, z + wd / 2, run + 0.05, 0.48, wd - 0.012, { skip: 'db', ...tn() }); z += wd; } } e.solidQuad('adoquin', [a[0], a[1], -340 + W / 2], [b[0], b[1], -340 + W / 2], [b[0], b[1], -340 - W / 2], [a[0], a[1], -340 - W / 2]);
    for (const s of [-1, 1]) { e.sweep('stone', linear([[a[0] - 0.3, a[1], 0], [b[0] + 0.3, b[1], 0]], 2).map((p) => [p[0], p[1], -340 + s * (W / 2 + 0.28)]), [[-0.34, -2.6], [-0.26, 0.30], [0.26, 0.30], [0.34, -2.6]], { ends: true }); } }
  for (let i = 1; i < 5; i += 2) { const a = st[i], b = st[i + 1]; e.box('cobble', (a[0] + b[0]) / 2, a[1] - 0.3, -340, b[0] - a[0] + 0.06, 0.6, W, { tess: 1.2 }); e.solid('adoquin', (a[0] + b[0]) / 2, a[1] - 0.5, -340, b[0] - a[0], 1, W); }
  for (const s of [-1, 1]) { const D = DECKS.find((q) => q.side === s), z = -340 + s * (W / 2 + 0.1); wallSeg(e, [450, z], [D.e0, z], 0, 32); wallSeg(e, [D.x1, z], [499, z], 0, 32); } stairway(e, wallSeg); on(e, 467.8, -337.4, 180, () => K.bench(e), 9.6); e.solid('muro', 467.8, 10.0, -337.38, 1.55, 0.8, 0.44);
  for (const p of L.PADS.filter((q) => q.id.startsWith('terraza'))) { const s = Math.sign(p.z + 340); on(e, p.x, p.z + s * 0.6, s > 0 ? 180 : 0, () => K.house(e, { seed: Math.round(p.x) + (s > 0 ? 3 : 0), w: 8.4, d: 6, lit: s > 0, potZ: [0.42, 0.56] }), p.y - 0.1); { const z0 = p.z - s * 1.4, z1 = p.z - s * 5.1, top = p.y - 0.115; e.box('stone', p.x, (top - 5.4 + top) / 2, (z0 + z1) / 2, 14.76, 5.4, Math.abs(z1 - z0), { tess: 1.6, tint: [0.86, 0.86, 0.84], skip: 'u' }); e.quad('cobble', ...[[-7.38, Math.max(z0, z1)], [7.38, Math.max(z0, z1)], [7.38, Math.min(z0, z1)], [-7.38, Math.min(z0, z1)]].map(([x, z]) => [p.x + x, top, z]), { tess: 1.4 }); } K.stoneWall(e, [[p.x - 7.4, p.y - 0.1, p.z - s * 5.2], [p.x + 7.4, p.y - 0.1, p.z - s * 5.2]], 0.55, { t: 0.4 }); e.box('stone', p.x, p.y - 2.9, p.z - s * 5.3, 14.8, 5.6, 0.5, { tess: 1.6 }); }
  K.poleLine(e, [[451.8, -335.4], [467.2, -344.4], [484, -335.4], [499.4, -344.4]].map(([x, z], i) => ({ p: [x, [2.3, 9.2, 16.4, 23.9][i], z], ry: 90, o: { can: i === 1, lamp: i === 2 } })), 0.9); on(e, 483.7, -342.6, 0, () => K.lampPost(e, 3.2), 16.8); on(e, 500.6, -340, 90, () => { K.torii(e, 5.0, 4.6); K.shimenawa(e, 4.2, 3.75, 0); }, 23.95);

  const c = R('calle'); ribbon(c, L.PATHS.find((p) => p.id === 'calle')); c.box('cobble', 501.6, 23.81, -341, 6.0, 0.3, 9, { tess: 1.5 }); c.solid('adoquin', 501.4, 23.49, -341, 6.4, 1.0, 9);
  const INNER = { 3: K.iceShop, 12: K.photoStudio }, LAYERS = { 3: iceLayers, 12: studioLayers }; L.STREET.forEach((q, i) => i === 13 ? on(c, q.x, q.z, 90, () => P_.bath(c), q.y - 0.05) : on(c, q.x, q.z, q.side > 0 ? -90 : 90, () => K.house(c, INNER[i] ? { ...q.o, open: INNER[i] } : streetOpts(i, q.o)), q.y - 0.05)); for (const i of [3, 12]) { const q = L.STREET[i]; on(c, q.x, q.z, q.side > 0 ? -90 : 90, () => LAYERS[i](c), q.y + 0.297); } street(c);
  const cl = between('cima', 'verja'), P = (t) => cl[Math.round(t * (cl.length - 1))]; K.poleLine(c, [0.12, 0.30, 0.52, 0.78, 0.97].map((t, i) => { const s = i % 2 ? 2.35 : -2.35; let p = P(t); for (const j of [3, 5, 7, 12, 13]) { const h = L.STREET[j]; if (Math.sign(s) === h.side && Math.abs(h.z - p[2]) < 2.6) p = cl.reduce((m, v) => (Math.abs(v[2] - (h.z + 3.4)) < Math.abs(m[2] - (h.z + 3.4)) ? v : m)); } return { p: [p[0] + s, p[1] - 0.1, p[2]], o: { can: i === 2 } }; }), 0.8);
  for (const [t, s] of [[0.2, 1], [0.44, -1], [0.66, 1], [0.88, -1]]) { const p = P(t); on(c, p[0] + s * 2.3, p[2], s > 0 ? -90 : 90, () => K.lampPost(c, 3.1, { e: 1.9, r: 10 }), p[1] - 0.05); } on(c, 515.55, -386.25, -90, () => K.mailbox(c), 24.52); on(c, 517.3, -376.5, 95, () => K.bike(c), 24.4); { const b = BOOTH_AT(); on(c, b[0], b[2], 90, () => D_.phoneBooth(c), b[1]); }
  for (const t of [0.10, 0.40, 0.71]) { const p = P(t); on(c, p[0] + 0.7, p[2], t * 200, () => K.manhole(c, t === 0.40 ? 'paint_teal' : 'steel_dark'), p[1]); }
  bound(c, cl.slice(4), 3.05, 3.05, 3, [3, 12, 13].map((i) => { const q = L.STREET[i]; return [q.x - q.side * 3.1, q.z, 1.35]; })); wallSeg(c, [498.2, -336.6], [507, -337], 23.9);
  alley(c, { ribbon, wallSeg, H }); joint(c, [507.0, -337.0], [508.5, -340.6], 'stone'); joint(c, [521.0, -442.4], [519.2, -441.5], 'stone'); joint(c, [526.8, -439.4], [525.9, -441.4], 'stone');
}
// ---------------------------------------------------------------- 6. LA CASA DE MIO
{
  const k = R('casa'), F = 26.4, X0 = 523.4, X1 = 537.4, Z0 = -458.2, Z1 = -446.6, h = 2.55, m = 'stucco_warm', wd = 'wood_dark', xm = (X0 + X1) / 2, zm = (Z0 + Z1) / 2;
  k.box('stone', xm + 0.9, F - 0.75, zm, X1 - X0 + 2.6, 1.3, Z1 - Z0 + 0.7, { tess: 1.4 }); k.box('wood_floor', xm, F - 0.05, zm, X1 - X0, 0.10, Z1 - Z0, { grain: 'y', tess: 1.2, tint: [0.62, 0.52, 0.46] }); k.box('wood_floor', X1 + 0.9, F - 0.06, zm, 1.9, 0.10, Z1 - Z0, { tess: 1.2, tint: [0.72, 0.6, 0.52] }); k.solid('madera_hueca', xm + 0.95, F - 0.5, zm, X1 - X0 + 1.95, 1, Z1 - Z0);
  const door = (a, b) => ({ s0: a, s1: b, y0: F, y1: F + 2.0, frame: 'wood', door: true }), win = (a, b) => ({ s0: a, s1: b, y0: F + 0.85, y1: F + 1.95, frame: 'wood', fill: 'shoji_dim', bars: 4, block: true });
  k.wall([X1, Z1], [X0, Z1], F, F + h, 0.16, wd, m, [win(1.2, 4.6), win(6.4, 9.8), door(11.4, 13.2)]); k.wall([X0, Z1], [X0, Z0], F, F + h, 0.16, wd, m, [win(4.85, 6.65), win(8.6, 10.6)]); k.wall([X0, Z0], [X1, Z0], F, F + h, 0.16, wd, m, [win(1.4, 3.4), win(5.9, 8.6)]);
  k.wall([X1, Z0], [X1, Z1], F, F + h, 0.12, m, m, [{ s0: 1.0, s1: 4.2, y0: F, y1: F + 2.0, frame: 'wood', fill: 'shoji_dim', bars: 5, block: true, door: true }, door(5.4, 7.2), { s0: 7.9, s1: 11.0, y0: F, y1: F + 2.0, frame: 'wood', fill: 'shoji_dim', bars: 5, block: true, door: true }]);
  // tabiques: recibidor/pasillo | cocina | sala | cuarto del altar
  k.wall([527.4, Z1 + 0.05], [527.4, -453.6], F, F + h, 0.10, m, m, [door(4.6, 6.3)]); k.wall([X0 + 0.05, -453.6], [532.4, -453.6], F, F + h, 0.10, m, m, [door(1.6, 3.2), { s0: 4.6, s1: 8.4, y0: F, y1: F + 2.0, frame: 'wood', fill: 'shoji_dim', bars: 6, block: true, door: true }]); k.wall([532.4, -453.6], [532.4, Z0 + 0.05], F, F + h, 0.10, m, m, [door(1.0, 2.7)]);
  k.box('wood', xm, F + h + 0.04, zm, X1 - X0, 0.08, Z1 - Z0, { grain: 'y', tess: 1.4, tint: [0.72, 0.62, 0.55] }); for (let x = X0 + 1; x < X1; x += 1.9) k.box(wd, x, F + h - 0.08, zm, 0.14, 0.18, Z1 - Z0);
  k.at(T(xm + 0.6, F + h + 0.02, zm), () => K.kawara(k, 18.4, 14.6, 0, 3.6, 'roof', { gable: 'stucco', soffit: 0.05 })); for (let z = Z0 + 0.3; z <= Z1; z += 2.8) k.box(wd, X1 + 1.75, F + h / 2, z, 0.13, h, 0.13); k.box(wd, X1 + 1.75, F + h - 0.1, zm, 0.14, 0.18, Z1 - Z0);
  for (const [x0, x1, z0, z1] of [[527.5, 537.3, -453.5, -446.7], [527.5, 532.3, -458.1, -453.7]]) for (let x = x0; x < x1 - 0.5; x += 1.9) for (let z = z0; z < z1 - 0.5; z += 0.96) { const w = Math.min(1.88, x1 - x), d = Math.min(0.94, z1 - z); k.box('tatami', x + w / 2, F + 0.022, z + d / 2, w, 0.035, d - 0.075, { skip: 'd' }); for (const e of [-1, 1]) k.box('cloth_indigo', x + w / 2, F + 0.022, z + d / 2 + e * (d / 2 - 0.019), w, 0.030, 0.037, { skip: 'd', tint: [0.35, 0.4, 0.35] }); }
  // sala: mesa baja, cojines, radio, ventilador, estantería, marcas de altura en el pilar
  k.bbox('wood', 532.4, F + 0.33, -450.2, 1.5, 0.05, 0.95, 0.012); for (const x of [-0.62, 0.62]) for (const z of [-0.36, 0.36]) k.box('wood', 532.4 + x, F + 0.17, -450.2 + z, 0.07, 0.30, 0.07); k.solid('muro', 532.4, F + 0.2, -450.2, 1.5, 0.4, 0.95); for (const [x, z, a] of [[531.1, -450.2, 0], [533.7, -450.1, 12], [532.3, -449.1, 5]]) k.bbox('cloth_indigo', x, F + 0.09, z, 0.55, 0.09, 0.55, 0.03, { ry: a, tint: [1.5, 1.2, 1] });
  k.at(chain(T(528.0, F, -447.3), RY(45)), () => { k.lathe('steel_white', 0, 0, 0, [[0.18, 0], [0.17, 0.06], [0.03, 0.09], [0.025, 0.62], [0.05, 0.64]], 14); k.at(chain(T(0, 0.86, 0.02), RX(90)), () => { for (let i = 0; i < 20; i++) k.tube('steel', [[0, 0.09, 0], [Math.cos(i * 0.314) * 0.2, 0.06, Math.sin(i * 0.314) * 0.2]], 0.003, 3); k.lathe('steel', 0, 0, 0, [[0.2, 0], [0.21, 0.06], [0.2, 0.09]], 22); for (let i = 0; i < 4; i++) k.box('paint_teal', 0.09 * Math.cos(i * 1.57), 0.04, 0.09 * Math.sin(i * 1.57), 0.15, 0.004, 0.10, { ry: -i * 90 }); }); }); k.solid('muro', 528, F + 0.5, -447.3, 0.4, 1, 0.4);
  k.bbox('wood_dark', 536.75, F + 0.5, -447.6, 0.6, 1.0, 1.5, 0.02); k.solid('muro', 536.75, F + 0.5, -447.6, 0.6, 1, 1.5); k.box('wood_dark', 536.4, F + 1.2, -453.2, 0.18, 2.4, 0.18); for (let i = 0; i < 7; i++) k.box('paper', 536.30, F + 0.72 + i * 0.085, -453.2, 0.008, 0.008, 0.12 - (i % 2) * 0.04);
  // altar, cocina, teléfono
  k.bbox('wood_dark', 531.75, F + 0.75, -457.6, 0.9, 1.5, 0.6, 0.02); k.box('paper', 531.75, F + 1.18, -457.31, 0.2, 0.26, 0.02); k.box('wood_dark', 531.75, F + 1.18, -457.32, 0.26, 0.32, 0.02); k.light(532.6, F + 2.0, -450.4, [0.55, 0.66, 1], 0.9, 7, { always: true }); k.light(525.4, F + 2.0, -449.6, [0.62, 0.70, 1], 0.6, 5, { always: true }); k.light(531.75, F + 1.15, -456.9, [1, 0.62, 0.3], 0.55, 3.2, { always: true }); k.solid('muro', 531.75, F + 0.75, -457.6, 0.9, 1.5, 0.6);
  k.bbox('steel_white', 524.0, F + 0.44, -456.4, 0.7, 0.88, 3.2, 0.02); k.box('steel', 524.0, F + 0.89, -456.4, 0.72, 0.03, 3.2); k.solid('muro', 524, F + 0.45, -456.4, 0.7, 0.9, 3.2); k.lathe('steel', 524, F + 0.9, -457.1, [[0.13, 0], [0.15, 0.1], [0.08, 0.17], [0.02, 0.18], [0.02, 0.21]], 14); k.bbox('paint_cream', 526.6, F + 0.75, -457.6, 0.7, 1.5, 0.65, 0.03); k.solid('muro', 526.6, F + 0.75, -457.6, 0.7, 1.5, 0.65); k.box('wood', 526.9, F + 0.35, -447.2, 0.7, 0.7, 0.4); k.solid('muro', 526.9, F + 0.35, -447.2, 0.7, 0.7, 0.4);
  k.at(chain(T(533.6, F + 2.2, -450.2)), () => K.paperLamp(k, 0.2, 0.34, 'shoji')); k.box('paint_black', 533.6, F + 2.5, -450.2, 0.01, 0.2, 0.01);
  K.mioHome(k, F, clock); mioRooms(k, F); mioGarden(k, H, put); k.at(chain(T(...CLOSET), RY(90)), () => { P_.closet(k); k.box('wood', 0, 1.0, 0.015, 1.96, 2.0, 0.03, { grain: 'y', tint: [0.75, 0.62, 0.52] }); k.solid('muro', 0, 1.0, 0.0, 1.96, 2.0, 0.08); });
  // jardín y acceso
  for (let i = 0; i < 3; i++) k.box('stone_cut', 524.4, F - 0.12 - i * 0.2 - 0.3, Z1 + 0.35 + i * 0.36, 2.4, 0.8, 0.38); k.solidQuad('adoquin', [523.2, F - 0.62, Z1 + 1.35], [525.6, F - 0.62, Z1 + 1.35], [525.6, F, Z1], [523.2, F, Z1]);
  const wy = 25.8; K.plasterWall(k, linear([[520.0, wy, -462], [520.0, wy, -441.6], [522.4, wy, -441.4]], 1.4)); K.plasterWall(k, linear([[525.8, wy, -441.2], [543.4, wy, -441.4], [543.6, wy, -448.6]], 1.4)); K.plasterWall(k, linear([[543.6, wy, -454], [543.4, wy, -462], [520, wy, -462]], 1.4)); for (const x of [522.5, 525.7]) k.box('wood_dark', x, wy + 1.25, -441.3, 0.2, 2.5, 0.2); k.box('wood_dark', 524.1, wy + 2.37, -441.3, 4.3, 0.12, 0.16); k.at(T(524.1, wy + 2.35, -441.3), () => K.kawara(k, 4.4, 1.5, 0, 0.5, 'roof', { gable: 'wood_dark', soffit: 0 }));
  for (let i = 0; i < 8; i++) { const t = i / 8; const x = lerp(540.2, 548.6, t), z = lerp(-452.6, -451.2, t) + (i % 2) * 0.24; k.at(T(x, H(x, z) - 0.01, z), () => k.lathe('stone_cut', 0, -0.45, 0, [[0.42, 0], [0.42, 0.47], [0.36, 0.51], [0.001, 0.51]], 9, { wob: 0.5 })); } on(k, 541.6, -458.6, 0, () => K.toro(k, { lit: true }), wy); on(k, 540.4, -444.4, 0, () => { k.lathe('stone_cut', 0, 0, 0, [[0.4, 0], [0.45, 0.4], [0.36, 0.5], [0.30, 0.44], [0.001, 0.42]], 12, { wob: 0.4 }); k.cyl('water_still', 0, 0.44, 0, 0.3, 0.3, 0.01, 14); k.tube('bamboo', [[-0.7, 0.9, 0], [0.05, 0.72, 0]], 0.035, 7); k.box('wood', -0.7, 0.45, 0, 0.08, 0.95, 0.08); }, wy); k.box('stone_cut', X1 + 2.2, F - 0.32, -452, 0.7, 0.34, 1.5); for (const [a, b] of [[[543.6, -448.6], [551, -447.6]], [[543.6, -454], [550, -454]]]) { wallSeg(k, a, b, 25.8); K.bambooFence(k, linear([[a[0], 25.9, a[1]], [b[0], 26.4, b[1]]], 1.5), 1.2, 3); } k.solidQuad('adoquin', [X1 + 1.8, F, -451], [X1 + 3.0, F - 0.6, -451], [X1 + 3.0, F - 0.6, -453], [X1 + 1.8, F, -453]);
}
// ---------------------------------------------------------------- 7. LABERINTO DE BAMBÚ Y SANTUARIO
{
  const k = R('laberinto'), M = L.MAZE, y = M.y, half = M.n * M.c / 2, r = rng(77); ribbon(k, L.PATHS.find((p) => p.id === 'senda')); const fence = []; const add = (a, b) => fence.push([a, b]);
  for (let j = 0; j < M.n; j++) for (let i = 0; i < M.n; i++) { const c = M.id(i, j), [x, , z] = M.pos(c), h = M.c / 2; if (i < M.n - 1 && !M.open[c].has(M.id(i + 1, j))) add([x + h, z - h], [x + h, z + h]); if (j < M.n - 1 && !M.open[c].has(M.id(i, j + 1))) add([x - h, z + h], [x + h, z + h]); if (i === 0) add([x - h, z - h], [x - h, z + h]); if (i === M.n - 1) add([x + h, z - h], [x + h, z + h]); if (j === 0 && c !== M.A) add([x - h, z - h], [x + h, z - h]); if (j === M.n - 1 && c !== M.B) add([x - h, z + h], [x + h, z + h]); if (c === M.A) { add([x - h, z - h], [x - 1.3, z - h]); add([x + 1.3, z - h], [x + h, z - h]); } if (c === M.B) { add([x - h, z + h], [x - 1.3, z + h]); add([x + 1.3, z + h], [x + h, z + h]); } }
  for (const [a, b] of fence) { K.bambooFence(k, [[a[0], y, a[1]], [b[0], y, b[1]]], 2.7, Math.round(a[0] * 7 + b[1])); const W = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at(chain(T((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), RY(Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 57.3)), () => k.solid('muro', 0, 1.5, 0, W + 0.1, 3.4, 0.24)); }
  k.box('soil', M.x, y - 0.22, M.z, half * 2 + 1.2, 0.40, half * 2 + 1.2, { tess: 1.6, skip: 'dlrfb' }); k.solid('grava_via', M.x, y - 0.52, M.z, half * 2 + 2, 1, half * 2 + 6);
  for (const c of Array.from({ length: M.n * M.n }, (_, q) => q).filter((q) => ![9, 20, 43].includes(q) && q !== M.A && q !== M.B && (q * 7 + 3) % 5 === 0)) { const p = M.pos(c); for (const [dx, dz, s] of [[-2.45, 1.2, 1], [-1.0, 2.45, 1.05], [-2.4, 2.4, 1.2]]) put('bush_a', p[0] + dx, y - 0.05, p[2] + dz, dx * 50, s, s * 1.25); }
  for (let i = 0; i < 120; i++) { const e = r() < 0.5, a = r.r(-half - 9, half + 9), b = (half + r.r(1.6, 9)) * (r() < 0.5 ? -1 : 1), x = M.x + (e ? a : b), z = M.z + (e ? b : a); if (Math.abs(x - 569) < 2.6 && z < M.z || Math.abs(x - 599) < 2.8 && z > M.z) continue; put('bamboo_' + (i % 2), x, H(x, z) - 0.1, z, r.r(0, 360), r.r(0.85, 1.15)); }
  { const p = M.pos(M.id(3, 3)); k.at(T(p[0], y, p[2]), () => K.mast(k, r)); } mazePlaces(k, M, put);
  { const g = M.pos(M.A); k.light(g[0] + 0.72, y + 1.08, g[2] - M.c / 2 - 0.22, [1, 0.62, 0.32], 0.55, 2.8, { always: true }); } // el cabo que arde en la portilla
  for (const [x, z, a] of [[566.8, -441.6, 160], [571.2, -441.6, 200]]) on(k, x, z, a, () => K.jizo(k, 0.8), y - 0.13); on(k, 569, -440.2, 0, () => K.torii(k, 3.4, 2.9), y - 0.05);
  joint(k, [549.8, -454.0], [552.6, -452.4], 'bamboo'); bound(k, between('jardin', 'laberinto').slice(2, -4), 2.6, 2.6); K.bambooFence(k, linear([[549, 26.4, -448.2], [557, 29.0, -445.0], [565.4, 31.6, -442.6]], 1.5), 1.1, 4); K.bambooFence(k, linear([[549, 26.4, -454], [559, 29.6, -451.2], [567, 31.8, -448.6], [572.8, 32, -444]], 1.5), 1.1, 5); wallSeg(k, [565.4, -442.8], [566, -439], y); wallSeg(k, [566, -448.8], [572.9, -444.4], y); wallSeg(k, [572.9, -444.6], [572, -439], y);

  const s = R('santuario'); ribbon(s, L.PATHS.find((p) => p.id === 'bosque')); ribbon(s, L.PATHS.find((p) => p.id === 'bajada')); s.box('gravel_white', 598, 39.83, -344, 48.8, 0.3, 38.8, { tess: 2.4, skip: 'dlrfb' }); s.solid('grava_via', 598, 39.49, -344, 48.8, 1, 38.8);
  // Un solo enlosado: del torii al pabellón, con ramales al portón y a la fuente. Pasos sueltos a la pagoda y al tablón.
  { const way = (p, hw) => ({ pts: spline(p.map(([x, z]) => [x, 40, z]), 0.5), hw }), lines = [way([[598, -365.6], [598.3, -360.5], [598.0, -354.8], [595.8, -348.6], [591.9, -343], [589.6, -339.6], [589.5, -338]], 1.5), way([[596.8, -351.2], [600.8, -347.6], [606.6, -344], [613.5, -341.7], [624, -341]], 1.15), way([[597.9, -354.6], [601.4, -353.8], [605.0, -353.5]], 0.85)], F_ = K.pathField(lines), fld = (x, z) => Math.max(F_(x, z), -363.9 - z, z + 338.35, x - 622.2), r = rng(515);
    for (const { pts, hw } of lines) { const q = pts.filter((p) => p[2] > -364.2 && p[0] < 622.4), a = offset(q, -hw), b = offset(q, hw); for (let i = 0; i < q.length - 1; i++) s.solidQuad('adoquin', a[i], b[i], b[i + 1], a[i + 1]); } // sobre las losas se pisa piedra; fuera, grava
    K.flagstones(s, 'slab', fld, [584, -367, 626, -334], 39.98, { cell: 0.80, seed: 9 });
    const st = [[[608.6, -341.9], [611.2, -339.4], [612.8, -336.2]], [[593.0, -346.0], [588.4, -347.4], [584.0, -348.9], [581.4, -349.4]]].map((p) => spline(p.map(([x, z]) => [x, 40, z]), 0.5)); for (const p of st) K.steppingStones(s, 'slab', p, 39.98, r);
    const g = s.groups.get('gravel_white'); for (let i = 0; i < g.p.length / 3; i++) { const w = 0.86 + 0.26 * fbm(g.p[i * 3] / 5.5, g.p[i * 3 + 2] / 5.5, 3); for (let e = 0; e < 3; e++) g.c[i * 4 + e] *= w; }
    for (let i = 0; i < 1900; i++) { const x = 598 + r.r(-23.5, 23.5), z = -344 + r.r(-18.6, 18.6), d = fld(x, z); if (d < 0.12 || r() > 0.05 + 0.95 * smooth(1.3, 0.1, d)) continue; put('pebbles', x, 39.98, z, r.r(0, 360), r.r(0.7, 1.25)); } }
  on(s, 589.5, -332.5, 180, () => K.honden(s), 39.95); on(s, 613, -331, 0, () => K.pagoda(s), 39.95); s.solid('muro', 613, 42, -331, 5, 5, 5); on(s, 606.5, -353.5, 90, () => K.temizuya(s), 39.95); on(s, 579.5, -349.5, 90, () => D_.emaRack(s), 39.95); on(s, 598, -363, 0, () => { K.torii(s, 5.4, 4.8); K.shimenawa(s, 4.4, 4.0); }, 39.95); for (const [x, z] of [[595.2, -358.5], [601.6, -358.5], [592.2, -348.9], [598.9, -343.4]]) on(s, x, z, 0, () => K.toro(s, { lit: true }), 39.95); for (const x of [585, 594]) on(s, x, -340.2, 180, () => guardian(s), 39.95);
  const pw = [[595.0, -363.4], [574.2, -363.4], [574.2, -324.8], [622.4, -324.8], [622.4, -338.4]], pe = [[622.4, -343.8], [622.4, -363.4], [601.2, -363.4]]; for (const w of [pw, pe]) { K.stoneWall(s, linear(w.map(([x, z]) => [x, 39.95, z]), 2), 1.05, { cap: 'roof' }); for (let i = 0; i < w.length - 1; i++) wallSeg(s, w[i], w[i + 1], 39.9); }
  bound(s, between('salida', 'santuario'), 2.5, 2.5); for (const [a, b] of [[[596, -396.9], [596.6, -393]], [[602, -396.9], [601.4, -393]]]) wallSeg(s, a, b, 32); bound(s, between('campana', 'tunel').slice(9), 2.4, 2.4); for (const o of [offset(L.PATHS.find((p) => p.id === 'bajada').pts.slice(5), 1.75), offset(L.PATHS.find((p) => p.id === 'bosque').pts.slice(2), -1.8), offset(L.PATHS.find((p) => p.id === 'bosque').pts.slice(2), 1.8)]) { K.railing(s, o.map((p) => [p[0], p[1] - 0.05, p[2]]), { mat: 'wood_dark', h: 0.7, r: 0.05, step: 1.8 }); }
  bound(s, L.ROUTE.filter((p) => p[3] >= L.s('tunel') - 1 && p[3] <= L.TUN[0] + 1), 2.2, 2.2); joint(s, [621.9, -343.9], [626.6, -341.6], 'stone'); joint(s, [621.9, -338.3], [624.6, -338.9], 'stone'); joint(s, [645.2, -252.0], [647.4, -250.0], 'stone', 1.3);
  // Contra la portada del túnel, que ya es de piedra, basta la colisión.
  for (const [a, b] of [[[650.6, -248.7], [652.3, -247.8]], [[652.0, -252.8], [653.9, -252.0]]]) wallSeg(s, a, b, 13.2, 4);
  // Cedros gigantes alrededor
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = r.r(27, 50), x = 598 + Math.cos(a) * d * 1.05, z = -347 + Math.sin(a) * d; const q = sample(x, z); if (q.near < 3.2 || Math.abs(x - M.x) < half + 3 && Math.abs(z - M.z) < half + 3) continue; put('cedar_' + (i % 3), x, q.h - 0.2, z, r.r(0, 360), r.r(0.8, 1.2)); }
}
function guardian(k) { const t = { tint: [0.86, 0.88, 0.82] }, m = 'stone_cut'; k.box(m, 0, 0.45, 0, 0.8, 0.9, 1.1, t); k.sphere(m, 0, 1.22, -0.12, 0.30, 12, { sy: 1.15, ...t }); k.sphere(m, 0, 1.62, 0.16, 0.23, 12, t); for (const e of [-1, 1]) { k.cyl(m, e * 0.15, 0.9, 0.26, 0.075, 0.07, 0.42, 8, t); k.lathe(m, e * 0.13, 1.76, 0.10, [[0.05, 0], [0.03, 0.09], [0.001, 0.15]], 7, t); k.sphere(m, e * 0.2, 1.02, -0.28, 0.17, 9, t); } k.sphere(m, 0, 1.58, 0.36, 0.11, 9, t); k.tube(m, [[0, 1.0, -0.42], [0, 1.4, -0.55], [0, 1.72, -0.45]], [0.07, 0.11, 0.03], 7, t); k.solid('muro', 0, 0.9, 0, 0.9, 1.8, 1.2); }
// ---------------------------------------------------------------- 8. TÚNEL VIEJO Y ESTACIÓN SUMERGIDA
export const SEATRACK = (() => { const p = []; for (let x = 756; x <= 812; x += 4) p.push([x, 1.40, -217.6]); for (let i = 1; i < 64; i++) { const x = 812 + i * 6; p.push([x, 1.40 - 1.72 * smooth(0, 44, i * 6) - 0.5 * smooth(60, 200, i * 6), -217.6 + 34 * smooth(20, 380, i * 6) * smooth(0, 380, i * 6)]); } return p; })();
{
  const k = R('tunel'), q = TUNNEL.map((p) => [...p]), hw = 2.35, h = 4.2; k.sweep('stone', q, arch(hw, h).reverse().slice(0, -1)); depot(k, { q, hw, h, clock, wallSeg }); k.sweep('gravel', q, [[-hw, 0], [hw, 0]]); const l = offset(q, -hw + 0.1), r = offset(q, hw - 0.1); for (let i = 0; i < q.length - 1; i++) { k.solidQuad('grava_via', l[i], r[i], r[i + 1], l[i + 1]); wallSeg(k, [r[i][0], r[i][2]], [r[i + 1][0], r[i + 1][2]], Math.min(r[i][1], r[i + 1][1]) - 0.4, 3.4); }
  for (const s of [-1, 1]) k.sweep('rust', offset(q, s * 0.535), [[-0.05, 0], [-0.034, 0.09], [0.034, 0.09], [0.05, 0]]); const D = linear(q, 0.9); for (let i = 0; i < D.length - 1; i++) { const a = D[i], b = D[i + 1]; k.at(chain(T(a[0], a[1] + 0.01, a[2]), RY(Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.3)), () => k.box('wood_dark', 0, 0, 0, 0.2, 0.06, 1.9, { skip: 'd' })); }
  const at = (p, b, f) => k.at(chain(T(p[0], p[1], p[2]), RY(Math.atan2(-(b[2] - p[2]), b[0] - p[0]) * 57.3)), f); { const a = q[0], b = q[1]; k.at(chain(T(a[0], a[1], a[2]), RY(face(a[0] - b[0], a[2] - b[2]))), () => portal(k, hw, h)); const c = q.at(-1), d = q.at(-2); k.at(chain(T(c[0], c[1], c[2]), RY(face(c[0] - d[0], c[2] - d[2]))), () => portal(k, hw, h)); }
  // Explanada de grava en las dos bocas: ahí el terreno está recortado y el camino es más estrecho que el túnel
  for (const [a, b] of [[L.TUN[0] - 5.2, L.TUN[0] + 0.4], [L.TUN[1] - 0.4, L.TUN[1] + 5]]) { const p = []; const mouth = L.along(L.TUN[0]), lip = L.PATHS.flatMap((q) => q.pts).reduce((m, q) => (Math.hypot(q[0] - mouth[0], q[2] - mouth[2]) < Math.hypot(m[0] - mouth[0], m[2] - mouth[2]) ? q : m))[1]; for (let s = a; s <= b + 0.01; s += 0.7) { const q = L.along(s); p.push(a < L.TUN[0] ? [q[0], Math.min(q[1], lip + 0.05), q[2]] : q); } k.sweep('gravel', p, [[-2.75, -1.1], [-2.45, -0.12], [2.45, -0.12], [2.75, -1.1]]); const u = offset(p, -2.6, -0.12), w = offset(p, 2.6, -0.12); for (let i = 0; i < p.length - 1; i++) k.solidQuad('grava_via', u[i], w[i], w[i + 1], u[i + 1]); }
  // Contrafuertes: los huecos entre ellos son el refugio cuando pasa el Revisor
  for (let i = 10, n = 0; i < D.length - 8; i += 13, n++) at(D[i], D[i + 1], () => { const s = n % 2 ? 1 : -1; for (const x of [-1.1, 1.1]) { k.box('stone', x, 1.5, s * (hw - 0.55), 0.55, 3.0, 1.1, { tess: 0.9 }); k.solid('muro', x, 1.5, s * (hw - 0.55), 0.55, 3, 1.1); } k.box('stone', 0, 2.95, s * (hw - 0.55), 2.75, 0.3, 1.1); if (n % 3 === 1) { k.box('steel_dark', 0, 3.2, -s * 1.7, 0.16, 0.2, 0.16); k.tube('steel_dark', [[0, 3.26, -s * 1.7], [0, 3.34, -s * 1.95], [0, 3.30, -s * 2.16]], 0.022, 5); k.sphere('glow_warm', 0, 3.05, -s * 1.7, 0.07, 8); k.light(0, 2.9, -s * 1.6, [1, 0.6, 0.28], 0.9, 7.5, { always: true }); } });
  const e = R('andenmar'), P = 2.35; ribbon(e, L.PATHS.find((p) => p.id === 'orilla')); e.box('concrete_old', 792.6, 0.6, -212.6, 41.2, 3.5, 7.2, { tess: 1.6, skip: 'd' }); e.solid('metal_estacion', 792.6, P - 0.5, -212.6, 41.2, 1, 7.2); e.box('stone_cut', 792.6, P + 0.012, -216.05, 41.2, 0.03, 0.3, { skip: 'd' }); for (let x = 773; x < 813; x += 0.6) e.box('line_yellow', x, P + 0.012, -215.4, 0.32, 0.024, 0.3, { skip: 'd', tint: [0.7, 0.68, 0.6] });
  e.sweep('gravel', SEATRACK, [[-2.4, -1.6], [-1.5, -0.30], [1.5, -0.30], [2.4, -1.6]]); for (const s of [-1, 1]) e.sweep('rust', offset(SEATRACK, s * 0.535), [[-0.06, -0.17], [-0.034, -0.05], [-0.034, 0], [0.034, 0], [0.034, -0.05], [0.06, -0.17]]); { const u = linear(SEATRACK, 0.75); for (let i = 0; i < u.length - 1; i++) { const a = u[i], b = u[i + 1]; e.at(chain(T(a[0], a[1] - 0.235, a[2]), RY(Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.3)), () => e.box('wood_grey', 0, 0, 0, 0.22, 0.15, 2.05, { skip: 'd', tint: [0.55, 0.52, 0.48] })); } }
  // Refugio de madera, banco, reloj, fluorescente
  for (const x of [781, 786.74, 788.26, 794.5]) e.box('wood_grey', x, P + 1.35, -209.6, 0.17, 2.7, 0.17); e.box('wood_grey', 787.75, P + 2.64, -209.6, 13.67, 0.20, 0.15); // los pies, fuera de las ventanas; la carrera recibe las vigas
  for (const x of [781, 785.5, 790, 794.5]) { e.box('steel_dark', x, P + 1.45, -213.4, 0.11, 2.9, 0.11); e.solid('muro', x, P + 1.4, -213.4, 0.16, 2.8, 0.16); e.box('wood_grey', x, P + 2.80, -211.7, 0.10, 0.14, 4.9, { rx: -4 }); } e.box('corrugated', 787.75, P + 2.98, -211.7, 15.6, 0.05, 5.2, { rx: -4, tess: 1.4, tint: [0.75, 0.6, 0.5] }); e.wall([794.5, -209.5], [781, -209.5], P, P + 2.55, 0.08, 'wood_grey', 'wood_grey', [{ s0: 3, s1: 6, y0: P + 1.1, y1: P + 2.0, frame: 'wood_dark' }, { s0: 8, s1: 11, y0: P + 1.1, y1: P + 2.0, frame: 'wood_dark' }]); on(e, 788, -210.1, 180, () => K.bench(e, 2.4), P); e.at(chain(T(790, P + 2.28, -213.4), RY(90)), () => clock(e, 17, 42)); for (const x of [785.5, 792]) { for (const dx of [-0.5, 0.5]) e.box('steel_dark', x + dx, P + 2.83, -211.6, 0.02, 0.28, 0.02); e.box('steel_white', x, P + 2.68, -211.6, 1.3, 0.05, 0.12); e.box('glow_cool', x, P + 2.64, -211.6, 1.2, 0.04, 0.05); e.light(x, P + 2.4, -211.6, [0.78, 0.96, 1], x < 790 ? 2.0 : 1.2, 10); }
  Mar.seaStation(e); K.railing(e, linear([[772.4, P, -209.1], [780.4, P, -209.1]], 1.4), { mat: 'rust', h: 1.0 }); K.railing(e, linear([[795, P, -209.1], [813, P, -209.1], [813, P, -216]], 1.4), { mat: 'rust', h: 1.0 }); for (const [a, b] of [[[772, -209], [813.2, -209]], [[813.1, -209], [813.1, -216.4]], [[772, -216.3], [813, -216.3]]]) wallSeg(e, a, b, P); bound(e, L.ROUTE.filter((p) => p[3] >= L.TUN[1] - 1 && p[3] <= L.s('andenmar') - 3), 2.4, 2.2); joint(e, [770.8, -210.4], [772.4, -208.8], 'rail'); joint(e, [770.8, -215.4], [772.3, -216.5], 'rail'); on(e, 776.4, -210.4, 200, () => D_.vending(e, { seed: 23, mat: 'steel_white', band: 'paint_blue' }), P); on(e, 808, -210.4, 0, () => K.lampPost(e, 3.0), P);
}
// ---------------------------------------------------------------- 9. BAJADA Y TÚNEL: billetes, molinillos, equipaje y dibujos a cera
export const PINWHEELS = []; {
  const k = R('santuario'), r = rng(1961), s0 = L.s('campana') + 34, s1 = L.s('tunel') - 16; let n = 0;
  Mar.shrine(k); Mar.descent(k);
  for (let s = s0 + 3; s < s1 - 2; s += 3.4) { const p = beside(s, -1.52 - 0.28 * (n % 2)), y = Math.max(H(p.x, p.z), p.y - 0.35); on(k, p.x, p.z, p.ry, () => { if (n % 3 === 0) K.jizo(k, 0.52); k.tube('bamboo', [[0.26, -0.26, 0.05], [0.27, 0.66, 0.06]], 0.008, 5); }, y); PINWHEELS.push({ p: xf(chain(T(p.x, y, p.z), RY(p.ry)), [0.27, 0.68, 0.09]), ry: p.ry, c: n }); n++; }
  const t = R('tunel'), D = linear(TUNNEL.map((p) => [...p]), 0.9), at = (i, v, ry, fn) => { const a = D[i], b = D[i + 1]; t.at(chain(T(...a), RY(Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.3), T(...v), RY(ry)), fn); };
  for (let i = 4; i < D.length - 6; i++) { const m = (i - 10) % 13, side = Math.floor((i - 10) / 13) % 2 ? -1 : 1; if (Mar.OPEN_CASES.some(([j]) => Math.abs(j - i) <= 1)) continue; if (i > 9 && (m < 3 || m > 10) || i > 37 && i < 49) continue; if (r() < 0.8) at(i, [0, 0, side * -1.98 + r.r(-0.04, 0.04)], side > 0 ? 0 : 180, () => K.suitcase(t, r)); }
  Mar.oldTunnel(t, { hw: 2.35, h: 4.2 });
}
// ---------------------------------------------------------------- 10. VIADUCTO, MEGAFONÍA Y TÚNEL CON VAGONETA
P_.viaduct(R('viaducto'), L.MIRAGE);
// Altavoces junto al recorrido: zona, metros y lado. story.mjs coloca ahí los avisos.
export const SPEAKERS = [['arrozales', 60, -3.4], ['arrozales', 236, 3.3], ['puente', 505, 3.05], ['puerto', 716, -3.4], ['calle', 915, 2.5], ['santuario', 1164, 2.7], ['andenmar', 1387.45, 3.6]].map(([z, s, lat]) => { const q = beside(s, lat), y = z === 'puente' ? q.y + 0.1 : z === 'andenmar' ? 2.35 : Math.max(H(q.x, q.z), q.y - 0.6); on(R(z), q.x, q.z, q.ry, () => P_.speakerPole(R(z), 6.0), y); return { z, s, p: [q.x, y + 5.6, q.z] }; });
// Postes de la barrera de la señal y tope de la vía
export const TL = linear(TUNNEL.map((p) => [...p]), 0.9), railAt = (i, v = [0, 0, 0], turn = 0) => { const a = TL[i], b = TL[i + 1], ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.2958; return { p: xf(chain(T(...a), RY(ry)), v), ry: ry + turn }; };
export const GATE = { mark: 49, bar: 54, car: 58, last: TL.length - 2 };
{ const t = R('tunel'), put_ = (i, v, turn, fn) => { const q = railAt(i, v, turn); t.at(chain(T(...q.p), RY(q.ry)), fn); }; put_(GATE.bar, [0, 0, 1.55], -90, () => P_.signalPost(t)); const e = R('andenmar'), way = [railAt(GATE.last).p, ...L.ROUTE.filter((p) => p[3] > L.TUN[1] + 1 && p[3] < L.s('andenmar') - 3).map((p) => p.slice(0, 3))].map((p) => [p[0], p[1] + 0.02, p[2]]), u = linear(way, 0.78); for (const s of [-1, 1]) e.sweep('rust', offset(way, s * 0.535), [[-0.05, 0], [-0.034, 0.09], [0.034, 0.09], [0.05, 0]]); for (let i = 1; i < u.length - 1; i++) { const a = u[i], b = u[i + 1]; e.at(chain(T(a[0], a[1] - 0.005, a[2]), RY(Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 57.3)), () => e.box('wood_dark', 0, 0, 0, 0.2, 0.05, 1.9, { skip: 'd' })); } const z = way.at(-1), y = way.at(-2); e.at(chain(T(...z), RY(Math.atan2(-(z[2] - y[2]), z[0] - y[0]) * 57.3)), () => { for (const s of [-0.535, 0.535]) e.at(T(0, 0.10, s), () => { e.box('wood_dark', 0, 0.06, 0, 0.30, 0.14, 0.14, { rz: 24 }); }); }); }
export { portal, clock, put, on, between, face };
