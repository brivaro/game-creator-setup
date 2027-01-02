// Busca lo que parpadea: dos caras en el mismo plano, en cualquier orientación, que se pisan y se ven. node tools/world/flicker.mjs [zona|pieza] [--all] [--raw]
// --raw enseña el mundo antes de separar las caras: tiene que fallar.
// Con la misma profundidad, la tarjeta elige una u otra en cada píxel y cada fotograma. Ninguna foto fija lo enseña con seguridad; la geometría, sí:
// 1) agrupa triángulos por plano  2) recorta uno contra otro y suma el área que comparten  3) descarta lo que pintan igual  4) descarta lo que otra pieza tapa.
// Dos caras opuestas (la base de un vaso sobre la mesa) no cuentan: solo se dibuja una. Con material de dos caras, sí.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os';
import { BVH, trisOf, Geo, chain, T, RY, I4 } from './lib.mjs'; import { Kit } from './kit.mjs'; import { regions } from './regions.mjs'; import { story } from './story.mjs'; import { PROPS } from './props.mjs'; import { seatAll } from './seat.mjs'; import { addFaces, pairs, visible, unstick, MIN } from './planes.mjs';
const { floor, min, max } = Math;
const RAW = process.argv.includes('--raw') || !!workerData?.raw, ready = async () => { if (!RAW) await seatAll(regions); };
// Todas las caras del mundo montado: zonas ya asentadas y piezas de la historia en su sitio.
export function faces(only) {
  const out = [];
  const add = (...a) => addFaces(out, ...a);
  if (!only || regions[only]) for (const [n, k] of Object.entries(regions)) if (!only || n === only) for (const [m, g] of k.groups) add(n, m, g);
  const cache = new Map(), piece = (v) => { if (!cache.has(v)) { const g = new Kit(); PROPS[v]?.(g); if (!RAW) unstick(g); cache.set(v, g); } return cache.get(v); };
  for (const [zone, l] of Object.entries(story)) { if (only && zone !== only) continue; const go = (o, M0) => { const M = chain(M0, T(...(o.p || [0, 0, 0])), RY(o.ry || 0)); if (o.vis?.[0] && PROPS[o.vis[0]]) for (const [m, g] of piece(o.vis[0]).groups) add(`${zone}:${o.id}`, m, g, o.vis[1] ? chain(M, o.vis[1]) : M); for (const k of o.kids || []) go(k, M); }; for (const o of l) go(o, I4); }
  if (only && PROPS[only]) for (const [m, g] of piece(only).groups) add(only, m, g);
  return out;
}
if (!isMainThread) { await ready(); const F = faces(workerData.only), H = pairs(F, workerData.part, workerData.parts), near = new Geo(), want = H.map((h) => h.at); const C = new Set(want.map((p) => p.map((v) => floor(v)).join())), tr = []; void near;
  for (const f of F) { let use = false; for (let x = floor(min(f.a[0], f.b[0], f.c[0])) - 1; x <= floor(max(f.a[0], f.b[0], f.c[0])) + 1 && !use; x++) for (let y = floor(min(f.a[1], f.b[1], f.c[1])) - 1; y <= floor(max(f.a[1], f.b[1], f.c[1])) + 1 && !use; y++) for (let z = floor(min(f.a[2], f.b[2], f.c[2])) - 1; z <= floor(max(f.a[2], f.b[2], f.c[2])) + 1 && !use; z++) use = C.has(`${x},${y},${z}`); if (use) tr.push(...f.a, ...f.b, ...f.c); }
  const B = tr.length ? new BVH(new Float32Array(tr)) : null; parentPort.postMessage(H.map((h) => { let s = 0; for (const q of h.v) if (!B || visible(B, q)) s += q[2]; return { id: h.id, s, at: h.at, n: h.n }; }).filter((h) => h.s > MIN)); }
else if (process.argv[1] && import.meta.filename === (await import('node:fs')).realpathSync(process.argv[1])) {
  const t = Date.now(), only = process.argv.slice(2).find((a) => !a.startsWith('--')), all = process.argv.includes('--all'); await ready(); const parts = only ? 2 : min(availableParallelism() - 4, 10);
  const out = (await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { only, part, parts, raw: RAW } }); w.on('message', ok); w.on('error', no); })))).flat(), L = await import('./layout.mjs'), sum = new Map();
  for (const h of out) { const e = sum.get(h.id) || { s: 0, k: 0, at: h.at, n: h.n, b: 0 }; e.s += h.s; e.k++; if (h.s > e.b) { e.b = h.s; e.at = h.at; e.n = h.n; } sum.set(h.id, e); }
  const list = [...sum].sort((a, b) => b[1].s - a[1].s), face = (n) => (n[1] > 0.7 ? 'suelo' : n[1] < -0.7 ? 'techo' : 'pared'); console.log(list.length ? `FALLO caras en el mismo plano que se ven: ${list.length} parejas en ${out.length} sitios` : 'ok    ninguna cara comparte plano con otra a la vista');
  for (const [id, h] of list.slice(0, all ? 1e9 : 25)) console.log(`    ${h.s < 0.01 ? (h.s * 1e4).toFixed(0).padStart(5) + ' cm²' : h.s.toFixed(2).padStart(6) + ' m²'}  ${id} · ${face(h.n)} en (${h.at.map((v) => v.toFixed(2)).join(', ')}) s=${L.sAt(h.at[0], h.at[2]).toFixed(0)}${h.k > 1 ? ` · ${h.k} sitios` : ''}`);
  console.log(`${((Date.now() - t) / 1000).toFixed(1)} s`); console.log(list.length ? `\n${list.length} avisos` : '\nnada parpadea'); process.exitCode = list.length ? 1 : 0;
}
