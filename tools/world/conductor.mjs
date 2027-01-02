// El Revisor: un ahogado con uniforme de ferroviario y la cara empapelada de billetes mojados.
// Aquí está todo él: huesos, escultura y poses. El visor y Godot leen los mismos datos.
import { T, RX, RY, RZ, S, chain, clamp, lerp, norm, add, mul, sub, smooth, rng, vnoise } from './lib.mjs';
import { Rig, smin, smax, ball, cone, grain, forward, skinMatrices, quatOf } from './sculpt.mjs';

// --- Huesos -----------------------------------------------------------------------
// Mira hacia -Z. El lado «l» es -X. Medidas en metros, con los brazos caídos.
const HEAD = [0, 2.07, 0], SIDES = [['l', -1], ['r', 1]], FINGERS = [['1', -0.030, 0.075], ['2', -0.010, 0.088], ['3', 0.011, 0.082], ['4', 0.030, 0.064]];
export const SKIRTS = 8;
// Manos de los pasajeros que lleva dentro del abrigo: x, altura, giro y tamaño.
const GUESTS = [[-0.030, 1.08, 200, 0.86], [0.034, 0.98, 20, 0.74], [-0.020, 0.86, 160, 0.60], [0.030, 0.75, -15, 0.80], [-0.036, 0.66, 215, 0.66]];
export const BONES = (() => {
  const out = [], bone = (name, parent, p, tail) => out.push({ name, parent, p, tail });
  bone('root', null, [0, 0, 0], [0, 0.1, 0]);
  bone('hips', 'root', [0, 1.22, 0], [0, 1.34, 0.005]);
  bone('spine1', 'hips', [0, 1.34, 0.005], [0, 1.50, 0.01]);
  bone('spine2', 'spine1', [0, 1.50, 0.01], [0, 1.66, 0.015]);
  bone('chest', 'spine2', [0, 1.66, 0.015], [0, 1.88, 0.02]);
  bone('neck1', 'chest', [0, 1.88, 0.02], [0, 1.975, 0.012]);
  bone('neck2', 'neck1', [0, 1.975, 0.012], [0, 2.07, 0.0]);
  bone('head', 'neck2', HEAD, add(HEAD, [0, 0.25, 0]));
  const h = (x, y, z) => add(HEAD, [x, y, z]);
  bone('jaw', 'head', h(0, 0.066, 0.004), h(0, 0.0, -0.08));
  bone('flap1', 'head', h(0, 0.086, -0.098), h(0, 0.052, -0.106)); bone('flap2', 'flap1', h(0, 0.052, -0.106), h(0, 0.010, -0.100));
  bone('tongue1', 'head', h(0, 0.040, -0.052), h(0, 0.036, -0.10)); for (let i = 2; i <= 5; i++) bone(`tongue${i}`, `tongue${i - 1}`, h(0, 0.040, -0.052 - (i - 1) * 0.055), h(0, 0.040, -0.052 - i * 0.055));
  for (const [q, s] of SIDES) {
    bone(`eye_${q}`, 'head', h(s * 0.031, 0.124, -0.060), h(s * 0.031, 0.124, -0.09));
    bone(`clav_${q}`, 'chest', [s * 0.04, 1.86, 0.012], [s * 0.19, 1.835, 0.012]);
    bone(`arm_${q}`, `clav_${q}`, [s * 0.205, 1.825, 0.012], [s * 0.226, 1.42, 0.016]);
    bone(`fore_${q}`, `arm_${q}`, [s * 0.226, 1.42, 0.016], [s * 0.232, 1.00, 0.0]);
    bone(`hand_${q}`, `fore_${q}`, [s * 0.232, 1.00, 0.0], [s * 0.232, 0.90, 0.0]);
    const H = (x, y, z) => [s * (0.232 + x), 1.00 + y, z];
    for (const [f, z, L] of FINGERS) {
      let y = -0.105, par = `hand_${q}`;
      for (const [i, k] of [[1, 1], [2, 0.72], [3, 0.56]]) { const a = H(0, y, z * (1 + (i - 1) * 0.10)); y -= L * k; const b = H(0, y, z * (1 + i * 0.10)); bone(`${q}_f${f}${i}`, par, a, b); par = `${q}_f${f}${i}`; }
    }
    bone(`${q}_f01`, `hand_${q}`, H(-0.010, -0.030, -0.034), H(-0.022, -0.072, -0.066)); bone(`${q}_f02`, `${q}_f01`, H(-0.022, -0.072, -0.066), H(-0.030, -0.112, -0.086)); bone(`${q}_f03`, `${q}_f02`, H(-0.030, -0.112, -0.086), H(-0.034, -0.146, -0.096));
    bone(`thigh_${q}`, 'hips', [s * 0.088, 1.20, 0], [s * 0.092, 0.66, -0.006]);
    bone(`shin_${q}`, `thigh_${q}`, [s * 0.092, 0.66, -0.006], [s * 0.092, 0.10, 0.012]);
    bone(`foot_${q}`, `shin_${q}`, [s * 0.092, 0.10, 0.012], [s * 0.098, 0.02, -0.13]);
  }
  bone('lamp', 'hand_l', [-0.232, 0.885, -0.004], [-0.232, 0.70, -0.004]);
  bone('punch', 'hand_r', [0.222, 0.905, -0.004], [0.222, 0.80, -0.004]);
  GUESTS.forEach((g, i) => { bone(`guest${i}a`, 'hips', [g[0], g[1], 0.02], [g[0], g[1], -0.20]); bone(`guest${i}b`, `guest${i}a`, [g[0], g[1], -0.20], [g[0], g[1], -0.40]); });
  for (let i = 0; i < SKIRTS; i++) { const a = skirtAngle(i), P = (y) => [Math.cos(a) * skirtR(y), y, Math.sin(a) * skirtR(y) * 0.86]; bone(`skirt${i}a`, 'hips', P(1.26), P(0.94)); bone(`skirt${i}b`, `skirt${i}a`, P(0.94), P(0.58)); bone(`skirt${i}c`, `skirt${i}b`, P(0.58), P(0.16)); }
  return out;
})();
function skirtAngle(i) { return -Math.PI / 2 + (i + 0.5) / SKIRTS * Math.PI * 2; }
function skirtR(y) { return 0.150 + 0.155 * clamp((1.36 - y) / 1.2) ** 1.15; }

// --- Materiales y colores ------------------------------------------------------------
const FLESH = [0.55, 0.56, 0.48], RAW = [0.24, 0.04, 0.035], BRUISE = [0.30, 0.25, 0.31], NAIL = [0.10, 0.09, 0.07];
const blend = (a, b, t) => [0, 1, 2].map((i) => lerp(a[i], b[i], clamp(t)));
// Carne ahogada: pálida, con manchas moradas y venas oscuras.
const skin = (p, dirt = 0) => { const m = grain(p, 34) + 0.5, v = Math.abs(grain(p, 21)); return blend(blend(FLESH, BRUISE, smooth(0.46, 0.68, m) * 0.85 + dirt), [0.27, 0.36, 0.38], smooth(0.022, 0.0, v) * 0.7); };

// --- Cabeza -------------------------------------------------------------------------
const H_ = (p) => sub(p, HEAD), mouthY = (p) => 0.043 + 4.6 * p[0] * p[0] + 0.0035 * grain(p, 120);
// Volumen liso: es donde se pega el papel, que salva los huecos de los ojos y las mejillas.
const skull = (q) => {
  let d = ball(q, [0, 0.168, 0.016], [0.077, 0.092, 0.099]);
  d = smin(d, ball(q, [0, 0.088, -0.034], [0.058, 0.098, 0.064]), 0.030);
  d = smin(d, ball(q, [0, -0.004, -0.072], [0.030, 0.022, 0.026]), 0.030);
  for (const s of [-1, 1]) d = smin(d, ball(q, [s * 0.046, 0.098, -0.056], [0.021, 0.013, 0.026]), 0.016);
  d = smin(d, cone(q, [-0.040, 0.150, -0.074], [0.040, 0.150, -0.074], 0.014, 0.014), 0.014);
  return smin(d, cone(q, [0, 0.128, -0.092], [0, 0.094, -0.106], 0.005, 0.009), 0.014);
};
const face = (q) => {
  let d = skull(q);
  for (const s of [-1, 1]) {
    d = smax(d, -ball(q, [s * 0.031, 0.123, -0.094], [0.021, 0.0185, 0.040]), 0.010);
    d = smax(d, -ball(q, [s * 0.066, 0.050, -0.058], [0.017, 0.038, 0.036]), 0.024);
    d = smax(d, -ball(q, [s * 0.0055, 0.089, -0.115], [0.0030, 0.0075, 0.014]), 0.003);
    d = smax(d, -ball(q, [s * 0.083, 0.158, -0.034], [0.014, 0.030, 0.030]), 0.022);
  }
  if (Math.abs(d) < 0.012) d += 0.0022 * grain(q, 150) + 0.0034 * grain(q, 52) - 0.0016 * smooth(0.03, 0, Math.abs(grain([q[0], q[1] * 0.3, q[2]], 80)));
  return d;
};
const upperHead = (p) => { const q = H_(p), back = smooth(-0.012, 0.030, q[2]); let d = face(q); d = smax(d, -(q[1] - mouthY(q) - 0.0035) - back * 0.08, 0.004); return smax(d, -ball(q, [0, 0.040, -0.046], [0.046, 0.034, 0.058]), 0.004); };
const lowerJaw = (p) => { const q = H_(p); let d = face(q); d = smax(d, q[1] - mouthY(q) + 0.0035, 0.004); d = smax(d, q[2] - 0.004, 0.012); return smax(d, -ball(q, [0, 0.050, -0.040], [0.043, 0.040, 0.058]), 0.004); };
const faceColor = (p) => {
  const q = H_(p), cut = Math.abs(q[1] - mouthY(q)), front = smooth(0.0, -0.03, q[2]); let c = skin(q, 0.10);
  for (const s of [-1, 1]) c = blend(c, [0.075, 0.018, 0.022], smooth(1.45, 0.72, Math.hypot((q[0] - s * 0.031) / 0.021, (q[1] - 0.123) / 0.0185)) * front);
  c = blend(c, RAW, smooth(0.015, 0.003, cut + 0.006 * grain(q, 90)) * front);
  return blend(c, [0.05, 0.008, 0.012], smooth(0.004, -0.004, ball(q, [0, 0.042, -0.045], [0.045, 0.036, 0.060])));
};

function teeth(k, upper) {
  const r = rng(upper ? 71 : 88), n = upper ? 19 : 17;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * 2 - 1, a = u * 1.22, R = upper ? [0.0445, 0.062] : [0.0415, 0.057], x = Math.sin(a) * R[0], z = -0.040 - Math.cos(a) * R[1], y = 0.043 + 4.6 * x * x;
    const w = lerp(0.0044, 0.0030, Math.abs(u)) * r.r(0.85, 1.1), L = lerp(0.0125, 0.0085, Math.abs(u)) * r.r(0.8, 1.35), dir = upper ? -1 : 1, tone = r.r(0.62, 1.0);
    if (r() < 0.06) continue;
    k.at(chain(T(HEAD[0] + x, HEAD[1] + y + (upper ? 0.0055 : -0.0060), HEAD[2] + z), RY(-a * 57.3), RZ(r.r(-9, 9)), RX(dir * r.r(-4, 13))), () => {
      const P = (e, t) => { const q = e * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), f = (v) => Math.sign(v) * Math.abs(v) ** 0.62, m = 0.72 + 0.50 * Math.sin(Math.min(1, t * 1.12) * 2.2); return [f(c) * w * m, dir * L * t, f(s) * 0.0030 * (1.15 - 0.55 * t)]; };
      const tint = (_, t) => blend([0.36, 0.20, 0.10], [0.84 * tone, 0.76 * tone, 0.55 * tone], smooth(0, 0.45, t));
      k.sheet('con_flesh', (e, t) => P(dir > 0 ? e : 1 - e, t * 0.999), 10, 5, { tint }); k.sheet('con_flesh', (e, t) => { const q = P(dir > 0 ? e : 1 - e, 1); return [q[0] * (1 - t), q[1] + dir * 0.0012 * t, q[2] * (1 - t)]; }, 10, 1, { tint: () => [0.70 * tone, 0.62 * tone, 0.42 * tone] });
    });
  }
}

function buildHead(k) {
  const L = HEAD, box = (a, b) => [add(L, a), add(L, b)];
  k.bind = () => [['head', 1]];
  k.sculpt('con_flesh', upperHead, ...box([-0.10, -0.02, -0.135], [0.10, 0.275, 0.13]), 0.0037, faceColor, 0.022);
  k.bind = () => [['jaw', 1]];
  k.sculpt('con_flesh', lowerJaw, ...box([-0.085, -0.045, -0.125], [0.085, 0.085, 0.022]), 0.0031, faceColor, 0.018);
  // Garganta: un fondo negro que tapa el interior con la boca abierta.
  k.bind = (p) => { const t = clamp((p[1] - L[1] + 0.02) / 0.06); return [['head', t], ['jaw', 1 - t]]; };
  k.sheet('con_flesh', (u, v) => { const a = u * Math.PI * 2, R = 1 - v * 0.75; return add(L, [Math.cos(a) * 0.043 * R, 0.036 + Math.sin(a) * 0.044 * R, -0.022 + v * 0.045]); }, 18, 4, { tint: (_, v) => blend([0.10, 0.012, 0.016], [0.01, 0.002, 0.003], v * 2) });
  k.bind = () => [['head', 1]]; teeth(k, true); k.bind = () => [['jaw', 1]]; teeth(k, false);
  // Hebras de carne y papel que unen los labios y se estiran al abrir.
  const r = rng(23);
  for (let i = 0; i < 13; i++) {
    const u = (i % 2 ? 1 : -1) * r.r(0.45, 1.0) * 0.050, z = -0.040 - 0.062 * Math.sqrt(Math.max(0, 1 - (u / 0.054) ** 2)), y = 0.043 + 4.6 * u * u, w = r.r(0.0012, 0.0034), dx = r.r(-0.006, 0.006);
    k.bind = (p) => { const t = clamp((p[1] - L[1] - y + 0.005) / 0.010); return [['head', t], ['jaw', 1 - t]]; };
    k.sheet('con_flesh', (a, b) => { const q = Math.abs(b - 0.5) * 2, W = w * (0.22 + 0.78 * q * q); return add(L, [u + dx * b + (a - 0.5) * 2 * W, y + 0.005 - 0.010 * b, z - 0.0015]); }, 1, 10, { tint: (_, b) => blend(RAW, [0.42, 0.34, 0.27], Math.abs(b - 0.5) * 1.6) });
  }
  // Ojos: turbios, hundidos, con una pupila mínima que sí mira.
  for (const [q, s] of SIDES) {
    const c = add(L, [s * 0.031, 0.124, -0.060]), R = 0.0125; k.bind = () => [[`eye_${q}`, 1]];
    k.sheet('con_eye', (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI; return add(c, [Math.cos(a) * Math.sin(b) * R, Math.sin(a) * Math.sin(b) * R, -Math.cos(b) * R]); }, 20, 14, { tint: (u, v) => { const b = v * Math.PI; if (b < 0.13) return [0.01, 0.01, 0.012]; if (b < 0.46) return blend([0.50, 0.56, 0.55], [0.30, 0.38, 0.38], (b - 0.13) * 3); return blend([0.80, 0.78, 0.70], [0.55, 0.20, 0.16], smooth(0.9, 1.7, b) * (0.4 + vnoise(u * 40, v * 9))); } });
  }
}

// --- Papel ---------------------------------------------------------------------------
// Atlas de 4 × 8 billetes. La última fila tiene el agujero del ojo; la penúltima, los rotos.
const cell = (i) => [(i % 4) / 4 + 0.004, Math.floor(i / 4) / 8 + 0.004, 0.242, 0.117];
function buildPaper(k) {
  const L = HEAD, r = rng(1961), f = (p) => skull(H_(p)), W = 0.060, Hh = 0.031;
  const at = (az, y, w, h, o) => { const a = az * Math.PI / 180, n = [Math.sin(a), 0, -Math.cos(a)], c = add(L, [Math.sin(a) * 0.02, y, -Math.cos(a) * 0.05]), g = norm(add(n, [0, (y - 0.10) * 3.2, 0])); let q = add(c, mul(g, 0.16)); for (let i = 0; i < 40; i++) { const d = f(q); if (d < 0.0005) break; q = sub(q, mul(g, Math.min(d, 0.02))); } k.paste('con_ticket', f, q, g, [0, 1, 0], w, h, o); };
  k.bind = () => [['head', 1]];
  // Tres capas de billetes sobre el cráneo; dejan claros por donde asoma la carne.
  for (let i = 0; i < 74; i++) {
    const az = r.r(-118, 118), y = r.r(0.075, 0.232), eye = Math.abs(Math.abs(az) - 24) < 17 && Math.abs(y - 0.124) < 0.026, low = y < 0.088 && Math.abs(az) < 74;
    if (eye || low) continue;
    at(az, y, W * r.r(0.75, 1.05), Hh * r.r(0.85, 1.1), { rot: r.r(-34, 34), layer: 1 + i % 9, cell: cell(Math.floor(r() * 28)), lift: r() < 0.42 ? r.r(0.006, 0.020) : 0.002, curl: [r() < 0.5, r() < 0.5], tint: () => { const v = r.t ||= 0; return [1, 1, 1]; } });
  }
  // Los ojos miran por dos billetes picados, tensos sobre la cuenca.
  at(-25, 0.126, 0.064, 0.044, { rot: 7, layer: 11, cell: cell(28), nu: 14, nv: 10, deep: 0.004 }); at(25, 0.123, 0.064, 0.044, { rot: -5, layer: 12, cell: cell(29), nu: 14, nv: 10, deep: 0.004 });
  at(0, 0.158, 0.066, 0.030, { rot: -3, layer: 13, cell: cell(3), nu: 12 });
  // Los de la mandíbula se mueven con ella.
  k.bind = () => [['jaw', 1]];
  for (const [az, y, rot] of [[-46, 0.022, 24], [38, 0.018, -18], [-6, -0.004, 6], [60, 0.034, 40]]) at(az, y, W * 0.86, Hh * 0.9, { rot, layer: 3, cell: cell(Math.floor(r() * 28)), lift: 0.008, curl: [az > 0, false] });
  // El billete que le tapa la boca: con él parece educado. Va ladeado y por una comisura se le ven los dientes.
  k.bind = (p) => { const t = clamp((L[1] + 0.074 - p[1]) / 0.030); return [['flap1', 1 - t], ['flap2', t]]; };
  at(7, 0.047, 0.088, 0.058, { rot: -8, layer: 14, cell: cell(24), nu: 18, nv: 14, deep: 0.010, lift: 0.010, curl: [false, false], tint: () => [0.72, 0.70, 0.66] });
}

// Lengua: tira de billetes que sale de la garganta. Solo se ve con la boca abierta.
function buildTongue(k) {
  const L = HEAD;
  k.bind = (p) => { const t = clamp((L[2] - 0.052 - p[2]) / 0.055, 0, 4.999), i = Math.floor(t); return [[`tongue${i + 1}`, 1 - smooth(0.6, 1, t - i) * 0.5], [`tongue${Math.min(5, i + 2)}`, smooth(0.6, 1, t - i) * 0.5]]; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const w = 0.017 - 0.002 * j, dy = 0.0035 * (j - 1), dx = [0, 0.006, -0.007][j]; k.sheet('con_ticket', (u, v) => add(L, [dx + (u - 0.5) * 2 * w + 0.003 * Math.sin(i * 2 + v * 3 + j * 2), 0.040 + dy + 0.004 * Math.sin((i + v) * 2.4 + j) - 0.004 * Math.abs(u - 0.5), -0.052 - (i + v) * (0.055 - 0.007 * j)]), 4, 8, { uv: (u, v) => { const c = cell((i * 5 + j * 3) % 24); return [c[0] + v * c[2], c[1] + u * c[3]]; } }); }
}

// --- Pelo mojado y gorra ---------------------------------------------------------------
function buildCap(k) {
  const r = rng(404), L = HEAD, f = (p) => skull(H_(p)); k.bind = () => [['head', 1]];
  for (let i = 0; i < 92; i++) {
    const front = i < 26, az = front ? r.r(-74, 74) : (i % 2 ? 1 : -1) * r.r(74, 178), a = az * Math.PI / 180, y0 = 0.212 + r.r(-0.004, 0.010), len = front ? r.r(0.05, 0.165) : r.r(0.12, 0.25), w = r.r(0.0010, 0.0032), wob = r.r(0.002, 0.010), ph = r() * 6.28, drift = r.r(-0.13, 0.13);
    const path = []; for (let j = 0; j <= 14; j++) { const t = j / 14, b = a + drift * t * t, n = [Math.sin(b), 0, -Math.cos(b)], y = y0 - len * t; let q = add(add(L, [0, y, 0]), mul(n, 0.17)); for (let s = 0; s < 30; s++) { const d = f(q) - 0.0035 - 0.004 * t; if (d < 0.0004 || Math.hypot(q[0] - L[0], q[2] - L[2]) < 0.052) break; q = sub(q, mul(n, Math.min(d, 0.015))); } path.push(add(q, [Math.cos(b) * Math.sin(t * 7 + ph) * wob * t, 0, Math.sin(b) * Math.sin(t * 7 + ph) * wob * t])); }
    k.sheet('con_hair', (u, v) => { const s = Math.min(13.999, v * 14), j = Math.floor(s), p = path[j], q = path[j + 1], c = [0, 1, 2].map((e) => lerp(p[e], q[e], s - j)), W = w * (1 - 0.75 * v) * 2; return add(c, [Math.cos(a) * (u - 0.5) * W, 0, Math.sin(a) * (u - 0.5) * W]); }, 1, 14);
  }
  // Gorra calada, vencida hacia un lado y con el plato hundido por el agua.
  k.at(chain(T(L[0], L[1] + 0.203, L[2] + 0.012), RX(-5), RZ(5), S(0.94)), () => {
    const W = (u, y, R, dz = 0) => { const a = u * Math.PI * 2, n = 1 + 0.030 * (vnoise(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + y * 20) - 0.5); return [Math.cos(a) * R * n * 0.93, y, Math.sin(a) * R * n * 1.08 + dz]; };
    const prof = [[0.089, -0.008], [0.094, 0.0], [0.095, 0.030], [0.103, 0.040], [0.121, 0.054], [0.127, 0.062], [0.123, 0.070], [0.100, 0.070], [0.055, 0.070], [0.001, 0.070]];
    k.sheet('conductor', (u, v) => { const s = Math.min(prof.length - 1.001, v * (prof.length - 1)), j = Math.floor(s), t = s - j, R = lerp(prof[j][0], prof[j + 1][0], t), y = lerp(prof[j][1], prof[j + 1][1], t), a = u * Math.PI * 2, sag = smooth(0.10, 0.14, R) * (0.020 * Math.sin(a * 1 + 0.8) + 0.010 * Math.sin(a * 3)); return W(1 - u, y - sag - (R < 0.11 && y > 0.06 ? 0.006 * vnoise(Math.cos(a) * R * 40 + 9, Math.sin(a) * R * 40) : 0), R, 0.006); }, 40, 34);
    k.sheet('con_belt', (u, v) => W(1 - u, 0.004 + v * 0.026, 0.1022, 0.006), 40, 2);
    k.sheet('con_belt', (u, v) => { const a = (u - 0.5) * 2.3, R = 0.097 + v * 0.040 * Math.cos(a * 0.80) ** 0.7; return [Math.sin(a) * R * 0.94, 0.004 - v * 0.022 - 0.016 * a * a * v - 0.004 * v * v, 0.006 - Math.cos(a) * R * 1.08]; }, 22, 5);
    k.at(chain(T(0, 0.041, -0.117), RX(-62)), () => { k.lathe('con_button', 0, 0, 0, [[0.017, 0], [0.018, 0.003], [0.012, 0.006], [0.001, 0.007]], 16); for (let i = 0; i < 8; i++) k.box('con_button', Math.cos(i * 0.785) * 0.0145, 0.004, Math.sin(i * 0.785) * 0.0145, 0.006, 0.003, 0.006); });
  });
}

// --- Cuerpo -----------------------------------------------------------------------------
const drape = (p, a = 1) => a * (0.0085 * Math.sin(p[0] * 38 + 3.2 * Math.sin(p[1] * 7) + 7 * grain(p, 6)) * 0.5 + 0.016 * grain([p[0] * 1.5, p[1] * 0.35, p[2] * 1.5], 17) + 0.004 * grain(p, 60));
const torso = (p) => {
  let d = ball(p, [0, 1.69, 0.006], [0.172, 0.205, 0.108]);
  d = smin(d, ball(p, [0, 1.44, 0.0], [0.132, 0.20, 0.096]), 0.08); d = smin(d, ball(p, [0, 1.25, 0.0], [0.158, 0.15, 0.118]), 0.08);
  d = smin(d, ball(p, [0, 1.79, 0.070], [0.130, 0.125, 0.080]), 0.06);
  for (const s of [-1, 1]) d = smin(d, cone(p, [s * 0.02, 1.885, 0.018], [s * 0.196, 1.832, 0.014], 0.040, 0.054), 0.05);
  return Math.abs(d) < 0.05 ? d + drape(p) - 0.010 * smooth(0.05, 0, Math.abs(p[1] - 1.435)) * -1 : d;
};
// Delantera cruzada: el mismo cuerpo, un centímetro más fuera, con el canto a un lado.
const panel = (p) => { const edge = 0.075 + 0.006 * Math.sin(p[1] * 26) - 0.10 * smooth(1.62, 1.86, p[1]); return smax(smax(torso(p) - 0.010, p[0] - edge, 0.006), Math.max(p[2] + 0.01, p[1] - 1.83, 1.16 - p[1]), 0.008); };
const lapel = (s) => (p) => { const y = clamp((1.86 - p[1]) / 0.24), x = p[0] * s, inn = 0.018 + 0.030 * (1 - y), out = inn + 0.070 * Math.sin(clamp(y * 1.1) * 2.6) + 0.006; return smax(smax(torso(p) - 0.019, Math.max(inn - x, x - out), 0.005), Math.max(p[2], p[1] - 1.87, 1.62 - p[1]), 0.006); };
const wool = (p) => { const wet = smooth(1.5, 0.3, p[1]), salt = smooth(0.62, 0.70, vnoise(p[0] * 9 + 3, p[1] * 5 + p[2] * 7)) * 0.25; return blend([1, 1, 1], [0.62, 0.66, 0.70], wet * 0.6).map((v) => v + salt); };

const sleeve = (s) => (p) => {
  const x = p[0] * s, q = [x, p[1], p[2]]; let d = cone(q, [0.186, 1.822, 0.012], [0.220, 1.60, 0.016], 0.052, 0.053);
  d = smin(d, cone(q, [0.222, 1.60, 0.016], [0.228, 1.42, 0.018], 0.057, 0.050), 0.02); d = smin(d, cone(q, [0.228, 1.42, 0.018], [0.233, 1.035, 0.002], 0.052, 0.054), 0.025);
  if (Math.abs(d) < 0.04) { const e = smooth(0.16, 0, Math.abs(p[1] - 1.42)); d += drape(p, 0.8) + e * 0.007 * Math.sin(p[1] * 130 + p[2] * 40 + s) + 0.005 * smooth(1.12, 1.03, p[1]) * Math.sin(p[1] * 200); }
  d = smax(d, 1.030 - p[1] + 0.008 * Math.sin(Math.atan2(p[2], x - 0.233) * 5 + s), 0.004);
  return smax(d, -cone(q, [0.233, 1.13, 0.002], [0.233, 0.98, 0.0], 0.030, 0.043), 0.004);
};
const cuffBand = (s) => (p) => { const q = [p[0] * s, p[1], p[2]]; return smax(cone(q, [0.232, 1.12, 0.004], [0.233, 1.06, 0.002], 0.0585, 0.0585), Math.max(Math.abs(p[1] - 1.078) - 0.004, -cone(q, [0.232, 1.12, 0.004], [0.233, 1.06, 0.002], 0.050, 0.050)), 0.002); };

// Las falanges en una pose dada, para esculpir una mano ya cerrada.
const phalanges = (rot = {}) => { const G = forward(BONES, rot); return Object.fromEntries(BONES.map((b) => { const g = G[b.name], v = sub(b.tail, b.p); return [b.name, { p: [g[12], g[13], g[14]], tail: [0, 1, 2].map((i) => g[i] * v[0] + g[4 + i] * v[1] + g[8 + i] * v[2] + g[12 + i]) }]; })); };
function handShape(s, B = phalanges(), arm = 0.10) {
  const q = s < 0 ? 'l' : 'r', C = [s * 0.232, 1.00, 0];
  return (p) => {
    let d = cone(p, add(C, [0, arm, 0.002]), add(C, [0, 0.0, 0]), 0.024 + (arm - 0.1) * 0.03, 0.0205);
    d = smin(d, ball(p, add(C, [0, -0.058, 0.0]), [0.0150, 0.058, 0.043]), 0.018);
    for (const [f, z] of FINGERS) {
      d = smin(d, cone(p, add(C, [0, -0.030, z * 0.5]), B[`${q}_f${f}1`].p, 0.0085, 0.0098), 0.010);
      let e = 9; for (const [i, a, b] of [[1, 0.0086, 0.0074], [2, 0.0078, 0.0064], [3, 0.0066, 0.0046]]) { const h = B[`${q}_f${f}${i}`]; e = smin(e, cone(p, h.p, h.tail, a, b), 0.003); e = smin(e, ball(p, h.p, [a * 1.22, a * 1.15, a * 1.22]), 0.004); }
      d = smin(d, e, 0.005);
    }
    let t = 9; for (const [i, a, b] of [[1, 0.0125, 0.0092], [2, 0.0092, 0.0076], [3, 0.0076, 0.0052]]) { const h = B[`${q}_f0${i}`]; t = smin(t, cone(p, h.p, h.tail, a, b), 0.004); t = smin(t, ball(p, h.p, [a * 1.12, a * 1.12, a * 1.12]), 0.004); }
    d = smin(d, t, 0.014);
    // Tendones en el dorso y piel arrugada por el agua.
    if (Math.abs(d) < 0.008) d += 0.0016 * grain([p[0], p[1] * 2.2, p[2]], 110) + 0.0004 * Math.sin(p[1] * 900 + 6 * grain(p, 60)) * smooth(0.95, 0.80, p[1]);
    return d;
  };
}
function buildHand(k, q, s) {
  const names = [`fore_${q}`, `hand_${q}`, ...[0, 1, 2, 3, 4].flatMap((f) => [1, 2, 3].map((i) => `${q}_f${f}${i}`))]; k.bind = k.near(names, 0.0055);
  const tips = BONES.filter((b) => new RegExp(`^${q}_f\\d3$`).test(b.name)).map((b) => b.tail);
  k.sculpt('con_flesh', handShape(s), [s * 0.232 - 0.062, 0.700, -0.115], [s * 0.232 + 0.062, 1.085, 0.062], 0.0037, (p) => { const t = Math.min(...tips.map((e) => Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]))); return blend(blend(skin(p, 0.05), BRUISE, smooth(0.050, 0.010, t) * 0.8), [0.12, 0.10, 0.12], smooth(0.016, 0.002, t)); }, 0.014);
  // Uñas largas y negras.
  for (const b of BONES.filter((e) => new RegExp(`^${q}_f\\d3$`).test(e.name))) { k.bind = () => [[b.name, 1]]; const d = norm(sub(b.tail, b.p)), n = [s, 0, 0], side = norm([0, -d[2], d[1]]); k.sheet('con_flesh', (u, v) => { const a = (u - 0.5) * 2, w = 0.0044 * (1 - v * v * 0.75); return add(add(b.tail, mul(d, -0.008 + v * 0.021)), add(mul(side, a * w), mul(n, 0.0050 - a * a * 0.0018 - v * v * 0.0035))); }, 4, 5, { tint: () => NAIL }); }
}

// Los del vagón: antebrazos finos que se agarran al canto del abrigo desde dentro.
function buildGuests(k) {
  GUESTS.forEach(([x, y, turnZ, size], i) => {
    const pose = curl('l', [38, 30, 46, 26, 40][i], 4, 26), f = handShape(-1, phalanges(pose), 0.46);
    k.bind = (p) => { const t = smooth(-0.15, -0.23, p[2]); return [[`guest${i}a`, 1 - t], [`guest${i}b`, t]]; };
    k.at(chain(T(x, y, -0.20), RZ(turnZ), S(size), RX(90), T(0.232, -1.0, 0)), () => k.sculpt('con_flesh', f, [-0.30, 0.72, -0.12], [-0.13, 1.42, 0.07], 0.0076, (p) => blend(skin([p[0] + i, p[1], p[2]], 0.35), [0.13, 0.12, 0.13], smooth(0.87, 0.76, p[1]) * 0.8 + smooth(1.12, 1.3, p[1])), 0.016));
  });
}

function buildLegs(k) {
  for (const [q, s] of SIDES) {
    k.bind = k.near([`thigh_${q}`, `shin_${q}`], 0.03);
    k.sculpt('conductor', (p) => { const e = [p[0] * s, p[1], p[2]]; let d = cone(e, [0.085, 1.22, 0.0], [0.092, 0.66, -0.004], 0.080, 0.056); d = smin(d, cone(e, [0.092, 0.66, -0.004], [0.092, 0.24, 0.008], 0.054, 0.048), 0.02); if (Math.abs(d) < 0.03) d += drape(p, 0.7) + 0.004 * Math.sin(p[1] * 110) * smooth(0.5, 0.25, p[1]); return smax(d, 0.255 + 0.045 * vnoise(Math.atan2(p[2], e[0] - 0.092) * 2.4 + 9, 1 + s) - p[1], 0.004); }, [s * 0.09 - 0.12, 0.22, -0.12], [s * 0.09 + 0.12, 1.30, 0.12], 0.0125, wool, 0.04);
    k.bind = k.near([`shin_${q}`, `foot_${q}`], 0.014);
    k.sculpt('con_flesh', (p) => { const e = [p[0] * s, p[1], p[2]]; let d = cone(e, [0.092, 0.42, 0.006], [0.092, 0.10, 0.014], 0.036, 0.024); d = smin(d, ball(e, [0.092, 0.034, 0.030], [0.027, 0.032, 0.034]), 0.02); d = smin(d, cone(e, [0.092, 0.075, 0.0], [0.098, 0.022, -0.120], 0.026, 0.019), 0.025); for (let i = 0; i < 5; i++) { const x = 0.072 + i * 0.0135; d = smin(d, cone(e, [x, 0.020, -0.118], [x + (i - 1) * 0.004, 0.011, -0.172 + i * 0.011], 0.0105, i ? 0.0068 : 0.0095), 0.006); } if (Math.abs(d) < 0.01) d += 0.0020 * grain(p, 90); return smax(d, 0.002 - p[1], 0.003); }, [s * 0.092 - 0.058, -0.004, -0.196], [s * 0.092 + 0.058, 0.40, 0.076], 0.0056, (p) => blend(skin(p, 0.15), [0.10, 0.10, 0.09], smooth(0.05, 0.0, p[1]) * 0.8), 0.02);
  }
}

// Faldón del abrigo: abierto por delante, empapado, con el bajo roto y algas.
const slit = 0.16, turn = (u) => -Math.PI / 2 + slit * 0.35 + u * (Math.PI * 2 - slit * 0.7);
const coat = (u, v) => {
  const a = turn(u), y = 1.385 - v * 1.20, open = smooth(0.0, 0.10, u) * smooth(1.0, 0.90, u), g = clamp(v), R = skirtR(y) + 0.006, fold = 1 + g * (0.075 * Math.sin(a * 7 + 1.7 * Math.sin(a * 2 + 1)) + 0.040 * Math.sin(a * 15 + v * 3) + 0.10 * (vnoise(a * 2.2 + 11, v * 2.5) - 0.5)), away = (1 - open) * g * 0.05;
  return [Math.cos(a) * R * fold + Math.sign(Math.cos(a) || 1) * away, y, Math.sin(a) * R * 0.86 * fold + (1 - open) * 0.012 * (u < 0.5 ? -1 : 0)];
};
const skirtBind = (p) => {
  const a = (Math.atan2(p[2] / 0.86, p[0]) + Math.PI / 2 + Math.PI * 4) % (Math.PI * 2), s = clamp(a / (Math.PI * 2) * SKIRTS - 0.5, 0, SKIRTS - 1), i = Math.floor(s), f = smooth(0, 1, s - i), y = p[1]; // cada lado de la abertura sigue solo a su cadena: así se abre
  const seg = y > 1.30 ? [['hips', 1]] : y > 0.94 ? [['hips', smooth(1.10, 1.30, y)], ['a', 1 - smooth(1.10, 1.30, y)], ['b', smooth(1.02, 0.86, y) * 0.5]] : y > 0.58 ? [['a', smooth(0.86, 1.02, y) * 0.5], ['b', 1], ['c', smooth(0.66, 0.50, y) * 0.5]] : [['b', smooth(0.50, 0.66, y) * 0.5], ['c', 1]];
  return seg.flatMap(([n, w]) => (n === 'hips' ? [['hips', w]] : [[`skirt${(i + SKIRTS) % SKIRTS}${n}`, w * (1 - f)], [`skirt${(i + 1) % SKIRTS}${n}`, w * f]]));
};
function buildCoat(k) {
  const r = rng(17); k.bind = skirtBind;
  k.sheet('conductor', (u, v) => coat(1 - u, v), 96, 34, { tint: (u, v, p) => wool(p), keep: (u, v) => { const h = 0.80 + 0.17 * vnoise(u * 26, 4) + 0.10 * (vnoise(u * 90, 9) - 0.5); return v < h && !(v > 0.45 && vnoise(u * 38 + 3, v * 16) > 0.93); } });
  // Hilachas, algas y billetes que cuelgan del bajo.
  for (let i = 0; i < 64; i++) { const u = r(), v0 = r.r(0.74, 0.90), L = r.r(0.05, 0.22), c = coat(u, v0), w = r.r(0.0015, 0.008), weed = i % 4 === 0, sw = r.r(-0.03, 0.03); k.bind = (p) => skirtBind([c[0], p[1], c[2]]); k.sheet(weed ? 'con_weed' : 'conductor', (a, b) => add(c, [(a - 0.5) * 2 * w * (1 - b * 0.6) * (weed ? 1.8 + Math.sin(b * 16) * 0.5 : 1) + sw * b * b, -L * b, 0.006 * Math.sin(b * 5 + i)]), 1, 8, {}); }
  // Ristras de billetes prendidas al cinturón, desiguales y retorcidas.
  for (let i = 0; i < 8; i++) { const a = -2.85 + i * 0.42 + r.r(-0.16, 0.16) + (i > 3 ? 0.25 : -0.05), y0 = 1.375 - r.r(0, 0.03), L = r.r(0.07, 0.46), R = skirtR(1.2) + 0.032, w = r.r(0.010, 0.017), tw = r.r(-1.3, 1.3), sw = r.r(-0.05, 0.05); k.bind = (p) => skirtBind([Math.cos(a) * R, p[1], Math.sin(a) * R * 0.86]); k.sheet('con_ticket', (u, v) => { const b = a + tw * v * v * 0.6, e = (u - 0.5) * 2 * w * (1 - 0.25 * v); return [Math.cos(a) * R * (1 + v * L * 0.62) - e * Math.sin(b) + sw * v * v, y0 - v * L, Math.sin(a) * R * 0.92 * (1 + v * L * 0.62) + e * Math.cos(b) + 0.010 * Math.sin(v * 8 + i)]; }, 2, 14, { uv: (u, v) => { const c = cell((i * 7) % 24), t = (v * L / 0.06) % 1; return [c[0] + t * c[2], c[1] + u * c[3]]; }, tint: () => [1, 1, 1].map((q) => q * (0.26 + 0.22 * ((i * 5) % 7) / 6)) }); }
}
function buildBody(k) {
  const spine = ['hips', 'spine1', 'spine2', 'chest', 'neck1'];
  k.bind = k.near(spine, 0.05); k.sculpt('conductor', torso, [-0.29, 1.12, -0.17], [0.29, 1.98, 0.20], 0.0125, wool, 0.05); k.sculpt('conductor', panel, [-0.24, 1.14, -0.19], [0.14, 1.88, 0.02], 0.0095, wool, 0.03);
  for (const s of [-1, 1]) k.sculpt('conductor', lapel(s), [s < 0 ? -0.17 : -0.02, 1.60, -0.18], [s < 0 ? 0.02 : 0.17, 1.90, 0.02], 0.0055, (p) => wool(p).map((v) => v * 1.12), 0.02);
  const front = (x, y, o) => { let z = -0.24; for (let i = 0; i < 60; i++) { const d = panel([x, y, z]); if (d < 0.0005) break; z += Math.min(d, 0.02); } return z - o; };
  for (const x of [-0.052, 0.050]) for (let i = 0; i < 5; i++) { const y = 1.60 - i * 0.083 - (x > 0 ? 0.004 : 0), z = front(x, y, 0.004); if (x > 0 && i === 3) { k.tube('con_hair', [[x, y, z + 0.004], [x + 0.004, y - 0.02, z - 0.004], [x + 0.001, y - 0.05, z]], 0.0008, 4); continue; } k.at(chain(T(x, y, z), RX(-90)), () => k.lathe('con_button', 0, 0, 0, [[0.0125, 0], [0.0135, 0.003], [0.009, 0.0065], [0.001, 0.0075]], 14)); }
  // Cinturón flojo, correa y cartera de billetes hinchada por el agua.
  k.sculpt('con_belt', (p) => smax(torso(p) - 0.016, Math.abs(p[1] - 1.415 - 0.02 * p[0]) - 0.019, 0.003), [-0.20, 1.37, -0.17], [0.20, 1.46, 0.17], 0.0075, () => [1, 1, 1], 0.02); { const z = front(0.0, 1.415, 0.012); k.bbox('con_button', 0, 1.415, z, 0.058, 0.048, 0.008, 0.003); k.box('con_belt', 0, 1.415, z - 0.003, 0.036, 0.028, 0.006); }
  k.sculpt('con_belt', (p) => { const t = clamp((p[1] - 1.24) / 0.62), x = lerp(-0.175, 0.13, t); return smax(torso(p) - 0.0185, Math.abs(p[0] - x) * 0.90 - 0.012, 0.003); }, [-0.24, 1.24, -0.19], [0.19, 1.90, 0.20], 0.0075, () => [1, 1, 1], 0.02);
  k.bind = () => [['hips', 1]]; k.sculpt('con_belt', (p) => { const q = [Math.abs(p[0] + 0.232) - 0.034, Math.abs(p[1] - 1.17) - 0.082, Math.abs(p[2] - 0.0) - 0.105], o = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - 0.016; return Math.abs(o) < 0.02 ? o + 0.008 * grain(p, 24) - 0.010 * smooth(0.08, 0, Math.hypot(p[1] - 1.15, p[2])) : o; }, [-0.31, 1.05, -0.15], [-0.16, 1.30, 0.15], 0.012, (p) => [1, 1, 1].map((v) => v * (0.8 + 0.5 * vnoise(p[1] * 40, p[2] * 40))), 0.02);
  const r = rng(9); for (let i = 0; i < 9; i++) { const z = -0.085 + i * 0.020, h = r.r(0.02, 0.055); k.sheet('con_ticket', (u, v) => [-0.232 + (u - 0.5) * 0.05 + 0.008 * v * Math.sin(i), 1.255 + v * h, z + (u - 0.5) * 0.012 + v * 0.012 * Math.cos(i * 2)], 3, 3, { uv: (u, v) => { const c = cell(i * 3 % 24); return [c[0] + u * c[2], c[1] + v * c[3]]; } }); }
  // Cadena del reloj, en el lado del corazón.
  { const link = []; for (let i = 0; i <= 16; i++) { const t = i / 16, x = 0.052 + t * 0.075, y = 1.52 - 0.035 * Math.sin(t * Math.PI); link.push([x, y, front(Math.min(x, 0.07), y, 0.004) + Math.max(0, x - 0.07) * 0.6]); } k.bind = k.near(spine, 0.05); k.tube('con_button', link, 0.0022, 5); }
  // Cuello: piel tensa, nuez y tendones, dentro de un cuello de abrigo levantado y deformado.
  k.bind = k.near(['chest', 'neck1', 'neck2', 'head'], 0.022);
  k.sculpt('con_flesh', (p) => { let d = cone(p, [0, 1.84, 0.024], [0, 2.095, 0.026], 0.037, 0.027); for (const s of [-1, 1]) { d = smin(d, cone(p, [s * 0.008, 1.86, -0.016], [s * 0.040, 2.085, 0.008], 0.0085, 0.0068), 0.005); d = smin(d, cone(p, [s * 0.030, 1.85, 0.030], [s * 0.030, 2.11, 0.030], 0.010, 0.010), 0.008); }; d = smin(d, ball(p, [0, 1.990, -0.026], [0.012, 0.018, 0.016]), 0.010); return Math.abs(d) < 0.012 ? d + 0.0022 * grain(p, 80) + 0.0006 * Math.sin(p[1] * 210 + 14 * grain(p, 26)) : d; }, [-0.075, 1.82, -0.062], [0.075, 2.135, 0.085], 0.0040, (p) => blend(skin(p, 0.30), [0.17, 0.15, 0.15], smooth(2.05, 1.88, p[1]) * 0.8), 0.03);
  k.bind = k.near(['chest', 'neck1'], 0.03);
  k.sheet('conductor', (u, v) => { const a = -Math.PI / 2 + 0.42 + u * (Math.PI * 2 - 0.84), y = 1.862 + v * 0.098 + 0.012 * Math.sin(a * 2 + 1) * v, R = 0.076 + v * 0.026 + 0.006 * vnoise(a * 3, v * 3); return [Math.cos(a) * R, y - 0.030 * smooth(0.25, 0, Math.min(u, 1 - u)) * v, 0.022 + Math.sin(a) * R * 0.92]; }, 40, 6, { tint: (u, v, p) => wool(p).map((x) => x * 1.1) });
  // Esclavina corta y rota sobre los hombros.
  k.bind = (p) => { const s = p[0] < 0 ? 'l' : 'r', t = smooth(0.10, 0.24, Math.abs(p[0])), d = smooth(1.84, 1.62, p[1]); return [['chest', 1 - t * 0.72], [`clav_${s}`, t * 0.42 * (1 - d * 0.4)], [`arm_${s}`, t * (0.30 + 0.12 * d)]]; };
  k.sheet('conductor', (u, v) => { const a = -Math.PI / 2 + 0.30 + (1 - u) * (Math.PI * 2 - 0.60), c = Math.cos(a), s = Math.sin(a), e = smooth(0, 1, v), rx = lerp(0.084, 0.292, Math.sin(Math.min(1, v * 1.25) * Math.PI / 2)), rz = lerp(0.084, 0.182, Math.sin(Math.min(1, v * 1.3) * Math.PI / 2)), f = 1 + 0.050 * e * Math.sin(a * 9 + 2 * Math.sin(a * 2)) + 0.035 * e * (vnoise(a * 3, v * 3) - 0.5); return [c * rx * f, 1.898 - 0.075 * v - 0.235 * v * v, 0.024 + s * rz * f]; }, 84, 14, { tint: (u, v, p) => wool(p), keep: (u, v) => v < 0.80 + 0.20 * vnoise(u * 34, 2) });
  for (const [q, s] of SIDES) { k.bind = k.near([`clav_${q}`, `arm_${q}`, `fore_${q}`], 0.032); k.sculpt('conductor', sleeve(s), [s * 0.226 - 0.11, 1.01, -0.10], [s * 0.226 + 0.11, 1.93, 0.13], 0.0095, wool, 0.035); k.bind = () => [[`fore_${q}`, 1]]; k.sculpt('con_button', cuffBand(s), [s * 0.232 - 0.07, 1.066, -0.07], [s * 0.232 + 0.07, 1.090, 0.075], 0.0040, () => [1, 1, 1], 0.01); buildHand(k, q, s); }
}

function buildTools(k, lamp) {
  if (lamp) { k.bind = () => [['lamp', 1]]; k.at(T(-0.232, 0.885, -0.004), () => {
    k.tube('steel_dark', [[0, 0, -0.040], [0, 0.006, -0.02], [0, 0.008, 0], [0, 0.006, 0.02], [0, 0, 0.040], [0, -0.050, 0.046], [0, -0.075, 0.040]], 0.0042, 6); k.tube('steel_dark', [[0, 0, -0.040], [0, -0.050, -0.046], [0, -0.075, -0.040]], 0.0042, 6);
    k.lathe('steel_dark', 0, -0.108, 0, [[0.052, 0], [0.056, 0.008], [0.038, 0.030], [0.018, 0.040], [0.020, 0.052], [0.001, 0.055]], 16); k.lathe('con_light', 0, -0.232, 0, [[0.036, 0], [0.047, 0.035], [0.047, 0.085], [0.036, 0.124]], 18); k.lathe('steel_dark', 0, -0.262, 0, [[0.001, 0], [0.058, 0], [0.058, 0.010], [0.046, 0.030], [0.001, 0.031]], 16);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472; k.tube('steel_dark', [[Math.cos(a) * 0.044, -0.232, Math.sin(a) * 0.044], [Math.cos(a) * 0.056, -0.170, Math.sin(a) * 0.056], [Math.cos(a) * 0.044, -0.106, Math.sin(a) * 0.044]], 0.0026, 5); } }); return; }
  k.bind = () => [['punch', 1]];
  k.at(chain(T(0.222, 0.905, -0.004), RY(90)), () => { for (const e of [-1, 1]) k.tube('con_button', [[e * 0.030, 0.075, 0], [e * 0.024, 0.02, 0], [e * 0.006, -0.018, 0], [-e * 0.010, -0.062, 0], [-e * 0.007, -0.085, 0]], 0.0062, 7); k.cyl('steel', 0, -0.022, -0.008, 0.011, 0.011, 0.014, 12); k.bbox('con_button', 0, -0.096, 0, 0.034, 0.028, 0.016, 0.003); k.box('dark', 0, -0.098, 0, 0.022, 0.006, 0.018); });
}

// Mallas del modelo. El farol va aparte para poder quitárselo.
export function buildConductor() {
  const body = new Rig(BONES), lamp = new Rig(BONES), tongue = new Rig(BONES);
  buildHead(body); buildPaper(body); buildCap(body); buildBody(body); buildCoat(body); buildLegs(body); buildTools(body, false); buildTools(lamp, true); buildTongue(tongue); buildGuests(body);
  return [{ name: 'body', geo: body }, { name: 'lamp_mesh', geo: lamp }, { name: 'tongue_mesh', geo: tongue }];
}

// --- Poses ------------------------------------------------------------------------------
// Giros en grados. X positivo levanta hacia delante una extremidad y echa atrás el tronco; en la cabeza, sube la cara.
// Los brazos se escriben respecto a la vertical: aquí se les descuenta la inclinación del tronco.
const mirror = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => { const n = k.replace(/_l$/, '_#').replace(/_r$/, '_l').replace(/_#$/, '_r').replace(/^l_/, '#_').replace(/^r_/, 'l_').replace(/^#_/, 'r_'); return [n, Array.isArray(v) ? [v[0], -v[1], -v[2]] : v]; }));
const curl = (q, a, spread = 0, thumb = a * 0.5) => { const s = q === 'l' ? 1 : -1, o = {}; for (let f = 1; f <= 4; f++) { const e = a * (1 + (f - 2.5) * 0.07); o[`${q}_f${f}1`] = [(2.4 - f) * spread, 0, s * e * 0.75]; o[`${q}_f${f}2`] = [0, 0, s * e]; o[`${q}_f${f}3`] = [0, 0, s * e * 0.75]; } o[`${q}_f01`] = [spread * 0.8, 0, s * thumb * 0.5]; o[`${q}_f02`] = [0, 0, s * thumb * 0.6]; o[`${q}_f03`] = [0, 0, s * thumb * 0.6]; return o; };
const HOLD = { ...curl('l', 62, 0, 40), ...curl('r', 46, 1, 30) };
const STOOP = { spine1: [-8, 0, 1], spine2: [-14, 0, 2], chest: [-19, 0, 3], neck1: [-30, 0, 2], neck2: [6, 0, 2], head: [50, 0, 6] };
const REST = { ...HOLD, ...STOOP, clav_l: [0, 0, 6], clav_r: [0, 0, -6], arm_l: [6, 0, -5], arm_r: [-4, 0, 5], fore_l: [24, 0, 0], fore_r: [16, 0, 0], hand_l: [4, 0, 0], hand_r: [10, 0, 0], thigh_l: [8, 0, -2], shin_l: [-16, 0, 0], foot_l: [8, 0, 0], thigh_r: [2, 0, 3], shin_r: [-12, 0, 0], foot_r: [10, 0, 0] };
const P = (o) => ({ ...REST, ...o });
const STEP = [
  P({ thigh_l: [23, 0, -2], shin_l: [-6, 0, 0], foot_l: [4, 0, 0], thigh_r: [-20, 0, 2], shin_r: [-16, 0, 0], foot_r: [-14, 0, 0], hips: [0, 5, 2], chest: [-15, -7, -2], arm_r: [12, 0, 5], fore_r: [20, 0, 0] }),
  P({ thigh_l: [5, 0, -2], shin_l: [-9, 0, 0], foot_l: [5, 0, 0], thigh_r: [10, 0, 3], shin_r: [-38, 0, 0], foot_r: [-26, 0, 0], hips: [0, 0, 4], chest: [-16, 0, -4], arm_r: [3, 0, 6] }),
  P({ thigh_l: [-19, 0, -2], shin_l: [-15, 0, 0], foot_l: [-10, 0, 0], thigh_r: [18, 0, 3], shin_r: [-10, 0, 0], foot_r: [-6, 0, 0], hips: [0, -5, -2], chest: [-13, 7, 3], arm_r: [-16, 0, 5], fore_r: [10, 0, 0] }),
  P({ thigh_l: [16, 0, -2], shin_l: [-44, 0, 0], foot_l: [4, 0, 0], thigh_r: [2, 0, 3], shin_r: [-10, 0, 0], foot_r: [8, 0, 0], hips: [0, 0, -5], chest: [-18, 0, 6], arm_r: [-6, 0, 6] }),
];
const CLAW = { ...curl('l', 20, 9, 8), ...curl('r', 20, 9, 8) };
const LUNGE = { ...CLAW, spine1: [-16, 0, 0], spine2: [-18, 0, 0], chest: [-18, 0, 0], neck1: [-16, 0, 0], neck2: [18, 0, 0], head: [46, 0, 0], clav_l: [14, 0, 4], clav_r: [14, 0, -4], arm_l: [43, 13, -13], arm_r: [20, 62, 100], fore_l: [77, -63, -1], fore_r: [77, 0, -4], hand_l: [-28, -35, -14], hand_r: [-8, 50, -6], jaw: [-34, 0, 0], flap1: [58, 0, 14], flap2: [40, 0, 0], reach: 0.8, move: { neck2: [0, 0.030, -0.010], head: [0, 0.035, -0.010], jaw: [0, -0.012, 0] } };
const RUN = [
  { ...LUNGE, thigh_l: [44, 0, -2], shin_l: [-22, 0, 0], foot_l: [0, 0, 0], thigh_r: [-30, 0, 2], shin_r: [-26, 0, 0], foot_r: [-24, 0, 0], hips: [0, 9, 3] }, { ...LUNGE, thigh_l: [12, 0, -2], shin_l: [-28, 0, 0], foot_l: [14, 0, 0], thigh_r: [16, 0, 2], shin_r: [-78, 0, 0], foot_r: [-20, 0, 0], fore_l: [66, -58, -1], fore_r: [84, 0, -4] },
  { ...LUNGE, thigh_l: [-28, 0, -2], shin_l: [-26, 0, 0], foot_l: [-22, 0, 0], thigh_r: [42, 0, 2], shin_r: [-20, 0, 0], foot_r: [0, 0, 0], hips: [0, -9, -3], fore_l: [56, -60, -1], fore_r: [92, 0, -4] }, { ...LUNGE, thigh_l: [16, 0, -2], shin_l: [-80, 0, 0], foot_l: [-18, 0, 0], thigh_r: [12, 0, 2], shin_r: [-28, 0, 0], foot_r: [14, 0, 0] },
];
const RAW_POSES = {
  idle: REST,
  walk0: STEP[0], walk1: STEP[1], walk2: STEP[2], walk3: STEP[3], run0: RUN[0], run1: RUN[1], run2: RUN[2], run3: RUN[3],
  // Escucha: congelado, con la oreja hacia el ruido y los dedos abiertos.
  listen: P({ ...curl('r', 10, 12, 0), spine2: [-9, -6, 3], chest: [-12, -14, 8], neck1: [-14, -10, 10], neck2: [6, -8, 14], head: [20, -22, 22], arm_r: [40, 4, -43], fore_r: [124, -39, 1], hand_r: [40, 33, -24] }),
  // Sospecha: se endereza del todo y el cuello sigue subiendo.
  rise: P({ ...curl('r', 14, 7, 0), spine1: [0, 0, 0], spine2: [1, 0, 0], chest: [2, 0, 0], neck1: [-6, 0, 0], neck2: [-2, 0, 0], head: [-8, 0, 16], clav_l: [0, 0, 12], clav_r: [0, 0, -12], arm_r: [4, 0, 12], fore_r: [8, 0, 0], thigh_l: [2, 0, -2], shin_l: [-3, 0, 0], foot_l: [1, 0, 0], thigh_r: [-1, 0, 3], shin_r: [-3, 0, 0], foot_r: [4, 0, 0], move: { neck2: [0, 0.05, 0], head: [0, 0.06, 0] } }),
  // Se asoma: dobla el tronco hasta meter la cabeza de lado en el escondite.
  peer: P({ ...CLAW, spine1: [-20, -6, -10], spine2: [-22, -8, -14], chest: [-22, -8, -16], neck1: [-18, -10, -22], neck2: [4, -6, -22], head: [44, 0, -34], arm_l: [16, 0, -16], arm_r: [82, 0, 22], fore_r: [26, 0, 0], hand_r: [26, 0, 0], thigh_l: [30, 0, -4], shin_l: [-46, 0, 0], foot_l: [16, 0, 0], thigh_r: [22, 0, 8], shin_r: [-40, 0, 0], foot_r: [18, 0, 0], jaw: [-9, 0, 0] }),
  salute: P({ ...curl('r', 3, 0, 4), spine1: [0, 0, 0], spine2: [2, 0, 0], chest: [5, 0, 0], neck1: [-4, 0, 0], neck2: [0, 0, 0], head: [0, 0, 0], arm_r: [109, -56, 0], fore_r: [131, 19, -5], hand_r: [-12, 1, -24], arm_l: [0, 0, -3], fore_l: [6, 0, 0], thigh_l: [0, 0, -1], shin_l: [-1, 0, 0], foot_l: [1, 0, 0], thigh_r: [0, 0, 1], shin_r: [-1, 0, 0], foot_r: [1, 0, 0] }),
  // «Su billete, por favor»: mano tendida con la palma hacia arriba.
  offer: P({ ...curl('r', 12, 5, 2), spine2: [-14, 0, 0], chest: [-18, 6, 0], head: [36, 0, 12], arm_r: [-2, 4, -32], fore_r: [99, -31, 0], hand_r: [-41, -50, -11] }),
  // Reverencia: el cuerpo se inclina y la cara no deja de mirarte.
  bow: P({ spine1: [-22, 0, 0], spine2: [-24, 0, 0], chest: [-20, 0, 0], neck1: [2, 0, 0], neck2: [22, 0, 0], head: [52, 0, 0], arm_l: [4, 0, -4], arm_r: [3, -39, -7], fore_r: [142, 76, -2], hand_r: [-24, -21, -17] }),
  watch: P({ ...curl('r', 58, 0, 50), chest: [-16, -4, 0], neck1: [-24, 0, 0], head: [6, 8, 6], arm_r: [-19, -34, -6], fore_r: [136, 46, -5], hand_r: [-47, -50, -25] }),
  // Se recompone: tira del faldón con las dos manos y endereza el cuello.
  tidy: P({ ...curl('l', 50, 2, 30), ...curl('r', 52, 2, 30), spine1: [-2, 0, 0], spine2: [-4, 0, 0], chest: [-5, 0, 0], neck1: [-10, 0, 0], neck2: [0, 0, 0], head: [16, 0, -14], clav_l: [0, 0, 10], clav_r: [0, 0, -10], arm_l: [-10, 0, -6], arm_r: [-16, 22, 12], fore_l: [34, 0, 0], fore_r: [66, 30, 0], hand_r: [-20, 0, 10], thigh_l: [3, 0, -2], shin_l: [-5, 0, 0], foot_l: [2, 0, 0], thigh_r: [1, 0, 3], shin_r: [-5, 0, 0], foot_r: [4, 0, 0] }),
  sit: P({ hips: [0, 0, 0], thigh_l: [84, 0, -4], shin_l: [-86, 0, 0], foot_l: [2, 0, 0], thigh_r: [84, 0, 5], shin_r: [-84, 0, 0], foot_r: [0, 0, 0], spine1: [-2, 0, 0], spine2: [-6, 0, 0], chest: [-10, 0, 0], neck1: [-16, 0, 0], head: [16, 0, 0], arm_l: [16, 0, -4], arm_r: [18, 0, 4], fore_l: [58, 0, 0], fore_r: [60, 0, 0], hand_l: [-14, 0, 0], hand_r: [-14, 0, 0], move: { hips: [0, -0.70, 0] } }),
  // Arrodillado a la mesa baja, como quien espera la cena.
  seiza: P({ thigh_l: [96, 0, -5], shin_l: [-172, 0, 0], foot_l: [-60, 0, 0], thigh_r: [96, 0, 6], shin_r: [-172, 0, 0], foot_r: [-60, 0, 0], spine1: [-3, 0, 0], spine2: [-8, 0, 0], chest: [-12, 0, 0], neck1: [-20, 0, 0], head: [20, 0, 0], arm_l: [22, 0, -4], arm_r: [22, 0, 4], fore_l: [50, 0, 0], fore_r: [50, 0, 0], move: { hips: [0, -1.02, 0] } }),
  // Agachado para pasar por una puerta de casa.
  door: P({ spine1: [-26, 0, 0], spine2: [-24, 0, 0], chest: [-16, 0, 0], neck1: [-10, 0, 0], neck2: [16, 0, 0], head: [44, 0, 0], ...curl('r', 34, 6, 10), arm_r: [79, 48, -61], fore_r: [113, -19, -4], hand_r: [-52, 48, 4], thigh_l: [26, 0, -2], shin_l: [-38, 0, 0], foot_l: [12, 0, 0], thigh_r: [4, 0, 3], shin_r: [-34, 0, 0], foot_r: [2, 0, 0] }),
  // Captura: primero abre los brazos, luego te sostiene delante de la cara.
  grab: { ...REST, ...LUNGE, reach: 0.3, arm_l: [28, 15, -82], arm_r: [23, -27, 40], fore_l: [99, -27, -4], fore_r: [100, -10, -5], jaw: [0, 0, 0], flap1: [0, 0, 0], flap2: [0, 0, 0], hand_l: [26, 42, -24], hand_r: [6, -25, -2], move: { neck2: [0, 0.03, -0.01], head: [0, 0.03, -0.01] } },
  hold: { ...REST, ...LUNGE, reach: 1, spine1: [-10, 0, 0], spine2: [-12, 0, 0], chest: [-12, 0, 0], neck1: [-20, 0, 0], neck2: [4, 0, 0], head: [38, 0, 14], arm_l: [52, -31, -25], arm_r: [22, -58, -86], fore_l: [87, -4, 1], fore_r: [87, 20, 3], hand_l: [-55, 3, -9], hand_r: [-35, 42, -22], ...curl('l', 34, 8, 20), ...curl('r', 34, 8, 20), jaw: [-46, 0, 0], move: { neck2: [0, 0.045, -0.02], head: [0, 0.05, -0.02], jaw: [0, -0.020, 0] } },
};
// Extremidad de dos huesos: gira los dos para que la punta llegue a target con la articulación hacia pole, y deja el tercero (mano o pie) mirando como end.
// Los giros van respecto al modelo, así que se escriben donde tiene que estar cada cosa y no con ángulos.
const row = (M, v) => [0, 1, 2].map((i) => M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2]), back = (M, v) => [0, 1, 2].map((i) => M[i * 4] * v[0] + M[i * 4 + 1] * v[1] + M[i * 4 + 2] * v[2]);
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Columnas de un giro (ejes X, Y y Z) a grados en orden YXZ.
const eulerOf = (X, Y, Z) => [-Math.asin(clamp(Z[1], -1, 1)), Math.atan2(Z[0], Z[2]), Math.atan2(X[1], Y[1])].map((v) => v * 180 / Math.PI);
// Giro del modelo que lleva la dirección de reposo de un hueso a la suya, con su eje X lo más cerca posible de hinge.
const aimed = (rest, now, hinge) => { const f = (d, h) => { const y = norm(d), z = norm(cross3(h, y)); return [cross3(y, z), y, z]; }, r = f(rest, [1, 0, 0]), n = f(now, hinge); return [0, 1, 2].map((c) => [0, 1, 2].map((k) => n[0][k] * r[0][c] + n[1][k] * r[1][c] + n[2][k] * r[2][c])); };
function reachFor(rot, move, [upper, lower, tip], target, pole, end = null, knee = false) {
  const B = Object.fromEntries(BONES.map((b) => [b.name, b])), G = forward(BONES, rot, move), a = G[upper].slice(12, 15), L1 = Math.hypot(...sub(B[lower].p, B[upper].p)), L2 = Math.hypot(...sub(B[tip].p, B[lower].p));
  const line = sub(target, a), dist = clamp(Math.hypot(...line), Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.004), dir = norm(line), along = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), side = norm(sub(pole, mul(dir, dot3(pole, dir))));
  const mid = add(a, add(mul(dir, along), mul(side, Math.sqrt(Math.max(0, L1 * L1 - along * along))))), tipAt = add(a, mul(dir, dist)), hinge = mul(norm(cross3(sub(mid, a), sub(tipAt, mid))), knee ? -1 : 1);
  const put = (bone, W) => { const P = G[B[bone].parent]; rot[bone] = eulerOf(...W.map((c) => back(P, c))); const g = forward(BONES, rot, move); Object.assign(G, g); };
  put(upper, aimed(sub(B[lower].p, B[upper].p), sub(mid, a), hinge)); put(lower, aimed(sub(B[tip].p, B[lower].p), sub(tipAt, mid), hinge));
  if (end) { const q = forward([{ name: 'e', parent: null, p: [0, 0, 0] }], { e: end }).e; put(tip, [0, 4, 8].map((i) => q.slice(i, i + 3))); }
  return row(G[tip], [0, 0, 0]);
}
// La carrera baja: las dos piernas y el brazo derecho hacen de patas, el izquierdo lleva el farol por delante y los pasajeros corren debajo.
// Ocho poses por zancada. Cada pata pisa desde su fase hasta STANCE después, y en ese tramo su apoyo va hacia atrás a la velocidad del suelo.
export const BEAST_KEYS = 8, BEAST_STRIDE_M = 2.5; const STANCE = 0.34;
function beast(i) {
  const f = i / BEAST_KEYS, w = (o) => Math.sin((f + o) * Math.PI * 2), rot = { ...curl('r', 14, 15, 6), ...curl('l', 62, 0, 40) }, move = {};
  // El lomo se encoge al recoger las patas y se estira al lanzar el brazo.
  const bend = w(0.18); Object.assign(rot, { hips: [-60 - 9 * bend, 7 * w(0.3), 7 * w(0.05)], spine1: [-17 + 7 * bend, 0, 4 * w(0.1)], spine2: [-18 + 8 * bend, -5 * w(0.3), 3], chest: [-18 + 6 * bend, -7 * w(0.3), 5 * w(0.55)], clav_l: [0, 16, -6], clav_r: [0, -14 - 16 * w(0.05), 14], neck1: [36, 0, 3], neck2: [37 - 5 * bend, 0, 5], head: [38 - 5 * bend, 0, 9], jaw: [-30, 0, 0], flap1: [52, 0, 14], flap2: [36, 0, 0] });
  move.hips = [0.02 * w(0), -0.37 + 0.055 * w(0.62), 0.14]; move.neck2 = [0, 0.035, 0]; move.head = [0, 0.035, 0]; move.jaw = [0, -0.010, 0];
  // Recorrido de una pata: z del apoyo respecto al cuerpo y altura sobre el suelo.
  const step = (start, ahead, lift) => { const t = ((f - start) % 1 + 1) % 1, run = BEAST_STRIDE_M * STANCE; if (t < STANCE) return [ahead + run * t / STANCE, 0]; const u = (t - STANCE) / (1 - STANCE), e = u * u * (3 - 2 * u); return [ahead + run * (1 - e), lift * Math.sin(u * Math.PI) ** 0.8]; };
  for (const [q, s, start, out] of [['l', -1, 0.0, 0.15], ['r', 1, 0.13, 0.19]]) { const [z, y] = step(start, -0.52, 0.26), air = clamp(y / 0.26); reachFor(rot, move, [`thigh_${q}`, `shin_${q}`, `foot_${q}`], [s * out, 0.105 + y + 0.05 * clamp((z - 0.05) / 0.3), z], [s * 0.75, 0.25, -1], [clamp((z - 0.02) * -75, -62, 12) - 26 * air, -s * 12, 0], true); }
  const [z, y] = step(0.52, -1.10, 0.34), air = clamp(y / 0.34); reachFor(rot, move, ['arm_r', 'fore_r', 'hand_r'], [0.27 + 0.05 * air, 0.135 + y, z], [1, 0.55, 0.9], [62 - 50 * air, -14, 0]);
  reachFor(rot, move, ['arm_l', 'fore_l', 'hand_l'], [-0.30, 0.60 + 0.07 * w(0.25), -1.12 + 0.07 * w(0.6)], [-0.8, -0.7, 0.3], [70, 10, 0]);
  return { rot, move };
}
// Descuenta la inclinación del tronco en los brazos, cuelga el farol a plomo, abre el faldón con los muslos y posa los pies.
function finish(raw) {
  const { move = {}, reach = 0, ...rot } = raw, r = Object.fromEntries(Object.entries(rot).map(([k, v]) => [k, [...v]])), lean = ['hips', 'spine1', 'spine2', 'chest'].reduce((s, b) => s + (r[b]?.[0] || 0), 0);
  for (const q of ['l', 'r']) if (r[`arm_${q}`]) r[`arm_${q}`][0] -= lean;
  r.lamp = [-(lean + r.arm_l[0] + r.fore_l[0] + (r.hand_l?.[0] || 0)), 0, 0];
  for (let i = 0; i < SKIRTS; i++) { const a = skirtAngle(i), fwd = -Math.sin(a), side = Math.cos(a) < 0 ? 'l' : 'r', t = r[`thigh_${side}`][0], n = r[`shin_${side}`][0], open = fwd > 0 ? Math.max(0, t) * fwd : Math.max(0, -t) * -fwd; r[`skirt${i}a`] = [(fwd > 0 ? 1 : -1) * open * 0.92, 0, 0]; r[`skirt${i}b`] = [fwd > 0 ? Math.max(n * 0.55, -open * 0.92) : Math.min(0, n * 0.30 * -fwd), 0, 0]; r[`skirt${i}c`] = [fwd > 0 ? Math.max(n, -open) * 0.12 : 0, 0, 0]; }
  // Los pasajeros: en reposo solo asoman los dedos; con reach salen a por ti.
  const m = { ...move }; GUESTS.forEach((g, i) => { m[`guest${i}a`] = [g[0] * reach * 1.6, 0, lerp(0.135 + 0.010 * i, -0.13, reach)]; r[`guest${i}a`] = [(34 + i * 7) * reach, (i % 2 ? -1 : 1) * 10 * reach, 0]; r[`guest${i}b`] = [(i % 2 ? 26 : -8) * reach, 0, 0]; });
  if (!m.hips) { const G = forward(BONES, r, m), low = Math.min(...['l', 'r'].flatMap((q) => [[0, -0.095, 0.03], [0, -0.09, -0.13]].map((v) => { const g = G[`foot_${q}`]; return g[1] * v[0] + g[5] * v[1] + g[9] * v[2] + g[13]; }))); m.hips = [0, -low, 0]; }
  return { rot: r, move: m };
}
// Los pasajeros de la carrera baja asoman por debajo del vientre y corren también. El faldón va abierto; en el juego lo mueve conductor_coat.gd.
function finishBeast({ rot, move }, f) {
  const G = forward(BONES, rot, move), at = (b) => G[b].slice(12, 15), hips = BONES.find((b) => b.name === 'hips').p;
  GUESTS.forEach((g, i) => {
    const t = i / 4, s = i % 2 ? 1 : -1, w = Math.sin((f + i * 0.37) * Math.PI * 2), p = add([0, 1, 2].map((k) => lerp(at('hips')[k], at('chest')[k], 0.05 + 0.9 * t)), [s * 0.075, -0.045, 0]), d = norm([s * (0.28 + 0.08 * i % 0.2), -1, -0.15 + 0.85 * w]), e = norm([s * 0.10, -1, -0.75 + 0.6 * w]);
    move[`guest${i}a`] = sub(back(G.hips, sub(p, at('hips'))), sub([g[0], g[1], 0.02], hips)); const A = aimed([0, 0, -1], d, [1, 0, 0]), B = aimed([0, 0, -1], e, [1, 0, 0]), local = (M, W) => W.map((c) => [0, 1, 2].map((k) => dot3(M[k], c)));
    rot[`guest${i}a`] = eulerOf(...A.map((c) => back(G.hips, c))); rot[`guest${i}b`] = eulerOf(...local(A, B));
  });
  rot.lamp = eulerOf(...[[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((c) => back(G.hand_l, c)));
  for (let i = 0; i < SKIRTS; i++) { const a = skirtAngle(i); rot[`skirt${i}a`] = [44, 0, Math.cos(a) * 10]; rot[`skirt${i}b`] = [10, 0, 0]; }
  return { rot, move };
}
export const POSES = { ...Object.fromEntries(Object.entries(RAW_POSES).map(([k, v]) => [k, finish(v)])), ...Object.fromEntries(Array.from({ length: BEAST_KEYS }, (_, i) => [`beast${i}`, finishBeast(beast(i), i / BEAST_KEYS)])) };
export { mirror };
// Matrices de una pose para el visor. extra permite sumar giros sueltos.
export const skinOf = (name, extra = {}) => { const q = POSES[name]; return skinMatrices(BONES, { ...q.rot, ...extra }, q.move).flat().map((v) => Math.round(v * 1e5) / 1e5); };

// Datos para src/stealth/conductor_figure.gd.
export const poseData = () => ({ bones: BONES.map((b) => b.name), poses: Object.fromEntries(Object.entries(POSES).map(([k, q]) => [k, { rot: BONES.flatMap((b) => quatOf(q.rot[b.name] || [0, 0, 0]).map((v) => Math.round(v * 1e5) / 1e5)), move: Object.fromEntries(Object.entries(q.move).map(([b, v]) => [b, v.map((x) => Math.round(x * 1e4) / 1e4)])) }])) });

// Brazo suelto que sale de las vallas del laberinto: hombro en el origen, cuelga hacia -Y y agarra.
export function wallArm(k) {
  const g = new Rig(BONES), f = handShape(-1, phalanges(curl('l', 24, 11, 10)), 0.70);
  g.at(T(0.232, -1.72, 0), () => g.sculpt('con_flesh', f, [-0.31, 0.70, -0.13], [-0.15, 1.74, 0.08], 0.0062, (p) => blend(skin(p, 0.2), [0.14, 0.13, 0.13], smooth(0.87, 0.76, p[1]) * 0.8), 0.016));
  for (const [m, v] of g.groups) k.groups.set(m, v);
}
// Farol suelto, para el andén del final.
export function looseLamp(k) { const g = new Rig(BONES); g.at(T(0.232, -0.885, 0.004), () => buildTools(g, true)); for (const [m, v] of g.groups) k.groups.set(m, v); }
// Su gorra, suelta: apoyada en la rejilla del tren del último final.
export function looseCap(k) { const g = new Rig(BONES); g.at(chain(T(0, 0.062, 0), RX(6), T(-HEAD[0], -HEAD[1] - 0.262, -HEAD[2])), () => buildCap(g, false)); for (const [m, v] of g.groups) k.groups.set(m, v); }
// El forro de su abrigo por dentro: lana mojada y billetes picados, unos sobre otros. Es lo último que se ve cuando te meten con ellos.
export function coatLining(k) {
  const g = new Rig(BONES), r = rng(77), R = (a, y, e = 0) => { const q = 0.178 - e + 0.008 * Math.sin(a * 9 + 3 * Math.sin(y * 7)); return [Math.cos(a) * q, y, Math.sin(a) * q * 0.9]; }; g.bind = () => [['root', 1]];
  g.sheet('conductor', (u, v) => R(-u * Math.PI * 2, -0.46 + v * 0.92), 64, 14, { tint: (u, v) => [1, 1, 1].map(() => 0.55 + 0.4 * vnoise(u * 30, v * 9)) });
  for (let i = 0; i < 300; i++) {
    const a = ((i * 0.5698403) % 1) * Math.PI * 2, y = lerp(-0.44, 0.44, (i * 0.7548777) % 1), w = 0.066 * r.r(0.85, 1.1), h = 0.034 * r.r(0.85, 1.1), q = r.r(-0.5, 0.5), c = cell(Math.floor(r() * 32)), lift = r() < 0.5 ? r.r(0.004, 0.018) : 0.001, side = r() < 0.5 ? 0 : 1, age = r.r(0.55, 1);
    g.sheet('con_ticket', (u, v) => { const x = (u - 0.5) * w, z = (v - 0.5) * h, e = Math.max(0, (side ? u : 1 - u) * v - 0.25); return R(a + (x * Math.cos(q) - z * Math.sin(q)) / 0.17, y + x * Math.sin(q) + z * Math.cos(q), 0.004 + (i % 7) * 0.0011 + lift * e * 1.6); }, 6, 4, { uv: (u, v) => [c[0] + u * c[2], c[1] + (1 - v) * c[3]], tint: () => [age, age * 0.97, age * 0.90] });
  }
  for (const [m, v] of g.groups) k.groups.set(m, v);
}
