// Trocea la malla fija de una zona para que el motor pueda descartar lo que no se ve. Cada pieza va a un trozo según su tamaño y su sitio:
// lo pequeño se deja de dibujar lejos, cuando mide menos de cinco píxeles a 1080p; lo grande se ve siempre. Lo usa build.mjs.
// El nombre de cada nodo dice hasta dónde se dibuja: «geometry_s_3_m2_r48» se retira a 48 m. WorldMaterials pone el rango en Godot y el visor lo imita.
// Un trozo con varios materiales costaría una llamada por material en cada cascada de sombra. Su gemelo «shade_…» junta todo lo opaco en una sola
// malla que solo da sombra, y la visible deja de darla.
import { Geo, T, xf } from './lib.mjs'; import { pieces } from './seat.mjs'; import { MATERIALS } from './materials.mjs';
// Clase, diagonal máxima de la pieza, alcance y lado de la celda, en metros. El alcance es 160 veces la diagonal.
export const CLASSES = [['s', 0.3, 48, 24], ['m', 0.6, 96, 32], ['l', 1.2, 192, 48], ['x', 2.5, 400, 64], ['g', Infinity, 0, 64]];
const ATTR = [['p', 3], ['n', 3], ['uv', 2], ['c', 4], ['uv2', 2]], tag = (v) => (v < 0 ? `m${-v}` : `${v}`);
// Lo que va en la malla de cristal: no proyecta sombra y el sol lo atraviesa.
const CLEAR = /^(glass|shaft|steam)/;
export function chunks(k) {
  const bins = new Map();
  for (const c of pieces(k)) {
    const d = Math.hypot(c.b[3] - c.b[0], c.b[4] - c.b[1], c.b[5] - c.b[2]), [id, , far, cell] = CLASSES.find((q) => d <= q[1]), x = Math.floor((c.b[0] + c.b[3]) / 2 / cell), z = Math.floor((c.b[2] + c.b[5]) / 2 / cell);
    const name = `${CLEAR.test(c.mat) ? 'glass' : 'geometry'}_${id}_${tag(x)}_${tag(z)}${far ? `_r${far}` : ''}`; let b = bins.get(name); if (!b) bins.set(name, b = { name, at: [(x + 0.5) * cell, 0, (z + 0.5) * cell], mats: new Map(), lo: 1e9 }); b.lo = Math.min(b.lo, c.b[1]);
    if (!b.mats.has(c.mat)) b.mats.set(c.mat, []); b.mats.get(c.mat).push(c);
  }
  const out = []; for (const b of [...bins.values()].sort((p, q) => (p.name < q.name ? -1 : 1))) {
    b.at[1] = Math.round(b.lo); const geo = new Geo(), m = T(-b.at[0], -b.at[1], -b.at[2]);
    for (const [mat, list] of b.mats) {
      const g = geo.group(mat), src = list[0].g, used = ATTR.filter(([a]) => src[a].length); for (const [a] of ATTR) g[a] = []; let base = 0;
      for (const c of list) { const at = new Map(); for (const i of c.v) { at.set(i, base++); for (const [a, w] of used) if (a === 'p') g.p.push(...xf(m, [src.p[i * 3], src.p[i * 3 + 1], src.p[i * 3 + 2]])); else for (let e = 0; e < w; e++) g[a].push(src[a][i * w + e]); } for (const t of c.t) g.i.push(at.get(src.i[t]), at.get(src.i[t + 1]), at.get(src.i[t + 2])); }
    }
    out.push({ name: b.name, geo, t: b.at }); const dark = b.name.startsWith('geometry_') && !b.name.startsWith('geometry_s_') ? shade(geo) : null; if (dark) out.push({ name: b.name.replace('geometry_', 'shade_'), geo: dark, t: b.at });
  }
  return out;
}
// Malla de sombra: lo opaco y quieto, fundido y sin repetir vértices; lo recortado o movido por el viento conserva su material.
function shade(geo) {
  const plain = (m) => !MATERIALS[m]?.shader && !MATERIALS[m]?.alpha, list = [...geo.groups].filter(([m]) => MATERIALS[m]?.alpha !== 'blend'); if (list.filter(([m]) => plain(m)).length < 2) return null;
  const out = new Geo(), one = out.group('shade_cast'), at = new Map(); one.bare = true;
  for (const [m, g] of list) { if (!plain(m)) { out.groups.set(m, g); continue; }
    const id = new Uint32Array(g.p.length / 3); for (let i = 0; i < id.length; i++) { const p = [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]], key = p.map((v) => Math.round(v * 5000)).join(); let n = at.get(key); if (n === undefined) { at.set(key, n = one.p.length / 3); one.p.push(...p); one.n.push(0, 1, 0); } id[i] = n; }
    for (let t = 0; t < g.i.length; t += 3) { const a = id[g.i[t]], b = id[g.i[t + 1]], c = id[g.i[t + 2]]; if (a !== b && b !== c && a !== c) one.i.push(a, b, c); } }
  return out;
}
