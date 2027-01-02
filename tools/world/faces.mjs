// Caras de las figuras ligeras: una malla propia de la cabeza, con las filas apretadas en ojos, nariz y boca,
// y encima ojos, párpados, labios y cejas como piezas aparte. Nítidas con pocos triángulos.
import { Rig, gradient } from './sculpt.mjs'; import { Kit } from './kit.mjs'; import { graft } from './details.mjs';
import { lerp, clamp, smooth, vnoise, add, mul } from './lib.mjs';
import { headOf, lock, blend, SIDES, limb } from './people.mjs';

const ROOT = [{ name: 'root', p: [0, 0, 0], tail: [0, 1, 0] }];
// Tramos [hasta, paso] desde from.
const steps = (from, ...spans) => spans.reduce((out, [to, d]) => { const a = out[out.length - 1], n = Math.max(1, Math.round((to - a) / d)); for (let i = 1; i <= n; i++) out.push(lerp(a, to, i / n)); return out; }, [from]);
const HALF = steps(0, [0.50, 0.082], [1.10, 0.15], [1.92, 0.117], [Math.PI, 0.30]);
const AZIMUTH = [...HALF.slice(1).reverse().map((a) => a), ...HALF.map((a) => -a)];
const HEIGHT = steps(-0.186, [-0.112, 0.019], [-0.087, 0.0063], [-0.046, 0.0033], [0.024, 0.0050], [0.100, 0.0153]);

// eyes: open, low (mirada baja) o soft (casi entornados). mod(q, color): retoque de la piel (arrugas, barba).
// Devuelve { face, lids }: dos kits que no se aligeran.
export function cleanFace(c, o, Hm, { eyes = 'open', mod = (q, v) => v, brow = [1, 1, 1], browMat = 'hair' } = {}) {
  const A = (a, b) => lerp(a, b, c), H = headOf(c, { ...o, open: [0.0002, 0.0003] }), { E, R, w } = H;
  const S = (q) => Math.min(H.skin(q), Math.hypot(Math.abs(q[0]) - E[0], q[1] - E[1], q[2] - E[2]) - R - 0.0016);
  const g = new Rig(ROOT), lidsRig = new Rig(ROOT), lw = A(0.0222, 0.0195), my = A(-0.0595, -0.0545), mouthY = (x) => my + o.smile * (x / lw) ** 2;
  // Punto de la piel visto de frente, despegado h por su normal.
  const front = (x, y, h = 0) => { let z = -0.150; for (let i = 0; i < 90; i++) { const d = S([x, y, z]); if (d < 0.00003) break; z += Math.max(d * 0.7, 0.00008); if (z > 0) break; } const p = [x, y, z]; return add(p, mul(gradient(S, p), h)); };
  const tone = (q) => {
    const Q = [Math.abs(q[0]), q[1], q[2]], at = (p, r) => smooth(r, 0, Math.hypot(Q[0] - p[0], Q[1] - p[1], Q[2] - p[2])), t = 0.975 + 0.05 * vnoise(q[0] * 90 + 5, q[1] * 90 + q[2] * 60);
    let k = o.skin.map((v) => v * t);
    k = blend(k, [0.93, 0.60, 0.53], at([0.040, -0.027, -0.068], 0.034) * A(0.40, 0.60));
    k = blend(k, [0.92, 0.62, 0.54], at([0, A(-0.033, -0.029), A(-0.108, -0.097)], 0.016) * 0.35);
    k = blend(k, [0.92, 0.60, 0.53], at([0.078, -0.010, 0.015], 0.036) * 0.40);
    k = blend(k, [0.86, 0.62, 0.54], at([E[0] - 0.002, 0.003, -0.086], 0.021) * 0.34);
    k = blend(k, [0.52, 0.28, 0.24], at([A(0.0050, 0.0042), A(-0.0400, -0.0345), A(-0.0950, -0.0865)], 0.0055) * 0.75);
    k = blend(k, [0.80, 0.55, 0.48], smooth(0.012, 0.002, Math.hypot(q[0] * 0.6, q[1] - (my - 0.0135), 0)) * smooth(-0.06, -0.08, q[2]) * 0.30);
    return mod(q, k);
  };
  // Cabeza y cuello: rayos hacia el eje vertical.
  const skinMesh = () => {
    const m = g.group('face'), base = m.p.length / 3, nu = AZIMUTH.length, ids = [];
    for (const y of HEIGHT) for (const th of AZIMUTH) {
      const dir = [Math.sin(th), 0, -Math.cos(th)]; let r = 0.150;
      for (let i = 0; i < 160; i++) { const d = S([dir[0] * r, y, dir[2] * r]); if (d < 0.00004) break; r -= Math.max(d * 0.7, 0.0002); if (r < 0.002) break; }
      const p = [dir[0] * r, y, dir[2] * r]; ids.push(p); g.vert(m, p, r < 0.004 ? [0, 1, 0] : gradient(S, p), [0, 0], tone(p));
    }
    for (let j = 0; j < HEIGHT.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const q = j * nu + i, corners = [ids[q], ids[q + 1], ids[q + nu], ids[q + nu + 1]];
      // Lo de atrás lo tapa el pelo.
      if (corners.every((p) => p[2] > 0.052 && p[1] > -0.058)) continue;
      m.i.push(base + q, base + q + 1, base + q + nu + 1, base + q, base + q + nu + 1, base + q + nu);
    }
  };
  // Ojos: forma de almendra. u positivo hacia fuera.
  const full = [A(0.0056, 0.0072), A(0.0036, 0.0050)], [openT, openB] = { open: [1, 1], low: [0.58, 1], soft: [0.36, 1] }[eyes];
  const ww = w * 1.07, top = (u) => full[0] * openT * (1 - Math.abs(u / ww) ** 2.2) + 0.075 * u, low = (u) => -full[1] * openB * (1 - Math.abs(u / ww) ** 2) + 0.075 * u;
  g.at(Hm, () => {
    skinMesh();
    for (const s of SIDES) {
      const P = (u, v, h) => front(s * (E[0] + u), E[1] + v, h);
      const patch = (mat, nu, nv, fn, tint, into = g) => into.sheet(mat, (a, b) => { const [u, v, h] = fn(s > 0 ? 1 - a : a, b); return P(u, v, h); }, nu, nv, { tint: (a, b) => tint(s > 0 ? 1 - a : a, b) });
      const U = (a) => lerp(-ww, ww, a);
      patch('eye', 14, 4, (a, b) => [U(a), lerp(low(U(a)), top(U(a)), b), 0.0006], (a, b) => { const edge = 1 - 0.22 * Math.abs(2 * a - 1) ** 2, under = 1 - 0.30 * smooth(0.55, 1, b); return [0.80, 0.765, 0.735].map((v) => v * edge * under); });
      // Iris, pupila y brillo, recortados por los párpados.
      const ri = A(0.0064, 0.0077), gy = { open: 0.0003, low: -0.0016, soft: -0.0024 }[eyes] * A(1, 1.2), gx = -0.0006;
      const disc = (r0, r1, h, tint, n = 18, cx = gx, cy = gy) => g.sheet('eye', (a, b) => { const th = s > 0 ? -a * 6.28319 : a * 6.28319, r = lerp(r0, r1, b), u = clamp(cx + Math.cos(th) * r, -ww * 0.96, ww * 0.96), v = clamp(cy + Math.sin(th) * r, low(u) + 0.0002, Math.max(low(u) + 0.0002, top(u) - 0.0001)); return P(u, v, h); }, n, 1, { tint: () => tint });
      disc(0.0001, ri * 0.44, 0.0012, [0.030, 0.018, 0.016], 14);
      disc(ri * 0.44, ri * 0.82, 0.0012, [0.30, 0.165, 0.085]);
      disc(ri * 0.82, ri, 0.0012, [0.105, 0.060, 0.042]);
      disc(0.0001, A(0.00115, 0.0015), 0.0018, [0.97, 0.96, 0.93], 8, gx + s * 0.0019, Math.min(gy + 0.0021, top(gx) - 0.0013));
      // Párpado de arriba: un pliegue que monta sobre el ojo; el de abajo, apenas un borde.
      const lidT = (u) => top(u) + lerp(0.0028, 0.0052, 1 - openT) * (1 - 0.45 * (u / ww) ** 2);
      patch('face', 12, 3, (a, b) => [U(a), lerp(top(U(a)) - 0.0001, lidT(U(a)), b), lerp(0.0021, -0.0001, b ** 1.6)], (a, b) => blend(o.skin, [0.74, 0.47, 0.42], lerp(0.30, 0.04, b) + (b > 0.6 && b < 0.75 ? 0.12 : 0)));
      patch('face', 10, 1, (a, b) => [U(a) * 0.97, low(U(a) * 0.97) - 0.0016 * b, lerp(0.0011, 0, b)], (a, b) => blend(o.skin, [0.86, 0.55, 0.50], 0.45 * (1 - b)));
      const line = (mat, n, fn, radius, tint, sides = 4) => g.tube(mat, Array.from({ length: n }, (_, i) => fn(i / (n - 1))), Array.from({ length: n }, (_, i) => radius(i / (n - 1))), sides, { tint });
      line('hair', 11, (t) => { const u = lerp(-ww * 0.94, ww * 1.10, t); return P(u, u > ww ? top(ww) + (u - ww) * 0.15 : top(u), 0.0022); }, (t) => 0.00022 + 0.00075 * smooth(0, 0.75, t) * smooth(1.04, 0.86, t), [1.1, 1.0, 1.0]);
      line('face', 7, (t) => { const u = lerp(-ww * 0.25, ww * 0.96, t); return P(u, low(u) - 0.0001, 0.0009); }, (t) => 0.00012 + 0.00022 * Math.sin(t * 3.14), [0.40, 0.22, 0.19], 3);
      // Ceja: una sola cinta afinada en las puntas.
      const B = Array.from({ length: 6 }, (_, i) => { const t = i / 5, x = lerp(0.0120, A(0.0465, 0.0430), t); return front(s * x, o.brow[0] + 0.0012 + 0.0042 * Math.sin(t * 2.4) - 0.0030 * t * t, 0.0007); });
      lock(g, browMat, B, A(0.0040, 0.0034) * (browMat === 'face' ? 0.9 : 1), (p) => gradient(S, p), { nu: 2, nv: 9, lift: 0.06, tint: brow, ease: (v) => 0.22 + 0.78 * Math.sin(3.14 * clamp(0.14 + 0.82 * v)) });
    }
    // Labios: el de arriba con su arco, el de abajo más lleno, y la línea entre los dos.
    const f = (x) => Math.max(0, 1 - (x / lw) ** 2), up = (x) => mouthY(x) + A(0.0066, 0.0056) * f(x) ** 0.85 - 0.0012 * smooth(0.0045, 0, Math.abs(x)), dn = (x) => mouthY(x) - A(0.0082, 0.0070) * f(x) ** 0.8;
    const X = (a) => lerp(lw, -lw, a), lip = (edge, dark, dir) => g.sheet('face', (a, b) => { const x = X(a), t = dir > 0 ? b : 1 - b; return front(x, lerp(mouthY(x), edge(x), t), 0.0001 + 0.0006 * Math.sin(3.14 * clamp(t * 0.85 + 0.08))); }, 14, 3, { tint: (a, b) => { const t = dir > 0 ? b : 1 - b; return blend(o.lips.map((v) => v * dark), o.skin, smooth(0.55, 1, t) * 0.80 + smooth(0.8, 1, Math.abs(2 * a - 1)) * 0.4); } });
    lip(up, 0.90, 1); lip(dn, 1.04, -1);
    g.tube('face', Array.from({ length: 11 }, (_, i) => { const x = lerp(-lw * 1.04, lw * 1.04, i / 10); return front(x, mouthY(x), 0.0008); }), Array.from({ length: 11 }, (_, i) => 0.00018 + 0.00038 * Math.sin(3.14 * i / 10)), 4, { tint: [0.36, 0.13, 0.13] });
  });
  // Párpados cerrados para parpadear: descansan hundidos en la cabeza y LivingFigure los saca un instante.
  lidsRig.at(Hm, () => { for (const s of SIDES) {
    const U = (a) => lerp(-ww - 0.0008, ww + 0.0012, s > 0 ? 1 - a : a), hi = (u) => top(u) + 0.0030, lo = (u) => low(u) - 0.0006;
    lidsRig.sheet('face', (a, b) => front(s * (E[0] + U(a)), E[1] + lerp(lo(U(a)), hi(U(a)), b), 0.0034 * smooth(1.05, 0.7, b) + 0.0002), 10, 4, { tint: (a, b) => blend(o.skin, [0.78, 0.52, 0.46], 0.28 * (1 - b)) });
    lidsRig.tube('hair', Array.from({ length: 9 }, (_, i) => { const u = lerp(-ww * 0.94, ww * 1.06, i / 8); return front(s * (E[0] + u), E[1] + low(u) + 0.0002, 0.0036); }), [0.0003, 0.0005, 0.0007, 0.0008, 0.0009, 0.0009, 0.0008, 0.0006, 0.0002], 3);
  } });
  const face = new Kit(), lids = new Kit(); graft(face, g); graft(lids, lidsRig);
  return { face, lids, shift: [0, 1, 2].map((i) => Hm[8 + i] * 0.018), H };
}
// Nodo 'lids' de la figura, con el origen en cero y desplazado hacia dentro.
export const addLids = (k, { lids, shift }) => limb(k, 'lids', [0, 0, 0], (t) => { t.keep = lids; }, shift);
