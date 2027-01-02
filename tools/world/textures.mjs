// Texturas propias, repetibles y con mipmaps: agua, cáusticas, ruido y panorámica de cúmulos.
import { writeFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
import { rng, clamp, smooth, fbm, lerp, vnoise } from './lib.mjs';

export function png(path, w, h, ch, data) {
  const raw = Buffer.alloc((w * ch + 1) * h);
  for (let y = 0; y < h; y++) for (let i = 0; i < w * ch; i++) raw[y * (w * ch + 1) + 1 + i] = clamp(Math.round(data[(y * w * ch) + i] * 255), 0, 255);
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + d.length + 4); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc32(b), 8 + d.length); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = { 1: 0, 3: 2, 4: 6 }[ch];
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw, { level: 7 })), chunk('IEND', Buffer.alloc(0))]));
}
function waterNormal(N = 512) {
  const r = rng(7), W = []; for (let i = 0; i < 70; i++) { const k = 2 + Math.floor(26 * r() ** 1.7), a = r.r(-1.25, 1.25) + (r() < 0.25 ? 1.6 : 0); W.push([Math.round(k * Math.cos(a)), Math.round(k * Math.sin(a)), r() * 6.283, 1 / (k + 2) ** 1.05]); }
  const d = new Float32Array(N * N * 3); let mx = 0; const gx = new Float32Array(N * N), gy = new Float32Array(N * N);
  for (const [kx, ky, p, a] of W) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = Math.cos(6.28318 * (kx * x + ky * y) / N + p) * a; gx[y * N + x] += c * kx; gy[y * N + x] += c * ky; }
  for (let i = 0; i < N * N; i++) mx = Math.max(mx, Math.hypot(gx[i], gy[i]));
  for (let i = 0; i < N * N; i++) { const x = -gx[i] / mx * 1.5, y = -gy[i] / mx * 1.5, l = Math.hypot(x, y, 1); d[i * 3] = x / l * 0.5 + 0.5; d[i * 3 + 1] = y / l * 0.5 + 0.5; d[i * 3 + 2] = 1 / l * 0.5 + 0.5; }
  return d;
}
function worley(N, cells, seed) { // F1 y F2 repetibles
  const r = rng(seed), P = []; for (let i = 0; i < cells * cells; i++) P.push([r(), r()]);
  const o = new Float32Array(N * N * 2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const q = P[((j + dj + cells) % cells) * cells + (i + di + cells) % cells], d = Math.hypot(i + di + q[0] - u, j + dj + q[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    o[(y * N + x) * 2] = a; o[(y * N + x) * 2 + 1] = b;
  }
  return o;
}
function caustics(N = 512) {
  // Focos de una superficie ondulada: se lanza luz a través de una suma de senos repetible y se acumula donde converge.
  const r = rng(41), W = []; for (let i = 0; i < 26; i++) { const k = r.r(2.2, 9.5), a = r() * 6.283; W.push([Math.round(k * Math.cos(a)), Math.round(k * Math.sin(a)), r() * 6.283, 1 / k ** 1.35]); }
  const d = new Float32Array(N * N), Q = 3, K = 6.28318;
  for (let y = 0; y < N * Q; y++) for (let x = 0; x < N * Q; x++) {
    const u = x / (N * Q), v = y / (N * Q); let gx = 0, gy = 0; for (const [a, b, p, w] of W) { const c = Math.cos(K * (a * u + b * v) + p) * w; gx += c * a; gy += c * b; }
    const X = u * N + gx * 4.6, Y = v * N + gy * 4.6, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, m = (q) => ((q % N) + N) % N;
    d[m(j) * N + m(i)] += (1 - f) * (1 - g); d[m(j) * N + m(i + 1)] += f * (1 - g); d[m(j + 1) * N + m(i)] += (1 - f) * g; d[m(j + 1) * N + m(i + 1)] += f * g;
  }
  return d.map((v) => clamp((v / (Q * Q) - 0.55) * 0.30) ** 0.85);
}
function noise(N = 512) { // R: nubes suaves, G: grano medio, B: celdas, A: grano fino
  const T = (x, y, P, s) => { const r = (i, j) => { let h = Math.imul(((i % P) + P) % P + s * 57, 374761393) ^ Math.imul(((j % P) + P) % P + s * 13, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(r(i, j), r(i + 1, j), u), lerp(r(i, j + 1), r(i + 1, j + 1), u), v); };
  const F = (u, v, p, s, o) => { let a = 0.5, S = 0, n = 0; for (let i = 0; i < o; i++) { S += a * T(u * p, v * p, p, s + i); n += a; a *= 0.55; p *= 2; } return clamp((S / n - 0.5) * 1.7 + 0.5); };
  const w = worley(N, 16, 3), d = new Float32Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4, u = x / N, v = y / N; d[k] = F(u, v, 4, 1, 5); d[k + 1] = F(u, v, 12, 9, 4); d[k + 2] = clamp(w[(y * N + x) * 2]); d[k + 3] = F(u, v, 48, 21, 3); }
  return d;
}
// Cúmulos: torres de coliflor (cada bulto cría bultos menores en su borde superior). Se guarda normal
// y espesor, así la luz se calcula en vivo para cualquier hora.
function clouds(W = 4096, Hh = 704) {
  const r = rng(77), z = new Float32Array(W * Hh).fill(-1), al = new Float32Array(W * Hh), puffs = [];
  const bud = (x, y, R, d, lv) => { puffs.push([x, y, R, d]); if (lv <= 0 || R < 5) return; const n = lv > 1 ? 9 : 7; for (let i = 0; i < n; i++) { const a = r.r(-0.35, Math.PI + 0.35), q = R * r.r(0.62, 0.95); bud(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.92, R * r.r(0.30, 0.52), d + R * r.r(0.02, 0.42), lv - 1); } };
  const tower = (cx, base, w, h) => { // columnas que suben, con la base ancha y plana
    const n = Math.max(3, Math.round(w / h * 3.2)); for (let c = 0; c < n; c++) { const u = (c + 0.5) / n * 2 - 1, H = h * (1 - Math.abs(u) ** 1.5 * 0.86) * r.r(0.62, 1), x0 = cx + u * w * 0.5; let y = base, R = Math.min(w / n * 1.05, h * 0.30); const sway = r.r(-0.22, 0.22) * w / n; while (y < base + H) { const t = (y - base) / h; bud(x0 + sway * t * 3 + r.r(-0.25, 0.25) * R, y, R * r.r(0.85, 1.1), r.r(-0.3, 0.3) * R, 2); y += R * 0.85; R *= 0.93; } }
  };
  const az = (d) => d / 360 * W, el = (d) => d / 61.875 * Hh;
  // [azimut, base, ancho, alto] en grados; 0 = norte, 90 = este (mar)
  for (const [a, b, w, h] of [[66, 2.4, 34, 25], [97, 1.8, 20, 9], [121, 1.8, 26, 17], [36, 2, 18, 8], [152, 1.8, 24, 8], [181, 2, 22, 13], [212, 3.4, 20, 7], [243, 4.4, 28, 11], [281, 5, 30, 14], [318, 4, 24, 8], [349, 3.4, 26, 12]]) tower(az(a), el(b), az(w), el(h));
  for (let i = 0; i < 15; i++) tower(az(r.r(0, 360)), el(r.r(15, 34)), az(r.r(6, 15)), el(r.r(1.4, 3.2)));
  for (let i = 0; i < 26; i++) tower(az(r.r(0, 360)), el(r.r(1.4, 2.8)), az(r.r(6, 15)), el(r.r(1.0, 2.6)));
  const wx = new Float32Array(W * Hh), wy = new Float32Array(W * Hh); // deformación fractal del dominio: rompe la silueta circular
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const e = Math.min(1, x / 200, 1), k = y * W + x; wx[k] = (fbm(x / 24, y / 24, 5) - 0.5) * 30 * e * Math.min(1, (W - x) / 200); wy[k] = (fbm(x / 24 + 90, y / 24 + 40, 5) - 0.5) * 30 * e * Math.min(1, (W - x) / 200); }
  for (const [px, py, R, pz] of puffs) { const B = R + 18; for (let y = Math.max(0, Math.floor(py - B)); y < Math.min(Hh, py + B); y++) for (let x = Math.floor(px - B); x < px + B; x++) {
    const k = y * W + ((x % W) + W) % W, d = ((x + wx[k] - px) ** 2 + (y + wy[k] - py) ** 2) / (R * R); if (d >= 1) continue; const s = Math.sqrt(1 - d) * R + pz, a = smooth(1, 0.35, d) * smooth(-14, 16, py - el(1.2) + R * 0.4);
    if (al[k] === 0) { z[k] = s; al[k] = a; } else { const q = z[k], kk = 5, h = clamp(0.5 + 0.5 * (s - q) / kk); z[k] = lerp(q, s, h) + kk * h * (1 - h); al[k] = 1 - (1 - al[k]) * (1 - a); }
  } }
  const o = new Float32Array(W * Hh * 4), at = (x, y) => { const k = clamp(y, 0, Hh - 1) * W + ((x % W) + W) % W; return al[k] > 0 ? z[k] : -14; };
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, q = ((Hh - 1 - y) * W + x) * 4; if (!al[k]) { o[q + 1] = 0.5; o[q + 2] = 0.5; continue; }
    const nx = clamp((at(x - 4, y) - at(x + 4, y) + at(x - 2, y) - at(x + 2, y)) / 17, -2.5, 2.5), ny = clamp((at(x, y - 4) - at(x, y + 4) + at(x, y - 2) - at(x, y + 2)) / 17, -2.5, 2.5), l = Math.hypot(nx, ny, 1); let c = 0; for (const [dx, dy] of [[14, 0], [-14, 0], [0, 14], [0, -14], [24, 18], [-24, 18]]) c += clamp((at(x + dx, y + dy) - z[k]) / 24);
    o[q] = al[k]; o[q + 1] = nx / l * 0.5 + 0.5; o[q + 2] = ny / l * 0.5 + 0.5; o[q + 3] = 1 - c / 6 * 0.9;
  }
  return o;
}
export const IMPORT = (res, o = {}) => `[remap]

importer="texture"
type="CompressedTexture2D"

[deps]

source_file="${res}"

[params]

compress/mode=${o.mode ?? 0}
compress/high_quality=${o.hq ? 'true' : 'false'}
compress/lossy_quality=0.7
compress/hdr_compression=1
compress/normal_map=${o.normal ? 1 : 2}
compress/channel_pack=0
mipmaps/generate=true
mipmaps/limit=-1
roughness/mode=0
roughness/src_normal=""
process/fix_alpha_border=false
process/premult_alpha=false
process/normal_map_invert_y=false
process/hdr_as_srgb=false
process/hdr_clamp_exposure=false
process/size_limit=0
detect_3d/compress_to=0
`;
// Guijarros de río: cantos elipsoidales apilados; el más alto tapa al resto. Devuelve color, normal y rugosidad repetibles.
function pebbles(N = 1024, count = 4200) {
  const r = rng(63), h = new Float32Array(N * N).fill(-1), id = new Int32Array(N * N).fill(-1), P = [];
  for (let q = 0; q < count; q++) {
    const R = 9 + 17 * r() ** 1.9, e = r.r(0.62, 0.95), a = r() * 3.1416, c = Math.cos(a), s = Math.sin(a), x = r() * N, y = r() * N, z = r.r(0, 9), g = r(); P.push(g < 0.08 ? [0.54, 0.52, 0.51] : g < 0.24 ? [0.93, 0.92, 0.88] : g < 0.42 ? [0.76, 0.69, 0.60] : g < 0.60 ? [0.63, 0.66, 0.69] : [0.76, 0.75, 0.72]); const w = r.r(0.88, 1.08); P[q] = P[q].map((v) => v * w);
    for (let j = Math.floor(y - R); j <= y + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) { const u = ((i - x) * c + (j - y) * s) / R, v = (-(i - x) * s + (j - y) * c) / (R * e), d = Math.abs(u) ** 2.3 + Math.abs(v) ** 2.3; if (d >= 1) continue; const t = z + R * 0.62 * Math.sqrt(1 - d), k = (((j % N) + N) % N) * N + ((i % N) + N) % N; if (t > h[k]) { h[k] = t; id[k] = q; } }
  }
  const col = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), rgh = new Float32Array(N * N), at = (x, y) => Math.max(0, h[((y + N) % N) * N + (x + N) % N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, p = id[k] < 0 ? [0.50, 0.47, 0.42] : P[id[k]], ao = 0.60 + 0.40 * smooth(0, 12, h[k]), sp = 0.95 + 0.10 * r(), gx = (at(x + 1, y) - at(x - 1, y)) * 0.5, gy = (at(x, y + 1) - at(x, y - 1)) * 0.5, X = -clamp(gx, -1.6, 1.6), Y = clamp(gy, -1.6, 1.6), l = Math.hypot(X, Y, 1.15); for (let e = 0; e < 3; e++) col[k * 3 + e] = clamp(p[e] * ao * sp); nor[k * 3] = X / l * 0.5 + 0.5; nor[k * 3 + 1] = Y / l * 0.5 + 0.5; nor[k * 3 + 2] = 1.15 / l * 0.5 + 0.5; rgh[k] = 0.96 - 0.20 * ao * (id[k] % 3 === 0 ? 1 : 0.5); }
  // Altura para el relieve: los cantos de arriba quedan al ras del suelo y los huecos se hunden.
  const top = Float32Array.from(h).sort()[Math.floor(N * N * 0.92)], hgt = h.map((v) => clamp(Math.max(0, v) / top));
  return { col, nor, rgh, hgt };
}
export function buildPebbles(dir) {
  const N = 1024, t = pebbles(N); png(`${dir}/pebbles_albedo.png`, N, N, 3, t.col); png(`${dir}/pebbles_normal.png`, N, N, 3, t.nor); png(`${dir}/pebbles_rough.png`, N, N, 1, t.rgh); png(`${dir}/pebbles_height.png`, N, N, 1, t.hgt);
  for (const n of ['albedo', 'normal', 'rough', 'height']) writeFileSync(`${dir}/pebbles_${n}.png.import`, IMPORT(`res://assets/world/tex/pebbles_${n}.png`, { mode: 2, hq: true, normal: n === 'normal' }));
}
export function buildTextures(dir) {
  mkdirSync(dir, { recursive: true }); buildPebbles(dir);
  png(`${dir}/water_normal.png`, 512, 512, 3, waterNormal()); png(`${dir}/caustics.png`, 512, 512, 1, caustics()); png(`${dir}/noise.png`, 512, 512, 4, noise()); png(`${dir}/cumulus.png`, 4096, 704, 4, clouds());
  for (const n of ['water_normal', 'caustics', 'noise', 'cumulus']) writeFileSync(`${dir}/${n}.png.import`, IMPORT(`res://assets/world/tex/${n}.png`, { mode: n === 'water_normal' || n === 'cumulus' ? 2 : 0, hq: true, normal: n === 'water_normal' }));
}
// Atlas de hojas: columna izquierda, hoja ancha; derecha, aguja. R = luz de la hoja, A = recorte.
export function leaves(N = 512) {
  const d = new Float32Array(N * 2 * N * 4), r = rng(5);
  const leaf = (ox, x, y, a, L, B, sh, tip) => { const c = Math.cos(a), s = Math.sin(a); for (let j = Math.floor(y - L); j <= y + L; j++) for (let i = Math.floor(x - L); i <= x + L; i++) { if (i < 2 || j < 2 || i > N - 3 || j > N - 3) continue; const u = ((i - x) * c + (j - y) * s) / L, v = (-(i - x) * s + (j - y) * c) / B; if (Math.abs(u) > 1) continue; const e = (1 - Math.abs(u) ** tip) - Math.abs(v); if (e < 0) continue; const k = (j * N * 2 + i + ox) * 4, al = Math.min(1, e * 6); d[k] = lerp(d[k], clamp(sh + 0.10 * Math.sign(v) - 0.22 * Math.exp(-Math.abs(v) * 14)), al); d[k + 3] = Math.max(d[k + 3], al); } };
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * N * 0.43; leaf(0, N / 2 + Math.cos(a) * q, N / 2 + Math.sin(a) * q, a + r.r(-0.9, 0.9), r.r(26, 44), r.r(11, 18), 0.18 + 0.72 * i / 150 * r.r(0.7, 1), 2); }
  for (let i = 0; i < 74; i++) { const a = r() * 6.283, q = r() ** 0.6 * N * 0.32, x = N / 2 + Math.cos(a) * q, y = N / 2 + Math.sin(a) * q, sh = 0.15 + 0.75 * i / 74; for (let n = 0; n < 9; n++) leaf(N, x, y, a + (n - 4) * 0.17 + r.r(-0.05, 0.05), r.r(46, 78), 3.6, sh * r.r(0.8, 1.1), 1.4); }
  for (let k = 0; k < N * 2 * N; k++) if (!d[k * 4 + 3]) d[k * 4] = 0.45; // sin halo oscuro en los mipmaps
  return d;
}
export function buildLeaves(dir) { png(`${dir}/leaves.png`, 1024, 512, 4, leaves()); writeFileSync(`${dir}/leaves.png.import`, IMPORT('res://assets/world/tex/leaves.png', { mode: 2, hq: true }).replace('mipmaps/limit=-1', 'mipmaps/limit=-1\nmipmaps/preserve_alpha_test_coverage=true\nmipmaps/alpha_test_threshold=0.42')); }

// Atlas de billetes mojados del Revisor: 4 × 8, con trazos que parecen escritura y no lo son.
// Fila 6: el que le tapa la boca y los rotos. Fila 7: los picados por los que mira.
export function tickets(N = 1024) {
  const W = N / 4, H = N / 8, d = new Float32Array(N * N * 4), r = rng(1742), TONE = [[0.80, 0.74, 0.60], [0.76, 0.66, 0.56], [0.70, 0.72, 0.60], [0.74, 0.73, 0.70], [0.82, 0.70, 0.52]];
  for (let c = 0; c < 32; c++) {
    const ox = (c % 4) * W, oy = Math.floor(c / 4) * H, tone = TONE[c % 5], eye = c >= 28, mouth = c === 24, torn = c > 24 && c < 28, ink = new Float32Array(W * H), red = new Float32Array(W * H), sd = c * 37;
    const dab = (b, x, y, w) => { for (let j = Math.floor(y - w - 1); j <= y + w + 1; j++) for (let i = Math.floor(x - w - 1); i <= x + w + 1; i++) if (i >= 0 && j >= 0 && i < W && j < H) b[j * W + i] = Math.max(b[j * W + i], clamp(w + 0.5 - Math.hypot(i - x, j - y))); };
    const line = (b, x0, y0, x1, y1, w) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) dab(b, lerp(x0, x1, i / n), lerp(y0, y1, i / n), w); };
    const glyph = (b, x, y, s, w) => { const n = 3 + Math.floor(r() * 5); for (let i = 0; i < n; i++) { const v = r(); if (v < 0.45) { const q = y + r.r(0, s); line(b, x + r.r(0, 0.2) * s, q, x + r.r(0.75, 1) * s, q + r.r(-0.06, 0.06) * s, w); } else if (v < 0.85) { const q = x + r.r(0.1, 0.9) * s; line(b, q, y + r.r(0, 0.3) * s, q + r.r(-0.12, 0.12) * s, y + r.r(0.65, 1) * s, w); } else line(b, x + s * 0.5, y + s * 0.4, x + r.r(0, 1) * s, y + s, w); } };
    if (!eye) {
      for (const [m, w] of [[9, 1.1], [13, 0.5]]) { line(ink, m, m, W - m, m, w); line(ink, m, H - m, W - m, H - m, w); line(ink, m, m, m, H - m, w); line(ink, W - m, m, W - m, H - m, w); }
      if (!mouth) { for (let i = 0; i < 5; i++) glyph(ink, 24 + i * 40, 24, 30, 1.8); for (let i = 0; i < 11; i++) glyph(ink, 24 + i * 19, 66, 12, 0.8); for (let i = 0; i < 8; i++) glyph(ink, 24 + i * 14, 92, 9, 0.7); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; dab(red, W - 46 + Math.cos(a) * 21, H - 42 + Math.sin(a) * 21, 1.5); } glyph(red, W - 58, H - 54, 24, 1.8); }
      else for (let i = 0; i < 40; i++) dab(ink, 14 + i * (W - 28) / 39, H * 0.52, 1.6);
    }
    const holes = eye ? [[W * 0.5, H * 0.5, H * 0.245]] : mouth ? [] : [[r.r(30, W - 30), r.r(20, H - 20), 7]].slice(0, c % 3 ? 1 : 0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, u = (x + ox) / 34, v = (y + oy) / 34, st = fbm(u + sd, v, 5), wash = 0.35 + 0.65 * smooth(0.38, 0.62, fbm(u * 1.7 + 40, v * 1.7 + sd, 4)), crease = 1 - 0.10 * smooth(0.012, 0, Math.abs(vnoise(u * 0.35 + 9 + sd, v * 0.35) - 0.5));
      let col = tone.map((t, e) => t * (0.70 + 0.55 * st) * crease * [1, 0.97, 0.90][e]); const tide = smooth(0.02, 0, vnoise(u * 0.3 + sd, v * 0.3 + 8) - 0.52) * smooth(-0.10, 0, vnoise(u * 0.3 + sd, v * 0.3 + 8) - 0.52) * 0.26; col = col.map((t, e) => t * (1 - tide * [0.5, 0.8, 1][e]));
      const bk = ink[k] * wash * 0.78, rd = red[k] * wash * 0.75; col = col.map((t, e) => lerp(lerp(t, [0.10, 0.09, 0.11][e], bk), [0.44, 0.10, 0.08][e], rd));
      let a = 1; const rag = 3.5 * vnoise(x / 5 + sd, y / 5) + (torn ? 26 * fbm(x / 26 + sd, y / 26, 3) - 6 : 5 * vnoise(x / 21 + sd, y / 21 + 5)); if (Math.min(x, y, W - 1 - x, H - 1 - y) < rag) a = 0;
      for (const [hx, hy, hr] of holes) { const an = Math.atan2(y - hy, x - hx), q = Math.hypot(x - hx, y - hy), R = hr * (1 + (eye ? 0.16 * (vnoise(an * 4 + 20, sd) - 0.5) + 0.35 * smooth(0.80, 1, vnoise(an * 7 + 30, sd + 3)) : 0)); if (q < R) a = 0; const e = smooth(R * (eye ? 2.1 : 1.6), R, q); col = col.map((t, i) => lerp(t, [0.15, 0.055, 0.045][i], e * (eye ? 0.88 : 0.5))); if (eye) { const drip = smooth(5.5, 1, Math.abs(x - hx - 5 * Math.sin(y * 0.09 + sd))) * smooth(hy, hy + hr, y) * 0.75; col = col.map((t, i) => lerp(t, [0.17, 0.06, 0.05][i], drip)); } }
      if (mouth) { const m = smooth(1, 0.2, Math.hypot((x - W / 2) / 88, (y - H * 0.55) / 26)); col = col.map((t, i) => lerp(t, [0.26, 0.19, 0.15][i], m * 0.45)); }
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y); col = col.map((t) => t * (0.62 + 0.38 * smooth(rag, rag + 9, edge)));
      const q = ((y + oy) * N + x + ox) * 4; for (let e = 0; e < 3; e++) d[q + e] = clamp(col[e]); d[q + 3] = a;
    }
  }
  return d;
}
export function buildTickets(dir) { png(`${dir}/tickets.png`, 1024, 1024, 4, tickets()); writeFileSync(`${dir}/tickets.png.import`, IMPORT('res://assets/world/tex/tickets.png', { mode: 2, hq: true }).replace('mipmaps/limit=-1', 'mipmaps/limit=-1\nmipmaps/preserve_alpha_test_coverage=true\nmipmaps/alpha_test_threshold=0.45')); }

// Azulejo de baño público: cuadrados pequeños con junta oscura, alguno cambiado y manchas de cal.
export function buildTiles(dir) {
  const N = 512, K = 8, r = rng(26), col = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), rgh = new Float32Array(N * N), tone = Array.from({ length: K * K }, () => { const v = r.r(0.86, 1.0), q = r(); return q < 0.05 ? [0.62 * v, 0.80 * v, 0.86 * v] : q < 0.09 ? [0.93 * v, 0.90 * v, 0.80 * v] : [0.90 * v, 0.96 * v, 0.95 * v]; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, u = x / N * K, v = y / N * K, i = Math.floor(u), j = Math.floor(v), e = Math.min(u - i, 1 - u + i, v - j, 1 - v + j), g = smooth(0.028, 0.055, e), t = tone[j * K + i], lime = 0.94 + 0.10 * vnoise(x / 41, y / 41); for (let c = 0; c < 3; c++) col[k * 3 + c] = clamp(lerp([0.42, 0.45, 0.44][c], t[c] * lime, g)); const b = smooth(0.10, 0.03, e) * g, dx = (Math.min(u - i, 1 - u + i) === e ? (u - i < 0.5 ? -1 : 1) : 0) * b * 0.9, dy = (Math.min(v - j, 1 - v + j) === e ? (v - j < 0.5 ? 1 : -1) : 0) * b * 0.9, l = Math.hypot(dx, dy, 1); nor[k * 3] = dx / l * 0.5 + 0.5; nor[k * 3 + 1] = dy / l * 0.5 + 0.5; nor[k * 3 + 2] = 1 / l * 0.5 + 0.5; rgh[k] = lerp(0.95, 0.26, g); }
  for (const [n, c, d] of [['albedo', 3, col], ['normal', 3, nor], ['rough', 1, rgh]]) { png(`${dir}/tiles_${n}.png`, N, N, c, d); writeFileSync(`${dir}/tiles_${n}.png.import`, IMPORT(`res://assets/world/tex/tiles_${n}.png`, { mode: 2, hq: true, normal: n === 'normal' })); }
}

// Paja de techar: miles de cañas que caen ladera abajo, unas sobre otras, con huecos oscuros entre manojos. La caña sigue el eje V.
export function thatch(N = 1024, count = 15000) {
  const r = rng(1908), h = new Float32Array(N * N).fill(-1), tone = new Float32Array(N * N), hue = new Float32Array(N * N), m = (q) => ((q % N) + N) % N;
  for (let q = 0; q < count; q++) {
    const x = r() * N, y = r() * N, L = r.r(70, 300), w = r.r(1.1, 2.9), lean = r.r(-0.07, 0.07) + (r() < 0.06 ? r.r(-0.35, 0.35) : 0), bow = r.r(-5, 5), lift = r() * 9 + 4 * q / count, t = r.r(0.62, 1.04) * (r() < 0.07 ? 0.55 : 1), c = r(), knot = r.r(0.2, 0.8);
    for (let j = 0; j < L; j++) { const v = j / L, cx = x + lean * j + bow * Math.sin(v * 3.14), cy = Math.floor(y + j), end = Math.min(1, j / 5, (L - j) / 9); for (let i = Math.floor(cx - w); i <= cx + w; i++) { const d = Math.abs(i - cx) / w; if (d >= 1) continue; const z = lift + w * 1.5 * Math.sqrt(1 - d * d) * end, k = m(cy) * N + m(i); if (z > h[k]) { h[k] = z; tone[k] = t * (0.80 + 0.20 * (1 - d)) * (Math.abs(v - knot) * L < 1.6 ? 0.66 : 1) * (0.90 + 0.10 * end); hue[k] = c; } } }
  }
  const col = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), rgh = new Float32Array(N * N), at = (x, y) => h[m(y) * N + m(x)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, deep = smooth(-1, 7, h[k]), g = hue[k], base = g < 0.45 ? [0.80, 0.69, 0.47] : g < 0.80 ? [0.68, 0.60, 0.45] : g < 0.93 ? [0.58, 0.55, 0.48] : [0.52, 0.38, 0.24], s = tone[k] * (0.34 + 0.66 * deep);
    for (let e = 0; e < 3; e++) col[k * 3 + e] = clamp(base[e] * s); const X = -clamp((at(x + 1, y) - at(x - 1, y)) * 0.42, -1.7, 1.7), Y = clamp((at(x, y + 1) - at(x, y - 1)) * 0.25, -1.2, 1.2), l = Math.hypot(X, Y, 1.1); nor[k * 3] = X / l * 0.5 + 0.5; nor[k * 3 + 1] = Y / l * 0.5 + 0.5; nor[k * 3 + 2] = 1.1 / l * 0.5 + 0.5; rgh[k] = 0.98 - 0.14 * deep * tone[k];
  }
  return { col, nor, rgh };
}
export function buildThatch(dir) {
  const N = 1024, t = thatch(N); for (const [n, c, d] of [['albedo', 3, t.col], ['normal', 3, t.nor], ['rough', 1, t.rgh]]) { png(`${dir}/thatch_${n}.png`, N, N, c, d); writeFileSync(`${dir}/thatch_${n}.png.import`, IMPORT(`res://assets/world/tex/thatch_${n}.png`, { mode: 2, hq: true, normal: n === 'normal' })); }
}

// Chapa de lágrimas: relieves alargados que se cruzan, brillantes de pisarlos, con óxido en el fondo.
export function buildChequer(dir) {
  const N = 512, K = 8, hgt = new Float32Array(N * N), col = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), rgh = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * K, v = y / N * K, i = Math.floor(u), j = Math.floor(v), a = u - i - 0.5, b = v - j - 0.5, s = (i + j) % 2 ? 1 : -1, p = (a + s * b) * Math.SQRT1_2, q = (a - s * b) * Math.SQRT1_2; hgt[y * N + x] = smooth(1.15, 0.75, Math.hypot(p / 0.34, q / 0.085)); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, h = hgt[k], dx = (hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N]) * 2.2, dy = (hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x]) * 2.2, l = Math.hypot(dx, dy, 1), n = vnoise(x / 37, y / 37), m = vnoise(x / 9 + 5, y / 9), rust = smooth(0.58, 0.78, vnoise(x / 64 + 11, y / 64 + 3)) * (1 - h), c = [0.74, 0.74, 0.74].map((g, e) => lerp(g * (0.86 + 0.2 * n + 0.12 * m) + h * 0.24, [0.80, 0.48, 0.28][e], rust * 0.42)); for (let e = 0; e < 3; e++) col[k * 3 + e] = clamp(c[e], 0, 1); nor[k * 3] = -dx / l * 0.5 + 0.5; nor[k * 3 + 1] = dy / l * 0.5 + 0.5; nor[k * 3 + 2] = 1 / l * 0.5 + 0.5; rgh[k] = clamp(0.95 - h * 0.45 + rust * 0.1, 0, 1); }
  for (const [n, c, d] of [['albedo', 3, col], ['normal', 3, nor], ['rough', 1, rgh]]) { png(`${dir}/chequer_${n}.png`, N, N, c, d); writeFileSync(`${dir}/chequer_${n}.png.import`, IMPORT(`res://assets/world/tex/chequer_${n}.png`, { mode: 2, hq: true, normal: n === 'normal' })); }
}

// node tools/world/textures.mjs rehace todas las texturas propias.
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) { const dir = resolve(import.meta.dirname, '../../assets/world/tex'); mkdirSync(dir, { recursive: true }); buildTextures(dir); buildPebbles(dir); buildLeaves(dir); buildTickets(dir); buildTiles(dir); buildThatch(dir); buildChequer(dir); console.log('texturas en', dir); }
