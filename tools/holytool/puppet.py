"""Walks and gallops of the Night Wolf and the White Stag: the four legs are cut from one drawn pose and stepped with real
   footfalls (two-bone leg solving), the trunk flexes, the head nods and the tail swings. Joints in half-size canvas units."""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
from morph import *
R=np.deg2rad
FULL={}
def full(k):
    if k not in FULL:
        a=P[k].astype(np.float32)/255
        if k in('st_rise5','st_rise6'):a=a[:,::-1].copy()
        a[...,:3]*=a[...,3:];dx=HAND.get(k,(D[k][0],))[0];FULL[k]=cv2.warpAffine(a,np.float32([[1,0,-dx*2],[0,1,0]]),(2*W,2*H))
    return FULL[k]
def splat(im,PX,PY,X,Y):
    """im pixels (full size) at sheet places PX,PY go to X,Y on the half-size canvas; gaps where it stretches are closed"""
    c=im[PY,PX];n0=np.zeros(W*H);o=[np.zeros(W*H) for _ in range(4)]
    x0=np.floor(X).astype(int);y0=np.floor(Y).astype(int);fx=X-x0;fy=Y-y0
    for i,j,w in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):
        xx,yy=x0+i,y0+j;g=(xx>=0)&(xx<W)&(yy>=0)&(yy<H);id=yy[g]*W+xx[g];n0+=np.bincount(id,w[g],W*H)
        for k in range(4):o[k]+=np.bincount(id,(w*c[:,k])[g],W*H)
    n0=n0.reshape(H,W);o=np.stack(o,-1).reshape(H,W,4);nb=cv2.GaussianBlur(n0,(0,0),1.3);ob=cv2.GaussianBlur(o,(0,0),1.3)
    soft_=0;k=cl01((n0-.9)/1.2)[...,None];sharp_=o/np.maximum(n0,1e-6)[...,None];soft=ob/np.maximum(nb,.35)[...,None];g=cl01((soft[...,3:]-.45)*2.6)/np.maximum(soft[...,3:],1e-6);soft=soft*g;return (sharp_*k+soft*(1-k)).astype(np.float32).clip(0,1)
def seg(px,py,a,b):
    d=np.subtract(b,a).astype(float);l=max(1e-6,d@d);t=np.clip(((px-a[0])*d[0]+(py-a[1])*d[1])/l,0,1);return np.hypot(px-a[0]-t*d[0],py-a[1]-t*d[1])
class Skin:
    """one cut-out layer moved by bones: bones = [(a,b)] in the drawing; put(new) with the same bones moved"""
    def __init__(s,im,bones,p=4,wid=None):
        m=im[...,3]>0;m=nd.binary_dilation(m,iterations=3);s.PY,s.PX=np.where(m);s.im=im;x=(s.PX+.5)/2;y=(s.PY+.5)/2;s.x,s.y=x,y;s.B=bones
        w=np.stack([1/(seg(x,y,a,b)/(wid[i] if wid else 1)+1.5)**p for i,(a,b) in enumerate(bones)]);s.w=w/w.sum(0)
    def put(s,new):
        X=0;Y=0
        for w,(a,b),(c,d) in zip(s.w,s.B,new):
            u=np.subtract(b,a).astype(float);v=np.subtract(d,c).astype(float);an=np.arctan2(v[1],v[0])-np.arctan2(u[1],u[0]);k=np.hypot(*v)/max(1e-6,np.hypot(*u))
            q=np.array([np.cos(np.arctan2(u[1],u[0])),np.sin(np.arctan2(u[1],u[0]))]);dx,dy=s.x-a[0],s.y-a[1];al=dx*q[0]+dy*q[1];dx=dx+q[0]*al*(k-1);dy=dy+q[1]*al*(k-1)
            X=X+w*(c[0]+dx*np.cos(an)-dy*np.sin(an));Y=Y+w*(c[1]+dx*np.sin(an)+dy*np.cos(an))
        return splat(s.im,s.PX,s.PY,X,Y)
def over(a,b):return a+b*(1-a[...,3:])
def ik(h,t,l1,l2,back):
    d=np.subtract(t,h).astype(float);r=np.hypot(*d);r2=min(r,(l1+l2)*.997);r2=max(r2,abs(l1-l2)*1.02);t=np.array(h)+d/r*r2;a=np.arccos(np.clip((l1*l1+r2*r2-l2*l2)/(2*l1*r2),-1,1));b=np.arctan2(d[1],d[0])+(-a if back else a)
    return np.array(h)+l1*np.array([np.cos(b),np.sin(b)]),t
ln=lambda a,b:float(np.hypot(*np.subtract(a,b)))
class Beast:
    def __init__(s,k,J,body,cuts,poly,fur):
        """J: legs nf,ff,nh,fh with 5 joints; body: named bones; poly: line under the belly (x,y); far legs lie behind"""
        s.J={q:[np.array(p,float) for p in v] for q,v in J.items()};s.body=body;im=(full(k) if isinstance(k,str) else k).copy();yy,xx=np.mgrid[0:2*H,0:2*W];x=(xx+.5)/2;y=(yy+.5)/2
        L,n=nd.label(im[...,3]>.35);z=np.bincount(L.ravel());z[0]=0;keep=nd.binary_dilation(L==z.argmax(),iterations=3);im[~keep]=0
        by=np.interp(x,[p[0] for p in poly],[p[1] for p in poly]);below=y-by
        d={q:np.min([seg(x,y,v[i],v[i+1])/fur[q][i-1] for i in range(1,4)],0) for q,v in s.J.items()};own=np.argmin(np.stack([d[q] for q in('nf','ff','nh','fh')]),0)
        s.S={};rest=im.copy()
        for i,q in enumerate(('nf','ff','nh','fh')):
            v=s.J[q];cy=cuts[q];far=q[0]=='f';m=(own==i)&(d[q]<(1.9 if far else 1.3));src=im
            if far:   # behind the belly: only what hangs below it, drawn on upwards in its own colour so that no gap opens
                m&=below>1;src=im.copy();top_=m&(below<16)&(below>5)&(d[q]<.8)&(im[...,3]>.95);col=np.median(im[top_],0);b0,b1=np.percentile(x[m&(below<12)&(below>4)&(d[q]<1.1)&(im[...,3]>.9)],[3,97]);u=(below<=3.5)&(below>-15)&(x>b0)&(x<b1);src[u]=col;m=(m&~((below<=3.5)&~u))|u;up=cl01((below+15)/3)
            else:up=cl01((y-(cy-16))/14)
            mm=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.);mm=np.where(m,np.maximum(mm,.999),mm if not far else np.where(below>1,mm,0))*up
            lb,n_=nd.label(src[...,3]*mm>.2);zz=np.bincount(lb.ravel());zz[0]=0;mm=mm*nd.binary_dilation(lb==zz.argmax(),iterations=3)
            s.S[q]=Skin(src*mm[...,None].astype(np.float32),[(v[a],v[a+1]) for a in range(4)],5,[1.5,1.1,1,1])
            gone=m&((y>cy+6) if not far else (below>0));rest[gone]=0
            tl=np.min([seg(x,y,*body[t]) for t in('tail','tip') if t in body] or [x*0+99],0);rest[((y>cy+6) if not far else (below>0))&(own==i)&(d[q]<3.2)&(tl>17)]=0
        s.rest=rest
        s.names=list(body);s.T=Skin(rest,[body[b] for b in s.names]+[(s.J[q][i],s.J[q][i+1]) for q in('nf','nh') for i in(0,1)],3.2,[1]*len(body)+[1.]*4)
    def frame(s,bo,legs):
        """bo: bone -> (a,b) moved; legs: q -> five joints"""
        o=np.zeros((H,W,4),np.float32)
        for q in('fh','ff'):o=over(s.S[q].put([(legs[q][a],legs[q][a+1]) for a in range(4)]),o)
        o=over(s.T.put([bo[b] for b in s.names]+[(legs[q][i],legs[q][i+1]) for q in('nf','nh') for i in(0,1)]),o)
        for q in('nh','nf'):o=over(s.S[q].put([(legs[q][a],legs[q][a+1]) for a in range(4)]),o)
        return o
    def leg(s,q,top,an,phi,toe):
        v=s.J[q];l=[ln(v[i],v[i+1]) for i in range(4)];hk=np.array(an)-l[2]*np.array([np.sin(R(phi)),np.cos(R(phi))]);kn,hk2=ik(top,hk,l[0],l[1],q[1]=='f' and True)
        an=hk2+l[2]*np.array([np.sin(R(phi)),np.cos(R(phi))]);t=v[4]-v[3];b=np.arctan2(t[1],t[0])-R(toe);return[np.array(top),kn,hk2,an,an+l[3]*np.array([np.cos(b),np.sin(b)])]
cl01=lambda v:np.clip(v,0,1)
def rot(p,c,a):p=np.subtract(p,c);ca,sa=np.cos(R(a)),np.sin(R(a));return np.array(c)+np.array([p[0]*ca-p[1]*sa,p[0]*sa+p[1]*ca])
def step(p,duty,s,lift,early=.42):
    """where the foot is in the round p: x (-1 ahead .. 1 behind)*s, height, and how far through the swing"""
    p%=1
    if p<duty:return (2*p/duty-1)*s,0.,0.,p/duty
    q=(p-duty)/(1-duty);e=q*q*(3-2*q);e=.35*q+.65*e;h=np.sin(np.pi*q**(.86))**1.15;return (1-2*e)*s,h*lift,np.sin(np.pi*q**early if q>0 else 0),None if False else -q
G=GY+0
class Gait:
    def __init__(s,B,**k):s.B=B;s.__dict__.update(k)
    def at(s,u):
        """u: 0..1 round of the gait -> picture"""
        B,o=s.B,s.body(u);legs={}
        mv=o['mv'];
        for q in('nf','ff','nh','fh'):
            f=q[1]=='f';c=s.fore if f else s.hind;x,h,sw,ph=step(u+s.ph[q],c['duty'],c['s'],c['lift'],c.get('early',.6));top=mv('fore' if f else 'hind',B.J[q][0]);top=top+np.array([x*c.get('slide',.1),0])
            ax=B.J[q][0][0]+c['x'][q[0]]+x;g=c['g'][q[0]]
            k=x/c['s'];phi=c['phi'][0]*(1-k)/2+c['phi'][1]*(1+k)/2+c['bend']*sw;toe=c['droop']*sw+(c.get('push',28)*max(0,ph*6-5) if ph is not None and ph>0 else 0)
            if ph is not None and ph>0:h=max(0,ph*6-5)*c.get('heel',5)
            legs[q]=B.leg(q,top,(ax,g-h),phi,toe)
        return B.frame({b:tuple(mv(o['part'][b],p) if not callable(o['part'][b]) else o['part'][b](p) for p in B.body[b]) for b in B.names},legs)
def headswap(a,b,box,x0,x1,y1):
    """the head of drawing b on the body of drawing a (the neck fur hides the seam)"""
    A,B_=full(a),full(b).copy();dx,dy,v=torso(cv2.resize(B_,(W,H)),cv2.resize(A,(W,H)),box,20,20);B_=cv2.warpAffine(B_,np.float32([[1,0,-dx*2],[0,1,-dy*2]]),(2*W,2*H))
    yy,xx=np.mgrid[0:2*H,0:2*W]/2.;m=cl01((x1-xx-(yy-200)*.25)/(x1-x0))*cl01((y1-yy)/8);so=nd.binary_dilation(nd.binary_opening(B_[...,3]>.95,iterations=2),iterations=3);B_[(xx<114)&(yy>206)&(yy<262)&~so]=0;return A*(1-m[...,None].astype(np.float32))+B_*m[...,None].astype(np.float32)
WJ=dict(nf=[(222,225),(230,268),(227,312),(227,337),(207,347)],ff=[(190,235),(176,272),(138,313),(122,331),(106,339)],nh=[(320,215),(320,270),(352,296),(361,333),(346,342)],fh=[(296,225),(274,278),(289,306),(271,331),(251,338)])
WB=dict(head=((112,215),(160,185)),neck=((165,195),(212,205)),breast=((150,232),(168,262)),chest=((205,265),(235,190)),back=((240,205),(290,205)),belly=((235,262),(285,250)),rump=((300,205),(335,222)),tail=((345,235),(368,262)),tip=((370,264),(402,280)))
WA=(WJ,WB,dict(nf=276,ff=276,nh=281,fh=270),[(90,240),(140,250),(160,264),(185,277),(212,279),(244,275),(262,266),(270,259),(285,254),(298,257),(304,262),(330,268)],
  dict(nf=(13,10,14),ff=(22,13,12),nh=(17,11,13),fh=(24,12,12)))
WOLF=Beast('wo_walk6',*WA);WOLFR=Beast(headswap('wo_walk6','wo_walk1',(165,175,215,215),148,172,262),*WA)
def wbody(a):
    """a(u) -> bob, pitch (degrees, nose down +), flex (back arched +), nod, tail, sway"""
    def f(u):
        b,pi,fl,no,ta,ti=a(u);C=(262,212)
        def mv(part,p):
            p=np.array(p,float)
            if part=='head':p=rot(p,(190,205),no)
            if part in('tail','tip'):
                if part=='tip':p=rot(p,(369,263),ti)
                p=rot(p,(338,222),ta)
            if part in('head','neck','fore','chest'):p=rot(p,C,-fl)
            if part in('hind','rump','tail','tip'):p=rot(p,C,fl)
            return rot(p,C,-pi)+(0,b)
        return dict(mv=mv,part=dict(head='head',neck='neck',breast='chest',chest='chest',back='back',belly='back',rump='rump',tail='tail',tip='tip'))
    return f
TAU=2*np.pi;sn=lambda u:np.sin(TAU*u)
wwalk=Gait(WOLF,ph=dict(nh=0,nf=.75,fh=.5,ff=.25),fore=dict(duty=.62,s=33,lift=17,phi=(-14,16),bend=62,droop=55,x=dict(n=2,f=14),g=dict(n=338,f=331),slide=.22),
  hind=dict(duty=.62,s=33,lift=12,phi=(-30,14),bend=26,droop=40,x=dict(n=22,f=8),g=dict(n=333,f=329),slide=.08),
  body=wbody(lambda u:(1.6*sn(2*u+.1),.7*sn(2*u+.35),.6*sn(2*u),1.8*sn(2*u+.3),2.5*sn(u+.1),5*sn(u-.05))))
wrun=Gait(WOLFR,ph=dict(nh=0,fh=.10,nf=.50,ff=.60),fore=dict(duty=.27,s=62,lift=34,phi=(-34,34),bend=78,droop=60,x=dict(n=-4,f=6),g=dict(n=338,f=332),slide=.2,heel=10,push=40),
  hind=dict(duty=.27,s=64,lift=26,phi=(-50,44),bend=22,droop=45,x=dict(n=14,f=6),g=dict(n=334,f=330),slide=.12,heel=12,push=40),
  body=wbody(lambda u:(-9*np.sin(TAU*(u-.16))-5,6.5*np.sin(TAU*(u-.42)),7.5*np.cos(TAU*(u-.06)),-5*np.sin(TAU*(u-.38)),-20+9*sn(u-.2),-8+12*sn(u-.32))))
SJ=dict(nf=[(245,225),(254,268),(257,304),(262,335),(262,346)],ff=[(222,230),(216,274),(206,300),(194,330),(190,341)],nh=[(318,218),(322,258),(349,279),(360,318),(364,330)],fh=[(305,225),(304,272),(312,287),(296,320),(290,331)])
SB=dict(horns=((215,105),(200,170)),head=((172,212),(205,185)),neck=((200,205),(232,215)),breast=((190,232),(212,262)),chest=((228,262),(245,212)),back=((262,214),(300,206)),belly=((262,268),(300,250)),rump=((312,205),(334,222)))
STAG=Beast('st_walk4',SJ,SB,dict(nf=280,ff=276,nh=272,fh=268),[(100,262),(195,255),(207,266),(222,275),(245,277),(262,274),(280,272),(292,265),(300,260),(308,258),(314,262),(330,270)],dict(nf=(12,8,10),ff=(14,8,10),nh=(14,9,10),fh=(14,9,10)))
def sbody(a):
    def f(u):
        b,pi,fl,no=a(u);C=(275,222)
        def mv(part,p):
            p=np.array(p,float)
            if part=='head':p=rot(p,(214,212),no)
            if part in('head','fore','chest'):p=rot(p,C,-fl)
            if part in('neck',):p=rot(rot(p,(225,215),no*.5),C,-fl)
            if part in('hind','rump'):p=rot(p,C,fl)
            return rot(p,C,-pi)+(0,b)
        return dict(mv=mv,part=dict(horns='head',head='head',neck='neck',breast='chest',chest='chest',back='back',belly='back',rump='rump'))
    return f
swalk=Gait(STAG,ph=dict(nh=0,nf=.75,fh=.5,ff=.25),fore=dict(duty=.62,s=30,lift=17,phi=(-22,20),bend=70,droop=48,x=dict(n=7,f=12),g=dict(n=335,f=330),slide=.2),
  hind=dict(duty=.62,s=30,lift=13,phi=(-34,4),bend=22,droop=35,x=dict(n=16,f=4),g=dict(n=325,f=321),slide=.08),
  body=sbody(lambda u:(1.4*sn(2*u+.1),.6*sn(2*u+.35),.4*sn(2*u),1.8*sn(2*u+.3))))
srun=Gait(STAG,ph=dict(nh=0,fh=.08,nf=.48,ff=.57),fore=dict(duty=.25,s=54,lift=36,phi=(-34,34),bend=82,droop=50,x=dict(n=0,f=6),g=dict(n=335,f=330),slide=.2,heel=9,push=40),
  hind=dict(duty=.25,s=54,lift=28,phi=(-46,30),bend=24,droop=40,x=dict(n=12,f=4),g=dict(n=325,f=321),slide=.12,heel=10,push=40),
  body=sbody(lambda u:(-9*np.sin(TAU*(u-.16))-6,6*np.sin(TAU*(u-.42)),4.5*np.cos(TAU*(u-.06)),-4*np.sin(TAU*(u-.38)))))
if __name__=='__main__' and len(sys.argv)>2:
    r=[]
    for b in(WOLF,WOLFR,STAG):
        for f in(b.rest,b.S['fh'].im,b.S['nh'].im,b.S['nf'].im):q=f[360:720,160:860];r.append(q[...,:3]+(1-q[...,3:])*np.float32([.9,.2,.9]))
    cv2.imwrite(M+'/r.png',(np.vstack([np.hstack(r[i:i+4]) for i in(0,4,8)])[...,::-1]*255).astype(np.uint8));sys.exit()
if __name__=='__main__':
    n=8;L=[wwalk.at(i/n) for i in range(n)]+[wrun.at(i/n) for i in range(n)]+[swalk.at(i/n) for i in range(n)]+[srun.at(i/n) for i in range(n)];show(L,M+'/p.png',4)
