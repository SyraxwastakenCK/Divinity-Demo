"""Cuts a person drawn as one picture into parts that move: legs (thigh, shin), trunk, head, arms (upper, lower), what the
hands hold. What lay behind an arm is filled from its surroundings. python3 -I cut.py joints.txt pictures/ out/ [names]"""
import sys,re,json,os
import numpy as np,cv2
from PIL import Image
src,pic,out=sys.argv[1:4];only=set(sys.argv[4:]);root=os.path.dirname(os.path.abspath(__file__))+'/../../'
RIG=json.loads(re.search(r'PEOPLE_RIG=(\{.*?\});',open(root+'src/content/people_rig.js').read()).group(1))
CAPE=re.compile(r'(^| )C( |$)')
P=lambda s:[[float(v) for v in q.split(',')] for q in s.split()]
def line(m,a,b,r,v=255):
    cv2.line(m,(int(round(a[0]*8)),int(round(a[1]*8))),(int(round(b[0]*8)),int(round(b[1]*8))),v,max(1,int(round(r*2))),cv2.LINE_8,3)
def caps(sh,segs,grow=0):
    m=np.zeros(sh,np.uint8)
    for x0,y0,x1,y1,r in segs:
        line(m,(x0,y0),(x1,y1),max(.5,r+grow))
        for x,y in((x0,y0),(x1,y1)):cv2.circle(m,(int(round(x)),int(round(y))),max(1,int(round(r+grow))),255,-1)
    return m
def grab(rgb,a,sure,prob,no):
    m=np.full(a.shape,cv2.GC_BGD,np.uint8);m[prob>0]=cv2.GC_PR_FGD;m[sure>0]=cv2.GC_FGD;ring=(prob>0)&(caps0:=cv2.erode(prob,np.ones((5,5),np.uint8))==0)&(sure==0);m[ring]=cv2.GC_PR_BGD
    m[a<40]=cv2.GC_BGD;m[(no>0)]=cv2.GC_BGD
    if (m==1).sum()+(m==3).sum()<12:return np.zeros_like(a)
    try:cv2.grabCut(rgb,m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    except cv2.error:return ((sure>0)&(a>40)).astype(np.uint8)*255
    r=((m==1)|(m==3)).astype(np.uint8)
    r=cv2.morphologyEx(r,cv2.MORPH_OPEN,np.ones((2,2),np.uint8))|((sure>0)&(a>40)&(no==0)).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(r,8);keep=np.zeros_like(r)
    for i in range(1,n):
        if ((l==i)&(sure>0)).any():keep[l==i]=1
    k=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8));return (k&(a>40)&(no==0)).astype(np.uint8)*255
def near_(c,ok):
    # every pixel without a colour of its own takes that of the nearest one that has
    if not ok.any():return c
    _,lab=cv2.distanceTransformWithLabels((~ok).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);v=np.zeros((lab.max()+1,3),np.uint8);v[lab[ok]]=c[ok];return np.where(ok[...,None],c,v[lab]).astype(np.uint8)
def fill(rgb,hole,r=4,ok=None):
    if ok is not None:rgb=near_(rgb,ok)
    return cv2.inpaint(rgb,(hole>0).astype(np.uint8)*255,r,cv2.INPAINT_TELEA)
DBG=0
def stringline(rgb,a,q):
    # the string runs from tip to tip, but a pixel or six beside where the tips were measured: the line that is darkest (or lightest) against what lies on both sides of it
    p0=np.array(q[0][:2]);p1=np.array(q[-1][2:4]);lum=cv2.GaussianBlur(rgb.max(2).astype(np.float32),(0,0),.6);h,w=lum.shape;best=(0,[*p0,*p1,.6]);t=np.linspace(.08,.92,90)[:,None];L=np.hypot(*(p1-p0));n=np.array([-(p1-p0)[1],(p1-p0)[0]])/L
    at=lambda P:(lum[P[:,1].round().astype(int).clip(0,h-1),P[:,0].round().astype(int).clip(0,w-1)],a[P[:,1].round().astype(int).clip(0,h-1),P[:,0].round().astype(int).clip(0,w-1)]>200)
    for i in np.arange(-7,7.1,.5):
        for j in np.arange(-7,7.1,.5):
            P=p0+n*i+(p1-p0+n*(j-i))*t;c,o=at(P);u,o1=at(P+n*3.2);d,o2=at(P-n*3.2);ok=o&o1&o2
            if ok.sum()<14:continue
            v=max(np.clip(np.minimum(u,d)-c,-20,40)[ok].mean(),np.clip(c-np.maximum(u,d),-20,40)[ok].mean())
            if v>best[0]:best=(v,[*(p0+n*i),*(p1+n*j),1.5])
    if DBG:print('string',best)
    return best[1] if best[0]>3.9 else [*p0,*p1,.6]
def bowstave(rgb,a,it,m,q):
    # the stave alone, without scraps of cloth, and whole: where the hand or an arm covers it, it goes on as it does beside
    h,w=a.shape;Y,X=np.mgrid[0:h,0:w].astype(np.float32);D=np.full((h,w),1e9,np.float32);S=np.zeros((h,w),np.float32);Q=np.zeros((h,w),np.float32);o=0
    for x0,y0,x1,y1,r in q:
        l=np.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/l,(y1-y0)/l;t=((X-x0)*ux+(Y-y0)*uy);tc=t.clip(0,l);d=np.hypot(X-x0-ux*tc,Y-y0-uy*tc);n=d<D;D[n]=d[n];S[n]=(o+tc)[n];Q[n]=(-(X-x0)*uy+(Y-y0)*ux)[n];o+=l
    n=int(o)+1;c=rgb.astype(np.float32);near=cv2.dilate(m,np.ones((7,7),np.uint8))>0;wood=(it>0)&(a>200)&~near&(D<7)&(c[...,2]>c[...,1]*1.14)&(rgb.max(2)>55);si=S.astype(int).clip(0,n-1);cen=np.full(n,np.nan);th=np.full(n,np.nan)
    for i in range(n):
        v=Q[wood&(np.abs(si-i)<=1)]
        if len(v)>=5:cen[i]=np.median(v);th[i]=min(3.4,(np.percentile(v,92)-np.percentile(v,8))/2+.6)
    ok=~np.isnan(cen)
    if ok.sum()<n*.35:return None
    ii=np.arange(n);tm=float(np.median(th[ok]));bad=ok&(np.abs(th-tm)>1.1);good=ok&~bad;f=np.interp(ii,ii[good],cen[good]);k=np.pad(f,3,'edge');f=np.array([np.median(k[i:i+7]) for i in range(n)]);f=cv2.GaussianBlur(np.pad(f,8,'edge')[None].astype(np.float32),(0,0),2.2)[0,8:-8];t=np.minimum(np.interp(ii,ii[good],th[good]),tm+.5)
    e=np.abs(Q-f[si]);full=np.zeros((h,w),np.uint8);seen=(it>0)&(a>40)&~near;tips=(S<9)|(S>n-10);inn=(D<8)&(e<=t[si]+1.1);full[seen&((inn)|(tips&(D<6)))]=255;hid=inn&~seen&~tips&(D<8)
    src=seen&inn&(a>200);sy,sx=np.where(src);ss=S[src];sq=(Q-f[si])[src];cc=rgb.copy();yy,xx=np.where(hid)
    for y,x in zip(yy,xx):
        v=Q[y,x]-f[si[y,x]];j=int(np.argmin(np.abs(ss-S[y,x])*.3+np.abs(sq-v)*4));cc[y,x]=rgb[sy[j],sx[j]];full[y,x]=255 if e[y,x]<=t[si[y,x]]+.6 else 130
    return cc,full
def soft(m,k=3):return cv2.GaussianBlur(m,(k,k),0)
DATA={}
# white paper left between arms, shafts and legs when the pictures were cut out: every patch, but for these (their number, counted as below), which are cloth, fur or shine
KEEP={k:(None if v=='*' else [int(q) for q in v.split(',')]) for k,v in (w.split(':') for w in 'bishop_m:* abbess_f:* knight_m:0,3,4,5 knight2_m:* darkknight_m:0 knight3_m:0,1 scribe_m:0,1,2 priest_m:0,1 soldier_m:0,2,4 princess_f:2 royalguard_m:0 priestess2_f:0,1 nun_f:* tribe_bear_m:* tribe_chief_m:* tribe_shaman_f:0 tribe_frost_f:0,1 tribe_stag_m:* tribe_scout_m:0 sergeant_m:0 swordsman2_m:1,2'.split())}
def paper(I,name):
    a=I[...,3];c=I[...,:3].astype(int);lo=c.min(2);sp=c.max(2)-lo;k,l,st,_=cv2.connectedComponentsWithStats(((lo>222)&(sp<16)&(a>60)).astype(np.uint8),8);j=-1;kp=KEEP.get(name,[])
    if kp is None or name.startswith('desert_'):return
    for i in range(1,k):
        if st[i,4]>=9 and st[i,1]>45:
            j+=1
            if j in kp:continue
            m=(l==i).astype(np.uint8)
            for _ in range(3):m=(cv2.dilate(m,np.ones((3,3),np.uint8))>0)&((lo>176)&(sp<34)|(a<60));m=m.astype(np.uint8)
            I[...,3][m>0]=0
WHITE=('priest_m','nun_f','priestess_f','priestess2_f','bishop_m','templar_m','tribe_frost_f','maid_f','baker_m','villager_f','peasant_f','trader_f','lady2_f','queen2_f','king_m','king2_m','scholar_m','abbess_f','lord_m','duchess_f','lady_f','tribe_sun_f','tribe_chief_m')
for ln in open(src):
    ln=ln.rstrip('\n')
    if not ln or ln[0]=='#':continue
    f=(ln+'||||||||').split('|');name,kind=f[0],f[1]
    if only and name not in only:continue
    im=Image.open(f'{pic}/{name}.img').convert('RGBA');I=np.array(im);paper(I,name);h,w=I.shape[:2];fl=f[7]+' '+f[8]
    N=P(f[2])[0];gap=None
    if ',g' in f[4]:
        a_=f[4].split();a_[0],g=a_[0].split(',g.');gap=[float('.'+g.split(',')[0]),float(g.split(',')[1])];q_=[float(v) for v in a_[0].split(',')];in_=(q_[4]+3)/np.hypot(q_[2]-q_[0],q_[3]-q_[1]);g0=gap;gap=[gap[0]+in_*.6,gap[1]-in_*.9];f[4]=' '.join(a_)
    A=P(f[3]);IA=P(f[4]);B=P(f[5]);IB=P(f[6]);L=re.search(r'L=([\d,]+)',fl);R=[int(v) for v in L[1].split(',')] if L else list(RIG[name]);main='B' if re.search(r'(^| )B( |$)',fl) else None
    if re.search(r'(^| )M( |$)',fl):
        I=I[:,::-1].copy();mx=lambda p:[w-1-p[0],p[1]];A,B=[mx(p) for p in B],[mx(p) for p in A];fs=lambda q:[w-1-q[0],q[1],w-1-q[2],q[3],q[4]];IA,IB=[fs(q) for q in IB],[fs(q) for q in IA];N=mx(N)
        if R[0]==1:_,hm,sx,xl,xr,f0,f1=R;R=[1,hm,w-1-sx,w-1-xr,w-1-xl,f1,f0]
    a=I[...,3].copy();rgb=I[...,:3][...,::-1].copy();rgb[a<8]=(128,128,128)
    # a white rim left by the paper, and the paper's shadow between the shoes
    if name=='knight_m':   # a bright spot of the armour was taken for paper when the picture was cut out
        fl0=cv2.copyMakeBorder((a>40).astype(np.uint8),1,1,1,1,cv2.BORDER_CONSTANT);cv2.floodFill(fl0,None,(0,0),1);hl=(fl0[1:-1,1:-1]==0);n,l,st,_=cv2.connectedComponentsWithStats(hl.astype(np.uint8),8)
        for i in range(1,n):
            if st[i,4]<160 and st[i,1]>170:rgb=fill(rgb,(l==i),3,(a>200)&(l!=i));a[l==i]=255
    if name not in WHITE and 'knight' not in name:
        for _ in range(3):
            ed=cv2.dilate((a<40).astype(np.uint8),np.ones((3,3),np.uint8))>0;f=ed&(a>=40)&(rgb.min(2)>212)&(rgb.max(2).astype(int)-rgb.min(2)<22);f[:35]=False;a[f]=0
    q=re.search(r'(?:^| )W=([\d,]+)',fl)   # a white glow round a stone: light, not paint
    if q:
        x0,y0,x1,y1=[int(v) for v in q[1].split(',')];b_=np.zeros((h,w),bool);b_[y0:y1,x0:x1]=True;wh=((rgb.min(2)>188)&(a>8)|(a<8)).astype(np.uint8);n,l,_,_c=cv2.connectedComponentsWithStats(wh,8);out0=np.unique(l[(a<8)&(l>0)]);g_=b_&(a>=8)&np.isin(l,out0);a[g_]=(a[g_]*np.clip((255-rgb.min(2)[g_].astype(float))/110.,0,.6)).astype(np.uint8);rgb[g_]=np.clip(rgb[g_].astype(int)-np.array([10,40,55]),0,255)
    c=((np.arange(h)[:,None]>h*.84)&(a>8)&(rgb.min(2)>168)&(rgb.max(2).astype(int)-rgb.min(2)<20)).astype(np.uint8);n,l,st,_=cv2.connectedComponentsWithStats(c,8);out_=(a<40)
    for i in range(1,n):
        m=(l==i).astype(np.uint8);rg=(cv2.dilate(m,np.ones((3,3),np.uint8))>0)&(m==0)
        if st[i,4]>5 and st[i,3]<11 and out_[rg].mean()>.45:a[m>0]=0
    low=(np.arange(h)[:,None]>h*.88)&(a<215)&(rgb.min(2)>150);a[low]=0
    # things held first, then the arms round them
    none=np.zeros((h,w),np.uint8);hand=lambda X:caps((h,w),[[X[2][0],X[2][1],X[2][0],X[2][1],6]]) if X else none
    def item(IT,X):
        if not IT:return none
        big=max(q[4] for q in IT)>=24;c=caps((h,w),IT,1.6 if not big else 2);sure=caps((h,w),[q[:4]+[max(.5,q[4]*.55)] for q in IT])
        body=caps((h,w),[[N[0],N[1]-24,N[0],N[1]-12,15]])
        no=((hand(X)>0)|((hand(B if X is A else A)>0)&(kind in('two','xbow'))))&(not big)|((body>0) if gap and IT is IA else False)
        if gap and IT is IA:
            x0,y0,x1,y1,r=IT[0];g=caps((h,w),[[x0+(x1-x0)*gap[0],y0+(y1-y0)*gap[0],x0+(x1-x0)*gap[1],y0+(y1-y0)*gap[1],r+3]]);no=no|(g>0);
            u=grab(rgb,a,sure&~(no.astype(np.uint8)*255),c,no.astype(np.uint8)*255);k_=caps((h,w),[[x0,y0,x0+(x1-x0)*g0[0],y0+(y1-y0)*g0[0],r+.8],[x0+(x1-x0)*min(1,g0[1]+.02),y0+(y1-y0)*min(1,g0[1]+.02),x1,y1,r+.6]]);k_[(hand(X)>0)|(a<20)]=0;u[k_>0]=255;return u
        return grab(rgb,a,sure&~(no.astype(np.uint8)*255),c,no.astype(np.uint8)*255)
    mA=item(IA,A);mB=item(IB,B);mB[mA>0]=0
    SL=[[float(v) for v in q.split(',')] for q in (re.search(r'(?:^| )Z=([\d,;.]+)',fl) or ['',''])[1].split(';') if q];mine=lambda q,X:min(np.hypot(q[0]-p[0],q[1]-p[1]) for p in X) if X else 1e9   # a wide sleeve, surely the arm's
    def arm(X,no):
        if not X:return none
        u,e,hh=X;sf=1.9 if kind=='draw' else 1;sure=caps((h,w),[[*u,*e,5.6 if sf==1 else 3.4*sf],[*e,*hh,4.4 if sf==1 else 3.2*sf],[*hh,*hh,4.5*sf]]);sure=sure|(caps((h,w),[q for q in SL if mine(q,X)<=mine(q,B if X is A else A)]) if SL else none);prob=caps((h,w),[[*u,*e,11],[*e,*hh,9.5],[*hh,*hh,9]]);return grab(rgb,a,sure&~no,prob,no)
    aA=arm(A,cv2.bitwise_or(mA,mB));aB=arm(B,cv2.bitwise_or(cv2.bitwise_or(mB,mA),aA))
    # what hangs at the belt stays with the trunk
    H=[[float(v) for v in q.split(',')] for q in (re.search(r'H=([\d,;.]+)',fl) or ['',''])[1].split(';') if q];keepH=grab(rgb,a,caps((h,w),[q[:4]+[max(.5,q[4]*.6)] for q in H]),caps((h,w),H,1.5),((mA|mB|aA|aB)>0).astype(np.uint8)*255) if H else none
    string=none
    if kind=='bow':
        q=(IB or IA);l0_=stringline(rgb,a,q);string=((caps((h,w),[l0_])>0)&((mA|mB|aA|aB)==0)).astype(np.uint8)*255
    E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
    gone=(mA|mB|aA|aB)>0;rest=np.where(gone,0,a).astype(np.uint8);solid=(rest>40).astype(np.uint8)
    # thin leavings along what was taken away go with it, not with the body
    op=cv2.dilate(cv2.morphologyEx(solid,cv2.MORPH_OPEN,E(3)),E(2));n,l,st,_=cv2.connectedComponentsWithStats(op,8)
    if n>1:
        for i in range(1,n):
                if st[i,4]<(400 if i!=1+int(np.argmax(st[1:,4])) and (cv2.dilate((l==i).astype(np.uint8),E(3))[gone]).any() else 90) and st[i,1]+st[i,3]<h-14:op[l==i]=0
    thin=((a>8)&~gone&(op==0)&(keepH==0));n,l,st,_=cv2.connectedComponentsWithStats(thin.astype(np.uint8),8);g5=cv2.dilate(gone.astype(np.uint8),E(5))>0;ok=np.zeros(n,bool);ok[np.unique(l[g5&thin])]=True;ok[0]=False
    left=(thin&(g5|(ok[l]&(st[l,4]<260)))&(cv2.dilate(gone.astype(np.uint8),E(14))>0));ds=[cv2.distanceTransform((m==0).astype(np.uint8),cv2.DIST_L2,5) if m.any() else np.full((h,w),1e6,np.float32) for m in(mA,mB,aA,aB)];w_=np.argmin(np.stack(ds),0)
    for i,m in enumerate((mA,mB,aA,aB)):
        if m.any():m[left&(w_==i)]=255
    gone=(mA|mB|aA|aB)>0;n,l,st,ce=cv2.connectedComponentsWithStats(((a>40)&~gone).astype(np.uint8),8)
    if n>2 and gone.any():
        big=1+int(np.argmax(st[1:,4]));ds=[cv2.distanceTransform((m==0).astype(np.uint8),cv2.DIST_L2,5) if m.any() else np.full((h,w),1e6,np.float32) for m in(mA,mB,aA,aB)]
        hull=cv2.morphologyEx(cv2.copyMakeBorder((l==big).astype(np.uint8),40,40,40,40,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,E(16))[40:-40,40:-40]
        for i in range(1,n):
            if hull[l==i].mean()>.6 and st[i,4]>25 and (abs(ce[i][0]-N[0])<30 or st[i,3]>60):continue
            if i!=big and not (keepH[l==i]>0).any() and st[i,4]<420 and st[i,1]+st[i,3]<h-16:
                c=l==i;q=[d[c].min() for d in ds];k=int(np.argmin(q))
                if q[k]<14:(mA,mB,aA,aB)[k][c]=255
    # leavings that touch nothing any more are dust
    gone=((mA|mB|aA|aB)>0)|(string>0);rest=np.where(gone,0,a).astype(np.uint8);solid=(rest>40).astype(np.uint8);n,l,st,_=cv2.connectedComponentsWithStats(solid,8)
    for i in range(1,n):
        if st[i,4]<40:rest[l==i]=0
    solid=(rest>40).astype(np.uint8);pd=lambda m:cv2.copyMakeBorder(m,40,40,40,40,cv2.BORDER_CONSTANT)
    cl=cv2.morphologyEx(pd(solid),cv2.MORPH_CLOSE,E(12))[40:-40,40:-40];near=cv2.dilate(solid,E(2));fl_=pd(solid).copy();ff=np.zeros((fl_.shape[0]+2,fl_.shape[1]+2),np.uint8);cv2.floodFill(fl_,ff,(0,0),1);inside=(ff[1:-1,1:-1]==0)[40:-40,40:-40]&(solid==0)
    hole=gone&((cl>0)|(near>0)|inside)
    for q in (re.search(r'F=([\d,;.]+)',fl) or ['',''])[1].split(';'):   # certainly body behind what was taken away
        if q:hole=hole|(gone&(caps((h,w),[[float(v) for v in q.split(',')]])>0))
    # only clean colour is spread into the holes: not the outline of what was there
    dirty=cv2.dilate(gone.astype(np.uint8),E(2))>0;lum=rgb.max(2);med=cv2.medianBlur(np.where(rest>200,lum,0).astype(np.uint8),15);srcok=(rest>200)&~dirty&((lum>med*.66)|(med==0));need=((~srcok)&(hole|(cv2.dilate(solid,E(3))>0))).astype(np.uint8);tmp=np.where(srcok[...,None],rgb,128).astype(np.uint8)
    body=fill(tmp,need,3,srcok);use=(rest>40)&~hole;body[use]=rgb[use];ba=np.where(hole,255,rest).astype(np.uint8)
    for q in (re.search(r'C=([-\d,;.]+)',fl) or ['',''])[1].split(';'):   # clone: a covered place is painted from its clean twin: x0,y0,x1,y1,dx,dy or with the axis of a mirror in place of dx (7th = 1)
        if q:
            v=[float(e) for e in q.split(',')];yy,xx=np.mgrid[int(v[1]):int(v[3]),int(v[0]):int(v[2])];sx_=(2*v[4]-xx if len(v)>6 else xx+v[4]).astype(int).clip(0,w-1);sy_=(yy+v[5]).astype(int).clip(0,h-1);cov=cv2.dilate(gone.astype(np.uint8),E(3))[yy,xx]>0;good=cov&~dirty[sy_,sx_]&(rest[sy_,sx_]>30)
            body[yy[good],xx[good]]=rgb[sy_[good],sx_[good]];ba[yy[good],xx[good]]=rest[sy_[good],sx_[good]];hole[yy[good],xx[good]]=False;emp=cov&~dirty[sy_,sx_]&(rest[sy_,sx_]<=30);ba[yy[emp],xx[emp]]=0
    zone=cv2.dilate(hole.astype(np.uint8),E(2))>0;sm=np.clip((cv2.GaussianBlur((ba>40).astype(np.float32),(0,0),1.6)-.5)*3.5+.5,0,1)*255;ba=np.where(zone&(cv2.dilate((ba>40).astype(np.uint8),E(1))>0),sm,ba).astype(np.uint8)
    dt=cv2.distanceTransform(cv2.copyMakeBorder((ba>110).astype(np.uint8),1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[1:-1,1:-1];rim=zone&(dt<2.2)&(ba>0);body=np.where(rim[...,None],body*(.32+.25*np.clip(dt,0,2.2)[...,None]),body).astype(np.uint8)
    parts={}
    def put(k,c,m,pad=2):
        n_,l_,s_,_c=cv2.connectedComponentsWithStats((m>24).astype(np.uint8),8)   # dust
        if n_>2:
            m=m.copy();big_=s_[1:,4].max()
            for i_ in range(1,n_):
                if s_[i_,4]<(min(90,big_*.1) if k[-1]=='i' else min(26,big_*.2)):m[cv2.dilate((l_==i_).astype(np.uint8),np.ones((3,3),np.uint8))>0]=0
        ys,xs=np.where(m>6)
        if len(ys)<8:return
        y0,y1,x0,x1=max(0,ys.min()-pad),min(m.shape[0],ys.max()+1+pad),max(0,xs.min()-pad),min(m.shape[1],xs.max()+1+pad)
        parts[k]=(np.dstack([c[y0:y1,x0:x1,::-1],m[y0:y1,x0:x1]]),x0,y0)
    # head
    ny=int(N[1]);ramp=np.clip((ny+5-np.arange(h))/5.,0,1)[:,None];hm=(ba*ramp).astype(np.uint8);hm[:, :max(0,int(N[0]-46))]=0;hm[:,int(N[0]+46):]=0;hm[ny+5:]=0
    put('h',body,hm)
    top=np.clip((np.arange(h)-(ny-7))/5.,0,1)[:,None];side=np.ones((h,w));side[:ny+5,max(0,int(N[0]-46)):int(N[0]+46)]=0;tk=(ba*np.maximum(top,side)).astype(np.uint8)
    if R[0]==1:
        _,hem,sx,xl,xr,f0,f1=R;low=np.zeros((h,w),bool);low[hem:,max(0,xl):min(w,xr)]=True;low[(max(f0,f1)-24 if not name.startswith('king') else h):,max(0,xl-12):xr+12]=True;low&=keepH==0
        if CAPE.search(fl):
            # a cape hangs behind the legs: a part of its own, whole behind them
            q=np.zeros((h,w),np.uint8);q[hem-4:]=ba[hem-4:];q[low]=0;q[hem-4:hem]=ba[hem-4:hem];lo=0
            for yy_ in range(hem,min(f0,f1)-16):
                xs=np.where(q[yy_]>120)[0]
                if len(xs) and xs.min()<xl+3 and xs.max()>xr-4:q[yy_,xs.min():xs.max()+1]=255
            cc=fill(np.where((q>0)[...,None]&~low[...,None],body,128).astype(np.uint8),((q>0)&low).astype(np.uint8),3,(q>200)&~low&(rest>200)&~dirty);in_=(q>0)&low;cc=np.where(in_[...,None],cv2.blur(np.where((q>0)[...,None],cc,near_(cc,(q>200)&~in_)),(5,5))*.55,cc).astype(np.uint8);ys_=np.where(in_.any(1))[0]
            if len(ys_):q=np.where(in_,(q*np.clip((ys_.max()+1-np.arange(h))/6.,0,1)[:,None]).astype(np.uint8),q).astype(np.uint8)
            tk[hem:]=0;put('c',cc,q)
        legs=np.where(low,ba,0).astype(np.uint8);t=np.where(low,0,tk).astype(np.uint8);put('t',body,t)
        for k,x0,x1,fy in(('l',max(0,xl),sx,f0),('r',sx,min(w,xr),f1)):
            m=np.zeros((h,w),np.uint8);m[:,x0:x1]=legs[:,x0:x1]
            if k=='l':m[max(f0,f1)-26:,max(0,x0-12):x0]=legs[max(f0,f1)-26:,max(0,x0-12):x0]
            else:m[max(f0,f1)-26:,x1:x1+12]=legs[max(f0,f1)-26:,x1:x1+12]
            c=body.copy();up=16
            for j in range(1,up+1):
                if hem-j>=0 and hem+j<h:c[hem-j]=body[hem+min(j,5)];m[hem-j,x0:x1]=m[hem+min(j,5),x0:x1]
            # the biggest piece only
            n,l,st,_=cv2.connectedComponentsWithStats((m>40).astype(np.uint8),8)
            if n>2:b=1+int(np.argmax(st[1:,4]));m[(l!=b)&(l>0)]=0
            kn=int(hem+(fy-hem)*.46);yy=np.arange(h)[:,None]
            put(k+'1',c,(m*np.clip((kn+6-yy)/4.,0,1)).astype(np.uint8));put(k+'2',c,(m*np.clip((yy-(kn-6))/4.,0,1)).astype(np.uint8))
            ys,xs=np.where(m[hem:hem+6]>40);ax=float(xs.mean()) if len(xs) else (x0+x1)/2;ys,xs=np.where(m[max(hem,fy-24):fy-10]>40);bx=float(xs.mean()) if len(xs) else ax
            ys,xs=np.where(m[kn-2:kn+3]>40);kx=float(xs.mean()) if len(xs) else ax
            parts[k]=[round(ax,1),hem-3,round(kx,1),kn,round(bx,1),fy-9]
    else:
        # a robe: what shows under it are the shoes
        fy=R[2];rob=body.copy();dark=0
        cut=fy-13
        # where the skirt ends and only ankles are left: the ankles belong to the feet, not to the skirt
        wd=(ba>40).sum(1).astype(float);lo=max(0,cut-32);big=np.median(wd[max(0,lo-12):lo+1]) if lo else 0
        if big>18:
            hem=[y for y in range(lo,min(h,cut+4)) if wd[y]<big*.62]
            if hem:cut=min(cut,hem[0]-2)
        else:hem=[]
        gown=not hem and big>18 and np.median(wd[max(0,fy-9):fy-3])>big*.8
        if gown:cut=h
        t=tk.copy();put('t',body,np.where(np.arange(h)[:,None]<cut+3,t,0).astype(np.uint8))
        xs=np.where((ba[cut+2:]>40).any(0))[0]
        if len(xs) and not gown:
            mid=int((xs.min()+xs.max())//2);col=(ba[cut+4:fy-1]>40).sum(0).astype(float);z=col[max(0,mid-14):mid+15];
            if len(z):mid=max(0,mid-14)+int(np.argmin(z+np.abs(np.arange(len(z))-14)*.05))
            m=np.where(np.arange(h)[:,None]>=cut-5,ba,0).astype(np.uint8)
            if hem and cut==hem[0]-2:   # above the ankle only what is as wide as the ankle, so that no strip of the skirt goes with the foot
                e=hem[0]+4;an=(ba[e:e+3]>120).all(0);m[:e]=np.where(an[None,:],np.where(np.arange(h)[:e,None]>=cut-5,255,0),0).astype(np.uint8);src=body.copy();src[:e]=src[e][None]
            else:src=body
            for k,x0,x1 in(('l',0,mid),('r',mid,w)):
                q=np.zeros((h,w),np.uint8);q[:,x0:x1]=m[:,x0:x1];put(k+'2',src,q)
    def armparts(k,X,m,it,IT):
        if X:
            u,e,hh=[np.array(p) for p in X];yy,xx=np.mgrid[0:h,0:w];d=(e-u)/max(1,np.hypot(*(e-u)));g=(hh-e)/max(1,np.hypot(*(hh-e)));n_=d+g;n_=n_/max(.01,np.hypot(*n_));s=(xx-e[0])*n_[0]+(yy-e[1])*n_[1]
            ma=soft(m)&np.where(m>0,255,0).astype(np.uint8);al=np.minimum(ma,a)
            cc=near_(rgb,(m>0)&(a>200))
            put(k+'1',cc,(al*np.clip((5-s)/3.,0,1)).astype(np.uint8));put(k+'2',cc,(al*np.clip((s+5)/3.,0,1)).astype(np.uint8))
        if IT:
            full=it.copy()
            # the hidden part of a shaft: under the hand and behind the head it goes on
            cc=rgb.copy();full=np.where((it>0)&(a>40),255,0).astype(np.uint8)
            if max(q[4] for q in IT)<24:
                for x0,y0,x1,y1,r in IT:
                    ln_=np.hypot(x1-x0,y1-y0)
                    if ln_<14 or r>9:continue
                    sh_=caps((h,w),[[x0,y0,x1,y1,max(1.3,r-.6)]]);seen=(it>0)&(sh_>0)&(a>200)&(cv2.dilate(m,np.ones((5,5),np.uint8))==0);own=caps((h,w),[[*u,*e,9],[*e,*hh,9],[*hh,*hh,8]]) if X else none
                    O=B if X is A else A
                    if kind in('two','xbow') and O:own=own|caps((h,w),[[*O[1],*O[2],9],[*O[2],*O[2],9]])
                    if gap and IT is IA:
                        g=[x0+(x1-x0)*gap[0],y0+(y1-y0)*gap[0],x0+(x1-x0)*gap[1],y0+(y1-y0)*gap[1],r+3];own=own|caps((h,w),[g])
                    hid=(sh_>0)&(it==0)&(own>0)
                    if gap and IT is IA:
                        Y,X_=np.mgrid[0:h,0:w];tt=((X_-x0)*(x1-x0)+(Y-y0)*(y1-y0))/ln_**2;seen=seen&(tt<min(gap[0],.13))&(tt>.03)
                    if not hid.any() or seen.sum()<20:continue
                    D=np.array([x1-x0,y1-y0])/ln_;yy,xx=np.where(hid);ty=(xx-x0)*D[0]+(yy-y0)*D[1];q=-(xx-x0)*D[1]+(yy-y0)*D[0];sy,sx_=np.where(seen);ts=(sx_-x0)*D[0]+(sy-y0)*D[1];qs=-(sx_-x0)*D[1]+(sy-y0)*D[0]
                    for i in np.where((ty>=max(-1,ts.min()-1))&(ty<=(ln_ if gap and IT is IA else min(ln_+1,ts.max()+1))))[0]:
                        j=int(np.argmin(np.abs(ts-ty[i])*.35+np.abs(qs-q[i])*4));cc[yy[i],xx[i]]=rgb[sy[j],sx_[j]];full[yy[i],xx[i]]=255
            st_=re.search(r'(^| )V( |$)',fl);bs=bowstave(rgb,a,it,m if kind=='bow' else cv2.max(aA,aB),IT if kind=='bow' else IT[:1]) if kind=='bow' or st_ else None
            if bs:
                if kind=='bow':cc,full=bs
                else:   # a straight shaft held in both hands: what is fixed to its ends stays as it is
                    keep=(it>0)&(caps((h,w),IT[1:],1.6)>0) if len(IT)>1 else np.zeros((h,w),bool);cc=np.where((bs[1]>0)[...,None]&~keep[...,None],bs[0],rgb).astype(np.uint8);full=np.where(keep,255,bs[1]).astype(np.uint8)
                it=full
            br=re.search(r'(?:^| )J=([\d,;.]+)',fl)
            if br and IT is IB:
                g=[float(v) for v in br[1].split(',')];gm=(caps((h,w),[g])>0)&~((it>0)&(a>120));full=np.where(gm,255,full).astype(np.uint8);it=np.where(gm,255,it).astype(np.uint8);cc=near_(cc,(full>0)&~gm&(a>200))
            al=np.where((it>0)&(full==0)|(it>0)&(a<255)&(not bs)&(full==0),a,full);it_=full;cc=near_(cc,(full>0)&((a>200)|(it==0)));put(k+'i',cc,al.astype(np.uint8))
    armparts('a',A,aA,mA,IA);armparts('b',B,aB,mB,IB)
    # one sheet
    P_={k:v for k,v in parts.items() if isinstance(v,tuple)};o=sorted(P_,key=lambda k:-P_[k][0].shape[0]);W=max(150,max(v[0].shape[1] for v in P_.values())+4);W=int(np.ceil(max(W,np.sqrt(sum(v[0].shape[0]*v[0].shape[1] for v in P_.values())*1.25))/4)*4);x=y=rowh=0;pos={}
    for k in o:
        q=P_[k][0]
        if x+q.shape[1]+3>W:x=0;y+=rowh+3;rowh=0
        pos[k]=[x,y,q.shape[1],q.shape[0],P_[k][1],P_[k][2]];x+=q.shape[1]+3;rowh=max(rowh,q.shape[0])
    W=(W+7)//8*8;H=(y+rowh+7)//8*8;sheet=np.zeros((H,W,4),np.uint8)
    for k in o:q=P_[k][0];sheet[pos[k][1]:pos[k][1]+q.shape[0],pos[k][0]:pos[k][0]+q.shape[1]]=q
    Image.fromarray(sheet).save(f'{out}/{name}.webp',quality=90,method=6,exact=False)
    r1=lambda X:[round(float(v),1) for p in X for v in p];d=dict(k=kind,w=w,h=h,n=[round(N[0],1),N[1]],p={k:[int(v) for v in q] for k,q in pos.items()})
    if A:d['a']=r1(A)
    if B:d['b']=r1(B)
    for k in 'lr':
        if k in parts and isinstance(parts[k],list):d[k]=parts[k]
    if R[0]==1:d['g']=R[1]
    else:d['s']=[R[1],R[2]]
    m_='b' if (main=='B' or not IA and IB) else 'a'
    if re.search(r'(^| )M( |$)',fl) and main is None:m_='a' if IA else 'b' if IB else 'a'
    if kind in('bow',):m_='b' if IB else 'a'
    d['m']=m_;IT=IA if m_=='a' else IB
    if IT:
        d['i']=[round(float(v),1) for v in IT[0][:4]] if kind!='bow' else [round(float(v),1) for v in (*IT[0][:2],*IT[-1][2:4])]
        # which way the business end points: 0 down, 90 ahead, 180 up
        first=kind in('thrust','pole','staff','two','throw')
        if ' T1' in fl:first=True
        if ' T2' in fl:first=False
        x0,y0,x1,y1=d['i'];d['t']=round(float(np.degrees(np.arctan2(-(x0-x1),y0-y1) if first else np.arctan2(-(x1-x0),y1-y0))),1)
        if first:d['i']=[x1,y1,x0,y0]
    if IB and max(q[4] for q in IB)>=22 and kind in('slash','thrust','throw'):d['sh']='b'
    if m_=='b' and IA and max(q[4] for q in IA)>=22 and kind in('slash','thrust','throw'):d['sh']='a'
    if re.search(r'(^| )M( |$)',fl):d['M']=1
    q=re.search(r'S=([\d.,]+)',fl)
    if q:d['o']=[float(v) for v in q[1].split(',')]
    DATA[name]=d
json.dump(DATA,open(f'{out}/'+os.environ.get('RIGOUT','rig.json'),'w'),separators=(',',':'));print(len(DATA),sum(os.path.getsize(f'{out}/{k}.webp') for k in DATA)//1024,'KB')
