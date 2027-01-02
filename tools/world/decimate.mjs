// Reduce triángulos de un kit juntando aristas por error cuadrático: la superficie esculpida fina pierde caras donde es lisa
// y las conserva en pliegues, bordes y cambios de color. Cada vértice que queda es uno de los originales, con sus datos.
export function slimGroup(g, target, kc = 2e-6) {
  const n0 = g.p.length / 3;
  if (g.i.length / 3 <= target) return;
  // Une los vértices repetidos (costuras): misma posición, normal y color.
  const seen = new Map(), map = new Int32Array(n0), src = [];
  for (let v = 0; v < n0; v++) {
    const key = `${Math.round(g.p[v * 3] * 2e4)},${Math.round(g.p[v * 3 + 1] * 2e4)},${Math.round(g.p[v * 3 + 2] * 2e4)},${Math.round(g.n[v * 3] * 6)},${Math.round(g.n[v * 3 + 1] * 6)},${Math.round(g.n[v * 3 + 2] * 6)},${Math.round(g.c[v * 4] * 24)},${Math.round(g.c[v * 4 + 1] * 24)}`;
    let w = seen.get(key);
    if (w === undefined) { w = src.length; src.push(v); seen.set(key, w); }
    map[v] = w;
  }
  const N = src.length, P = new Float64Array(N * 3), C = new Float64Array(N * 3), Q = new Float64Array(N * 10);
  for (let v = 0; v < N; v++) for (let e = 0; e < 3; e++) { P[v * 3 + e] = g.p[src[v] * 3 + e]; C[v * 3 + e] = g.c[src[v] * 4 + e]; }
  const tris = [], adj = Array.from({ length: N }, () => new Set());
  for (let i = 0; i < g.i.length; i += 3) {
    const t = [map[g.i[i]], map[g.i[i + 1]], map[g.i[i + 2]]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    for (const v of t) adj[v].add(tris.length);
    tris.push(t);
  }
  let alive = tris.length;
  const normal = (a, b, c) => {
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  const plane = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
  const edges = new Map();
  tris.forEach((t, f) => {
    const n = normal(...t), l = Math.hypot(...n);
    if (l > 1e-14) { const [a, b, c] = n.map((x) => x / l), d = -(a * P[t[0] * 3] + b * P[t[0] * 3 + 1] + c * P[t[0] * 3 + 2]); for (const v of t) plane(v, a, b, c, d, l / 2); }
    for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], key = a < b ? a * N + b : b * N + a, q = edges.get(key); if (q) q.count++; else edges.set(key, { a, b, f, count: 1 }); }
  });
  // Los bordes abiertos pesan: un plano perpendicular a la cara por cada arista suelta.
  const border = new Uint8Array(N);
  for (const { a, b, f, count } of edges.values()) {
    if (count !== 1) continue;
    border[a] = border[b] = 1;
    const n = normal(...tris[f]), ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2];
    const m = [ey * n[2] - ez * n[1], ez * n[0] - ex * n[2], ex * n[1] - ey * n[0]], l = Math.hypot(...m);
    if (l < 1e-14) continue;
    const [x, y, z] = m.map((v) => v / l), d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), w = (ex * ex + ey * ey + ez * ez) * 6;
    plane(a, x, y, z, d, w); plane(b, x, y, z, d, w);
  }
  const shared = (u, v) => { let s = 0; for (const f of adj[u]) if (tris[f].includes(v)) s++; return s; };
  const cost = (u, v) => {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let e = 0;
    for (const q of [u * 10, v * 10]) e += Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9];
    const l2 = (P[u * 3] - x) ** 2 + (P[u * 3 + 1] - y) ** 2 + (P[u * 3 + 2] - z) ** 2;
    const dc = (C[u * 3] - C[v * 3]) ** 2 + (C[u * 3 + 1] - C[v * 3 + 1]) ** 2 + (C[u * 3 + 2] - C[v * 3 + 2]) ** 2;
    return Math.max(0, e) + kc * dc * l2 + 2e-5 * l2 * l2;
  };
  // Montículo con borrado perezoso: cada vértice guarda su mejor vecino.
  const heap = [], ver = new Int32Array(N);
  const push = (it) => { let i = heap.push(it) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= it[0]) break; heap[i] = heap[p]; i = p; } heap[i] = it; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
  const valid = (u, v) => {
    const s = shared(u, v);
    if (!s || (border[u] && (!border[v] || s !== 1))) return false;
    const nu = new Set(), nv = new Set();
    for (const f of adj[u]) for (const w of tris[f]) if (w !== u && w !== v) nu.add(w);
    for (const f of adj[v]) for (const w of tris[f]) if (w !== u && w !== v) nv.add(w);
    let common = 0; for (const w of nu) if (nv.has(w)) common++;
    if (common > s) return false;
    for (const f of adj[u]) {
      const t = tris[f]; if (t.includes(v)) continue;
      const a = normal(...t), b = normal(...t.map((w) => (w === u ? v : w))), la = Math.hypot(...a), lb = Math.hypot(...b);
      if (lb < 1e-12 || (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) < 0.25 * la * lb) return false;
    }
    return true;
  };
  const offer = (u) => {
    let best = Infinity, to = -1;
    const tried = new Set([u]);
    for (const f of adj[u]) for (const v of tris[f]) { if (tried.has(v)) continue; tried.add(v); const c = cost(u, v); if (c < best && valid(u, v)) { best = c; to = v; } }
    ver[u]++;
    if (to >= 0) push([best, u, to, ver[u]]);
  };
  for (let u = 0; u < N; u++) offer(u);
  while (alive > target && heap.length) {
    const [, u, v, at] = pop();
    if (ver[u] !== at) continue;
    if (!adj[v].size || !valid(u, v)) { offer(u); continue; }
    for (const f of [...adj[u]]) {
      const t = tris[f];
      if (t.includes(v)) { for (const w of t) adj[w].delete(f); tris[f] = null; alive--; } else { t[t.indexOf(u)] = v; adj[v].add(f); }
    }
    adj[u].clear(); ver[u]++;
    for (let e = 0; e < 10; e++) Q[v * 10 + e] += Q[u * 10 + e];
    const ring = new Set([v]);
    for (const f of adj[v]) for (const w of tris[f]) ring.add(w);
    for (const w of ring) offer(w);
  }
  // Compacta.
  const id = new Int32Array(N).fill(-1), out = { p: [], n: [], uv: [], c: [], uv2: [], i: [] }, two = g.uv2.length === n0 * 2;
  let next = 0;
  for (const t of tris) {
    if (!t) continue;
    for (const v of t) {
      if (id[v] < 0) {
        id[v] = next++; const s = src[v];
        out.p.push(g.p[s * 3], g.p[s * 3 + 1], g.p[s * 3 + 2]); out.n.push(g.n[s * 3], g.n[s * 3 + 1], g.n[s * 3 + 2]); out.uv.push(g.uv[s * 2], g.uv[s * 2 + 1]); out.c.push(g.c[s * 4], g.c[s * 4 + 1], g.c[s * 4 + 2], g.c[s * 4 + 3]);
        if (two) out.uv2.push(g.uv2[s * 2], g.uv2[s * 2 + 1]);
      }
      out.i.push(id[v]);
    }
  }
  Object.assign(g, out);
}
export const triCount = (k) => [...k.groups.values()].reduce((s, g) => s + g.i.length / 3, 0);
// Deja el kit en unos `target` triángulos, repartidos según lo que pide cada material. kc: cuánto pesa no emborronar el color.
export function slim(k, target, kc) {
  const total = triCount(k);
  if (total > target) for (const g of k.groups.values()) slimGroup(g, Math.max(40, Math.round((target * g.i.length) / 3 / total)), kc);
  return k;
}
