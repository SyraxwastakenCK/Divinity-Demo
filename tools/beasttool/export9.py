"""the computed flames and the heaps of gold -> dist/assets_9.js and src/content/flame_anims.js"""
import numpy as np,cv2,io,base64,json,os
from PIL import Image
OUT=__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','..'))+'/'
def webp(A,q=80):b=io.BytesIO();Image.fromarray(cv2.cvtColor(A,cv2.COLOR_BGRA2RGBA)).save(b,'webp',quality=q,alpha_quality=82,method=5);return base64.b64encode(b.getvalue()).decode()
AY=dict(wide=166,tall=203,low=92);AS={};M={}
for n in('wide1','wide2','tall1','tall2','low1','low2'):
    F=np.load(f'fl/{n}.npy');N,h,w,_=F.shape;c=8;w2,h2=(w+7)//8*8,(h+7)//8*8;S=np.zeros((h2*((N+c-1)//c),w2*c,4),np.uint8)
    for i in range(N):f=F[i].copy();f[...,3][f[...,3]<4]=0;S[i//c*h2:i//c*h2+h,i%c*w2:i%c*w2+w]=f
    AS['flame_'+n]=webp(S);M[n]=dict(n=N,c=c,w=w2,h=h2,ax=w/2,ay=AY[n[:-1]],fps=26)
G=[]
for k in range(4):
    q=json.load(open(f'fl/hoard_{k}.json'))
    for s in'bf':im=cv2.imread(f'fl/hoard_{k}_{s}.png',-1);AS[f'hoard_{k}_{s}']=webp(im,86)
    G.append(dict(w=im.shape[1],h=im.shape[0],ax=q[0],ay=round(q[1],1),r=q[2],ht=q[3]))
open(OUT+'src/content/flame_anims.js','w').write("/* ---- src/content/flame_anims.js ---- */\n'use strict';\n/* Sheets made by tools/beasttool/: flames filmed from a computed fire (flame.py), heaps of gold put together coin by coin (gold.py) */\nconst FLAME_ANIMS="+json.dumps(M,separators=(',',':'))+";\nconst HOARD_ART="+json.dumps(G,separators=(',',':'))+";\n\n;\n")
open(OUT+'dist/assets_9.js','w').write("window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},{"+','.join('"fx_%s":"data:image/webp;base64,%s"'%(k,v) for k,v in AS.items())+"});\n")
print(os.path.getsize(OUT+'dist/assets_9.js')/1e6,{k:len(v)//1024 for k,v in AS.items()})
