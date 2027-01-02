// Trabajo en paralelo sin pisarse: cada tarea en su copia del proyecto, turnos para lo pesado y unión a tres bandas.
//   node tools/work/zone.mjs new <carpeta> <nombre...>     una copia por tarea, más la base común (_base)
//   node tools/work/zone.mjs turn <carpeta> -- <orden>     espera turno (4 a la vez) y ejecuta: generar, fotografiar, campaña
//   node tools/work/zone.mjs diff <carpeta> <nombre>       ficheros fuente que ha cambiado
//   node tools/work/zone.mjs merge <carpeta> <nombre>      los trae aquí; lo que choque queda en build/merge para resolverlo a mano
// La carpeta va fuera del proyecto. Nunca toca Git: usa git merge-file solo para comparar ficheros.
import { spawnSync, execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs'; import { dirname, join, resolve, relative } from 'node:path';
const ROOT = resolve(import.meta.dirname, '../..'), [cmd, dir, ...rest] = process.argv.slice(2), W = dir && resolve(dir), SLOTS = 4;
// Fuente: lo que se edita a mano. Lo generado se rehace después de unir.
const SOURCE = [/^tools\//, /^src\/(?!world\/regions\/|world\/world\.tscn)/, /^config\/(?!lighting_presets\/)/, /^assets\/shaders\//, /^game\/(?!refs\/|arte\/|steam\/)/, /^docs\//, /^\.agents\//, /^[^/]+\.(md|godot|tres|py)$/], skip = /(^|\/)(\.DS_Store|__pycache__)|\.import$/;
const files = (root) => { const out = [], go = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d ? `${d}/${e.name}` : e.name; if (skip.test(p) || p === 'build' || p === '.godot' || p === 'assets/world') continue; if (e.isDirectory()) go(p); else if (SOURCE.some((r) => r.test(p))) out.push(p); } }; go(''); return out; };
const clone = (to) => { if (existsSync(to)) throw new Error(`ya existe ${to}`); mkdirSync(to, { recursive: true }); for (const e of readdirSync(ROOT)) if (!['build', '.godot'].includes(e)) execFileSync('cp', [process.platform === 'darwin' ? '-Rc' : '-R', join(ROOT, e), to]); mkdirSync(join(to, 'build')); for (const e of ['api', 'preview', 'seat', 'cache.json', '.gdignore']) if (existsSync(join(ROOT, 'build', e))) execFileSync('cp', [process.platform === 'darwin' ? '-Rc' : '-R', join(ROOT, 'build', e), join(to, 'build')]); };
const changed = (name) => { const a = join(W, '_base'), b = join(W, name), same = (f) => existsSync(join(a, f)) && existsSync(join(b, f)) && readFileSync(join(a, f)).equals(readFileSync(join(b, f))); return [...new Set([...files(a), ...files(b)])].filter((f) => !same(f)); };
if (cmd === 'new') { clone(join(W, '_base')); for (const n of rest) clone(join(W, n)); console.log(`listas en ${W}: ${rest.join(', ')}`); }
else if (cmd === 'turn') {
  const q = join(W, '_turnos'); mkdirSync(q, { recursive: true }); let mine = null; const alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
  while (!mine) { for (let i = 0; i < SLOTS && !mine; i++) { const s = join(q, `${i}`); try { mkdirSync(s); writeFileSync(join(s, 'pid'), `${process.pid}`); mine = s; } catch { const f = join(s, 'pid'); if (existsSync(f) ? !alive(+readFileSync(f, 'utf8')) : Date.now() - statSync(s).mtimeMs > 5000) rmSync(s, { recursive: true, force: true }); } } if (!mine) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300); }
  const free = () => rmSync(mine, { recursive: true, force: true }); process.on('exit', free); process.on('SIGINT', () => process.exit(130)); process.on('SIGTERM', () => process.exit(143)); const r = spawnSync(rest.slice(rest.indexOf('--') + 1).join(' '), { shell: true, stdio: 'inherit' }); process.exitCode = r.status ?? 1;
} else if (cmd === 'diff') console.log(changed(rest[0]).join('\n') || 'sin cambios');
else if (cmd === 'merge') {
  const name = rest[0], out = join(ROOT, 'build/merge', name); let ok = 0; const clash = [];
  for (const f of changed(name)) { const a = join(W, '_base', f), b = join(W, name, f), m = join(ROOT, f), has = [a, b, m].map(existsSync);
    if (f === 'config/i18n/strings.csv') { execFileSync('python3', [join(ROOT, 'tools/add_strings.py'), '--from', b, '--base', a]); ok++; continue; }
    if (!has[1]) { if (has[2] && has[0] && readFileSync(a).equals(readFileSync(m))) { rmSync(m); ok++; } else clash.push(`${f} (borrado allí, cambiado aquí)`); continue; }
    if (!has[2] || (has[0] && readFileSync(a).equals(readFileSync(m)))) { mkdirSync(dirname(m), { recursive: true }); copyFileSync(b, m); ok++; continue; }
    if (readFileSync(b).equals(readFileSync(m))) { ok++; continue; }
    const r = spawnSync('git', ['merge-file', '-p', ...(/tuning\.gd$/.test(f) ? ['--union'] : []), '-L', 'aquí', '-L', 'base', '-L', name, m, has[0] ? a : '/dev/null', b], { maxBuffer: 1e9 });
    if (r.status === 0) { writeFileSync(m, r.stdout); ok++; } else { mkdirSync(dirname(join(out, f)), { recursive: true }); writeFileSync(join(out, f), r.stdout); clash.push(`${f} (${r.status} choques) → ${relative(ROOT, join(out, f))}`); } }
  // Las listas que crecen por los dos lados se unen solas; solo queda a mano lo que de verdad se contradice.
  const lists = clash.filter((c) => /choques\)/.test(c)).map((c) => c.split(' (')[0]).filter((f) => /^(tools\/world\/(story|regions|props|godot|materials|glyphs|flood|reach|build|scenes|audio|vegetation|tod|textures|kit)\.mjs|tools\/gdsim\/campaign\.mjs|.*\.md)$/.test(f)); if (lists.length) { const r = spawnSync('python3', [join(ROOT, 'tools/work/union.py'), W, name, ...lists], { encoding: 'utf8' }); console.log((r.stdout + r.stderr).trim()); if (!r.status) for (const f of lists) { ok++; clash.splice(clash.findIndex((c) => c.startsWith(`${f} (`)), 1); } }
  console.log(`${ok} ficheros unidos${clash.length ? `\nA mano:\n  ${clash.join('\n  ')}` : ''}`); process.exitCode = clash.length ? 1 : 0;
} else console.log('new | turn | diff | merge');
