// Todas las pruebas de una vez, con un resumen de sí o no:  node tools/world/prove.mjs [--photos] [--campaign=give|board|ask|home|no] [--only=support,carpentry]
// Cada salida entera queda en build/val/<prueba>.txt. --photos fotografía cada clase de aviso desde los ojos del jugador en build/shots/avisos/_hoja.jpg.
// Van por tandas: lo que ocupa todos los núcleos no coincide con lo demás. Necesita el mundo generado (build.mjs --fast).
import { spawn } from 'node:child_process'; import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1], API = 'build/api/extension_api-4-8.json', W = 'tools/world/', end = arg('campaign') || 'give', only = arg('only')?.split(',');
const T = [
  [['check', 'node', W + 'check.mjs'], ['reach', 'node', W + 'reach.mjs'], ['flood', 'node', W + 'flood.mjs'], ['scripts', 'python3', 'tools/gdcheck.py', API], ['textos', 'python3', 'tools/check_strings.py'], ['audio', 'node', W + 'check_audio.mjs'], ['reglas', 'node', 'tools/gdsim/run.mjs', API, 'gameplay_rules'], ['zonas', 'node', 'tools/gdsim/run.mjs', API, 'story_zones']],
  [['support', 'node', W + 'support.mjs', '--all'], ['motion', 'node', W + 'preview/motion.mjs', '--check'], ['panel', 'node', 'tools/gdsim/debug.mjs', API], ...(end === 'no' ? [] : [['campaign', 'node', 'tools/gdsim/campaign.mjs', API, `--end=${end}`, '--under', '--market', '--school', '--back']])],
  [['carpentry', 'node', W + 'carpentry.mjs', '--all']], [['flicker', 'node', W + 'flicker.mjs', '--all']],
];
mkdirSync('build/val', { recursive: true }); const t0 = Date.now(), res = [];
const run = ([name, cmd, ...a]) => new Promise((ok) => { const t = Date.now(), p = spawn(cmd === 'python3' && process.platform === 'win32' ? 'python' : cmd, a); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (code) => { writeFileSync(`build/val/${name}.txt`, out); const good = code === 0 && !/^\s*(FALLO|FAIL)/m.test(out), last = out.trim().split('\n').at(-1); res.push({ name, good, out }); console.log(`${good ? 'sí' : 'NO'}  ${name.padEnd(10)} ${last.slice(0, 120)}  · ${((Date.now() - t) / 1000).toFixed(0)} s`); ok(); }); });
if (!existsSync(API)) console.log(`Falta ${API}: sin él no se prueban los guiones (ver .agents/skills/godot-engineless-tests).`);
for (const batch of T) await Promise.all(batch.filter((j) => !only || only.includes(j[0])).map(run));
const bad = res.filter((r) => !r.good);
for (const r of bad) { console.log(`\n${r.name}`); for (const l of r.out.split('\n').filter((e, i, L) => /FALLO|FAIL|ERROR/.test(e) || (/^\s{4}/.test(e) && L.slice(0, i).some((v) => /FALLO/.test(v)))).slice(0, 14)) console.log(l.slice(0, 210)); }
if (process.argv.includes('--photos') && bad.length) { const p = spawn('node', [W + 'preview/spots.mjs'], { stdio: ['pipe', 'inherit', 'inherit'] }); p.stdin.end(bad.map((r) => r.out).join('\n')); await new Promise((ok) => p.on('close', ok)); }
console.log(bad.length ? `\n${bad.length} pruebas con avisos` : `\ntodo demostrado en ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad.length ? 1 : 0);
