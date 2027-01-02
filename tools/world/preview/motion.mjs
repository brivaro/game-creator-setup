// El movimiento del Revisor en una tira de fotos, con el GDScript real y sin motor. Uso, desde la raíz y después de build.mjs:
//   node tools/world/preview/motion.mjs andar|parar|girar|correr|bajar|levantarse|quieto [--fps=60] [--tod=golden] [--side=90] [--fov=34] [--only=1,3,5]
// El banco (tools/gdsim) mueve al personaje y devuelve la posición de sus huesos en varios instantes; el visor los pone uno al lado de otro.
//   node tools/world/preview/motion.mjs --catch=frente|espalda|abrigo|encima [--eye=1.6] [--away=1.1]   una captura, vista desde los ojos
//   node tools/world/preview/motion.mjs --check      sin fotos: a 30, 60 y 144 pasos por segundo nada explota, el faldón no atraviesa
//                                                    las piernas ni el suelo, y los pies que pisan no patinan.
import { resolve } from 'node:path'; import { boot, load, frame, sim, cls } from '../../gdsim/engine.mjs'; import { V as M } from '../../gdsim/math.mjs';
const args = process.argv.slice(2), opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] ?? d, ROOT = resolve(import.meta.dirname, '../../..'), API = resolve(ROOT, 'build/api/extension_api-4-8.json');
const ease = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
// Cada guion: velocidad y giro en función del tiempo, lo que se le ordena y los instantes que se fotografían.
const SCRIPTS = {
  andar: { end: 3.4, speed: () => 1.45, shots: [2.0, 2.18, 2.36, 2.54, 2.72, 2.90, 3.08] },
  parar: { end: 4.2, speed: (t) => (t < 2.4 ? 1.9 : 0), shots: [2.35, 2.5, 2.65, 2.8, 3.0, 3.3, 3.9] },
  girar: { end: 3.6, speed: () => 0.9, yaw: (t) => Math.PI * ease((t - 1.6) / 0.55), shots: [1.55, 1.75, 1.95, 2.15, 2.35, 2.6, 3.2] },
  correr: { end: 3.0, speed: () => 3.1, alert: 1, shots: [2.0, 2.12, 2.24, 2.36, 2.48, 2.6, 2.72] },
  bajar: { end: 3.6, speed: (t) => (t < 1.5 ? 3.1 : 4.4), alert: 1, low: (t) => t > 1.5, shots: [1.5, 1.68, 1.84, 2.0, 2.3, 2.7, 3.1] },
  levantarse: { end: 4.0, speed: (t) => (t < 2 ? 4.4 : 2.2 * Math.max(0, 1 - (t - 2) * 1.4)), alert: 1, low: (t) => t < 2, held: (t) => (t > 2.7 ? 'tidy' : ''), shots: [1.95, 2.15, 2.3, 2.5, 2.8, 3.2, 3.9] },
  quieto: { end: 6, speed: () => 0, shots: [1, 2, 3, 4, 5, 6] },
};
const { root: win } = boot(ROOT, API); await frame(2); const Figure = load('res://src/stealth/conductor_figure.gd'), camera = new (cls('Camera3D'))(); win.add_child(camera); camera.make_current();
// Ejecuta un guion y llama a visit(figura, tiempo) tras cada paso.
function play(s, fps, visit) {
  const fig = Figure.build(); win.add_child(fig); let x = 0, z = 0; const dt = 1 / fps;
  for (let n = 0; n < Math.round(s.end * fps); n++) {
    const t = n * dt, yaw = s.yaw ? s.yaw(t) : 0, v = s.speed(t); x -= Math.sin(yaw) * v * dt; z -= Math.cos(yaw) * v * dt;
    fig.position = new M.Vector3(x, 0, z); fig.rotation = new M.Vector3(0, yaw, 0); camera.global_position = new M.Vector3(x + 4, 1.6, z);
    if (s.low) fig.crawl(s.low(t)); fig.hold(s.held ? s.held(t) : '', 5); fig.animate(dt, v, s.alert ?? 0.1); visit(fig, t + dt, dt);
  }
  fig.free();
}
const skinOf = (fig) => { const k = fig._skel; return Array.from({ length: k.get_bone_count() }, (_, i) => { const g = k.get_bone_global_pose(i), r = k.get_bone_global_rest(i).affine_inverse(), m = g.mul(r), b = m.basis; return [b.x.x, b.x.y, b.x.z, 0, b.y.x, b.y.y, b.y.z, 0, b.z.x, b.z.y, b.z.z, 0, m.origin.x, m.origin.y, m.origin.z, 1]; }).flat().map((v) => Math.round(v * 1e5) / 1e5); };

if (args.includes('--check')) {
  let bad = 0; const say = (ok, t) => { if (!ok) { bad++; console.log('  FALLA', t); } };
  for (const [name, s] of Object.entries(SCRIPTS)) for (const fps of [30, 60, 144]) {
    let nan = false, far = 0, under = 0, through = 0, slip = 0, planted = 0, unrest = 0, n = 0; const prev = [null, null];
    play(s, fps, (fig, t, dt) => {
      const k = fig._skel, at = (b) => fig.global_transform.mul(k.get_bone_global_pose(k.find_bone(b))); n++;
      for (let i = 0; i < k.get_bone_count(); i++) { const q = k.get_bone_pose_rotation(i); if (!Number.isFinite(q.x + q.y + q.z + q.w)) nan = true; }
      unrest = Math.max(unrest, fig._coat.unrest); const hips = at('hips').origin;
      for (let c = 0; c < 8; c++) { const p = fig._coat.hem(c); far = Math.max(far, p.distance_to(hips)); under = Math.max(under, -p.y); }
      // Distancia de cada punto del faldón al eje de la espinilla de su lado.
      ['l', 'r'].forEach((q, j) => { const a = at(`shin_${q}`).origin, b = at(`foot_${q}`).origin, ab = b.sub(a); for (let c = 0; c < 8; c++) { const p = fig._coat.hem(c), u = Math.min(1, Math.max(0, p.sub(a).dot(ab) / ab.dot(ab))); through = Math.max(through, 0.045 - p.distance_to(a.add(ab.mul(u)))); }
        // En la parte del ciclo en que pisa, un pie no debería moverse en el mundo.
        const f = (fig._phase + j * 0.5) % 1; if (t > 1 && !s.low && s.speed(t) > 1) { if (f > 0.2 && f < 0.42 && prev[j]) { slip += Math.hypot(b.x - prev[j].x, b.z - prev[j].z); planted += dt; } prev[j] = b; } });
    });
    const mps = planted ? slip / planted : 0; say(!nan, `${name} a ${fps}: giros sin valor`); say(far < 1.35, `${name} a ${fps}: el bajo del abrigo se aleja ${far.toFixed(2)} m de la cadera`); say(under < 0.02, `${name} a ${fps}: el abrigo atraviesa el suelo ${(under * 100).toFixed(1)} cm`); say(through < 0.02, `${name} a ${fps}: el abrigo se mete ${(through * 100).toFixed(1)} cm en la pierna`); say(mps < 0.12, `${name} a ${fps}: el pie que pisa resbala a ${mps.toFixed(2)} m/s`);
    console.log(`${name.padEnd(11)} ${String(fps).padStart(3)} pasos/s · abrigo hasta ${unrest.toFixed(2)} m de su sitio · pie que pisa: ${mps.toFixed(2)} m/s yendo a ${s.speed(1.5).toFixed(2)}`);
  }
  for (const e of new Set(sim.errors)) say(false, e); console.log(bad ? `${bad} fallos` : 'movimiento correcto'); process.exit(bad ? 1 : 0);
}
const WAYS = { frente: 0, espalda: 1, abrigo: 2, encima: 3 }, way = opt('catch', '');
if (way) {
  const { render, scene, cam, light, inPatio } = await import('./stage.mjs'), { chain, T, RY } = await import('../lib.mjs'), eye = +opt('eye', way === 'abrigo' ? 0.95 : 1.6), away = +opt('away', 1.1), s = way === 'espalda' ? 1 : -1;
  const Catch = load('res://src/stealth/catch_scene.gd').$new(), fig = Figure.build(); win.add_child(Catch); win.add_child(fig); fig.position = new M.Vector3(0.12, 0, s * away); fig.rotation = new M.Vector3(0, s > 0 ? 0 : Math.PI, 0);
  camera.global_position = new M.Vector3(0, eye, 0); camera.rotation = new M.Vector3(0, 0, 0); camera.fov = 72; camera.make_current(); if (way === 'encima') { fig.hold('', 5); fig.crawl(true); for (let i = 0; i < 60; i++) fig.animate(1 / 60, 3, 1); } await frame(2);
  const shots = [], every = +opt('every', 0.24); let done = false, next = 0.02, t = 0; Catch.play_way(WAYS[way], camera, fig, 0).then(() => { done = true; }, (e) => { sim.errors.push(e?.stack || String(e)); done = true; });
  while (!done && t < 8) { await frame(1); t += 1 / 60; const c = Catch._cam; if (t >= next && c && !c.$freed && !done) { next += every; const g = c.global_transform, f = g.basis.z.mul(-1), L = Catch._lining; shots.push({ t, eye: g.origin, at: g.origin.add(f), roll: Math.atan2(g.basis.x.y, g.basis.y.y), fov: c.fov, skin: skinOf(fig), pos: fig.global_position, yaw: fig.rotation.y * 180 / Math.PI, glow: Catch._glow.light_energy, gp: Catch._glow.global_position, dark: Catch._rect.color.a, mouth: fig._tongue.visible, body: fig.visible, lining: L && L.visible ? [L.global_position, L.rotation.y * 180 / Math.PI] : null }); } }
  for (const e of new Set(sim.errors)) console.log('ERROR', e); const O = inPatio, W = (v) => [O[0] + v.x, O[1] + v.y, O[2] + v.z]; console.log(shots.map((q) => `${q.t.toFixed(2)}s negro ${q.dark.toFixed(2)}`).join(' · '));
  const list = shots.filter((q) => q.dark < 0.9), pages = list.map((q, i) => scene(cam(`${way}_${String(i).padStart(2, '0')}`, W(q.eye), W(q.at), [opt('tod', 'night')], q.fov, { roll: q.roll }), { add: [...(q.body ? [{ glb: '/assets/world/props/conductor.glb', m: chain(T(...W(q.pos)), RY(q.yaw)), skin: q.skin, hide: q.mouth ? [] : ['tongue_mesh'] }] : []), ...(q.lining ? [{ glb: '/assets/world/props/coat_lining.glb', m: chain(T(...W(q.lining[0])), RY(q.lining[1])) }] : [])], lights: [light(W(q.gp), 2.2, [0.55, 0.92, 0.90], q.glow)] })).map((q, i) => (list[i].lining ? { ...q, w: 964 } : q)); // el forro, en su propia página
  await render(pages, `build/shots/rev/${way}`, { w: 960, h: 540, sheet: 4 }); process.exit(sim.errors.length ? 1 : 0);
}
const name = args.find((a) => !a.startsWith('--')) || 'andar', s = SCRIPTS[name]; if (!s) { console.error(`Guiones: ${Object.keys(SCRIPTS).join(', ')}`); process.exit(2); }
const taken = []; play(s, +opt('fps', 60), (fig, t, dt) => { const i = s.shots.findIndex((q) => Math.abs(q - t) < dt / 2 + 1e-6); if (i >= 0 && !taken[i]) taken[i] = { skin: skinOf(fig), yaw: fig.rotation.y * 180 / Math.PI }; });
for (const e of new Set(sim.errors)) console.log('ERROR', e);
const { render, scene, cam, light, inPatio } = await import('./stage.mjs'), { chain, T, RY } = await import('../lib.mjs'), side = +opt('side', 90), gap = +opt('gap', /bajar|levantarse/.test(name) ? 1.9 : 1.35), pick = opt('only', ''), list = taken.filter((q, i) => q && (!pick || pick.split(',').includes(String(i)))), at = inPatio;
const add = list.map((q, i) => ({ glb: '/assets/world/props/conductor.glb', m: chain(T(at[0] + (i - (list.length - 1) / 2) * gap, at[1], at[2]), RY(side + q.yaw)), skin: q.skin, hide: s.alert === 1 ? [] : ['tongue_mesh'] }));
await render([scene(cam(name, [at[0], at[1] + 1.1, at[2] + +opt('dist', 8.5)], [at[0], at[1] + 0.95, at[2]], [opt('tod', 'golden')], +opt('fov', 60)), { add, lights: [light([at[0], at[1] + 3.4, at[2] + 3.4], 16, [1, 0.94, 0.86], 1.5)] })], 'build/shots/rev', { w: 1900, h: 620, sheet: 0 }); process.exit(0);
