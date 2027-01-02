// Banco de pruebas sin motor: ejecuta en Node los scripts reales del juego. Uso, desde la raíz y después de build.mjs:
//   node tools/gdsim/run.mjs <extension_api.json> [suite ...]     suites: las src/tests/suite_*.gd (gameplay_rules, story_zones…)
// Encuentra errores de lógica, nodos y señales. No sustituye a Godot: ni maquetación, ni imagen, ni tacto, ni rendimiento.
import { resolve } from 'node:path'; import { boot, load, frame, sim } from './engine.mjs';
const [apiPath, ...names] = process.argv.slice(2), root = resolve(import.meta.dirname, '../..');
if (!apiPath) { console.error('Falta la ruta de extension_api.json (ver tools/gdcheck.py)'); process.exit(2); }
const { root: win } = boot(root, apiPath), list = names.length ? names : ['gameplay_rules', 'story_zones']; let bad = 0;
await frame(2);
for (const n of list) {
  const from = sim.errors.length, t = Date.now(), suite = load(`res://src/tests/suite_${n}.gd`).$new(); win.add_child(suite); let done = false, failed = 0; suite.run().then((r) => { failed = r; done = true; }, (e) => { sim.errors.push(`la prueba se interrumpe: ${e?.stack || e}`); done = true; });
  while (!done && Date.now() - t < 110000) await frame(1); if (!done) sim.errors.push('la prueba no ha terminado'); suite.free(); const errs = sim.errors.slice(from), cnt = new Map(); for (const e of errs) cnt.set(e, (cnt.get(e) || 0) + 1);
  for (const [e, c] of [...cnt].slice(0, 40)) console.log('  ', e, c > 1 ? `(×${c})` : ''); console.log(`${n}: ${Math.max(failed, errs.length)} fallos en ${((Date.now() - t) / 1000).toFixed(1)} s`); bad += errs.length + failed;
}
process.exit(bad ? 1 : 0);
