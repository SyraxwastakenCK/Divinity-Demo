#!/usr/bin/env python3
"""The sharp grounds (tools/ground/upscale.py) made ready for the game: the cut lines at the edges of the soft ones are healed with another piece of the
same painting, very large light and dark patches are evened out a little (they would show the repeat), 512 points, and all go into one file.
   python3 tools/ground/pack.py IN_DIR ROCK.png dist/assets_30.js [preview.png]"""
import sys,io,json,base64,numpy as np,cv2
from scipy.fft import rfft2,irfft2,fftfreq,rfftfreq
from concurrent.futures import ThreadPoolExecutor
I,R,O=sys.argv[1:4]
SEAM=['sand_smooth','sand_ripples','snow_powder','snow_drifts','sand_pebbles','ice']
ALL=['grass_lush','grass_flowers','grass_dry','grass_forest','grass_patchy','grass_rocky','sand_smooth','sand_ripples','sand_pebbles','sand_rocky','sand_cracked','snow_powder','snow_drifts','snow_mud','snow_tundra','ice','basalt','ash','scoria']
def G(a,s):                                       # wrapped gaussian blur, as quick for a wide one as for a narrow one
    a=np.asarray(a,np.float32);n=a.shape[0];w=np.exp(-2*(np.pi*s)**2*(fftfreq(n)[:,None]**2+rfftfreq(n)[None]**2)).astype(np.float32);return irfft2(rfft2(a,axes=(0,1))*(w[...,None] if a.ndim>2 else w),s=(n,n),axes=(0,1))
def bands(a,b,m):                                 # b over a where m, each fineness faded over its own width
    o=np.zeros_like(a);pa,pb=a,b;s=2.
    for k in range(6):
        na,nb=G(pa,s),G(pb,s);w=G(m,s*1.4)[...,None];o+=(pa-na)*(1-w)+(pb-nb)*w;pa,pb=na,nb;s*=1.8
    w=G(m,s)[...,None];return o+pa*(1-w)+pb*w
def heal(a):
    n=a.shape[0]
    for ax in(1,0):
        lo,hi=-int(n*.05),int(n*.24);m=np.zeros((n,n),np.float32);ix=np.arange(lo,hi)%n
        if ax:m[:,ix]=1
        else:m[ix]=1
        ring=(np.abs(G(m,16)-.5)<.42)[::4,::4];q=G(a,4)[::4,::4];best=None
        for d in range(int(n*.34),int(n*.66),16):
            for e in((0,) if ax else range(0,n,32)):
                sh=(e,d) if ax else (d,e);v=((q-np.roll(q,(sh[0]//4,sh[1]//4),(0,1)))[ring]**2).mean()
                if best is None or v<best[0]:best=(v,sh)
        a=bands(a,np.roll(a,best[1],(0,1)),m)
    return a
def one(k):
    a=cv2.imread(R if k=='rock' else f'{I}/{k}.png').astype(np.float32);a=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA)
    if k in SEAM:a=heal(a)
    L=G(a,150);a=a-(L-a.mean((0,1)))*.45
    a=cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA);a=np.clip(a+(a-G(a,.8))*.35,0,255);return a,cv2.imencode('.webp',a.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92])[1].tobytes()
out={};pv=[]
with ThreadPoolExecutor(4) as E:
    for k,(a,b) in zip(ALL+['rock'],E.map(one,ALL+['rock'])):out['tx_h_'+k]='data:image/webp;base64,'+base64.b64encode(b).decode();print(k,len(b)//1024,end='  ');pv.append(a)
open(O,'w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(out,separators=(',',':'))+');')
if len(sys.argv)>4:
    im=np.zeros((1200,1800,3),np.uint8)
    for i,a in enumerate([pv[j] for j in(6,7,11,12,8,15)]):
        b=cv2.resize(a,(300,300),interpolation=cv2.INTER_AREA).astype(np.uint8);y,x=i//3*600,i%3*600
        for q in range(4):im[y+q//2*300:y+q//2*300+300,x+q%2*300:x+q%2*300+300]=b
    cv2.imwrite(sys.argv[4],im)
