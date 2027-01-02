"""seq/*.pkl (seq.py) -> dist/assets_31.js and src/content/siren_anims.js. Run from the project folder with SIREN=the working folder."""
import sys,os,pickle,json,io,base64;sys.path.insert(0,'tools/dragontool')
import numpy as np,cv2
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
S=os.environ['SIREN'];Z=.47;ZM=.5   # ZM: the map, against the strip
# the water line (wl) and the head (hx,hy) in the 640 x 608 picture, and which way the picture looks
P=dict(a_idle=(310,317,103,-1),a_song=(310,317,103,-1),a_cry=(310,317,103,-1),a_swim=(300,155,265,-1),a_attack=(385,175,240,-1),a_grab=(345,300,150,1),a_drag=(300,300,330,1),
 b_idle=(305,276,145,-1),b_song=(305,276,145,-1),b_cry=(305,276,145,-1),b_swim=(285,155,210,-1),b_attack=(385,215,215,-1),b_grab=(345,270,150,1),b_drag=(300,330,330,1),
 c_idle=(285,320,103,1),c_song=(285,320,103,1),c_cry=(300,360,130,1),c_swim=(275,483,207,1),c_attack=(300,370,130,1),c_grab=(330,360,130,1),c_drag=(300,390,310,1))
# the arm is flung out in one beat: the pictures in between, where it was only a smear, are left out
PICK=dict(a_cry=[0,1,4,5,6,5,4,1])
def one(k):
    loop,fps,F=pickle.load(open(S+'/seq/'+k+'.pkl','rb'));F=[F[i] for i in PICK[k]] if k in PICK else F;A=np.max([f[...,3] for f in F],0);ys=np.where(A.max(1)>.04)[0];xs=np.where(A.max(0)>.04)[0];x0,x1,y0,y1=max(0,xs[0]-4),min(640,xs[-1]+5),max(0,ys[0]-4),min(608,ys[-1]+5)
    G=[cv2.resize(f[y0:y1,x0:x1],None,fx=Z,fy=Z,interpolation=cv2.INTER_AREA) for f in F];h,w=G[0].shape[:2];n=len(G);c=max(1,min(n,int(np.ceil((n*h/w)**.5))));r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32)
    for i,f in enumerate(G):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
    al=sh[...,3:].clip(0,1);al[al<.012]=0;rgb=np.where(al>0,sh[...,:3]/np.maximum(al,.004),0).clip(0,1);b=io.BytesIO();Image.fromarray((np.dstack([rgb[...,::-1],al])*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=82,alpha_quality=88,method=5)
    # the map of her parts, small: how much of a point is skin (red), tail (green), hair, corals or bright fins (blue)
    N=pickle.load(open(S+'/sqr/'+k+'.pkl','rb'))[2];N=[N[i].astype(np.float32) for i in PICK[k]] if k in PICK else [q.astype(np.float32) for q in N];mh,mw=max(1,round(h*ZM)),max(1,round(w*ZM));ms=np.zeros((r*mh,c*mw,3),np.float32)
    for i,q in enumerate(N):
        a=q[...,3:];g=q[...,:3]/np.maximum(a,.02);lo=g.min(2,keepdims=True);v=(g-lo)/np.maximum(g.max(2,keepdims=True)*.85,.05);v=(v/np.maximum(v.sum(2,keepdims=True),1))*(a>.3);d=(a>.3).astype(np.float32)
        # the ink between has no colour: the parts are drawn a little over it
        v=cv2.GaussianBlur(v,(0,0),1.1)/np.maximum(cv2.GaussianBlur(d[...,0],(0,0),1.1),.05)[...,None];
        # no hard border between skin and scales: the tail fades into the hips, as the scales of a fish thin out (v: blue, green, red)
        q2=v[...,1]+v[...,2];m=lambda x:cv2.GaussianBlur(x,(0,0),9);u=m(v[...,1])/np.maximum(m(q2),.02);u=np.clip((u-.12)/.76,0,1);v[...,1]=q2*u;v[...,2]=q2*(1-u);
        ms[i//c*mh:i//c*mh+mh,i%c*mw:i%c*mw+mw]=cv2.resize(v[y0:y1,x0:x1],(mw,mh),interpolation=cv2.INTER_AREA)
    bm=io.BytesIO();Image.fromarray((ms[...,::-1].clip(0,1)*255+.5).astype(np.uint8),'RGB').save(bm,'WEBP',quality=80,method=6);MAP='data:image/webp;base64,'+base64.b64encode(bm.getvalue()).decode()
    wl,hx,hy,f=P[k];return k,dict(n=n,c=c,w=w,h=h,ax=round((320-x0)*Z,1),ay=round((wl-y0)*Z,1),hx=round((hx-320)*Z,1),hy=round((hy-wl)*Z,1),f=f,fps=fps,loop=loop),'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(),MAP
if __name__=='__main__':
    with ProcessPoolExecutor(4) as E:R=list(E.map(one,P))
    A={};B={}
    for k,m,u,v in R:A.setdefault(k[0],{})[k[2:]]=m;B['siren_'+k]=u;B['sirmap_'+k]=v
    import re   # what else lies in the file (rocks, shrines) stays
    for k,u in re.findall(r'"([a-z_0-9]+)"\s*:\s*"(data:image/webp;base64,[^"]+)"',open('dist/assets_31.js').read() if os.path.exists('dist/assets_31.js') else ''):B.setdefault(k,u)
    open('dist/assets_31.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(B,separators=(',',':'))+');\n')
    open('src/content/siren_anims.js','w').write("""/* ---- src/content/siren_anims.js ----  made by tools/sirenart/pack.py: do not edit by hand
   The three sirens: every movement as a strip of pictures (n in all, c to a row, w x h each; ax,ay the point on the water
   line, hx,hy the head from there, f which way the picture looks, fps, loop). a the pale one, b the coral-haired, c the masked. */
'use strict';
const SIREN_ANIMS="""+json.dumps(A,separators=(',',':'))+';\n')
    print(sum(m['w']*m['h']*m['n'] for _,m,*_ in R)/1e6,'Mpx',os.path.getsize('dist/assets_31.js')/1e6,'MB')
