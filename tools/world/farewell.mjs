// El final «El primer tren de la mañana»: las pisadas mojadas de los cinco que se bajan. Miran a -z y van pegadas al suelo.
import { clamp } from './lib.mjs';
const UP = 0.004, WET = 'wet_print';
// Mancha con el contorno dado, [x, z] en sentido creciente de ángulo.
const blot = (k, pts, tint = 1) => { const n = pts.length, c = pts.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; k.tri(WET, [c[0], UP, c[1]], [b[0], UP, b[1]], [a[0], UP, a[1]], { tint: [tint, tint, tint] }); } };
const oval = (x, z, rx, rz, n = 14, wob = 0.06) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = 1 + wob * Math.sin(a * 3 + x * 90 + z * 40); return [x + Math.cos(a) * rx * r, z + Math.sin(a) * rz * r]; });
// Huella alargada: el ancho en cada punto del talón (+z) a la punta (-z).
const sole = (L, widths, bow = 0) => { const n = widths.length - 1, side = (s) => widths.map((w, i) => { const t = i / n, z = L * (0.5 - t); return [s * w + bow * Math.sin(t * Math.PI), z]; }); return [...side(1).reverse(), ...side(-1)].reverse(); };
// Descalza, de siete años: talón, planta y los cinco dedos.
export const printBare = (k) => { blot(k, sole(0.118, [0.012, 0.021, 0.018, 0.014, 0.020, 0.029, 0.026, 0.012], 0.006)); [[-0.021, -0.072, 0.0100], [-0.004, -0.080, 0.0074], [0.009, -0.078, 0.0066], [0.020, -0.072, 0.0060], [0.029, -0.063, 0.0054]].forEach(([x, z, r]) => blot(k, oval(x, z, r, r * 1.15, 9))); };
// Sandalia de madera: solo mojan los dos dientes.
export const printGeta = (k) => { for (const z of [0.042, -0.048]) blot(k, oval(0, z, 0.050, 0.011, 16, 0.10)); blot(k, oval(0.004, -0.088, 0.012, 0.007, 8), 0.8); };
// Zapato de hombre: suela y tacón separados por el arco.
export const printShoe = (k) => { blot(k, sole(0.150, [0.020, 0.030, 0.036, 0.040, 0.038, 0.028, 0.010], -0.004).map(([x, z]) => [x, z - 0.055])); blot(k, sole(0.062, [0.022, 0.030, 0.031, 0.030], 0).map(([x, z]) => [x, z + 0.092])); };
// Tacón bajo: la puntera y un punto detrás.
export const printHeel = (k) => { blot(k, sole(0.115, [0.012, 0.026, 0.033, 0.030, 0.019, 0.005], 0.003).map(([x, z]) => [x, z - 0.042])); blot(k, oval(0, 0.082, 0.013, 0.014, 10)); };
// La punta del bastón.
export const printCane = (k) => blot(k, oval(0, 0, 0.014, 0.014, 12, clamp(0.12)));
// Siete pisadas pequeñas que vienen hacia la verja, junto al asfalto seco.
export const nightPrints = (k) => { for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; k.at([s, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, s * 0.055 + 0.03 * Math.sin(i * 1.7), 0, 0.95 - i * 0.31, 1], () => printBare(k)); } };
