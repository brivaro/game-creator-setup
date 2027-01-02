// Fotografía los avisos de un validador desde los ojos del jugador:  node tools/world/carpentry.mjs --all | node tools/world/preview/spots.mjs [filtro] [máximo] [carpeta]
// Lee cada línea con «en (x, y, z)» y, si la trae, «desde (x, y, z)». Sin ella, busca el punto pisable más cercano con el sitio a la vista. Un encuadre por clase de pieza, no por aviso.
import { readFileSync } from 'node:fs'; import { render, scene, cam } from './stage.mjs'; import * as L from '../layout.mjs';
const [filter = '.', most = 30, dir = 'build/shots/avisos'] = process.argv.slice(2), text = readFileSync(0, 'utf8').split('\n'), V = (t) => t.split(',').map(Number), seen = new Map();
for (const l of text) { const m = l.match(/en \((-?[\d.]+, ?-?[\d.]+, ?-?[\d.]+)\)/); if (!m || !new RegExp(filter).test(l)) continue; const key = l.trim().split(' · ')[0].replace(/^\d+× /, '').replace(/ en \(.*/, ''), from = l.match(/desde \((-?[\d.]+, ?-?[\d.]+, ?-?[\d.]+)\)/); if (!seen.has(key)) seen.set(key, { at: V(m[1]), from: from && V(from[1]), n: 1, key }); else seen.get(key).n++; }
const list = [...seen.values()].slice(0, +most), lost = list.filter((e) => !e.from);
if (lost.length) { // desde lo pisable: el sitio a la vista, a unos tres metros
  const { Worker } = await import('node:worker_threads'), { regions } = await import('../regions.mjs'), { near, seat } = await import('../seat.mjs'), { xf } = await import('../lib.mjs'); void xf;
  const zone = new Map(); for (const e of lost) { const z = e.key.match(/^(\w+)/)[1]; if (regions[z] && !zone.has(z)) { seat(z, regions); zone.set(z, near(z, regions).S); } e.S = zone.get(z); }
  await Promise.all(lost.map(async (e) => { const s = L.sAt(e.at[0], e.at[2]), cells = await new Promise((ok, no) => { const w = new Worker(new URL('../flood.mjs', import.meta.url), { workerData: [s - 9, s + 9, true] }); w.on('message', ok); w.on('error', no); }); let best = null;
    for (const c of cells) { const eye = [c[0], c[1] + 1.55, c[2]], d = e.at.map((v, i) => v - eye[i]), l = Math.hypot(...d); if (l > 9 || l < 0.8) continue; const q = Math.abs(l - 3); if (best && q >= best.q) continue; const h = e.S?.hit(...eye, ...d.map((v) => v / l + 1e-7), l - 0.12); if (!h) best = { q, eye }; } e.from = best?.eye || [e.at[0] + 2.2, e.at[1] + 1, e.at[2] + 2.2]; })); }
const tod = (s) => (s < 260 ? 'noon' : s < 560 ? 'afternoon' : s < 800 ? 'golden' : 'noon');
list.forEach((e, i) => console.log(String(i).padStart(2, '0'), e.key, e.n > 1 ? `· ${e.n} sitios` : '', '·', e.at.join(', ')));
if (list.length) await render(list.map((e, i) => { const l = Math.hypot(...e.at.map((v, k) => v - e.from[k])); return scene(cam(`${String(i).padStart(2, '0')}_${e.key.split(/[: ]/).slice(0, 2).join('_')}`, e.from, e.at, [tod(L.sAt(e.at[0], e.at[2]))], Math.min(60, Math.max(34, 130 / l)))); }), dir, { w: 640, h: 400, sheet: 5 });
process.exit(0);
