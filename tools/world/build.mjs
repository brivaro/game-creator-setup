// Genera el mundo completo: node tools/world/build.mjs [--fast]   (--fast omite la oclusión horneada)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os'; import { mkdirSync, writeFileSync, rmSync } from 'node:fs'; import { resolve } from 'node:path';
import { writeGLB, BVH, bakeAO, trisOf, Geo, clamp } from './lib.mjs'; import { MATERIALS } from './materials.mjs'; import { regions } from './regions.mjs'; import { sample, buildTerrain, buildSea, terrainCollider } from './terrain.mjs';
const ROOT = resolve(import.meta.dirname, '../..'), OUT = `${ROOT}/assets/world`, fast = process.argv.includes('--fast');
const names = Object.keys(regions), glass = /^(glass|water|shoji|glow|mirror|steam)/;
const split = (k, name) => { const g = new Geo(), o = new Geo(); for (const [m, v] of k.groups) (/^(glass|shaft|steam)/.test(m) ? g : o).groups.set(m, v); return [{ name, geo: o }, { name: 'glass', geo: g }]; };
function region(n) { // malla fija + colisiones de una zona, con su oclusión
  const k = regions[n], out = split(k, 'geometry');
  if (!fast) { const tr = trisOf(k), b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < tr.length; i += 3) { b[0] = Math.min(b[0], tr[i]); b[1] = Math.min(b[1], tr[i + 2]); b[2] = Math.max(b[2], tr[i]); b[3] = Math.max(b[3], tr[i + 2]); } if ((b[2] - b[0]) * (b[3] - b[1]) < 60000) for (let x = b[0]; x < b[2]; x += 3) for (let z = b[1]; z < b[3]; z += 3) { const h = (a, c) => [a, sample(a, c).h, c], p = h(x, z), q = h(x + 3, z), r = h(x, z + 3), s = h(x + 3, z + 3); tr.push(...p, ...r, ...q, ...q, ...r, ...s); } bakeAO(k, new BVH(new Float32Array(tr)), { skip: (m) => glass.test(m), radius: 2.6 }); }
  for (const [s, g] of k.cols) out.push({ name: `col_${s}-colonly`, geo: g, collider: true });
  return { n, ...writeGLB(`${OUT}/regions/${n}.glb`, out, MATERIALS) };
}
if (!isMainThread) { parentPort.on('message', (n) => (n === null ? process.exit(0) : parentPort.postMessage(region(n)))); } else {
  const t0 = Date.now(), { emit } = await import('./scenes.mjs'); rmSync(`${OUT}/regions`, { recursive: true, force: true }); mkdirSync(`${OUT}/regions`, { recursive: true });
  const q = [...names].sort((a, b) => regions[b].tris() - regions[a].tris()), N = Math.min(availableParallelism() - 1, 8, q.length); let bytes = 0;
  const jobs = Promise.all(Array.from({ length: N }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }); const nx = () => w.postMessage(q.length ? q.shift() : null); w.on('message', (m) => { bytes += m.bytes; nx(); }); w.on('error', no); w.on('exit', ok); nx(); })));
  const ter = buildTerrain(); { // sombra de contacto de los edificios sobre el terreno
    if (!fast) { const all = []; for (const n of names) if (!/^via/.test(n)) for (const v of trisOf(regions[n])) all.push(v); const b = new BVH(new Float32Array(all)); for (const t of ter) if (t.step === 2) { const g = t.geo.group('terrain'), G = new Geo(); G.groups.set('x', { ...g, c: new Array(g.p.length / 3 * 4).fill(1) }); bakeAO(G, b, { radius: 3.2, strength: 0.75 }); const c = G.groups.get('x').c; for (let i = 0; i < g.p.length / 3; i++) g.uv2[i * 2 + 1] = c[i * 4]; } } }
  bytes += writeGLB(`${OUT}/regions/terrain.glb`, [...ter, { name: 'col_hierba-colonly', geo: terrainCollider(), collider: true }], MATERIALS).bytes; bytes += writeGLB(`${OUT}/regions/sea.glb`, buildSea(), MATERIALS).bytes;
  await emit(ROOT, names); await jobs; console.log(`mundo generado en ${((Date.now() - t0) / 1000).toFixed(1)} s · zonas ${(bytes / 1e6).toFixed(1)} MB`);
}
export { clamp, split };
