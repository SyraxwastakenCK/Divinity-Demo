from mposes import *
def cutp(P,f=1.5):return lambda im:im*mask(im.shape,P,f)
B={'ga_slam3':[(190,395),(165,372),(165,345),(185,325),(198,330),(198,300),(203,285),(198,245),(193,200),(210,160),(230,120),(300,110),(420,110),(445,170),(447,260),(458,300),(432,350),(415,372),(420,400),(395,415),(370,400),(355,370),(335,385),(340,420),(320,432),(290,425),(270,395),(250,380),(225,395)],
'ga_slam4':[(180,335),(165,300),(172,280),(185,270),(178,240),(186,215),(175,180),(178,130),(205,60),(360,55),(420,95),(422,180),(427,215),(434,240),(420,290),(395,320),(385,345),(355,345),(335,310),(320,310),(318,350),(290,362),(262,345),(230,320)],
'gd_die3':[(165,258),(158,235),(173,215),(178,190),(180,150),(202,110),(240,55),(300,50),(390,70),(432,130),(434,180),(436,208),(464,216),(460,250),(430,264),(410,262),(405,300),(370,304),(355,290),(352,262),(330,262),(318,300),(300,318),(280,312),(270,290),(230,280),(190,265)]}
ARM=[(436,180),(470,193),(495,200),(522,205),(562,222),(566,275),(532,297),(500,288),(478,272),(455,264),(430,250)]
def burst(im):
    a=np.maximum(im[...,3:],.01);c=(im[...,:3]/a);X=np.arange(im.shape[1])[None,:];hot=((c[...,1]>.80)|((c[...,2]>.82)&(c[...,2]-c[...,0]>.52))|(c[...,0]>.72))&(X>425);return cv2.dilate(hot.astype(np.uint8),np.ones((3,3),np.uint8))
def p3(im):
    m=mask(im.shape,ARM,1);h=burst(im);X=np.arange(im.shape[1])[None,:,None];body=im*np.where(X<437,1,m);y=np.arange(im.shape[0])[:,None]
    q=body.copy();g=h>0;q[g]=0;q=paintin(q,(m>.6).astype(np.float32)*g[...,None],9)
    # the dust at its feet is thrown anew in the game
    c=q[...,:3]/np.maximum(q[...,3:],.01);du=(np.arange(im.shape[0])[:,None]>370)&((c.max(2)-c.min(2)<.24)&(c.max(2)>.6)|(q[...,3]<.8));q[du]=0
    n,L,S,_=cv2.connectedComponentsWithStats((q[...,3]>.4).astype(np.uint8));k=1+np.argmax(S[1:,4]);return q*cv2.dilate((L==k).astype(np.uint8),np.ones((3,3),np.uint8))[...,None]
def p4(im):
    c=im[...,:3]/np.maximum(im[...,3:],.01);h=im.shape[0];Y=np.arange(h)[:,None];du=(Y>375)&((c.max(2)-c.min(2)<.24)&(c.max(2)>.6)|(im[...,3]<.8));q=im.copy();q[du]=0
    # the drawn swing line
    X=np.arange(im.shape[1])[None,:];sw=(Y>195)&(Y<262)&(c.min(2)>.52)&(X<440);sw=cv2.dilate(sw.astype(np.uint8),np.ones((3,3),np.uint8))>0;P=mask(im.shape,[(196,140),(300,120),(420,130),(440,200),(330,215),(330,300),(225,300),(222,232),(196,205)],1);q[sw&(P[...,0]<.5)]=0;q[sw]=0;q=paintin(q,(sw[...,None]&(P>.6)).astype(np.float32),4)
    a=np.maximum(q[...,3:],.01);c=q[...,:3]/a;Yg=np.exp(-((Y-228)/30.)**2);lum=c.mean(2,keepdims=True);st=np.array([.47,.68,.84],np.float32)/.663;gr=sv((.30-(c[...,2]-c[...,0]))/.14)*(Yg*(X<345))
    q[...,:3]=(c*(1-gr[...,None])+np.clip((lum*1.08-.05)*st,0,1)*gr[...,None]).clip(0,1)*a*(q[...,3:]>.01)
    n,L,S,_=cv2.connectedComponentsWithStats((q[...,3]>.4).astype(np.uint8));k=1+np.argmax(S[1:,4]);return q*cv2.dilate((L==k).astype(np.uint8),np.ones((3,3),np.uint8))[...,None]
def white(im):
    a=np.maximum(im[...,3:],.01);c=im[...,:3]/a;w=sv((c.min(2)-.70)/.16)*sv((.2-(c.max(2)-c.min(2)))/.08);w=np.maximum(w,cv2.dilate((w>.6).astype(np.float32),np.ones((3,3),np.uint8))*(c.min(2)>.6));return im*(1-w)[...,None]
def nosmoke(im):
    im=white(im)
    c=im[...,:3]/np.maximum(im[...,3:],.01);s=(c.max(2)-c.min(2)<.2)&(c.max(2)>.72);s=cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8));s=cv2.dilate(s,np.ones((7,7),np.uint8))>0;q=im.copy();q[s]=0;return q
g_=lambda *v:np.array(v,np.float32)
T={}
for n in mlm.GI:
    if n.startswith('ga_'):T[n]=g_(1.055,1.06,1.05)
    if n.startswith('gd_'):T[n]=g_(1.0,1.03,1.045)
def foot(n,L):
    y={'gi_sit3':L[21][1]+3,'gi_sit5':L[21][1]+3,'ga_slam3':L[8][1]+6,'ga_slam4':L[8][1]+10,'gd_die3':L[21][1]+4,'gd_die4':L[21][1]+8,'gd_die5':L[21][1]+8}.get(n,L[21][1])
    return AX-L[16][0],GY-y
F=Fig(mlm.GI,'gi_idle1',lambda n:.92 if n.startswith('ga') else .9 if n.startswith('gd') else 1,foot,dx={'ga_punch4':14,'ga_punch1':-4,'ga_slam3':4,'ga_slam4':4,'gi_sit3':-6,'gi_sit5':-6,'gi_sit2':-2,'gd_die1':-10,'gd_die3':8,'gd_die4':8,'gd_die5':6},tone=T,fix={**{k:(lambda v:(lambda im:cutp(v)(white(im) if v is B['gd_die3'] else im)))(v) for k,v in B.items()},'ga_punch3':p3,'ga_punch4':p4,'gd_die1':white,'gd_die2':white,'gd_die4':nosmoke,'gd_die5':nosmoke})
_g=F.get
def get(n):
    if n=='ga_punch3' and n not in F.im:
        L=np.array(mlm.GI[n],float)*.92;L+=np.array(foot(n,L));F.im[n]=doll(PU,np.array(mlm.GI['gi_walk5'],float),L);F.lm[n]=L
    return _g(n)
F.get=get
PU=parts('gi_walk5',GIW,W=W,H=H,at=(AX-235,GY-366))
PART=['torso']*4+['pad','pad','nfore','nfore','nfore','torso','torso','ffore','ffore','ffore','torso','torso','torso','torso','torso','nshin','nfoot','nfoot','fshin','ffoot','ffoot','torso']
def walk(i,n=32):
    p=walkpose(GIW,i/n);im=PU.draw(p);R=PU.mats(p);L=np.array([(R[k]@np.array([*q,1.]))[:2] for q,k in zip(mlm.GI['gi_walk5'],PART)]);return im,L
def breath(ph,a=1,head=1):
    def d(L):
        b=(1-CO(ph))/2*a
        for i in(0,1,2,3,25):L[i]+=(0,-2.6*b*head)
        for i in(4,5,9,10):L[i]+=(-.8*b if i<6 else .8*b,-3*b)
        for i in(14,15):L[i]+=(0,-2.2*b)
        for i,k in((6,1),(7,1.2),(8,1.3),(11,1),(12,1.2),(13,1.3)):L[i]+=(1.6*k*SI(ph-.1)*a*(1 if i<9 else .7),-1.6*b)
        for i in(17,18):L[i]+=(0,-.6*b)
        return L
    return d
E1='gi_idle1'
def at(n,ph=0,a=1):return F.move(n,breath(ph,a)),breath(ph,a)(F.get(n)[1].copy())
S=11   # the frame of the walk whose feet stand most like at rest
eo=lambda t:1-(1-t)**2.2;ei=lambda t:t**1.8
def chain(K):
    """[(pose, frames to it, easing)] : list of (a,b,t)"""
    O=[];
    for (a,_,_),(b,n,e) in zip(K,K[1:]):
        for i in range(n):O.append((a,b,e((i+1)/n)))
    return O
def runs(K):
    J=chain(K)
    def f(i):
        a,b,t=J[i];return F.mix(a,b,t) if a!=b else F.move(a,shiver(i))
    return f,len(J)
def shiver(i):
    def d(L):
        L[:,0]+=.8*np.sin(i*2.9);L[:,1]+=.5*np.sin(i*4.1);return L
    return d
lin=lambda t:t
CL={}
CL['idle']=(lambda i:F.move(E1,breath(i/40)),40,1,16)
CL['walk']=(lambda i:walk(i)[0],32,1,0)
def stepin(i,n=9):
    global _w
    if '_w' not in globals():_w=walk(S)
    return F.mix(E1,_w,sm((i+1)/(n+1)))
CL['stepin']=(stepin,9,0,20)
f,n=runs([(E1,0,0),('gi_sit1',9,ei),('gi_sit2',10,lin),('gi_sit3',11,eo)]);CL['sitdown']=(f,n,0,16)
CL['sit']=(lambda i:F.move('gi_sit3',breath(i/44,.8)),44,1,9)
f,n=runs([('gi_sit3',0,0),('gi_sit5',14,sm),('gi_sit5',8,lin),('gi_sit3',14,sm)]);CL['doze']=(f,n,0,10)
# the strike itself: the near arm swung back, then through; the body behind it
def cutmix(a,b,t,c=.5):
    A,LA=F.get(a);C,LC=F.get(b);g=~(np.isnan(LA[:,0])|np.isnan(LC[:,0]));m=LA*(1-t)+LC*t
    X,L=(A,LA) if t<c else (C,LC);return splat(X,L[g],m[g],W,H,.002)
RP=np.array(mlm.GI['gi_walk5'],float)
def mixed(K,cuts,limb={}):
    J=chain(K)
    def f(i):
        a,b,t=J[i]
        if a==b:return F.move(a,shiver(i))
        if (a,b) in cuts:return cutmix(a,b,t,cuts[(a,b)])
        if (a,b) in limb:return limbmix(F,PU,RP,a,b,t,**limb[(a,b)])
        return F.mix(a,b,t)
    return f,len(J)
f,n=mixed([(E1,0,0),('gi_sit1',9,ei),('gi_sit2',10,lin),('gi_sit3',12,eo)],{('gi_sit2','gi_sit3'):.42},{('gi_sit1','gi_sit2'):dict(c=.3,d=.4)});CL['sitdown']=(f,n,0,16)
f,n=mixed([(E1,0,0),('ga_punch1',9,sm),('ga_punch1',2,lin),('ga_punch4',3,lambda t:t**1.3),('ga_punch4',4,lin),('ga_punch5',7,sm),(E1,8,sm)],{('ga_punch1','ga_punch4'):.45,('ga_punch4','ga_punch5'):.5},{(E1,'ga_punch1'):{},('ga_punch5',E1):{}});CL['punch']=(f,n,0,22)
f,n=mixed([(E1,0,0),('ga_punch5',8,sm),('ga_punch3',3,ei),('ga_punch3',4,lin),('ga_punch5',7,sm),(E1,8,sm)],{},{('ga_punch5',E1):{},(E1,'ga_punch5'):{}});CL['jab']=(f,n,0,22)
f,n=mixed([(E1,0,0),('ga_slam1',11,sm),('ga_slam1',3,lin),('ga_slam2',2,lin),('ga_slam3',2,lin),('ga_slam3',5,lin),('ga_slam4',7,sm),('ga_slam5',10,sm),(E1,8,sm)],{('ga_slam2','ga_slam3'):.5},{(E1,'ga_slam1'):{},('ga_slam4','ga_slam5'):dict(c=.35)});CL['slam']=(f,n,0,22)
f,n=mixed([(E1,0,0),('gd_die1',6,eo),('gd_die1',4,lin),('gd_die2',11,sm),('gd_die2',3,lin),('gd_die3',5,ei),('gd_die3',2,lin),('gd_die4',9,eo),('gd_die5',16,sm)],{('gd_die2','gd_die3'):.5},{('gd_die1','gd_die2'):dict(c=.35,d=.35)});CL['die']=(f,n,0,16)
f,n=mixed([(E1,0,0),('gd_die1',3,lambda t:.55*eo(t))],{});_h=chain([(E1,0,0),('gd_die1',3,lambda t:.42*eo(t)),(E1,0,0)])
def hit(i):
    k=[.16,.32,.40,.36,.24,.12,.04][i];return F.mix(E1,'gd_die1',k,tt=lambda t:0)
CL['hit']=(hit,7,0,18)
NAME='giant'
def run(names):
    from concurrent.futures import ProcessPoolExecutor
    import time;t0=time.time()
    for n in names or CL:
        with ProcessPoolExecutor(4) as X:R=list(X.map(one,[(n,i) for i in range(CL[n][1])]))
        A=(np.stack([un(r) for r in R]));np.save(M+f'c_{NAME}_{n}.npy',A);look(R[::max(1,len(R)//15)],f'v_{NAME}_{n}.png',8,.45);print(n,len(R),round(time.time()-t0,1),flush=True)
def one(q):
    n,i=q;r=CL[n][0](i);r[...,3]=np.where(r[...,3]<.02,0,r[...,3]);return r
if __name__=='__main__':run(sys.argv[1:])
