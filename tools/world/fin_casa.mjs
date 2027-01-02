// La casa de Mio por dentro, su jardín y los lugares del laberinto de bambú (capítulos 6 y 7)
import { T, RY, RX, RZ, S, chain, rng, lerp } from './lib.mjs';
import * as K from './kit.mjs';
import * as C from './clutter.mjs';
import { write } from './glyphs.mjs';

// ---------------------------------------------------------------- Piezas comunes
const OLD = [0.80, 0.77, 0.72]; // lo que lleva años sin tocarse: apagado por el polvo
const dim = (k, t, fn) => { const p = k.tint; k.tint = t; fn(); k.tint = p; };
// Texto centrado en x, sobre un plano que mira a +z
const label = (k, mat, text, x, y, z, s, o = {}) => k.at(T(0, 0, z), () => write(k, mat, text, x - [...text].length * s * 0.51, y, s, o));
// Vaho sobre algo caliente: dos velos cruzados
const steam = (k, x, y, z, h = 0.22, w = 0.07) => { for (const a of [20, 110]) k.at(chain(T(x, y, z), RY(a)), () => { k.quad('steam', [-w, 0, 0], [w, 0, 0], [w, h, 0], [-w, h, 0], { unit: true }); }); };
const riceBowl = (k, x, y, z, sticks = false, r = 0.058) => k.at(T(x, y, z), () => {
	k.lathe('tile', 0, 0, 0, [[0.001, 0.002], [r * 0.45, 0], [r * 0.52, 0.012], [r * 0.9, 0.028], [r, 0.056], [r * 0.93, 0.056], [r * 0.82, 0.034], [0.001, 0.026]], 20);
	k.lathe('paint_blue', 0, 0.036, 0, [[r * 0.955, 0], [r * 0.99, 0.009]], 20);
	k.sphere('tile', 0, 0.048, 0, r * 0.88, 16, { sy: 0.55, tint: [1.12, 1.12, 1.08] });
	const q = rng(Math.round(x * 97 + z * 31));
	for (let i = 0; i < 40; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * r * 0.75; k.sphere('tile', Math.cos(a) * d, 0.048 + r * 0.48 * Math.sqrt(1 - (d / (r * 0.9)) ** 2), Math.sin(a) * d, 0.0062, 5, { tint: [1.15, 1.15, 1.1] }); }
	if (sticks) for (const e of [-0.010, 0.010]) k.tube('wood_red', [[e, 0.06, 0], [e * 2.4, 0.22, -0.008]], [0.0028, 0.0045], 5);
	steam(k, 0, 0.085, 0, 0.20, 0.045);
});
const chopsticks = (k, x, y, z, ry) => k.at(chain(T(x, y, z), RY(ry)), () => { for (const e of [-0.009, 0.009]) k.tube('wood_red', [[e, 0.004, -0.10], [e * 0.7, 0.004, 0.10]], [0.0045, 0.0025], 5); });
// Hoja de horarios en el plano local XY (mira a +z), con salidas subrayadas y una rodeada
const timetable = (k, w, h, seed, ring = -1) => {
	const q = rng(seed);
	k.box('paper', 0, 0, 0.004, w, h, 0.004, { tint: [1.0, 0.96, 0.84] });
	k.box('dark', 0, h / 2 - 0.035, 0.007, w * 0.9, 0.004, 0.001);
	label(k, 'dark', 'うみしま', 0, h / 2 - 0.030, 0.0075, Math.min(0.036, w * 0.16), { w: 0.11 });
	const rows = Math.floor((h - 0.09) / 0.032);
	for (let j = 0; j < rows; j++) {
		const y = h / 2 - 0.07 - j * 0.032;
		k.box('dark', -w * 0.36, y, 0.0068, w * 0.09, 0.012, 0.001);
		for (let i = 0; i < 4; i++) if (q() < 0.85) k.box('dark', -w * 0.18 + i * w * 0.17, y, 0.0068, w * q.r(0.06, 0.11), 0.007, 0.001, { tint: [2.5, 2.4, 2.4] });
		k.box('dark', 0, y - 0.015, 0.0062, w * 0.9, 0.0015, 0.0008, { tint: [5, 5, 5] });
		if (j % 3 === 1) k.box('paint_red', q.r(-0.1, 0.25) * w, y - 0.010, 0.0078, w * q.r(0.2, 0.34), 0.005, 0.0012, { rz: q.r(-2, 2) });
		if (j === ring) { const p = []; for (let i = 0; i <= 18; i++) { const a = i / 16 * 6.283; p.push([w * 0.16 + Math.cos(a) * w * 0.14, y + Math.sin(a) * 0.022, 0.010]); } k.tube('paint_red', p, 0.0032, 4); }
	}
};
const pin = (k, x, y, z, m = 'paint_red') => k.sphere(m, x, y, z, 0.011, 8);
const drawing = (k, x, y, z, w, kind, tilt = 0) => k.at(chain(T(x, y, z), RZ(tilt)), () => {
	const h = w * 0.76;
	k.box('paper', 0, 0, 0.003, w, h, 0.003, { tint: [0.98, 0.96, 0.88] });
	k.at(chain(T(0, -h * 0.34, 0.0075), S(w * 0.42)), () => K.crayon(k, kind));
	pin(k, 0, h / 2 - 0.014, 0.012, 'paint_yellow');
});
// Peluche: oso pequeño, sentado
const plush = (k) => {
	const t = { tint: [1.35, 0.95, 0.62] }, m = 'cloth_plain';
	k.sphere(m, 0, 0.085, 0, 0.082, 14, { sy: 1.1, ...t });
	k.sphere(m, 0, 0.215, 0.008, 0.066, 14, t);
	for (const e of [-1, 1]) {
		k.sphere(m, e * 0.052, 0.272, 0, 0.026, 10, t);
		k.tube(m, [[e * 0.062, 0.13, 0.01], [e * 0.105, 0.085, 0.055]], [0.028, 0.026], 8, t);
		k.tube(m, [[e * 0.045, 0.05, 0.02], [e * 0.07, 0.028, 0.125]], [0.034, 0.030], 8, t);
		k.sphere('dark', e * 0.024, 0.228, 0.068, 0.0078, 6);
	}
	k.sphere('cloth_white', 0, 0.198, 0.062, 0.028, 10, { sy: 0.75 });
	k.sphere('dark', 0, 0.208, 0.088, 0.009, 6);
	k.lathe('cloth_red', 0, 0.148, 0.008, [[0.05, 0], [0.056, 0.012], [0.048, 0.024]], 14);
};
const ball = (k, x, y, z, r, a, b) => { k.sphere(a, x, y + r, z, r, 18); for (let i = 0; i < 4; i++) k.at(chain(T(x, y + r, z), RY(i * 45), RX(90)), () => k.lathe(b, 0, -r * 0.09, 0, [[r * 1.008, 0], [r * 1.022, r * 0.09], [r * 1.008, r * 0.18]], 20)); };
// Regalo envuelto con lazo y etiqueta con la edad
const present = (k, w, h, d, wrap, ribbon, age, dust) => dim(k, dust, () => {
	k.bbox(wrap, 0, h / 2, 0, w, h, d, 0.006);
	k.box(ribbon, 0, h / 2, 0, 0.022, h + 0.005, d + 0.005);
	k.box(ribbon, 0, h / 2, 0, w + 0.004, 0.022, d + 0.004);
	k.box(ribbon, 0, h + 0.0015, 0, 0.022, 0.003, d + 0.003);
	for (const e of [-1, 1]) k.tube(ribbon, [[0, h + 0.004, d * 0.2], [e * 0.030, h + 0.034, d * 0.2], [e * 0.052, h + 0.018, d * 0.2], [e * 0.028, h + 0.004, d * 0.2], [0, h + 0.006, d * 0.2]], 0.007, 5);
	k.sphere(ribbon, 0, h + 0.007, d * 0.2, 0.012, 8);
	const tx = w * 0.22, ty = Math.min(h - 0.045, h * 0.62);
	k.box('paper', tx, ty, d / 2 + 0.007, 0.075, 0.056, 0.003, { rz: age % 3 * 4 - 4, tint: [1.05, 1.02, 0.92] });
	label(k, 'dark', String(age), tx, ty - 0.017, d / 2 + 0.0095, 0.034, { w: 0.13 });
});

// ---------------------------------------------------------------- La casa
export function mioRooms(k, F) {
	const r = rng(2007), h = 2.55, m = 'stucco_warm', wd = 'wood_dark';

	// ---- Recibidor: el escalón de piedra, sus sandalias y las tuyas, dos paraguas y el sombrero
	k.box('slab', 525.22, F + 0.009, -447.14, 2.06, 0.024, 0.90, { tint: [0.75, 0.73, 0.70] });
	k.bbox(wd, 525.22, F + 0.018, -447.62, 2.10, 0.045, 0.09, 0.008);
	k.at(chain(T(525.78, F + 0.019, -447.03), RY(3)), () => dim(k, [0.55, 0.62, 1.0], () => C.zori(k)));
	k.at(chain(T(525.43, F + 0.019, -446.98), RY(-5), S(0.66)), () => dim(k, [1.5, 0.42, 0.38], () => C.zori(k)));
	k.at(T(523.75, F, -446.93), () => {
		k.lathe('terra', 0, 0, 0, [[0.001, 0], [0.11, 0], [0.135, 0.06], [0.12, 0.40], [0.135, 0.44], [0.115, 0.44], [0.10, 0.05]], 18, { tint: [0.6, 0.75, 0.9] });
		for (const [dx, len, mat, a] of [[-0.035, 0.82, 'paint_black', -5], [0.045, 0.62, 'paint_yellow', 7]]) k.at(chain(T(dx, 0.05, 0), RZ(a)), () => {
			k.lathe(mat, 0, 0.10, 0, [[0.006, 0], [0.045, len * 0.62], [0.012, len * 0.80], [0.004, len * 0.88]], 10);
			k.tube(wd, [[0, len * 0.9, 0], [0, len + 0.06, 0], [0.028, len + 0.09, 0], [0.055, len + 0.06, 0]], 0.009, 6);
		});
	});
	k.at(chain(T(523.86, F + 1.50, -446.69), RY(180)), () => {
		k.box(wd, 0, 0.14, 0.012, 0.36, 0.05, 0.024);
		k.tube('steel_dark', [[0, 0.14, 0.02], [0, 0.13, 0.075], [0, 0.16, 0.085]], 0.006, 5);
		k.at(chain(T(0, 0.01, 0.07), RX(76)), () => { k.lathe('rope', 0, 0, 0, [[0.001, 0], [0.16, 0.004], [0.155, 0.014], [0.085, 0.020], [0.075, 0.075], [0.001, 0.088]], 24, { tint: [1.5, 1.25, 0.8] }); k.lathe('cloth_red', 0, 0.022, 0, [[0.085, 0], [0.082, 0.024]], 24); });
	});

	k.sphere('glow_warm', 525.1, F + 2.44, -447.35, 0.055, 12); k.lathe('steel_dark', 525.1, F + 2.47, -447.35, [[0.085, 0], [0.04, 0.05], [0.012, 0.09]], 14);
	k.light(525.1, F + 2.25, -447.4, [1, 0.72, 0.42], 0.55, 3.2, { always: true });

	// ---- Tablón del pasillo: los horarios, subrayados
	k.at(chain(T(527.35, F + 1.52, -449.0), RY(-90)), () => {
		k.box(wd, 0, 0, 0.008, 1.72, 0.94, 0.016);
		k.box('wood', 0, 0, 0.018, 1.64, 0.86, 0.008, { tint: [1.25, 0.95, 0.65] });
		[[-0.56, 0.02, 0.44, 0.66, 11, 7, -2], [-0.06, -0.01, 0.46, 0.72, 23, 12, 1], [0.48, 0.05, 0.50, 0.60, 37, 4, 3]].forEach(([x, y, w, hh, seed, ring, a]) => k.at(chain(T(x, y, 0.021), RZ(a)), () => { timetable(k, w, hh, seed, ring); for (const e of [-1, 1]) pin(k, e * (w / 2 - 0.03), hh / 2 - 0.016, 0.012); }));
		k.at(chain(T(0.55, -0.34, 0.024), RZ(-7)), () => { k.box('paper', 0, 0, 0.002, 0.24, 0.12, 0.002, { tint: [1.1, 0.95, 0.55] }); label(k, 'paint_red', '17:42', 0, -0.022, 0.005, 0.048, { w: 0.12 }); });
	});

	// ---- Baño: tabiques, suelo de azulejo, bañera de madera llena, lavabo y botiquín
	const bx0 = 523.48, bx1 = 524.9, bz0 = -453.55, bz1 = -451.2;
	k.wall([524.95, bz1], [523.48, bz1], F, F + h, 0.08, 'tile_bath', m, [{ s0: 0.23, s1: 1.17, y0: F, y1: F + 2.02, frame: 'wood', door: true }]);
	k.wall([bx1, bz1], [bx1, -453.55], F, F + h, 0.08, m, 'tile_bath');
	k.box('tile', (bx0 + bx1) / 2, F + 0.007, (bz0 + bz1) / 2, bx1 - bx0, 0.024, bz1 - bz0, { tint: [0.80, 0.90, 0.92] });
	for (let x = bx0 + 0.24; x < bx1 - 0.1; x += 0.23) k.box('dark', x, F + 0.0195, (bz0 + bz1) / 2, 0.006, 0.001, bz1 - bz0 - 0.06, { tint: [6, 6, 6] });
	for (let z = bz0 + 0.23; z < bz1 - 0.1; z += 0.23) k.box('dark', (bx0 + bx1) / 2, F + 0.021, z, bx1 - bx0 - 0.06, 0.001, 0.006, { tint: [6, 6, 6] });
	k.box('tile_bath', (bx0 + bx1) / 2, F + 0.70, bz0 + 0.012, bx1 - bx0, 1.40, 0.016);
	k.box('tile_bath', bx0 + 0.010, F + 0.42, (bz0 + bz1) / 2, 0.016, 0.82, bz1 - bz0);
	k.at(T(524.19, F, -453.15), () => {
		const w = 1.34, d = 0.70, t = { tint: [1.15, 0.92, 0.70] };
		for (const e of [-1, 1]) { k.bbox('wood', 0, 0.30, e * (d / 2 - 0.035), w, 0.58, 0.07, 0.01, t); k.bbox('wood', e * (w / 2 - 0.035), 0.30, 0, 0.07, 0.58, d - 0.14, 0.01, t); }
		for (const y of [0.14, 0.47]) { k.box('steel_dark', 0, y, d / 2 + 0.002, w + 0.008, 0.026, 0.008); for (const e of [-1, 1]) k.box('steel_dark', e * (w / 2 + 0.002), y, 0, 0.008, 0.026, d + 0.008); }
		k.box('wood', 0, 0.06, 0, w - 0.1, 0.05, d - 0.1, t);
		k.box('water_still', 0, 0.45, 0, w - 0.13, 0.012, d - 0.13);
		for (let i = 0; i < 4; i++) k.bbox('wood', -0.50 + i * 0.115, 0.605, 0, 0.108, 0.028, d + 0.03, 0.006, { tint: [1.0, 0.80, 0.60] });
		k.at(chain(T(0.28, 0.455, 0.04), RY(-40)), () => { const y = { tint: [1.15, 1.0, 0.75] }; k.sphere('paint_yellow', 0, 0.022, 0, 0.045, 12, { sy: 0.7, ...y }); k.sphere('paint_yellow', 0.030, 0.068, 0, 0.029, 12, y); k.tube('paint_red', [[0.052, 0.066, 0], [0.078, 0.064, 0]], [0.010, 0.004], 6); for (const e of [-1, 1]) k.sphere('dark', 0.045, 0.078, e * 0.019, 0.0045, 6); });
		steam(k, -0.05, 0.47, 0, 0.55, 0.22);
		k.solid('muro', 0, 0.32, 0, w, 0.64, d);
	});
	k.at(chain(T(524.45, F, -452.45), RY(20)), () => { // banqueta y cubo de baño
		k.bbox('wood', 0, 0.22, 0, 0.30, 0.035, 0.22, 0.01); for (const e of [-0.11, 0.11]) k.box('wood', e, 0.11, 0, 0.035, 0.21, 0.20);
		k.at(T(-0.34, 0.004, -0.08), () => { k.lathe('wood', 0, 0, 0, [[0.001, 0.004], [0.10, 0], [0.12, 0.13], [0.105, 0.13], [0.09, 0.02], [0.001, 0.02]], 18, { tint: [1.2, 1.0, 0.78] }); k.lathe('steel_dark', 0, 0.03, 0, [[0.107, 0], [0.110, 0.015]], 18); });
	});
	k.at(chain(T(524.86, F, -451.86), RY(-90)), () => {
		// lavabo, con los dos cepillos
		k.lathe('tile', 0, 0.70, 0.17, [[0.05, 0], [0.16, 0.07], [0.19, 0.13], [0.17, 0.13], [0.14, 0.08], [0.001, 0.06]], 22);
		k.cyl('tile', 0, 0, 0.17, 0.085, 0.045, 0.71, 12); k.tube('steel', [[0, 0.80, 0.015], [0, 0.93, 0.015], [0, 0.94, 0.09], [0, 0.91, 0.115]], 0.011, 7);
		k.solid('muro', 0, 0.45, 0.16, 0.36, 0.9, 0.30);
		k.box('steel_white', 0.02, 1.07, 0.06, 0.52, 0.018, 0.12);
		k.lathe('glass_blue', -0.15, 1.08, 0.06, [[0.001, 0.002], [0.032, 0], [0.038, 0.09]], 14);
		for (const [e, mat, len] of [[-0.012, 'paint_blue', 0.19], [0.016, 'paint_red', 0.14]]) { k.tube(mat, [[-0.15, 1.09, 0.06], [-0.15 + e * 2.4, 1.09 + len, 0.06]], 0.0055, 6); k.box('cloth_white', -0.15 + e * 2.4, 1.09 + len, 0.072, 0.016, 0.028, 0.014); }
		k.bbox('paint_cream', 0.13, 1.097, 0.06, 0.08, 0.035, 0.055, 0.012);
		// botiquín abierto: la caja de tiritas de dibujos
		k.at(T(0, 1.20, 0), () => {
			k.box('steel_white', 0, 0.22, 0.008, 0.48, 0.44, 0.016);
			for (const y of [0.008, 0.22, 0.432]) k.box('steel_white', 0, y, 0.07, 0.48, 0.014, 0.12);
			for (const e of [-0.237, 0, 0.237]) k.box('steel_white', e, 0.22, 0.07, 0.012, 0.44, 0.12);
			k.box('steel_white', 0.12, 0.22, 0.134, 0.235, 0.43, 0.012);
			k.box('steel', 0.12, 0.22, 0.142, 0.19, 0.37, 0.004, { tint: [0.75, 0.85, 0.9] });
			for (const [w, hh] of [[0.075, 0.022], [0.022, 0.075]]) k.box('paint_red', 0.12, 0.33, 0.146, w, hh, 0.003);
			k.at(chain(T(-0.237, 0.22, 0.13), RY(-118)), () => { k.box('steel_white', 0.115, 0, 0, 0.23, 0.43, 0.012); });
			k.at(T(-0.12, 0.228, 0.085), () => { k.bbox('paint_cream', 0, 0.045, 0, 0.13, 0.09, 0.055, 0.006); k.box('paint_red', 0, 0.045, 0.029, 0.11, 0.05, 0.002); for (let i = 0; i < 6; i++) k.sphere(['paint_yellow', 'paint_blue', 'paint_green'][i % 3], -0.04 + i % 3 * 0.04, 0.03 + Math.floor(i / 3) * 0.03, 0.031, 0.011, 8); });
			for (const [x, mat, hh] of [[-0.18, 'glass_green', 0.11], [-0.11, 'glass_gold', 0.08], [-0.05, 'paint_cream', 0.06]]) k.lathe(mat, x, 0.016, 0.075, [[0.001, 0], [0.028, 0], [0.028, hh], [0.012, hh + 0.012], [0.012, hh + 0.035], [0.001, hh + 0.035]], 12);
			for (let i = 0; i < 3; i++) k.box(['paint_yellow', 'paint_blue', 'paint_green'][i], -0.16 + i * 0.012, 0.250 + i * 0.009, 0.16 - i * 0.005, 0.075, 0.006, 0.020, { ry: 20 + i * 25 });
		});
	});
	k.at(chain(T(524.855, F + 1.35, -453.0), RY(-90)), () => { k.tube('steel', [[-0.17, 0, 0.045], [0.17, 0, 0.045]], 0.008, 6); for (const e of [-0.17, 0.17]) k.tube('steel', [[e, 0, 0], [e, 0, 0.045]], 0.008, 6); k.bbox('cloth_white', 0.02, -0.17, 0.052, 0.22, 0.36, 0.022, 0.008); k.box('cloth_red', 0.02, -0.29, 0.064, 0.222, 0.04, 0.004); });
	k.at(T(524.25, F + 1.98, -451.125), () => { // cortinilla corta con el signo del baño
		k.tube('bamboo', [[-0.52, 0, 0], [0.52, 0, 0]], 0.014, 6);
		K.sway(k, 0.6, () => { for (const e of [-1, 1]) k.quad('cloth_indigo', [e * 0.235 - 0.225, -0.36, 0.004], [e * 0.235 + 0.225, -0.36, 0.004], [e * 0.235 + 0.225, 0, 0], [e * 0.235 - 0.225, 0, 0], { tess: 0.12 }); });
		label(k, 'paper', 'ゆ', -0.235, -0.27, 0.014, 0.17, { w: 0.11 });
	});
	k.at(T(524.2, F + 2.22, -452.2), () => { k.tube('paint_black', [[0, 0.33, 0], [0, 0.07, 0]], 0.004, 4); k.lathe('steel_white', 0, 0.02, 0, [[0.10, 0], [0.03, 0.06], [0.001, 0.07]], 16); k.sphere('glow_warm', 0, 0.0, 0, 0.038, 10); });
	k.light(524.2, F + 2.1, -452.2, [1, 0.70, 0.40], 0.75, 3.4, { always: true });

	// ---- Cocina: la mesa con el arroz de hoy, la arrocera encendida, el calendario de 2007
	k.at(T(526.86, F, -455.75), () => {
		k.bbox('wood', 0, 0.68, 0, 0.90, 0.045, 0.86, 0.01, { tint: [1.0, 0.76, 0.56] });
		for (const x of [-0.39, 0.39]) for (const z of [-0.37, 0.37]) k.box('wood', x, 0.33, z, 0.055, 0.67, 0.055);
		k.box('cloth_white', 0, 0.709, 0, 0.46, 0.006, 0.62, { tint: [0.95, 0.92, 0.82] });
		for (const e of [-0.18, 0, 0.18]) k.box('cloth_red', e, 0.7135, 0, 0.035, 0.002, 0.62);
		riceBowl(k, -0.17, 0.711, 0.08);
		chopsticks(k, -0.17, 0.712, 0.20, 90);
		k.lathe('wood_red', 0.05, 0.712, 0.10, [[0.001, 0], [0.028, 0], [0.046, 0.045], [0.040, 0.045], [0.001, 0.015]], 16);
		// el cuenco pequeño, boca abajo
		k.lathe('tile', -0.12, 0.712, -0.23, [[0.048, 0], [0.046, 0.014], [0.028, 0.036], [0.018, 0.040], [0.018, 0.048], [0.001, 0.046]], 18, { tint: [1.1, 0.8, 0.75] });
		k.lathe('glass', 0.13, 0.712, -0.17, [[0.001, 0.004], [0.026, 0], [0.032, 0.10]], 14);
		k.solid('muro', 0, 0.36, 0, 0.92, 0.72, 0.88);
	});
	for (const [x, z, a, s, t] of [[526.42, -455.45, 90, 1, [1.0, 0.76, 0.56]], [526.45, -456.4, 60, 0.74, [1.4, 0.55, 0.4]]]) k.at(chain(T(x - 0.22, F, z), RY(a), S(s)), () => dim(k, t, () => {
		k.bbox('wood', 0, 0.43, 0, 0.36, 0.035, 0.34, 0.008); for (const x of [-0.15, 0.15]) { k.box('wood', x, 0.21, 0.13, 0.035, 0.43, 0.035); k.box('wood', x, 0.42, -0.15, 0.035, 0.86, 0.035); }
		for (const y of [0.66, 0.80]) k.box('wood', 0, y, -0.15, 0.32, 0.07, 0.022);
		k.solid('muro', 0, 0.22, 0, 0.34, 0.44, 0.32);
	}));
	k.at(T(524.0, F + 0.905, -455.9), () => { // arrocera
		k.lathe('steel_white', 0, 0, 0, [[0.001, 0], [0.12, 0], [0.145, 0.04], [0.145, 0.15], [0.12, 0.19], [0.06, 0.215], [0.001, 0.22]], 24, { tint: [0.95, 0.92, 0.85] });
		k.box('dark', 0.142, 0.075, 0, 0.012, 0.07, 0.085); k.sphere('glow_warm', 0.150, 0.075, 0.022, 0.009, 8);
		k.bbox('paint_black', 0, 0.23, 0, 0.09, 0.025, 0.03, 0.006); steam(k, -0.04, 0.22, -0.04, 0.34, 0.06);
	});
	k.at(T(523.48, F, -456.2), () => { // balda alta con tarros
		k.box('wood', 0.12, 2.09, 0, 0.24, 0.028, 2.3); for (const z of [-1.0, 1.0]) k.tube(wd, [[0.005, 1.92, z], [0.20, 2.075, z]], 0.012, 5);
		for (let i = 0; i < 9; i++) { const z = -0.98 + i * 0.245, hh = r.r(0.12, 0.25), rr = r.r(0.055, 0.085); k.lathe(r.pick(['terra', 'paint_cream', 'glass_gold', 'glass_green', 'steel']), 0.125, 2.103, z, [[0.001, 0], [rr, 0], [rr * 1.05, hh * 0.7], [rr * 0.65, hh * 0.92], [rr * 0.7, hh], [0.001, hh]], 14); }
	});
	k.at(chain(T(527.47, F + 1.52, -455.9), RY(-90)), () => { // calendario: agosto de 2007
		k.box('paper', 0, 0, 0.004, 0.46, 0.62, 0.006, { tint: [1.02, 0.97, 0.84] });
		k.box('paint_teal', 0, 0.185, 0.009, 0.42, 0.20, 0.002, { tint: [1.1, 1.1, 1.2] });
		k.tri('dark', [-0.20, 0.09, 0.0112], [0.05, 0.09, 0.0112], [-0.08, 0.19, 0.0112], { tint: [6, 8, 7] }); k.sphere('paper', 0.11, 0.22, 0.008, 0.034, 12);
		label(k, 'dark', '2007', -0.07, 0.022, 0.009, 0.05, { w: 0.12 }); label(k, 'paint_red', '8', 0.16, 0.018, 0.009, 0.062, { w: 0.14 });
		for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) {
			const x = -0.174 + i * 0.058, y = -0.045 - j * 0.052, n = j * 7 + i - 2;
			if (n < 1 || n > 31) continue;
			label(k, i ? 'dark' : 'paint_red', String(n), x, y - 0.012, 0.009, 0.022, { w: 0.13 });
			if (n < 17) k.tube('paint_red', [[x - 0.022, y - 0.018, 0.011], [x + 0.022, y + 0.018, 0.011]], 0.0022, 4);
			if (n === 17) { const p = []; for (let a = 0; a <= 14; a++) p.push([x + Math.cos(a / 13 * 6.283) * 0.028, y + Math.sin(a / 13 * 6.283) * 0.024, 0.012]); k.tube('paint_red', p, 0.0035, 4); }
		}
		pin(k, 0, 0.29, 0.012, 'steel');
	});
	// dibujos con imanes en la puerta y el costado de la nevera
	k.at(T(526.6, F, -457.272), () => { drawing(k, 0.10, 0.93, 0.002, 0.20, 'train', 4); drawing(k, -0.15, 0.90, 0.003, 0.17, 'alone', -3); });
	k.at(chain(T(526.248, F, -457.6), RY(-90)), () => { drawing(k, 0.02, 1.18, 0.002, 0.34, 'man', -4); drawing(k, -0.08, 0.80, 0.002, 0.28, 'train', 6); drawing(k, 0.12, 0.45, 0.002, 0.24, 'hands', -8); });
	k.at(T(526.0, F + 1.95, -455.6), () => { k.tube('paint_black', [[0, 0.62, 0], [0, 0.10, 0]], 0.004, 4); k.lathe('paint_green', 0, 0.0, 0, [[0.17, 0], [0.05, 0.10], [0.02, 0.12], [0.001, 0.125]], 20); k.lathe('steel_white', 0, -0.002, 0, [[0.001, 0.08], [0.165, 0.004]], 20); k.sphere('glow_warm', 0, 0.005, 0, 0.036, 10); });
	k.light(526.0, F + 1.88, -455.6, [1, 0.70, 0.40], 0.95, 4.2, { always: true });

	// ---- Cuarto del altar: arroz recién hecho con los palillos en pie, y los futones recogidos
	riceBowl(k, 531.50, F + 0.276, -456.58, true, 0.046);
	k.at(chain(T(529.15, F + 0.04, -454.12), RY(2)), () => dim(k, OLD, () => { C.futon(k, rng(31), 4); k.solid('muro', 0, 0.27, 0, 1.0, 0.54, 0.68); }));

	// ---- El cuarto: tabique, armario de los regalos, la cama y la mesa de los horarios
	k.wall([534.9, -453.6], [537.36, -453.6], F, F + h, 0.10, m, m);
	k.box(m, 533.68, F + 2.36, -453.6, 2.46, h - 2.13, 0.09);
	k.bbox(wd, 533.68, F + 2.10, -453.6, 2.50, 0.09, 0.13, 0.008);
	k.bbox(wd, 534.9, F + h / 2, -453.6, 0.13, h, 0.13, 0.008);

	k.at(T(534.15, F, -457.78), () => { // armario abierto
		const W = 2.14, H = 2.12, D = 0.62;
		for (const e of [-1, 1]) k.bbox(wd, e * W / 2, H / 2, 0, 0.07, H, D, 0.008);
		k.box('wood', 0, H / 2, -D / 2 + 0.012, W, H, 0.02, { tint: [0.6, 0.5, 0.42] });
		for (const y of [0.09, 0.74, 1.39]) k.bbox('wood', 0, y, 0, W - 0.06, 0.035, D - 0.03, 0.006, { tint: [0.85, 0.68, 0.52] });
		k.bbox(wd, 0, H, 0.01, W + 0.12, 0.09, D + 0.05, 0.01);
		const wraps = ['paint_red', 'paint_blue', 'paint_yellow', 'paint_green', 'paint_cream', 'paint_teal', 'cloth_red', 'paper'];
		const q = rng(824);
		let age = 8;
		[[0.108, 6], [0.758, 6], [1.408, 5]].forEach(([y, n]) => {
			const span = W - 0.22;
			for (let i = 0; i < n; i++, age++) {
				const w = q.r(0.22, 0.30) * (n === 5 ? 1.08 : 1), hh = q.r(0.17, 0.40), d = q.r(0.22, 0.36), f = (age - 8) / 16;
				const wrap = wraps[(age * 3) % wraps.length], rib = wraps[(age * 3 + 2 + (age % 2)) % wraps.length];
				k.at(chain(T(-span / 2 + span * (i + 0.5) / n, y, 0.04 + q.r(-0.03, 0.05)), RY(q.r(-9, 9))), () => present(k, w, hh, d, wrap, rib === wrap ? 'paint_cream' : rib, age, [lerp(0.55, 1.05, f), lerp(0.54, 1.05, f), lerp(0.52, 1.05, f)]));
			}
		});
		// la puerta corredera, a medio abrir
		k.at(T(W / 2 - 0.20, H / 2, D / 2 + 0.035), () => { k.box('paper', 0, 0, 0, 0.36, H - 0.06, 0.014, { tint: [0.9, 0.85, 0.72] }); for (const e of [-1, 1]) { k.box(wd, e * 0.19, 0, 0.002, 0.03, H - 0.04, 0.024); k.box(wd, 0, e * (H / 2 - 0.04), 0.002, 0.36, 0.03, 0.024); } k.lathe('steel_dark', -0.12, -0.05, 0.008, [[0.03, 0], [0.026, 0.006], [0.001, 0.002]], 14); });
		k.solid('muro', 0, H / 2, 0.02, W + 0.1, H, D + 0.06);
	});

	k.at(T(536.63, F, -457.13), () => { // la cama pequeña, hecha
		const w = 1.14, l = 1.86;
		for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const z of [-l / 2 + 0.04, l / 2 - 0.04]) k.bbox('wood', x, z < 0 ? 0.40 : 0.24, z, 0.075, z < 0 ? 0.80 : 0.48, 0.075, 0.012);
		k.bbox('wood', 0, 0.62, -l / 2 + 0.04, w - 0.08, 0.22, 0.035, 0.01); k.bbox('wood', 0, 0.36, l / 2 - 0.04, w - 0.08, 0.14, 0.035, 0.01);
		k.bbox('wood', 0, 0.22, 0, w, 0.12, l - 0.08, 0.012);
		dim(k, OLD, () => {
			k.bbox('cloth_white', 0, 0.345, 0, w - 0.06, 0.15, l - 0.14, 0.055);
			k.bbox('cloth_indigo', 0, 0.395, 0.24, w - 0.02, 0.095, l - 0.62, 0.04, { tint: [1.8, 1.5, 1.4] });
			k.bbox('cloth_white', 0, 0.447, -0.28, w - 0.015, 0.028, 0.20, 0.012);
			k.bbox('cloth_white', -0.02, 0.475, -0.66, 0.62, 0.12, 0.30, 0.055, { ry: 3 });
			for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) k.sphere('cloth_red', -0.39 + i * 0.26 + (j % 2) * 0.06, 0.443, -0.02 + j * 0.17, 0.022, 8, { sy: 0.2 });
		});
		k.at(chain(T(0.16, 0.515, -0.52), RY(-12), RX(-8)), () => plush(k));
		k.solid('muro', 0, 0.28, 0, w, 0.56, l);
	});
	k.at(chain(T(535.72, F + 0.002, -456.5), RY(12)), () => dim(k, [1.4, 0.55, 0.45], () => C.zori(k)));

	k.box('cloth_red', 534.65, F + 0.012, -455.55, 1.7, 0.008, 1.35, { tint: [0.62, 0.52, 0.55] });
	for (const e of [-1, 1]) { k.box('cloth_white', 534.65, F + 0.0155, -455.55 + e * 0.58, 1.54, 0.007, 0.035, { tint: [0.7, 0.62, 0.5] }); k.box('cloth_white', 534.65 + e * 0.75, F + 0.0155, -455.55, 0.035, 0.007, 1.195, { tint: [0.7, 0.62, 0.5] }); }
	ball(k, 535.15, F + 0.016, -455.25, 0.085, 'cloth_red', 'paint_yellow');
	k.at(chain(T(534.35, F + 0.016, -455.75), RY(28)), () => { // trenecito de madera
		for (const [x, mat, hh] of [[0, 'paint_red', 0.075], [0.16, 'paint_blue', 0.05], [0.31, 'paint_green', 0.05]]) { k.bbox(mat, x, 0.035 + hh / 2, 0, 0.13, hh, 0.075, 0.008); for (const a of [-0.038, 0.038]) for (const b of [-0.042, 0.042]) k.at(chain(T(x + a, 0.022, b), RX(90)), () => k.cyl('wood', 0, -0.009, 0, 0.022, 0.022, 0.018, 10)); }
		k.cyl('paint_black', -0.035, 0.11, 0, 0.018, 0.024, 0.055, 10); k.box('paint_red', 0.035, 0.13, 0, 0.05, 0.045, 0.072);
	});

	k.at(T(535.95, F, -453.94), () => { // mesa: los horarios de ella, la lámpara
		k.bbox('wood', 0, 0.70, 0, 1.18, 0.045, 0.54, 0.01, { tint: [0.95, 0.72, 0.54] });
		for (const x of [-0.54, 0.54]) for (const z of [-0.22, 0.22]) k.box('wood', x, 0.34, z, 0.05, 0.69, 0.05);
		k.bbox('wood', 0.30, 0.60, -0.02, 0.44, 0.15, 0.46, 0.008, { tint: [0.9, 0.68, 0.5] }); k.sphere('steel_dark', 0.30, 0.60, -0.26, 0.016, 8);
		k.at(chain(T(0.06, 0.728, -0.04), RY(172)), () => { for (const e of [-1, 1]) { k.box('paper', e * 0.105, 0, 0, 0.20, 0.008, 0.27, { rz: e * 2.5 }); for (let i = 0; i < 8; i++) k.box('dark', e * 0.105, 0.0065 + e * 0, -0.095 + i * 0.027, 0.15, 0.001, 0.004, { tint: [3, 3, 3] }); k.box('paint_red', e * 0.09, 0.0072, -0.041 + e * 0.054, 0.12, 0.001, 0.006); } });
		k.at(chain(T(-0.28, 0.728, -0.06), RY(160), RX(-90)), () => timetable(k, 0.24, 0.32, 71, 5));
		k.tube('paint_red', [[0.22, 0.730, -0.13], [0.36, 0.730, -0.03]], 0.0055, 6); k.tube('wood', [[0.36, 0.730, -0.03], [0.38, 0.730, -0.016]], [0.0055, 0.001], 6);
		k.at(T(-0.43, 0.722, 0.10), () => { k.lathe('steel_dark', 0, 0, 0, [[0.001, 0], [0.08, 0], [0.07, 0.022], [0.012, 0.035]], 16); k.tube('steel_dark', [[0, 0.03, 0], [0, 0.22, 0.02], [0.03, 0.31, -0.03], [0.09, 0.31, -0.08]], 0.008, 6); k.at(chain(T(0.11, 0.29, -0.095), RZ(22), RX(-18)), () => { k.lathe('paint_green', 0, -0.03, 0, [[0.085, 0], [0.055, 0.055], [0.018, 0.08], [0.001, 0.082]], 18); k.sphere('glow_warm', 0, -0.012, 0, 0.030, 10); }); });
		k.solid('muro', 0, 0.36, 0, 1.2, 0.72, 0.56);
		k.at(chain(T(-0.08, 1.38, 0.285), RY(180)), () => {
			k.box(wd, 0, 0, 0.006, 1.22, 0.74, 0.012); k.box('wood', 0, 0, 0.014, 1.16, 0.68, 0.006, { tint: [1.2, 0.92, 0.62] });
			k.at(chain(T(-0.34, 0.0, 0.017), RZ(1.5)), () => timetable(k, 0.40, 0.58, 53, 9)); k.at(chain(T(0.10, 0.02, 0.019), RZ(-2)), () => timetable(k, 0.40, 0.54, 67, 3));
			drawing(k, 0.44, 0.12, 0.021, 0.24, 'train', 5);
			k.at(chain(T(0.43, -0.18, 0.019), RZ(-4)), () => { k.box('paper', 0, 0, 0.002, 0.26, 0.18, 0.003, { tint: [0.75, 0.86, 1.0] }); k.box('paint_black', -0.02, 0, 0.005, 0.07, 0.09, 0.002, { tint: [6, 6, 8] }); k.sphere('paper', -0.02, 0.063, 0.005, 0.02, 10); k.box('paint_red', 0.05, -0.025, 0.005, 0.04, 0.05, 0.002); k.sphere('paper', 0.05, 0.018, 0.005, 0.016, 10); pin(k, 0, 0.07, 0.012); });
		});
	});
	k.at(chain(T(535.72, F, -454.55), RY(14), S(0.82)), () => { // silla de niño, apartada
		k.bbox('wood', 0, 0.40, 0, 0.36, 0.035, 0.34, 0.008); for (const x of [-0.15, 0.15]) { k.box('wood', x, 0.20, 0.13, 0.035, 0.40, 0.035); k.box('wood', x, 0.40, -0.15, 0.035, 0.80, 0.035); }
		k.bbox('wood', 0, 0.72, -0.15, 0.32, 0.12, 0.025, 0.008); k.bbox('cloth_red', 0, 0.43, 0.01, 0.30, 0.045, 0.28, 0.02);
		k.solid('muro', 0, 0.21, 0, 0.34, 0.42, 0.32);
	});
	k.light(535.6, F + 1.12, -454.1, [1, 0.68, 0.38], 0.85, 4.0, { always: true });
	k.light(534.2, F + 2.3, -456.9, [1, 0.74, 0.46], 0.40, 2.6, { always: true });

	// ---- Sala: la tele apagada, las cosas de jugar en el tatami y la lámpara encendida
	k.at(chain(T(531.9, F + 0.04, -446.94), RY(180)), () => { C.tv(k); k.solid('muro', 0, 0.36, 0, 0.66, 0.72, 0.42); });
	k.at(T(534.7, F + 0.04, -447.75), () => {
		for (const [x, z, a, mat] of [[-0.30, 0.05, 12, 'paint_red'], [-0.20, 0.17, -30, 'paint_blue'], [-0.28, 0.06, 40, 'paint_yellow']]) k.bbox(mat, x, mat === 'paint_yellow' ? 0.105 : 0.035, z, 0.07, 0.07, 0.07, 0.008, { ry: a });
		ball(k, 0.36, 0, 0.18, 0.09, 'paper', 'paint_red');
		for (const [x, z, a, kind] of [[0.02, -0.18, 14, 'train'], [0.20, 0.14, -38, 'hands']]) k.at(chain(T(x, 0.002, z), RY(a), RX(-90)), () => { k.box('paper', 0, 0, 0.001, 0.30, 0.22, 0.002); k.at(chain(T(0, -0.07, 0.005), S(0.125)), () => K.crayon(k, kind)); });
		for (const [x, z, a, mat] of [[-0.05, 0.33, 0, 'paint_red'], [0.09, 0.38, 70, 'paint_teal'], [-0.20, -0.22, 150, 'paper']]) k.at(chain(T(x, 0.006, z), RY(a)), () => { k.tri(mat, [-0.05, 0.005, 0], [0, 0.005, 0.018], [0, 0.07, 0]); k.tri(mat, [0, 0.005, 0.018], [0.05, 0.005, 0], [0, 0.07, 0]); k.tri(mat, [0.05, 0.005, 0], [0, 0.005, -0.018], [0, 0.07, 0]); k.tri(mat, [0, 0.005, -0.018], [-0.05, 0.005, 0], [0, 0.07, 0]); for (const e of [-1, 1]) k.tri(mat, [e * 0.01, 0.018, 0], [e * 0.105, 0.065, 0], [e * 0.045, 0.012, 0]), k.tri(mat, [e * 0.01, 0.018, 0], [e * 0.045, 0.012, 0], [e * 0.105, 0.065, 0]); });
	});
	k.light(533.6, F + 2.08, -450.2, [1, 0.72, 0.42], 0.75, 5.0, { always: true });
	// la tabla de planchar en el suelo, con una camisa suya doblada
	k.at(chain(T(535.55, F + 0.04, -449.0), RY(-24)), () => {
		for (const x of [-0.34, 0.34]) for (const z of [-0.11, 0.11]) k.box('wood', x, 0.07, z, 0.035, 0.15, 0.035);
		k.bbox('wood', 0, 0.155, 0, 0.92, 0.03, 0.34, 0.01); k.bbox('cloth_white', 0, 0.182, 0, 0.90, 0.028, 0.32, 0.012);
		k.bbox('cloth_white', -0.18, 0.222, 0, 0.34, 0.05, 0.27, 0.018, { tint: [0.80, 0.88, 1.05] });
		for (const e of [-1, 1]) k.tri('cloth_white', [-0.18, 0.249, -0.125], [-0.18 + e * 0.07, 0.250, -0.135], [-0.18 + e * 0.035, 0.250, -0.07], { tint: [1.1, 1.1, 1.15] }), k.tri('cloth_white', [-0.18, 0.249, -0.125], [-0.18 + e * 0.035, 0.250, -0.07], [-0.18 + e * 0.07, 0.250, -0.135], { tint: [1.1, 1.1, 1.15] });
		for (let i = 0; i < 3; i++) k.sphere('paint_yellow', -0.18, 0.25, -0.04 + i * 0.06, 0.008, 6);
		k.at(chain(T(0.24, 0.196, 0), RY(12)), () => { k.lathe('steel', 0, 0, 0, [[0.07, 0], [0.068, 0.018], [0.03, 0.022]], 16); k.bbox('paint_blue', 0, 0.045, 0, 0.10, 0.04, 0.07, 0.015); k.tube('paint_black', [[-0.05, 0.06, 0], [-0.045, 0.11, 0], [0.045, 0.11, 0], [0.05, 0.06, 0]], 0.009, 6); k.tube('paint_black', [[-0.05, 0.055, 0], [-0.13, 0.02, 0.05], [-0.18, -0.19, 0.16], [-0.34, -0.19, 0.22]], 0.005, 4); });
		k.solid('muro', 0, 0.11, 0, 0.9, 0.22, 0.34);
	});
	// fotos sobre las puertas de papel
	[[528.35, -2], [529.15, 1], [530.05, 0], [530.85, -1.5], [531.65, 2]].forEach(([x, a], i) => k.at(chain(T(x, F + 2.24, -453.535), RZ(a)), () => {
		const w = i === 2 ? 0.46 : 0.34, hh = i === 2 ? 0.30 : 0.25;
		k.box(wd, 0, 0, 0.012, w, hh, 0.024); k.box('paper', 0, 0, 0.027, w - 0.05, hh - 0.05, 0.004, { tint: [0.90, 0.80, 0.60] });
		for (const [px, s] of [[[-0.045, 1], [0.05, 0.62]], [[0, 0.8]], [[-0.10, 1], [0.01, 0.6], [0.11, 1.05]], [[-0.03, 0.62]], [[0.04, 1]]][i]) { k.box('dark', px, -hh / 2 + 0.035 + s * 0.04, 0.030, 0.055 * s, 0.08 * s, 0.002, { tint: [10, 8, 7] }); k.sphere('dark', px, -hh / 2 + 0.035 + s * 0.10, 0.029, 0.024 * s, 10, { tint: [12, 9, 7] }); }
	}));
	// la cometa que quedó colgada
	k.at(chain(T(531.9, F + 1.70, -446.69), RY(180)), () => {
		k.quad('paper', [0, -0.34, 0.02], [0.27, 0.05, 0.02], [0, 0.32, 0.02], [-0.27, 0.05, 0.02]);
		k.tube('bamboo', [[0, -0.34, 0.026], [0, 0.32, 0.026]], 0.006, 4); k.tube('bamboo', [[-0.27, 0.05, 0.026], [0, 0.09, 0.03], [0.27, 0.05, 0.026]], 0.006, 4);
		k.at(T(0, 0.04, 0.028), () => k.at(RX(90), () => k.lathe('paint_red', 0, 0, 0, [[0.10, 0], [0.001, 0.002]], 24)));
		for (let i = 0; i < 3; i++) k.tube('rope', [[(i - 1) * 0.03, -0.34, 0.022], [(i - 1) * 0.09, -0.55, 0.018], [(i - 1) * 0.06, -0.72, 0.014]], 0.003, 3);
		for (const [x, y] of [[-0.085, -0.55], [0.0, -0.63], [0.075, -0.50]]) k.box('cloth_red', x, y, 0.02, 0.05, 0.02, 0.006, { rz: x * 300 });
	});
	// cordel de la campanilla del corredor, colgada de un travesaño
	k.box(wd, 538.27, F + 2.50, -450.6, 1.78, 0.06, 0.07);
	k.tube('rope', [[538.35, F + 2.48, -450.6], [538.35, F + 2.095, -450.6]], 0.004, 4);
}

// ---------------------------------------------------------------- El jardín
export function mioGarden(k, H, put) {
	const r = rng(5140), stone = (x, y, z, s, t = 1) => k.at(chain(T(x, y, z), RY(r.r(0, 360))), () => k.lathe('stone_cut', 0, -s * 0.6, 0, [[s * 0.8, 0], [s, s * 0.55], [s * 0.82, s * 0.95], [s * 0.4, s * 1.12], [0.001, s * 1.15]], 8, { wob: 0.6, tint: [0.80 * t, 0.86 * t, 0.74 * t] }));

	// ---- Estanque de las carpas
	const cx = 531.6, cz = -443.85, rx = 2.25, rz = 1.18, wy = 25.86;
	const rim = (a, q = 1) => { const w = 1 + 0.10 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [cx + Math.cos(a) * rx * w * q, cz + Math.sin(a) * rz * w * q]; };
	for (let i = 0; i < 36; i++) {
		const a = i / 36 * 6.283, b = (i + 1) / 36 * 6.283, p = rim(a), q = rim(b);
		k.tri('water_still', [cx, wy, cz], [q[0], wy, q[1]], [p[0], wy, p[1]]);
		k.tri('dark', [cx, 25.76, cz], [q[0], 25.76, q[1]], [p[0], 25.76, p[1]], { tint: [3.5, 4.2, 3.4] });
	}
	for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + r.r(-0.05, 0.05), p = rim(a, 1.04); stone(p[0], 25.82 + r.r(-0.02, 0.05), p[1], r.r(0.17, 0.30)); }
	// carpas: lomo fuera del agua, cola abierta
	const koi = (x, z, ry, s, body, spot) => k.at(chain(T(x, wy - 0.012, z), RY(ry), S(s)), () => {
		k.tube(body, [[-0.17, 0, 0.012], [-0.10, 0.004, -0.004], [0.02, 0.008, 0], [0.12, 0.008, 0.004], [0.185, 0.002, 0.004]], [0.010, 0.030, 0.055, 0.046, 0.012], 10);
		k.sphere(spot, 0.04, 0.038, 0.004, 0.032, 10, { sy: 0.7 }); k.sphere(spot, -0.075, 0.022, -0.008, 0.022, 8, { sy: 0.7 });
		for (const e of [-1, 1]) { k.tri(body, [-0.16, 0.016, 0.012], [-0.27, 0.016, 0.012 + e * 0.065], [-0.235, 0.016, 0.012]); k.tri(body, [-0.16, 0.016, 0.012], [-0.235, 0.016, 0.012], [-0.27, 0.016, 0.012 + e * 0.065]); k.sphere('dark', 0.155, 0.022, e * 0.030, 0.009, 6); const f = [[0.06, 0.012, e * 0.045], [-0.01, 0.014, e * 0.125], [0.0, 0.012, e * 0.048]]; k.tri(body, ...f); k.tri(body, f[0], f[2], f[1]); }
	});
	koi(530.6, -443.6, 25, 1.25, 'paint_cream', 'paint_red'); koi(531.35, -444.35, -50, 1.0, 'paint_red', 'paint_cream'); koi(532.5, -443.55, 160, 1.35, 'paint_cream', 'paint_black'); koi(532.9, -444.2, 215, 0.9, 'paint_yellow', 'paint_cream'); koi(531.9, -443.35, 100, 0.8, 'paint_red', 'paint_black');
	for (const [x, z, s] of [[529.9, -444.3, 0.22], [530.3, -443.1, 0.17], [533.0, -443.35, 0.25], [532.15, -444.55, 0.14]]) {
		const a0 = r.r(0, 6);
		for (let i = 0; i < 11; i++) { const a = a0 + i * 0.5, b = a + 0.5; k.tri('leaf_plain', [x, wy + 0.014, z], [x + Math.cos(b) * s, wy + 0.012, z + Math.sin(b) * s], [x + Math.cos(a) * s, wy + 0.012, z + Math.sin(a) * s], { tint: [0.9, 1.0, 0.8] }); }
	}
	for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.at(chain(T(533.0, wy + 0.03, -443.35), RY(a * 57.3), RZ(38)), () => { k.tri('petal', [0, 0, 0], [0.075, 0.01, 0.025], [0.105, 0.015, 0]); k.tri('petal', [0, 0, 0], [0.105, 0.015, 0], [0.075, 0.01, -0.025]); }); }
	k.sphere('paint_yellow', 533.0, wy + 0.045, -443.35, 0.022, 8);
	k.solid('muro', cx, 25.95, cz, rx * 2 + 0.2, 0.55, rz * 2 + 0.1);
	k.at(T(534.75, 25.70, -443.0), () => K.toro(k, { lit: true }));
	for (const [x, z, s] of [[528.7, -442.4, 0.9], [529.3, -445.6, 0.55], [534.4, -445.4, 0.7], [535.6, -442.2, 1.0], [527.8, -442.3, 0.7], [542.8, -456.5, 1.0], [542.6, -444.2, 0.9], [521.2, -445.5, 0.8], [521.0, -456.0, 1.0]]) put('bush_a', x, H(x, z) - 0.05, z, r.r(0, 360), s, s * 0.85);
	for (let i = 0; i < 170; i++) {
		const a = r() * 6.283, p = rim(a, r.r(1.16, 1.55)), y = H(p[0], p[1]) - 0.01;
		for (let j = 0; j < 4; j++) { const b = r() * 6.283, l = r.r(0.07, 0.17), tip = [p[0] + Math.cos(b) * l * 0.5, y + l, p[1] + Math.sin(b) * l * 0.5], s = [p[0] - Math.sin(b) * 0.012, y, p[1] + Math.cos(b) * 0.012], e = [p[0] + Math.sin(b) * 0.012, y, p[1] - Math.cos(b) * 0.012]; k.tri('leaf_plain', s, e, tip); k.tri('leaf_plain', e, s, tip); }
	}

	// ---- La tienda de campaña hecha con sábanas. De lejos parece alguien de pie con los brazos abiertos.
	const gx = 541.55, gz = -446.35, gy = H(gx, gz) - 0.03;
	k.at(chain(T(gx, gy, gz), RY(-152)), () => {
		const front = 0.62, back = -0.80, top = 1.62, low = 0.92;
		k.tube('bamboo', [[0, 0, front], [0, top + 0.10, front]], 0.024, 7);
		k.tube('bamboo', [[0, 0, back], [0, low + 0.04, back]], 0.022, 7);
		k.tube('bamboo', [[-0.52, 1.34, front], [0.52, 1.34, front]], 0.017, 6);
		k.tube('rope', [[0, low, back], [0, top - 0.08, front]], 0.008, 5);
		// dos faldones que caen desde la cuerda, con sus pliegues
		for (const e of [-1, 1]) {
			const P = (u, v) => { const z = lerp(back, front, u), y0 = lerp(low, 1.42, u) - Math.sin(u * 3.14) * 0.08, x = e * v * lerp(0.62, 0.92, u) + e * Math.sin(u * 14) * 0.035 * v; return [x, Math.max(0.02, y0 * (1 - v ** 1.25)) + Math.sin(u * 9 + e) * 0.02 * v, z + e * 0.004]; };
			for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const a = P(i / 9, j / 7), b = P((i + 1) / 9, j / 7), c = P((i + 1) / 9, (j + 1) / 7), d = P(i / 9, (j + 1) / 7); k.quad('cloth_white', a, b, c, d, { tint: [0.92, 0.90, 0.86] }); k.quad('cloth_white', d, c, b, a, { tint: [0.9, 0.88, 0.82] }); }
		}
		// faldón del fondo
		for (const [a, b, c] of [[[0, low, back], [-0.62, 0.02, back], [0.62, 0.02, back]]]) { k.tri('cloth_white', a, b, c); k.tri('cloth_white', a, c, b); }
		// las mangas: la tela colgada del travesaño, y la cabeza
		for (const e of [-1, 1]) {
			const p = [[e * 0.07, 1.47, front + 0.03], [e * 0.54, 1.35, front + 0.03], [e * 0.50, 0.80, front + 0.10], [e * 0.20, 0.98, front + 0.09]];
			k.quad('cloth_white', p[3], p[2], p[1], p[0]); k.quad('cloth_white', p[0], p[1], p[2], p[3]);
			const d = [[e * 0.90, 0.02, front + 0.06], [e * 0.34, 0.02, front + 0.16], [e * 0.20, 0.98, front + 0.09], [e * 0.40, 1.15, front + 0.06]];
			k.quad('cloth_white', ...d); k.quad('cloth_white', d[3], d[2], d[1], d[0]);
		}
		k.sphere('cloth_white', 0, top + 0.05, front, 0.155, 16, { sy: 1.12 });
		k.lathe('cloth_white', 0, top - 0.24, front, [[0.20, 0], [0.085, 0.15], [0.10, 0.20]], 16);
		k.lathe('rope', 0, top - 0.10, front, [[0.092, 0], [0.098, 0.018], [0.092, 0.036]], 14);
		k.at(chain(T(0, top + 0.17, front - 0.01), RX(14), RZ(8)), () => k.lathe('rope', 0, 0, 0, [[0.001, 0], [0.27, -0.012], [0.265, 0.006], [0.12, 0.03], [0.09, 0.10], [0.001, 0.115]], 24, { tint: [1.5, 1.25, 0.8] }));
		// dentro: la manta, el cojín y la linterna encendida
		k.box('cloth_red', 0, 0.035, -0.12, 0.95, 0.025, 1.25, { tint: [0.75, 0.6, 0.6] });
		k.bbox('cloth_indigo', -0.18, 0.09, -0.35, 0.38, 0.09, 0.38, 0.035, { ry: 20, tint: [1.8, 1.5, 1.3] });
		k.at(T(0.17, 0.05, -0.18), () => { k.lathe('paint_red', 0, 0, 0, [[0.001, 0], [0.055, 0], [0.06, 0.02], [0.04, 0.05], [0.04, 0.14], [0.05, 0.15]], 14); k.sphere('glow_warm', 0, 0.17, 0, 0.042, 10); k.lathe('steel', 0, 0.20, 0, [[0.055, 0], [0.01, 0.03]], 14); });
		k.at(chain(T(-0.22, 0.14, -0.33), RY(30)), () => plush(k));
		k.light(0.1, 0.42, -0.15, [1, 0.70, 0.38], 0.85, 2.8, { always: true });
		// el cartel, colgado de un hilo
		k.at(chain(T(0.55, 0.62, front + 0.20), RZ(-6)), () => {
			k.tube('rope', [[-0.15, 0.06, 0], [0, 0.22, -0.06], [0.15, 0.06, 0]], 0.004, 4); k.tube('rope', [[0, 0.22, -0.06], [-0.12, 0.72, -0.20]], 0.004, 4);
			k.bbox('wood', 0, 0, 0, 0.38, 0.14, 0.02, 0.005, { tint: [1.35, 1.1, 0.85] }); label(k, 'paint_red', 'はいるな', 0, -0.032, 0.0125, 0.075, { w: 0.12 });
		});
		k.solid('muro', 0, 0.8, front, 0.30, 1.6, 0.20);
		for (const e of [-1, 1]) k.solid('muro', e * 0.55, 0.35, -0.1, 0.12, 0.7, 1.4);
	});
}

// ---------------------------------------------------------------- Los lugares del laberinto
export function mazePlaces(k, M, put) {
	const y0 = M.y - 0.02, r = rng(4291), at = (c, dx = 0, dz = 0) => { const p = M.pos(c); return [p[0] + dx, y0, p[2] + dz]; };
	const here = (c, dx, dz, ry, fn) => k.at(chain(T(...at(c, dx, dz)), RY(ry)), fn);
	const blade = (x, y, z, a, l, w, mat, tint) => { const c = Math.cos(a), s = Math.sin(a), p = [x - c * l, y, z - s * l], q = [x - s * w, y + 0.006, z + c * w], t = [x + c * l, y, z + s * l], u = [x + s * w, y + 0.002, z - c * w]; k.tri(mat, p, u, q, { tint }); k.tri(mat, q, u, t, { tint }); };

	// ---- Hojarasca y matas al pie de las vallas, en todas las celdas
	for (let c = 0; c < M.n * M.n; c++) {
		const p = M.pos(c);
		for (let i = 0; i < 26; i++) blade(p[0] + r.r(-2.9, 2.9), y0 + 0.004 + r() * 0.006, p[2] + r.r(-2.9, 2.9), r() * 6.283, r.r(0.05, 0.10), r.r(0.008, 0.016), 'leaf_plain', r.pick([[2.4, 1.5, 0.6], [1.9, 1.35, 0.55], [1.2, 1.15, 0.6]]));
		for (let i = 0; i < 5; i++) {
			const side = Math.floor(r() * 4), d = r.r(-2.6, 2.6), e = r.r(2.62, 2.84) * (side % 2 ? 1 : -1), x = p[0] + (side < 2 ? e : d), z = p[2] + (side < 2 ? d : e);
			const n = Math.round((side < 2 ? e : 0) / 3), q = Math.round((side >= 2 ? e : 0) / 3), i2 = c % M.n + n, j2 = Math.floor(c / M.n) + q;
			if (i2 >= 0 && j2 >= 0 && i2 < M.n && j2 < M.n && M.open[c].has(M.id(i2, j2))) continue; // solo donde hay valla
			for (let b = 0; b < 7; b++) { const a = r() * 6.283, l = r.r(0.14, 0.34), w = 0.016, tip = [x + Math.cos(a) * l * 0.55, y0 + l, z + Math.sin(a) * l * 0.55], s = [x - Math.sin(a) * w, y0, z + Math.cos(a) * w], t = [x + Math.sin(a) * w, y0, z - Math.cos(a) * w], tn = [0.8, 1.0, 0.7]; k.tri('leaf_plain', s, t, tip, { tint: tn }); k.tri('leaf_plain', t, s, tip, { tint: tn }); }
		}
	}

	// ---- El claro del pozo (celda 38)
	const well = at(38, 1.75, 1.75);
	k.at(T(...well), () => {
		const t = { tint: [0.80, 0.84, 0.72] };
		k.lathe('stone', 0, -0.05, 0, [[0.66, 0], [0.64, 0.74], [0.70, 0.76], [0.70, 0.86], [0.48, 0.86], [0.46, 0.20], [0.001, 0.18]], 20, t);
		k.lathe('water_still', 0, 0.20, 0, [[0.46, 0], [0.001, 0.002]], 20);
		k.lathe('dark', 0, 0.175, 0, [[0.465, 0], [0.001, 0.002]], 20);
		for (const e of [-1, 1]) { k.bbox('wood_dark', e * 0.74, 1.20, 0, 0.11, 2.42, 0.11, 0.01); k.solid('muro', e * 0.74, 1.15, 0, 0.13, 2.3, 0.13); }
		k.bbox('wood_dark', 0, 2.22, 0, 1.66, 0.09, 0.09, 0.01);
		k.at(T(0, 2.40, 0), () => K.kawara(k, 2.05, 1.15, 0, 0.36, 'roof', { gable: 'wood_dark' }));
		k.at(chain(T(0, 2.04, 0), RX(90)), () => k.lathe('wood', 0, -0.035, 0, [[0.02, 0], [0.11, 0.005], [0.075, 0.035], [0.11, 0.065], [0.02, 0.07]], 16));
		k.tube('steel_dark', [[0, 2.19, 0], [0, 2.04, 0]], 0.012, 5);
		k.tube('rope', [[-0.09, 2.04, 0], [-0.10, 1.16, 0.02]], 0.012, 6);
		k.tube('rope', [[0.09, 2.04, 0], [0.16, 1.30, 0.06], [0.55, 0.92, 0.22], [0.70, 0.60, 0.30]], 0.012, 6);
		k.at(T(-0.10, 0.90, 0.02), () => { C.bucket(k, { mat: 'wood_dark' }); k.tube('rope', [[-0.12, 0.24, 0], [0, 0.27, 0], [0.12, 0.24, 0]], 0.007, 5); });
		k.at(chain(T(-0.95, 0.52, -0.42), RZ(-52), RY(30)), () => { for (let i = -3; i <= 3; i++) k.bbox('wood_grey', i * 0.14, 0, 0, 0.13, 0.035, 2 * Math.sqrt(0.55 ** 2 - (i * 0.14) ** 2), 0.008); });
		k.solid('muro', 0, 0.5, 0, 1.36, 1.05, 1.36);
		for (let i = 0; i < 44; i++) { const a = i * 2.4, d = 0.92 + (i % 4) * 0.33 + r.r(-0.08, 0.08); if (Math.abs(Math.cos(a) * d) > 2.0 - 1.75 + 1.9 || Math.abs(Math.sin(a) * d) > 2.15) continue; if (Math.cos(a) * d > 1.05 || Math.sin(a) * d > 1.05) continue; k.at(chain(T(Math.cos(a) * d, 0, Math.sin(a) * d), RY(r.r(0, 360))), () => k.lathe('slab', 0, -0.06, 0, [[r.r(0.17, 0.27), 0], [0.16, 0.085], [0.001, 0.09]], 7, { wob: 0.6, tint: [0.75, 0.80, 0.66] })); }
	});
	k.light(well[0] - 0.7, y0 + 2.9, well[2] - 0.9, [0.58, 0.68, 1], 1.5, 6.0, { always: true });

	// ---- El tramo en el que el bambú se cierra por arriba (celdas 44 y 45)
	{
		const zc = at(44)[2], x0 = at(44)[0] - 2.9, x1 = at(45)[0] + 2.9, tips = [];
		// cañas que suben de las dos vallas, se doblan y se cruzan a distinta altura: ninguna igual
		for (let x = x0, i = 0; x <= x1; x += 0.36, i++) for (const e of [-1, 1]) {
			if ((i + (e > 0 ? 1 : 0)) % 2) continue;
			const j = r.r(-0.75, 0.75), top = r.r(2.75, 3.45), reach = r.r(0.4, 2.1), X = (v) => Math.min(x1 + 0.4, Math.max(x0 - 0.4, v));
			const p = [[x, y0, zc + e * 2.96], [X(x + j * 0.1), y0 + 1.9, zc + e * r.r(2.76, 2.9)], [X(x + j * 0.45), y0 + top - 0.25, zc + e * r.r(1.9, 2.4)], [X(x + j), y0 + top, zc + e * r.r(0.5, 1.1)], [X(x + j * 1.7), y0 + top - r.r(0.1, 0.55), zc - e * reach]];
			const R0 = r.r(0.028, 0.046);
			tips.push(p[3]);
			k.tube('bamboo', p, [R0, R0 * 0.9, R0 * 0.7, R0 * 0.45, 0.006], 5, { tint: r.pick([[0.62, 0.70, 0.46], [0.75, 0.80, 0.52], [0.55, 0.58, 0.36]]) });
			for (const q of [p[2], p[3], p[4]]) K.blob(k, 'leaf_bamboo', q[0] + r.r(-0.2, 0.2), q[1] + r.r(0.06, 0.22), q[2], r.r(0.5, 0.85), 14, r, { cs: 0.85, sy: 0.40, dim: 0.58, wind: 0.12 });
		}
		// techo de hoja, más espeso en el centro, con ramas que cuelgan
		for (let x = x0 + 0.3; x < x1; x += 0.62) for (const dz of [-1.7, -0.5, 0.6, 1.8]) K.blob(k, 'leaf_bamboo', x + r.r(-0.25, 0.25), y0 + r.r(3.25, 3.6), zc + dz + r.r(-0.35, 0.35), r.r(0.62, 0.92), 15, r, { cs: 0.85, sy: 0.32, dim: 0.52, wind: 0.08 });
		for (let i = 0; i < 16; i++) { const [x, y, z] = tips[Math.floor(r() * tips.length)], l = r.r(0.3, 0.75), q = [x + r.r(-0.25, 0.25), y - l, z + r.r(-0.25, 0.25)]; k.tube('bamboo', [[x, y, z], [(x + q[0]) / 2, (y + q[1]) / 2, (z + q[2]) / 2], q], [0.008, 0.005, 0.002], 3); for (let n = 0; n < 12; n++) { const t = 0.35 + 0.65 * n / 11, b = [lerp(x, q[0], t), lerp(y, q[1], t) + 0.01, lerp(z, q[2], t)], a = r() * 6.283, L = r.r(0.14, 0.24), c = Math.cos(a) * L, s = Math.sin(a) * L, m = [b[0] + c * 0.5, b[1] - L * 0.35, b[2] + s * 0.5], tip = [b[0] + c, b[1] - L * 0.8, b[2] + s], l = [m[0] - s * 0.14, m[1], m[2] + c * 0.14], g = [m[0] + s * 0.14, m[1], m[2] - c * 0.14], tn = { tint: [0.8, 0.95, 0.6] }; k.tri('leaf_plain', b, l, tip, tn); k.tri('leaf_plain', b, tip, g, tn); k.tri('leaf_plain', b, tip, l, tn); k.tri('leaf_plain', b, g, tip, tn); } }
		for (let x = x0 + 0.5; x < x1; x += 0.95) for (const e of [-1, 1]) K.blob(k, 'leaf_bamboo', x + r.r(-0.2, 0.2), y0 + r.r(2.45, 2.85), zc + e * r.r(2.35, 2.75), 0.48, 10, r, { cs: 0.8, sy: 0.7, dim: 0.52, wind: 0.2 });
	}

	// ---- Las tiras con nombres (celdas 17 y 18)
	{
		const zc = at(17)[2], NAMES = ['みお', 'はる', 'ゆき', 'なつ', 'こはる', 'たかし', 'まこと', 'ゆり', 'かな', 'さき', 'あき', 'しのぶ', 'とき', 'まさ'];
		let n = 0;
		// una tira: cartulina colgada de su hilo, con el nombre en vertical
		const strip = (x, y, z, ry, mat, name, big = 1) => k.at(chain(T(x, y, z), RY(ry), S(big)), () => {
			k.tube('rope', [[0, 0, 0], [0, -0.07, 0]], 0.0025, 3);
			k.box(mat, 0, -0.30, 0, 0.105, 0.46, 0.004, { tint: mat === 'paper' ? [1.1, 1.05, 0.92] : [0.95, 0.9, 0.9] });
			k.sphere('dark', 0, -0.10, 0, 0.008, 6);
			[...name].forEach((ch, i) => { for (const s of [1, -1]) k.at(RY(s > 0 ? 0 : 180), () => label(k, 'dark', ch, 0, -0.19 - i * 0.082, 0.0035, 0.070, { w: 0.115 })); });
		});
		const x0 = at(17)[0] - 2.5;
		for (let i = 0; i < 6; i++) {
			const x = x0 + i * 2.15, cord = (t) => [x + Math.sin(i * 2) * 0.35 * (t - 0.5), y0 + 2.56 - Math.sin(t * Math.PI) * 0.12, zc - 3.0 + t * 6.0];
			k.tube('rope', Array.from({ length: 11 }, (_, j) => cord(j / 10)), 0.007, 4);
			for (let j = 0; j < 7; j++) { const t = 0.09 + j * 0.137 + r.r(-0.03, 0.03), p = cord(t); strip(p[0], p[1], p[2], 90 + r.r(-25, 25), j % 3 === 2 ? 'paint_red' : 'paper', NAMES[n++ % NAMES.length]); }
		}
		// a la altura de los ojos, atadas a una cuerda en la valla norte. Una está en blanco.
		const z = zc - 2.86, xa = at(17)[0] + 0.4;
		k.tube('rope', [[xa - 1.25, y0 + 1.86, zc - 2.99], [xa - 0.95, y0 + 1.85, z], [xa + 1.0, y0 + 1.80, z], [xa + 2.9, y0 + 1.86, z], [xa + 3.2, y0 + 1.87, zc - 2.99]], 0.008, 4);
		[...Array(11).keys()].forEach((i) => strip(xa - 0.9 + i * 0.36 + r.r(-0.05, 0.05), y0 + 1.83 - 0.03 * Math.sin(i * 0.3), z + 0.004, r.r(-12, 12), i % 4 === 1 ? 'paint_red' : 'paper', i === 6 ? '' : NAMES[(i * 5 + 1) % NAMES.length], 1.05));
		k.light(at(17)[0] + 2.6, y0 + 2.9, zc - 0.6, [0.80, 0.82, 1], 0.45, 4.5, { always: true });
	}

	// ---- La silla sola, mirando al rincón (celda 3)
	here(3, 1.55, -1.55, 135, () => {
		const t = { tint: [1.25, 0.95, 0.68] };
		k.bbox('wood', 0, 0.40, 0, 0.40, 0.04, 0.38, 0.01, t);
		for (const x of [-0.17, 0.17]) { k.box('wood', x, 0.19, 0.155, 0.04, 0.40, 0.04, t); k.box('wood', x, 0.44, -0.165, 0.04, 0.90, 0.04, t); k.box('wood', x, 0.14, 0, 0.022, 0.022, 0.29, t); }
		for (const y of [0.62, 0.76]) k.bbox('wood', 0, y, -0.165, 0.32, 0.06, 0.025, 0.006, t);
		k.bbox('wood', 0, 0.88, -0.165, 0.38, 0.07, 0.03, 0.01, t);
		k.at(chain(T(0.06, 0.0, 0.05), RY(25)), () => { k.bbox('paint_red', 0, 0.035, 0, 0.07, 0.045, 0.16, 0.02); k.tube('paint_red', [[-0.035, 0.06, -0.02], [0, 0.085, -0.02], [0.035, 0.06, -0.02]], 0.007, 5); });
		k.solid('muro', 0, 0.45, 0, 0.42, 0.9, 0.40);
		for (let i = 0; i < 19; i++) { const a = i / 19 * 6.283; k.sphere('stone_cut', Math.cos(a) * 0.72, 0.012, Math.sin(a) * 0.72, r.r(0.032, 0.055), 7, { sy: 0.65, tint: [1.2, 1.2, 1.15] }); }
	});
	{ const p = at(3, 0.9, -0.9); k.light(p[0], y0 + 2.4, p[2], [0.65, 0.72, 1], 1.3, 4.2, { always: true }); }

	// ---- Los jizos caídos (celda 13)
	{
		const tn = { tint: [0.84, 0.88, 0.78] };
		const body = (k2) => { k2.box('stone_cut', 0, 0.06, 0, 0.36, 0.12, 0.32, tn); k2.lathe('stone_cut', 0, 0.12, 0, [[0.15, 0], [0.155, 0.08], [0.13, 0.26], [0.135, 0.34], [0.06, 0.38], [0.055, 0.40], [0.001, 0.385]], 14, { wob: 0.25, ...tn }); k2.lathe('cloth_red', 0, 0.31, 0, [[0.158, 0], [0.105, 0.095]], 14); };
		const head = () => { k.sphere('stone_cut', 0, 0, 0, 0.115, 14, tn); for (const e of [-1, 1]) k.tube('dark', [[e * 0.062, 0.012, 0.099], [e * 0.022, 0.016, 0.113]], 0.005, 4); k.tube('dark', [[-0.025, -0.04, 0.105], [0, -0.047, 0.108], [0.025, -0.04, 0.105]], 0.004, 4); };
		here(13, 2.35, -1.9, -90, () => { K.jizo(k, 0.86); k.solid('muro', 0, 0.4, 0, 0.36, 0.8, 0.34); });
		here(13, 2.45, -1.0, 90, () => { K.jizo(k, 0.74); k.solid('muro', 0, 0.38, 0, 0.34, 0.76, 0.32); }); // de cara a la valla
		here(13, 2.3, -0.05, -70, () => { body(k); k.solid('muro', 0, 0.2, 0, 0.36, 0.4, 0.32); });
		k.at(chain(T(...at(13, 1.62, 0.22)), T(0, 0.10, 0), RY(205), RZ(22)), head);
		k.at(chain(T(...at(13, 1.85, 1.15)), RY(28), T(0, 0.15, 0), RZ(90), T(0, -0.34, 0)), () => K.jizo(k, 0.80));
		k.at(chain(T(...at(13, 2.3, 2.05)), RY(-12), T(0, 0.135, 0), RX(-90), T(0, -0.30, 0)), () => K.jizo(k, 0.70));
		k.at(chain(T(...at(13, 2.5, 0.75)), RY(40), RZ(-34), T(0, -0.16, 0)), () => K.jizo(k, 0.66));
		k.at(chain(T(...at(13, 0.75, 1.7)), T(0, 0.075, 0), RY(-35), RX(-68)), head);
		{ const p = at(13, 0.6, -0.4); k.light(p[0], y0 + 2.6, p[2], [0.62, 0.72, 1], 0.7, 4.5, { always: true }); }
		for (let i = 0; i < 34; i++) { const p = at(13, r.r(1.4, 2.8), r.r(-2.4, 2.6)); k.sphere('stone_cut', p[0], y0 + 0.01, p[2], r.r(0.025, 0.07), 6, { sy: 0.6, ...tn }); }
	}

	// ---- Las muñecas colgadas (celda 37)
	{
		const zc = at(37)[2], cx = at(37)[0];
		const doll = (x, y, z, ry, red, s) => k.at(chain(T(x, y, z), RY(ry), S(s)), () => {
			const body = red ? 'cloth_red' : 'cloth_white', t = red ? { tint: [0.95, 0.85, 0.85] } : { tint: [0.90, 0.88, 0.80] };
			k.sphere('cloth_white', 0, -0.07, 0, 0.068, 14, { tint: [1.05, 0.98, 0.9] });
			k.lathe('rope', 0, -0.142, 0, [[0.030, 0], [0.034, 0.012], [0.030, 0.024]], 10);
			k.lathe(body, 0, -0.38, 0, [[0.002, 0.03], [0.105, 0], [0.060, 0.12], [0.026, 0.245]], 12, { wob: 0.25, ...t });
			for (const e of [-1, 1]) { k.tube(body, [[e * 0.025, -0.16, 0], [e * 0.11, -0.25, 0.01]], [0.022, 0.015], 6, t); k.sphere('dark', e * 0.023, -0.062, 0.064, 0.0085, 6); }
			k.tube('paint_red', [[-0.018, -0.098, 0.061], [0, -0.103, 0.065], [0.018, -0.098, 0.061]], 0.0035, 4);
			if (red) for (let i = 0; i < 12; i++) { const a = 1.9 + i * 0.23; k.tube('paint_black', [[Math.cos(a) * 0.02, -0.004, Math.sin(a) * 0.02], [Math.cos(a) * 0.07, -0.05, Math.sin(a) * 0.07 - 0.005], [Math.cos(a) * 0.072, -0.115, Math.sin(a) * 0.072]], 0.007, 4); }
		});
		for (const [i, dx] of [-1.9, 0.1, 2.0].entries()) {
			const x = cx + dx, y = y0 + 2.60;
			k.tube('bamboo', [[x, y, zc - 3.05], [x, y - 0.03, zc], [x, y, zc + 3.05]], 0.028, 7);
			for (let j = 0; j < 9; j++) {
				const u = -2.4 + j * 0.6 + r.r(-0.15, 0.15), near = Math.abs(u) > 1.4, drop = near ? r.r(0.40, 1.30) : r.r(0.10, 0.30), px = x, py = y - 0.03 - drop;
				k.tube('rope', [[px, y - 0.02, zc + u], [px, py, zc + u]], 0.0035, 3);
				doll(px, py, zc + u, 90 + r.r(-18, 18), (i + j) % 3 === 0, r.r(0.9, 1.2));
			}
		}
		for (const [dx, y, side] of [[-2.4, 1.35, -1], [-0.9, 1.62, -1], [1.1, 1.18, -1], [2.5, 1.50, -1], [-1.6, 1.22, 1], [0.6, 1.55, 1], [1.7, 0.92, 1]]) {
			const z = zc + side * 2.86;
			k.tube('rope', [[cx + dx, y0 + y, z], [cx + dx, y0 + y + 0.42, zc + side * 2.995]], 0.0035, 3);
			doll(cx + dx, y0 + y, z - side * 0.03, side > 0 ? 180 : 0, dx % 2 > 0, 1.1);
		}
		// una caída, boca arriba, en medio del paso
		k.at(chain(T(cx + 0.9, y0 + 0.066, zc + 0.35), RY(40), RX(-90)), () => doll(0, 0.20, 0, 0, true, 1.0));
	}

	// ---- La mesa puesta para dos, en el rincón (celda 6)
	{
		const c = at(6, 1.4, -1.4);
		k.at(chain(T(...c), RY(-45)), () => {
			k.box('rope', 0, 0.006, 0, 1.75, 0.014, 1.55, { tint: [1.5, 1.25, 0.75] });
			for (let i = -8; i <= 8; i++) k.box('rope', i * 0.1, 0.0135, 0, 0.022, 0.003, 1.53, { tint: [1.1, 0.9, 0.55] });
			for (const e of [-1, 1]) k.box('cloth_indigo', 0, 0.018, e * 0.76, 1.76, 0.014, 0.05);
			k.bbox('wood', 0, 0.31, 0, 0.86, 0.045, 0.58, 0.012, { tint: [0.95, 0.62, 0.45] });
			for (const x of [-0.36, 0.36]) for (const z of [-0.23, 0.23]) k.box('wood', x, 0.15, z, 0.06, 0.30, 0.06, { tint: [0.9, 0.6, 0.45] });
			for (const [x, a] of [[-0.64, 6], [0.64, -14]]) k.bbox('cloth_indigo', x, 0.055, x > 0 ? 0.09 : 0, 0.42, 0.085, 0.44, 0.035, { ry: a, tint: [1.7, 1.35, 1.2] });
			for (const e of [-1, 1]) {
				riceBowl(k, e * 0.22, 0.333, 0.05);
				chopsticks(k, e * 0.22, 0.334, 0.18, 90);
				k.lathe('terra', e * 0.30, 0.333, -0.14, [[0.001, 0], [0.026, 0], [0.034, 0.062], [0.029, 0.062], [0.001, 0.012]], 14);
				k.lathe('paint_teal', e * 0.09, 0.333, 0.08, [[0.001, 0], [0.034, 0], [0.056, 0.022], [0.050, 0.022], [0.001, 0.008]], 16);
			}
			k.at(T(0.02, 0.333, -0.14), () => { k.lathe('steel_dark', 0, 0, 0, [[0.001, 0], [0.055, 0], [0.085, 0.045], [0.07, 0.095], [0.03, 0.11], [0.012, 0.125], [0.001, 0.127]], 18); k.tube('steel_dark', [[0.07, 0.045, 0], [0.13, 0.09, 0], [0.15, 0.115, 0]], [0.014, 0.008, 0.006], 7); k.tube('steel_dark', [[-0.055, 0.09, 0], [-0.02, 0.17, 0], [0.04, 0.17, 0], [0.06, 0.09, 0]], 0.006, 5); steam(k, 0.16, 0.12, 0, 0.16, 0.03); });
			k.solid('muro', 0, 0.18, 0, 0.88, 0.36, 0.60);
		});
		const a = at(6, 2.3, -0.9);
		k.at(chain(T(...a), RY(-60)), () => { C.andon(k, { lit: true }); k.sphere('glow_warm', 0, 0.22, 0, 0.055, 10); k.solid('muro', 0, 0.3, 0, 0.23, 0.6, 0.23); });
		k.light(c[0] + 0.25, y0 + 0.95, c[2] + 0.15, [1, 0.66, 0.34], 0.95, 4.2, { always: true });
	}
}
