"""The slave master on horseback: walk and gallop. The horse is cut at its joints (the class made for the wolf and the stag, holytool/puppet.py),
   the rider sits still on the moving back. Two riders: reins in both hands, and one hand on the chain of the coffle."""
from walk import *
from scipy import ndimage as nd
import re
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','holytool','puppet.py')).read()
W,H,GY=372,378,366;SC=.57;OX=52;full=None
a=src.index('def splat(');b=src.index('def headswap(');exec(src[a:b],globals())
sn=lambda u:np.sin(2*np.pi*u);TAU=2*np.pi
def place(f,x0,y1):
    """sheet -> mirrored canvas (twice as fine as the result)"""
    M=np.float32([[-2*SC,0,2*(W-OX)+2*SC*x0],[0,2*SC,2*GY-2*SC*y1]]);g=cv2.warpAffine(f,M,(2*W,2*H),flags=cv2.INTER_CUBIC).clip(0,1);g[...,:3]=np.minimum(g[...,:3],g[...,3:]);return g
def build(kind):
    f,b,_=cells(12)[4];f=clean(f,b,.13);x0,y1=2158,700;m=lambda x,y:((W-OX)-(x-x0)*SC,GY-(y1-y)*SC)
    if kind=='lead':
        h,c,_=cells(13)[0]
        # the rider of the chain sheet, set on this horse: found by laying the horses' heads over each other
        r=f[290:470,2520:2645];best=cv2.matchTemplate(h[560:820,400:600][...,:3],r[...,:3],cv2.TM_CCOEFF_NORMED);_,v,_,p=cv2.minMaxLoc(best);dx,dy=2520-(400+p[0]),290-(560+p[1]);print('head match',round(v,3),dx,dy)
        P=[(225,500),(365,500),(368,640),(385,652),(396,664),(408,676),(396,684),(380,690),(352,684),(345,692),(342,706),(318,714),(300,712),(296,718),(284,720),(279,712),(270,722),(262,718),(258,712),(250,707),(238,706),(232,690),(238,660),(238,600)]
        k=poly(h.shape,P,.9);q=cv2.warpAffine(h*k,np.float32([[1,0,dx],[0,1,dy]]),(f.shape[1],f.shape[0]))
        # the other rider's trunk goes first, down to the belt
        E=[(2300,180),(2440,180),(2444,322),(2478,345),(2474,352),(2460,366),(2440,372),(2428,374),(2316,374),(2316,250)];f=f*(1-poly(f.shape,E,.9));f=over(q,f)
    im=place(f,x0,y1);J=lambda *P:[m(*p) for p in P]
    legs=dict(nf=J((2447,470),(2448,535),(2452,597),(2450,655),(2468,688)),ff=J((2492,490),(2490,538),(2491,594),(2488,652),(2508,678)),nh=J((2262,430),(2268,512),(2223,578),(2222,652),(2242,682)),fh=J((2306,450),(2314,522),(2286,580),(2303,645),(2326,668)))
    B=dict(head=(m(2555,340),m(2625,400)),neck=(m(2480,400),m(2550,340)),breast=(m(2530,470),m(2495,510)),chest=(m(2440,510),m(2430,440)),back=(m(2420,420),m(2300,420)),belly=(m(2420,520),m(2330,505)),rump=(m(2290,430),m(2240,440)),tail=(m(2215,430),m(2190,480)),tip=(m(2188,484),m(2190,590)),
      rider=(m(2392,215),m(2385,400)),arm=(m(2345,280),m(2350,380)),arm2=(m(2425,300),m(2455,345)),rleg=(m(2385,420),m(2385,540)))
    belly=sorted([m(*p) for p in((2100,500),(2215,500),(2262,505),(2285,517),(2300,510),(2318,520),(2333,527),(2360,539),(2400,541),(2430,541),(2470,540),(2478,528),(2500,522),(2520,505),(2540,480),(2660,470))])
    c=lambda y:m(0,y)[1];return Beast(im,legs,B,dict(nf=c(548),ff=c(545),nh=c(538),fh=c(540)),belly,dict(nf=(12,9,9),ff=(12,9,9),nh=(15,10,9),fh=(14,10,9))),m
def hbody(a,m):
    piv=m(2370,440);nk=m(2470,430);tl=m(2222,415);tt=m(2190,484)
    def f(u):
        b,pi,fl,no,ta,ti,ri=a(u)
        def mv(part,p):
            p=np.array(p,float)
            if part=='rider':return rot(rot(p,m(2385,430),ri),piv,-pi)+(0,b)
            if part=='head':p=rot(p,m(2540,360),no*.5)
            if part in('head','neck'):p=rot(p,nk,no)
            if part=='tip':p=rot(p,tt,ti)
            if part in('tail','tip'):p=rot(p,tl,ta)
            if part in('head','neck','fore','chest'):p=rot(p,piv,-fl)
            if part in('hind','rump','tail','tip'):p=rot(p,piv,fl)
            return rot(p,piv,-pi)+(0,b)
        return dict(mv=mv,part=dict(head='head',neck='neck',breast='chest',chest='chest',back='back',belly='back',rump='rump',tail='tail',tip='tip',rider='rider',arm='rider',arm2='rider',rleg='back'))
    return f
def gaits(B,m):
    g=lambda *y:dict(n=m(0,y[0])[1],f=m(0,y[1])[1])
    w=Gait(B,ph=dict(nh=0,nf=.75,fh=.5,ff=.25),fore=dict(duty=.63,s=31,lift=17,phi=(-22,22),bend=66,droop=46,x=dict(n=2,f=4),g=g(655,652),slide=.2),hind=dict(duty=.63,s=31,lift=13,phi=(-26,14),bend=24,droop=34,x=dict(n=4,f=8),g=g(652,645),slide=.08),
      body=hbody(lambda u:(1.5*sn(2*u+.1),.6*sn(2*u+.35),.4*sn(2*u),2.*sn(2*u+.3),3*sn(u+.1),5*sn(u-.05),1.2*sn(2*u+.2)),m))
    r=Gait(B,ph=dict(nh=0,fh=.1,nf=.46,ff=.56),fore=dict(duty=.27,s=56,lift=32,phi=(-32,34),bend=80,droop=50,x=dict(n=-2,f=4),g=g(655,652),slide=.2,heel=9,push=40),hind=dict(duty=.27,s=45,lift=26,phi=(-40,28),bend=24,droop=42,x=dict(n=8,f=8),g=g(652,645),slide=.12,heel=10,push=40),
      body=hbody(lambda u:(-8*np.sin(TAU*(u-.16))-5,5*np.sin(TAU*(u-.42)),2.*np.cos(TAU*(u-.06)),-6*np.sin(TAU*(u-.38)),16+8*sn(u-.2),12+9*sn(u-.32),-7+3*np.sin(TAU*(u-.3))),m));return w,r
def mend(f):
    """small gaps that open where a leg turns against the trunk"""
    a=f[...,3];N,L,st,_=cv2.connectedComponentsWithStats((a<.9).astype(np.uint8),connectivity=4);g=np.zeros(a.shape,np.uint8)
    c=cv2.morphologyEx((a>.6).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    for i in range(1,N):
        if st[i,4]<170 and st[i,0]>0:g[L==i]=1
    g|=((c>0)&(a<.6)).astype(np.uint8);g=cv2.dilate(g,np.ones((3,3),np.uint8))*(a<.97).astype(np.uint8)
    if not g.any():return f
    u=(f[...,:3]/np.maximum(a[...,None],.05)).clip(0,1);solid=cv2.erode((a>.97).astype(np.uint8),np.ones((3,3),np.uint8))
    b=cv2.inpaint((u*255).astype(np.uint8),((solid==0)).astype(np.uint8),3,cv2.INPAINT_TELEA).astype(np.float32)/255*.72;w=g[...,None].astype(np.float32)*(1-f[...,3:]);o=f.copy();o[...,:3]+=b*w;o[...,3:]+=w;return o
def draw(kind,n=16):
    B,m=build(kind);w,r=gaits(B,m);un=lambda f:mend(f[:,::-1].copy());P={n_:B.J[n_] for n_ in B.J}
    st=B.frame({b:B.body[b] for b in B.names},{q:v for q,v in B.J.items()})
    hand=m(2361,386);HW=[(float(W-1-q[0]),float(q[1])) for q in[w.body(i/n)['mv']('rider',hand) for i in range(n)]];HR=[(float(W-1-q[0]),float(q[1])) for q in[r.body(i/n)['mv']('rider',hand) for i in range(n)]]
    return un(st),[un(w.at(i/n)) for i in range(n)],[un(r.at(i/n)) for i in range(n)],(HW,HR,(W-1-hand[0],hand[1]),W-1-m(2355,0)[0],GY)
if __name__=='__main__':
    L=[]
    for k in('ride','lead'):
        s,w,r,m=draw(k,8);L+=w+r;L.append(s);L+=[s*0]*7
    show(L,D+'h.png',8,s=1)
