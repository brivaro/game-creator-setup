#!/usr/bin/env python3
"""Une a mano lo que git merge-file no sabe: listas que crecen por los dos lados (import, CLASSES, PROPS, signos, tramos de campaña).

  python3 tools/work/union.py <carpeta de copias> <copia> <fichero...>     lo llama zone.mjs merge con lo que choca
"""
import os
import re
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
W, name, files = sys.argv[1], sys.argv[2], sys.argv[3:]
IMP=re.compile(r"import\s+(?:(\* as [\w$]+)|\{([^}]*)\})\s+from\s+'([^']+)';")
def imports(a,b):
    out=[];seen={}
    for side in (a,b):
        for m in IMP.finditer(side):
            star,names,mod=m.groups()
            if star:
                key=('*',mod,star)
                if key not in seen: seen[key]=len(out); out.append([star,mod])
            else:
                ns=[n.strip() for n in names.split(',') if n.strip()]; key=('{',mod)
                if key in seen: cur=out[seen[key]][0]; cur+= [n for n in ns if n not in cur]
                else: seen[key]=len(out); out.append([ns,mod])
    return ' '.join("import %s from '%s';"%(x if isinstance(x,str) else '{ '+', '.join(x)+' }',m) for x,m in out)
def only_imports(t): return re.sub(IMP,'',t).strip()=='' 
def hunk(a,b,f):
    A,B=a.rstrip('\n'),b.rstrip('\n')
    la,lb=A.split('\n'),B.split('\n')
    # líneas de import al principio de los dos lados
    ia=[l for l in la if l.startswith('import ')]; ib=[l for l in lb if l.startswith('import ')]
    if ia and ib and all(only_imports(l) for l in ia+ib):
        ra=[l for l in la if not l.startswith('import ')]; rb=[l for l in lb if not l.startswith('import ')]
        rest=ra if f.endswith('campaign.mjs') and ra else ra+[l for l in rb if l not in ra]
        return '\n'.join(rest+[imports('\n'.join(ia),'\n'.join(ib))] if f.endswith('campaign.mjs') else [imports('\n'.join(ia),'\n'.join(ib))]+rest)+'\n'
    if f.endswith('godot.mjs') and 'export const CLASSES' in A:
        ka=dict(re.findall(r"(\w+): (\[[^\]]*\])",A)); new=[(k,v) for k,v in re.findall(r"(\w+): (\[[^\]]*\])",B) if k not in ka]
        return A.replace('export const CLASSES = { ','export const CLASSES = { '+''.join('%s: %s, '%kv for kv in new),1)+'\n'
    if f.endswith('glyphs.mjs'):
        cur=open(os.path.join(ROOT,f)).read(); keep=[]
        for l in lb:
            for m in re.finditer(r"('(?:[^'])'|\d): (\[\[\[.*?\]\]\]),?",l):
                if not re.search(r"(^|[\s{,])"+re.escape(m.group(1))+r": \[\[\[",cur): keep.append('  %s: %s,'%(m.group(1),m.group(2)))
        return A+'\n'+'\n'.join(keep)+('\n' if keep else '')
    if f.endswith('campaign.mjs'):
        step='const step = async'
        if step in A and step in B: return B[:B.rindex(step)]+A+'\n'
        if A.startswith('await step(') :
            out=[]
            for x in la:
                t=re.match(r"await step\((\d+), '([^']+)'",x); y=next((q for q in lb if t and q.startswith(t.group(0))),None)
                if y and y!=x:
                    for call in re.findall(r"if \((?:UNDER|MARKET|arg\.includes\('--\w+'\))\) await \w+\(\); ",y):
                        if call not in x:
                            pre=y[:y.index(call)].split('; ')[-2] if '; ' in y[:y.index(call)] else None
                            i=x.index(pre+'; ')+len(pre)+2 if pre and pre in x and 'await bot.route' in pre else x.index('async () => { ')+len('async () => { ')
                            x=x[:i]+call+x[i:]
                out.append(x)
            return '\n'.join(out)+'\n'
    if f.endswith('flood.mjs'): return A.replace("!/^(FlagMover|IceDoor)$/.test(o.c)","(!/^(FlagMover|IceDoor)$/.test(o.c) || o.x?.revert_flag === 'night_over')")+'\n'
    if f.endswith('story.mjs') and 'SCARECROWS' in A: return A+'\n'+'\n'.join(l for l in lb if 'GazeStatue' not in l)+'\n'
    if f.endswith('.md'): return A+'\n'
    # Si los dos lados retocan la misma línea no es una lista que crece: eso se resuelve a mano.
    if {l.strip()[:28] for l in la if l.strip()} & {l.strip()[:28] for l in lb if l.strip()}: raise SystemExit(f'{f}: los dos lados cambian la misma línea')
    return A+'\n'+B+'\n'
for f in files:
    m,a,b=[os.path.join(x,f) for x in (ROOT,W+'/_base',W+'/'+name)]
    r=subprocess.run(['git','merge-file','-p','-L','aquí','-L','base','-L',name,m,a,b],capture_output=True,text=True)
    n=[0]
    def rep(x): n[0]+=1; return hunk(x.group(1),x.group(2),f)
    s=re.sub(r"<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n",rep,r.stdout,flags=re.S)
    assert '<<<<<<<' not in s,f
    open(m,'w').write(s); print(name,f,n[0],'resueltos')
