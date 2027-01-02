const { round } = Math;
// Piezas de una malla: triángulos unidos por vértices que coinciden. Cada pieza guarda material, caja y vértices.
export function pieces(k) {
  const out = [];
  for (const [mat, g] of k.groups) {
    const n = g.p.length / 3, up = new Int32Array(n), P = g.p, find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, seen = new Map(); for (let i = 0; i < n; i++) up[i] = i;
    for (let i = 0; i < n; i++) { const key = round((P[i * 3] + 800) * 1000) * 4194304 + round((P[i * 3 + 2] + 1400) * 1000) % 4194304 + P[i * 3 + 1] * 1e-7, j = seen.get(key); if (j === undefined) seen.set(key, i); else up[find(i)] = find(j); }
    for (let t = 0; t < g.i.length; t += 3) { const a = find(g.i[t]); up[find(g.i[t + 1])] = a; up[find(g.i[t + 2])] = find(a); }
    const at = new Map(); for (let i = 0; i < n; i++) { const r = find(i); let c = at.get(r); if (!c) { at.set(r, c = { mat, g, v: [], t: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }); out.push(c); } c.v.push(i); for (let e = 0; e < 3; e++) { const q = P[i * 3 + e]; if (q < c.b[e]) c.b[e] = q; if (q > c.b[e + 3]) c.b[e + 3] = q; } }
    for (let t = 0; t < g.i.length; t += 3) at.get(find(g.i[t])).t.push(t);
  }
  return out.filter((c) => c.t.length);
}
