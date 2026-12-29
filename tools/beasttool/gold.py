"""A heap of gold, coin by coin: every coin is a lit disc of metal in a depth buffer, with goblets, crowns, gems, rings and
   ingots among them; mirrored sky, shade in the gaps, dark edges. python3 gold.py -> fl/hoard_K_b.png, fl/hoard_K_f.png"""
import numpy as np,cv2,sys
SS=3
E_=.5;CE=np.sqrt(1-E_*E_)   # the camera looks down at 30 degrees: ground y is halved, height keeps CE
L=np.array([-.45,-.35,.82]);L/=np.linalg.norm(L);VD=np.array([0,CE,E_]);HV=(L+VD);HV/=np.linalg.norm(HV)
class Pic:
    def __init__(s,W,H,ax,ay):s.W,s.H,s.ax,s.ay=W*SS,H*SS,ax*SS,ay*SS;s.Z=np.full((s.H,s.W),-1e9,np.float32);s.N=np.zeros((s.H,s.W,3),np.float32);s.M=np.zeros((s.H,s.W),np.uint8);s.G=np.zeros((s.H,s.W),np.float32);s.R=np.zeros((s.H,s.W,3),np.float32)
    # world x right, y towards the camera, z up  ->  picture
    def pr(s,p):return s.ax+p[0]*SS,s.ay+(p[1]*E_-p[2]*CE)*SS
    def dep(s,p):return p[1]*CE+p[2]*E_
    def tri(s,P,n,mat,gr=0,ns=None):
        """a flat (or smooth, with ns) convex patch"""
        q=np.array([s.pr(p) for p in P],np.float32);x0,y0=np.floor(q.min(0)).astype(int);x1,y1=np.ceil(q.max(0)).astype(int)+1;x0,y0=max(0,x0),max(0,y0);x1,y1=min(s.W,x1),min(s.H,y1)
        if x1<=x0 or y1<=y0:return
        d=np.array([s.dep(p) for p in P]);a,b,c=q[0],q[1],q[2]
        yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32);xx+=.5;yy+=.5;D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(D)<1e-6:return
        w0=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/D;w1=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/D;w2=1-w0-w1;m=(w0>=-.001)&(w1>=-.001)&(w2>=-.001);z=w0*d[0]+w1*d[1]+w2*d[2];Z=s.Z[y0:y1,x0:x1];m&=z>Z
        if not m.any():return
        Z[m]=z[m];s.M[y0:y1,x0:x1][m]=mat;s.G[y0:y1,x0:x1][m]=gr
        if ns is None:s.N[y0:y1,x0:x1][m]=n
        else:N=w0[...,None]*ns[0]+w1[...,None]*ns[1]+w2[...,None]*ns[2];N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-6;s.N[y0:y1,x0:x1][m]=N[m]
    def coin(s,p,n,r,t,mat=1):
        """a round coin: rim, raised edge and a stamped middle"""
        n=n/np.linalg.norm(n);
        if n@VD<0:n=-n
        X,Y=s.pr(p);R=int(np.ceil((r+t)*SS))+2;x0,x1,y0,y1=max(0,int(X)-R),min(s.W,int(X)+R),max(0,int(Y)-R),min(s.H,int(Y)+R)
        if x1<=x0 or y1<=y0:return
        yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32);xx=(xx+.5-s.ax)/SS;yy=(yy+.5-s.ay)/SS
        # sight line through the pixel: points q0 + k*VD, q0 has picture place (xx,yy)
        q0=np.stack([xx,yy*E_,-yy*CE],-1)   # in the picture plane: right=(1,0,0), down=(0,E_,-CE)
        def cap(off):
            c=p+n*off;k=((c-q0)@n)/(VD@n);h=q0+k[...,None]*VD;v=h-c;rr=np.sqrt((v*v).sum(-1));return k,rr,v
        k,rr,v=cap(t);m=rr<=r;Z=s.Z[y0:y1,x0:x1];d=k
        # side of the coin
        for j in range(1,5):
            kk,r2,_=cap(t-j*t*2/4);e=(r2<=r)&~m&(kk>Z)
            if e.any():
                c=p+n*(t-j*t*2/4);h=q0+kk[...,None]*VD-c;h-=(h@n)[...,None]*n;h/=np.linalg.norm(h,axis=-1,keepdims=True)+1e-6;Z[e]=kk[e];s.N[y0:y1,x0:x1][e]=h[e];s.M[y0:y1,x0:x1][e]=mat;s.G[y0:y1,x0:x1][e]=.25
        m&=d>Z
        if not m.any():return
        u=np.array([1,0,0])-n*n[0]
        if np.linalg.norm(u)<.1:u=np.array([0,1,0])-n*n[1]
        u/=np.linalg.norm(u);w=np.cross(n,u);a=(v@u)/r;b=(v@w)/r;q=rr/r;rad=np.where(q[...,None]>1e-3,v/np.maximum(rr,1e-3)[...,None],0)
        # relief: the raised edge, and a head or a sun in the middle
        bump=np.where(q>.93,.5,np.where(q>.82,-.55,0));mid=np.where((q<.5)&(q>.42),.6,0)+np.where(q<.42,-.3*np.cos(q*7),0);N=n+rad*(bump+mid)[...,None];N/=np.linalg.norm(N,axis=-1,keepdims=True)
        Z[m]=d[m];s.N[y0:y1,x0:x1][m]=N[m];s.M[y0:y1,x0:x1][m]=mat;s.G[y0:y1,x0:x1][m]=(np.where((q>.74)&(q<.83),.35,0)+np.where((q<.5)&(((a*3.1).astype(int)+(b*3.1).astype(int))%2==0),.12,0))[m]
    def turned(s,p,axis,prof,mat=1,n=22,gem=None):
        """a turned vessel: outline (radius, height) round an axis"""
        axis=axis/np.linalg.norm(axis);u=np.cross(axis,[.3,1,.2]);u/=np.linalg.norm(u);w=np.cross(axis,u);A=np.linspace(0,2*np.pi,n+1)
        for (r0,h0),(r1,h1) in zip(prof[:-1],prof[1:]):
            sl=np.array([h1-h0,-(r1-r0)]);sl=sl/(np.linalg.norm(sl)+1e-6)
            for a,b in zip(A[:-1],A[1:]):
                da,db=np.cos(a)*u+np.sin(a)*w,np.cos(b)*u+np.sin(b)*w;P=[p+axis*h0+da*r0,p+axis*h0+db*r0,p+axis*h1+db*r1,p+axis*h1+da*r1];Na,Nb=da*sl[0]+axis*sl[1],db*sl[0]+axis*sl[1]
                f=1 if (Na@VD)+(Nb@VD)>=0 else -1;g=0 if f>0 else .35
                s.tri([P[0],P[1],P[2]],None,mat,g,[Na*f,Nb*f,Nb*f]);s.tri([P[0],P[2],P[3]],None,mat,g,[Na*f,Nb*f,Na*f])
    def gem(s,p,r,mat,up=(0,0,1)):
        up=np.array(up,float);up/=np.linalg.norm(up);u=np.cross(up,[.4,1,.1]);u/=np.linalg.norm(u);w=np.cross(up,u);a=[k*np.pi/3 for k in range(7)];ring=lambda R,h,o=0:[p+up*h+R*(np.cos(q+o)*u+np.sin(q+o)*w) for q in a];T,G,B=ring(r*.55,r*.62,.26),ring(r,r*.2),p-up*r*.8
        F=[[T[0],T[k],T[k+1]] for k in range(1,5)]
        for k in range(6):F+=[[T[k],G[k],G[k+1]],[T[k],G[k+1],T[k+1]],[G[k],B,G[k+1]]]
        for f in F:
            nn=np.cross(f[1]-f[0],f[2]-f[0]);nn/=np.linalg.norm(nn)+1e-6
            if nn@VD<0:nn=-nn
            s.tri(f,nn,mat)
    def box(s,p,ax_,sz,mat):
        a=np.array(ax_,float)
        for i in range(3):
            for sg in(-1,1):
                j,k=(i+1)%3,(i+2)%3;n=a[i]*sg
                if n@VD<=0:continue
                c=p+n*sz[i];q=[c+a[j]*sz[j]*x+a[k]*sz[k]*y for x,y in((-1,-1),(1,-1),(1,1),(-1,1))];s.tri([q[0],q[1],q[2]],n,mat);s.tri([q[0],q[2],q[3]],n,mat)
    def crown(s,p,axis,r,mat=1):
        axis=axis/np.linalg.norm(axis);s.turned(p,axis,[(r,0),(r*1.04,r*.12),(r,r*.24),(r*1.02,r*.5)],mat,26);u=np.cross(axis,[.3,1,.2]);u/=np.linalg.norm(u);w=np.cross(axis,u)
        for k in range(7):
            a0,a1,am=(k*2*np.pi/7+d for d in(0,2*np.pi/7,np.pi/7));d=lambda a:np.cos(a)*u+np.sin(a)*w;A,B,T=p+axis*r*.5+d(a0)*r*1.02,p+axis*r*.5+d(a1)*r*1.02,p+axis*r*1.12+d(am)*r*1.16;n=d(am);f=1 if n@VD>0 else -1;s.tri([A,B,T],n*f,mat,0 if f>0 else .35);s.coin(T,d(am)*.6+axis*.6,r*.11,r*.05,mat);s.gem(p+axis*r*.27+d(am)*r*1.03,r*.13,2+k%3,d(am))
    def shade(s,k):
        N=s.N;M=s.M;hit=M>0;V=VD;ndv=(N@V)[...,None];R=2*ndv*N-V;up=R[...,2];rx=R[...,0];ndl=np.clip(N@L,0,1);sp=np.clip(R@L,0,1)
        # what the metal mirrors: bright sky above, a dark band at the skyline, warm gold from the heap below
        env=np.interp(up,[-1,-.25,.02,.16,.4,.75,1],[.34,.42,.24,.42,.74,.98,1.05])+.14*np.sin(rx*5+up*4)
        # shade in the gaps: how deep a place lies below what is round it
        Z=np.where(hit,s.Z,np.nan);Zf=np.where(hit,s.Z,s.Z[hit].min()).astype(np.float32);ao=np.zeros_like(Zf)
        for sg,w in((2.2*SS,.9),(6*SS,.75),(15*SS,.4)):
            m=cv2.GaussianBlur(hit.astype(np.float32),(0,0),sg)+1e-3;b=cv2.GaussianBlur(Zf*hit,(0,0),sg)/m;ao+=w*np.clip((b-Zf)/(sg/SS*1.5),0,1.3)
        ao=np.exp(-ao*1.45)
        # the shadow each throws on the next, along the light
        sh=np.zeros_like(Zf)
        lx,ly=L[0],L[1]*E_-L[2]*CE;ld=L[1]*CE+L[2]*E_
        for q in(1.2,2.4,4,6,9):
            T=np.float32([[1,0,-lx*q*SS],[0,1,-ly*q*SS]]);z=cv2.warpAffine(Zf,T,(s.W,s.H),flags=cv2.INTER_LINEAR,borderValue=-1e9);sh=np.maximum(sh,np.clip((z-(Zf+ld*q)-.35)/1.2,0,1))
        sh=cv2.GaussianBlur(sh,(0,0),SS*.5);lit=1-sh*.62
        I=(env*.62+ndl*.52*lit)*ao*(.6+.4*lit)*(1-s.G*.55)
        def ramp(I,c):x=[q[0] for q in c];return np.stack([np.interp(I,x,[q[1][j] for q in c]) for j in(2,1,0)],-1)
        gold=ramp(I,[(0,(38,17,4)),(.12,(82,42,8)),(.28,(146,84,14)),(.46,(204,134,26)),(.64,(238,180,48)),(.82,(253,218,104)),(1.0,(255,241,176)),(1.25,(255,252,228))]);silver=ramp(I,[(0,(24,26,34)),(.25,(84,92,108)),(.5,(146,156,172)),(.75,(206,214,224)),(1,(246,250,255)),(1.3,(255,255,255))])
        o=gold.copy();o[M==5]=silver[M==5]
        for m,c in((2,((60,2,14),(196,16,40),(255,130,130))),(3,((2,36,22),(12,150,82),(140,255,190))),(4,((6,14,70),(30,84,214),(150,205,255)))):
            q=ramp(np.clip(.2+.9*(ndl*lit*.8+.3*np.clip(up,0,1)),0,1.2),[(0,c[0]),(.5,c[1]),(1.1,c[2])]);o[M==m]=q[M==m]
        gl=(sp**46*1.0+sp**9*.18)*lit*ao;o+=gl[...,None]*np.array([215,240,255])
        # dark edges where one thing ends and another begins, as in the drawn world around it
        g=cv2.dilate(Zf,np.ones((3,3)))-Zf;ed=np.clip((g-1.5)/2.2,0,1);nd=1-(N*cv2.GaussianBlur(N,(0,0),SS*.55)).sum(-1);o*=(1-.62*ed)[...,None];
        a=hit.astype(np.float32);rim=a-cv2.erode(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*SS-1,2*SS-1)));o=o*(1-.72*rim[...,None])+np.array([6,16,34])*.72*rim[...,None]
        p=np.dstack([o.clip(0,255)*a[...,None],a*255]).astype(np.float32);p=cv2.resize(p,(s.W//SS,s.H//SS),interpolation=cv2.INTER_AREA);al=p[...,3:];p[...,:3]=np.where(al>.5,p[...,:3]/np.maximum(al,.5)*255,0);return p.clip(0,255).round().astype(np.uint8)
def heap(k,seed):
    """stage k: how far it reaches, how high it stands, how many things of worth lie in it"""
    rng=np.random.RandomState(seed);RX,HT,n,things=[(105,11,420,3),(150,24,1000,7),(190,38,1800,13),(222,56,2700,22)][k];W,H=2*RX+60,int(RX*1.02+HT+70);ax,ay=W/2,HT*.9+RX*.5+34;RY=RX*.94
    bumps=[(rng.uniform(-.55,.55),rng.uniform(-.5,.45),rng.uniform(.18,.34),rng.uniform(.18,.5)) for _ in range(6+k*3)]
    # the middle is pressed flat by the sleeper; the gold is heaped round it, highest behind
    def hf(x,y):
        q=np.hypot(x/RX,y/RY);e=max(0,1-q);z=HT*(e**.72)*(1.0-.28*np.exp(-((x/RX)**2+(y/RY)**2)/.09));z*=1-.25*(y/RY)
        for bx,by,br,bh in bumps:z+=HT*bh*np.exp(-((x/RX-bx)**2+(y/RY-by)**2)/(br*br))*min(1,e*3)
        return z
    P=[Pic(W,H,ax,ay),Pic(W,H,ax,ay)]
    def nor(x,y):e=2.;n=np.array([hf(x-e,y)-hf(x+e,y),hf(x,y-e)-hf(x,y+e),2*e]);return n/np.linalg.norm(n)
    def lay(x,y,f):
        # the front half lies before the sleeper, the back half behind it
        f(P[1 if y>RY*.30 else 0])
        if RY*.22<y<=RY*.30:f(P[1])
    cr=6.6;i=0;Q=[]
    g=7.5;ny=int(RY/g)
    for iy in range(-ny,ny+1):
        for ix in range(-int(RX/g),int(RX/g)+1):
            x,y=(ix+(iy%2)*.5)*g+rng.uniform(-2,2),iy*g+rng.uniform(-2,2);q=np.hypot(x/RX,y/RY)
            if q>.93+.05*rng.rand():continue
            nn=nor(x,y)+np.append(rng.normal(0,.22,2),0);c=np.array([x,y,hf(x,y)-4.2]);lay(x,y,lambda S:S.coin(c,nn.copy(),8.6,.6,1))
    while len(Q)<n:
        a=rng.uniform(0,6.283);r=rng.uniform(0,1)**.56;x,y=np.cos(a)*r*RX*.97,np.sin(a)*r*RY*.97;Q.append((x,y))
    # strays round the edge
    for _ in range(26+k*14):a=rng.uniform(0,6.283);r=1+abs(rng.normal(0,.085));Q.append((np.cos(a)*r*RX,np.sin(a)*r*RY))
    for q,(x,y) in enumerate(Q):
        deep=rng.uniform(0,1);z=hf(x,y)-(1-deep)*3.4;nn=nor(x,y)+rng.normal(0,.36,3)*np.array([1,1,.35]);
        if rng.rand()<.07:nn=rng.normal(0,1,3)
        nn[2]=abs(nn[2])+.15;c=np.array([x,y,z+1.2]);r=cr*rng.uniform(.84,1.14);m=5 if rng.rand()<.085 else 1;lay(x,y,lambda S:S.coin(c,nn.copy(),r,.75,m))
    cup=[(0,0),(4.6,0),(4.9,1),(1.5,2.2),(1.1,7),(2.6,9),(5.4,12),(6.4,17),(6.2,22),(5.6,21.5),(5.4,14),(0,11)];jug=[(0,0),(4.4,0),(7.4,5),(8.4,11),(7,17),(3.6,21),(3.2,25),(4.6,28),(4,28),(2.7,25),(0,24)];plate=[(0,0),(6,0),(11,2),(12,3.2),(11,2.9),(6,1),(0,1)]
    used=[]
    for t in range(things):
        for _ in range(60):
            a=rng.uniform(0,6.283);r=rng.uniform(.4,.95);x,y=np.cos(a)*r*RX,np.sin(a)*r*RY
            if all(np.hypot(x-u,(y-v)*.7)>19 for u,v in used):break
        used.append((x,y));p=np.array([x,y,hf(x,y)-1.]);nn=nor(x,y)+np.append(rng.normal(0,.5,2),0);w=t%7 if k else [0,4,6][t%3]
        def put(S,p=p,nn=nn,w=w):
            rr=np.random.RandomState(t*7+k)
            if w==0:S.turned(p-nn*2,nn,cup,1 if rr.rand()<.7 else 5)
            elif w==1:S.crown(p,nn*np.array([1.2,1.2,1]),9.5)
            elif w==2:S.turned(p-nn*3,nn+np.array([rr.uniform(-.9,.9),.3,0]),jug,5 if rr.rand()<.5 else 1)
            elif w==3:
                a=rr.uniform(0,3.1);X=np.array([np.cos(a),np.sin(a),0]);Y=np.array([-np.sin(a),np.cos(a),0])
                for j in range(3):S.box(p+np.array([0,0,1.6+(j==2)*3.2])+Y*((j-.5)*5.2 if j<2 else 0),[X,Y,np.array([0,0,1.])],(7.5,2.3,1.6),1)
            elif w==5:S.turned(p,nn+np.array([0,.8,0]),plate,5)
            else:
                for j in range(4):S.gem(p+np.array([rr.uniform(-7,7),rr.uniform(-6,6),1.6]),rr.uniform(2.6,4.4),2+(j+t)%3,(rr.uniform(-.6,.6),rr.uniform(-.2,.8),1))
        lay(x,y,put)
    out=[S.shade(k) for S in P];return out,(ax,ay,RX,HT)
if __name__=='__main__':
    import json
    k=int(sys.argv[1]);o,q=heap(k,5+k*3)
    for n,im in zip('bf',o):cv2.imwrite(f'fl/hoard_{k}_{n}.png',im)
    json.dump([float(v) for v in q],open(f'fl/hoard_{k}.json','w'))
