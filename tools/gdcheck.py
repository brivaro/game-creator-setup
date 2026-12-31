#!/usr/bin/env python3
"""Analizador estático de GDScript para equipos sin Godot.

Uso:  python3 tools/gdcheck.py <extension_api-4-8.json> [carpeta ...]
La referencia oficial está en github.com/godotengine/godot-cpp (gdextension/extension_api-4-8.json).

Parsea cada script, infiere tipos y comprueba contra la API: identificadores, métodos, propiedades, señales,
constantes, número de argumentos y tipos en asignaciones evidentes. Revisa también que las escenas .tscn
solo usen propiedades exportadas y recursos que existen. No sustituye a abrir el proyecto en Godot.
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
errors = []
KEYWORDS = set('if elif else for while match break continue pass return var const func class class_name extends signal enum static await as is in and or not self super true false null'.split())
TOKEN = re.compile(r'''(?P<ws>[ \t]+|\\\n)|(?P<cm>\#[^\n]*)|(?P<nl>\n)|(?P<str>[&^]?(?:"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(?P<num>0x[0-9A-Fa-f_]+|0b[01_]+|(?:\d[\d_]*)?\.\d[\d_]*(?:e[+-]?\d+)?|\d[\d_]*\.?(?:e[+-]?\d+)?)|(?P<path>[$%][A-Za-z_][\w/]*|\$"[^"]*")|(?P<ann>@\w+)|(?P<id>[A-Za-z_]\w*)|(?P<op>\*\*=|<<=|>>=|:=|==|!=|<=|>=|&&|\|\||->|\+=|-=|\*=|/=|%=|&=|\|=|\*\*|<<|>>|\.\.|[-+*/%=<>!&|^~.,:;()\[\]{}])''')

class Tok:
    __slots__ = ('t', 'v', 'line', 'ind', 'first')
    def __init__(s, t, v, line, ind, first): s.t, s.v, s.line, s.ind, s.first = t, v, line, ind, first

def tokenize(src, path):
    out, i, line, ind, first, bol = [], 0, 1, 0, True, True
    while i < len(src):
        if bol:
            bol = False; m = re.compile(r'[ \t]*').match(src, i); ind = m.group().replace(' ' * 4, '\t').count('\t')
        prev = out[-1] if out else None
        m = TOKEN.match(src, i)
        if m and m.lastgroup == 'path' and m.group()[0] == '%' and prev and (prev.t in ('num', 'str', 'id') or prev.v in (')', ']')): m = None; t, v = 'op', '%'
        elif not m: errors.append(f'{path}:{line}: carácter inesperado {src[i]!r}'); i += 1; continue
        else: t, v = m.lastgroup, m.group()
        if t == 'nl': line += 1; first = bol = True; i += 1; continue
        if t not in ('ws', 'cm'): out.append(Tok(t, v, line, ind, first)); first = False
        elif t == 'ws' and '\n' in v: line += 1
        line += v.count('\n') if t == 'str' else 0
        i += len(v)
        if t == 'cm': continue
    out.append(Tok('eof', '', line + 1, -1, True)); return out

class Api:
    def __init__(s, path):
        d = json.load(open(path)); s.cls = {}; s.enums = {}
        norm = s.norm
        for c in d['classes']:
            m = {x['name']: (norm(x.get('return_value', {}).get('type', 'void')), sum('default_value' not in a for a in x.get('arguments', [])), 99 if x.get('is_vararg') else len(x.get('arguments', [])), [norm(a['type']) for a in x.get('arguments', [])], x.get('is_static')) for x in c.get('methods', [])}
            en = {}
            for e in c.get('enums', []): en[e['name']] = [v['name'] for v in e['values']]
            s.cls[c['name']] = dict(base=c.get('inherits'), m=m, p={x['name']: norm(x['type']) for x in c.get('properties', [])}, sg={x['name']: len(x.get('arguments', [])) for x in c.get('signals', [])}, k={x['name']: 'int' for x in c.get('constants', [])} | {v: 'int' for vs in en.values() for v in vs}, en=en, inst=c.get('is_instantiable', True))
        for c in d['builtin_classes']:
            m = {x['name']: (norm(x.get('return_type', 'void')), sum('default_value' not in a for a in x.get('arguments', [])), 99 if x.get('is_vararg') else len(x.get('arguments', [])), [norm(a['type']) for a in x.get('arguments', [])], x.get('is_static')) for x in c.get('methods', [])}
            en = {e['name']: [v['name'] for v in e['values']] for e in c.get('enums', [])}
            s.cls[c['name']] = dict(base=None, m=m, p={x['name']: norm(x['type']) for x in c.get('members', [])}, sg={}, k={x['name']: norm(x['type']) for x in c.get('constants', [])} | {v: 'int' for vs in en.values() for v in vs}, en=en, builtin=True, ctor=[len(x.get('arguments', [])) for x in c.get('constructors', [])], ops={(o['name'], norm(o.get('right_type', ''))): norm(o['return_type']) for o in c.get('operators', [])}, idx=norm(c.get('indexing_return_type', 'Variant')))
        s.cls['Object']['m']['free'] = ('void', 0, 0, [], False)
        s.fn = {f['name']: (norm(f.get('return_type', 'void')), sum('default_value' not in a for a in f.get('arguments', [])), 99 if f.get('is_vararg') else len(f.get('arguments', []))) for f in d['utility_functions']}
        s.fn |= {'preload': ('Variant', 1, 1), 'load': ('Resource', 1, 1), 'range': ('Array', 1, 3), 'len': ('int', 1, 1), 'str': ('String', 1, 99), 'assert': ('void', 1, 2), 'get_stack': ('Array', 0, 0), 'print_debug': ('void', 0, 99), 'char': ('String', 1, 1), 'is_instance_of': ('bool', 2, 2), 'Color8': ('Color', 3, 4)}
        s.gk = {'PI': 'float', 'TAU': 'float', 'INF': 'float', 'NAN': 'float'}
        for e in d['global_enums']:
            s.enums[e['name']] = 1
            for v in e['values']: s.gk[v['name']] = 'int'
        s.single = {x['name']: x['type'] for x in d['singletons']}
    @staticmethod
    def norm(t):
        if t.startswith(('enum::', 'bitfield::')): return 'int'
        if t.startswith('typedarray::'): return f'Array[{t[12:].split(":")[-1]}]'
        if ',' in t: return 'Variant'
        return t or 'void'

NUM = ('int', 'float')
class Script:
    def __init__(s, path, src): s.path, s.src, s.name, s.base, s.funcs, s.vars, s.consts, s.signals, s.enums, s.inner, s.exports, s.uses_static = path, src, None, 'RefCounted', {}, {}, {}, {}, {}, {}, {}, set()

class Parser:
    def __init__(s, script, api, world, second): s.sc, s.api, s.w, s.second = script, api, world, second; s.toks = tokenize(script.src, script.path); s.i = 0; s.depth = 0; s.scopes = []; s.ret = None; s.cur = script
    # --- utilidades
    @property
    def t(s): return s.toks[s.i]
    def err(s, msg, tok=None):
        if s.second: errors.append(f'{s.sc.path}:{(tok or s.t).line}: {msg}')
    def next(s): t = s.t; s.i += 1; return t
    def at(s, v): return s.t.v == v and s.t.t in ('op', 'id')
    def eat(s, v):
        if s.at(v): s.i += 1; return True
        return False
    def need(s, v):
        if not s.eat(v): raise SyntaxError(f'{s.sc.path}:{s.t.line}: se esperaba {v!r} y hay {s.t.v!r}')
    def ended(s): return s.t.t == 'eof' or (s.t.first and s.depth == 0) or s.at(';')
    # --- tipos
    def find_class(s, n):
        if n in s.cur.inner: return s.cur.inner[n]
        return s.w.get(n)
    def is_type(s, n): return n in s.api.cls or s.find_class(n) is not None or n in ('Variant', 'void', 'bool', 'int', 'float')
    def base_of(s, t):
        t = t.split('[')[0]; k = s.find_class(t)
        if k: return k.base
        return s.api.cls.get(t, {}).get('base')
    def is_a(s, t, u):
        t = (t or '').split('[')[0]; u = u.split('[')[0]
        while t:
            if t == u: return True
            t = s.base_of(t)
        return False
    def fits(s, frm, to):
        if not frm or not to or 'Variant' in (frm, to) or frm == to: return True
        a, b = frm.split('[')[0], to.split('[')[0]
        if a == b: return '[' not in frm or '[' not in to or frm == to
        if {a, b} <= {'int', 'float', 'bool'}: return b != 'bool'
        if {a, b} <= {'String', 'StringName', 'NodePath'}: return True
        if a == 'null': return b not in s.api.cls or not s.api.cls[b].get('builtin')
        if a.startswith('Packed') and b == 'Array' or a == 'Array' and b.startswith('Packed'): return '[' not in to
        if a in ('Vector2', 'Vector2i') and b in ('Vector2', 'Vector2i') or a in ('Color', 'Basis', 'Quaternion') and b in ('Color', 'Basis', 'Quaternion'): return a == b or {a, b} != {'Color', 'Basis'}
        if s.is_a(a, b): return True
        return s.is_a(b, a) and not s.api.cls.get(b, {}).get('builtin')  # conversión descendente implícita
    def member(s, t, name, call=False):
        """Devuelve (clase, tipo|firma) o None si no existe. Sin información: ('?', None)."""
        if not t or t in ('Variant', 'null') : return ('?', None)
        c = t.split('[')[0]
        while c:
            k = s.find_class(c)
            if k:
                if name in k.funcs: return ('f', k.funcs[name])
                if name in k.vars: return ('v', k.vars[name])
                if name in k.consts: return ('v', k.consts[name])
                if name in k.signals: return ('s', k.signals[name])
                if name in k.enums: return ('e', name)
                if name in k.inner: return ('c', name)
                c = k.base; continue
            a = s.api.cls.get(c)
            if not a: return ('?', None)
            if name in a['m']: return ('f', a['m'][name])
            if name in a['p']: return ('v', a['p'][name])
            if name in a['sg']: return ('s', a['sg'][name])
            if name in a['k']: return ('v', a['k'][name])
            if name in a['en']: return ('e', name)
            if name == 'new': return ('f', (c, 0, 99, [], True))
            c = a['base']
        if t == 'Dictionary' or name == 'new': return ('?', None)
        return None
    # --- expresiones
    PREC = [('or', '||'), ('and', '&&'), ('in', 'not in'), ('==', '!=', '<', '>', '<=', '>=', 'is'), ('|',), ('^',), ('&',), ('<<', '>>'), ('+', '-'), ('*', '/', '%'), ('**',)]
    def expr(s):
        a = s.binary(0)
        if s.at('as') and not s.ended(): s.next(); a = s.type()
        if s.at('if') and not s.ended():
            s.next(); s.expr_no_tern(); s.need('else'); b = s.expr()
            if a == b: return a
            if a in NUM and b in NUM: return 'float'
            return a if b == 'null' else b if a == 'null' else 'Variant'
        return a
    def expr_no_tern(s): return s.binary(0)
    def binary(s, lv):
        if lv == len(s.PREC): return s.unary()
        a = s.binary(lv + 1)
        while not s.ended():
            op = s.t.v
            if op == 'not' and s.toks[s.i + 1].v == 'in' and lv == 2: s.next(); s.next(); s.binary(lv + 1); a = 'bool'; continue
            if s.t.t not in ('op', 'id') or op not in s.PREC[lv]: break
            tk = s.next()
            if op == 'is':
                s.eat('not'); s.type(); a = 'bool'; continue
            b = s.binary(lv + 1); a = s.binop(op, a, b, tk)
            if s.at('as') and not s.ended() and lv > 2: break
        return a
    def binop(s, op, a, b, tk):
        if op in ('or', '||', 'and', '&&', 'in', '==', '!=', '<', '>', '<=', '>='):
            if op in ('<', '>', '<=', '>=') and a and b and 'Variant' not in (a, b) and not ({a, b} <= set(NUM)) and a != b: s.err(f'comparación {a} {op} {b}', tk)
            return 'bool'
        if not a or not b or 'Variant' in (a, b): return 'Variant'
        if op == '%' and a in ('String', 'StringName'): return 'String'
        if {a, b} <= {'int', 'float', 'bool'}: return 'float' if 'float' in (a, b) else 'int'
        A = s.api.cls.get(a.split('[')[0], {}); r = A.get('ops', {}).get((op, b.split('[')[0]))
        if r is None and a.split('[')[0] == 'Array' and b.split('[')[0] == 'Array': return a
        if r is None: s.err(f'operador no válido: {a} {op} {b}', tk); return 'Variant'
        return r
    def unary(s):
        t = s.t
        if t.v in ('not', '!') and t.t in ('op', 'id'): s.next(); (s.binary(3) if t.v == 'not' else s.unary()); return 'bool'
        if t.v in ('-', '+', '~') and t.t == 'op': s.next(); return s.unary_pow()
        if s.at('await'): s.next(); r = s.unary(); return 'Variant' if r in ('Signal', None) else r
        return s.postfix(s.primary())
    def unary_pow(s): return s.unary()
    def args(s):
        n, ts = 0, []; s.need('('); s.depth += 1
        while not s.at(')'):
            ts.append(s.expr()); n += 1
            if not s.eat(','): break
        s.need(')'); s.depth -= 1; return ts
    def call(s, sig, ts, name, tk):
        r, lo, hi = sig[0], sig[1], sig[2]
        if not lo <= len(ts) <= hi: s.err(f'{name}(): {len(ts)} argumentos, admite {lo}' + (f'-{hi}' if hi != lo else ''), tk)
        for k, (g, w) in enumerate(zip(ts, sig[3] if len(sig) > 3 else [])):
            if not s.fits(g, w): s.err(f'{name}(): argumento {k + 1} es {g} y espera {w}', tk)
        return r
    def primary(s):
        t = s.next()
        if t.t == 'num': return 'float' if ('.' in t.v or 'e' in t.v and 'x' not in t.v) else 'int'
        if t.t == 'str': return 'StringName' if t.v[0] == '&' else 'NodePath' if t.v[0] == '^' else 'String'
        if t.t == 'path': return 'Node'
        if t.v == '(':
            s.depth += 1; r = s.expr(); s.need(')'); s.depth -= 1; return r
        if t.v == '[':
            s.depth += 1; ts = []
            while not s.at(']'):
                ts.append(s.expr())
                if not s.eat(','): break
            s.need(']'); s.depth -= 1; return 'Array'
        if t.v == '{':
            s.depth += 1
            while not s.at('}'):
                s.expr(); (s.eat(':') or s.need('=')); s.expr()
                if not s.eat(','): break
            s.need('}'); s.depth -= 1; return 'Dictionary'
        if t.t != 'id': raise SyntaxError(f'{s.sc.path}:{t.line}: expresión inesperada {t.v!r}')
        v = t.v
        if v in ('true', 'false'): return 'bool'
        if v == 'null': return 'null'
        if v == 'self': return s.cur.name or s.cur.base
        if v == 'super':
            if s.at('.'): return s.cur.base
            s.args(); return 'Variant'
        if v == 'func': return s.lam(t)
        for sc in reversed(s.scopes):
            if v in sc:
                sc[v][1] = True
                if s.at('('): s.err(f'{v} es una variable, no una función', t)
                return sc[v][0]
        own = s.member('__self__', v) if False else s.self_member(v)
        if own:
            k, x = own
            if k == 'f':
                if s.at('('): return s.call(x, s.args(), v, t)
                return 'Callable'
            if k == 's': return 'Signal'
            if k == 'e': return 'enum:' + v
            if k == 'c': return 'class:' + v
            return x
        if s.at('('):
            if v in s.api.fn: return s.call(s.api.fn[v], s.args(), v, t)
            c = s.api.cls.get(v)
            if c and c.get('builtin'):
                ts = s.args()
                if len(ts) not in c['ctor']: s.err(f'{v}(): no hay constructor con {len(ts)} argumentos', t)
                return v
            if v in ('int', 'float', 'bool', 'String'): s.args(); return v
        if v in s.w: return 'class:' + v if not s.w[v].autoload else v
        if v in s.api.single: return v
        if v in s.api.cls: return 'class:' + v
        if v in s.api.gk: return s.api.gk[v]
        if v in s.api.enums: return 'enum:' + v
        s.err(f'identificador desconocido: {v}', t)
        if s.at('('): s.args()
        return 'Variant'
    def self_member(s, v):
        r = None; c = s.cur
        for d, k in ((c.funcs, 'f'), (c.vars, 'v'), (c.consts, 'v'), (c.signals, 's'), (c.enums, 'e'), (c.inner, 'c')):
            if v in d: return (k, d[v])
        if c is not s.sc:
            for d, k in ((s.sc.consts, 'v'), (s.sc.enums, 'e'), (s.sc.inner, 'c')):
                if v in d: return (k, d[v])
        for en in list(c.enums.values()) + list(s.sc.enums.values()):
            if v in en: pass
        r = s.member(c.base, v); return r if r and r[0] != '?' else None
    def postfix(s, t):
        while not s.ended():
            if s.at('.'):
                s.next(); tk = s.next(); n = tk.v
                if t and t.startswith('enum:'): t = 'int' if not s.at('(') else (s.args(), 'Variant')[1]; continue
                if t and t.startswith('class:'):
                    c = t[6:]; m = s.member(c, n)
                    if n == 'new': s.args(); t = c; continue
                    if m is None: s.err(f'{c} no tiene {n}', tk)
                    if m and m[0] == 'e': t = 'enum:' + n; continue
                    if m and m[0] == 'c': t = 'class:' + n; continue
                else:
                    m = s.member('Callable' if t == 'Callable' else t, n)
                    if m is None: s.err(f'{t} no tiene {n}', tk)
                if s.at('('):
                    ts = s.args()
                    if m and m[0] == 'f': t = s.call(m[1], ts, n, tk); 
                    else:
                        if m and m[0] in 'vs' and m[1] is not None: s.err(f'{n} no es un método', tk)
                        t = 'Variant'
                else: t = 'Variant' if not m or m[0] == '?' else 'Callable' if m[0] == 'f' else 'Signal' if m[0] == 's' else m[1]
                continue
            if s.at('['):
                s.next(); s.depth += 1; s.expr(); s.need(']'); s.depth -= 1
                if t and t.startswith('Array['): t = t[6:-1]
                else: c = s.api.cls.get(t or '', {}); t = c.get('idx', 'Variant') if c.get('builtin') and t not in ('Array', 'Dictionary') else 'Variant'
                continue
            if s.at('('): s.args(); t = 'Variant'; continue
            break
        return t
    def lam(s, ft):
        if s.t.t == 'id': s.next()
        ps = s.params(); r = None
        if s.eat('->'): r = s.type()
        s.need(':'); d, s.depth = s.depth, 0; old, s.ret = s.ret, (r or 'Variant'); s.scopes.append({n: [ty, True] for n, ty, _ in ps})
        line_ind = ft.ind
        if s.t.first: s.block(line_ind, in_lambda=True)
        else: s.simple(lam=True)
        s.scopes.pop(); s.ret = old; s.depth = d; return 'Callable'
    def params(s):
        ps = []; s.need('('); s.depth += 1
        while not s.at(')'):
            n = s.next().v; ty, df = 'Variant', False
            if s.eat(':='): ty = s.expr(); df = True
            elif s.eat(':'):
                ty = s.type()
                if s.eat('='): s.expr(); df = True
            elif s.eat('='): s.expr(); df = True
            ps.append((n, ty, df))
            if not s.eat(','): break
        s.need(')'); s.depth -= 1; return ps
    def type(s):
        tk = s.next(); n = tk.v
        while s.at('.') : s.next(); n = s.next().v
        if n in ('Array', 'Dictionary') and s.at('['):
            s.next(); a = s.type()
            if s.eat(','): s.type()
            s.need(']'); return f'Array[{a}]' if n == 'Array' else 'Dictionary'
        if n in s.cur.enums or n in s.sc.enums or n in s.api.enums: return 'int'
        for c in s.api.cls.values():
            if n in c['en'] and not s.is_type(n): return 'int'
        if not s.is_type(n): s.err(f'tipo desconocido: {n}', tk); return 'Variant'
        return n
    # --- sentencias
    def block(s, parent_ind, in_lambda=False):
        ind = s.t.ind
        if ind <= parent_ind: raise SyntaxError(f'{s.sc.path}:{s.t.line}: bloque vacío o mal sangrado')
        s.scopes.append({})
        while s.t.t != 'eof' and s.t.first and s.t.ind == ind and not (in_lambda and s.t.v in (')', ',', ']', '}')): s.stmt(in_lambda)
        if s.t.first and s.t.ind > ind and s.t.t != 'eof': raise SyntaxError(f'{s.sc.path}:{s.t.line}: sangrado inesperado')
        sc = s.scopes.pop()
        for n, (ty, used, *ln) in sc.items():
            if not used and not n.startswith('_') and ln: s.err_at(f'variable local sin usar: {n}', ln[0])
    def err_at(s, m, line):
        if s.second: errors.append(f'{s.sc.path}:{line}: {m}')
    def body(s, ind):
        s.need(':')
        if s.t.first: s.block(ind)
        else: s.simple()
    def stmt(s, lam=False):
        t = s.t
        if t.v == 'if' and t.t == 'id':
            s.next(); s.expr(); s.body(t.ind)
            while s.at('elif') and s.t.ind == t.ind and s.t.first: s.next(); s.expr(); s.body(t.ind)
            if s.at('else') and s.t.first and s.t.ind == t.ind: s.next(); s.body(t.ind)
        elif t.v == 'while': s.next(); s.expr(); s.body(t.ind)
        elif t.v == 'for':
            s.next(); n = s.next().v; ty = None
            if s.eat(':'): ty = s.type()
            s.need('in'); it = s.expr(); 
            if not ty: ty = 'int' if it in ('int',) else it[6:-1] if it and it.startswith('Array[') else {'PackedStringArray': 'String', 'PackedVector3Array': 'Vector3', 'PackedInt32Array': 'int', 'PackedFloat32Array': 'float'}.get(it, 'Variant')
            if s.toks[s.i - 2].v and False: pass
            s.scopes.append({n: [ty, True]}); s.body(t.ind); s.scopes.pop()
        elif t.v == 'match':
            s.next(); s.expr(); s.need(':'); ind = s.t.ind
            while s.t.first and s.t.ind == ind and s.t.t != 'eof':
                k = s.t
                while True:
                    if not s.eat('_'): s.expr()
                    if not s.eat(','): break
                s.body(k.ind)
        else: s.simple(lam)
    def simple(s, lam=False):
        while True:
            t = s.t
            if t.v in ('pass', 'break', 'continue') and t.t == 'id': s.next()
            elif t.v == 'return':
                s.next(); r = None
                if not s.ended() and not (lam and s.t.v in (')', ',')): r = s.expr()
                if s.ret == 'void' and r: s.err(f'return con valor en función void', t)
                elif s.ret not in (None, 'void', 'Variant') and not r: s.err(f'falta el valor de retorno ({s.ret})', t)
                elif r and s.ret and not s.fits(r, s.ret): s.err(f'devuelve {r} y declara {s.ret}', t)
            elif t.v == 'var' or t.v == 'const':
                s.next(); nt = s.next(); ty = s.decl(nt)
                for sc in s.scopes:
                    if nt.v in sc: s.err(f'{nt.v} ya existe en un ámbito superior', nt)
                if nt.v in s.cur.vars or nt.v in s.cur.funcs or nt.v in s.cur.signals: s.err(f'{nt.v} tapa un miembro del script', nt)
                else:
                    b = s.member(s.cur.base, nt.v)
                    if b and b[0] in ('v', 'f', 's'): s.err(f'{nt.v} tapa un miembro de {s.cur.base}', nt)
                s.scopes[-1][nt.v] = [ty, False, nt.line]
            else:
                a = s.expr()
                if s.t.t == 'op' and s.t.v in ('=', '+=', '-=', '*=', '/=', '%=', '|=', '&=', '**=', '<<=', '>>=') and not s.ended():
                    op = s.next(); b = s.expr()
                    if op.v == '=' and not s.fits(b, a): s.err(f'asigna {b} a {a}', op)
                    elif op.v != '=' and a and b: s.binop(op.v[:-1], a, b, op)
            if s.at(';'): s.next(); 
            if s.ended() or lam and s.t.v in (')', ',', ']', '}'): break
            if s.t.first: break
            raise SyntaxError(f'{s.sc.path}:{s.t.line}: sobra {s.t.v!r}')
    def decl(s, nt):
        if s.eat(':='):
            r = s.expr()
            if r in ('Variant', None): s.err(f'no se puede inferir el tipo de {nt.v}', nt)
            if r == 'void': s.err(f'{nt.v} recibe void', nt)
            return r if r != 'null' else 'Variant'
        ty = 'Variant'
        if s.eat(':'): ty = s.type()
        if s.at('=') : 
            s.next(); r = s.expr()
            if not s.fits(r, ty): s.err(f'{nt.v}: {ty} recibe {r}', nt)
        return ty
    # --- nivel de script
    def script(s, target, ind=0):
        s.cur = target
        while s.t.t != 'eof' and s.t.ind >= ind:
            t = s.t; ann = []
            while s.t.t == 'ann':
                a = s.next(); ann.append(a.v)
                if s.at('('): s.scopes.append({}); s.args(); s.scopes.pop()
            t = s.t; st = s.eat('static')
            if t.t == 'eof' or not ann and t.ind < ind: break
            v = s.t.v
            if v == 'class_name': s.next(); target.name = s.next().v
            elif v == 'extends':
                s.next()
                if s.t.t == 'str':
                    path = s.next().v[1:-1].removeprefix('res://')
                    base = next((sc for sc in s.w.values() if sc.path == path), None)
                    target.base = base.name if base else 'Node'
                else:
                    target.base = s.type()
            elif v == 'signal':
                s.next(); n = s.next().v; target.signals[n] = len(s.params()) if s.at('(') and not s.ended() else 0
            elif v == 'enum':
                s.next(); n = s.next().v if s.t.t == 'id' else None; s.need('{'); s.depth += 1; vals = {}
                while not s.at('}'):
                    k = s.next().v; vals[k] = 'int'
                    if s.eat('='): s.expr()
                    if not s.eat(','): break
                s.need('}'); s.depth -= 1
                if n: target.enums[n] = vals
                else: target.consts |= vals
            elif v in ('var', 'const'):
                s.next(); nt = s.next(); s.scopes.append({}); ty = s.decl(nt)
                if s.at(':') and not s.ended():
                    s.next()
                    while s.t.first and s.t.ind > t.ind and s.t.t != 'eof':
                        g = s.next().v; pi = s.t.ind
                        if s.eat('('): p = s.next().v; s.need(')'); s.scopes.append({p: [ty, True]}); s.body(pi); s.scopes.pop()
                        else: s.body(pi)
                s.scopes.pop(); (target.vars if v == 'var' else target.consts)[nt.v] = ty
                if any(a.startswith('@export') and a not in ('@export_group',) for a in ann): target.exports[nt.v] = ty
                b = s.member(target.base, nt.v)
                if b and b[0] in ('v', 'f', 's'): s.err(f'{nt.v} ya existe en {target.base}', nt)
            elif v == 'func':
                s.next(); nt = s.next(); ps = s.params(); r = 'Variant'
                if s.eat('->'): r = s.type()
                target.funcs[nt.v] = (r, sum(not d for _, _, d in ps), len(ps), [p[1] for p in ps], st)
                b = s.member(target.base, nt.v)
                if b and b[0] == 'f' and s.second and not nt.v.startswith('_') and b[1][2] < 99 and (b[1][1] != sum(not d for _, _, d in ps)): s.err(f'{nt.v}() cambia la firma de {target.base}', nt)
                s.scopes.append({n: [ty, True] for n, ty, _ in ps}); s.ret = r; s.body(t.ind); s.scopes.pop(); s.ret = None
            elif v == 'class': s.next(); n = s.next().v; k = Script(s.sc.path, ''); k.name = n; k.autoload = False; target.inner[n] = s.sc.inner.get(n, k) if s.second else k; k = target.inner[n]; (s.next(), setattr(k, 'base', s.type())) if s.at('extends') else None; s.need(':'); s.script(k, s.t.ind); s.cur = target
            elif ann: continue
            else: raise SyntaxError(f'{s.sc.path}:{t.line}: sentencia inesperada {v!r}')

def main():
    api = Api(sys.argv[1]); dirs = sys.argv[2:] or ['src', 'config']; scripts, world = [], {}
    proj = open(f'{ROOT}/project.godot', encoding='utf8').read(); auto = dict(re.findall(r'^(\w+)="\*?res://([^"]+)"', proj[proj.index('[autoload]'):proj.index('[', proj.index('[autoload]') + 9)], re.M))
    for d in dirs:
        for r, _, fs in os.walk(os.path.join(ROOT, d)):
            for f in sorted(fs):
                if f.endswith('.gd'): p = os.path.relpath(os.path.join(r, f), ROOT).replace(os.sep, '/'); scripts.append(Script(p, open(os.path.join(ROOT, p), encoding='utf8').read()))
    by_path = {s.path: s for s in scripts}
    for s in scripts:
        s.autoload = False; m = re.search(r'^class_name (\w+)', s.src, re.M)
        if m: s.name = m[1]; world[m[1]] = s
        m = re.search(r'^extends (\w+)', s.src, re.M); s.base = m[1] if m else 'RefCounted'
    for n, p in auto.items():
        if p in by_path: by_path[p].autoload = True; world[n] = by_path[p]
        elif not p.startswith('addons/'): errors.append(f'project.godot: autoload {n} no existe')
    for second in (False, True):
        for s in scripts:
            try: Parser(s, api, world, second).script(s)
            except SyntaxError as e:
                if second: errors.append(str(e))
            except IndexError: errors.append(f'{s.path}: fin inesperado')
    # Textos y rutas citados en scripts y escenas.
    keys = set(re.findall(r'^([a-z][\w.]+),', open(f'{ROOT}/config/i18n/strings.csv', encoding='utf8').read(), re.M)); used = set()
    for r, _, fs in os.walk(f'{ROOT}/src'):
        for f in fs:
            if not f.endswith(('.gd', '.tscn')): continue
            p = os.path.relpath(os.path.join(r, f), ROOT).replace(os.sep, '/'); txt = open(os.path.join(ROOT, p), encoding='utf8').read()
            for q in re.findall(r'"((?:ui|vo|note|journal|item|speaker|chapter)\.[\w.]+)"', txt):
                used.add(q)
                if q not in keys and q + '.body' not in keys and not q.endswith(('.', '_')): errors.append(f'{p}: texto {q} no existe')
            for q in re.findall(r'"res://([^"%]+\.\w+)"', txt):
                if not os.path.exists(os.path.join(ROOT, q)): errors.append(f'{p}: ruta res://{q} no existe')
    dyn = ('journal.', 'chapter.', 'vo.memory_', 'ui.finale.title_', 'ui.menu.', 'ui.settings.'); idle = sorted(k for k in keys if k not in used and re.sub(r'\.(title|body)$', '', k) not in used and not k.startswith(dyn))
    if idle: print('textos sin usar:', ', '.join(idle))
    # Escenas: recursos existentes, y propiedades válidas para el tipo o el script de cada nodo.
    ns = 0
    for r, _, fs in os.walk(f'{ROOT}/src'):
        for f in fs:
            if not f.endswith('.tscn'): continue
            ns += 1; p = os.path.relpath(os.path.join(r, f), ROOT).replace(os.sep, '/'); txt = open(os.path.join(ROOT, p), encoding='utf8').read(); ext = {}
            for m in re.finditer(r'^\[ext_resource ([^\]]*)\]', txt, re.M):
                a = dict(re.findall(r'(\w+)="([^"]*)"', m[1])); ext[a['id']] = a['path'][6:]
                if not os.path.exists(os.path.join(ROOT, a['path'][6:])): errors.append(f'{p}: no existe {a["path"]}')
            P = Parser(Script(p, ''), api, world, True); names = set()
            for m in re.finditer(r'^\[(node|sub_resource) ([^\]]*(?:\[[^\]]*\][^\]]*)*)\]\n((?:(?!\[)[^\n]*\n)*)', txt, re.M):
                a = dict(re.findall(r'(\w+)="([^"]*)"', m[2])); ty = a.get('type'); sm = re.search(r'^script = ExtResource\("([^"]+)"\)', m[3], re.M); inst = re.search(r'instance=ExtResource\("([^"]+)"\)', m[2])
                if m[1] == 'node':
                    k = (a.get('parent', ''), a['name'])
                    if k in names: errors.append(f'{p}: nodo repetido {k}')
                    names.add(k); par = a.get('parent')
                    if par not in (None, '.') and tuple([par.rsplit('/', 1)[0] if '/' in par else '.', par.rsplit('/', 1)[-1]]) not in names: errors.append(f'{p}: {a["name"]} cuelga de {par}, que no existe')
                    if ty and ty not in api.cls: errors.append(f'{p}: tipo {ty}')
                sc = by_path.get(ext.get(sm[1], '')) if sm else None
                if inst and ext[inst[1]].endswith('.tscn'):
                    q = open(os.path.join(ROOT, ext[inst[1]]), encoding='utf8').read(); q1 = re.search(r'\[node name="[^"]*" type="(\w+)"[^\]]*\]\nscript = ExtResource\("([^"]+)"\)', q); 
                    if q1: ty = q1[1]; pth = re.search(r'path="res://([^"]+)" id="%s"' % re.escape(q1[2]), q); sc = by_path.get(pth[1]) if pth else None
                if sc and ty and not P.is_a(ty, sc.base) and sc.base in api.cls: errors.append(f'{p}: {a.get("name")} es {ty} y su script extiende {sc.base}')
                for q in re.findall(r'^([\w/]+) = ', m[3], re.M):
                    if q == 'script' or q.startswith(('metadata/', 'shader_parameter/', 'theme_override', 'layout_mode', 'anchors_preset')) or not ty: continue
                    base = sc; ok = False
                    while base is not None and not ok: ok = q in base.exports; base = world.get(base.base)
                    if not ok and not (P.member(ty, q) or (None,))[0] == 'v': errors.append(f'{p}: {a.get("name", ty)} no tiene la propiedad {q}')
    seen = []; [seen.append(e) for e in errors if e not in seen]
    print('\n'.join(seen[:400])); print(f'\n{len(scripts)} scripts y {ns} escenas revisados: {len(seen)} avisos'); return 1 if seen else 0

if __name__ == '__main__': sys.exit(main())
