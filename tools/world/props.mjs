// Objetos con los que se juega. Cada uno sale como GLB propio en assets/world/props.
import { T, RY, RX, RZ, S, chain, rng, lerp, norm, add, mul } from './lib.mjs'; import * as K from './kit.mjs'; import { wallArm, looseLamp } from './conductor.mjs'; import { humanHand, sleeve, facing } from './hands.mjs'; import * as W from './places.mjs'; import * as D from './details.mjs'; import * as P from './people.mjs';
const slat = (k, w, h, o = {}) => { for (const y of [0.09, h * 0.5, h - 0.08]) k.box('wood_dark', 0, y, 0, w, 0.13, 0.075); for (const e of [-1, 1]) k.box('wood_dark', e * (w / 2 - 0.05), h / 2, 0, 0.10, h, 0.08); const n = Math.round(w / 0.17); for (let i = 1; i < n; i++) k.box('wood', -w / 2 + i * w / n, h / 2, 0, 0.05, h - 0.1, 0.045, { skip: 'ud' }); if (o.seal) K.shimenawa(k, w * 0.9, h * 0.82, 0.08); };
// La tuya con siete años: palma arriba, con el antebrazo desnudo.
const kidHand = (k, bend, thumb) => humanHand(k, { side: -1, at: facing(-1, [0, 0, 0], [0.10, 0.06, -1], [0, 1, 0]), size: 0.74, chubby: 1, bend, thumb, from: [-0.030, -0.045, 0.300], cell: 0.0026 });
export const PROPS = {
  // El eje Y de cada pieza une dos articulaciones. La cámara queda por encima del cuello.
  // Silueta de reflejo. Solo aparece en la cámara del espejo convexo.
  travel_reflection: (k) => {
    const oval = (mat, pos, size, tint) => k.at(chain(T(...pos), S(...size)), () => k.sphere(mat,0,0,0,1,16,{tint}));
    const skin = [1,0.93,0.86], hair = [0.26,0.21,0.19];
    k.cyl('skin',0,0.115,-0.01,0.062,0.052,0.20,16);
    oval('skin',[0,0.216,-0.034],[0.091,0.121,0.100],skin);
    oval('cotton',[0,0.257,-0.011],[0.102,0.103,0.112],hair);
    oval('cotton',[-0.028,0.291,-0.086],[0.071,0.046,0.056],hair);
    oval('skin',[0,0.204,-0.131],[0.013,0.023,0.014],skin);
    for (const e of [-1,1]) {
      oval('skin',[e*0.09,0.205,-0.023],[0.014,0.026,0.017],skin);
      oval('cotton',[e*0.034,0.225,-0.128],[0.015,0.006,0.004],hair);
      k.tube('cotton',[[e*0.14,0,0],[e*0.205,-0.05,0],[e*0.234,-0.285,0.012],[e*0.231,-0.518,-0.023]],0.057,10,{tint:[0.155,0.245,0.42]});
      oval('skin',[e*0.23,-0.574,-0.027],[0.032,0.080,0.05],skin);
    }
  },
  travel_shirt: (k) => {
    k.at(S(1, 1, 0.68), () => k.lathe('cotton', 0, 0, 0, [[0.10, -0.07], [0.19, -0.064], [0.192, -0.04], [0.185, -0.028], [0.16, 0.1], [0.154, 0.14], [0.164, 0.16], [0.169, 0.26], [0.18, 0.35], [0.19, 0.44], [0.162, 0.48], [0.08, 0.51], [0.002, 0.49]], 24, { tint: [0.155, 0.245, 0.42], wob: 0.06 }));
    k.tube('cotton', [[0, -0.055, -0.12], [0, 0.16, -0.111], [0, 0.29, -0.12], [0, 0.44, -0.13]], 0.009, 7, { tint: [0.12, 0.2, 0.34] });
    for (let i = 0; i < 5; i++) k.sphere('paper', 0, 0.01 + i * 0.092, -0.124 + (i === 1 ? 0.004 : 0) - (i > 2 ? 0.01 : 0), 0.006, 8);
  },
  travel_sleeve: (k) => k.lathe('cotton', 0, 0, 0, [[0.001, -0.046], [0.046, -0.033], [0.057, 0], [0.059, 0.06], [0.055, 0.08], [0.064, 0.094], [0.061, 0.12], [0.073, 0.26], [0.07, 0.31], [0.054, 0.341], [0.002, 0.36]], 18, { tint: [0.155, 0.245, 0.42], wob: 0.06 }),
  travel_thigh: (k) => k.lathe('cotton', 0, 0, 0, [[0.002, -0.064], [0.047, -0.056], [0.072, -0.024], [0.078, 0.014], [0.079, 0.06], [0.074, 0.078], [0.082, 0.091], [0.09, 0.23], [0.087, 0.36], [0.085, 0.42], [0.05, 0.46], [0.001, 0.47]], 18, { tint: [0.074, 0.093, 0.125], wob: 0.05 }),
  travel_shin: (k) => k.lathe('cotton', 0, 0, 0, [[0.037, -0.02], [0.06, -0.02], [0.062, 0.026], [0.054, 0.03], [0.059, 0.058], [0.052, 0.076], [0.07, 0.26], [0.066, 0.35], [0.072, 0.42], [0.001, 0.44]], 16, { tint: [0.084, 0.108, 0.141], wob: 0.08 }),
  travel_shoe: (k) => {
    k.at(chain(T(0,0,-0.061), S(1,1,2.4)), () => {
      k.lathe('paper', 0,0,0, [[0.001,-0.096],[0.051,-0.096],[0.056,-0.089],[0.057,-0.07],[0.053,-0.064],[0.001,-0.064]], 24, { tint:[0.7,0.64,0.54] });
      k.lathe('cotton', 0,0,0, [[0.054,-0.065],[0.055,-0.05],[0.052,-0.034],[0.044,-0.021],[0.001,-0.009]], 24, { tint:[0.59,0.52,0.4] });
    });
    k.at(chain(T(0,-0.014,-0.016), S(0.053,0.052,0.088)), () => k.sphere('cotton',0,0,0,1,18,{tint:[0.42,0.36,0.27]}));
    for (let i = 0; i < 4; i++) k.tube('paper', [[-0.032, 0.022 - i * 0.009, -0.062 - i * 0.015], [0.032, 0.024 - i * 0.009, -0.07 - i * 0.015]], 0.003, 5);
  },
  // Figuras, papeles y objetos que se miran a un palmo: details.mjs
  scarecrow: D.scarecrow, jizo_child: P.child, mio: P.mio, telescope: D.telescope, photo: D.photo, ticket: D.ticket, letter: D.letter, note: D.note, notice: D.notice, suitcase: D.suitcase, lock: D.lock,
  stamp_stand: (k) => { k.bbox('wood', 0, 0.80, 0, 0.62, 0.05, 0.42, 0.01); for (const x of [-0.26, 0.26]) for (const z of [-0.16, 0.16]) k.box('wood_dark', x, 0.39, z, 0.045, 0.78, 0.045); k.box('wood_dark', 0, 0.22, 0, 0.52, 0.03, 0.34); k.bbox('paint_red', 0.18, 0.845, 0.02, 0.15, 0.035, 0.11, 0.008); k.box('dark', 0.18, 0.864, 0.02, 0.12, 0.004, 0.08); k.lathe('wood', -0.04, 0.825, 0.04, [[0.055, 0], [0.055, 0.03], [0.022, 0.05], [0.028, 0.09], [0.020, 0.12], [0.001, 0.125]], 16); k.box('paper', -0.20, 0.829, 0.02, 0.15, 0.006, 0.21, { ry: 8 }); k.box('wood', 0, 1.10, -0.18, 0.50, 0.30, 0.02); for (const x of [-0.2, 0.2]) k.box('wood_dark', x, 0.97, -0.18, 0.03, 0.34, 0.03); k.at(chain(T(0, 1.10, -0.168), RX(90)), () => { k.lathe('paint_red', 0, 0, 0, [[0.095, 0], [0.105, 0.002], [0.095, 0.004]], 24); k.lathe('paint_red', 0, 0, 0, [[0.055, 0], [0.062, 0.002], [0.055, 0.004]], 20); }); },
  whistle: (k) => { k.tube('con_button', [[-0.045, 0.014, 0], [0.012, 0.014, 0]], 0.0095, 8); k.at(chain(T(0.020, 0.014, 0), RX(90)), () => k.cyl('con_button', 0, -0.012, 0, 0.019, 0.019, 0.024, 16)); k.box('dark', -0.004, 0.0235, 0, 0.010, 0.003, 0.012); k.tube('cloth_red', Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 5.4 + 0.4; return [0.095 + Math.cos(a) * 0.055, 0.006, Math.sin(a) * 0.045]; }), 0.004, 5); },
  amulet: (k) => { k.bbox('cloth_red', 0, 0.075, 0, 0.066, 0.088, 0.013, 0.005); k.tri('cloth_red', [-0.033, 0.118, 0.006], [0.033, 0.118, 0.006], [0, 0.138, 0.006]); k.box('paint_yellow', 0, 0.072, 0.0072, 0.024, 0.056, 0.002); k.tube('cloth_white', [[0, 0.130, 0], [-0.018, 0.155, 0], [0, 0.185, 0], [0.018, 0.155, 0], [0, 0.130, 0]], 0.0035, 5); },
  temari: (k) => { k.sphere('cloth_red', 0, 0, 0, 0.085, 18); const u = [['paint_yellow', 0], ['cloth_white', 60], ['paint_teal', 120]]; for (const [m, a] of u) k.at(chain(RY(a), RX(28)), () => k.lathe(m, 0, -0.007, 0, [[0.0845, 0], [0.0868, 0.004], [0.0868, 0.010], [0.0845, 0.014]], 28)); for (const [m, a] of u) k.at(chain(RY(a + 30), RX(82)), () => k.lathe(m, 0, -0.004, 0, [[0.0845, 0], [0.0862, 0.003], [0.0845, 0.008]], 28)); },
  pebble_pile: (k) => { const r = rng(33); for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.22, s = r.r(0.028, 0.050), w = r.r(0.65, 1.1); k.sphere('slab', Math.cos(a) * d, 0.02 + (0.22 - d) * 0.42 + r.r(0, 0.02), Math.sin(a) * d, s, 8, { sy: 0.7, tint: [w, w * 0.98, w * 0.94] }); } },
  naruko: (k) => { for (const x of [-1.9, 1.9]) k.cyl('bamboo', x, -0.1, 0, 0.022, 0.018, 1.0, 6); k.tube('rope', [[-1.9, 0.62, 0], [0, 0.50, 0], [1.9, 0.62, 0]], 0.007, 5); for (let i = 0; i < 6; i++) { const x = -1.45 + i * 0.58, y = 0.62 - 0.12 * (1 - (x / 1.9) ** 2); k.box('wood', x, y - 0.075, 0, 0.13, 0.12, 0.014); for (const e of [-1, 1]) for (const q of [-0.03, 0.03]) k.tube('bamboo', [[x + q, y - 0.015, e * 0.014], [x + q, y - 0.115, e * 0.020]], 0.009, 5); } },
  straw_stack: (k) => { const r = rng(21); k.cyl('bamboo', 0, -0.2, 0, 0.03, 0.025, 2.2, 6); for (let j = 0; j < 4; j++) { const y = 0.35 + j * 0.36, R = 0.42 - j * 0.075; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + j * 0.2, q = r.r(0.92, 1.08); k.tube('bamboo', [[Math.cos(a) * 0.05, y + 0.46, Math.sin(a) * 0.05], [Math.cos(a) * R * 0.7 * q, y + 0.12, Math.sin(a) * R * 0.7 * q], [Math.cos(a) * R * q, y - 0.30, Math.sin(a) * R * q]], [0.020, 0.030, 0.016], 4, { tint: [1.6 * q, 1.15 * q, 0.75] }); } k.lathe('rope', 0, y + 0.24, 0, [[0.115, 0], [0.135, 0.02], [0.115, 0.04]], 12); } },
  swim_ring: (k) => K.swimRing(k),
  waterwheel: (k) => K.waterWheel(k), pinwheel_a: (k) => K.pinwheel(k, 0), pinwheel_b: (k) => K.pinwheel(k, 1),
  // Mano derecha cerrada sobre el asa del farol, que cuelga debajo
  hand_lantern: (k) => { humanHand(k, { side: 1, at: facing(1, [0.004, -0.012, -0.026], [0, 0.10, -1], [0, -1, -0.10]), hold: 0.0085, thumb: 1, from: [0.0249, -0.0442, 0.132] }); sleeve(k, [0.022, -0.036, 0.112], [0.062, -0.150, 0.430]); k.tube('bamboo', [[-0.065, -0.012, -0.026], [0.065, -0.012, -0.026]], 0.0085, 10); },
  lantern: (k) => { k.tube('steel_dark', [[-0.055, -0.115, 0], [-0.045, -0.03, 0], [0, 0, 0], [0.045, -0.03, 0], [0.055, -0.115, 0]], 0.0035, 6); k.at(T(0, -0.36, 0), () => K.paperLamp(k, 0.098, 0.235, 'lantern_paper')); for (const e of [-1, 1]) k.tube('bamboo', [[e * 0.063, -0.12, 0], [e * 0.1, -0.24, 0], [e * 0.063, -0.355, 0]], 0.004, 5); k.cyl('wood_dark', 0, -0.39, 0, 0.062, 0.062, 0.018, 14); },
  book: (k) => { k.bbox('cloth_indigo', 0, 0.018, 0, 0.17, 0.036, 0.23, 0.004); k.box('paper', 0.004, 0.018, 0, 0.165, 0.028, 0.222); k.box('paper', 0, 0.037, -0.05, 0.10, 0.001, 0.05); },
  key_wind: (k) => {
    for (const e of [-1,1]) {
      k.lathe('brass', e*0.017,0.005,-0.013, [[0.010,-0.002],[0.011,-0.003],[0.016,-0.003],[0.017,-0.002],[0.017,0.002],[0.016,0.003],[0.011,0.003],[0.010,0.002],[0.010,-0.002]], 36);
      k.tube('brass', [[e*0.012,0.005,0],[0,0.005,0.013]], 0.003,12);
    }
    k.at(chain(T(0,0.005,-0.018),RX(90)), () => k.lathe('brass',0,0,0,[[0.001,0],[0.004,0.003],[0.004,0.027],[0.007,0.029],[0.007,0.032],[0.005,0.034],[0.005,0.06],[0.006,0.061],[0.006,0.067],[0.003,0.067],[0.003,0.056]],24));
  },
  key_station: (k) => {
    k.tube('steel_dark', [[0,0.005,0.055],[0,0.005,-0.022]],0.0042,18);
    k.lathe('steel_dark',0,0,-0.037,[[0.012,0.003],[0.014,0.001],[0.019,0.001],[0.021,0.003],[0.021,0.007],[0.019,0.009],[0.014,0.009],[0.012,0.007],[0.012,0.003]],32);
    for (const z of [-0.014,0.031]) k.at(chain(T(0,0.005,z),RX(90)),()=>k.cyl('brass',0,0,0,0.006,0.006,0.004,20));
    for (const [z,w] of [[0.039,0.011],[0.045,0.008],[0.052,0.016]]) k.box('steel_dark', w/2,0.005,z,w,0.006,0.005);
    k.at(chain(T(0,0.005,-0.059),RZ(90)),()=>k.lathe('brass',0,0,0,[[0.008,-0.001],[0.010,-0.001],[0.010,0.001],[0.008,0.001],[0.008,-0.001]],24));
    k.bbox('paint_red',0,0.004,-0.088,0.030,0.006,0.055,0.002);
    for (const z of [-0.082,-0.089,-0.096]) k.box('brass',0,0.0072,z,0.017,0.0007,0.002);
  },
  coin: (k) => { k.cyl('brass', 0, 0, 0, 0.0135, 0.0135, 0.0025, 18); }, matches: (k) => { k.bbox('paint_red', 0, 0.010, 0, 0.055, 0.020, 0.036, 0.002); k.box('paper', 0, 0.021, 0, 0.040, 0.0015, 0.026); }, crayons: (k) => { k.box('paint_yellow', 0, 0.012, 0, 0.17, 0.024, 0.11); k.box('dark', 0, 0.0245, 0, 0.155, 0.002, 0.095); const c = ['paint_red', 'paint_blue', 'paint_green', 'paint_yellow', 'paint_teal', 'paint_black']; for (let i = 0; i < 9; i++) k.at(chain(T(-0.064 + i * 0.016, 0.029, 0), RX(90)), () => k.cyl(c[i % 6], 0, -0.040, 0, 0.0058, 0.0058, 0.062 + (i * 7 % 5) * 0.004, 8)); },
  radio: (k) => { k.bbox('wood', 0, 0.11, 0, 0.34, 0.22, 0.14, 0.012); k.box('cloth_indigo', -0.06, 0.12, 0.071, 0.17, 0.15, 0.003, { tint: [1.8, 1.4, 0.9] }); k.box('glow_warm', 0.105, 0.16, 0.071, 0.085, 0.035, 0.003); for (const y of [0.055, 0.105]) k.at(chain(T(0.105, y, 0.07), RX(90)), () => k.cyl('steel_dark', 0, 0, 0, 0.017, 0.015, 0.018, 14)); k.tube('steel', [[0.14, 0.22, -0.04], [0.20, 0.50, -0.05]], 0.0025, 5); },
  lever: (k) => { k.box('steel', 0, 0.40, 0, 0.022, 0.80, 0.036); k.tube('steel_dark', [[0, 0.76, 0], [0, 0.98, 0]], 0.019, 10); k.box('steel', 0, 0.70, -0.035, 0.014, 0.20, 0.014); k.cyl('steel_dark', 0, -0.03, 0, 0.045, 0.045, 0.06, 12); },
  lever_frame: (k) => { k.bbox('steel_dark', 0, 0.21, 0, 1.15, 0.42, 0.50, 0.02); k.box('steel', 0, 0.425, 0, 1.10, 0.012, 0.46); for (const x of [-0.36, 0, 0.36]) k.box('dark', x, 0.434, 0, 0.045, 0.008, 0.40); const c = [['paint_red', 1], ['steel_white', 2], ['paint_blue', 3]]; for (let i = 0; i < 3; i++) { k.box('steel_white', -0.36 + i * 0.36, 0.27, 0.255, 0.20, 0.16, 0.008); for (let j = 0; j < c[i][1]; j++) k.box(c[i][0] === 'steel_white' ? 'paint_black' : c[i][0], -0.36 + i * 0.36 + (j - (c[i][1] - 1) / 2) * 0.045, 0.27, 0.262, 0.022, 0.11, 0.004); } },
  dial: (k) => { k.at(RZ(90), () => { k.cyl('steel', 0, -0.03, 0, 0.050, 0.050, 0.06, 20); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; k.box('steel_dark', Math.cos(a) * 0.050, 0, Math.sin(a) * 0.050, 0.004, 0.056, 0.004, { ry: -a * 57.3 }); } }); },
  gate_field: (k) => { for (const y of [0.35, 0.75, 1.15]) k.box('wood_grey', 0, y, 0, 5.2, 0.13, 0.05); for (const x of [-2.55, -0.9, 0.9, 2.55]) k.box('wood_grey', x, 0.75, 0, 0.12, 1.3, 0.09); k.box('wood_grey', -1.7, 0.75, 0.03, 1.8, 0.09, 0.04, { rz: 24 }); k.box('wood_grey', 1.7, 0.75, 0.03, 1.8, 0.09, 0.04, { rz: -24 }); k.box('paint_yellow', 0, 0.98, 0.04, 0.62, 0.20, 0.02); }, gate_slat: (k) => slat(k, 3.0, 2.15), gate_seal: (k) => slat(k, 2.7, 2.2, { seal: true }), gate_wide: (k) => slat(k, 5.3, 2.05), door_slide: (k) => { k.box('wood', 0, 1.0, 0, 2.2, 2.0, 0.05, { grain: 'y' }); for (const e of [-1, 1]) { k.box('glass', e * 0.55, 1.35, 0.03, 0.8, 0.9, 0.012); k.box('wood_dark', e * 0.55, 1.35, 0.03, 0.03, 0.9, 0.03); k.box('wood_dark', e * 0.55, 1.35, 0.03, 0.8, 0.03, 0.03); } k.box('steel_dark', 0.95, 0.95, 0.04, 0.05, 0.16, 0.03); },
  shoji_door: (k) => { k.box('shoji_dim', 0, 1.0, 0, 1.76, 1.96, 0.016); for (const y of [0.03, 0.5, 0.95, 1.4, 1.97]) k.box('wood', 0, y, 0, 1.8, 0.04, 0.04); for (const x of [-0.88, -0.44, 0, 0.44, 0.88]) k.box('wood', x, 1, 0, 0.035, 2.0, 0.036); k.box('wood', 0, 0.25, 0, 1.74, 0.42, 0.024); },
  crossing_bar: (k) => K.crossingBar(k, 5.6), furin_a: (k) => { K.furin(k, 'glass_blue'); K.furinEmblem(k, 'wave'); }, furin_b: (k) => { K.furin(k, 'glass_red'); K.furinEmblem(k, 'flower'); }, furin_c: (k) => { K.furin(k, 'glass_green'); K.furinEmblem(k, 'leaf'); }, furin_d: (k) => { K.furin(k, 'glass_gold'); K.furinEmblem(k, 'sun'); }, toro: (k) => K.toro(k), jizo: (k) => K.jizo(k, 0.8), jizo_head: (k) => K.jizo(k, 0.8),
  mirror_post: (k) => K.mirror(k),
  bell_rope: (k) => { k.lathe('brass', 0, 0, 0, [[0.03, -0.16], [0.10, -0.12], [0.13, 0], [0.10, 0.11], [0.03, 0.15]], 16); const p = []; for (let i = 0; i <= 12; i++) p.push([Math.sin(i * 1.7) * 0.012, -0.15 - i * 0.15, Math.cos(i * 1.7) * 0.012]); k.tube('rope', p, 0.036, 8); k.lathe('cloth_red', 0, -2.12, 0, [[0.05, 0], [0.075, 0.1], [0.04, 0.17]], 10); },
  // Diecisiete ramos atados al pasamanos, uno por verano: del más seco al recién puesto. El origen es el eje del pasamanos; +z, la calzada.
  flowers: (k) => { const r = rng(6); for (let i = 0; i < 17; i++) { const a = i / 16, x = (i - 8) * 0.165, dry = 1 - a, wilt = 0.045 * dry * dry, ink = [lerp(1, 0.62, dry), lerp(1, 0.52, dry), lerp(1, 0.36, dry)], z = 0.062;
    k.at(chain(T(x, 0, z), RZ(r.r(-7, 7)), RX(r.r(2, 8))), () => { const m = i === 16 ? 'cloth_red' : i % 3 === 1 ? 'paint_yellow' : 'petal', n = i === 16 ? 7 : 5 - Math.round(2 * dry);
      k.lathe('paper', 0, -0.17, 0, [[0.010, 0], [0.014, 0.06], [0.021, 0.14], [0.044, 0.235], [0.040, 0.235], [0.018, 0.14]], 12, { tint: [0.95 - 0.25 * dry, 0.92 - 0.32 * dry, 0.86 - 0.42 * dry] }); for (let j = 0; j < 4; j++) { const b = j * 1.7 + i; k.tube('leaf_bamboo_stem', [[Math.cos(b) * 0.004, -0.215, Math.sin(b) * 0.004], [Math.cos(b) * 0.006, -0.10, Math.sin(b) * 0.006]], 0.0028, 4, { tint: [1 + 0.6 * dry, 1 - 0.1 * dry, 0.9] }); }
      for (let j = 0; j < n; j++) { const b = j / n * 6.283 + r.r(0, 0.6), q = j ? 0.034 : 0, h = 0.105 + r.r(0, 0.025) - (j ? 0.012 : 0) - wilt; k.tube('leaf_bamboo_stem', [[0, 0.03, 0], [Math.cos(b) * q * 0.7, 0.085, Math.sin(b) * q * 0.7], [Math.cos(b) * q, h, Math.sin(b) * q]], 0.0022, 4, { tint: [1 + 0.6 * dry, 1 - 0.1 * dry, 0.9] }); k.at(chain(T(Math.cos(b) * q, h, Math.sin(b) * q), RZ(-Math.cos(b) * (24 + 40 * dry)), RX(Math.sin(b) * (24 + 40 * dry))), () => { for (let p = 0; p < 9; p++) k.at(RY(p * 40 + (p % 2) * 9), () => k.quad(m, [-0.0055, 0.002, 0.004], [0.0055, 0.002, 0.004], [0.0075, 0.011 - 0.010 * dry, 0.024], [-0.0075, 0.011 - 0.010 * dry, 0.024], { tint: ink })); k.sphere('paint_yellow', 0, 0.004, 0, 0.0065, 7, { sy: 0.6, tint: [1 - 0.4 * dry, 0.8 - 0.4 * dry, 0.7] }); }); }
      for (let j = 0; j < 3; j++) k.at(chain(T(Math.cos(j * 2.1 + i) * 0.03, 0.055 - wilt * 0.5, Math.sin(j * 2.1 + i) * 0.03), RY(-(j * 2.1 + i) * 57.3), RZ(-34)), () => k.quad('leaf_plain', [0, 0, -0.010], [0.052, 0, -0.004], [0.052, 0, 0.004], [0, 0, 0.010], { tint: [1 + 0.9 * dry, 1 - 0.1 * dry, 1] })); });
    // Lazo que abraza el pasamanos y el ramo, con las puntas colgando
    const c = i === 16 ? 'cloth_red' : 'cloth_white', t = i === 16 ? [1, 1, 1] : [0.72 + 0.2 * a, 0.68 + 0.2 * a, 0.62 + 0.2 * a]; k.tube(c, Array.from({ length: 17 }, (_, j) => { const b = j / 16 * 6.283; return [x + 0.003 * Math.sin(b), Math.sin(b) * 0.040, 0.028 + Math.cos(b) * (Math.cos(b) > 0 ? 0.058 : 0.066)]; }), 0.0042, 5, { tint: t }); for (const e of [-1, 1]) k.quad(c, [x + e * 0.006 - 0.005, -0.10 - r.r(0, 0.04), 0.088], [x + e * 0.022 + 0.005, -0.11 - r.r(0, 0.03), 0.090], [x + e * 0.004 + 0.003, 0.0, 0.088], [x + e * 0.004 - 0.003, 0.0, 0.088], { tint: t }); } },
  cushion: (k) => k.bbox('cloth_red', 0, 0.05, 0, 0.55, 0.09, 0.55, 0.03), umbrella: (k) => { k.tube('bamboo', [[0, 0, 0], [0, 1.05, 0]], 0.012, 6); const n = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; k.tri('cloth_red', [0, 1.02, 0], [Math.cos(b) * 0.62, 0.80, Math.sin(b) * 0.62], [Math.cos(a) * 0.62, 0.80, Math.sin(a) * 0.62]); k.tube('bamboo', [[0, 1.015, 0], [Math.cos(a) * 0.62, 0.795, Math.sin(a) * 0.62]], 0.004, 4); } },
  // Bici, vagoneta, señal y escuela
  bicycle: W.bicycle, bicycle_bars: W.bicycleBars, bicycle_crank: W.bicycleCrank, handcar: W.handcar, handcar_lever: W.handcarLever, signal_mark: W.signalMark, signal_lens: W.signalLens, school_chair: W.schoolChair, chalk_tally: W.chalkTally, chalk_seat: W.chalkSeat, chalk_man: W.chalkMan,
  // Manos: en el manillar y las del recuerdo (la de Mio y la tuya, con siete años)
  ride_hands: (k) => { for (const s of [-1, 1]) { const a = 21.4 * Math.PI / 180, F = [-s * Math.sin(a), 0.10, -Math.cos(a)]; humanHand(k, { side: s, at: facing(s, [s * 0.283, 1.08, 0.187], F, [0, -1, -0.10]), hold: 0.0172, thumb: 1, from: [s * 0.3018, 1.1205, 0.352] }); sleeve(k, [s * 0.303, 1.117, 0.322], [s * 0.292, 1.150, 0.640]); } },
  hand_mio: (k) => { humanHand(k, { side: 1, at: facing(1, [0.006, 0.014, 0.030], [0.96, -0.12, 0.22], [0, -1, 0.05]), size: 0.96, hold: 0.0200, thumb: 0.75, from: [-0.150, 0.070, -0.050] }); sleeve(k, [-0.122, 0.062, -0.040], [-0.88, 0.45, -0.24], 0.038, 0.076); }, hand_kid: (k) => kidHand(k, 34, 0.7), hand_kid_open: (k) => kidHand(k, 5, 0),
  // El Revisor entero está en conductor.mjs; aquí, lo que deja suelto por el mundo.
  wall_arm: (k) => wallArm(k), con_lamp: (k) => looseLamp(k),
};
