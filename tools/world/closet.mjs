import { T } from './lib.mjs';
// Puertas correderas de tablas de los escondites: entre tabla y tabla queda una rendija (GAP). Desde dentro se ve la habitación a tiras; desde fuera, casi nada.
// Origen abajo y al centro, cerradas, mirando a +z. w ancho, h alto.
const GAP = 0.016;
const slatDoor = (k, w, h, tint) => {
  const post = 0.055, rail = 0.07, n = Math.round((w - 2 * post) / 0.094), step = (w - 2 * post) / n, slat = step - GAP;
  for (const e of [-1, 1]) k.bbox('wood_dark', e * (w - post) / 2, h / 2, 0, post, h, 0.032, 0.005, { tint, grain: 'y' });
  const rails = h > 1.2 ? [rail / 2, h * 0.36, h * 0.66, h - rail / 2] : [rail / 2, h - rail / 2];
  for (const [i, y] of rails.entries()) { const end = i === 0 || i === rails.length - 1; k.bbox('wood_dark', 0, y, 0, w - 2 * post + 0.01, end ? rail : 0.032, end ? 0.028 : 0.012, 0.004, { tint }); }
  // Las tablas van por delante de los travesaños finos, cada una con su tono.
  for (let i = 0; i < n; i++) k.bbox('wood', -w / 2 + post + (i + 0.5) * step, h / 2, 0.011, slat, h - 2 * rail + 0.012, 0.012, 0.003, { tint: tint.map((v) => v * (0.90 + 0.05 * ((i * 7) % 5))), grain: 'y' });
  // Tirador de latón embutido, en el lado que asoma al abrirla.
  k.at(T(w / 2 - post / 2, h > 1.2 ? 0.98 : h * 0.55, 0), () => { for (const e of [-1, 1]) k.bbox('brass', 0, 0, e * 0.0165, 0.026, 0.11, 0.004, 0.002); });
};
export const closetDoor = (k) => slatDoor(k, 0.96, 1.95, [0.82, 0.70, 0.60]);
export const lowDoor = (k) => slatDoor(k, 0.90, 0.85, [0.62, 0.46, 0.34]);
