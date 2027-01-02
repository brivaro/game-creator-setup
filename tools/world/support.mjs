// Nada en el aire: node tools/world/support.mjs [zona]. Unos segundos, sin motor y sin necesidad de generar.
// 1) piezas que no tocan nada que acabe en el suelo  2) bases con una esquina en el aire y postes que no llegan
// 3) matas, árboles y rocas separados del terreno. Usa las medidas de seat.mjs, que es quien los cierra al generar.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os'; import { regions, scatter } from './regions.mjs'; import * as L from './layout.mjs'; import { grow } from './vegetation.mjs'; import { near, islands, judge, seat, settle, heights, lift, FREE, base, gapAt } from './seat.mjs';
const { min, max } = Math, raw = process.argv.includes('--raw') || workerData?.raw; // --raw: antes de asentar, para probar que la regla caza los fallos
function zone(z) {
  const fixed = raw ? 0 : seat(z, regions), { own, S } = near(z, regions), corners = [];
  own.forEach((c, i) => { const j = judge(c, i, own, S); if (j) corners.push({ kind: j.kind, gap: j.gap, at: j.at, mat: c.mat, size: c.b.slice(3).map((v, e) => v - c.b[e]) }); });
  // Una hoja, un pétalo o un billete caídos pueden arquearse: valen a menos de 6 cm de lo que tengan debajo; una brizna de su mata, a 12.
  const fallen = (g) => max(...g.size) < 0.4 && g.size[1] < 0.14 && g.ids.every((i) => /^(ticket|paper|petal|leaf)/.test(own[i].mat)) && g.ids.some((i) => base(own[i]).pts.some((p) => gapAt(S, ...p, i).gap < (own[i].mat === 'leaf_plain' ? 0.12 : 0.06)));
  const loose = islands(own, S).filter((g) => !fallen(g)).map((g) => ({ n: g.ids.length, mats: [...new Set(g.ids.map((i) => own[i].mat))].slice(0, 4), at: [(g.b[0] + g.b[3]) / 2, g.b[1], (g.b[2] + g.b[5]) / 2], size: g.size }));
  return { z, fixed, pieces: own.length, corners, loose };
}
if (!isMainThread) { parentPort.on('message', (z) => (z === null ? process.exit(0) : parentPort.postMessage(workerData.only ? seat(z, regions) : zone(z)))); } else {
  const t0 = Date.now(), only = process.argv.slice(2).find((a) => !a.startsWith('-')), q = Object.keys(regions).filter((z) => !only || z === only).sort((a, b) => regions[b].tris() - regions[a].tris()), N = min(availableParallelism() - 2, 10, q.length), out = [];
  const veg = () => { grow(); const fixed = raw ? 0 : settle(scatter, regions), h = heights(regions), bad = {}; for (const [m, a] of Object.entries(scatter)) { if (FREE.test(m)) continue; for (const M of a) { const e = lift(m, M, h); if (e.hi > 0.06) (bad[m] ||= []).push([e.hi, M[12], M[13], M[14]]); } } return { fixed, bad }; };
  const jobs = Promise.all(Array.from({ length: N }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { raw } }), nx = () => w.postMessage(q.length ? q.shift() : null); w.on('message', (m) => { out.push(m); nx(); }); w.on('error', no); w.on('exit', ok); nx(); }))), v = only ? { fixed: 0, bad: {} } : veg(); await jobs;
  let bad = 0; const s = (p) => `(${p.map((e) => e.toFixed(1)).join(', ')}) s=${L.sAt(p[0], p[2]).toFixed(0)}`, say = (name, l, f) => { if (l.length) bad++; console.log(l.length ? `FALLO ${name}: ${l.length}` : `ok    ${name}`); for (const e of l.slice(0, process.argv.includes('--all') ? 999 : 16)) console.log('   ', f(e)); };
  const C = out.flatMap((o) => o.corners.map((c) => ({ ...c, z: o.z }))).sort((a, b) => b.gap - a.gap), O = out.flatMap((o) => o.loose.map((c) => ({ ...c, z: o.z }))).sort((a, b) => b.size[0] * b.size[2] - a.size[0] * a.size[2]), sz = (e) => e.size.map((n) => n.toFixed(2)).join('×');
  // Lo que se repite sale del mismo sitio del generador: se agrupa por material y tamaño.
  const same = (l, f) => { const m = new Map(); for (const e of l) { const k = f(e); if (!m.has(k)) m.set(k, { ...e, times: 0 }); m.get(k).times++; } return [...m.values()]; }, shape = (c) => `${c.kind || ''}${c.mat || c.mats.join('+')}${[...c.size].sort((a, b) => a - b).map((v) => Math.round(v * 20)).join()}`;
  say('esquinas en el aire', same(C.filter((c) => c.kind === 'corner'), shape), (c) => `${c.times}× ${c.z}:${c.mat} ${sz(c)} · ${(c.gap * 100).toFixed(0)} cm en ${s(c.at)}`); say('postes que no llegan al suelo', same(C.filter((c) => c.kind === 'short'), shape), (c) => `${c.times}× ${c.z}:${c.mat} ${sz(c)} · ${(c.gap * 100).toFixed(0)} cm en ${s(c.at)}`);
  say('piezas que no tocan nada', same(O, shape), (c) => `${c.times}× ${c.z}:${c.mats.join('+')} (${c.n}) ${sz(c)} en ${s(c.at)}`); say('matas y árboles separados del suelo', Object.entries(v.bad), ([m, l]) => { l.sort((a, b) => b[0] - a[0]); return `${m}: ${l.length} · peor ${(l[0][0] * 100).toFixed(0)} cm en ${s(l[0].slice(1))}`; });
  console.log(`${out.reduce((a, o) => a + o.pieces, 0)} piezas · ${out.reduce((a, o) => a + o.fixed, 0)} bases y ${v.fixed} matas asentadas · ${((Date.now() - t0) / 1000).toFixed(1)} s`); console.log(bad ? `\n${bad} avisos` : '\ntodo apoya'); process.exitCode = bad ? 1 : 0;
}
