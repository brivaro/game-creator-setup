// Remate del tramo del tren al cruce: la arboleda del altar, las huellas de gente junto a la carretera,
// las traseras de la granja, las señales y los objetos olvidados del vagón y de la estación.
import { T, RX, RY, RZ, chain, xf, rng, lerp, clamp, smooth, vnoise, spline, norm, sub, add, mul } from './lib.mjs';
import * as L from './layout.mjs';
import * as K from './kit.mjs';
import * as C from './clutter.mjs';
import { H, CANAL } from './terrain.mjs';
import { write, centred, lines } from './glyphs.mjs';

const DEG = 57.2958;
// Punto a s metros del recorrido y lat metros a la derecha del eje de la calzada. El asfalto es una curva
// suave que en las vueltas se separa hasta 2 m de la línea del recorrido: lo de la carretera se mide desde él.
const ROAD = L.PATHS.find((p) => p.id === 'camino').pts;
export const Q = (s, lat) => {
  const p = L.along(s);
  let best = null;
  for (let i = 1; i < ROAD.length; i++) {
    const a = ROAD[i - 1], b = ROAD[i], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), t = clamp(((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (l * l)), x = a[0] + dx * t, z = a[2] + dz * t, d = Math.hypot(x - p[0], z - p[2]);
    if (!best || d < best.d) best = { d, x, z, y: lerp(a[1], b[1], t), tx: dx / l, tz: dz / l };
  }
  if (best.d > 3) { const n = L.along(s + 1), l = Math.hypot(n[0] - p[0], n[2] - p[2]); best = { x: p[0], y: p[1], z: p[2], tx: (n[0] - p[0]) / l, tz: (n[2] - p[2]) / l }; }
  return { x: best.x - best.tz * lat, y: best.y, z: best.z + best.tx * lat, tx: best.tx, tz: best.tz };
};
export const place = (s, lat) => { const q = Q(s, lat); return [q.x, H(q.x, q.z), q.z]; };
// Giro con +z mirando hacia quien llega, hacia delante o hacia la calzada.
export const facing = (s) => { const q = Q(s, 0); return Math.atan2(-q.tx, -q.tz) * DEG; };
const forward = (s) => { const q = Q(s, 0); return Math.atan2(q.tx, q.tz) * DEG; };
export const toRoad = (s, lat) => { const q = Q(s, 0), e = Math.sign(lat); return Math.atan2(q.tz * e, -q.tx * e) * DEG; };
const channel = spline(CANAL.map(([x, , z]) => [x, 2.5, z]), 0.8);
const channelGap = (x, z) => channel.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[2] - z)), 1e9);

// ------------------------------------------------------------------ La arboleda del altar
export const GROVE = { s0: 160, s1: 198 };
// Alcanforeros: s, lat, radio del tronco y altura. El grande lleva la cuerda sagrada, detrás del altar.
const CAMPHORS = [
  { s: 163.6, lat: 6.1, r: 0.62, h: 12.5 }, { s: 176.2, lat: 8.3, r: 1.18, h: 15, sacred: true }, { s: 182.8, lat: 5.7, r: 0.54, h: 11.5 }, { s: 194.2, lat: 6.0, r: 0.74, h: 13 },
  { s: 167.5, lat: -8.8, r: 0.82, h: 14 }, { s: 181.5, lat: -8.4, r: 0.70, h: 13 }, { s: 194.5, lat: -8.8, r: 0.64, h: 12 },
];
const CEDARS = [[160.4, 9.4, 3, 18], [168.4, 10.8, 1, 22], [183.5, 10.4, 2, 21], [197.6, 9.2, 3, 19], [161.5, -10.8, 2, 19], [174.5, -10.4, 1, 23], [188.5, -10.6, 3, 20]];
// Farolillos de piedra a ambos lados. Dos dan luz al anochecer.
const LANTERNS = [[164.5, 3.0, 1], [166.0, -2.6, 0], [179.6, 3.05, 0], [182.6, -2.45, 1], [195.6, 3.0, 0]];
export const BASIN = [170.0, 5.6];
export const inGrove = (x, z) => {
  if (x < -70 || x > -30 || z > -118 || z < -178) return false;
  const s = L.sAt(x, z); if (s < GROVE.s0 + 0.6 || s > GROVE.s1 - 0.6) return false;
  const q = Q(s, 0), lat = (x - q.x) * -q.tz + (z - q.z) * q.tx;
  return lat > -4 && lat < 12.5;
};

const trunkRadius = (t, a, y) => t.r * (1 + 0.8 * Math.exp(-Math.max(0, y) * 2.3)) * (1 - 0.3 * clamp(y / t.fork)) * (1 + 0.11 * Math.sin(5 * a + t.ph + y * 0.45) + 0.065 * Math.sin(11 * a - y * 1.6 + t.ph * 3));
function trunk(k, t) {
  const g = k.group('bark'), n = 30, ys = [-0.4, 0, 0.18, 0.42, 0.75, 1.2, 1.75, 2.35, 3.1, lerp(3.1, t.fork, 0.5), t.fork], base = g.p.length / 3;
  for (const y of ys) for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, R = trunkRadius(t, a, y), c = Math.cos(a), s = Math.sin(a), moss = clamp(1 - y / 2.4) * clamp(vnoise(a * 2.3 + t.ph, y * 1.7) * 1.6 - 0.35);
    k.vert(g, [t.x + c * R, t.y + y, t.z + s * R], [c, 0.18, s], [i / n * Math.round(t.r * 6.283 * 1.3), -y * 0.8], [lerp(0.78, 0.55, moss), lerp(0.74, 0.82, moss), lerp(0.66, 0.34, moss)]);
  }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n; i++) { const q = base + j * (n + 1) + i, u = q + n + 1; g.i.push(q, u, q + 1, q + 1, u, u + 1); }
  const top = [t.x, t.y + t.fork + 0.55, t.z];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, A = trunkRadius(t, a, t.fork), B = trunkRadius(t, b, t.fork); k.tri('bark', [t.x + Math.cos(b) * B, t.y + t.fork, t.z + Math.sin(b) * B], [t.x + Math.cos(a) * A, t.y + t.fork, t.z + Math.sin(a) * A], top); }
  k.solid('muro', t.x, t.y + 1.2, t.z, t.r * 1.9, 2.8, t.r * 1.9);
}
const cubic = (a, b, c, d, t) => [0, 1, 2].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]);
function limb(k, t, target, r, radius) {
  const a = Math.atan2(target[2] - t.z, target[0] - t.x), y0 = t.fork * r.r(0.78, 1.0), R = trunkRadius(t, a, y0) * 0.45;
  const from = [t.x + Math.cos(a) * R, t.y + y0, t.z + Math.sin(a) * R], d = sub(target, from);
  const b = add(from, [d[0] * 0.22, 1.7 + r.r(-0.3, 0.5), d[2] * 0.22]), c = add(from, [d[0] * 0.68 + r.r(-0.6, 0.6), d[1] + r.r(0.3, 1.0), d[2] * 0.68 + r.r(-0.6, 0.6)]);
  const pts = Array.from({ length: 9 }, (_, i) => cubic(from, b, c, target, i / 8));
  k.tube('bark', pts, pts.map((_, i) => lerp(radius, 0.045, (i / 8) ** 0.75)), 7, { tint: [0.66, 0.64, 0.56] });
  return pts;
}
function roots(k, t, r, reach) {
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + r.r(-0.3, 0.3), len_ = reach * r.r(0.7, 1.15), R = trunkRadius(t, a, 0.7);
    rootPath(k, [t.x + Math.cos(a) * R * 0.72, t.y + 0.78, t.z + Math.sin(a) * R * 0.72], [t.x + Math.cos(a) * (R + len_), 0, t.z + Math.sin(a) * (R + len_)], t.r * 0.24, r);
  }
}
// Raíz desde el tronco hasta un punto del suelo: baja enseguida, serpea a ras y se entierra en la punta.
function rootPath(k, from, to, radius, r, ground = drawn) {
  const n = 12, d = [to[0] - from[0], to[2] - from[2]], l = Math.hypot(...d) || 1, side = [-d[1] / l, d[0] / l], ph = r() * 6;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, w = Math.sin(u * 7 + ph) * 0.16 * Math.min(1, u * 3), x = lerp(from[0], to[0], u) + side[0] * w, z = lerp(from[2], to[2], u) + side[1] * w, g = ground(x, z), rad = lerp(radius, 0.022, u);
    const y = lerp(from[1], g + rad * 0.35 + Math.max(0, Math.sin(u * 13 + ph)) * 0.04, smooth(0, 0.28, u)) - smooth(0.82, 1, u) * 0.08;
    return [x, y, z];
  });
  k.tube('bark', pts, pts.map((_, i) => lerp(radius, 0.022, i / n)), 6, { tint: [0.62, 0.62, 0.46] });
}
const shide = (k, x, y, z, ry) => k.at(chain(T(x, y, z), RY(ry)), () => {
  K.sway(k, 0.42, () => { for (let i = 0; i < 4; i++) { const u = (i % 2) * 0.055, top = -i * 0.095; k.quad('cloth_white', [u - 0.055, top - 0.11, 0.004 * i], [u + 0.02, top - 0.11, 0.004 * i], [u + 0.02, top, 0.004 * i], [u - 0.055, top, 0.004 * i], { tint: [1.15, 1.13, 1.05] }); } });
});
function sacredRope(k, t, front) {
  const Y = 1.95, at = (a, o, rad) => { const droop = Math.max(0, Math.cos(a - front)) ** 4 * 0.14, R = trunkRadius(t, a, Y - droop) + rad + 0.028 * Math.cos(a * 38 + o); return [t.x + Math.cos(a) * R, t.y + Y - droop + 0.036 * Math.sin(a * 38 + o), t.z + Math.sin(a) * R]; };
  for (const o of [0, 2.1, 4.2]) k.tube('rope', Array.from({ length: 121 }, (_, i) => at(i / 120 * Math.PI * 2, o, 0.055)), 0.048, 6, { tint: [1.15, 1.05, 0.8] });
  for (const e of [-0.62, -0.22, 0.2, 0.6]) { const a = front + e, p = at(a, 0, 0.102); shide(k, p[0], p[1] - 0.015, p[2], 90 - a * DEG); }
  // Nudo y borlas de paja.
  for (const e of [-0.42, 0.42]) { const p = at(front + e, 0, 0.12); k.cyl('rope', p[0], p[1] - 0.34, p[2], 0.075, 0.028, 0.30, 9, { tint: [1.2, 1.08, 0.75] }); }
}
const mossy = (k, x, y, z, R, r) => { for (let i = 0; i < 6; i++) k.sphere('leaf_plain', x + r.r(-R, R), y + r.r(-0.012, 0.004), z + r.r(-R, R), R * r.r(0.35, 0.7), 8, { sy: 0.24, tint: [0.30, 0.42, 0.16] }); };
function stoneLantern(k, s, lat, lit, r) {
  const p = place(s, lat);
  k.at(chain(T(p[0], p[1], p[2]), RY(toRoad(s, lat) + r.r(-9, 9)), RZ(r.r(-2.4, 2.4))), () => {
    K.toro(k); mossy(k, 0, 0.34, 0, 0.2, r); mossy(k, 0, 1.40, 0, 0.16, r);
    if (lit) k.light(0, 1.02, 0.2, [1, 0.72, 0.40], 0.8, 4.5);
  });
}
// Pilón de manos: agua que cae por una caña, cazo y piedras alrededor.
function basin(k, r) {
  const p = place(...BASIN);
  k.at(chain(T(p[0], p[1], p[2]), RY(toRoad(...BASIN))), () => {
    k.lathe('stone', 0, -0.08, 0, [[0.40, 0], [0.47, 0.18], [0.46, 0.52], [0.41, 0.56], [0.33, 0.55], [0.28, 0.40], [0.001, 0.38]], 14, { tint: [0.74, 0.80, 0.68] });
    k.lathe('water_still', 0, 0.405, 0, [[0.296, 0], [0.001, 0.002]], 14);
    k.cyl('bamboo', -0.56, -0.1, -0.22, 0.05, 0.045, 0.96, 9, { tint: [0.9, 1.0, 0.6] });
    k.tube('bamboo', [[-0.56, 0.80, -0.22], [-0.34, 0.74, -0.13], [-0.14, 0.68, -0.05]], 0.028, 7, { tint: [1, 1.05, 0.65] });
    k.tube('water_still', [[-0.14, 0.672, -0.05], [-0.10, 0.60, -0.035], [-0.085, 0.49, -0.03]], [0.008, 0.006, 0.004], 5);
    for (const x of [-0.12, 0.14]) k.tube('bamboo', [[x, 0.495, -0.40], [x, 0.495, 0.40]], 0.016, 6);
    k.lathe('wood', 0.02, 0.505, 0.12, [[0.045, 0], [0.065, 0.075], [0.055, 0.075], [0.04, 0.015], [0.001, 0.015]], 12); k.tube('bamboo', [[0.06, 0.56, 0.12], [0.36, 0.52, 0.06]], 0.009, 5);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.sphere('slab', Math.cos(a) * 0.62 + r.r(-0.05, 0.05), 0.01, Math.sin(a) * 0.62 + r.r(-0.05, 0.05), r.r(0.09, 0.15), 8, { sy: 0.45, tint: [0.7, 0.74, 0.66] }); }
    mossy(k, 0.22, 0.47, -0.26, 0.09, r);
    k.solid('muro', 0, 0.35, 0, 0.9, 0.9, 0.9);
  });
}
// Altura del terreno tal como se dibuja junto al camino (malla de 2 m): H es la exacta, y entre vértices difieren.
const drawn = (x, z) => {
  const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j, h = (a, b) => H((i + a) * 2, (j + b) * 2), a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1);
  if ((i + j) & 1) return u + v < 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d);
  return v > u ? a + v * (c - a) + u * (d - c) : a + u * (b - a) + v * (d - b);
};
// Suelo del bosquecillo: tierra y musgo que se funden con el terreno (el borde se hunde bajo la hierba).
function forestFloor(k, r) {
  const g = k.group('soil'), step = 0.5;
  for (const e of [-1, 1]) {
    const nS = Math.round((GROVE.s1 - GROVE.s0) / step), nL = e > 0 ? 19 : 8, base = g.p.length / 3, inside = [];
    for (let i = 0; i <= nS; i++) {
      const s = GROVE.s0 + i * step, q0 = Q(s, 0);
      let far = e > 0 ? 11.6 : 4.4; if (e < 0) { let d = 1.9; while (d < far) { const q = Q(s, -d); if (channelGap(q.x, q.z) < 1.45) break; d += 0.15; } far = d; }
      const ends = smooth(GROVE.s0, GROVE.s0 + 6, s) * smooth(GROVE.s1, GROVE.s1 - 6, s);
      for (let j = 0; j <= nL; j++) {
        const lat = lerp(1.93, far, j / nL), x = q0.x - q0.tz * lat * e, z = q0.z + q0.tx * lat * e, n = vnoise(x / 1.1, z / 1.1), m = vnoise(x / 2.3 + 7, z / 2.3), cover = ends * smooth(1.06, 0.62, j / nL) * 1.5 - n * 0.85 * smooth(0.08, 0.4, j / nL);
        const y = drawn(x, z) + (cover > 0.04 ? 0.024 : -0.07), moss = clamp(m * 2.2 - 0.8), shade = 0.82 + 0.3 * n;
        inside.push(cover > 0.04);
        k.vert(g, [x, y, z], [0, 1, 0], [x * 0.7, z * 0.7], [lerp(0.52, 0.28, moss) * shade, lerp(0.42, 0.46, moss) * shade, lerp(0.30, 0.17, moss) * shade]);
      }
    }
    for (let i = 0; i < nS; i++) for (let j = 0; j < nL; j++) {
      const a = i * (nL + 1) + j, b = a + nL + 1; if (!(inside[a] || inside[a + 1] || inside[b] || inside[b + 1])) continue;
      if (e > 0) g.i.push(base + a, base + a + 1, base + b + 1, base + a, base + b + 1, base + b); else g.i.push(base + a, base + b, base + b + 1, base + a, base + b + 1, base + a + 1);
    }
  }
  // Hojarasca: hojas caídas sobre la tierra y sobre el asfalto, amontonadas en los bordes.
  const leaf = [[0.62, 0.42, 0.10], [0.45, 0.24, 0.07], [0.34, 0.38, 0.10], [0.55, 0.16, 0.06], [0.50, 0.46, 0.16]];
  for (let i = 0; i < 2300; i++) {
    const s = r.r(GROVE.s0 - 3, GROVE.s1 + 3), edge = r() < 0.5, lat = edge ? (r() < 0.5 ? -1 : 1) * r.r(1.3, 2.5) : r.r(-4, 9), q = Q(s, lat), road = Math.abs(lat) < 1.93;
    if (lat < -1.9 && channelGap(q.x, q.z) < 1.6) continue;
    const y = (road ? q.y + 0.005 : drawn(q.x, q.z) + 0.036) + (i % 7) * 0.0006, a = r() * 6.283, l = r.r(0.045, 0.085), w = l * 0.5, c = Math.cos(a), d = Math.sin(a), tip = road ? 0.004 : r.r(0.004, 0.028);
    k.quad('petal', [q.x - c * l, y, q.z - d * l], [q.x - d * w, y, q.z + c * w], [q.x + c * l, y + tip, q.z + d * l], [q.x + d * w, y, q.z - c * w], { tint: r.pick(leaf), n: [0, 1, 0] });
  }
}
// Raíces que cruzan hasta el arcén y levantan el borde del asfalto.
function brokenRoad(k, trees, r) {
  for (const [s, i] of [[164.8, 0], [175.2, 1], [178.4, 1], [193.0, 3]]) {
    const t = trees[i], end = Q(s, 1.62), a = Math.atan2(end.z - t.z, end.x - t.x), R = trunkRadius(t, a, 0.6);
    rootPath(k, [t.x + Math.cos(a) * R * 0.7, H(t.x, t.z) + 0.7, t.z + Math.sin(a) * R * 0.7], [end.x, 0, end.z], t.r * 0.22 + 0.04, r, (x, z) => lerp(drawn(x, z), end.y + 0.01, smooth(1.0, 0.35, Math.hypot(x - end.x, z - end.z))));
    for (let j = 0; j < 3; j++) {
      const p = Q(s + (j - 1) * 0.40, 1.52);
      k.at(chain(T(p.x, p.y - 0.022, p.z), RY(forward(s) + r.r(-5, 5)), RZ(j === 1 ? 4 : 2), RX((j - 1) * 2)), () => k.bbox('asphalt', 0, 0, 0, 0.44, 0.045, 0.41, 0.006, { tint: [0.86, 0.85, 0.84] }));
    }
    let lat = 1.45, ss = s; const crack = [];
    for (let j = 0; j < 7; j++) { const p = Q(ss, lat); crack.push([p.x, p.y + 0.002, p.z]); lat -= r.r(0.08, 0.22); ss += r.r(-0.35, 0.35); }
    k.tube('dark', crack, crack.map((_, j) => 0.008 - j * 0.001), 4);
  }
}
function canopy(k, trees, r) {
  const clump = (p, R, n, low) => K.blob(k, low ? 'leaf_dark' : 'leaf_broad', p[0], p[1], p[2], R, n, r, { cs: 1.25 / R, sy: 0.62, dim: low ? 0.82 : r.r(0.86, 1.05), wind: 0.16 });
  const nearest = (p) => trees.reduce((m, t) => (Math.hypot(t.x - p[0], t.z - p[2]) < Math.hypot(m.x - p[0], m.z - p[2]) ? t : m));
  // Bóveda sobre la carretera: ramas desde el árbol más cercano hasta cada mata.
  for (let i = 0; i < 11; i++) for (const [j, lat] of [-5.4, -1.9, 1.5, 4.6].entries()) {
    const s = 162.4 + i * 3.45 + (j % 2) * 1.5 + r.r(-0.7, 0.7), l = lat + r.r(-0.8, 0.8), q = Q(s, l), edge = Math.min(1, (s - 161) / 6, (199.5 - s) / 6);
    const y = q.y + lerp(6.2, 8.3, clamp(1 - Math.abs(l) / 7)) + r.r(-0.35, 0.6) - (1 - edge) * 0.7, target = [q.x, y, q.z], t = nearest(target);
    const pts = limb(k, t, target, r, t.r * 0.22 + 0.05);
    clump([target[0], target[1] + 0.15, target[2]], r.r(1.9, 2.4), 46); clump(add(pts[6], [r.r(-0.5, 0.5), 0.5, r.r(-0.5, 0.5)]), r.r(1.4, 1.9), 30);
    for (let n = 0; n < 2; n++) {
      const a = r() * 6.283, end = add(target, [Math.cos(a) * r.r(1.5, 2.4), r.r(-0.4, 0.9), Math.sin(a) * r.r(1.5, 2.4)]);
      k.tube('bark', [pts[7], add(mul(add(pts[7], end), 0.5), [0, 0.3, 0]), end], [0.06, 0.04, 0.02], 5, { tint: [0.66, 0.64, 0.56] }); clump(end, r.r(1.25, 1.7), 30, n === 1);
    }
  }
  // Ramas bajas que cuelgan en las dos bocas: se pasa por debajo para entrar.
  for (const [s, lat, h] of [[161.6, 3.4, 4.9], [162.4, -3.2, 5.4], [163.6, 0.6, 6.1], [196.4, 3.6, 5.1], [196.0, -3.0, 5.6], [197.4, 0.2, 6.2], [172.5, 3.8, 4.7], [186.5, -3.6, 5.0]]) {
    const q = Q(s, lat), target = [q.x, q.y + h, q.z], t = nearest(target); limb(k, t, target, r, 0.14);
    for (let n = 0; n < 4; n++) clump(add(target, [r.r(-1, 1), r.r(-0.25, 0.45), r.r(-1, 1)]), r.r(0.65, 1.0), 20, true);
  }
  // Copas: tres guías por tronco y la masa que se ve desde lejos.
  for (const t of trees) for (let n = 0; n < 3; n++) {
    const a = t.ph + n * 2.09, d = t.h * 0.2, end = [t.x + Math.cos(a) * d, t.y + t.h * r.r(0.74, 0.88), t.z + Math.sin(a) * d], from = [t.x + Math.cos(a) * t.r * 0.3, t.y + t.fork - 0.25, t.z + Math.sin(a) * t.r * 0.3];
    k.tube('bark', [from, [lerp(from[0], end[0], 0.35), lerp(from[1], end[1], 0.55), lerp(from[2], end[2], 0.35)], end], [t.r * 0.46, t.r * 0.28, 0.07], 9, { tint: [0.7, 0.68, 0.58] });
    for (let m = 0; m < 4; m++) clump(add(end, [r.r(-2.2, 2.2), r.r(-1.2, 1.5), r.r(-2.2, 2.2)]), r.r(2.0, 2.7), 38);
  }
}
export function grove(k) {
  const r = rng(1652);
  const trees = CAMPHORS.map((c, i) => { const p = place(c.s, c.lat); return { ...c, x: p[0], y: p[1], z: p[2], fork: c.h * 0.33, ph: i * 1.7 + 0.4 }; });
  for (const t of trees) { trunk(k, t); roots(k, t, r, t.r * 1.7 + 0.5); mossy(k, t.x + t.r * 1.2, t.y + 0.04, t.z, 0.3, r); }
  const great = trees[1], road = Q(great.s, 0);
  sacredRope(k, great, Math.atan2(road.z - great.z, road.x - great.x));
  canopy(k, trees, r);
  for (const [s, lat, seed, h] of CEDARS) {
    const p = place(s, lat);
    k.at(T(p[0], p[1] - 0.1, p[2]), () => K.treeCedar(k, seed * 17, h, 0.5)); k.solid('muro', p[0], p[1] + 1, p[2], 1.1, 2.4, 1.1);
  }
  for (const [s, lat, lit] of LANTERNS) stoneLantern(k, s, lat, lit, r);
  basin(k, r); forestFloor(k, r); brokenRoad(k, trees, r);
  // Sotobosque: matas al pie de los troncos y un seto espeso detrás, que cierra la arboleda por los lados.
  const shrub = (x, z, R, seed) => k.at(T(x, H(x, z) - 0.08, z), () => K.bush(k, seed, R, seed % 3 ? 'leaf_dark' : 'leaf_broad', Math.round(14 + R * 22)));
  trees.forEach((t, i) => { for (let n = 0; n < 5; n++) { const a = n * 1.31 + t.ph, d = t.r * 1.5 + r.r(0.25, 0.9), x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, q = Q(L.sAt(x, z), 0); if (Math.hypot(x - q.x, z - q.z) > 4.4 && channelGap(x, z) > 2.2) shrub(x, z, r.r(0.24, 0.44), i * 7 + n); } });
  for (let s = 161.5; s < 198; s += 1.7) {
    if (Math.abs(s - 188) > 2.2) { const p = place(s + r.r(-0.5, 0.5), r.r(10.6, 11.6)); shrub(p[0], p[2], r.r(0.55, 1.0), Math.round(s)); }
    const q = Q(s, -10.4 - r.r(0, 1.2)); if (channelGap(q.x, q.z) > 2.2) shrub(q.x, q.z, r.r(0.6, 1.1), Math.round(s) + 3);
  }
  // Helechos y musgo en el arcén.
  for (let i = 0; i < 90; i++) {
    const s = r.r(GROVE.s0 + 3, GROVE.s1 - 3), lat = r() < 0.75 ? r.r(2.2, 4.8) : -r.r(2.2, 3.4), q = Q(s, lat); if (lat < 0 && channelGap(q.x, q.z) < 1.8) continue;
    const y = drawn(q.x, q.z);
    if (i % 3) k.at(T(q.x, y - 0.03, q.z), () => K.tuft(k, 40 + i % 5, 'grass', { n: 9, h: r.r(0.14, 0.30), r: 0.16, w: 0.02 }));
    else mossy(k, q.x, y + 0.028, q.z, r.r(0.14, 0.28), r);
  }
}

// ------------------------------------------------------------------ Gente que estaba hace un momento
const ink = { tint: [0.55, 0.52, 0.5] };
// Tablón de anuncios con el cartel de la Noche de la Marea a medio pegar.
export function noticeBoard(k) {
  const r = rng(41);
  for (const x of [-0.82, 0.82]) { k.bbox('wood_dark', x, 1.02, 0, 0.09, 2.24, 0.09, 0.012); k.solid('muro', x, 0.9, 0, 0.12, 1.9, 0.12); }
  k.bbox('wood', 0, 1.38, 0, 1.58, 1.06, 0.045, 0.008, { tint: [0.9, 0.78, 0.62] }); for (const y of [0.82, 1.94]) k.bbox('wood_dark', 0, y, 0.012, 1.66, 0.07, 0.07, 0.01);
  for (const e of [-1, 1]) k.at(chain(T(0, 2.07, e * 0.14), RX(e * 24)), () => k.bbox('wood_grey', 0, 0, 0, 1.94, 0.035, 0.34, 0.008));
  k.at(T(0, 0, 0.0245), () => {
    // Cartel nuevo: pegado por arriba a la izquierda; la esquina derecha se ha vencido y enseña el envés.
    const x0 = -0.70, x1 = -0.02, y0 = 0.90, y1 = 1.86, fx = -0.25, fy = 1.66;
    k.quad('paper', [x0, y0, 0.002], [x1, y0, 0.002], [x1, fy, 0.002], [x0, fy, 0.002], { tint: [1, 0.93, 0.78] });
    k.quad('paper', [x0, fy, 0.002], [x1, fy, 0.002], [fx, y1, 0.002], [x0, y1, 0.002], { tint: [1, 0.93, 0.78] });
    k.tri('paper', [x1, fy, 0.004], [fx, y1, 0.004], [-0.19, 1.61, 0.085], { tint: [1.08, 1.06, 1.0] });
    k.tri('paper', [fx, y1, 0.0035], [x1, fy, 0.0035], [-0.19, 1.61, 0.0845], { tint: [0.9, 0.86, 0.76] });
    k.at(T(-0.36, 0, 0.0045), () => {
      centred(k, 'paint_red', 'しおまつり', 1.36, 0.11, { w: 0.13 });
      for (let i = 0; i < 3; i++) { const y = 1.22 - i * 0.052; k.tube('paint_blue', Array.from({ length: 17 }, (_, j) => [-0.27 + j * 0.034, y + Math.sin(j * 1.35 + i) * 0.016, 0]), 0.006, 4); }
      for (const x of [-0.21, 0.0, 0.21]) { k.sphere('paint_red', x, 1.02, -0.012, 0.036, 10, { sy: 1.25 }); k.box('paint_black', x, 1.072, 0.002, 0.04, 0.01, 0.006); }
      lines(k, 'paint_black', -0.28, 0.955, 0.56, 1, 0.034, r);
    });
    // Restos de otros años, rasgados.
    for (const [x, y, w, h, a, c] of [[0.36, 1.52, 0.52, 0.58, -2, [0.86, 0.90, 0.86]], [0.44, 1.07, 0.38, 0.30, 4, [0.94, 0.84, 0.66]]]) k.at(chain(T(x, y, 0.002), RZ(a)), () => { k.box('paper', 0, 0, 0, w, h, 0.002, { tint: c }); k.at(T(0, 0, 0.002), () => lines(k, 'paint_black', -w * 0.4, h * 0.28, w * 0.8, 4, h * 0.17, r)); });
    for (const [x, y] of [[x0 + 0.02, y1 - 0.02], [x0 + 0.02, y0 + 0.03], [0.14, 1.79], [0.58, 1.79]]) k.sphere('brass', x, y, 0.006, 0.011, 8);
  });
  // Cubo de engrudo con su brocha, y el rollo de carteles que quedaba.
  k.at(T(-0.42, 0, 0.30), () => { C.bucket(k); k.lathe('paper', 0, 0.20, 0, [[0.11, 0], [0.001, 0.004]], 14, { tint: [0.92, 0.9, 0.8] }); k.tube('wood', [[0.02, 0.16, 0], [0.17, 0.44, 0.05]], 0.012, 6); k.box('bark', 0.012, 0.17, 0, 0.06, 0.09, 0.025, { rz: -30 }); });
  for (const [x, z, a] of [[0.24, 0.24, 12], [0.30, 0.34, -8], [0.18, 0.40, 31]]) k.at(chain(T(x, 0.032, z), RY(a), RZ(90)), () => k.cyl('paper', 0, -0.30, 0, 0.032, 0.032, 0.60, 10, { tint: [1, 0.94, 0.8] }));
}
// Caseta de un perro que no está: cadena cerrada, collar en el suelo y el agua puesta.
export function kennel(k) {
  const r = rng(12);
  k.bbox('wood_grey', 0, 0.03, 0, 0.86, 0.07, 0.94, 0.01);
  for (const x of [-0.39, 0.39]) k.bbox('wood', x, 0.36, 0, 0.04, 0.62, 0.86, 0.006, { grain: 'y', tint: [0.86, 0.7, 0.55] });
  k.bbox('wood', 0, 0.36, -0.41, 0.80, 0.62, 0.04, 0.006, { tint: [0.86, 0.7, 0.55] });
  for (const x of [-0.29, 0.29]) k.bbox('wood', x, 0.36, 0.41, 0.22, 0.62, 0.04, 0.006, { grain: 'y', tint: [0.86, 0.7, 0.55] });
  k.bbox('wood', 0, 0.60, 0.41, 0.36, 0.14, 0.04, 0.006, { tint: [0.86, 0.7, 0.55] });
  k.quad('dark', [-0.19, 0.06, 0.30], [0.19, 0.06, 0.30], [0.19, 0.54, 0.30], [-0.19, 0.54, 0.30]);
  for (const z of [-0.41, 0.41]) { k.tri('wood', [-0.41, 0.67, z], [0.41, 0.67, z], [0, 0.95, z], { tint: [0.8, 0.66, 0.52] }); k.tri('wood', [0.41, 0.67, z], [-0.41, 0.67, z], [0, 0.95, z], { tint: [0.8, 0.66, 0.52] }); }
  for (const e of [-1, 1]) k.at(chain(T(e * 0.245, 0.815, 0), RZ(-e * 34)), () => k.bbox('paint_red', 0, 0.015, 0, 0.62, 0.032, 1.04, 0.008, { tint: [0.78, 0.62, 0.55] }));
  k.tube('rust', [[0, 0.99, -0.52], [0, 0.99, 0.52]], 0.018, 7);
  k.bbox('wood', 0, 0.74, 0.442, 0.26, 0.10, 0.018, 0.004, { tint: [1.15, 1.05, 0.9] }); k.at(T(0, 0.708, 0.452), () => centred(k, 'paint_black', 'こま', 0, 0.068, { w: 0.12 }));
  k.solid('muro', 0, 0.5, 0, 0.9, 1.0, 1.0);
  // Estaca, cadena eslabón a eslabón y el collar cerrado en el suelo.
  k.cyl('rust', 0.62, -0.05, 0.55, 0.022, 0.018, 0.24, 7);
  const path = spline([[0.62, 0.13, 0.55], [0.66, 0.016, 0.70], [0.48, 0.016, 0.96], [0.62, 0.016, 1.20], [0.34, 0.016, 1.42], [0.06, 0.018, 1.38]], 0.043);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], d = sub(path[i + 1], a), yaw = Math.atan2(d[0], d[2]) * DEG, flat = i % 2;
    k.at(chain(T(a[0], a[1], a[2]), RY(yaw), RZ(flat ? 0 : 72)), () => k.tube('steel', Array.from({ length: 9 }, (_, j) => { const t = j / 8 * 6.283; return [Math.cos(t) * 0.014, 0, 0.018 + Math.sin(t) * 0.027]; }), 0.005, 4, { tint: [0.6, 0.55, 0.5] }));
  }
  k.tube('paint_red', Array.from({ length: 21 }, (_, j) => { const t = j / 20 * 6.283; return [-0.05 + Math.cos(t) * 0.11, 0.02, 1.38 + Math.sin(t) * 0.095]; }), 0.017, 6); k.sphere('brass', -0.05, 0.024, 1.49, 0.026, 8);
  for (const [x, z, water] of [[-0.44, 0.74, true], [-0.20, 0.86, false]]) { k.lathe('steel', x, 0, z, [[0.085, 0], [0.115, 0.07], [0.10, 0.07], [0.075, 0.015], [0.001, 0.015]], 18); if (water) k.lathe('water_still', x, 0.052, z, [[0.092, 0], [0.001, 0.001]], 18); else for (let i = 0; i < 14; i++) k.sphere('bark', x + r.r(-0.05, 0.05), 0.024, z + r.r(-0.05, 0.05), r.r(0.009, 0.015), 6, { tint: [1.3, 1.0, 0.7] }); }
  k.at(chain(T(0.28, 0, 0.66), RY(40)), () => C.zori(k));
}
// Tractor pequeño parado en el arcén, con la llave puesta. Mira a +z.
export function tractor(k) {
  const red = { tint: [0.92, 0.62, 0.42] }, tire = { tint: [1.5, 1.45, 1.4] };
  const wheel = (x, y, z, R, w, lugs) => {
    const e = Math.sign(x);
    k.at(chain(T(x, y, z), RZ(90)), () => {
      k.lathe('paint_black', 0, 0, 0, [[R * 0.62, -w / 2], [R * 0.90, -w / 2], [R, -w * 0.30], [R, w * 0.30], [R * 0.90, w / 2], [R * 0.62, w / 2]], 30, tire);
      k.lathe('paint_cream', 0, 0, 0, [[0.001, -w * 0.20], [R * 0.55, -w * 0.28], [R * 0.64, -w / 2 + 0.01], [R * 0.64, w / 2 - 0.01], [R * 0.55, w * 0.28], [0.001, w * 0.20]], 24, { tint: [0.9, 0.86, 0.72] });
      k.cyl('steel_dark', 0, -w / 2 - 0.035, 0, R * 0.17, R * 0.17, w + 0.07, 12);
    });
    for (let i = 0; i < lugs; i++) for (const side of [-1, 1]) k.at(chain(T(x, y, z), RX(i / lugs * 360 + (side > 0 ? 180 / lugs : 0))), () => k.box('paint_black', side * w * 0.22, R + 0.008, 0, w * 0.56, 0.04, R * 0.12, { ry: side * e * 28, tint: tire.tint }));
  };
  for (const e of [-1, 1]) { wheel(e * 0.55, 0.53, -0.48, 0.50, 0.24, 16); wheel(e * 0.46, 0.29, 0.86, 0.27, 0.15, 12); }
  k.tube('steel_dark', [[-0.46, 0.29, 0.86], [0.46, 0.29, 0.86]], 0.045, 8); k.tube('steel_dark', [[-0.44, 0.53, -0.48], [0.44, 0.53, -0.48]], 0.07, 10);
  k.bbox('steel_dark', 0, 0.50, 0.18, 0.34, 0.30, 1.36, 0.04);
  // Capó, rejilla, faro y escape.
  k.bbox('paint_red', 0, 0.84, 0.66, 0.48, 0.40, 0.76, 0.10, red); k.bbox('paint_red', 0, 0.86, 0.22, 0.52, 0.46, 0.16, 0.04, red);
  for (let i = 0; i < 6; i++) k.box('steel_dark', 0, 0.73 + i * 0.045, 1.043, 0.30, 0.018, 0.012);
  for (const e of [-1, 1]) { k.at(chain(T(e * 0.16, 0.99, 1.035), RX(90)), () => { k.cyl('steel', 0, -0.02, 0, 0.062, 0.062, 0.045, 14); k.cyl('glass', 0, 0.026, 0, 0.048, 0.044, 0.008, 14); }); for (let i = 0; i < 4; i++) k.box('dark', e * 0.243, 0.76 + i * 0.05, 0.72, 0.004, 0.016, 0.30); }
  k.tube('rust', [[-0.225, 0.70, 0.55], [-0.275, 0.94, 0.46], [-0.31, 1.58, 0.44]], 0.032, 9); k.tube('steel_dark', [[-0.283, 1.06, 0.455], [-0.301, 1.40, 0.447]], 0.052, 10);
  // Salpicadero, volante y la llave con su amuleto.
  k.bbox('paint_red', 0, 1.02, 0.12, 0.42, 0.18, 0.16, 0.03, red);
  k.at(chain(T(0, 1.06, 0.035), RX(-18)), () => { k.box('steel_dark', 0, 0, 0, 0.30, 0.10, 0.012); for (const x of [-0.07, 0.01]) k.at(chain(T(x, 0.005, -0.008), RX(-90)), () => { k.cyl('steel', 0, 0, 0, 0.026, 0.026, 0.006, 14); k.cyl('paper', 0, 0.006, 0, 0.021, 0.021, 0.001, 14); });
    k.at(chain(T(0.095, 0.0, -0.012), RX(-90)), () => k.cyl('brass', 0, 0, 0, 0.018, 0.018, 0.012, 12)); k.box('brass', 0.095, 0, -0.036, 0.007, 0.028, 0.028);
    k.tube('rope', [[0.095, -0.008, -0.045], [0.10, -0.06, -0.05], [0.097, -0.10, -0.045]], 0.0035, 4); k.bbox('cloth_red', 0.097, -0.135, -0.045, 0.04, 0.07, 0.012, 0.005); k.box('brass', 0.097, -0.128, -0.052, 0.022, 0.022, 0.002); });
  k.tube('steel_dark', [[0, 1.08, 0.12], [0, 1.30, -0.06]], 0.022, 8);
  k.at(chain(T(0, 1.31, -0.07), RX(-40)), () => { k.tube('paint_black', Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.283) * 0.17, 0, Math.sin(i / 24 * 6.283) * 0.17]), 0.017, 7); for (let i = 0; i < 3; i++) k.tube('steel_dark', [[0, 0, 0], [Math.cos(i * 2.09 + 0.5) * 0.17, 0, Math.sin(i * 2.09 + 0.5) * 0.17]], 0.01, 5); });
  // Asiento sobre su ballesta, con una toalla olvidada.
  k.tube('steel_dark', [[0, 0.66, -0.25], [0, 0.72, -0.52], [0, 0.92, -0.58]], 0.028, 7);
  k.bbox('paint_black', 0, 0.95, -0.56, 0.36, 0.07, 0.32, 0.03, { tint: [2, 1.9, 1.8] }); k.bbox('paint_black', 0, 1.07, -0.722, 0.34, 0.24, 0.06, 0.028, { tint: [2, 1.9, 1.8] });
  k.bbox('cloth_white', 0.06, 0.995, -0.53, 0.17, 0.022, 0.30, 0.008); k.bbox('cloth_white', 0.06, 0.93, -0.372, 0.17, 0.13, 0.014, 0.005);
  // Guardabarros en arco.
  for (const e of [-1, 1]) {
    const arc = (a, R) => [e * 0.55, 0.53 + Math.sin(a) * R, -0.48 + Math.cos(a) * R];
    for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.26, b = a + 0.26, p = arc(a, 0.62), q = arc(b, 0.62), w = 0.15; const A = [p[0] - w, p[1], p[2]], B = [p[0] + w, p[1], p[2]], C_ = [q[0] + w, q[1], q[2]], D = [q[0] - w, q[1], q[2]]; k.quad('paint_red', A, B, C_, D, red); k.quad('paint_red', D, C_, B, A, { tint: [0.4, 0.28, 0.2] }); }
    k.tube('steel_dark', [[e * 0.18, 0.62, -0.48], [e * 0.44, 0.9, -0.48], arc(2.0, 0.6)], 0.018, 5);
    k.bbox('steel_dark', e * 0.34, 0.30, 0.06, 0.22, 0.035, 0.34, 0.008); k.tube('steel_dark', [[e * 0.15, 0.42, 0.06], [e * 0.28, 0.30, 0.06]], 0.016, 5);
  }
  // Rotovator detrás, con sus cuchillas y el barro.
  for (const e of [-1, 1]) { k.tube('steel_dark', [[e * 0.18, 0.55, -0.7], [e * 0.34, 0.50, -1.25]], 0.028, 7); k.bbox('paint_red', e * 0.69, 0.36, -1.42, 0.05, 0.40, 0.52, 0.015, red); }
  k.tube('steel_dark', [[0, 0.72, -0.66], [0, 0.66, -1.28]], 0.022, 7);
  k.bbox('paint_red', 0, 0.56, -1.40, 1.36, 0.07, 0.50, 0.025, red); k.at(chain(T(0, 0.46, -1.70), RX(38)), () => k.bbox('paint_red', 0, 0, 0, 1.36, 0.035, 0.26, 0.012, red));
  k.tube('steel_dark', [[-0.66, 0.24, -1.42], [0.66, 0.24, -1.42]], 0.04, 8);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) k.at(chain(T(-0.60 + i * 0.12, 0.24, -1.42), RX(j * 90 + i * 33)), () => k.tube('rust', [[0, 0.03, 0], [0, 0.17, 0], [0.035, 0.215, 0.035]], [0.012, 0.01, 0.006], 4));
  k.solid('muro', 0, 0.8, -0.35, 1.45, 1.6, 2.9);
}
// Almuerzo dejado a medias: estera, sombrilla de papel clavada y tres fiambreras. Una sin tocar.
export function lunch(k) {
  const r = rng(77);
  k.bbox('tatami', 0, 0.022, 0, 1.75, 0.035, 1.30, 0.008, { tint: [1.05, 0.96, 0.7] }); for (const x of [-0.86, 0.86]) k.box('cloth_indigo', x, 0.043, 0, 0.05, 0.004, 1.30);
  // Sombrilla de papel aceitado con varillas.
  k.at(chain(T(-0.72, 0, -0.62), RZ(-17), RX(15)), () => {
    k.tube('bamboo', [[0, -0.2, 0], [0, 1.72, 0]], 0.018, 8);
    const top = 1.74, R = 0.92, drop = 0.30, n = 24, ring = (i, f) => { const a = i / n * 6.283; return [Math.cos(a) * R * f, top - drop * f ** 1.5, Math.sin(a) * R * f]; };
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) { const f = Math.max(0.035, j / 4), g = (j + 1) / 4, A = ring(i, f), B = ring(i + 1, f), C_ = ring(i + 1, g), D = ring(i, g), tint = j === 3 ? [0.93, 0.86, 0.68] : [0.78, 0.22, 0.13];
        const down = (p) => [p[0], p[1] - 0.006, p[2]];
        k.quad('paper', A, B, C_, D, { tint }); k.quad('paper', down(D), down(C_), down(B), down(A), { tint: mul(tint, 0.8) }); }
      k.tube('bamboo', [[0, top - 0.02, 0], ring(i, 0.5).map((v, m) => v - (m === 1 ? 0.012 : 0)), ring(i, 1.04).map((v, m) => v - (m === 1 ? 0.01 : 0))], 0.005, 4);
      if (i % 2 === 0) k.tube('bamboo', [[0, 1.30, 0], ring(i, 0.55).map((v, m) => v - (m === 1 ? 0.015 : 0))], 0.004, 4);
    }
    k.lathe('paint_black', 0, top - 0.02, 0, [[0.05, 0], [0.03, 0.05], [0.001, 0.07]], 10);
  });
  const box = (x, z, a, eaten) => k.at(chain(T(x, 0.040, z), RY(a)), () => {
    k.bbox('paint_black', 0, 0.026, 0, 0.23, 0.052, 0.16, 0.014); k.box('paint_red', 0, 0.0535, 0, 0.20, 0.004, 0.13);
    const rice = eaten ? 0.05 : 0.10; k.bbox('paper', -0.096 + rice / 2, 0.060, 0, rice, 0.018, 0.12, 0.008, { tint: [1.1, 1.08, 1.02] });
    if (!eaten) { k.sphere('paint_red', -0.046, 0.072, 0, 0.012, 8); for (const [i, m] of [[0, 'paint_yellow'], [1, 'leaf_plain'], [2, 'paint_cream']]) k.bbox(m, 0.05, 0.063, -0.042 + i * 0.042, 0.075, 0.022, 0.034, 0.008); }
    for (const d of [0, 0.022]) k.tube('wood', eaten ? [[-0.13, 0.062, -0.10 + d], [0.08, 0.062, 0.06 + d * 2]] : [[-0.10, 0.012, 0.115 + d], [0.12, 0.012, 0.115 + d]], [0.004, 0.0025], 5);
  });
  box(-0.38, 0.22, 20, true); box(0.34, 0.30, -35, true); box(0.12, -0.28, 4, false);
  k.at(T(0.62, 0.04, -0.28), () => { k.lathe('paint_green', 0, 0, 0, [[0.062, 0], [0.066, 0.02], [0.066, 0.23], [0.045, 0.26]], 18); k.lathe('steel', 0, 0.26, 0, [[0.048, 0], [0.05, 0.06], [0.001, 0.065]], 16); });
  for (const [x, z] of [[-0.14, 0.28], [0.50, 0.02], [-0.06, -0.08]]) k.lathe('concrete_white', x, 0.040, z, [[0.022, 0], [0.034, 0.05], [0.029, 0.05], [0.019, 0.01], [0.001, 0.01]], 14);
  k.at(chain(T(-0.52, 0.04, -0.22), RY(30)), () => K.strawHat(k, 0, 0, 0));
  k.at(T(0.46, 0.046, 0.46), () => { k.bbox('cloth_indigo', 0, 0.012, 0, 0.26, 0.022, 0.24, 0.008, { ry: 24 }); for (const e of [-1, 1]) k.tri('cloth_indigo', [0, 0.022, 0], [e * 0.14, 0.05, 0.03], [e * 0.08, 0.03, -0.07]); });
  k.at(chain(T(1.15, 0.01, 0.35), RY(-60)), () => C.sickle(k));
  for (let i = 0; i < 12; i++) k.sphere('paper', r.r(-0.6, 0.6), 0.043, r.r(-0.45, 0.45), 0.004, 5);
}
// Triciclo de niño volcado sobre su lado izquierdo. La rueda de arriba es un modelo aparte, que gira.
export function trike(k) {
  const red = 'paint_red';
  k.at(chain(T(0, 0.25, 0), RZ(90)), () => {
    const wheel = (x, y, z, R) => k.at(chain(T(x, y, z), RZ(90)), () => { k.tube('paint_black', Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.283) * R, 0, Math.sin(i / 24 * 6.283) * R]), 0.028, 8, { tint: [1.6, 1.6, 1.6] }); k.lathe('paint_cream', 0, -0.014, 0, [[0.001, 0], [R * 0.86, 0.006], [R * 0.86, 0.022], [0.001, 0.028]], 20); k.cyl('steel', 0, -0.04, 0, 0.022, 0.022, 0.08, 10); });
    wheel(-0.19, 0.11, -0.18, 0.11); wheel(0, 0.17, 0.28, 0.17);
    k.tube('steel', [[-0.20, 0.11, -0.18], [0.21, 0.11, -0.18]], 0.012, 6);
    k.tube(red, [[0, 0.13, -0.18], [0, 0.24, -0.06], [0, 0.31, 0.06], [0, 0.42, 0.19]], 0.022, 8);
    for (const e of [-1, 1]) k.tube(red, [[e * 0.04, 0.17, 0.28], [e * 0.04, 0.38, 0.215], [0, 0.43, 0.185]], 0.013, 6);
    k.tube('steel', [[0, 0.42, 0.19], [0, 0.56, 0.14]], 0.015, 7); k.tube('steel', [[-0.21, 0.575, 0.09], [-0.10, 0.575, 0.14], [0, 0.56, 0.14], [0.10, 0.575, 0.14], [0.21, 0.575, 0.09]], 0.012, 7);
    for (const e of [-1, 1]) { k.tube('paint_blue', [[e * 0.17, 0.575, 0.11], [e * 0.235, 0.575, 0.078]], 0.019, 8); k.tube('steel', [[e * 0.03, 0.17, 0.28], [e * 0.10, 0.17 - e * 0.06, 0.28]], 0.008, 5); k.bbox('paint_black', e * 0.11, 0.17 - e * 0.06, 0.28, 0.07, 0.02, 0.045, 0.006, { tint: [2, 2, 2] }); }
    k.bbox('paint_blue', 0, 0.325, -0.06, 0.13, 0.045, 0.17, 0.02); k.sphere('brass', 0.10, 0.60, 0.13, 0.026, 10, { sy: 0.7 });
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) k.tube(i % 2 ? 'paint_yellow' : 'paint_blue', [[e * 0.235, 0.575, 0.078], [e * (0.27 + i * 0.012), 0.52 - i * 0.02, 0.06 - i * 0.02], [e * (0.29 + i * 0.015), 0.46 - i * 0.03, 0.05 - i * 0.03]], 0.003, 4);
  });
}
export const trikeWheel = (k) => { k.tube('paint_black', Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.283) * 0.11, 0, Math.sin(i / 24 * 6.283) * 0.11]), 0.028, 8, { tint: [1.6, 1.6, 1.6] }); k.lathe('paint_cream', 0, -0.014, 0, [[0.001, 0], [0.095, 0.006], [0.095, 0.022], [0.001, 0.028]], 20); k.box('paint_red', 0.05, 0.018, 0, 0.06, 0.005, 0.018); k.cyl('steel', 0, -0.04, 0, 0.022, 0.022, 0.08, 10); };
// Barca varada en un prado, lejos del mar, con algas todavía mojadas.
export function strandedBoat(k) {
  const r = rng(203), Ln = 4.8, n = 16;
  const half = (t) => 0.74 * Math.sin(Math.PI * (0.22 + t * 0.78) ** 0.9) ** 0.75 + 0.012, sheer = (t) => 0.50 + 0.30 * Math.max(0, t - 0.55) ** 2 * 5 + 0.08 * (1 - t) ** 3;
  const keel = (t) => -0.02 + 0.34 * Math.max(0, t - 0.72) ** 2 * 10, Z = (t) => (t - 0.48) * Ln;
  const sec = (t, e, in_ = 0) => [[0, keel(t) + in_, Z(t)], [e * Math.max(0, half(t) * 0.70 - in_), keel(t) + 0.06 + in_, Z(t)], [e * Math.max(0, half(t) * 0.93 - in_), lerp(keel(t), sheer(t), 0.52), Z(t)], [e * Math.max(0, half(t) - in_), sheer(t), Z(t)]];
  const paint = [[0.80, 1.10, 0.80], [1.85, 1.75, 1.55], [0.90, 1.35, 1.65]];
  // Escora sobre el pantoque: un costado se hunde en la hierba y el otro descansa en dos calzos.
  for (const z of [-1.15, 1.05]) { const y = 0.02 * z; k.bbox('wood_dark', 0.50, y + 0.02, z, 0.30, 0.13, 0.56, 0.015, { ry: 7 }); k.bbox('wood_grey', 0.48, y + 0.135, z, 0.52, 0.11, 0.22, 0.015, { ry: -9 }); k.bbox('stone', 0.74, y + 0.02, z + 0.24, 0.20, 0.15, 0.22, 0.05, { ry: 31 }); }
  k.at(chain(T(0, 0.045, 0), RX(-1.7), RZ(15)), () => {
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
      const a = sec(i / n, e), b = sec((i + 1) / n, e), c = sec(i / n, e, 0.045), d = sec((i + 1) / n, e, 0.045);
      for (let j = 0; j < 3; j++) {
        const out = e > 0 ? [b[j], a[j], a[j + 1], b[j + 1]] : [a[j], b[j], b[j + 1], a[j + 1]], inn = e > 0 ? [c[j], d[j], d[j + 1], c[j + 1]] : [d[j], c[j], c[j + 1], d[j + 1]];
        k.quad('wood_grey', ...out, { tint: paint[j] }); k.quad('wood', ...inn, { tint: [0.92, 0.78, 0.60] });
      }
      k.quad('wood_dark', ...(e > 0 ? [b[3], a[3], c[3], d[3]] : [a[3], b[3], d[3], c[3]]), { n: [0, 1, 0] });
    }
    for (const e of [-1, 1]) { k.tube('wood_dark', Array.from({ length: n + 1 }, (_, i) => [e * half(i / n), sheer(i / n) + 0.008, Z(i / n)]), 0.032, 7); k.tube('wood_dark', Array.from({ length: n + 1 }, (_, i) => [e * (half(i / n) * 0.94 + 0.008), lerp(keel(i / n), sheer(i / n), 0.52), Z(i / n)]), 0.014, 5); }
    const st = sec(0, 1), sl = sec(0, -1); for (let j = 0; j < 3; j++) { k.quad('wood_grey', st[j], st[j + 1], sl[j + 1], sl[j], { tint: paint[j] }); k.quad('wood', sl[j], sl[j + 1], st[j + 1], st[j], { tint: [0.6, 0.5, 0.4] }); }
    k.tube('wood_dark', [[0, keel(1) - 0.02, Z(1)], [0, sheer(1) + 0.16, Z(1) + 0.06]], 0.045, 8); k.tube('wood_dark', [[-half(0), sheer(0), Z(0)], [half(0), sheer(0), Z(0)]], 0.032, 6);
    for (const t of [0.22, 0.48, 0.72]) k.bbox('wood', 0, sheer(t) - 0.12, Z(t), half(t) * 1.9, 0.045, 0.22, 0.01, { tint: [0.9, 0.8, 0.64] });
    // Remo atravesado, red, boya de cristal y un nombre casi borrado.
    k.tube('wood', [[-0.22, sheer(0.22) - 0.07, Z(0.2)], [0.30, sheer(0.72) - 0.07, Z(0.74)]], 0.024, 7); k.at(chain(T(0.34, sheer(0.72) - 0.07, Z(0.80)), RY(9)), () => k.bbox('wood', 0, 0, 0, 0.14, 0.024, 0.56, 0.008));
    k.at(T(-0.08, 0.05, Z(0.36)), () => C.netPile(k)); k.at(T(0.25, 0.08, Z(0.60)), () => C.glassFloat(k, 0.11));
    for (const e of [-1, 1]) k.at(chain(T(e * (half(0.74) * 0.975 + 0.012), 0.37, Z(0.74)), RY(e * 90), RX(-9)), () => centred(k, 'paint_black', 'うみ', 0, 0.13, { w: 0.10 }));
    // Algas colgando de la borda.
    for (let i = 0; i < 56; i++) {
      const e = r() < 0.5 ? -1 : 1, t = r.r(0.08, 0.80), z = Z(t), w = half(t), y = sheer(t), h = r.r(0.10, 0.40);
      k.tube('leaf_plain', [[e * (w - 0.07), y + 0.012, z], [e * (w + 0.036), y + 0.038, z + r.r(-0.03, 0.03)], [e * (w + 0.040 - h * 0.10), y - h, z + r.r(-0.09, 0.09)]], [0.013, 0.011, 0.003], 4, { tint: [0.14, 0.22, 0.08] });
    }
  });
  // Estaca con el cabo todavía atado a la proa.
  k.at(T(0.75, 0, 3.0), () => { k.cyl('wood_dark', 0, -0.15, 0, 0.06, 0.05, 0.62, 8); k.tube('rope', [[0, 0.40, 0], [-0.32, 0.08, -0.14], [-0.62, 0.42, -0.40], [-0.86, 0.96, -0.50]], 0.018, 5); });
  k.solid('muro', 0, 0.4, 0, 1.5, 1.0, Ln);
}

// Tendedero de cañas con la colada puesta: camisas, un uniforme de niña y toallas.
export function washLine(k, length = 5.2) {
  const r = rng(61), half = length / 2;
  for (const x of [-half, half]) { k.bbox('concrete', x, 0.06, 0, 0.34, 0.16, 0.34, 0.03); k.cyl('steel', x, 0.1, 0, 0.03, 0.026, 1.9, 9); for (const y of [1.72, 1.98]) k.tube('steel', [[x, y, -0.20], [x, y, 0.20]], 0.016, 6); k.solid('muro', x, 1, 0, 0.2, 2, 0.2); }
  for (const [y, z] of [[1.99, -0.17], [1.99, 0.17]]) k.tube('bamboo', [[-half - 0.18, y, z], [half + 0.18, y, z]], 0.021, 7, { tint: [0.9, 1.0, 0.6] });
  const cloth = (x, z, w, h, m, tint) => K.sway(k, h * 1.05, () => k.quad(m, [x - w / 2, 2.0 - h, z], [x + w / 2, 2.0 - h, z], [x + w / 2, 2.0, z], [x - w / 2, 2.0, z], { tint, tess: 0.16 }));
  const shirt = (x, z, m, tint, collar) => {
    cloth(x, z, 0.46, 0.66, m, tint);
    for (const e of [-1, 1]) K.sway(k, 0.55, () => k.quad(m, [x + e * 0.23 - 0.07, 1.63, z + 0.003], [x + e * 0.23 + 0.09 * e, 1.66, z + 0.003], [x + e * 0.23 + 0.05 * e, 1.98, z + 0.003], [x + e * 0.16, 1.98, z + 0.003], { tint }));
    if (collar) for (const d of [-0.006, 0.009]) { K.sway(k, 0.3, () => { for (const e of [-1, 1]) k.tri('cloth_indigo', [x, 1.80, z + d], [x + e * 0.17, 2.0, z + d], [x + e * 0.07, 2.0, z + d]); k.tri('cloth_red', [x - 0.05, 1.80, z + d], [x, 1.68, z + d], [x + 0.05, 1.80, z + d]); }); }
  };
  shirt(-half + 0.62, -0.17, 'cloth_white'); shirt(-half + 1.45, -0.17, 'cloth_white', [0.95, 0.96, 1.0], true);
  cloth(-half + 2.25, -0.17, 0.42, 0.95, 'cloth_indigo'); cloth(-half + 3.4, -0.17, 1.35, 1.05, 'cloth_white', [0.93, 0.9, 0.84]);
  cloth(-half + 4.4, -0.17, 0.34, 0.72, 'cloth_red');
  for (let i = 0; i < 6; i++) cloth(-half + 0.55 + i * 0.78 + r.r(-0.1, 0.1), 0.17, r.r(0.28, 0.4), r.r(0.34, 0.6), 'cloth_white', i % 3 === 1 ? [0.75, 0.86, 1] : [1, 0.98, 0.94]);
  k.at(chain(T(half - 0.55, 0, 0.55), RY(25)), () => C.zaru(k));
}

// ------------------------------------------------------------------ La granja por detrás y por los lados
// Ventana de madera sobre un paño: plano xy, mira a +z. Con alero y reja opcionales.
function sashWindow(k, x, y, w, h, { eave = true, bars = false, curtain = false } = {}) {
  k.at(T(x, y, 0), () => {
    k.box('glass_blue', 0, 0, 0.022, w - 0.05, h - 0.05, 0.012, { tint: [0.55, 0.65, 0.75] }); k.box('dark', 0, 0, 0.008, w - 0.02, h - 0.02, 0.008);
    for (const e of [-1, 1]) { k.bbox('wood_dark', e * w / 2, 0, 0.04, 0.07, h + 0.07, 0.07, 0.01); k.bbox('wood_dark', 0, e * h / 2, 0.04, w + 0.07, 0.07, 0.07, 0.01); }
    k.bbox('wood_dark', 0.02, 0, 0.044, 0.045, h - 0.05, 0.035, 0.006); k.box('wood_dark', 0, h * 0.14, 0.036, w - 0.06, 0.025, 0.018);
    if (curtain) k.box('cloth_white', -w * 0.24, -h * 0.02, 0.031, w * 0.42, h * 0.86, 0.004, { tint: [0.86, 0.84, 0.76] });
    k.bbox('wood', 0, -h / 2 - 0.055, 0.075, w + 0.18, 0.045, 0.15, 0.01);
    if (bars) for (let i = 0; i <= Math.round(w / 0.14); i++) k.box('wood', -w / 2 + i * w / Math.round(w / 0.14), 0, 0.115, 0.028, h, 0.028);
    if (bars) for (const e of [-1, 1]) k.bbox('wood', 0, e * (h / 2 - 0.04), 0.115, w + 0.1, 0.05, 0.04, 0.006);
    if (eave) { k.at(chain(T(0, h / 2 + 0.17, 0.17), RX(22)), () => k.bbox('roof', 0, 0, 0, w + 0.34, 0.035, 0.40, 0.008)); for (const e of [-1, 1]) k.tube('wood_dark', [[e * (w / 2 + 0.05), h / 2 - 0.02, 0.02], [e * (w / 2 + 0.05), h / 2 + 0.10, 0.28]], 0.018, 5); }
  });
}
const backDoor = (k, x, y) => k.at(T(x, y, 0), () => {
  k.box('dark', 0, 1.0, 0.006, 0.86, 1.96, 0.008);
  k.bbox('wood', 0, 1.0, 0.03, 0.84, 1.96, 0.04, 0.008, { grain: 'y', tint: [0.82, 0.68, 0.54] }); for (const e of [-1, 1]) k.bbox('wood_dark', e * 0.46, 1.03, 0.045, 0.09, 2.12, 0.08, 0.012); k.bbox('wood_dark', 0, 2.06, 0.045, 1.02, 0.10, 0.08, 0.012);
  for (const yy of [0.35, 1.0, 1.65]) k.box('wood_dark', 0, yy, 0.054, 0.80, 0.07, 0.01); k.sphere('brass', 0.30, 1.0, 0.075, 0.03, 10);
  k.bbox('stone', 0, -0.20, 0.28, 1.25, 0.26, 0.55, 0.04); k.at(chain(T(0, 2.34, 0.30), RX(20)), () => k.bbox('corrugated', 0, 0, 0, 1.35, 0.025, 0.68, 0.006));
  for (const e of [-1, 1]) k.tube('wood_dark', [[e * 0.55, 1.92, 0.02], [e * 0.55, 2.26, 0.50]], 0.022, 5);
  for (const e of [-0.11, 0.11]) k.at(chain(T(0.34 + e, -0.065, 0.40), RY(8)), () => C.geta(k));
});
// Bajante, contador con sus cables hasta el alero y máquina de aire.
const services = (k, x, y0, top) => {
  k.tube('steel_dark', [[x, y0 + top, 0.10], [x, y0 + 0.2, 0.08], [x, y0 + 0.02, 0.2]], 0.032, 8); for (let y = 0.5; y < top; y += 0.9) k.bbox('steel', x, y0 + y, 0.05, 0.1, 0.035, 0.1, 0.006);
  k.bbox('steel', x - 0.42, y0 + 1.55, 0.07, 0.22, 0.30, 0.10, 0.02); k.box('dark', x - 0.42, y0 + 1.58, 0.123, 0.13, 0.09, 0.004); k.tube('paint_black', [[x - 0.42, y0 + 1.70, 0.08], [x - 0.40, y0 + 2.2, 0.06], [x - 0.08, y0 + top - 0.05, 0.08]], 0.012, 5);
};
const airUnit = (k, x, y) => { k.bbox('steel_white', x, y + 0.30, 0.20, 0.72, 0.50, 0.28, 0.035, { tint: [0.9, 0.9, 0.85] }); k.at(chain(T(x - 0.10, y + 0.30, 0.342), RX(90)), () => { k.cyl('dark', 0, 0, 0, 0.19, 0.19, 0.006, 20); for (let i = 1; i < 5; i++) k.lathe('steel', 0, 0.008, 0, [[i * 0.04, 0], [i * 0.04 + 0.008, 0.004]], 20); }); for (const e of [-0.26, 0.26]) k.box('steel_dark', x + e, y + 0.03, 0.20, 0.05, 0.06, 0.30); k.tube('paint_cream', [[x + 0.36, y + 0.40, 0.16], [x + 0.48, y + 0.40, 0.05], [x + 0.48, y + 1.4, 0.04]], 0.028, 7); };
const firewood = (k, x, y, w, r) => { for (const e of [-1, 1]) k.box('wood_dark', x + e * (w / 2 + 0.04), y + 0.55, 0.22, 0.07, 1.1, 0.07); for (let row = 0; row < 7; row++) for (let i = 0; i < Math.floor(w / 0.14); i++) k.at(chain(T(x - w / 2 + 0.07 + i * 0.14 + (row % 2) * 0.05, y + 0.08 + row * 0.128, 0.08), RX(90)), () => { const R = r.r(0.055, 0.075); k.cyl('bark', 0, 0, 0, R, R, 0.34, 8); k.cyl('wood', 0, 0.34, 0, R * 0.9, R * 0.9, 0.008, 8); }); k.at(chain(T(x, y + 1.08, 0.24), RX(14)), () => k.bbox('corrugated', 0, 0, 0, w + 0.24, 0.025, 0.56, 0.006)); k.solid('muro', x, y + 0.5, 0.24, w + 0.1, 1.2, 0.45); };
// Paredes de las dos casas: la principal (9×7, de estuco) y la chica (5,4×5, de tabla).
export function farmBacks(k) {
  const r = rng(515);
  const house = (cx, cz, ry, fn) => k.at(chain(T(cx, H(cx, cz), cz), RY(ry)), fn);
  const face = (turn, half, fn) => k.at(chain(RY(turn), T(0, 0, half)), fn);
  house(-80, -86, 90, () => {
    face(180, 3.5, () => { // trasera
      sashWindow(k, -2.9, 1.75, 1.3, 0.95, { bars: true, eave: false }); backDoor(k, -0.9, 0.32); sashWindow(k, 1.05, 1.85, 0.95, 0.75, { eave: false }); services(k, 4.15, 0.32, 2.5); airUnit(k, 2.6, 0.02);
      k.at(T(1.9, 0, 0.24), () => C.propane(k, 2)); k.at(T(-3.75, 0, 0.24), () => C.propane(k, 1));
    });
    face(180, 3.05, () => { for (const x of [-2.2, 0.4, 2.7]) sashWindow(k, x, 4.65, 1.25, 0.95, { curtain: x > 0 }); });
    face(90, 4.5, () => { // costado norte
      sashWindow(k, -1.4, 1.75, 1.1, 0.9); firewood(k, 1.5, 0.0, 1.6, r);
    });
    face(90, 4.25, () => { sashWindow(k, 0.2, 4.7, 1.4, 0.95, { curtain: true }); });
    face(-90, 4.5, () => { // costado sur
      sashWindow(k, 1.1, 1.75, 1.6, 1.0, { curtain: true }); sashWindow(k, -1.8, 1.9, 0.7, 0.6, { eave: false, bars: true }); services(k, -3.1, 0.32, 2.5);
      k.at(T(-0.6, 0, 0.42), () => C.barrel(k)); k.at(chain(T(2.75, 0, 0.16), RX(-9)), () => C.hoe(k)); k.at(chain(T(3.0, 0, 0.14), RX(-8), RY(20)), () => C.broom(k));
    });
    face(-90, 4.25, () => { sashWindow(k, -0.5, 4.7, 1.4, 0.95); });
  });
  house(-78, -97.5, 60, () => {
    face(180, 2.5, () => { sashWindow(k, -1.1, 1.75, 1.15, 0.9, { bars: true }); firewood(k, 1.15, 0.0, 1.5, r); });
    face(90, 2.7, () => { sashWindow(k, 0.5, 1.75, 1.2, 0.9); for (let i = 0; i < 6; i++) k.tube('bamboo', [[-2.0 + i * 0.09, 0.0, 0.62 - (i % 2) * 0.08], [-1.9 + i * 0.085, 2.6, 0.06]], 0.028, 6, { tint: [0.9, 0.95, 0.6] }); });
    face(-90, 2.7, () => { sashWindow(k, -0.4, 1.8, 0.8, 0.75, { eave: false }); k.at(T(1.2, 0, 0.45), () => C.washer(k)); k.at(chain(T(1.2, 2.05, 0.45), RX(16)), () => k.bbox('corrugated', 0, 0, 0, 1.2, 0.025, 0.95, 0.006)); for (const x of [0.65, 1.75]) k.cyl('wood_dark', x, -0.1, 0.86, 0.035, 0.03, 2.05, 7); });
  });
  vegPlot(k, r);
  // Colada detrás, al sur de la casa.
  k.at(chain(T(-82.2, H(-82.2, -77.2), -77.2), RY(22)), () => washLine(k, 5.2));
  // Cajones de fruta y botellas donde se descargan.
  for (let i = 0; i < 4; i++) { const x = -73.4 + i * 0.56, z = -95.6 + (i % 2) * 0.35; k.at(chain(T(x, H(x, z), z), RY(r.r(-14, 14))), () => (i % 2 ? C.woodCrate(k) : C.bottleCrate(k))); }
  k.at(T(-72.3, H(-72.3, -95.2) + 0.30, -95.25), () => C.woodCrate(k));
}
// Huerto a espaldas de la casa: caballones, tomateras encañadas, una red de pepinos y la regadera.
function vegPlot(k, r) {
  const X0 = -91.5, X1 = -85.5, y = (x, z) => H(x, z);
  for (let row = 0; row < 5; row++) {
    const z = -91.5 + row * 1.25, pts = Array.from({ length: 13 }, (_, i) => { const x = lerp(X0, X1, i / 12); return [x, y(x, z), z]; });
    k.sweep('soil', pts, [[-0.38, -0.05], [-0.2, 0.13], [0.2, 0.13], [0.38, -0.05]], { tint: [0.62, 0.5, 0.38] });
    for (let i = 0; i < 12; i++) {
      const x = X0 + 0.25 + i * 0.5, g = y(x, z) + 0.11;
      if (row === 1 || row === 3) {
        k.tube('bamboo', [[x, g - 0.15, z], [x + 0.02, g + 1.25, z]], 0.014, 5, { tint: [0.9, 0.95, 0.6] });
        K.blob(k, 'leaf_broad', x, g + 0.48, z, 0.24, 14, r, { sy: 1.7, cs: 0.8, wind: 0.08 });
        for (let n = 0; n < 4; n++) { const tx = x + r.r(-0.17, 0.17), ty = g + r.r(0.18, 0.75), tz = z + r.r(-0.2, 0.2), R = r.r(0.028, 0.042); k.tube('leaf_plain', [[x + 0.008, ty + 0.09, z], [lerp(x, tx, 0.6), ty + 0.085, lerp(z, tz, 0.6)], [tx, ty + R * 0.5, tz]], 0.0045, 4, { tint: [0.45, 0.62, 0.22] }); k.sphere('paint_red', tx, ty, tz, R, 8, { tint: r() < 0.25 ? [0.7, 1.6, 0.4] : [1, 0.8, 0.7] }); }
      } else if (i % 2 === 0) K.blob(k, row === 2 ? 'leaf_dark' : 'leaf_broad', x, g + 0.08, z, 0.22, 12, r, { sy: 0.6, cs: 0.9, wind: 0.06 });
    }
    if (row === 1 || row === 3) k.tube('bamboo', [[X0, y(X0, z) + 1.15, z], [X1, y(X1, z) + 1.15, z]], 0.014, 5, { tint: [0.9, 0.95, 0.6] });
  }
  k.at(T(-84.8, y(-84.8, -89), -89), () => { C.bucket(k); k.at(T(0.35, 0, 0.2), () => C.bucket(k, { mat: 'paint_cream' })); });
  k.at(chain(T(-84.9, y(-84.9, -87.4), -87.4), RY(60)), () => C.zaru(k, 0.24));
}
export const KENNEL = [-75.0, -87.6];

// ------------------------------------------------------------------ Señales y espejos: cada una avisa de algo que está delante
const post = (k, h) => { k.cyl('steel', 0, -0.2, 0, 0.032, 0.032, h + 0.2, 10); k.cyl('concrete', 0, -0.15, 0, 0.10, 0.09, 0.19, 10); k.sphere('steel_dark', 0, h, 0, 0.038, 8); };
const plate = (k, y, text, w = 0.52) => { k.bbox('steel_white', 0, y, 0.036, w, 0.17, 0.016, 0.005); k.at(T(0, y - 0.048, 0.045), () => centred(k, 'paint_black', text, 0, 0.095, { w: 0.11 })); };
const disc = (k, y, R, mat, z, tint) => k.at(chain(T(0, y, z), RX(90)), () => k.cyl(mat, 0, 0, 0, R, R, 0.008, 30, tint && { tint }));
// Velocidad máxima: el camino es estrecho y cruza los arrozales.
export const signSpeed = (k) => {
  post(k, 2.6); disc(k, 2.30, 0.32, 'steel_dark', 0.026); disc(k, 2.30, 0.31, 'paint_red', 0.036); disc(k, 2.30, 0.245, 'steel_white', 0.044);
  k.at(T(0, 2.185, 0.053), () => centred(k, 'paint_blue', '20', 0, 0.23, { w: 0.16, gap: 0.2 })); plate(k, 1.84, 'このさき');
};
const diamond = (k, y, s) => { k.box('steel_dark', 0, y, 0.030, s * 1.04, s * 1.04, 0.010, { rz: 45 }); k.box('paint_black', 0, y, 0.040, s, s, 0.010, { rz: 45 }); k.box('paint_yellow', 0, y, 0.048, s * 0.90, s * 0.90, 0.010, { rz: 45 }); };
// Curva: antes de la arboleda, donde la carretera gira a la derecha.
export const signCurve = (k) => {
  post(k, 2.7); diamond(k, 2.30, 0.52);
  k.tube('paint_black', [[-0.06, 2.12, 0.056], [-0.06, 2.25, 0.056], [-0.04, 2.33, 0.056], [0.02, 2.39, 0.056], [0.09, 2.43, 0.056]], 0.026, 6);
  k.tri('paint_black', [0.06, 2.36, 0.058], [0.17, 2.48, 0.058], [0.03, 2.50, 0.058]); 
};
// Paso a nivel: locomotora de frente, con su chimenea y sus ruedas.
export const signCrossing = (k) => {
  post(k, 2.7); diamond(k, 2.30, 0.56);
  k.at(T(0, 2.31, 0.058), () => {
    k.bbox('paint_black', 0, 0.01, 0, 0.23, 0.22, 0.008, 0.003); k.box('paint_black', 0, 0.135, 0, 0.17, 0.035, 0.006);
    for (const x of [-0.053, 0.053]) { k.box('paint_yellow', x, 0.045, 0.006, 0.075, 0.07, 0.003); }
    for (const x of [-0.065, 0.065]) disc(k, -0.06, 0.02, 'paint_yellow', 0.006);
    for (const e of [-1, 1]) k.tube('paint_black', [[e * 0.065, -0.11, 0], [e * 0.135, -0.21, 0]], 0.012, 5);
    for (const [y, w] of [[-0.135, 0.17], [-0.17, 0.22]]) k.box('paint_black', 0, y, 0, w, 0.012, 0.004);
  });
  plate(k, 1.74, 'とまれ', 0.40);
};
// Espejo de curva: poste naranja, visera, marco y placa.
export const roadMirror = (k) => {
  const o = { tint: [1.0, 0.56, 0.22] };
  k.cyl('paint_red', 0, -0.2, 0, 0.045, 0.045, 2.75, 12, o); k.cyl('concrete', 0, -0.15, 0, 0.13, 0.12, 0.2, 12);
  k.at(chain(T(0, 2.45, 0.10), RX(96)), () => {
    k.lathe('mirror', 0, 0, 0, [[0.40, 0], [0.32, 0.05], [0.2, 0.085], [0.1, 0.1], [0.001, 0.105]], 28);
    k.lathe('paint_red', 0, -0.03, 0, [[0.40, 0], [0.455, 0.005], [0.465, 0.065], [0.425, 0.085], [0.40, 0.02]], 28, o);
    k.lathe('paint_red', 0, -0.09, 0, [[0.001, 0], [0.28, 0.01], [0.455, 0.062]], 28, o);
  });
  // Visera sobre la mitad de arriba.
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, b = (i + 1) / 12 * Math.PI, P = (t, z, R) => [Math.cos(t) * R, 2.45 + Math.sin(t) * R, z]; k.quad('paint_red', P(a, 0.12, 0.465), P(a, 0.30, 0.48), P(b, 0.30, 0.48), P(b, 0.12, 0.465), o); k.quad('paint_red', P(b, 0.12, 0.455), P(b, 0.30, 0.47), P(a, 0.30, 0.47), P(a, 0.12, 0.455), o); }
  k.bbox('steel_white', 0, 1.62, 0.048, 0.40, 0.17, 0.016, 0.005); k.at(T(0, 1.58, 0.058), () => centred(k, 'paint_red', 'あぶない', 0, 0.075, { w: 0.12 }));
  k.solid('muro', 0, 1, 0, 0.14, 2, 0.14);
};

export const SIGNS = [[46, 2.6, signSpeed], [121.5, -2.7, roadMirror], [146, -2.75, signCurve], [223, 2.7, roadMirror], [263, -2.7, signCrossing]];
// Las señales miran a quien llega; los espejos, además, se abren hacia la calzada.
export const signTurn = (s, lat, f) => facing(s) + (f === roadMirror ? Math.sign(lat) * 32 : Math.sign(lat) * 6);

// ------------------------------------------------------------------ Huellas junto a la carretera (región de los arrozales)
export const SPOTS = { board: [43.5, 3.3], tractor: [133.5, 4.75], lunch: [147.2, 5.0], trike: [212.4, 2.25], boat: [247.0, 6.9] };
export function roadLife(k) {
  const on = ([s, lat], ry, fn, dy = 0) => { const p = place(s, lat); k.at(chain(T(p[0], p[1] + dy, p[2]), RY(ry)), () => fn(k)); };
  on(SPOTS.board, toRoad(...SPOTS.board) + 22, noticeBoard);
  on(SPOTS.tractor, forward(SPOTS.tractor[0]) - 4, tractor);
  on(SPOTS.lunch, toRoad(...SPOTS.lunch), lunch);
  k.at(chain(T(...TRIKE_AT), RY(TRIKE_WHEEL.ry)), () => { trike(k); k.solid('muro', 0, 0.2, 0.05, 0.45, 0.6, 0.6); });
  on(SPOTS.boat, forward(SPOTS.boat[0]) + 40, strandedBoat);
  k.at(chain(T(KENNEL[0], H(...KENNEL), KENNEL[1]), RY(78)), () => kennel(k));
  farmBacks(k);
}
// Triciclo: sobre el asfalto. La rueda es el eje de arriba, girado como el triciclo.
const TRIKE_AT = (() => { const q = Q(...SPOTS.trike); return [q.x, q.y - 0.004, q.z]; })();
export const TRIKE_WHEEL = (() => { const ry = toRoad(...SPOTS.trike) + 55; return { p: xf(chain(T(...TRIKE_AT), RY(ry)), [-0.11, 0.25 + 0.19, -0.18]), ry }; })();

// ------------------------------------------------------------------ Estación: plano de la línea, ventilador y vagón
// Plano en el andén. Tiene una parada más que el del tren, más allá de Umishima, pintada a mano.
export const LINE_BOARD = [18.05, 1.7];
export function lineBoard(k) {
  const r = rng(9);
  for (const x of [-0.86, 0.86]) { k.cyl('steel_dark', x, -0.02, 0, 0.032, 0.032, 1.92, 10); k.cyl('concrete', x, 0, 0, 0.08, 0.07, 0.05, 10); k.solid('muro', x, 0.9, 0, 0.1, 1.8, 0.1); }
  k.bbox('steel_white', 0, 1.42, 0, 1.82, 0.86, 0.04, 0.01); k.bbox('paint_teal', 0, 1.77, 0.012, 1.74, 0.11, 0.022, 0.005); k.at(T(0, 1.73, 0.026), () => centred(k, 'paint_cream', 'うみしま ゆき', 0, 0.08, { w: 0.11, gap: 0.3 }));
  k.at(T(0, 0, 0.022), () => {
    const names = ['みなみ', 'はまの', 'まつば', 'あさの', 'こはま', 'しおみ', 'うみしま'];
    k.box('paint_teal', -0.11, 1.40, 0.002, 1.36, 0.028, 0.004);
    for (let i = 0; i < 7; i++) { const x = -0.79 + i * 0.2267; disc(k, 1.40, 0.034, i === 6 ? 'paint_red' : 'paint_teal', 0.002); k.at(T(x, 0, 0), () => { disc(k, 1.40, 0.034, i === 6 ? 'paint_red' : 'paint_teal', 0.004); disc(k, 1.40, 0.02, 'steel_white', 0.012);
      [...names[i]].forEach((c, n) => write(k, 'paint_black', c, -0.03, 1.28 - n * 0.068, 0.06, { w: 0.11 })); }); }
    // La octava: la línea sigue con un trazo torcido y un nombre a brocha.
    k.tube('paint_black', [[0.57, 1.40, 0.004], [0.64, 1.405, 0.004], [0.70, 1.39, 0.004], [0.76, 1.40, 0.004]], 0.009, 5);
    k.at(T(0.79, 0, 0), () => { k.tube('paint_black', Array.from({ length: 19 }, (_, i) => { const a = i / 17 * 6.283; return [Math.cos(a) * 0.036 + r.r(-0.003, 0.003), 1.40 + Math.sin(a) * 0.036 + r.r(-0.003, 0.003), 0.006]; }), 0.007, 5); [...'うみのした'].forEach((c, n) => write(k, 'paint_black', c, -0.03 + r.r(-0.008, 0.008), 1.29 - n * 0.066, 0.062, { w: 0.14 })); });
    for (let i = 0; i < 4; i++) k.tube('paint_black', [[0.815 - i * 0.02, 0.975 - i * 0.008, 0.002], [0.815 - i * 0.02, 0.94 - i * 0.015, 0.002]], [0.004, 0.001], 4);
  });
}
export const ceilingFan = (k) => {
  for (let i = 0; i < 4; i++) k.at(RY(i * 90), () => { k.bbox('brass', 0.14, 0, 0, 0.14, 0.012, 0.05, 0.004, { tint: [0.7, 0.66, 0.56] }); k.at(chain(T(0.40, 0, 0), RX(11)), () => k.bbox('wood', 0, 0, 0, 0.42, 0.012, 0.13, 0.005, { tint: [0.9, 0.74, 0.6] })); });
  k.lathe('steel_white', 0, -0.055, 0, [[0.001, 0], [0.06, 0.006], [0.095, 0.03], [0.095, 0.085], [0.05, 0.11], [0.001, 0.112]], 18, { tint: [0.92, 0.9, 0.82] });
};
// Soporte fijo del ventilador, colgado del techo de la sala de espera.
export const FAN = [15.35, L.FLOOR + 2.44, -3.85];
export function stationExtras(k, F) {
  k.cyl('steel_dark', FAN[0], FAN[1] + 0.05, FAN[2], 0.016, 0.016, F + 2.75 - FAN[1] - 0.05, 8); k.cyl('steel_white', FAN[0], F + 2.70, FAN[2], 0.07, 0.09, 0.06, 14);
  k.at(chain(T(LINE_BOARD[0], F, LINE_BOARD[1]), RY(90)), () => lineBoard(k));
}
// Lo que alguien ha dejado en el vagón: revista manoseada, abanico, té y un sombrero de paja en la rejilla.
export function trainExtras(k) {
  const r = rng(1990);
  k.at(chain(T(-0.98, 0.472, 2.15), RY(68)), () => { // revista
    k.bbox('paper', 0, 0.006, 0, 0.21, 0.012, 0.29, 0.002, { tint: [0.92, 0.9, 0.82] }); k.box('paint_blue', 0, 0.0128, 0.02, 0.19, 0.001, 0.17, { tint: [1.5, 1.8, 2.0] }); k.box('paint_red', 0, 0.0128, -0.105, 0.19, 0.001, 0.05);
    k.at(chain(T(0, 0.0135, -0.105), RX(-90)), () => centred(k, 'paper', 'なつ', -0.016, 0.032, { w: 0.13 }));
    k.at(chain(T(0.0, 0.0136, 0.04), RX(-90)), () => { lines(k, 'paint_black', -0.075, -0.06, 0.15, 3, 0.018, r); });
    for (const [x, z, e] of [[0.105, 0.145, 1], [-0.105, 0.145, -1]]) k.tri('paper', [x - e * 0.045, 0.0138, z], [x, 0.0138, z - 0.045], [x - e * 0.006, 0.036, z - 0.006], { tint: [1.05, 1.0, 0.9] });
  });
  k.at(chain(T(-0.90, 0.474, 1.62), RY(-30)), () => { // abanico
    k.tube('bamboo', [[0, 0.008, -0.17], [0, 0.008, -0.02]], 0.007, 6);
    const P = (i) => { const a = -2.2 + i / 14 * 4.4; return [Math.sin(a) * 0.115, 0.010, 0.04 + Math.cos(a) * 0.10]; };
    for (let i = 0; i < 14; i++) { k.tri('paper', [0, 0.010, -0.03], P(i + 1), P(i), { tint: i > 3 && i < 10 ? [0.55, 0.72, 1] : [1.05, 1.02, 0.95] }); k.tube('bamboo', [[0, 0.009, -0.03], P(i)], 0.0022, 3); }
    k.at(chain(T(0, 0.0115, 0.055), RX(-90)), () => k.cyl('paint_red', 0, 0, 0, 0.028, 0.028, 0.001, 16));
  });
  k.at(T(-0.99, 0.470, 1.88), () => { k.lathe('paint_green', 0, 0, 0, [[0.030, 0], [0.030, 0.105], [0.022, 0.118], [0.022, 0.125], [0.001, 0.126]], 14); k.lathe('steel_white', 0, 0.035, 0, [[0.0308, 0], [0.0308, 0.05]], 14); });
  k.at(chain(T(1.08, 1.912, -2.35), RY(20), RZ(-3)), () => { K.strawHat(k, 0, 0, 0); k.lathe('cloth_red', 0, 0.035, 0, [[0.108, 0], [0.104, 0.028]], 18); });
  // Cierre del tímpano delantero hasta la bóveda.
  const W = 1.33, arc = (x) => 2.06 + 0.30 * Math.sqrt(Math.max(0, 1 - (x / (W + 0.03)) ** 2));
  for (let i = 0; i < 12; i++) { const a = lerp(-W, W, i / 12), b = lerp(-W, W, (i + 1) / 12); k.quad('paint_cream', [a, 2.30, -5.722], [b, 2.30, -5.722], [b, Math.max(2.31, arc(b) + 0.012), -5.722], [a, Math.max(2.31, arc(a) + 0.012), -5.722]); }
}
