// Jugador simulado: anda con la cápsula real, mira, toca y espera. Lo usan campaign.mjs y los guiones de usar y tirar de build/.
import { E, A, G, frame, sim, tap, hold, load, tree } from './engine.mjs'; import { Vector3 } from './math.mjs'; import * as L from '../world/layout.mjs'; import { contacts, ray } from './physics.mjs';
export const v = (p) => (p instanceof Vector3 ? p : new Vector3(...p)), flatD = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Bot {
  constructor(game, log = () => {}) { this.game = game; this.log = log; this.notes = []; this.walked = 0; }
  get me() { return this.game.player; } get at() { return this.me.global_position; } get cam() { return this.me.camera_rig.camera; } flag(f) { return A.GameState.has_flag(f); } node(p) { const n = this.game.get_node_or_null(`World/${p}`); if (!n) throw new Error(`no existe ${p}`); return n; }
  warn(m) { this.notes.push(m); this.log('  aviso:', m); }
  look(p) { p = v(p); const from = this.cam.global_position, d = p.sub(from), base = this.me.is_on_train() ? this.me._train.global_rotation.y : 0; this.me._set_look(Math.atan2(-d.x, -d.z) - base, Math.atan2(d.y, Math.hypot(d.x, d.z))); }
  // Cierra lo que tape la vista: nota, visor de objeto o sello.
  async clear() { for (let i = 0; i < 110; i++) { const g = A.GameState; if (!g.note_open && !g.diary_open && !this.me.is_cinematic()) return; if (g.note_open) { await frame(20); tap('interact'); } await frame(6); } this.warn('algo sigue tapando la vista'); }
  // Va en línea recta hasta p. Devuelve false si no avanza.
  async go(p, o = {}) {
    p = v(p); let best = Infinity, idle = 0, side = 1; const r = o.r ?? 0.45, t0 = sim.time; if (o.run) hold('sprint');
    while (flatD(this.at, p) > r) {
      if (sim.time - t0 > (o.max ?? 120)) { this.stop(); return false; }
      if (o.until?.()) break; if (A.GameState.blocks_player() || this.me.is_cinematic()) { this.stop(); await this.clear(); }
      const d = p.sub(this.at); this.me._set_look(Math.atan2(-d.x, -d.z), o.pitch ?? 0); const V2 = this.me._scripted_move.constructor; this.me.set_scripted_move(new V2(idle > 40 ? side * 0.7 : 0, -1)); const was = this.at; await frame(1); this.walked += flatD(was, this.at);
      const now = flatD(this.at, p); if (now < best - 0.01) { best = now; idle = 0; } else if (++idle > 40 && idle % 50 === 0) side = -side; if (idle > (o.patience ?? 220) || sim.time - t0 > (o.max ?? 120)) { this.stop(); return false; }
    }
    this.stop(); return true;
  }
  // Camino por una rejilla local de 25 cm que respeta la cápsula, los escalones y las puertas cerradas.
  async nav(p, o = {}) {
    p = v(p); if (flatD(this.at, p) < 1.2 || (await this.go(p, { patience: 40, max: 6, ...o }))) return true; const C = 0.25, a = this.at, R = Math.min(18, flatD(a, p) + 9), key = (i, j) => `${i},${j}`, seen = new Map(), up = new Vector3(0, 1, 0), foot = (x, z, y) => { const h = ray(new Vector3(x, y + 0.45, z), new Vector3(x, y - 0.5, z), 1); return h && h.normal.y > 0.7 ? h.point.y : null; }, free = (x, y, z) => !contacts(new Vector3(x, y + 0.06, z), 0.27, 1.66, 1, this.me).some((c) => c.depth > 0.01 && c.n.y < 0.6); void up;
    const start = { i: 0, j: 0, y: a.y, g: 0, f: 0, from: null }, open = [start]; seen.set(key(0, 0), start); let end = null, best = start, bd = flatD(a, p);
    for (let n = 0; open.length && n < 9000; n++) { let b = 0; for (let k = 1; k < open.length; k++) if (open[k].f < open[b].f) b = k; const q = open.splice(b, 1)[0], x = a.x + q.i * C, z = a.z + q.j * C, d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = q; } if (d < (o.r ?? 0.45)) { end = q; break; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const i = q.i + di, j = q.j + dj, k = key(i, j), nx = a.x + i * C, nz = a.z + j * C; if (Math.hypot(nx - a.x, nz - a.z) > R) continue; const g = q.g + Math.hypot(di, dj) * C, old = seen.get(k); if (old && (old.bad || old.g <= g)) continue; const y = foot(nx, nz, q.y); if (y === null || Math.abs(y - q.y) > 0.34 || !free(nx, y, nz)) { if (!old) seen.set(k, { bad: true }); continue; } const e = { i, j, y, g, f: g + Math.hypot(nx - p.x, nz - p.z), from: q }; seen.set(k, e); open.push(e); } }
    if (!end && bd > (o.near ?? 0.6)) return false; const path = []; for (let q = end || best; q; q = q.from) path.unshift(new Vector3(a.x + q.i * C, q.y, a.z + q.j * C)); for (let k = 2; k < path.length; k += 3) if (!(await this.go(path[k], { r: 0.22, patience: 60, max: 6, run: o.run }))) break; if (path.length) await this.go(path.at(-1), { r: 0.25, patience: 40, max: 5 }); return flatD(this.at, p) < (o.r ?? 0.45) + 0.6;
  }
  stop() { const V2 = this.me._scripted_move.constructor; this.me.set_scripted_move(new V2()); hold('sprint', false); }
  // Sigue la línea del recorrido entre dos metros.
  async route(to, o = {}) { let s = A.GameState.progress_m; const here = L.sAt(this.at.x, this.at.z); s = o.from ?? here; const dir = Math.sign(to - s) || 1; for (let d = s + dir * 1.5; dir * (to - d) > 0; d += dir * 2.5) { const p = L.along(Math.min(Math.max(0.6, d), L.ROUTE.at(-1)[3] - 0.6)); if (!(await this.go(p, { r: 0.9, ...o }))) { this.warn(`atasco en s=${d.toFixed(0)} (${this.at.x.toFixed(1)}, ${this.at.y.toFixed(1)}, ${this.at.z.toFixed(1)})`); this.me.teleport_to(v(p).add(new Vector3(0, 0.15, 0)), 0); await frame(3); } if (o.until?.()) return; } }
  center(n) { const s = n.$kids.find((k) => k.$shape); return s ? s.global_position : n.global_position; }
  async ride(to) { hold('move_forward'); let best = Infinity, idle = 0; const end = v(L.along(to)); while (flatD(this.at, end) > 2.2 && this.me.riding()) { const s = L.sAt(this.at.x, this.at.z), p = v(L.along(Math.min(s + 4, to))), d = p.sub(this.at); this.me._set_look(Math.atan2(-d.x, -d.z), 0); const was = this.at; await frame(1); this.walked += flatD(was, this.at); const now = flatD(this.at, end); if (now < best - 0.02) { best = now; idle = 0; } else if (++idle > 400) { this.warn(`la bici se atasca en s=${s.toFixed(0)}`); break; } } hold('move_forward', false); }
  sees(n, c) { const h = ray(this.cam.global_position, c, 5, { areas: true }); return !h || h.body === n; }
  // Se acerca al objeto, lo enfoca y lo usa como lo haría la mano: con el rayo de interacción.
  async use(n, o = {}) {
    if (typeof n === 'string') n = this.node(n); await this.clear(); const c = this.center(n);
    for (const ring of [0, 1.0, 1.5, 0.7, 2.0]) for (let k = 0; k < (ring ? 12 : 1); k++) {
      if (ring) { const a = k / 12 * Math.PI * 2, p = c.add(new Vector3(Math.cos(a) * ring, 0, Math.sin(a) * ring)); if (contacts(p.add(new Vector3(0, this.at.y - p.y + 0.3, 0)), 0.27, 1.4, 1, this.me).length || !(await this.nav(p, { r: 0.3 }))) continue; }
      if (!ring && (this.cam.global_position.distance_to(c) > 2.4 || !this.sees(n, c))) await this.nav(c, { r: 1.15, near: 1.9 });
      for (const dy of [0, 0.25, -0.25]) { this.look(c.add(new Vector3(0, dy, 0))); await frame(2); if (this.me._focused === n) { tap('interact'); await frame(3); this.stop(); return true; } }
    }
    this.warn(`no alcanzo ${n.name} en (${[c.x, c.y, c.z].map((q) => q.toFixed(1)).join(', ')}) desde (${[this.at.x, this.at.y, this.at.z].map((q) => q.toFixed(1)).join(', ')})`); if (o.force !== false) n.interact(this.me); return false;
  }
  async lever(p, solution) { const n = this.node(p); for (let i = 0; i < solution.length; i++) { const l = n.get_child(n.$kids.indexOf(n.$kids.filter((k) => k instanceof G.SwitchLever)[i])); for (let g = 0; g < 12 && l.state !== solution[i]; g++) await this.use(l); } await frame(20); }
  async wait(sec) { await frame(Math.round(sec * 60)); } async until(f, sec = 60, what = '') { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { if (f()) return true; await frame(1); } this.warn(`espera agotada: ${what || f}`); return false; }
}
// Arranca main.tscn como la escena actual.
export async function open(tr, root, mode = 'menu') { A.SceneFlow.boot_mode = mode; const game = load('res://src/world/main.tscn').instantiate(); root.add_child(game); tr.current_scene = game; await frame(2); return game; }
void tree;
