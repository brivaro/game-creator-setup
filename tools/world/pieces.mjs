// Piezas sueltas (objetos y animales), repartidas entre hilos: cada uno pide la siguiente, la construye y escribe su GLB. Lo llama godot.mjs.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os';
import { PROPS } from './props.mjs'; import { FAUNA } from './fauna.mjs'; import { Kit } from './kit.mjs'; import { MATS, parts, shade } from './scenes.mjs'; import { writeGLB } from './lib.mjs'; import { unstick } from './planes.mjs';
const ALL = { ...PROPS, ...FAUNA }, SLOW = /^(mio|jizo|rider|hand_|travel|con_|wall_arm|coat|cat)/; // las esculpidas, primero
function piece(k, dir) { const g = new Kit(); ALL[k](g); unstick(g); if (/^(mio|jizo_child|rider)/.test(k)) shade(g, 0.10, 0.45); else if (!/^(con_lamp|con_cap|coat_lining|wall_arm|print_|night_prints)/.test(k)) shade(g, 0.35, 0.65); writeGLB(`${dir}/${k}.glb`, parts(g, k), MATS); return { k, mats: [...g.groups.keys()] }; }
// Devuelve [pieza, materiales que usa] de todas.
export async function buildPieces(dir) {
  const q = Object.keys(ALL).sort((a, b) => SLOW.test(b) - SLOW.test(a)), out = [], n = Math.min(availableParallelism() - 2, 10, q.length);
  await Promise.all(Array.from({ length: n }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { dir } }), next = () => w.postMessage(q.length ? q.shift() : null); w.on('message', (m) => { out.push([m.k, m.mats]); next(); }); w.on('error', no); w.on('exit', ok); next(); })));
  return out.sort(([a], [b]) => (a < b ? -1 : 1));
}
if (!isMainThread && workerData?.dir) parentPort.on('message', (k) => (k === null ? process.exit(0) : parentPort.postMessage(piece(k, workerData.dir))));
