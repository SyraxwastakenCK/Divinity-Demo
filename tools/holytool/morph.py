"""In-between pictures for the poses of cut.py: the bodies are laid over each other, then a dense flow between two
   poses carries the pixels of both towards the middle. Loose things (breath, sparks, meat, grass) only fade."""
import sys,numpy as np,cv2
from scipy import ndimage as nd
M=sys.argv[1];SC=.5
P={k:v for k,v in np.load(M+'/poses.npz').items()}
W,H=500,380;GY=350
def pre(a):
    f=a.astype(np.float32)/255;f[...,:3]*=f[...,3:];return cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA)
Q={k:pre(v) for k,v in P.items()}
def body(f,name=''):
    """the animal itself: the big solid piece; loose = the rest"""
    m=f[...,3]>.75;m=nd.binary_opening(m,iterations=1);L,n=nd.label(m);z=np.bincount(L.ravel());z[0]=0;b=L==z.argmax();b=nd.binary_dilation(b,iterations=2)
    return b
def shift(f,dx,dy):return cv2.warpAffine(f,np.float32([[1,0,dx],[0,1,dy]]),(W,H),flags=cv2.INTER_LINEAR)
def torso(a,ref,box,rng=70,ry=60):
    x0,y0,x1,y1=box;t=ref[y0:y1,x0:x1];g=np.zeros((H+2*ry,W+2*rng,4),np.float32);g[ry:ry+H,rng:rng+W]=a
    s=g[y0:y1+2*ry,x0:x1+2*rng];r=cv2.matchTemplate(s[...,:3],t[...,:3],cv2.TM_CCOEFF_NORMED);_,v,_,p=cv2.minMaxLoc(r);return p[0]-rng,p[1]-ry,v
REF={'st':('st_idle1',None),'wo':('wo_idle1',None)}
def boxes():
    o={}
    for k,(n,_) in REF.items():
        b=body(Q[n]);xs=np.where(b.any(0))[0];ys=np.where(b.any(1))[0];o[k]=(xs[0],ys[0],xs[-1],ys[-1])
    return o
def al(k):
    n=k[:2];b=lambda f:cv2.GaussianBlur(f,(0,0),3.2 if n=='wo' else 1.5)
    r=torso(b(Q[k]),b(Q[REF[n][0]]),{'st':(230,196,300,240),'wo':(205,180,325,250)}[n]);return r
for k in ('st_rise5','st_rise6'):Q[k]=Q[k][:,::-1].copy()
D={}
for k in Q:
    dx,dy,v=al(k);D[k]=(dx,dy,v)
HAND={'st_sleep2':(0,),'st_sleep3':(0,),'st_sleep4':(0,),'st_sleep5':(0,),'st_sleep6':(0,),'st_rise3':(0,),'st_rise4':(0,),'st_rise5':(0,),'st_rise6':(0,),'wo_feed6':(0,)}
def premul(f):return f
def lum(f):
    g=f[...,:3].mean(-1)*.75+f[...,3]*.45
    g=cv2.normalize(g,None,0,255,cv2.NORM_MINMAX).astype(np.uint8);return g
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);dis.setFinestScale(1);dis.setVariationalRefinementIterations(8);dis.setVariationalRefinementAlpha(28.)
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
def flow(a,b):
    """coarse to fine: first the silhouettes (distance fields), then the drawing"""
    def df(f):
        m=(f[...,3]>.5).astype(np.uint8);d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5);return np.clip(d*4+128,0,255).astype(np.uint8)
    A=cv2.merge([lum(a),df(a)]);B=cv2.merge([lum(b),df(b)])
    g1=cv2.addWeighted(A[...,0],.7,A[...,1],.3,0);g2=cv2.addWeighted(B[...,0],.7,B[...,1],.3,0)
    f=dis.calc(g1,g2,None);return f
def warp(f,fl,t):
    # backward sampling with the flow carried to time t (fixed point)
    t=float(t);u=fl*0
    for _ in range(6):u=cv2.remap(fl,XX-t*u[...,0],YY-t*u[...,1],cv2.INTER_LINEAR)
    return cv2.remap(f,XX-t*u[...,0],YY-t*u[...,1],cv2.INTER_LINEAR)
def mix(a,b,t,C={}):
    if t<=0:return a
    if t>=1:return b
    k=(id(a),id(b))
    if k not in C:C[k]=(flow(a,b),flow(b,a))
    F,G=C[k];w=float(np.clip((t-.5)*2.6+.5,0,1));return warp(a,F,t)*(1-w)+warp(b,G,1-t)*w
def pose(k):
    dx=HAND.get(k,(D[k][0],))[0];return shift(Q[k],-dx,0)
def show(L,fn,cols=6,bg=(.36,.48,.33)):
    r=-(-len(L)//cols);o=np.zeros((r*H,cols*W,3),np.float32)
    for i,f in enumerate(L):y,x=i//cols*H,i%cols*W;o[y:y+H,x:x+W]=f[...,:3]+np.float32(bg)*(1-f[...,3:])
    cv2.imwrite(fn,(np.clip(o,0,1)[...,::-1]*255).astype(np.uint8))
if __name__=="__main__" and sys.argv[0].endswith("morph.py"):
    for k in D:print(k,D[k][0],D[k][1],round(D[k][2],2),end=' | ')
    L=[]
    for a,b in(('wo_walk1','wo_walk2'),('wo_walk3','wo_walk4'),('wo_run1','wo_run2'),('wo_run5','wo_run6'),('wo_leap2','wo_leap3'),('st_walk1','st_walk2'),('st_walk2','st_walk3'),('st_feed1','st_feed2'),('st_sleep1','st_sleep2')):
        A,B=pose(a),pose(b);L+=[A,mix(A,B,.25),mix(A,B,.5),mix(A,B,.75),B]
    show(L,M+'/m.png',5)
