"""the finished frames -> one sheet for each movement (webp) and their numbers"""
import numpy as np,json,base64,io,math
from PIL import Image
import cv2,sys
from concurrent.futures import ThreadPoolExecutor
D='/tmp/claude-0/s/365600678939/scratchpad/dk/';OUT=__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','..'))+'/';S=.85;AX,AY=390,560
NM=dict(fly=(27,1),hin=(30,0),hb=(28,1),hout=(28,0),launch=(26,0),touch=(26,0),unfold=(28,0),gin=(28,0),gb=(28,1),gout=(26,0),ready=(18,1),idle=(13,1),look=(16,0),back=(16,0),low=(16,0),settle=(18,0),sleep=(9,1),walk=(0,1),stepin=(26,0),die=(20,0),hit=(24,0),fall=(26,1),impact=(20,0))
def one(n):
    F=np.load(D+f'c_{n}.npy');a=F[...,3].max(0)>3;ys,xs=np.where(a);x0,x1,y0,y1=max(0,xs.min()-2),xs.max()+3,max(0,ys.min()-2),ys.max()+3;N=len(F);w=(int(math.ceil((x1-x0)*S))+9)//8*8;h=(int(math.ceil((y1-y0)*S))+9)//8*8
    r,c=min(((math.ceil(N/c),c) for c in range(2,N+1) if c*w<=4000 and math.ceil(N/c)*h<=4000),key=lambda q:(q[0]*q[1],abs(q[1]*w-q[0]*h)));A=np.zeros((r*h,c*w,4),np.uint8)
    for i in range(N):
        f=F[i,y0:y1,x0:x1].astype(np.float32);f[...,:3]*=f[...,3:]/255;f=cv2.resize(f,None,fx=S,fy=S,interpolation=cv2.INTER_AREA);al=f[...,3:];f[...,:3]=np.where(al>.5,f[...,:3]/np.maximum(al,.5)*255,0);f[...,3]=np.where(f[...,3]<5,0,f[...,3]);Y,X=i//c*h,i%c*w;A[Y:Y+f.shape[0],X:X+f.shape[1]]=f.clip(0,255).round()
    b=io.BytesIO();Image.fromarray(cv2.cvtColor(A,cv2.COLOR_BGRA2RGBA)).save(b,'webp',quality=74,alpha_quality=74,method=5)
    G=F.astype(np.float32)/255;P=G[...,:3]*G[...,3:];d=[float(np.abs(P[i]-P[(i+1)%N]).sum()/1e4) for i in range(N)]
    return n,b.getvalue(),dict(n=N,c=c,w=w,h=h,ax=round(float((AX-x0)*S),1),ay=round(float((AY-y0)*S),1),fps=NM[n][0],**({'loop':1} if NM[n][1] else {})),d,(P[0],P[-1])
with ThreadPoolExecutor(4) as X:R=list(X.map(one,NM))
K={r[0]:r for r in R}
for n,b,m,d,_ in R:print(n,m,len(b)//1024,'KB  step mean %.2f max %.2f'%(np.mean(d[:-1]),max(d[:-1])),('wrap %.2f'%d[-1]) if NM[n][1] else '')
J=lambda a,b,e=1,s=0:float(np.abs(K[a][4][e]-K[b][4][s]).sum()/1e4)
print({k:round(J(*k),2) for k in(('fly','hin'),('hin','hb'),('hb','hout'),('hout','fly'),('launch','fly'),('fly','touch'),('touch','ready'),('unfold','ready'),('ready','launch'),('ready','gin'),('gin','gb'),('gb','gout'),('gout','ready'),('idle','unfold'),('idle','stepin'),('idle','look'),('look','idle'),('idle','settle'),('settle','sleep'),('ready','die'),('hit','fall'),('fall','impact'))})
import comp
from clips import *
def mouth(w,head,mv):P=swayit(geo(w),(0,0),head)+np.array(mv);q=(P[19]+P[20])/2;t=P[15];return[round(float((q[0]-AX)*S),1),round(float((q[1]-AY)*S),1)]
HB=[mouth({'H2':1},(3*SI(p-.2)+1.2*SI(p*5),3*SI(p-.45)+SI(p*7)),(-2,bob(p))) for p in np.arange(28)/28]
GB=[mouth({'G2':1},(3*SI(p)+1.3*SI(p*5),2.5*SI(p-.3)+SI(p*7)),(0,0)) for p in np.arange(28)/28]
C_={r[0]:r[2] for r in R};C_['hb']['m']=HB;C_['gb']['m']=GB;print(HB[0],GB[0])
W1=(np.where(K['idle'][4][0].sum(2)>.05)[1]);px=(W1.max()-W1.min())*S
q=np.array(KP['sleep3'])+np.array(FL['sleep3'][23]);NO=[round(float((q[0]-AX)*S),1),round(float((q[1]-AY)*S),1)];print('nose',NO)
A={'nose':NO,'px':round(float(px),1),'stride':round(38*2/.62*S,1),'seq':C_}
open(OUT+'src/content/dragon_anims.js','w').write("/* ---- src/content/dragon_anims.js ---- */\n'use strict';\n/* The dragon's movements: written by tools/dragontool/export.py from the drawn poses. n frames in rows of c, each w x h,\n   standing point ax,ay; m = where the mouth is, frame by frame (from the standing point); px = length of the standing dragon. */\nconst DRAGON_ANIMS="+json.dumps(A,separators=(',',':'))+";\n\n;\n")
open(OUT+'dist/assets_7.js','w').write("window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},{"+','.join('"dragon_%s":"data:image/webp;base64,%s"'%(r[0],base64.b64encode(r[1]).decode()) for r in R)+"});\n")
import os;print(os.path.getsize(OUT+'dist/assets_7.js')/1e6,'MB; decoded',sum(m['w']*m['h']*m['c']*math.ceil(m['n']/m['c'])*4 for m in C_.values())/1e6)
