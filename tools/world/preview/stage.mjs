// Plató del visor: funciones para montar una escena, fotografiarla y juntar las fotos en una sola hoja. Se usa después de build.mjs.
// Lo importan gallery.mjs y cualquier guion de usar y tirar en build/. Ejemplo (build/mira.mjs, se ejecuta desde la raíz):
//   import { render, scene, cam, bridge, revisor } from '../tools/world/preview/stage.mjs';
//   await render([scene(cam('flores', bridge(147, [0, 1.6, -0.6]), bridge(150, [0, 1, -3.1]), ['golden'], 50))], 'build/shots/mira');
import { readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { resolve } from 'node:path';
import * as L from '../layout.mjs'; import { beside, BRIDGE, SCHOOL, railAt } from '../regions.mjs'; import { chain, T, RY, RX, xf } from '../lib.mjs'; import { skinOf, POSES, BONES } from '../conductor.mjs'; import { forward } from '../sculpt.mjs';
const ROOT = resolve(import.meta.dirname, '../../..'); process.chdir(ROOT);
export const base = JSON.parse(readFileSync('build/preview/manifest.json')), P = '/assets/world/props/', DEG = 57.2958, COLD = [0.45, 0.95, 0.92], WARM = [1, 0.72, 0.38];
base.materials.lantern_paper.energy = 0.55;
// --- Puesta en escena
export const light = (p, r, c, e) => ({ p, r, c, e, always: true }), prop = (g, m) => ({ glb: g.includes('/') ? g : `${P}${g}.glb`, m });
export const revisor = (p, ry, pose, o = {}) => ({ add: [{ glb: `${P}conductor.glb`, m: chain(T(...p), RY(ry)), skin: skinOf(pose, o.extra), hide: [...(o.mouth ? [] : ['tongue_mesh']), ...(o.lamp === false ? ['lamp_mesh'] : [])] }], lights: o.lamp === false ? [] : [light(xf(chain(T(...p), RY(ry)), [-0.34, 0.80, -0.22]), 6, COLD, o.glow ?? 0.9)] });
export const headOf = (p, ry, pose) => { const g = forward(BONES, POSES[pose].rot, POSES[pose].move).head; return xf(chain(T(...p), RY(ry)), [g[12] + g[4] * 0.11, g[13] + g[5] * 0.11, g[14] + g[6] * 0.11]); };
export const hand = (eye, at) => { const H = chain(T(...eye), RY(Math.atan2(-(at[0] - eye[0]), -(at[2] - eye[2])) * DEG), T(0.25, -0.05, -0.56)); return [prop('hand_lantern', chain(H, RY(9), RX(6))), prop('lantern', chain(H, T(0, -0.018, -0.026)))]; };
export const onRoad = (s, up = 1.6, lat = 0) => { const q = beside(s, lat || 0.001); return [q.x, L.along(s)[1] + up, q.z]; }, shop = (i, v) => { const q = L.STREET[i]; return xf(chain(T(q.x, q.y + 0.297, q.z), RY(q.side > 0 ? -90 : 90)), v); };
export const bath = (v) => { const q = L.STREET[13]; return xf(chain(T(q.x, q.y - 0.05, q.z), RY(90)), v); }, school = (v) => xf(chain(T(SCHOOL[0], 2.32, SCHOOL[1]), RY(SCHOOL[2])), v), rail = (i, v) => railAt(i, v).p;
export const bridge = (x, v) => { const i = BRIDGE.findIndex((p) => p[0] > x), a = BRIDGE[i - 1], c = BRIDGE[i + 1]; return xf(chain(T(...BRIDGE[i]), RY(Math.atan2(-(c[2] - a[2]), c[0] - a[0]) * DEG)), v); };
export const pier = (z) => { const i = L.MIRAGE.findIndex((p) => p[2] <= z), a = L.MIRAGE[i - 1], b = L.MIRAGE[i], t = (z - a[2]) / (b[2] - a[2]); return { p: [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t), ry: Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * DEG }; };
export const seaTrain = (z) => { const q = pier(z); return prop('/assets/world/models/train_car.glb', chain(T(q.p[0], q.p[1] + 0.95, q.p[2]), RY(q.ry))); };
export const ride = (s) => { const p = L.along(s), n = L.along(s + 2), m = chain(T(...p), RY(Math.atan2(-(n[0] - p[0]), -(n[2] - p[2])) * DEG)), b = chain(m, T(0, 0, -0.32)), f = chain(b, T(0, 0, -0.44), RY(5)); return { add: [prop('bicycle', b), prop('bicycle_bars', f), prop('ride_hands', f)], cam: { eye: xf(m, [0, 1.42, 0]), at: xf(m, [0, 0.98, -4]) } }; };
export const cam = (name, eye, at, tod, fov = 72, o = {}) => ({ name, eye, at, tod, fov, ...o }), known = (n, name = n) => ({ ...base.cams.find((c) => c.name === n), name });
export const scene = (c, ...parts) => ({ cams: [c].flat(), add: parts.flatMap((q) => q.add || []), lights: parts.flatMap((q) => q.lights || []) });

// Retratos del Revisor, siempre en el patio del santuario
export const inPatio = [597.4, 39.98, -352];
export const portrait = (n, pose, eye, o = {}) => { const h = headOf(inPatio, 0, pose), at = o.body ? [inPatio[0], inPatio[1] + (o.y ?? 1.16), inPatio[2]] : h, e = o.body ? eye.map((v, i) => v + inPatio[i]) : eye.map((v, i) => v + h[i]); return scene(cam(n, e, at, [o.night ? 'night' : 'blue'], o.fov || 30), revisor(inPatio, 0, pose, { ...o, glow: o.glow ?? 0.7 }), { lights: [light([e[0] + 0.9, e[1] + 0.9, e[2] - 0.2], 7, [1, 0.92, 0.82], o.key ?? 1.5)] }); };
// --- Fotografiar
const shoot = (args) => new Promise((ok) => { const p = spawn('node', ['tools/world/preview/shot.mjs', ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); let s = ''; p.stdout.on('data', (d) => (s += d)); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => { if (c || /ERROR/.test(s)) { process.exitCode = 1; console.log(args[0], s.split('\n').filter((l) => !/llamadas/.test(l)).slice(0, 4).join('\n')); } ok(); }); });
// scenes: lo que devuelve scene(). ss: cuántas veces más resolución se dibuja antes de reducir; finish en la cámara, acabado de ilustración. Con solo: true, una escena no comparte página (para lo que se mueve entre foto y foto). dir, w y h son los de todas, salvo que una traiga los suyos. sheet: columnas de la hoja (0, sin hoja).
// Las escenas compatibles comparten página, porque cargar el mundo es lo más caro. Hasta cuatro páginas a la vez.
export async function render(scenes, dir = 'build/shots/mira', { w = 1280, h = 720, sheet = 3 } = {}) {
  const pages = []; for (const g0 of scenes) { const g = { dir, w, h, ...g0 }, same = g.solo ? null : pages.find((p) => !p.solo && p.dir === g.dir && p.w === g.w && p.h === g.h && p.ss === g.ss && p.n < 6 && !(g.add || []).some((a) => a.skin && p.add.some((b) => b.skin && Math.hypot(a.m[12] - b.m[12], a.m[14] - b.m[14]) < 25))); if (same) { same.cams.push(...g.cams); same.add.push(...(g.add || [])); same.lights.push(...(g.lights || [])); same.n++; } else pages.push({ ...g, cams: [...g.cams], add: [...(g.add || [])], lights: [...(g.lights || [])], n: 1 }); }
  for (const d of new Set(pages.map((p) => p.dir))) mkdirSync(d, { recursive: true });
  let next = 0; await Promise.all(Array.from({ length: Math.min(Math.max(1, Number.parseInt(process.env.VISOR_JOBS, 10) || 2), 4, pages.length) }, async () => { while (next < pages.length) { const i = next++, p = pages[i], id = `plato_${process.pid}_${i}`; writeFileSync(`build/preview/${id}.json`, JSON.stringify({ ...base, instances: [...base.instances, ...p.add], lights: [...base.lights, ...p.lights], cams: p.cams })); await shoot([p.dir, `--w=${p.w}`, `--h=${p.h}`, `--m=${id}`, ...(p.ss ? [`--q=dpr:${p.ss}`] : [])]); rmSync(`build/preview/${id}.json`); } }));
  if (sheet) { await shoot([dir, `^(${scenes.flatMap((g) => g.cams.map((c) => c.name)).join('|')})\\.jpg$`, '--sheet', `--cols=${sheet}`]); console.log(`${dir}/_hoja.jpg`); } return pages.length;
}
export { shoot };
