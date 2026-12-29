"""The death of the Night Wolf: the six drawings of one sheet become one movement of about sixty pictures.
   python3 -I tools/holytool/wolfdeath.py <sheet.png> <work>   ->  <work>/wolfdeath.webp, wolfdeath.json (and a contact sheet to look at)
   It staggers, its legs give way, it breathes out once more; the body crumbles into shadow from the tail forward, the shadow keeps
   its shape for a moment, and the wind takes it. Bodies are bent into each other by optical flow, smoke is carried by a moving noise."""
import sys,io,json,math,numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
SRC,M=sys.argv[1:3];SC=.5*.86                         # the same scale as the other movements (clips.py)
A=np.array(Image.open(SRC).convert('RGBA')).astype(np.float32)/255
BOX=[(120,255,905,742),(905,255,1790,742),(1790,240,2688,742),(20,880,905,1382),(905,880,1800,1382),(1800,880,2688,1382)];GROUND=[712,712,712,1348,1348,1348]
W,H,GY=560,400,330;P=[]
def place(q,cx,gy):
    q=q.copy();q[...,:3]*=q[...,3:];M_=np.float32([[SC,0,W/2-cx*SC],[0,SC,GY-gy*SC]]);b=cv2.GaussianBlur(q,(0,0),.8);return cv2.warpAffine(b,M_,(W,H),flags=cv2.INTER_LINEAR)
CX=[]
for (x0,y0,x1,y1),g in zip(BOX,GROUND):
    q=A[y0:y1,x0:x1].copy();m=q[...,3]>.75;L,n=nd.label(m);z=np.bincount(L.ravel());z[0]=0
    if len(CX)<4:xs=np.where((L==z.argmax()).any(0))[0];cx=(xs[0]+xs[-1])/2
    else:cx=(x1-x0)/2
    CX.append(cx);P.append(place(q,cx,g-y0))
def shift(f,dx,dy):return cv2.warpAffine(f,np.float32([[1,0,dx],[0,1,dy]]),(W,H))
def fit(a,ref,box,r=60):
    x0,y0,x1,y1=box;t=ref[y0:y1,x0:x1];g=cv2.copyMakeBorder(a,r,r,r,r,cv2.BORDER_CONSTANT);s=g[y0:y1+2*r,x0:x1+2*r];v=cv2.matchTemplate(s,t,cv2.TM_CCOEFF_NORMED);_,k,_,p=cv2.minMaxLoc(v);return p[0]-r,p[1]-r,k
# 3, 4 and 5 lie where 2 lies; the first stands over it with the same shoulder
for i,b in((2,(230,215,400,330)),(3,(230,230,400,330)),(4,(230,230,420,330))):
    ch=(lambda f:f[...,:3]) if i<4 else (lambda f:f[...,3:]);dx,dy,k=fit(ch(P[i]).copy(),ch(P[1]).copy(),b);print(i+1,dx,dy,round(float(k),2));P[i]=shift(P[i],-dx,-dy)
def body(f):
    m=f[...,3]>.8;m=nd.binary_opening(m,iterations=1);L,n=nd.label(m);z=np.bincount(L.ravel());z[0]=0;b=nd.binary_fill_holes(L==z.argmax());return cv2.GaussianBlur(nd.binary_dilation(b,iterations=1).astype(np.float32),(0,0),.8)[...,None]
B=[body(P[i]) for i in range(4)];BO=[P[i]*B[i] for i in range(4)];SM=[P[i]*(1-B[i]) for i in range(4)]+[P[4],P[5]]
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
def noise(seed,sx,sy=None):
    r=np.random.RandomState(seed);n=np.zeros((H*2,W),np.float32)
    for k,a in((sx,1.),(sx/2,.5),(sx/4,.22)):n+=a*cv2.resize(r.randn(int(H*2/k)+2,int(W/k)+2).astype(np.float32),(W,H*2),interpolation=cv2.INTER_CUBIC)
    return n/1.2
NX,NY,ND=noise(1,70),noise(2,80),noise(3,26)
def smoke(f,t,amp,up=0.,spread=0.):
    """the smoke moves: a noise that climbs bends it, more the higher it is over the ground"""
    o=(t*46)%H;h=np.clip((GY-YY)/150,.12,1.3);yy=(YY+o)%(2*H-1);nx=cv2.remap(NX,XX,yy,cv2.INTER_LINEAR);ny=cv2.remap(NY,XX,yy,cv2.INTER_LINEAR)
    cx=W/2;return cv2.remap(f,XX+nx*amp*h+(cx-XX)*spread,YY+ny*amp*.6*h+up*h,cv2.INTER_LINEAR)
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);dis.setFinestScale(1);dis.setVariationalRefinementIterations(8);dis.setVariationalRefinementAlpha(28.)
def flow(a,b):
    def g(f):
        m=(f[...,3]>.5).astype(np.uint8);d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5);d=np.clip(d*4+128,0,255);l=f[...,:3].mean(-1)*3+f[...,3]*.2;l=cv2.normalize(l,None,0,255,cv2.NORM_MINMAX);return(l*.6+d*.4).astype(np.uint8)
    return dis.calc(g(a),g(b),None)
def warp(f,fl,t):
    u=fl*0
    for _ in range(6):u=cv2.remap(fl,XX-t*u[...,0],YY-t*u[...,1],cv2.INTER_LINEAR)
    return cv2.remap(f,XX-t*u[...,0],YY-t*u[...,1],cv2.INTER_LINEAR)
F={}
def mix(i,j,t,sh=2.6):
    if t<=0:return BO[i]
    if t>=1:return BO[j]
    if(i,j) not in F:F[i,j]=(flow(BO[i],BO[j]),flow(BO[j],BO[i]))
    a,b=F[i,j];w=float(np.clip((t-.5)*sh+.5,0,1));return warp(BO[i],a,t)*(1-w)+warp(BO[j],b,1-t)*w
def pose(f,dip=0.,lean=0.):
    """it sinks on its legs and sways: the paws stay where they are"""
    M_=np.float32([[1,lean,-lean*GY],[0,1-dip,GY*dip]]);return cv2.warpAffine(f,M_,(W,H))
def over(a,b):return b+a*(1-b[...,3:])
ss=lambda x:float(np.clip(x,0,1))**2*(3-2*float(np.clip(x,0,1)))
def frame(i):
    t=i/FPS;s0=0*BO[0]
    if i<N1:                                             # staggers: sinks, catches itself, sinks again
        u=i/N1;dip=.05*ss(u*2.4)-.03*ss((u-.4)*4)+.09*ss((u-.62)*2.7);b=pose(BO[0],dip,.05*math.sin(u*7.5)*ss(u*3));return over(smoke(SM[0],t,5+4*u)*(.15+.85*ss(u*1.6)),b)
    i-=N1
    if i<N2:                                             # the legs give way
        u=(i+1)/N2;e=u**1.6;b=mix(0,1,e,3.2);return over(smoke(SM[0],t,9)*(1-e)+smoke(SM[1],t,9)*e,b)
    i-=N2
    if i<N3:                                             # hits the ground, breathes out, the shadow thickens
        u=i/N3;b=pose(BO[1] if u<.45 else mix(1,2,ss((u-.45)/.45)),.055*math.exp(-i*.75)*math.cos(i*1.5)+.012*math.sin(u*6.3));e=ss(u*1.25-.15);return over(smoke(SM[1],t,9)*(1-e)+smoke(SM[2],t,9)*e,b)
    i-=N3
    if i<N4:                                             # one last snarl
        u=(i+1)/N4;e=ss(u);return over(smoke(SM[2],t,10)*(1-e)+smoke(SM[3],t,10)*e,mix(2,3,e,4))
    i-=N4
    if i<N5:                                             # the body crumbles, from the tail to the head, and rises as shadow
        u=(i+1)/N5;n=cv2.remap(ND,XX,(YY+40)%(2*H-1),cv2.INTER_LINEAR);x=np.clip((XX-W*.17)/(W*.66),0,1);q=(1-x)*.62+(n*.5+.5)*.3+.05;k=np.clip((q-u*1.12+.08)/.16,0,1)[...,None];edge=(k*(1-k)*4)
        b=BO[3]*k;b[...,:3]*=1-.75*edge;gone=(1-k);sh=smoke(BO[3],t,7,up=16*u)*gone;sh[...,:3]*=.32;sh*=.62*(1-u)+.0
        e=ss(u*1.15);return over(over(smoke(SM[3],t,11,up=5*u)*(1-e*.8),smoke(SM[4],t,3+5*u)*np.clip(gone*1.15,0,1)),over(sh,b))
    i-=N5;u=(i+1)/N6;e=ss(u*1.5);return over(smoke(SM[4],t,8+24*u,up=70*u*u,spread=.10*u)*(1-e)**1.2,smoke(SM[5],t,7+10*u,up=26*u)*ss(u*2)*(1-ss((u-.62)/.38)))
FPS=12;N1,N2,N3,N4,N5,N6=11,6,12,5,14,14;N=N1+N2+N3+N4+N5+N6
fr=np.stack([np.clip(frame(i),0,1) for i in range(N)]);al=fr[...,3:];o=np.where(al>.004,fr[...,:3]/np.maximum(al,.004),0);U=(np.concatenate([o,np.where(al<.02,0,al)],-1).clip(0,1)*255).round().astype(np.uint8)
a=U[...,3].max(0)>9;ys,xs=np.where(a);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;w=int((x1-x0+9)//8*8);h=int((y1-y0+9)//8*8)
r,C=min(((math.ceil(N/t),t) for t in range(2,N+1) if t*w<=4000 and math.ceil(N/t)*h<=4000),key=lambda q:(q[0]*q[1],abs(q[1]*w-q[0]*h)));G=np.zeros((r*h,C*w,4),np.uint8)
for i in range(N):f=U[i,y0:y1,x0:x1];G[i//C*h:i//C*h+f.shape[0],i%C*w:i%C*w+f.shape[1]]=f
b=io.BytesIO();Image.fromarray(G).save(b,'webp',quality=80,alpha_quality=80,method=5);open(M+'/wolfdeath.webp','wb').write(b.getvalue())
# where its eyes burn (seen on the sheet), till it lies and they go out
E0,E1=np.array([-127,-85,-111,-89.]),np.array([-113,-42,-97,-44.])
E_=[[round(float(v),1) for v in E0+(E1-E0)*np.clip((i-N1)/N2,0,1)] if i<N1+N2+6 else [] for i in range(N)]
json.dump(dict(e=E_,n=N,c=C,w=w,h=h,ax=round(float(W/2-x0),1),ay=round(float(GY-y0),1),fps=FPS),open(M+'/wolfdeath.json','w'));print(open(M+'/wolfdeath.json').read(),len(b.getvalue())//1024,'KB')
c=[f[...,:3]+np.float32([.38,.5,.28])*(1-f[...,3:]) for f in fr[:,60:]];c=[cv2.resize(x,None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA) for x in c];c+=[c[0]*0]*(-N%7);Image.fromarray((np.vstack([np.hstack(c[i:i+7]) for i in range(0,len(c),7)]).clip(0,1)*255).astype(np.uint8)).save(M+'/wolfdeath_look.png')
