// Con --fast no se rehace lo que no ha cambiado: compara la huella de los ficheros de los que depende cada grupo de modelos.
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
const DIR = import.meta.dirname, FILE = resolve(DIR, '../../build/cache.json'), fast = process.argv.includes('--fast');
// Ficheros que usa un módulo, siguiendo sus import.
export const deps = (f, seen = new Set()) => { if (seen.has(f)) return seen; seen.add(f); for (const m of readFileSync(resolve(DIR, f), 'utf8').matchAll(/from '\.\/([\w.]+)'/g)) deps(m[1], seen); return seen; };
const hash = (files) => { const h = createHash('sha1'); for (const f of [...files].sort()) h.update(f).update(readFileSync(resolve(DIR, f))); return h.digest('hex'); };
export const unchanged = (group, entry, outputs) => { const now = hash(deps(entry)), all = existsSync(FILE) ? JSON.parse(readFileSync(FILE)) : {}, same = fast && all[group] === now && outputs.every(existsSync); all[group] = now; mkdirSync(resolve(DIR, '../../build'), { recursive: true }); writeFileSync(FILE, JSON.stringify(all)); return same; };
