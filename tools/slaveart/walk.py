"""Walking and running on two legs: the leg is cut from the drawing at its hem and stepped with real footfalls (two-bone solving);
   the same leg serves both sides, the far one in shade. Chains between the ankles are hung anew in every frame."""
from cells import *
R=np.deg2rad
def splat(im,PX,PY,X,Y,W,H,k):
    c=im[PY,PX];X=X*k;Y=Y*k;x0=np.floor(X).astype(int);y0=np.floor(Y).astype(int);fx=X-x0;fy=Y-y0;n=np.zeros(W*H);o=[np.zeros(W*H) for _ in range(4)]
    for i,j,w in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):
        xx,yy=x0+i,y0+j;g=(xx>=0)&(xx<W)&(yy>=0)&(yy<H);q=yy[g]*W+xx[g];n+=np.bincount(q,w[g],W*H)
        for t in range(4):o[t]+=np.bincount(q,(w*c[:,t])[g],W*H)
    m=np.maximum(n,1/(k*k)*.55);return np.stack([(t/m).reshape(H,W) for t in o],-1).astype(np.float32).clip(0,1)
def seg(px,py,a,b):
    d=np.subtract(b,a).astype(float);l=max(1e-6,d@d);t=np.clip(((px-a[0])*d[0]+(py-a[1])*d[1])/l,0,1);return np.hypot(px-a[0]-t*d[0],py-a[1]-t*d[1])
class Skin:
    def __init__(s,im,bones,p=5):
        m=cv2.dilate((im[...,3]>0).astype(np.uint8),np.ones((7,7),np.uint8))>0;s.PY,s.PX=np.where(m);s.im=im;s.x=s.PX+.0;s.y=s.PY+.0;s.B=bones
        w=np.stack([1/(seg(s.x,s.y,a,b)+4)**p for a,b in bones]);s.w=w/w.sum(0)
    def put(s,new,W,H,k,org):
        X=0;Y=0
        for w,(a,b),(c,d) in zip(s.w,s.B,new):
            u=np.subtract(b,a).astype(float);v=np.subtract(d,c).astype(float);an=np.arctan2(v[1],v[0])-np.arctan2(u[1],u[0]);dx,dy=s.x-a[0],s.y-a[1]
            X=X+w*(c[0]+dx*np.cos(an)-dy*np.sin(an));Y=Y+w*(c[1]+dx*np.sin(an)+dy*np.cos(an))
        return splat(s.im,s.PX,s.PY,X-org[0],Y-org[1],W,H,k)
def over(a,b):return a+b*(1-a[...,3:])
def poly(sh,P,f=.8):
    m=np.zeros(sh[:2],np.uint8);cv2.fillPoly(m,[np.int32(np.array(P)*4)],255,cv2.LINE_AA,2);m=m.astype(np.float32)/255;return cv2.GaussianBlur(m,(0,0),f)[...,None] if f else m[...,None]
def stroke(sh,P,w):
    m=np.zeros(sh[:2],np.uint8);cv2.polylines(m,[np.int32(np.array(P)*4)],False,255,w,cv2.LINE_AA,2);return m.astype(np.float32)[...,None]/255
def ik(h,t,l1,l2):
    """knee bends forward (to the right)"""
    d=np.subtract(t,h).astype(float);r=np.hypot(*d);r2=np.clip(r,abs(l1-l2)*1.02,(l1+l2)*.9985);t=np.array(h)+d/r*r2;a=np.arccos(np.clip((l1*l1+r2*r2-l2*l2)/(2*l1*r2),-1,1));b=np.arctan2(d[1],d[0])-a;return np.array(h)+l1*np.array([np.cos(b),np.sin(b)]),t
def rot(p,c,a):p=np.subtract(p,c);q,s=np.cos(R(a)),np.sin(R(a));return np.array(c)+np.array([p[0]*q-p[1]*s,p[0]*s+p[1]*q])
def link(o,x,y,a,s,edge):
    """one link of a chain, on a canvas four times as fine"""
    c=(int(x*4*8),int(y*4*8));ax=(int(s*4*(1. if not edge else .95)*8),int(s*4*(.62 if not edge else .2)*8));d=float(np.rad2deg(a))
    for col,w in(((16,18,22),int(s*4*.62)),((82,86,94) if not edge else (62,66,74),max(1,int(s*4*.3)))):cv2.ellipse(o,(c[0]//8,c[1]//8),(max(1,ax[0]//8),max(1,ax[1]//8)),d,0,360,(*col,255),w,cv2.LINE_AA)
def chain(W,H,P,s):
    """P: points of its course; links of half-length s"""
    o=np.zeros((H*4,W*4,4),np.uint8);P=np.array(P,float);L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=max(2,int(round(L[-1]/(s*1.55))));u=np.linspace(0,L[-1],n+1);X=np.interp(u,L,P[:,0]);Y=np.interp(u,L,P[:,1])
    for odd in(1,0):
        for i in range(n+1):
            if i%2!=odd:continue
            j=min(n,i+1);k=max(0,i-1);link(o,X[i],Y[i],np.arctan2(Y[j]-Y[k],X[j]-X[k]),s,odd)
    f=o.astype(np.float32)/255;f=cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA);f[...,:3]=np.minimum(f[...,:3],f[...,3:]);return f
def sag(a,b,d,n=24):
    t=np.linspace(0,1,n);return [(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+d*4*u*(1-u)) for u in t]
class Walker:
    SOFT=0                            # over so many pixels the thigh goes into the shade of the cloth
    """hem: line under which the body ends; leg: outline of the drawn leg; J: hip, knee, ankle, toe; drop: the near foot stands lower"""
    def __init__(s,f,hem,leg,J,keep=None,hips=None,drop=16,up=60,cut=None):
        s.f=f;sh=f.shape;yy,xx=np.mgrid[0:sh[0],0:sh[1]];hx,hy=zip(*hem);h=np.interp(xx,hx,hy);bm=np.clip((h-yy)+1,0,1)[...,None].astype(np.float32)
        if keep is not None:bm=np.maximum(bm,keep)
        if cut is not None:bm=bm*(1-cut)
        s.body=f*bm;g=f*poly(sh,leg);J=[np.array(p,float) for p in J];s.J=J
        # the thigh goes on upwards under the cloth
        top=int(max(np.interp(x,hx,hy) for x in range(int(min(p[0] for p in leg)),int(max(p[0] for p in leg)))))+3;row=g[top:top+5].mean(0);solid=row[:,3]>.5;g[top-up:top+1]=0;d=(J[1][0]-J[0][0])/(J[1][1]-J[0][1])
        for y in range(top-up,top+1):q=cv2.warpAffine(row[None],np.float32([[1,0,(y-top)*d],[0,1,0]]),(sh[1],1))[0];c=1-.2*min(1,(top-y)/s.SOFT) if s.SOFT else .8;g[y]=q*np.float32([c,c,c,1])
        s.leg=Skin(g,[(J[i],J[i+1]) for i in range(3)]);dk=g.copy();dk[...,:3]*=.8;s.far=Skin(dk,s.leg.B);s.l=[np.hypot(*(J[i+1]-J[i])) for i in range(3)];s.drop=drop;s.hips=hips or (J[0]+(-60,0),J[0]);s.toe=np.arctan2(*(J[3]-J[2])[::-1])
        ys,xs=np.where(s.body[...,3]>0);s.b=(ys.min(),ys.max()+1,xs.min(),xs.max()+1)
    def frame(s,u,g,W,H,k,org,ch=None):
        """u: where in the round; g: gait"""
        bo=g['body'](u);C=g.get('C',s.hips[1]);mv=lambda p:rot(p,C,bo[1])+(bo[2],bo[0]);A={};o=np.zeros((H,W,4),np.float32)
        for q,ph,hip,near in(('f',.5,s.hips[1],0),('n',0,s.hips[0],1)):
            x,h,sw=step(u+ph,g);an=np.array([hip[0]+g.get('off',0)+x,s.J[2][1]+(s.drop if near else 0)-h]);hp=mv(hip)
            t=g['toe'](x/g['s'],sw,h)
            if x>g['s']*.4 and sw==0:pass
            kn,a2=ik(hp,an,s.l[0]*(1.06 if near else 1),s.l[1]*(1.03 if near else 1));b=s.toe+R(t);toe=a2+s.l[2]*np.array([np.cos(b),np.sin(b)]);A[q]=(hp,kn,a2,toe)
        L=lambda q,sk:sk.put([(A[q][i],A[q][i+1]) for i in range(3)],W,H,k,org)
        o=L('f',s.far)
        if ch:
            P=lambda q,dx:((A[q][2][0]+dx-org[0])*k,(A[q][2][1]-org[1])*k);a,b=P('n',18),P('f',-16);gy=(s.J[3][1]+4-org[1])*k;d=np.hypot(a[0]-b[0],a[1]-b[1]);C_=[(x,min(y,gy)) for x,y in sag(a,b,max(3,(ch-d)*.42))];o=over(chain(W,H,C_,2.1),o)
            t=P('n',-18);gy2=(s.J[3][1]+s.drop+2-org[1])*k;o=over(chain(W,H,[t,(t[0]-5,min(gy2,t[1]+9)),(t[0]-10,gy2),(t[0]-26,gy2+1)],2.1),o)
        o=over(L('n',s.leg),o)
        c=s.b;yy,xx=np.mgrid[c[0]:c[1],c[2]:c[3]];yy=yy.ravel();xx=xx.ravel();q=R(bo[1]);dx,dy=xx-C[0],yy-C[1];sh=bo[3]*np.clip((C[1]-yy)/300.,0,1.4) if len(bo)>3 else 0
        return over(splat(s.body,xx,yy,C[0]+dx*np.cos(q)-dy*np.sin(q)+bo[2]+sh-org[0],C[1]+dx*np.sin(q)+dy*np.cos(q)+bo[0]-org[1],W,H,k),o)
def step(p,g):
    p%=1;d=g['duty'];s=g['s']
    if p<d:
        x=(1-2*p/d)*s;e=max(0,p/d*6-5);return x,e*g.get('heel',10),0
    q=(p-d)/(1-d);e=.3*q+.7*q*q*(3-2*q);return (2*e-1)*s,g['lift']*np.sin(np.pi*q**.8)+g.get('heel',10)*(1-q)**2,np.sin(np.pi*q**.7)
SI=lambda u:np.sin(2*np.pi*u);CO=lambda u:np.cos(2*np.pi*u)
