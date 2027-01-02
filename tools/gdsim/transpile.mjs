// GDScript → JavaScript. Traduce los scripts reales del juego para ejecutarlos en Node, sin el motor (ver run.mjs).
// Cubre el GDScript con tipos que usa este proyecto. Cada sentencia queda en la misma línea que en el .gd, así una traza señala el original.
import { readFileSync, readdirSync, statSync } from 'node:fs'; import { join, relative, sep } from 'node:path';
const TOKEN = /(?<ws>[ \t]+|\\\r?\n)|(?<cm>#[^\n]*)|(?<nl>\r?\n)|(?<str>[&^]?(?:"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(?<num>0x[0-9A-Fa-f_]+|0b[01_]+|(?:\d[\d_]*)?\.\d[\d_]*(?:e[+-]?\d+)?|\d[\d_]*\.?(?:e[+-]?\d+)?)|(?<path>[$%][A-Za-z_][\w/]*|\$"[^"]*")|(?<ann>@\w+)|(?<id>[A-Za-z_]\w*)|(?<op>\*\*=|<<=|>>=|:=|==|!=|<=|>=|&&|\|\||->|\+=|-=|\*=|\/=|%=|&=|\|=|\*\*|<<|>>|\.\.|[-+*/%=<>!&|^~.,:;()[\]{}])/y;
function tokenize(src, path) {
  const out = []; let i = 0, line = 1, ind = 0, first = true, bol = true;
  while (i < src.length) {
    if (bol) { bol = false; ind = (/^[ \t]*/.exec(src.slice(i, i + 200))[0].replace(/ {4}/g, '\t').match(/\t/g) || []).length; }
    const prev = out.at(-1); TOKEN.lastIndex = i; const m = TOKEN.exec(src); if (!m) throw new Error(`${path}:${line}: carácter inesperado ${src[i]}`);
    let t = Object.keys(m.groups).find((k) => m.groups[k] !== undefined), v = m[0];
    if (t === 'path' && v[0] === '%' && prev && (['num', 'str', 'id'].includes(prev.t) || prev.v === ')' || prev.v === ']')) { t = 'op'; v = '%'; }
    if (t === 'nl') { line++; first = bol = true; i += v.length; continue; }
    if (t === 'ws' || t === 'cm') { if (v.includes('\n')) line++; } else { out.push({ t, v, line, ind, first }); first = false; line += t === 'str' ? v.split('\n').length - 1 : 0; }
    i += v.length;
  }
  out.push({ t: 'eof', v: '', line: line + 1, ind: -1, first: true }); return out;
}
// Tipos con semántica de valor: cambiar un componente crea una copia y se vuelve a asignar entera, como en Godot.
export const VALUE = new Set(['Vector2', 'Vector2i', 'Vector3', 'Vector3i', 'Vector4', 'Quaternion', 'Basis', 'Transform3D', 'Transform2D', 'Color', 'Rect2', 'Rect2i', 'AABB', 'Plane']);
const NUM = new Set(['int', 'float']), PRIM = new Set(['int', 'float', 'bool', 'String', 'StringName', 'NodePath']);
// Métodos de Array, String y Callable que en JavaScript existen con otro significado.
const CLASH = new Set(['sort', 'find', 'fill', 'map', 'filter', 'reduce', 'slice', 'length', 'replace', 'split', 'match', 'join', 'bind', 'call', 'insert', 'repeat', 'at', 'any', 'all', 'min', 'max', 'keys', 'values', 'reverse', 'apply', 'format', 'count', 'trim', 'search']);
const JSWORD = new Set('in new delete default function this var let class case switch with yield typeof void export import arguments eval throw try catch finally do instanceof package private protected public interface implements enum static super of async name'.split(' ').filter((w) => !['of', 'async', 'name'].includes(w)));
const norm = (t) => !t ? 'void' : /^(enum|bitfield)::/.test(t) ? 'int' : t.startsWith('typedarray::') ? `Array[${t.slice(12).split(':').pop()}]` : t.includes(',') ? 'Variant' : t;
const root = (t) => (t || 'Variant').split('[')[0];

export class Api {
  constructor(path) {
    const d = JSON.parse(readFileSync(path)); this.cls = {}; this.global = { PI: Math.PI, TAU: Math.PI * 2, INF: Infinity, NAN: NaN }; this.enums = {};
    const meth = (c) => Object.fromEntries((c.methods || []).map((m) => [m.name, { r: norm(m.return_value?.type || m.return_type), stat: m.is_static, args: m.arguments || [], virt: m.is_virtual }]));
    for (const c of d.classes) { const en = Object.fromEntries((c.enums || []).map((e) => [e.name, Object.fromEntries(e.values.map((v) => [v.name, v.value]))])); this.cls[c.name] = { name: c.name, base: c.inherits, m: meth(c), p: Object.fromEntries((c.properties || []).map((p) => [p.name, { t: norm(p.type), set: p.setter, get: p.getter, index: p.index }])), sg: Object.fromEntries((c.signals || []).map((s) => [s.name, (s.arguments || []).length])), k: Object.assign({}, ...(c.constants || []).map((x) => ({ [x.name]: x.value })), ...Object.values(en)), en }; }
    for (const c of d.builtin_classes) { const en = Object.fromEntries((c.enums || []).map((e) => [e.name, Object.fromEntries(e.values.map((v) => [v.name, v.value]))])); this.cls[c.name] = { name: c.name, builtin: true, m: meth(c), p: Object.fromEntries((c.members || []).map((p) => [p.name, { t: norm(p.type) }])), sg: {}, kt: Object.fromEntries((c.constants || []).map((x) => [x.name, norm(x.type)])), k: Object.assign({}, ...Object.values(en)), en, ops: Object.fromEntries((c.operators || []).map((o) => [`${o.name} ${norm(o.right_type || '')}`, norm(o.return_type)])), idx: norm(c.indexing_return_type || 'Variant') }; }
    this.fn = Object.fromEntries(d.utility_functions.map((f) => [f.name, norm(f.return_type)])); Object.assign(this.fn, { preload: 'Variant', load: 'Resource', range: 'Array[int]', len: 'int', str: 'String', assert: 'void', char: 'String', is_instance_of: 'bool', Color8: 'Color', get_stack: 'Array', print_debug: 'void' });
    for (const e of d.global_enums) { this.enums[e.name] = 1; for (const v of e.values) this.global[v.name] = v.value; }
    this.single = Object.fromEntries(d.singletons.map((s) => [s.name, s.type]));
  }
}

class Script { constructor(path) { Object.assign(this, { path, name: null, base: 'RefCounted', funcs: {}, vars: {}, consts: {}, signals: {}, enums: {}, statics: new Set(), exports: new Set(), auto: null }); } }

export class Project {
  constructor(rootDir, api, dirs = ['src', 'config']) {
    this.root = rootDir; this.api = api; this.scripts = []; this.world = {}; this.byPath = {};
    const proj = readFileSync(join(rootDir, 'project.godot'), 'utf8'), sec = proj.slice(proj.indexOf('[autoload]') + 10); this.auto = [...sec.slice(0, sec.indexOf('\n[')).matchAll(/^(\w+)="\*?res:\/\/([^"]+)"/gm)].map((m) => [m[1], m[2]]).filter(([, p]) => !p.startsWith('addons/'));
    const walk = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.gd')) { const s = new Script(relative(rootDir, p).split(sep).join('/')); s.src = readFileSync(p, 'utf8'); this.scripts.push(s); this.byPath[s.path] = s; } } }; for (const d of dirs) walk(join(rootDir, d));
    for (const s of this.scripts) { const m = /^class_name (\w+)/m.exec(s.src); if (m) { s.name = m[1]; this.world[m[1]] = s; } s.base = /^extends (\w+)/m.exec(s.src)?.[1] || 'RefCounted'; }
    for (const [n, p] of this.auto) if (this.byPath[p]) { this.byPath[p].auto = n; this.world[n] = this.byPath[p]; }
    for (let pass = 0; pass < 2; pass++) for (const s of this.scripts) if (s.path !== 'src/tests/runner.gd') s.js = new Parser(this, s, pass === 0).script();
  }
}

class Parser {
  constructor(proj, sc, draft) { this.pj = proj; this.draft = draft; this.api = proj.api; this.sc = sc; this.toks = tokenize(sc.src, sc.path); this.i = 0; this.depth = 0; this.scopes = []; this.fnStack = []; this.K = sc.name || sc.auto || 'Script_' + sc.path.replace(/\W/g, '_'); if (sc.auto) this.K = `${sc.auto}_`; }
  get t() { return this.toks[this.i]; } next() { return this.toks[this.i++]; } at(v) { return this.t.v === v && (this.t.t === 'op' || this.t.t === 'id'); } eat(v) { if (this.at(v)) { this.i++; return true; } return false; }
  die(m, tk = this.t) { throw new Error(`${this.sc.path}:${tk.line}: ${m}`); } need(v) { if (!this.eat(v)) this.die(`se esperaba ${v} y hay ${this.t.v || 'fin'}`); } ended() { return this.t.t === 'eof' || (this.t.first && this.depth === 0) || this.at(';'); }
  id(n) { return JSWORD.has(n) ? n + '$' : n; }
  // --- Búsqueda de miembros
  member(type, name) {
    let c = root(type); if (!type || c === 'Variant') return null;
    while (c) {
      const s = this.pj.world[c]; if (s) { const r = this.own(s, name); if (r) return r; c = s.base; continue; }
      const a = this.api.cls[c]; if (!a) return null;
      if (a.m[name]) return { k: 'f', t: a.m[name].r, stat: a.m[name].stat, eng: true }; if (a.p[name]) return { k: 'v', t: a.p[name].t, eng: true }; if (name in a.sg) return { k: 's', eng: true }; if (name in a.k) return { k: 'num', v: a.k[name] }; if (a.kt?.[name]) return { k: 'bconst', t: a.kt[name], c }; if (a.en[name]) return { k: 'e', en: a.en[name] };
      c = a.base;
    }
    return null;
  }
  own(s, n) { if (n in s.funcs) return { k: 'f', t: s.funcs[n], stat: s.statics.has(n), s }; if (n in s.vars) return { k: 'v', t: s.vars[n], stat: s.statics.has(n), s }; if (n in s.consts) return { k: 'v', t: s.consts[n], stat: true, s }; if (n in s.signals) return { k: 's', s }; if (n in s.enums) return { k: 'e', stat: true, en: s.enums[n], s }; return null; }
  ref(s) { return s.inner ? `${s.path === this.sc.path ? s.inner : `$.script("res://${s.path}")`}.${s.name}` : s === this.sc ? this.K : s.name && !s.auto ? `G.${s.name}` : `$.script("res://${s.path}")`; }
  isA(t, u) { let c = root(t); while (c) { if (c === u) return true; c = this.pj.world[c]?.base ?? this.api.cls[c]?.base; } return false; }
  isObj(t) { const c = root(t); return !!this.pj.world[c] || (!!this.api.cls[c] && !this.api.cls[c].builtin); }
  // --- Tipos
  type() { let n = this.next().v; while (this.at('.')) { this.next(); n = this.next().v; } if ((n === 'Array' || n === 'Dictionary') && this.at('[')) { this.next(); const a = this.type(); if (this.eat(',')) this.type(); this.need(']'); return n === 'Array' ? `Array[${a}]` : 'Dictionary'; } if (n in this.sc.enums || this.api.enums[n]) return 'int'; if (!this.pj.world[n] && !this.api.cls[n] && !['Variant', 'void', 'bool', 'int', 'float'].includes(n)) for (const c of Object.values(this.api.cls)) if (c.en[n]) return 'int'; return n; }
  tref(t) { const c = root(t); if (this.pj.world[c]) return this.ref(this.pj.world[c]); return this.api.cls[c] && !this.api.cls[c].builtin ? `E.${c}` : JSON.stringify(c); }
  zero(t) { const c = root(t); return c === 'int' || c === 'float' ? '0' : c === 'bool' ? 'false' : ['String', 'StringName', 'NodePath'].includes(c) ? '""' : c === 'Dictionary' ? 'new Dict()' : c === 'Array' || c.startsWith('Packed') ? '[]' : VALUE.has(c) ? `V.${c}.make()` : 'null'; }
  // Al guardar un valor en una variable con tipo, Godot convierte entero ↔ decimal y crea copias de los valores.
  conv(e, t) { if (t === 'int' && e.t !== 'int') return `Math.trunc(${e.c})`; return e.c; }
  tt(e) { return e.t === 'bool' ? e.c : `$.t(${e.c})`; }
  // --- Expresiones: { c: código, t: tipo, set: valor → código que lo asigna }
  expr() { const a = this.bin(0); if (this.at('if') && !this.ended()) { this.next(); const c = this.bin(0); this.need('else'); const b = this.expr(); return { c: `(${this.tt(c)} ? ${a.c} : ${b.c})`, t: a.t === b.t ? a.t : NUM.has(a.t) && NUM.has(b.t) ? 'float' : b.t === 'null' ? a.t : a.t === 'null' ? b.t : 'Variant' }; } return a; }
  bin(lv) {
    const P = Parser.PREC; if (lv === P.length) return this.unary(); let a = this.bin(lv + 1);
    while (!this.ended()) {
      const op = this.t.v; if (op === 'not' && this.toks[this.i + 1].v === 'in' && lv === 2) { this.next(); this.next(); const b = this.bin(lv + 1); a = { c: `!$.has(${b.c}, ${a.c})`, t: 'bool' }; continue; }
      if (!['op', 'id'].includes(this.t.t) || !P[lv].includes(op)) break; this.next();
      if (op === 'is') { const neg = this.eat('not'), t = this.type(); a = { c: `${neg ? '!' : ''}$.is(${a.c}, ${this.tref(t)})`, t: 'bool' }; continue; }
      if (op === 'as') { const t = this.type(); a = { c: `$.as(${a.c}, ${this.tref(t)})`, t }; continue; }
      a = this.binop(op, a, this.bin(lv + 1));
    }
    return a;
  }
  binop(op, a, b) {
    if (op === 'and' || op === '&&') return { c: `(${this.tt(a)} && ${this.tt(b)})`, t: 'bool' }; if (op === 'or' || op === '||') return { c: `(${this.tt(a)} || ${this.tt(b)})`, t: 'bool' }; if (op === 'in') return { c: `$.has(${b.c}, ${a.c})`, t: 'bool' };
    if (op === '==' || op === '!=') return { c: PRIM.has(a.t) && PRIM.has(b.t) ? `(${a.c} ${op}= ${b.c})` : `${op === '!=' ? '!' : ''}$.eq(${a.c}, ${b.c})`, t: 'bool' }; if (['<', '>', '<=', '>='].includes(op)) return { c: `(${a.c} ${op} ${b.c})`, t: 'bool' };
    const n = NUM.has(a.t) && NUM.has(b.t), t = n ? (a.t === 'int' && b.t === 'int' ? 'int' : 'float') : this.optype(op, a.t, b.t);
    if (op === '%') return a.t === 'String' ? { c: `$.fmt(${a.c}, ${b.c})`, t: 'String' } : { c: n ? `(${a.c} % ${b.c})` : `$.mod(${a.c}, ${b.c})`, t }; if (op === '**') return { c: n ? `Math.pow(${a.c}, ${b.c})` : `$.pow(${a.c}, ${b.c})`, t };
    if (['&', '|', '^', '<<', '>>'].includes(op)) return { c: `(${a.c} ${op} ${b.c})`, t: a.t === 'bool' ? 'int' : a.t }; if (op === '/' && t === 'int') return { c: `Math.trunc(${a.c} / ${b.c})`, t };
    return { c: n ? `(${a.c} ${op} ${b.c})` : `$.${{ '+': 'add', '-': 'sub', '*': 'mul', '/': 'div' }[op]}(${a.c}, ${b.c})`, t };
  }
  optype(op, a, b) { if (a === 'String' || a === 'StringName') return 'String'; if (root(a) === 'Array') return a; return this.api.cls[root(a)]?.ops?.[`${op} ${root(b)}`] || (VALUE.has(a) && NUM.has(b) ? a : 'Variant'); }
  unary() {
    const t = this.t; if ((t.v === 'not' || t.v === '!') && t.t !== 'str') { this.next(); const e = t.v === 'not' ? this.bin(2) : this.unary(); return { c: `!${this.tt(e)}`, t: 'bool' }; }
    if (['-', '+', '~'].includes(t.v) && t.t === 'op') { this.next(); const e = this.unary(); return { c: t.v === '+' ? e.c : t.v === '~' ? `(~${e.c})` : NUM.has(e.t) ? `(-${e.c})` : `$.neg(${e.c})`, t: e.t }; }
    if (this.at('await')) { this.next(); const e = this.unary(); this.fnStack.at(-1).wait = true; return { c: `(await $.wait(${e.c}, this))`, t: e.t === 'Signal' || e.t === 'void' ? 'Variant' : e.t }; }
    return this.post(this.prim());
  }
  args() { const out = []; this.need('('); this.depth++; while (!this.at(')')) { out.push(this.expr()); if (!this.eat(',')) break; } this.need(')'); this.depth--; return out; }
  codes(a) { return a.map((e) => e.c).join(', '); }
  prim() {
    const t = this.next();
    if (t.t === 'num') return { c: t.v.replace(/_/g, '').replace(/^\./, '0.').replace(/\.$/, '.0').replace(/^0+(?=\d)/, ''), t: /^0[xb]/.test(t.v) || !/[.e]/.test(t.v) ? 'int' : 'float' };
    if (t.t === 'str') { const v = t.v.replace(/^[&^]/, ''), q = v.startsWith('"""') ? 3 : 1; return { c: JSON.stringify(v.slice(q, -q).replace(/\\(u[0-9a-fA-F]{4}|\n|.)/g, (_, e) => ({ n: '\n', t: '\t', r: '\r', '\n': '' })[e] ?? (e[0] === 'u' && e.length === 5 ? String.fromCharCode(parseInt(e.slice(1), 16)) : e))), t: 'String' }; }
    if (t.t === 'path') return { c: `this.get_node(${JSON.stringify(t.v.replace(/^\$"?/, '').replace(/"$/, ''))})`, t: 'Node' };
    if (t.v === '(') { this.depth++; const e = this.expr(); this.need(')'); this.depth--; return { c: `(${e.c})`, t: e.t }; }
    if (t.v === '[') { this.depth++; const a = []; while (!this.at(']')) { a.push(this.expr()); if (!this.eat(',')) break; } this.need(']'); this.depth--; const k = new Set(a.map((e) => e.t)); return { c: `[${this.codes(a)}]`, t: k.size === 1 && !['Variant', 'null'].includes([...k][0]) && !/\[/.test([...k][0]) ? `Array[${[...k][0]}]` : 'Array' }; }
    if (t.v === '{') { this.depth++; const a = []; while (!this.at('}')) { const lua = this.t.t === 'id' && this.toks[this.i + 1].v === '=', k = lua ? { c: JSON.stringify(this.next().v) } : this.expr(); if (!this.eat(':')) this.need('='); a.push(`[${k.c}, ${this.expr().c}]`); if (!this.eat(',')) break; } this.need('}'); this.depth--; return { c: `new Dict([${a.join(', ')}])`, t: 'Dictionary' }; }
    if (t.t !== 'id') this.die(`expresión inesperada ${t.v}`, t);
    const v = t.v; if (v === 'true' || v === 'false') return { c: v, t: 'bool' }; if (v === 'null') return { c: 'null', t: 'null' }; if (v === 'self') return { c: 'this', t: this.sc.name || this.sc.auto || this.sc.base }; if (v === 'func') return this.lambda(t);
    if (v === 'super') { if (this.at('(')) { const f = this.fnStack.at(-1).name; return { c: `super.${f}(${this.codes(this.args())})`, t: 'Variant' }; } this.need('.'); const n = this.next().v; return { c: `super.${n}(${this.codes(this.args())})`, t: this.member(this.sc.base, n)?.t || 'Variant' }; }
    for (const s of [...this.scopes].reverse()) if (v in s) return { c: this.id(v), t: s[v], set: (e) => `${this.id(v)} = ${this.conv(e, s[v])}` };
    const m = this.member(this.sc.name || this.sc.auto, v) || this.own(this.sc, v) || this.member(this.sc.base, v);
    if (m) {
      if (m.k === 'num') return { c: String(m.v), t: 'int' };
      const own = m.stat && m.s ? this.ref(m.s) : 'this';
      if (m.k === 'f') { if (this.at('(')) return { c: `${own}.${v}(${this.codes(this.args())})`, t: m.t }; return { c: `$.fn(${own}, "${v}")`, t: 'Callable' }; }
      if (m.k === 's') return { c: `this.${v}`, t: 'Signal' }; if (m.k === 'e') return { c: `${own}.${v}`, t: 'enum', en: m.en };
      return { c: `${own}.${v}`, t: m.t, set: (e) => `${own}.${v} = ${this.conv(e, m.t)}` };
    }
    if (this.at('(')) {
      if (this.api.cls[v]?.builtin || ['int', 'float', 'bool', 'String'].includes(v)) return { c: `V.make("${v}", ${this.codes(this.args()) || 'undefined'})`, t: v };
      if (v in this.api.fn) { const tk = this.t, a = this.args(); if (v === 'preload' || v === 'load') return { c: `$.load(${a[0].c})`, t: 'Variant' }; const same = ['abs', 'clamp', 'min', 'max', 'sign', 'lerp', 'move_toward', 'snapped', 'round', 'wrap'].includes(v); void tk; return { c: `F.${v}(${this.codes(a)})`, t: same ? (a.every((e) => e.t === a[0].t) ? a[0].t : a.every((e) => NUM.has(e.t)) ? 'float' : a[0].t) : this.api.fn[v] }; }
    }
    if (this.pj.world[v]) { const s = this.pj.world[v]; return s.auto === v ? { c: `A.${v}`, t: v } : { c: this.ref(s), t: 'class', cls: v }; }
    if (this.api.single[v]) return { c: `E.${v}`, t: v }; if (this.api.cls[v] || ['int', 'float'].includes(v)) return { c: this.api.cls[v]?.builtin ? `V.${v}` : `E.${v}`, t: 'class', cls: v };
    if (v in this.api.global) { const n = this.api.global[v]; return { c: n === Infinity ? 'Infinity' : Number.isNaN(n) ? 'NaN' : String(n), t: ['PI', 'TAU', 'INF', 'NAN'].includes(v) ? 'float' : 'int' }; }
    // La primera pasada solo recoge firmas: puede haber nombres que se declaran más abajo.
    if (this.draft) return { c: this.at('(') ? `${v}(${this.codes(this.args())})` : v, t: 'Variant', set: () => '' }; this.die(`identificador desconocido ${v}`, t);
  }
  post(e) {
    while (!this.ended()) {
      if (this.at('.')) { this.next(); e = this.attr(e, this.next().v); continue; }
      if (this.at('[')) { this.next(); this.depth++; const i = this.expr(); this.need(']'); this.depth--; const b = e, c = root(b.t); e = { c: `$.ix(${b.c}, ${i.c})`, t: /^Array\[/.test(b.t || '') ? b.t.slice(6, -1) : { PackedStringArray: 'String', PackedVector3Array: 'Vector3', PackedInt32Array: 'int', PackedFloat32Array: 'float', PackedByteArray: 'int', PackedColorArray: 'Color', Vector3: 'float', Vector2: 'float', String: 'String' }[c] || 'Variant', set: (v) => (VALUE.has(c) && b.set ? b.set({ c: `$.with(${b.c}, ${i.c}, ${v.c})`, t: b.t }) : `$.pix(${b.c}, ${i.c}, ${v.c})`) }; continue; }
      break;
    }
    return e;
  }
  attr(b, n) {
    const call = this.at('(');
    if (b.t === 'class') {
      if (n === 'new') return { c: `${b.c}.$new(${this.codes(this.args())})`, t: b.cls }; const m = this.member(b.cls, n); if (m?.k === 'num') return { c: String(m.v), t: 'int' };
      if (m?.k === 'e') return { c: `${b.c}.${n}`, t: 'enum', en: m.en, eng: !m.s }; if (call) return { c: `${b.c}.${n}(${this.codes(this.args())})`, t: !m || (m.t === 'Variant' && this.api.cls[b.cls]?.builtin) ? (m ? b.cls : 'Variant') : m.t }; if (m?.k === 'f') return { c: `$.fn(${b.c}, "${n}")`, t: 'Callable' };
      return { c: `${b.c}.${n}`, t: m?.t || 'Variant', set: (v) => `${b.c}.${n} = ${v.c}` };
    }
    if (b.t === 'enum') { if (call) return { c: `$.enumCall(${b.c}, "${n}")`, t: (this.args(), 'Array') }; return { c: b.en && n in b.en ? String(b.en[n]) : `${b.c}.${n}`, t: 'int' }; }
    const m = this.member(b.t, n), c = root(b.t), obj = this.isObj(b.t);
    if (m?.k === 'num') return { c: String(m.v), t: 'int' };
    if (call) { const nm = n === 'new' ? '$new' : CLASH.has(n) && !(obj && n !== 'call') ? `gd_${n}` : n, a = this.args(); let t = m?.k === 'f' ? m.t : 'Variant'; if (t === 'Variant' && /^Array\[/.test(b.t || '') && ['pop_front', 'pop_back', 'pick_random', 'front', 'back', 'min', 'max'].includes(n)) t = b.t.slice(6, -1); if (/^Array\[/.test(b.t || '') && ['duplicate', 'slice', 'filter'].includes(n)) t = b.t; return { c: `${b.c}.${nm}(${this.codes(a)})`, t }; }
    if (m?.k === 'f') return { c: `$.fn(${b.c}, "${n}")`, t: 'Callable' }; if (m?.k === 's') return { c: `${b.c}.${n}`, t: 'Signal' }; if (m && m.stat && m.s) return { c: `${this.ref(m.s)}.${n}`, t: m.t || 'enum', en: m.en, set: (v) => `${this.ref(m.s)}.${n} = ${v.c}` };
    if (VALUE.has(c)) return { c: `${b.c}.${n}`, t: m?.t || 'float', set: (v) => (b.set ? b.set({ c: `$.with(${b.c}, "${n}", ${v.c})`, t: b.t }) : this.die(`no se puede asignar ${n}`)) };
    if (obj && m) return { c: `${b.c}.${n}`, t: m.t, set: (v) => `${b.c}.${n} = ${this.conv(v, m.t)}` };
    return { c: `$.at(${b.c}, "${n}")`, t: 'Variant', set: (v) => `$.put(${b.c}, "${n}", ${v.c})` };
  }
  params() { const ps = []; this.need('('); this.depth++; while (!this.at(')')) { const n = this.next().v; let t = 'Variant', d = null; if (this.eat(':=')) { const e = this.expr(); t = e.t; d = e.c; } else { if (this.eat(':')) t = this.type(); if (this.eat('=')) d = this.expr().c; } ps.push({ n, t, d }); if (!this.eat(',')) break; } this.need(')'); this.depth--; return ps; }
  plist(ps) { return ps.map((p) => this.id(p.n) + (p.d !== null ? ` = ${p.d}` : '')).join(', '); }
  lambda(ft) {
    if (this.t.t === 'id') this.next(); const ps = this.params(); if (this.eat('->')) this.type(); this.need(':'); const d = this.depth; this.depth = 0; const f = { name: 'lambda', wait: false }; this.fnStack.push(f); this.scopes.push(Object.fromEntries(ps.map((p) => [p.n, p.t])));
    const buf = this.buf, cur = this.cur, at = this.stLine; this.buf = []; this.cur = Math.max(cur, at || 0); if (this.t.first) this.block(ft.ind, true); else this.simple(true); const body = this.buf.join(''); this.buf = buf; this.cur = cur; this.stLine = at; this.scopes.pop(); this.fnStack.pop(); this.depth = d;
    return { c: `$.lam(this, ${f.wait ? 'async ' : ''}(${this.plist(ps)}) => { ${body} })`, t: 'Callable' };
  }
  // --- Sentencias. La salida avanza de línea a la vez que el original.
  put(code, line) { while (this.cur < line) { this.buf.push('\n'); this.cur++; } this.buf.push(code + ' '); this.cur += code.split('\n').length - 1; }
  block(parent, lam = false) { const ind = this.t.ind; if (ind <= parent) this.die('bloque vacío o mal sangrado'); this.scopes.push({}); while (this.t.t !== 'eof' && this.t.first && this.t.ind === ind && !(lam && [')', ',', ']', '}'].includes(this.t.v))) this.stmt(lam); this.scopes.pop(); }
  body(ind) { this.need(':'); this.buf.push('{ '); if (this.t.first) this.block(ind); else { this.scopes.push({}); this.simple(); this.scopes.pop(); } this.buf.push('} '); }
  stmt(lam) {
    const t = this.t; this.stLine = t.line;
    if (t.t === 'id' && t.v === 'if') { this.next(); this.put(`if (${this.tt(this.expr())})`, t.line); this.body(t.ind); while (this.at('elif') && this.t.ind === t.ind && this.t.first) { const l = this.next().line; this.put(`else if (${this.tt(this.expr())})`, l); this.body(t.ind); } if (this.at('else') && this.t.first && this.t.ind === t.ind) { this.put('else', this.next().line); this.body(t.ind); } return; }
    if (t.t === 'id' && t.v === 'while') { this.next(); this.put(`while (${this.tt(this.expr())})`, t.line); this.body(t.ind); return; }
    if (t.t === 'id' && t.v === 'for') { this.next(); const n = this.next().v; let ty = null; if (this.eat(':')) ty = this.type(); this.need('in'); const it = this.expr(); ty ??= it.t === 'int' ? 'int' : /^Array\[/.test(it.t || '') ? it.t.slice(6, -1) : { PackedStringArray: 'String', PackedVector3Array: 'Vector3', PackedInt32Array: 'int', PackedFloat32Array: 'float' }[it.t] || 'Variant'; this.put(`for (let ${this.id(n)} of $.iter(${it.c}))`, t.line); this.scopes.push({ [n]: ty }); this.body(t.ind); this.scopes.pop(); return; }
    if (t.t === 'id' && t.v === 'match') { this.next(); const e = this.expr(), v = `m$${t.line}`; this.need(':'); this.put(`{ const ${v} = ${e.c};`, t.line); const ind = this.t.ind; let first = true; while (this.t.first && this.t.ind === ind && this.t.t !== 'eof') { const k = this.t, c = []; let any = false; while (true) { if (this.at('_')) { this.next(); any = true; } else c.push(`$.eq(${v}, ${this.expr().c})`); if (!this.eat(',')) break; } this.put(`${first ? '' : 'else '}if (${any ? 'true' : c.join(' || ')})`, k.line); this.body(k.ind); first = false; } this.buf.push('} '); return; }
    this.simple(lam);
  }
  simple(lam = false) {
    while (true) {
      const t = this.t; this.stLine = t.line;
      if (t.t === 'id' && t.v === 'pass') this.next(); else if (t.t === 'id' && (t.v === 'break' || t.v === 'continue')) { this.next(); this.put(`${t.v};`, t.line); }
      else if (t.t === 'id' && t.v === 'return') { this.next(); if (this.ended() || (lam && [')', ','].includes(this.t.v))) this.put('return;', t.line); else { const e = this.expr(); this.put(`return ${e.c};`, t.line); } }
      else if (t.t === 'id' && (t.v === 'var' || t.v === 'const')) { this.next(); const n = this.next().v, d = this.decl(); this.put(`let ${this.id(n)} = ${d.c};`, t.line); this.scopes.at(-1)[n] = d.t; }
      else { const a = this.expr(), op = this.t; if (op.t === 'op' && /^(=|\+=|-=|\*=|\/=|%=|\|=|&=|\*\*=|<<=|>>=)$/.test(op.v) && !this.ended()) { this.next(); const b = this.expr(); if (!a.set && !this.draft) this.die('no se puede asignar', op); if (a.set) this.put(`${a.set(op.v === '=' ? b : this.binop(op.v.slice(0, -1), a, b))};`, t.line); } else this.put(`${a.c};`, t.line); }
      if (this.at(';')) this.next(); if (this.ended() || (lam && [')', ',', ']', '}'].includes(this.t.v)) || this.t.first) break; this.die(`sobra ${this.t.v}`);
    }
  }
  decl() { if (this.eat(':=')) { const e = this.expr(); return { c: e.c, t: e.t === 'null' ? 'Variant' : e.t }; } let t = 'Variant'; if (this.eat(':')) t = this.type(); if (this.eat('=')) { const e = this.expr(); return { c: this.conv(e, t), t: t === 'Variant' ? 'Variant' : t }; } return { c: this.zero(t), t }; }
  // --- Script completo
  script() {
    const base = this.pj.world[this.sc.base] ? this.ref(this.pj.world[this.sc.base]) : `E.${this.sc.base}`; this.buf = []; this.cur = 1; this.buf.push(`(($, E, G, A, F, V, Dict) => { class ${this.K} extends ${base} { `);
    const tail = this.members(0); this.buf.push(`} ${tail} return ${this.K}; })`); return this.buf.join('');
  }
  members(from) {
    const s = this.sc, ready = [], tail = [];
    while (this.t.t !== 'eof' && this.t.ind >= from) {
      const ann = []; while (this.t.t === 'ann') { const a = this.next().v; ann.push(a); if (this.at('(')) { this.scopes.push({}); this.args(); this.scopes.pop(); } } const t = this.t; if (t.t === 'eof') break; const stat = this.eat('static'), v = this.t.v;
      if (v === 'class_name') { this.next(); this.next(); } else if (v === 'extends') { this.next(); this.next(); }
      else if (v === 'signal') { this.next(); const n = this.next().v; s.signals[n] = 1; if (this.at('(') && !this.ended()) this.params(); this.put(`${n} = new $.Signal(this, "${n}");`, t.line); }
      else if (v === 'enum') { this.next(); const n = this.t.t === 'id' ? this.next().v : null, vals = {}; let k = 0; this.need('{'); this.depth++; while (!this.at('}')) { const q = this.next().v; if (this.eat('=')) k = Number(this.expr().c); vals[q] = k++; if (!this.eat(',')) break; } this.need('}'); this.depth--; if (n) { s.enums[n] = vals; this.put(`static ${n} = $.enum(${JSON.stringify(vals)});`, t.line); } else for (const [q, x] of Object.entries(vals)) { s.consts[q] = 'int'; this.put(`static ${q} = ${x};`, t.line); } }
      else if (v === 'var' || v === 'const') {
        this.next(); const n = this.next().v; this.scopes.push({}); this.fnStack.push({}); const d = this.decl(); this.fnStack.pop(); this.scopes.pop(); (v === 'var' ? s.vars : s.consts)[n] = d.t; if (stat) s.statics.add(n); if (ann.some((a) => a.startsWith('@export'))) s.exports.add(n);
        if (v === 'const' || stat) tail.push(`$.lazy(${this.K}, "${n}", () => ${d.c});`);
        else if (ann.includes('@onready')) { this.put(`${n} = ${this.zero(d.t)};`, t.line); ready.push(`this.${n} = ${d.c};`); }
        else if (this.at(':') && !this.ended()) { // propiedad con set o get: dentro de ellos el nombre es el valor guardado
          this.next(); this.put(`$${n} = ${d.c};`, t.line); let get = false; while (this.t.first && this.t.ind > t.ind && this.t.t !== 'eof') { const g = this.next(), pi = g.ind; const p = this.eat('(') ? this.next().v : null; if (p) this.need(')'); if (g.v === 'get') get = true; this.put(p ? `set ${n}(${this.id(p)})` : `get ${n}()`, g.line); this.scopes.push({ [p]: d.t }); const own = s.vars[n]; delete s.vars[n]; const raw = this.prim; this.prim = function () { if (this.t.v === n && this.t.t === 'id' && !(n in this.scopes.at(-1))) { this.next(); return { c: `this.$${n}`, t: d.t, set: (e) => `this.$${n} = ${e.c}` }; } return raw.call(this); }; this.fnStack.push({}); this.body(pi); this.fnStack.pop(); this.prim = raw; s.vars[n] = own; this.scopes.pop(); } if (!get) this.buf.push(`get ${n}() { return this.$${n}; } `);
        } else this.put(`${n} = ${d.c};`, t.line);
      }
      else if (v === 'func') { this.next(); const n = this.next().v, ps = this.params(); let r = 'Variant'; if (this.eat('->')) r = this.type(); s.funcs[n] = r; if (stat) s.statics.add(n); const f = { name: n, wait: false }; this.fnStack.push(f); this.put('', t.line); const slot = this.buf.push('') - 1; this.scopes.push(Object.fromEntries(ps.map((p) => [p.n, p.t]))); this.body(t.ind); this.scopes.pop(); this.fnStack.pop(); this.buf[slot] = `${stat ? 'static ' : ''}${f.wait ? 'async ' : ''}${n}(${this.plist(ps)}) `; }
      else if (v === 'class') { // clase interna: un campo estático de la que la contiene
        this.next(); const n = this.next().v, k = this.pj.world[n] || new Script(s.path); Object.assign(k, { name: n, inner: this.K, base: this.eat('extends') ? this.type() : 'RefCounted' }); this.pj.world[n] = k; this.need(':'); const outer = this.K; this.sc = k; this.K = n;
        this.put(`static ${n} = class ${n} extends ${this.pj.world[k.base] ? this.ref(this.pj.world[k.base]) : `E.${k.base}`} {`, t.line); const rest = this.members(this.t.ind); this.buf.push('}; '); this.sc = s; this.K = outer; tail.push(rest);
      } else if (ann.length) continue; else this.die(`sentencia inesperada ${v}`, t);
    }
    this.buf.push(`$onready() { super.$onready(); ${ready.join(' ')} } `); return tail.join(' ');
  }
}
Parser.PREC = [['or', '||'], ['and', '&&'], ['in'], ['==', '!=', '<', '>', '<=', '>='], ['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '%'], ['is', 'as'], ['**']];
