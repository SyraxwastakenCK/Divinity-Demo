from mposes import *
N=None
SI_={
'si_idle1':[(464,142),(436,185),(409,122),(326,29),(381,29),(326,102),(366,197),(311,197),(426,277),(341,297),(361,392),(201,252),(81,327),(151,317),(199,395),(463,377),(161,442),(391,495),(311,409)],
'sa_bite1':[(476,139),(449,169),(424,113),(339,31),(394,31),(339,101),(379,186),(329,186),(404,256),(334,251),(364,296),(194,221),(84,291),(194,271)]+[N]*5,
'sa_bite2':[(535,142),(487,227),(480,130),(385,74),(443,74),(405,130),(370,197),(315,157),(325,257),(265,212),(275,267),(145,187),(110,212)]+[N]*6,
'sa_bite3':[(544,187),(494,270),(484,172),(386,119),(434,117),(406,172),(366,222),(316,182),(316,267),(271,222),(256,282),(156,202),(111,232)]+[N]*6,
'sa_bite4':[(531,178),(503,210),(481,155),(393,74),(448,70),(403,135),(418,210),(368,210),(413,275),(338,255),(368,305),(188,225),(128,285),(200,275)]+[N]*5,
'sa_blast1':[(428,63),(395,185),(368,71),(260,38),(315,23),(295,98),(340,188),(280,188),(405,253),(328,288),(350,393),(200,258),(110,343),(200,338)]+[N]*5,
'sa_blast2':[(418,109),(368,211),(358,101),(258,44),(313,41),(288,114),(318,199),(263,199),(368,269),(295,299),(313,404),(183,279),(105,359),(183,349)]+[N]*5,
'sa_blast3':[(398,105),(355,205),(335,95),(232,45),(288,37),(270,112),(300,202),(245,202),(360,277),(290,297),(310,395),(185,289),(120,357),(190,357)]+[N]*5,
'sa_blast4':[(412,127),(366,219),(353,115),(253,51),(308,47),(283,122),(313,202),(258,202),(368,277),(298,305),(318,395),(188,287),(118,357),(188,352)]+[N]*5}
WL={'si_idle1':372,'sa_bite1':292,'sa_bite2':268,'sa_bite3':272,'sa_bite4':296,'sa_blast1':378,'sa_blast2':377,'sa_blast3':376,'sa_blast4':377}
WX=460    # the water's line on the canvas
def biggest(q):
    n,L,S,_=cv2.connectedComponentsWithStats((q[...,3]>.45).astype(np.uint8));k=1+np.argmax(S[1:,4]);return q*cv2.dilate((L==k).astype(np.uint8),np.ones((5,5),np.uint8))[...,None]
def cu(P):return lambda im:biggest(im*(1-mask(im.shape,P,1.2)))
J2=[(424,128),(700,40),(700,290),(385,222),(388,190),(368,152),(384,134)]
def fade(im):   # the lunging body was drawn cut off on the left: it comes out of the foam there
    x=np.arange(im.shape[1],dtype=np.float32)[None,:,None];return im*sv((x-104)/46)
FX={'sa_blast1':cu([(432,94),(520,94),(520,230),(402,205),(404,160),(394,130),(402,102)]),'sa_blast2':cu(J2),'sa_blast3':cu([(x-20,y-4) for x,y in J2]),'sa_blast4':cu([(x-6,y+16) for x,y in J2]),'sa_bite2':fade,'sa_bite3':lambda im:fade(im*(1-mask(im.shape,[(425,60),(560,60),(560,180),(530,172),(500,150),(470,128)],1)))}
F=Fig(SI_,'si_idle1',lambda n:1,lambda n,L:(330-L[11][0]-120,WX-WL[n]),dx={'sa_bite2':18,'sa_bite3':34,'sa_bite4':6},fix=FX)
E1='si_idle1'
def water(o,line=WX,deep=120,k=.34):
    """what is under the water's line is seen through water"""
    y=np.arange(o.shape[0],dtype=np.float32)[:,None,None];u=sv((y-line+3)/9);d=np.clip((y-line)/deep,0,1);a=(1-u)+u*k*(1-d)**1.3;c=np.array([.52,.40,.20],np.float32);q=o.copy();q[...,:3]=q[...,:3]*(1-u*.55)+c*q[...,3:]*u*.55;return q*a
def sway(ph,a=1):
    def d(L):
        for i,k in((0,1),(1,1),(2,1),(3,1),(4,1),(5,.85),(6,.5),(7,.5),(8,.14),(9,.1)):
            L[i]+=(7*k*SI(ph)*a,(3.4*SI(2*ph+.1)+1.5)*k*a)
        L[0]+=(0,2.2*SI(ph+.2)*a);L[1]+=(0,2.6*SI(ph+.2)*a);L[3]+=(-1.5*SI(ph+.2),0);b=(1-CO(ph*2))/2
        L[8]+=(2.6*b*a,0);L[11]+=(0,-2.6*SI(ph+.4)*a);L[12]+=(-2*SI(ph+.4)*a,0)
        if len(L)>14 and not np.isnan(L[14,0]):L[14]+=(3*SI(ph+.3),4*SI(ph+.3));L[15]+=(0,3*SI(ph+.55));L[16]+=(0,4*SI(ph+.2));L[17]+=(5*SI(ph),13*SI(ph));L[18]+=(4*SI(ph),10*SI(ph))
        return L
    return d
eo=lambda t:1-(1-t)**2.2;ei=lambda t:t**1.8;lin=lambda t:t
def chain(K):
    O=[]
    for (a,_,_),(b,n,e) in zip(K,K[1:]):
        for i in range(n):O.append((a,b,e((i+1)/n)))
    return O
def seq(K,ampl=.5):
    J=chain(K)
    def f(i):
        a,b,t=J[i]
        if a==b:return water(F.move(a,sway(i/14.,ampl)))
        return water(F.mix(a,b,t))
    return f,len(J)
CL={'idle':(lambda i:water(F.move(E1,sway(i/44))),44,1,14)}
def reg(n,q,fps):CL[n]=(q[0],q[1],0,fps)
reg('bite',seq([(E1,0,0),('sa_bite1',7,sm),('sa_bite1',3,lin),('sa_bite2',4,ei),('sa_bite3',3,eo),('sa_bite3',2,lin),('sa_bite4',6,sm),('sa_bite4',6,lin),('sa_bite1',7,sm),(E1,8,sm)]),20)
reg('blast',seq([(E1,0,0),('sa_blast1',10,sm),('sa_blast1',8,lin),('sa_blast2',3,eo),('sa_blast3',6,sm),('sa_blast4',9,sm),('sa_blast3',9,sm),('sa_blast4',9,sm),(E1,12,sm)],.35),18)
# ---- swimming: the whole length follows the bends that run from the head to the tail
SW='si_swim1';SP=np.array([(520,173),(470,140),(420,150),(382,188),(342,196),(305,183),(279,140),(244,112),(207,133),(172,163),(144,142),(145,100),(118,58),(66,52)],float)
def curve(P,n=161):
    from scipy.interpolate import CubicSpline
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];c=CubicSpline(s,P);u=np.linspace(0,s[-1],n);p=c(u);
    for _ in range(3):
        s2=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];g=np.linspace(0,s2[-1],n);p=np.stack([np.interp(g,s2,p[:,0]),np.interp(g,s2,p[:,1])],1)
    return p,s2[-1]
def frame(p):t=np.gradient(p,axis=0);t/=np.hypot(*t.T)[:,None];return np.stack([-t[:,1],t[:,0]],1)
P0,LEN=curve(SP);N0=frame(P0)
def ribbon(im,P1,N1,H=H,W=W,R=66):
    """every point of the drawing belongs to a place along the body and a distance from it"""
    ss=2;big=cv2.resize(im,None,fx=ss,fy=ss,interpolation=cv2.INTER_CUBIC).clip(0,1);ys,xs=np.where(big[...,3]>.01);q=np.stack([(xs+.5)/ss-.5,(ys+.5)/ss-.5],1)
    from scipy.spatial import cKDTree
    d,i=cKDTree(P0).query(q);n=len(P0);i=i.clip(1,n-2);t0=(P0[i+1]-P0[i-1]);t0/=np.hypot(*t0.T)[:,None];v=q-P0[i];a=(v*t0).sum(1);b=(v*N0[i]).sum(1)
    t1=np.gradient(P1,axis=0);t1/=np.hypot(*t1.T)[:,None];return big[ys,xs],i,a,b
def lay(c,u,v,H=H,W=W):
    ok=(u>=0)&(v>=0)&(u<W-1.01)&(v<H-1.01);u,v,c=u[ok],v[ok],c[ok];iu,iv=u.astype(int),v.astype(int);fu,fv=u-iu,v-iv;ww=c[:,3]+.02;acc=np.zeros((5,W*H))
    for dx,dy,k in((0,0,(1-fu)*(1-fv)),(1,0,fu*(1-fv)),(0,1,(1-fu)*fv),(1,1,fu*fv)):
        j=(iv+dy)*W+iu+dx;q=k*ww
        for ch in range(4):acc[ch]+=np.bincount(j,q*c[:,ch],W*H)
        acc[4]+=np.bincount(j,q,W*H)
    o=np.zeros((H*W,4),np.float32);g=acc[4]>.02;o[g]=(acc[:4,g]/acc[4,g]).T;return o.reshape(H,W,4).clip(0,1)
# around the head and along the body: marks on both sides, carried by a smooth sheet
def marks(P,N,k,off):return np.concatenate([P[k]+N[k]*o for o in off])
KS=np.r_[np.linspace(34,160,17).astype(int)];HD=np.array([(520,173),(500,120),(475,130),(445,75),(418,70),(470,175),(430,125)],float)
def spine(ph,lam=.62,amp=48,x0=560,y0=0):
    n=161;s=np.linspace(0,1,n);en=np.clip((s-.02)/.25,0,1)**1.1;th=np.deg2rad(amp*en*(1+.18*s)+0)*np.cos(2*np.pi*(s/lam-ph))+np.deg2rad(4*np.cos(2*np.pi*(-ph))*(1-en));ds=LEN/(n-1)*1.0
    x=np.r_[0,np.cumsum(-np.cos(th[1:])*ds)];y=np.r_[0,np.cumsum(-np.sin(th[1:])*ds)];p=np.stack([x,y],1);p[:,1]-=np.average(p[:,1],weights=np.r_[np.linspace(3,1,n)]);return p+(x0,y0)
def swim(ph,line=470):
    im=ld(SW);P1=spine(ph,y0=line-14);N1=frame(P1);S=[marks(P0,N0,KS,(-24,0,24))];T=[marks(P1,N1,KS,(-24,0,24))]
    # the head as one stiff piece
    a0=P0[22]-P0[2];a1=P1[22]-P1[2];t=np.arctan2(a1[1],a1[0])-np.arctan2(a0[1],a0[0]);R=np.array([[np.cos(t),-np.sin(t)],[np.sin(t),np.cos(t)]]);S.append(HD);T.append((HD-P0[12])@R.T+P1[12])
    return splat(im,np.concatenate(S),np.concatenate(T),W,H,.02,ss=3)
CL['swim']=(lambda i:water(swim(i/28.),470,90,.4),28,1,0)
NAME='serpent'
def one(q):
    n,i=q;r=CL[n][0](i);r[...,3]=np.where(r[...,3]<.015,0,r[...,3]);return r
def run(names):
    from concurrent.futures import ProcessPoolExecutor
    import time;t0=time.time()
    for n in names or CL:
        with ProcessPoolExecutor(4) as X:R=list(X.map(one,[(n,i) for i in range(CL[n][1])]))
        np.save(M+f'c_{NAME}_{n}.npy',np.stack([un(r) for r in R]));print(n,len(R),round(time.time()-t0,1),flush=True)
if __name__=='__main__':run(sys.argv[1:])
