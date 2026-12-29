from mon import *
from gi_walk import parts,walkpose,GI as GIW,leg
import mlm
W,H,AX,GY=800,640,400,560
class Fig:
    def __init__(s,LM,base,scale,foot,dx={},tone=None,fix={}):
        s.LM=LM;s.im={};s.lm={};s.scale=scale;s.foot=foot;s.dx=dx;s.tone=tone or{};s.fix=fix;s.base=base
    def get(s,n):
        """picture on the common ground, premultiplied, and its joints there"""
        if n in s.im:return s.im[n],s.lm[n]
        im=ld(n)
        if n in s.fix:im=s.fix[n](im)
        k=s.scale(n);L=np.array([(np.nan,)*2 if p is None else p for p in s.LM[n]],float)*k
        g=s.tone.get(n)
        if g is not None:
            c=np.where(im[...,3:]>.01,im[...,:3]/np.maximum(im[...,3:],.01),0)*g;im=im.copy();im[...,:3]=np.minimum(c,1)*im[...,3:]
        of=np.array(s.foot(n,L))+(s.dx.get(n,0),0)
        A=np.float32([[k,0,of[0]],[0,k,of[1]]]);o=cv2.warpAffine(cv2.GaussianBlur(im,(0,0),.35) if k<.95 else im,A,(W,H),flags=cv2.INTER_AREA if k<.95 else cv2.INTER_CUBIC).clip(0,1);o[...,:3]=np.minimum(o[...,:3],o[...,3:])
        s.im[n]=o;s.lm[n]=L+of;return o,s.lm[n]
    def mix(s,a,b,t,tt=sharp,mid=None):
        A,LA=s.get(a) if isinstance(a,str) else a;C,LC=s.get(b) if isinstance(b,str) else b;g=~(np.isnan(LA[:,0])|np.isnan(LC[:,0]));A_,C_=LA[g],LC[g]
        if mid:
            m=lambda t:A_*(1-t)+C_*t+np.array(mid)*np.sin(np.pi*t)
            return bend(A,A_,C,C_,t,W,H,tt,m)
        return bend(A,A_,C,C_,t,W,H,tt)
    def move(s,a,d):
        """one drawn pose, its joints moved a little: d(L)->L"""
        A,L=s.get(a) if isinstance(a,str) else a;g=~np.isnan(L[:,0]);return splat(A,L[g],d(L.copy())[g],W,H,.002)
def tonegain(a,b,sel=lambda i:(i[...,3]>.98)&(i[...,:3].sum(2)>.9)&(i[...,2]>i[...,0]*1.25)):
    m=lambda i:i[sel(i)][:,:3].mean(0);return (m(a)/m(b)).astype(np.float32)
TORSO=[0,1,2,3,4,9,14,15,16,17,18,25]
LIMB=dict(nup=(4,6),nfore=(6,8),fup=(9,11),ffore=(11,13),nthigh=(17,19),nshin=(19,20),nfoot=(20,21),fthigh=(18,22),fshin=(22,23),ffoot=(23,24))
KIN=[(4,6),(4,5),(6,8),(6,7),(9,11),(9,10),(11,13),(11,12),(17,19),(19,20),(20,21),(18,22),(22,23),(23,24)]
def swing(LA,LC,t,rest=None,turn={}):
    """joints between two poses: the trunk goes straight, every limb swings about its joint and keeps its length"""
    LA=LA.copy();LC=LC.copy()
    for X,Y in((LA,LC),(LC,LA)):
        for i in range(len(X)):
            if np.isnan(X[i,0]) and not np.isnan(Y[i,0]):
                p=next((a for a,b in KIN if b==i),None);X[i]=X[p]+(Y[i]-Y[p]) if p is not None else Y[i]
    if rest is not None:
        for X in(LA,LC):
            for i in range(len(X)):
                if np.isnan(X[i,0]):
                    p=next((a for a,b in KIN if b==i),None);X[i]=X[p]+(rest[i]-rest[p]) if p is not None else rest[i]
    m=LA*(1-t)+LC*t
    for a,b in KIN:
        u,v=LA[b]-LA[a],LC[b]-LC[a];A0=np.arctan2(u[1],u[0]);d=np.arctan2(v[1],v[0])-A0;d=(d+np.pi)%(2*np.pi)-np.pi
        if (a,b) in turn and np.sign(d)!=turn[(a,b)] and abs(d)>.2:d+=2*np.pi*turn[(a,b)]
        r=np.hypot(*u)*(1-t)+np.hypot(*v)*t;m[b]=m[a]+r*np.array([np.cos(A0+d*t),np.sin(A0+d*t)])
    for h,k,a,f in((17,19,20,21),(18,22,23,24)):   # the feet keep to the ground: the knee gives way
        l1=np.hypot(*(m[k]-m[h]));l2=np.hypot(*(m[a]-m[k]));tg=LA[a]*(1-t)+LC[a]*t;fo=m[f]-m[a];K=m[k].copy()
        for _ in range(4):K=tg+(K-tg)*l2/max(1,np.hypot(*(K-tg)));K=m[h]+(K-m[h])*l1/max(1,np.hypot(*(K-m[h])))
        m[k]=K;m[a]=tg;m[f]=tg+fo
    return m
def doll(PU,R,L,order=None,keep=1.12):
    """the cut-out figure put onto given joints. R: its joints in the drawing it was cut from"""
    o=np.zeros((PU.H,PU.W,4),np.float32);I=[i for i in TORSO+list(range(26,len(R))) if not np.isnan(L[i,0])]
    for n in order or PU.order:
        im=PU.P[n]['im']
        if n=='torso':l=splat(im,R[I],L[I],PU.W,PU.H,.004)
        else:
            if n=='pad':a=4;t=.55*(ang(L[6]-L[4])-ang(R[6]-R[4]));t=(t+180)%360-180;t=np.clip(t,-38,60)*.8;k=kp=1
            else:
                a,b=LIMB[n];u,v=R[b]-R[a],L[b]-L[a];t=ang(v)-ang(u);k=np.clip(np.hypot(*v)/max(1,np.hypot(*u)),1/keep-.1,keep+.06);kp=1
                if n.endswith('foot'):k=1;t=(t+180)%360-180;t=np.clip(t,-40,40)
            q=ang(R[LIMB[n][1]]-R[LIMB[n][0]]) if n!='pad' else 0;ro=lambda d:np.array([[np.cos(np.deg2rad(d)),-np.sin(np.deg2rad(d))],[np.sin(np.deg2rad(d)),np.cos(np.deg2rad(d))]])
            A=ro(t)@ro(q)@np.diag([k,kp])@ro(-q);T=np.float32(np.hstack([A,(L[a]-A@R[a])[:,None]]));l=cv2.warpAffine(im,T,(PU.W,PU.H),flags=cv2.INTER_CUBIC).clip(0,1);l[...,:3]=np.minimum(l[...,:3],l[...,3:])
        o=over(l,o)
    return seams(o)
def limbmix(F,PU,R,a,b,t,c=.3,d=.3,turn={},order=None,gi=None):
    """drawn pose -> cut-out figure swinging -> drawn pose, all on the same joints at every moment"""
    A,LA=F.get(a) if isinstance(a,str) else a;C,LC=F.get(b) if isinstance(b,str) else b;m=swing(LA,LC,t,R,turn)
    if t<=0:return A
    if t>=1:return C
    sp=lambda X,L:(lambda g:splat(X,L[g],m[g],W,H,.002))(~np.isnan(L[:,0]))
    if t<c:
        w=t/c;X=sp(A,LA);return rif2(X,doll(PU,R,m,order),sm(w)) if w>.12 else X
    if t>1-d:
        w=(1-t)/d;X=sp(C,LC);return rif2(X,doll(PU,R,m,order),sm(w)) if w>.12 else X
    return doll(PU,R,m,order)
