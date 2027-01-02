#!/usr/bin/env python3
"""Finds in the drawn sets (royal, unfree, desert folk and soldiers, pirates) the places where one picture is far from the next, and writes for each
of the two pictures where the body stands: middle and width across, and height -> src/content/between_art.js, used by src/render/between.js.
  node tools/between/sets.js /tmp/sets.json && python3 tools/between/jumps.py /tmp/sets.json"""
import re,base64,io,json,sys,os,glob
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));A=json.load(open(sys.argv[1]));LIM=20
def stat(a,ax,ay):
    n=a.sum();cx=(a.sum(0)*(np.arange(a.shape[1])*2+1)).sum()/n;sx=((a.sum(0)*(np.arange(a.shape[1])*2+1-cx)**2).sum()/n)**.5
    c=np.cumsum(a.sum(1))/n;top=ay-2*int(np.searchsorted(c,.04));return[round(cx-ax),round(sx),max(8,round(top))]
def one(t):
    s,q,b=t;Q=A[s][q];im=Image.open(io.BytesIO(base64.b64decode(b))).convert('RGBA');c=Q.get('c') or Q['n'];w,h=Q['w'],Q['h'];z=im.width/(c*w);F=[];T=[]
    for f in range(Q['n']):
        x,y=(f%c)*w,(f//c)*h;a=np.asarray(im.crop((round(x*z),round(y*z),round((x+w)*z),round((y+h)*z))).resize((max(1,w//2),max(1,h//2)),Image.BOX)).astype(np.float32)/255;F.append((a[...,:3]*.6+.4)*a[...,3:]);T.append(stat(a[...,3],Q['ax'],Q['ay']))
    m=[max(1,(f.sum(2)>.3).sum()) for f in F];o=Q.get('o') or list(range(Q['n']));r={}
    for i in range(len(o)-(1 if Q.get('once') else 0)):
        a,b=o[i],o[(i+1)%len(o)]
        if a!=b and float(np.abs(F[a]-F[b]).mean(2).sum()/min(m[a],m[b])*100)>(3 if Q.get('film') else LIM):r['%d>%d'%(a,b)]=T[a]+T[b]
    return s,q,r
if __name__=='__main__':
    T=[]
    for f in glob.glob(ROOT+'/dist/assets_*.js'):
        for m in re.finditer(r'beast_(\w+?)_(\w+)["\']?\s*[:\]=]+\s*["\']data:image/\w+;base64,([^"\']+)',open(f).read()):
            if m[1] in A and m[2] in A[m[1]] and not A[m[1]][m[2]].get('go'):T.append((m[1],m[2],m[3]))
    O={}
    with ProcessPoolExecutor(2) as ex:
        for s,q,r in ex.map(one,T):
            if r:O.setdefault(s,{})[q]=r
    t=json.dumps({s:dict(sorted(O[s].items())) for s in sorted(O)},separators=(',',':'))
    open(ROOT+'/src/content/between_art.js','w').write("/* ---- src/content/between_art.js ---- */\n/* Written by tools/between/jumps.py: where in a drawn set one picture is far from the next, and how the body stands in both\n   [middle from the standing point, width, height, the same of the next], in pixels of the picture. Used by render/between.js. */\nconst SET_JUMPS="+t+";\n")
    print(sum(len(r) for s in O.values() for r in s.values()),'places,',len(t),'bytes')
