// Fotografía piezas sueltas sobre un suelo neutro, para mirarlas de cerca antes de colocarlas.
//   import { studio } from '../tools/world/preview/studio.mjs';
//   await studio([['botella', (k) => C.ramune(k), 0.2], ['cubo', (k) => C.bucket(k), 0.35, 40]], 'build/shots/piezas', 4);   // nombre, función, tamaño en metros, giro
import { mkdirSync } from 'node:fs'; import { Kit } from '../kit.mjs'; import { writeGLB, T } from '../lib.mjs'; import { MATS, parts, shade } from '../scenes.mjs'; import { render, scene, cam, prop, light } from './stage.mjs';
export async function studio(items, dir, cols = 5, o = {}) {
  mkdirSync('build/tmp', { recursive: true }); const O = [300, 60, 300], sc = [];
  items.forEach(([name, fn, size = 0.5, yaw = 28, y = 0.5], i) => {
    const k = new Kit(), p = [O[0] + i * 30, O[1], O[2]]; if (!o.noFloor) k.box('concrete', 0, -0.02, 0, 4, 0.04, 4, { tint: [0.62, 0.62, 0.64] }); fn(k); shade(k, 0.3, 0.6); writeGLB(`build/tmp/${name}.glb`, parts(k, name), MATS);
    const d = size * 2.3, a = yaw / 57.3, eye = [p[0] + Math.sin(a) * d, p[1] + size * y + d * (o.pitch ?? 0.38), p[2] + Math.cos(a) * d];
    sc.push(scene(cam(name, eye, [p[0], p[1] + size * y, p[2]], ['noon'], 30), { add: [prop(`/build/tmp/${name}.glb`, T(...p))], lights: [light([p[0] + 1.2, p[1] + 1.6, p[2] + 1.4], 5, [1, 0.95, 0.88], 0.8)] }));
  });
  await render(sc, dir, { sheet: cols, w: o.w || 640, h: o.h || 560 });
}
