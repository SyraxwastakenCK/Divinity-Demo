"""Fire computed, not drawn: burning gas in a box of air (velocity, pressure, buoyancy, whirls), filmed and made to loop.
   python3 flame.py NAME  ->  fl/NAME.npy (N x H x W x 4, BGRA)"""
import numpy as np,cv2,sys
from scipy.fft import dctn,idctn
from scipy.ndimage import gaussian_filter
S={'t%d'%k:(112,150,.40+.07*(k%3),[1.,.85,1.15,.95,1.1,.9,1.05,.8][k],[1.1,1.2,1.05,1.15,1.1,1.2,1.,1.15][k],31+k*13) for k in range(8)}
def run(n,N=40,X=14,scale=1.):
    W,H,wf,cool,buoy,seed=S[n];rng=np.random.RandomState(seed);PAD=24;w,h=W+2*PAD,H+PAD;u=np.zeros((h,w),np.float32);v=u.copy();r=u.copy();s=u.copy()
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32);kx=2*np.cos(np.pi*np.arange(w)/w)-2;ky=2*np.cos(np.pi*np.arange(h)/h)-2;K=ky[:,None]+kx[None];K[0,0]=1
    y0=h-10;cx=w/2;hw=W*wf/2;L=[]
    def adv(f,du,dv,cub=True):
        du=np.asarray(du,np.float32);dv=np.asarray(dv,np.float32);f=np.asarray(f,np.float32);g=cv2.remap(f,xx-du,yy-dv,cv2.INTER_CUBIC if cub else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
        if cub:lo=cv2.erode(f,np.ones((3,3)));hi=cv2.dilate(f,np.ones((3,3)));lo=cv2.remap(lo,xx-du,yy-dv,cv2.INTER_NEAREST);hi=cv2.remap(hi,xx-du,yy-dv,cv2.INTER_NEAREST);g=np.clip(g,lo,hi)
        return g
    ph=rng.uniform(0,6.28,(7,));fr=rng.uniform(.7,2.2,(7,));A=np.arange(w)
    warm=110;tot=warm+(N+X)*3;dt=1.
    for t in range(tot):
        tt=t/60.
        # the bed it feeds on: tongues that come and go along it
        prof=np.clip(1-((A-cx)/hw)**2,0,1)**.6;m=np.zeros(w)
        for k in range(7):m+=np.sin(A/w*(k+2)*5.2+ph[k]+tt*fr[k]*4.4*(1 if k%2 else -1))
        m=np.clip(.62+m/7*1.35,0,1)*prof;src=np.exp(-((yy-(y0-5*prof[None]))/(2.2+3.2*m[None]))**2)*m[None]
        r=np.maximum(r,src*1.05);s=np.minimum(s+src*.06,1)
        b=buoy*.075*np.clip(r,0,1)+.012*s
        v-=b.astype(np.float32)
        # whirls
        wz=np.gradient(v,axis=1)-np.gradient(u,axis=0);aw=np.abs(wz);gy,gx=np.gradient(aw);l=np.hypot(gx,gy)+1e-5;e=.1;u+=(e*gy/l*wz).astype(np.float32)*.9;v-=(e*gx/l*wz).astype(np.float32)*.9
        # gusts at the edge of the flame
        if t%4==0:
            q=gaussian_filter(rng.randn(h,w).astype(np.float32),7)*7;gy,gx=np.gradient(q);G=(gx*1.2,gy*1.2)
        u+=(G[1]*np.clip(r+.2,0,1)).astype(np.float32);v+=(-G[0]*np.clip(r+.2,0,1)).astype(np.float32)
        q=np.clip(s*1.6,0,1);v=v*(1-.10*q)-(.10*q*2.9).astype(np.float32);u=(u*(1-.05*np.clip(1-r,0,1))-.0009*(xx-cx)*np.clip((y0-yy)/60,0,1)).astype(np.float32)
        div=np.gradient(u,axis=1)+np.gradient(v,axis=0)-.035*np.clip(r-.15,0,1)*np.exp(-((yy-y0)/26)**2);p=idctn(dctn(div,type=2)/K,type=2);gy,gx=np.gradient(p.astype(np.float32));u-=gx;v-=gy
        u*=.988;v*=.992;u=adv(u,u,v,False);v=adv(v,u,v,False)
        r=adv(r,u,v);r=np.maximum(0,r-cool*.0098*(1+.7*(1-r)));r=cv2.GaussianBlur(r,(0,0),.62);s=adv(s,u,v,False)*.985
        if t>=warm and (t-warm)%3==0:L.append(r[PAD:PAD+H-10+10,PAD:PAD+W].copy())
    L=np.array(L[:N+X]);F=L[:N].copy()
    for i in range(X):a=(i+1)/(X+1);F[N-X+i]=L[N-X+i]*(1-a)+0*a if False else F[N-X+i]
    # the loop: the first pictures grow out of those that would have followed the last
    for i in range(X):a=(i+1)/(X+1);a=a*a*(3-2*a);F[i]=np.maximum(L[N+i]*(1-a),0)+L[i]*a
    return F
R=np.array([[0,58,8,2],[.1,158,28,4],[.24,228,68,8],[.42,253,122,16],[.62,255,178,42],[.82,255,222,104],[1,255,247,196]],np.float32)
from scipy.ndimage import zoom
T=None
def comp(items,W,H,N=40):
    """a fire of several tongues, one behind the other: (sim, x centre, base y, size, height stretch, phase, mirrored, brightness)"""
    global T
    if T is None:T={k:np.load(f'fl/{k}.npy') for k in S}
    O=np.zeros((N,H,W,4),np.float32);yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    for k,x,y,sz,st,ph,mi,br in items:
        F=T[k];h,w=F.shape[1:]
        for i in range(N):
            f=F[(i+ph)%N];mx=(xx-x)/(sz*1.14)*(-1 if mi else 1)+w/2;my=(yy-y)/(sz*st*1.12)+h-11;g=cv2.remap(f,mx,my,cv2.INTER_CUBIC,borderValue=0).clip(0,1.1);g=g*np.clip(np.minimum(mx,w-1-mx)/8,0,1)*np.clip(my/10,0,1)
            soft=cv2.GaussianBlur(g,(0,0),4.5);g=np.maximum(g,soft*.62)
            up=np.clip((y-yy)/(H*.75),0,1);q=g/.72;t=np.clip(q*(1.02-.42*up)*br,0,1);c=np.stack([np.interp(t,R[:,0],R[:,j]) for j in(3,2,1)],-1);a=np.clip((q-.05)/.42,0,1);a=a*a*(3-2*a)*(.93-.25*up);a*=np.clip((y+5-yy)/9.,0,1)
            o=O[i];ao=a+o[...,3]*(1-a);o[...,:3]=np.where(ao[...,None]>1e-3,(c*a[...,None]+o[...,:3]*(o[...,3]*(1-a))[...,None])/np.maximum(ao,1e-3)[...,None],c);o[...,3]=ao
    O[...,3]*=255;return O.clip(0,255).astype(np.uint8)
C={'wide1':([('t1',60,150,.8,1.35,5,0,.9),('t4',118,150,.85,1.3,22,1,.9),('t0',88,154,1.05,1.45,0,0,1),('t2',44,162,.62,1.2,14,0,1),('t6',130,162,.62,1.2,31,1,1),('t5',88,166,.75,1.1,9,1,1.05)],176,172),
 'wide2':([('t3',56,150,.9,1.4,12,1,.9),('t7',122,151,.8,1.45,3,0,.9),('t5',94,154,1.0,1.55,27,1,1),('t0',134,162,.6,1.2,35,1,1),('t4',48,163,.66,1.15,19,0,1),('t2',84,166,.78,1.05,33,0,1.05)],176,172),
 'tall1':([('t0',56,196,.95,1.95,4,0,.92),('t6',70,199,.72,1.7,20,1,1),('t3',46,202,.6,1.3,30,0,1.05)],120,208),
 'tall2':([('t5',64,196,.95,1.95,11,1,.92),('t1',50,199,.72,1.75,2,0,1),('t7',72,202,.6,1.35,24,1,1.05)],120,208),
 'low1':([('t2',36,84,.6,.95,8,0,.95),('t7',78,82,.66,1.15,30,1,.95),('t4',124,83,.62,1.05,18,0,.95),('t1',148,88,.42,.9,2,1,1),('t3',56,91,.5,.8,25,0,1.05),('t6',102,92,.52,.8,12,1,1.05),('t5',22,89,.4,.8,36,0,1)],176,98),
 'low2':([('t5',44,83,.62,1.1,28,1,.95),('t0',92,82,.62,.95,6,0,.95),('t3',134,84,.6,1.0,35,1,.95),('t6',26,89,.42,.8,15,0,1),('t1',70,91,.52,.85,21,1,1.05),('t4',116,92,.5,.85,1,0,1.05),('t2',152,88,.38,.8,10,1,1)],176,98)}
if __name__=='__main__':
    if sys.argv[1]=='comp':
        for n in sys.argv[2:]:np.save(f'fl/{n}.npy',comp(*C[n]));print(n)
    else:
        for n in sys.argv[1:]:np.save(f'fl/{n}.npy',run(n))
