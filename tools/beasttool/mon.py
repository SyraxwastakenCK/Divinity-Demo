"""common tools: drawn figures cut at their joints and set in motion; drawn poses bent into one another"""
import os,sys,cv2,numpy as np
os.environ.setdefault('OMP_NUM_THREADS','1')
import dlib
from dlib import un
from rig import splat,mask,sm,rife,over,fwd
def sv(t):t=np.clip(t,0,1);return t*t*(3-2*t)
M='/tmp/claude-0/s/365600678939/scratchpad/mk/'
SI=lambda x:np.sin(2*np.pi*x);CO=lambda x:np.cos(2*np.pi*x)
def ld(n):
    im=cv2.imread(M+n+'.png',-1).astype(np.float32)/255;im[...,:3]*=im[...,3:];return im
def poly(sh,P,f=.8):return mask(sh,P,f)
def paintin(im,hole,r=6):
    """paint under a cover from what is around it (hole: mask 0..1), made solid"""
    a=im[...,3];m=(hole[...,0]>.5)&(a<.97);m=m.astype(np.uint8)
    if not m.any():return im
    # nearest solid stone, softened: what is transparent around it must not run in as black
    er=(cv2.erode(((a>.97)&(im[...,:3].max(2)>.42)).astype(np.uint8),np.ones((5,5),np.uint8))>0)
    if not er.any():return im
    from scipy.ndimage import distance_transform_edt
    ix=distance_transform_edt(~er,return_distances=False,return_indices=True);c=im[...,:3]/np.maximum(a[...,None],.01);q=c[ix[0],ix[1]];q=np.where(er[...,None],c,q);q=cv2.GaussianBlur(q,(0,0),2.2)*.86;o=im.copy();g=m>0;o[g,:3]=q[g];o[g,3]=1
    return o
class Puppet:
    """parts: name -> dict(img, pivot, parent, z). A pose gives each part an angle (degrees) and a shift of its pivot"""
    def __init__(s,W,H,at):s.W,s.H,s.at=W,H,np.array(at,float);s.P={};s.order=[]
    def part(s,n,im,piv,parent=None):s.P[n]=dict(im=im,piv=np.array(piv,float),parent=parent);s.order.append(n)
    def mats(s,pose):
        R={}
        def m(n):
            if n in R:return R[n]
            p=s.P[n];a,dx,dy,*sc=pose.get(n,(0,0,0));k=sc[0] if sc else 1;ky=sc[1] if len(sc)>1 else k;t=np.deg2rad(a);px,py=p['piv'];A=np.array([[np.cos(t)*k,-np.sin(t)*ky,0],[np.sin(t)*k,np.cos(t)*ky,0],[0,0,1]]);T=np.array([[1,0,px+dx],[0,1,py+dy],[0,0,1.]])@A@np.array([[1,0,-px],[0,1,-py],[0,0,1.]])
            R[n]=(m(p['parent']) if p['parent'] else np.array([[1,0,s.at[0]],[0,1,s.at[1]],[0,0,1.]]))@T;return R[n]
        for n in s.P:m(n)
        return R
    def draw(s,pose,order=None,warps=None):
        R=s.mats(pose);o=np.zeros((s.H,s.W,4),np.float32)
        for n in order or s.order:
            im=s.P[n]['im']
            if warps and n in warps:im=warps[n](im)
            l=cv2.warpAffine(im,R[n][:2],(s.W,s.H),flags=cv2.INTER_CUBIC,borderValue=(0,0,0,0)).clip(0,1);l[...,:3]=np.minimum(l[...,:3],l[...,3:]);o=over(l,o)
        return seams(o)
_E=[cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)) for k in(9,13)]
def seams(o,k=1,dark=.62):
    """the narrow gaps that open where two stones turn against each other: closed with their own colour in shade"""
    a=(o[...,3]>.6).astype(np.uint8);c=cv2.morphologyEx(a,cv2.MORPH_CLOSE,_E[k]);g=((c>0)&(o[...,3]<.92)&(cv2.erode(c,np.ones((3,3),np.uint8))>0)).astype(np.uint8)
    if not g.any():return o
    ys,xs=np.where(g>0);y0,y1,x0,x1=max(0,ys.min()-8),ys.max()+9,max(0,xs.min()-8),xs.max()+9;s=o[y0:y1,x0:x1];G=g[y0:y1,x0:x1];b=un(s)[...,:3];b=cv2.inpaint(b,((s[...,3]<.92)).astype(np.uint8),4,cv2.INPAINT_TELEA).astype(np.float32)/255
    n,L,S,_=cv2.connectedComponentsWithStats(G,connectivity=8)
    w=cv2.GaussianBlur(G.astype(np.float32),(0,0),.7)[...,None]*(G[...,None]>0);f=np.dstack([b*dark,np.ones(b.shape[:2],np.float32)]);q=s*(1-w)+np.maximum(f,0)*w;q[...,3]=np.maximum(q[...,3],s[...,3]);r=o.copy();r[y0:y1,x0:x1]=q;return r
def wob(im,fn,step=8):
    """soft local movement: fn(x,y)->dx,dy (small), inverse taken as minus"""
    h,w=im.shape[:2];x,y=np.meshgrid(np.arange(0,w+step,step),np.arange(0,h+step,step));dx,dy=fn(x.astype(np.float32),y.astype(np.float32));X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    f=lambda d:cv2.remap(d.astype(np.float32),X/step,Y/step,cv2.INTER_LINEAR)
    return cv2.remap(im,X-f(np.broadcast_to(dx,x.shape)),Y-f(np.broadcast_to(dy,x.shape)),cv2.INTER_CUBIC,borderValue=(0,0,0,0)).clip(0,1)
def ik(hip,ank,l1,l2,bend):
    """knee of a two-bone leg; bend=+1: the knee points to +x"""
    d=ank-hip;D=np.hypot(*d);D2=min(D,(l1+l2)*.999);u=d/D;a=(l1*l1-l2*l2+D2*D2)/(2*D2);h=np.sqrt(max(0,l1*l1-a*a));n=np.array([u[1],-u[0]])*bend;return hip+u*a*(D/D2)+n*h
ang=lambda v:np.rad2deg(np.arctan2(v[1],v[0]))
def rif2(A,C,t,tag=''):
    H,W=A.shape[:2];ys,xs=np.where(np.maximum(A[...,3],C[...,3])>.01);y0=max(0,ys.min()-24);x0=max(0,xs.min()-24);h=min(H//32*32,(ys.max()+24-y0+31)//32*32);w=min(W//32*32,(xs.max()+24-x0+31)//32*32);y0=max(0,min(y0,H-h));x0=max(0,min(x0,W-w))
    import threading;r=rife(A[y0:y0+h,x0:x0+w],C[y0:y0+h,x0:x0+w],[round(float(t),3)],'z%d_%d'%(os.getpid(),threading.get_ident()%99991))[0];o=np.zeros_like(A);o[y0:y0+h,x0:x0+w]=r[:h,:w];return o
def bend(A,LA,C,LC,t,W,H,tt=None,path=None):
    """drawn pose A -> drawn pose C, t 0..1: both carried to the joints between them, then one is dissolved into the other along the motion"""
    LA=np.asarray(LA,float);LC=np.asarray(LC,float);m=path(t) if path is not None else LA*(1-t)+LC*t;u=t if tt is None else tt(t)
    if t<=0:m=LA
    if t>=1:m=LC
    if u<.04:return splat(A,LA,m,W,H,.002)
    if u>.96:return splat(C,LC,m,W,H,.002)
    return rif2(splat(A,LA,m,W,H,.002),splat(C,LC,m,W,H,.002),u)
sharp=lambda t:sm((t-.5)/.6+.5)
def look(L,out,cols=8,s=.4,bg=(80,150,110)):dlib.sheet(L,out,cols,bg,s)
