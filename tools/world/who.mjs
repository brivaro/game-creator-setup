// Qué líneas de código crean lo que hay en un punto: node tools/world/who.mjs x y z [radio] [material]
//   o qué líneas crean vértices que no son números: node tools/world/who.mjs --nan
// what.mjs dice qué pieza es; este, dónde se escribe. Las coordenadas son las del mundo, antes de asentar (unos centímetros de margen).
import { Geo } from './lib.mjs';
const NAN = process.argv[2] === '--nan', [x, y, z, R = 0.3, only] = process.argv.slice(2), C = NAN ? [0, 0, 0] : [x, y, z].map(Number), hits = new Map(), vert = Geo.prototype.vert;
if (C.some(Number.isNaN)) { console.log('node tools/world/who.mjs x y z [radio] [material]'); process.exit(1); }
let mat = ''; const group = Geo.prototype.group; Geo.prototype.group = function (m) { mat = m; return group.call(this, m); };
Error.stackTraceLimit = 14;
Geo.prototype.vert = function (g, p, ...rest) {
  const i = vert.call(this, g, p, ...rest), q = g.p.length - 3;
  if (NAN ? !Number.isFinite(g.p[q] + g.p[q + 1] + g.p[q + 2] + g.n.at(-1) + g.uv.at(-1)) : Math.abs(g.p[q] - C[0]) < R && Math.abs(g.p[q + 1] - C[1]) < R && Math.abs(g.p[q + 2] - C[2]) < R && (!only || mat === only)) {
    const at = new Error().stack.split('\n').slice(2).map((l) => l.match(/tools\/world\/([\w.]+:\d+:\d+)/)?.[1]).filter((l) => l && !l.startsWith('lib.mjs')), key = `${mat} ← ${[...new Set(at)].slice(0, 5).join(' ← ')}`;
    hits.set(key, (hits.get(key) || 0) + 1);
  }
  return i;
};
await import('./regions.mjs'); if (NAN) { const { PROPS } = await import('./props.mjs'), { FAUNA } = await import('./fauna.mjs'), { Kit } = await import('./kit.mjs'); for (const f of Object.values({ ...PROPS, ...FAUNA })) f(new Kit()); }
for (const [k, n] of [...hits].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`${String(n).padStart(5)} vértices  ${k}`);
if (!hits.size) console.log(NAN ? 'todos los vértices son números' : 'nada en ese punto: las piezas de la historia (objetos) están en story.mjs y props.mjs');
process.exit(0);
