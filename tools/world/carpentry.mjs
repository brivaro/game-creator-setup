// Carpintería: que lo construido tenga sentido. node tools/world/carpentry.mjs [zona] [--all]. Sin motor y sin necesidad de generar.
// 1) postes que cuelgan del tejado sin llegar al suelo  2) ventanas y puertas que otro muro corta o tapa
// 3) muebles con tapa y frente a los que les falta un costado  4) caras que faltan: desde donde se pisa se ve el revés de una pieza
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os';
import { regions } from './regions.mjs'; import * as L from './layout.mjs'; import { near, base, gapAt, isGround, seat } from './seat.mjs'; import { xf } from './lib.mjs'; import { MATERIALS } from './materials.mjs';
const { abs, min, max, hypot, floor, round, ceil, sqrt, cos, sin, PI } = Math;
const CLEAR = /^(shaft|steam|mist|glow|glass|glint|water|paddy|shoji)/, SOFT = /^(leaf|cloth|rope|paper|petal|velvet|bamboo_leaf|grass|flower|hair|terrain)/, two = (m) => !!MATERIALS[m]?.two, seeThrough = (m) => CLEAR.test(m) || MATERIALS[m]?.alpha === 'blend';
const turn = (m, v) => [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2]);
// Rayo entre dos puntos contra lo macizo. skip: piezas que no cuentan.
const ray = (S, own, a, d, t, skip) => { let o = a, left = t, gone = 0; for (let k = 0; k < 8; k++) { const h = S.hit(o[0], o[1], o[2], d[0] + 1e-7, d[1] + 1e-7, d[2] + 1e-7, left); if (!h) return null; if (!(h.id >= 0 && (seeThrough(own[h.id].mat) || skip?.(h.id)))) return { ...h, t: gone + h.t }; const go = h.t + 2e-4; gone += go; left -= go; if (left <= 0) return null; o = o.map((v, i) => v + d[i] * go); } return null; };

// 1) Un poste es rígido, esbelto y vertical. Si no toca nada por abajo ni por los lados, cuelga.
function posts(own, S) {
  const out = []; own.forEach((c, n) => {
    if (SOFT.test(c.mat) || seeThrough(c.mat)) return; const h = c.b[4] - c.b[1]; if (h < 0.9) return; const b = base(c); if (!b.pts.length || b.size > 0.45 || b.size < 0.07 || h < 4 * b.size) return;
    const wide = hypot(c.b[3] - c.b[0], c.b[5] - c.b[2]); if (wide > b.size * 2.2 + 0.05) return; // en diagonal o con brazos: no es un poste
    const g = b.pts.map((p) => gapAt(S, ...p, n)); if (!g.every((e) => e.gap > 0.12)) return; const gap = min(...g.map((e) => e.gap)); if (gap > 3.5) return;
    const m = [(c.b[0] + c.b[3]) / 2, 0, (c.b[2] + c.b[5]) / 2], side = [0.02, 0.15, 0.3, 0.45].some((u) => Array.from({ length: 8 }, (_, i) => i * PI / 4).some((a) => S.hit(m[0], c.b[1] + h * u, m[2], cos(a) + 1e-6, 1e-6, sin(a) + 1e-6, b.size / 2 + 0.12, n)));
    if (!side) out.push({ at: [m[0], c.b[1], m[2]], gap, mat: c.mat, size: [wide, h] });
  }); return out;
}
// 2) Cerca del hueco, por cada lado, se barre de jamba a jamba. Lo que corta a la misma altura de arriba abajo es un muro o un poste atravesado.
function holes(k, own, S) {
  const out = []; for (const o of k.holes) {
    const W = o.x1 - o.x0, H = o.y1 - o.y0, rows = 9; if (W < 0.3 || H < 0.3) continue; const P = (x, y, z) => xf(o.m, [x, y, z]); let worst = null;
    for (const s of [1, -1]) for (const off of [0.045, 0.085, 0.14]) { const z = s * (o.th / 2 + off), bins = new Map(), x0 = o.x0 + 0.09, x1 = o.x1 - 0.09, D = turn(o.m, [1, 0, 0]), E = D.map((v) => -v);
      for (let r = 0; r < rows; r++) { const y = o.y0 + 0.10 + (H - 0.2) * r / (rows - 1), seen = new Set(); for (const [a, d, q] of [[x0, D, 1], [x1, E, -1]]) { const h = ray(S, own, P(a, y, z), d, x1 - x0, (i) => SOFT.test(own[i].mat)); if (!h) continue; const at = a + q * h.t, b = round(at / 0.08); for (const e of [b - 1, b, b + 1]) if (!seen.has(e)) { seen.add(e); const c = bins.get(e) || { n: 0, at, id: h.id }; c.n++; bins.set(e, c); } } }
      for (const c of bins.values()) if (c.n >= rows - 1 && (!worst || c.n > worst.n)) worst = { ...c, z, kind: 'corta' };
      // Tapada: una plancha pegada por delante.
      let cover = 0, id = -9; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const h = ray(S, own, P(o.x0 + 0.1 + (W - 0.2) * i / 8, o.y0 + 0.1 + (H - 0.2) * j / 6, s * (o.th / 2 + 0.035)), turn(o.m, [0, 0, s]), 0.12, (q) => SOFT.test(own[q].mat)); if (h) { cover++; id = h.id; } } if (cover / 63 > 0.45 && cover / 63 < 0.97 && !worst) worst = { kind: `tapa el ${round(cover / 0.63)} %`, at: (o.x0 + o.x1) / 2, id, z }; }
    // Un listón de menos de 5 cm es de la propia ventana, no un muro ni un poste.
    if (worst) { const c = own[worst.id]; if (c && min(c.b[3] - c.b[0], c.b[5] - c.b[2]) < 0.05 && max(c.b[3] - c.b[0], c.b[5] - c.b[2]) < 0.15) continue; out.push({ at: P(worst.at, (o.y0 + o.y1) / 2, worst.z), door: o.door, kind: worst.kind, mat: c ? c.mat : 'otra zona', size: [W, H], by: c ? [c.b[3] - c.b[0], c.b[4] - c.b[1], c.b[5] - c.b[2]] : null }); }
  } return out;
}
// 3) Mueble: una tapa a la altura de una mesa. Con un largo cerrado y el otro cerrado o contra la pared, los costados también van cerrados.
function furniture(own, S) {
  const out = []; own.forEach((c, n) => {
    const t = c.b[4] - c.b[1]; if (t > 0.10 || t < 0.006 || SOFT.test(c.mat) || seeThrough(c.mat)) return; const P = c.g.p, top = c.v.filter((i) => P[i * 3 + 1] > c.b[4] - 0.02).map((i) => [P[i * 3], P[i * 3 + 2]]); if (top.length < 4 || top.length > 400) return;
    // Rectángulo de menor área que la contiene.
    let R = null; for (let a = 0; a < 90; a += 3) { const u = [cos(a / 57.2958), sin(a / 57.2958)], x = top.map((p) => p[0] * u[0] + p[1] * u[1]), y = top.map((p) => -p[0] * u[1] + p[1] * u[0]), q = { u, x0: min(...x), x1: max(...x), y0: min(...y), y1: max(...y) }; q.s = (q.x1 - q.x0) * (q.y1 - q.y0); if (!R || q.s < R.s - 1e-4) R = q; }
    const w = R.x1 - R.x0, d = R.y1 - R.y0, long = max(w, d), deep = min(w, d); if (deep < 0.22 || long < 0.6 || long > 5 || deep > 1.3 || long < deep * 1.25) return;
    const at = (x, y, h) => [x * R.u[0] - y * R.u[1], h, x * R.u[1] + y * R.u[0]], cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, y1 = c.b[1] - 0.01, flat = w >= d, floorHit = [0.3, 0.5, 0.7].map((u) => S.hit(...at(R.x0 + w * u, cy, y1), 1e-6, -1, 1e-6, 1.5, n)); let y0 = 1e9; for (const h of floorHit) if (h) y0 = min(y0, y1 - h.t); const H = y1 - y0; if (H < 0.3 || H > 1.25) return;
    const side = (k) => { // 0 y 1, los largos; 2 y 3, los costados
      const isLong = k < 2, s = k % 2 ? 1 : -1, alongX = isLong === flat, reach = (isLong ? deep : long) / 2 - 0.02; let hit = 0, all = 0, wall = 0, free = 0;
      for (let i = 1; i < 8; i++) for (let j = 0; j < 6; j++) { const u = i / 8, y = y0 + 0.10 + (H - 0.14) * j / 5, p = alongX ? [R.x0 + w * u, s > 0 ? R.y1 + 0.02 : R.y0 - 0.02] : [s > 0 ? R.x1 + 0.02 : R.x0 - 0.02, R.y0 + d * u], v = alongX ? [0, -s] : [-s, 0], D = at(v[0], v[1], 0), O = at(p[0], p[1], y); all++; const h = ray(S, own, O, D, min(reach, isLong ? 0.2 : 0.16)); if (h) hit++; const N = D.map((e) => -e), out = ray(S, own, O.map((v, e) => v + D[e] * 0.05), N, 0.5, (q) => q === n); if (out && out.t < 0.19) wall++; if (!ray(S, own, O, N, 0.45)) free++; }
      return { shut: hit / all, wall: wall / all, free: free / all, s, alongX }; }, q = [0, 1, 2, 3].map(side);
    const closed = (e) => e.shut > 0.7 || e.wall > 0.7; if (!(closed(q[0]) && closed(q[1]) && (q[0].shut > 0.7 || q[1].shut > 0.7))) return;
    for (const e of [q[2], q[3]]) if (e.shut < 0.4 && e.free > 0.5) out.push({ at: e.alongX ? at(cx, e.s > 0 ? R.y1 : R.y0, (y0 + y1) / 2) : at(e.s > 0 ? R.x1 : R.x0, cy, (y0 + y1) / 2), mat: c.mat, size: [long, H, deep] });
  }); return out;
}
// 4) Desde la altura de los ojos, en todas direcciones: la primera cara maciza que se ve no puede ser un revés.
// Una lámina con sus dos caras a menos de 3 cm está completa: el revés no se dibuja y se ve la otra.
const DIRS = Array.from({ length: 320 }, (_, i) => { const y = 1 - (i + 0.5) / 160, r = sqrt(1 - y * y), a = i * 2.399963; return [cos(a) * r, y, sin(a) * r]; });
function backs(own, S, eyes) {
  const by = new Map(); for (const e of eyes) for (const d of DIRS) { const h = ray(S, own, e, d, 16); if (!h || !h.back || h.id < 0 || h.t < 0.05) continue; const c = own[h.id]; if (two(c.mat) || c.mat === 'terrain') continue; if (S.hit(...e.map((v, i) => v + d[i] * (h.t - 5e-4)), d[0] + 1e-7, d[1] + 1e-7, d[2] + 1e-7, 0.03, -9, true)) continue; let q = by.get(h.id); if (!q) by.set(h.id, q = { n: 0, eyes: new Set(), t: 1e9 }); q.n++; q.eyes.add(e); if (h.t < q.t) { q.t = h.t; q.at = e.map((v, i) => v + d[i] * h.t); q.from = e; } }
  return [...by].filter(([, q]) => q.n > 4).map(([id, q]) => { const c = own[id]; return { at: q.at, from: q.from, mat: c.mat, n: q.n, eyes: q.eyes.size, size: [0, 1, 2].map((i) => c.b[i + 3] - c.b[i]) }; });
}
if (!isMainThread) {
  parentPort.on('message', (z) => { if (z === null) process.exit(0); const k = regions[z]; seat(z, regions); const { own, S } = near(z, regions), B = own.reduce((b, c) => b.map((v, i) => (i < 3 ? min(v, c.b[i]) : max(v, c.b[i]))), [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]), eyes = workerData.cells.filter((p) => p[0] > B[0] - 3 && p[0] < B[3] + 3 && p[2] > B[2] - 3 && p[2] < B[5] + 3).map((p) => [p[0], p[1] + 1.55, p[2]]); parentPort.postMessage({ z, posts: posts(own, S), holes: holes(k, own, S), furniture: furniture(own, S), backs: backs(own, S, eyes), n: [own.length, k.holes.length, eyes.length] }); });
} else if (process.argv[1] && import.meta.filename === (await import('node:fs')).realpathSync(process.argv[1])) {
  const t0 = Date.now(), only = process.argv.slice(2).find((a) => !a.startsWith('-')), all = process.argv.includes('--all'), cpu = min(availableParallelism() - 3, 11), END = L.ROUTE.at(-1)[3], walk = (a, b) => new Promise((ok, no) => { const w = new Worker(new URL('./flood.mjs', import.meta.url), { workerData: [a, b, true] }); w.on('message', ok); w.on('error', no); });
  const cells = (await Promise.all(Array.from({ length: cpu }, (_, i) => walk(END / cpu * i - (i ? 6 : 0), END / cpu * (i + 1) + 6)))).flat().filter(([x, , z]) => round(x * 4) % 6 === 0 && round(z * 4) % 6 === 0), q = Object.keys(regions).filter((z) => !only || z === only).sort((a, b) => regions[b].tris() - regions[a].tris()), out = [];
  await Promise.all(Array.from({ length: min(cpu, q.length) }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { cells } }), nx = () => w.postMessage(q.length ? q.shift() : null); w.on('message', (m) => { out.push(m); nx(); }); w.on('error', no); w.on('exit', ok); nx(); })));
  let bad = 0; const spot = (p) => `(${p.map((v) => v.toFixed(2)).join(', ')}) s=${L.sAt(p[0], p[2]).toFixed(0)}`, sz = (l) => l.map((v) => v.toFixed(2)).join('×'), say = (name, key, f) => { const l = out.flatMap((o) => o[key].map((e) => ({ ...e, z: o.z }))); if (l.length) bad++; console.log(l.length ? `FALLO ${name}: ${l.length}` : `ok    ${name}`); for (const e of l.sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, all ? 1e9 : 20)) console.log('   ', f(e)); };
  say('postes que cuelgan sin llegar al suelo', 'posts', (e) => `${e.z}:${e.mat} ${sz(e.size)} · ${(e.gap * 100).toFixed(0)} cm en ${spot(e.at)}`);
  say('ventanas y puertas cortadas o tapadas', 'holes', (e) => `${e.z} ${e.door ? 'puerta' : 'ventana'} ${sz(e.size)} · la ${e.kind} ${e.mat}${e.by ? ' ' + sz(e.by) : ''} en ${spot(e.at)}`);
  say('muebles sin costado', 'furniture', (e) => `${e.z}:${e.mat} ${sz(e.size)} en ${spot(e.at)}`);
  say('caras que faltan: se ve el revés', 'backs', (e) => `${e.z}:${e.mat} ${sz(e.size)} · ${e.n} miradas desde ${e.eyes} sitios en ${spot(e.at)}, desde ${spot(e.from)}`);
  const n = (i) => out.reduce((a, o) => a + o.n[i], 0); console.log(`${n(0)} piezas, ${n(1)} huecos y ${n(2)} puntos de vista en ${((Date.now() - t0) / 1000).toFixed(1)} s`); console.log(bad ? `\n${bad} avisos` : '\ntodo encaja'); process.exitCode = bad ? 1 : 0;
}
