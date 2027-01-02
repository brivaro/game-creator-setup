// Horas del día. az: 0 norte, 90 este (mar abierto), 180 sur, 270 oeste (montañas). Colores sRGB.
const P = (o) => ({ sat: 1.18, con: 1.06, moonAz: 128, moonEl: 40, moonCol: [0.62, 0.76, 1.0], moonDisc: [0.95, 0.97, 1.0], moonSize: 1, mist: 0, ...o });
// Lluvia sobre cualquier hora (r de 0 a 1): cielo cerrado, sol velado, ambiente gris y más niebla. TimeOfDay hace la misma cuenta.
export const rainy = (E, r) => { const m = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t), lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], grey = (c, k) => { const l = lum(c) * k; return [l * 0.96, l, l * 1.05]; }; return { ...E, energy: m(E.energy, E.energy * 0.10, r), moon: m(E.moon, E.moon * 0.45, r), amb: m(E.amb, [0.70, 0.76, 0.84], r), ambE: m(E.ambE, E.ambE * 1.25, r), fog: m(E.fog, grey(E.fog, 0.80), r), fogD: E.fogD + 0.0042 * r, zenith: m(E.zenith, grey(E.horizon, 0.62), r), middle: m(E.middle, grey(E.horizon, 0.70), r), horizon: m(E.horizon, grey(E.horizon, 0.80), r), cl: m(E.cl, grey(E.horizon, 0.86), r), cs: m(E.cs, grey(E.horizon, 0.56), r), disc: E.disc * (1 - r), stars: E.stars * (1 - r), cirrus: E.cirrus * (1 - r), sat: m(E.sat, E.sat * 0.80, r), caustic: E.caustic * (1 - 0.8 * r), shallow: m(E.shallow, grey(E.shallow, 0.8), 0.6 * r), mid: m(E.mid, grey(E.mid, 0.9), 0.6 * r), overcast: r }; };
export const TOD_PRESETS = {
  ride: P({ az: 104, el: 36, sun: [1, 0.93, 0.78], energy: 3.3, moon: 0, amb: [0.62, 0.76, 0.98], ambE: 0.40, fog: [0.70, 0.86, 0.97], fogD: 0.00045, exp: 1.24,
    zenith: [0.04, 0.27, 0.76], middle: [0.17, 0.52, 0.93], horizon: [0.62, 0.86, 0.98], ground: [0.52, 0.60, 0.54], cl: [1, 1, 0.98], cs: [0.60, 0.74, 0.92], stars: 0, disc: 1, cirrus: 0.30,
    shallow: [0.40, 0.92, 0.84], mid: [0.02, 0.66, 0.76], deep: [0.02, 0.24, 0.58], caustic: 1, lamps: 0, glow: 0.35 }),
  noon: P({ az: 146, el: 54, sun: [1, 0.96, 0.87], energy: 2.5, moon: 0, amb: [0.62, 0.76, 0.98], ambE: 0.52, fog: [0.70, 0.86, 0.97], fogD: 0.00045, exp: 1.30,
    zenith: [0.04, 0.27, 0.76], middle: [0.17, 0.52, 0.93], horizon: [0.62, 0.86, 0.98], ground: [0.52, 0.60, 0.54], cl: [1, 1, 0.98], cs: [0.60, 0.74, 0.92], stars: 0, disc: 1, cirrus: 0.30,
    shallow: [0.40, 0.92, 0.84], mid: [0.02, 0.66, 0.76], deep: [0.02, 0.24, 0.58], caustic: 1, lamps: 0, glow: 0.35 }),
  afternoon: P({ az: 236, el: 44, sun: [1, 0.92, 0.76], energy: 2.4, moon: 0, amb: [0.62, 0.74, 0.96], ambE: 0.50, fog: [0.74, 0.86, 0.95], fogD: 0.0007, exp: 1.30,
    zenith: [0.06, 0.29, 0.74], middle: [0.24, 0.56, 0.90], horizon: [0.74, 0.88, 0.95], ground: [0.54, 0.58, 0.52], cl: [1, 0.98, 0.92], cs: [0.60, 0.70, 0.88], stars: 0, disc: 1, cirrus: 0.40,
    shallow: [0.40, 0.90, 0.82], mid: [0.03, 0.62, 0.72], deep: [0.02, 0.23, 0.54], caustic: 0.9, lamps: 0, glow: 0.38 }),
  golden: P({ az: 258, el: 21, sun: [1, 0.76, 0.45], energy: 2.3, moon: 0, amb: [0.66, 0.68, 0.88], ambE: 0.46, fog: [0.94, 0.80, 0.68], fogD: 0.0010, exp: 1.4,
    zenith: [0.14, 0.30, 0.64], middle: [0.45, 0.58, 0.80], horizon: [0.99, 0.82, 0.60], ground: [0.58, 0.52, 0.48], cl: [1, 0.90, 0.72], cs: [0.62, 0.58, 0.74], stars: 0, disc: 1, cirrus: 0.55,
    shallow: [0.46, 0.80, 0.72], mid: [0.10, 0.54, 0.64], deep: [0.06, 0.27, 0.52], caustic: 0.6, lamps: 0.35, glow: 0.5 , sat: 1.10 }),
  dusk: P({ az: 268, el: 6.5, sun: [1, 0.60, 0.36], energy: 1.5, moon: 0, amb: [0.62, 0.58, 0.82], ambE: 0.62, fog: [0.86, 0.56, 0.50], fogD: 0.0016, exp: 1.34,
    zenith: [0.17, 0.19, 0.45], middle: [0.55, 0.40, 0.58], horizon: [1, 0.58, 0.34], ground: [0.42, 0.33, 0.40], cl: [1, 0.76, 0.58], cs: [0.46, 0.38, 0.56], stars: 0.12, disc: 1, cirrus: 0.7,
    shallow: [0.42, 0.52, 0.58], mid: [0.16, 0.30, 0.44], deep: [0.08, 0.13, 0.30], caustic: 0.2, lamps: 0.8, glow: 0.62 , sat: 1.02 }),
  blue: P({ az: 274, el: -4, sun: [1, 0.42, 0.26], energy: 0, moon: 0.22, amb: [0.44, 0.50, 0.80], ambE: 0.62, fog: [0.28, 0.30, 0.48], fogD: 0.0040, exp: 1.35,
    zenith: [0.045, 0.075, 0.23], middle: [0.14, 0.18, 0.40], horizon: [0.62, 0.40, 0.42], ground: [0.10, 0.12, 0.20], cl: [0.46, 0.38, 0.52], cs: [0.13, 0.15, 0.30], stars: 0.6, disc: 0.4, cirrus: 0.4,
    shallow: [0.18, 0.30, 0.42], mid: [0.06, 0.13, 0.26], deep: [0.03, 0.06, 0.17], caustic: 0.05, lamps: 1, glow: 0.7 , sat: 0.98 }),
  night: P({ az: 300, el: -30, sun: [1, 0.4, 0.2], energy: 0, moon: 0.30, amb: [0.34, 0.46, 0.80], ambE: 0.29, fog: [0.070, 0.105, 0.21], fogD: 0.0085, exp: 1.45,
    zenith: [0.010, 0.020, 0.075], middle: [0.022, 0.045, 0.13], horizon: [0.060, 0.10, 0.22], ground: [0.02, 0.03, 0.07], cl: [0.10, 0.14, 0.26], cs: [0.03, 0.05, 0.12], stars: 1, disc: 0, cirrus: 0.15,
    shallow: [0.05, 0.13, 0.21], mid: [0.02, 0.06, 0.13], deep: [0.01, 0.025, 0.08], caustic: 0.02, lamps: 1, glow: 0.8 , sat: 0.88 }),
  // La noche de la cosecha: luna grande y baja color hueso sobre la carretera, y niebla a ras del arrozal.
  harvest: P({ az: 300, el: -30, sun: [1, 0.4, 0.2], energy: 0, moon: 0.46, moonAz: 314, moonEl: 21, moonCol: [1.0, 0.80, 0.55], moonDisc: [1.0, 0.86, 0.60], moonSize: 3.4, mist: 0.80, amb: [0.46, 0.43, 0.52], ambE: 0.34, fog: [0.105, 0.085, 0.080], fogD: 0.0070, exp: 1.48,
    zenith: [0.012, 0.012, 0.030], middle: [0.040, 0.032, 0.048], horizon: [0.20, 0.135, 0.090], ground: [0.035, 0.028, 0.025], cl: [0.24, 0.17, 0.12], cs: [0.045, 0.034, 0.038], stars: 0.65, disc: 0, cirrus: 0.45,
    shallow: [0.14, 0.11, 0.09], mid: [0.055, 0.045, 0.045], deep: [0.018, 0.016, 0.022], caustic: 0.0, lamps: 0, glow: 0.75, sat: 0.94, con: 1.08 }),
  late: P({ az: 80, el: -9, sun: [1, 0.55, 0.36], energy: 0, moon: 0.32, amb: [0.40, 0.48, 0.78], ambE: 0.34, fog: [0.14, 0.17, 0.30], fogD: 0.0030, exp: 1.45,
    zenith: [0.020, 0.040, 0.13], middle: [0.075, 0.11, 0.26], horizon: [0.30, 0.26, 0.38], ground: [0.05, 0.07, 0.13], cl: [0.28, 0.27, 0.42], cs: [0.06, 0.08, 0.18], stars: 0.9, disc: 0.3, cirrus: 0.3,
    shallow: [0.10, 0.24, 0.32], mid: [0.04, 0.12, 0.22], deep: [0.02, 0.05, 0.14], caustic: 0.10, lamps: 1, glow: 0.75 , sat: 0.92 }),
  dawn: P({ az: 88, el: 4.2, sun: [1, 0.60, 0.34], energy: 1.5, moon: 0, amb: [0.62, 0.58, 0.84], ambE: 0.60, fog: [0.94, 0.68, 0.62], fogD: 0.0009, exp: 1.34,
    zenith: [0.12, 0.22, 0.54], middle: [0.62, 0.48, 0.74], horizon: [1, 0.64, 0.42], ground: [0.52, 0.42, 0.50], cl: [1, 0.72, 0.58], cs: [0.50, 0.38, 0.64], stars: 0.06, disc: 1, cirrus: 0.9,
    shallow: [0.56, 0.62, 0.70], mid: [0.22, 0.34, 0.54], deep: [0.11, 0.17, 0.40], caustic: 0.5, lamps: 0.6, glow: 0.8 , sat: 1.14 }),
};
export const MOON = { az: 128, el: 40, color: [0.62, 0.76, 1.0] };
export const dirOf = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
