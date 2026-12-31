// Validador del mundo sin motor: node tools/world/check.mjs
// 1) caras coplanares (parpadeo)  2) suelo, altura libre y paso a lo largo del recorrido  3) fugas laterales  4) terreno que asoma por encima de lo pisable
import { humanHand } from './hands.mjs'; import { Kit } from './kit.mjs'; import { BVH, trisOf, Geo } from './lib.mjs'; import { grow } from "./vegetation.mjs"; import { regions, MIRRORS, FIELD_POSTS, scatter } from './regions.mjs'; import { buildTerrain, terrainCollider } from './terrain.mjs'; import * as L from './layout.mjs'; import { story } from './story.mjs'; import { T, RY, chain } from './lib.mjs';
let bad = 0; const fail = (t, a) => { if (a.length) { bad += a.length; console.log(`FALLO ${t}: ${a.length}`); for (const x of a.slice(0, 12)) console.log('   ', x); } else console.log(`ok    ${t}`); };
// 1) Trama vertical de 0,25 m: dos superficies horizontales de distinto material a menos de 8 mm en la misma columna parpadean.
{
  const cell = new Map(), ter = new Map(), ST = 0.25, add = (reg, m, g) => { const p = g.p; for (let i = 0; i < g.i.length; i += 3) { const [a, b, c] = [g.i[i] * 3, g.i[i + 1] * 3, g.i[i + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-6 || ny / l < 0.9) continue; const d = ux * vz - uz * vx; if (Math.abs(d) < 1e-9) continue;
    for (let X = Math.ceil(Math.min(p[a], p[b], p[c]) / ST); X * ST <= Math.max(p[a], p[b], p[c]); X++) for (let Z = Math.ceil(Math.min(p[a + 2], p[b + 2], p[c + 2]) / ST); Z * ST <= Math.max(p[a + 2], p[b + 2], p[c + 2]); Z++) { const x = X * ST + 0.013, z = Z * ST + 0.017, s = ((x - p[a]) * vz - (z - p[a + 2]) * vx) / d, t = ((z - p[a + 2]) * ux - (x - p[a]) * uz) / d; if (s < 0.001 || t < 0.001 || s + t > 0.999) continue; const y = p[a + 1] + uy * s + vy * t, k = X * 200003 + Z, q = cell.get(k); const e = { y, m, reg }; if (q) q.push(e); else cell.set(k, [e]); } } };
  for (const [n, k] of Object.entries(regions)) for (const [m, g] of k.groups) if (!/^leaf|^glass|^water/.test(m)) add(n, m, g); void ter;
  const hits = new Map(); for (const [k, v] of cell) if (v.length > 1) for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(v[i].y - v[j].y) < 0.008 && !(v[i].m === v[j].m && v[i].reg === v[j].reg)) { const X = Math.round(k / 200003), id = [v[i].reg + ':' + v[i].m, v[j].reg + ':' + v[j].m].sort().join(' <-> '); const h = hits.get(id) || { n: 0, at: `${(X * ST).toFixed(1)}, ${v[i].y.toFixed(2)}, ${((k - X * 200003) * ST).toFixed(1)}` }; h.n++; hits.set(id, h); }
  fail('caras coplanares (m² solapados)', [...hits].filter(([, h]) => h.n * ST * ST > 0.2).sort((a, b) => b[1].n - a[1].n).map(([id, h]) => `${(h.n * ST * ST).toFixed(1)} m²  ${id}  en ${h.at}`));
}
// No invadir el tablero de la pasarela con matas ni repetir una frase en los dos espejos.
grow();
const tufts = [...scatter.grass_a, ...scatter.grass_b].filter(m => Math.abs(m[12]+65.2) <= 5.2 && Math.abs(m[14]+79) <= 2.4);
fail('pasarela libre de hierba', tufts.map(m => [m[12],m[14]]));
const mirrors = story.arrozales.filter(o => o.id.startsWith('RoadMirror')).map(o => o.x.vo_lines.sarr[0]);
fail('diálogos de los espejos', mirrors.filter((line,i) => mirrors.indexOf(line) !== i));
// 2 y 3) Física: se recorre la línea con las colisiones reales.
{
  const G = new Geo(), floor = [], wall = []; for (const k of Object.values(regions)) for (const [s, g] of k.cols) { const t = trisOf(g); for (const v of t) (s === 'limite' ? wall : floor).push(v); } for (const v of trisOf(terrainCollider())) floor.push(v); void G; const all = new BVH(new Float32Array(floor.concat(wall))), F = new BVH(new Float32Array(floor)), gates = new Geo(); for (const o of Object.values(story).flat()) if (o.c === 'FlagMover') gates.at(chain(T(...o.p), RY(o.ry || 0)), () => gates.box('col', ...o.body)); const shut = new BVH(new Float32Array(floor.concat(wall, trisOf(gates)))); // con las puertas cerradas
  const hole = [], head = [], block = [], leak = []; const R = L.ROUTE; for (let i = 0; i < R.length - 1; i++) { const p = R[i], q = R[i + 1], t = F.hit([p[0], p[1] + 1.2, p[2]], [0.0001, -1, 0.0001], 6), y = p[1] + 1.2 - t; const w = `s=${p[3].toFixed(0)} (${p.slice(0, 3).map((v) => v.toFixed(1)).join(', ')})`; if (Math.abs(y - p[1]) > 0.45) hole.push(`${w} suelo a ${y.toFixed(2)}`); else { const up = F.hit([p[0], y + 0.3, p[2]], [0.0001, 1, 0.0001], 1.7); if (up < 1.6) head.push(`${w} libre ${(up + 0.3).toFixed(2)} m`); const y2 = y; const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); if (l > 0.01) for (const h of [0.55, 1.4]) { const b = all.hit([p[0], y2 + h, p[2]], d.map((v) => v / l + 1e-5), l); if (b < l) { block.push(`${w} a ${h} m`); break; } }
      const dx = d[0] / (l || 1), dz = d[2] / (l || 1), H = Math.hypot(dx, dz) || 1; if (i % 2 === 0) for (const s of [-1, 1]) { const b = shut.hit([p[0], y2 + 1.0, p[2]], [-dz / H * s + 1e-5, 0.0001, dx / H * s + 1e-5], 46); if (b === Infinity) leak.push(`${w} lado ${s < 0 ? 'izq' : 'der'}`); } } }
  fail('suelo bajo el recorrido', hole); fail('altura libre', head); fail('paso libre entre puntos', block); fail('cierre lateral', leak);
}
// 4) El terreno no puede sobresalir de caminos ni explanadas construidas.
{
  const tris = []; for (const t of buildTerrain()) if (t.step === 2) for (const v of trisOf(t.geo)) tris.push(v); const T = new BVH(new Float32Array(tris)), out = [];
  for (const p of L.PATHS) for (let i = 1; i < p.pts.length - 1; i++) { const a = p.pts[i - 1], b = p.pts[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; for (const e of [-0.95, -0.5, 0, 0.5, 0.95]) { const x = p.pts[i][0] + n[0] * e * p.hw, z = p.pts[i][2] + n[1] * e * p.hw, h = T.hit([x, p.pts[i][1] + 6, z], [0.00001, -1, 0.00001], 12), y = p.pts[i][1] + 6 - h; if (y > p.pts[i][1] - 0.015) out.push(`${p.id} (${x.toFixed(1)}, ${z.toFixed(1)}) terreno ${(y - p.pts[i][1]).toFixed(2)} m sobre el camino`); } }
  fail('terreno bajo los caminos', out);
}
// 6) Caras invertidas: la normal del triángulo y la de sus vértices deben mirar al mismo lado.
{ const m = new Map(); for (const [n, k] of Object.entries(regions)) for (const [mat, g] of k.groups) { if (/^leaf|^flower|^grass|^cloth/.test(mat)) continue; const p = g.p, N = g.n; for (let i = 0; i < g.i.length; i += 3) { const [a, b, c] = [g.i[i] * 3, g.i[i + 1] * 3, g.i[i + 2] * 3], u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...x); if (l < 1e-7) continue; if ((x[0] * (N[a] + N[b] + N[c]) + x[1] * (N[a + 1] + N[b + 1] + N[c + 1]) + x[2] * (N[a + 2] + N[b + 2] + N[c + 2])) / l < -0.6) { const id = `${n}:${mat}`, e = m.get(id) || { n: 0, at: [p[a], p[a + 1], p[a + 2]].map((q) => q.toFixed(1)).join(', ') }; e.n++; m.set(id, e); } } } fail('caras invertidas', [...m].filter(([, e]) => e.n > 12).sort((a, b) => b[1].n - a[1].n).map(([id, e]) => `${e.n} en ${id} p. ej. ${e.at}`)); }
// 7) Manos de persona: del nudillo a la punta, el dedo medio ocupa menos del 52 % de la mano. En la del Revisor pasa del 65 %.
{ const k = new Kit(); humanHand(k, { side: 1, at: T(0, 0, 0), bend: 0, cell: 0.004 }); let tip = 0; for (const g of k.groups.values()) for (let i = 1; i < g.p.length; i += 3) tip = Math.min(tip, g.p[i]); const q = -tip / (0.095 - tip); fail('proporción de los dedos', q > 0.45 && q < 0.52 ? [] : [`el dedo medio ocupa el ${(q * 100).toFixed(0)} % de la mano`]); }
// Desde el camino se debe ver la cara de los diales y el poste no puede invadir el asfalto.
{
  const path = L.PATHS.find((p) => p.id === 'camino'), issues = [];
  for (const [x, , z] of MIRRORS) {
    const gap = Math.min(...path.pts.map((p) => Math.hypot(p[0] - x, p[2] - z))) - path.hw;
    if (gap < 0.4) issues.push('espejo en calzada ' + [x, z].map((n) => n.toFixed(2)));
  }
  const posts = new Geo();
  posts.groups.set('wood_grey', regions.arrozales.groups.get('wood_grey'));
  const timber = new BVH(new Float32Array(trisOf(posts)));
  for (const [x,y,z,d,s,side] of FIELD_POSTS) {
    const base = timber.hit([x + 0.02, y - 0.45, z + 0.01], [0.00001, 1, 0.00001], 1);
    if (base > 0.45) issues.push('base de poste en el aire ' + [x,y,z]);
    if (d < 1.15 || (s > 223.8 && s < 228.2 && side > 0) || y < 2.30) issues.push('poste sin apoyo o delante de la parada ' + [x,y,z]);
  }
  const lock = story.arrozales.find((o) => o.id === 'FieldLock'), front = L.along(L.s('cruce') - 42);
  const a = lock.ry * Math.PI / 180;
  if ((front[0] - lock.p[0]) * Math.sin(a) + (front[2] - lock.p[2]) * Math.cos(a) <= 0) issues.push('diales al dorso de la verja');
  fail('arcén y cara del candado', issues);
}
// La llave debe descansar a la vista en todas las variantes, también entre los libros.
{
  const key = story.apeadero.find(o => o.id === 'WindingKey');
  const furniture = new BVH(new Float32Array(trisOf(regions.apeadero)));
  const issues = [];
  for (const [x,y,z] of [key.p, ...key.x.other_spots.varr]) {
    for (const [dx,dz] of [[0,0],[-0.043,0],[0.043,0],[0,0.06]]) {
      const gap = furniture.hit([x+dx,y+0.7,z+dz], [0.00001,-1,0.00001], 1) - 0.7;
      if (gap < -0.003 || gap > 0.012) {
        issues.push('llave tapada o sin apoyo en ' + [x,y,z] + ' · diferencia ' + gap.toFixed(3));
        break;
      }
    }
  }
  fail('llave de cuerda visible en las tres posiciones', issues);
}
// 5) Laberinto resoluble y con bucles
{ const M = L.MAZE, dead = M.open.filter((o) => o.size === 1).length; fail('laberinto', [...(M.reach < M.n * M.n ? [`solo ${M.reach} celdas accesibles`] : []), ...(M.sol.length < 10 ? [`solución demasiado corta: ${M.sol.length}`] : []), ...(dead > 5 ? [`${dead} callejones sin salida`] : [])]); console.log(`      solución de ${M.sol.length} celdas, ${dead} callejones`); }
console.log(bad ? `\n${bad} avisos` : '\nmundo válido'); process.exitCode = bad ? 1 : 0;
