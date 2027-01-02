"""Pictures between two drawn poses: the joints (joints.py) go over as a skeleton does, every bone turning about its joint (so a roll is a roll and a blow an arc),
   standing feet stay on the ground, and the drawing is bent along (moving least squares, rigid). The nearer drawing is always the one that is shown."""
import cv2,numpy as np
# child: parent
TREE=[(2,3),(1,2),(0,1),(4,2),(5,4),(6,5),(7,2),(8,7),(9,8),(10,3),(11,10),(12,3),(13,12)]
BONES=[(0,1),(1,2),(2,3),(2,4),(4,5),(5,6),(2,7),(7,8),(8,9),(3,10),(10,11),(3,12),(12,13),(14,15)]
def spread(p):
    o=[]
    for a,b in BONES:
        if b<len(p):o+=[p[a]*(1-t)+p[b]*t for t in((0,.34,.67,1) if a!=14 else (0,.2,.4,.6,.8,1))]
    d=p[0]-p[1];e=np.float32([-d[1],d[0]])*.4;m=(p[0]+p[1])/2
    return np.float32(o+[m+e,m-e,p[1]+e*.8,p[1]-e*.8,p[0]+e*.7,p[0]-e*.7])
def warp(p,q,H,W,a=1.25,st=3):
    """where each point of the new picture comes from, when the points p have moved to q"""
    yy,xx=np.mgrid[0:H+st:st,0:W+st:st].astype(np.float32);v=np.stack([xx.ravel(),yy.ravel()],1);p=spread(p);q=spread(q)
    d=((v[:,None]-q[None])**2).sum(2)+4;w=1/d**a;w/=w.sum(1,keepdims=True);qs=w@q;ps=w@p;qh=q[None]-qs[:,None];ph=p[None]-ps[:,None]
    c=(w*(qh*ph).sum(2)).sum(1);s=(w*(qh[...,0]*ph[...,1]-qh[...,1]*ph[...,0])).sum(1);n=np.sqrt(c*c+s*s)+1e-6;c/=n;s/=n;r=v-qs;x=ps[:,0]+r[:,0]*c-r[:,1]*s;y=ps[:,1]+r[:,0]*s+r[:,1]*c
    g=lambda u:cv2.resize(u.reshape(xx.shape).astype(np.float32),(xx.shape[1]*st,xx.shape[0]*st),interpolation=cv2.INTER_LINEAR)
    X,Y=g(x),g(y);h=(st-1)/2;M=np.float32([[1,0,-h],[0,1,-h]]);return [cv2.warpAffine(u,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for u in(X,Y)]
def bend(f,p,q,a=1.25):return cv2.remap(f,*warp(p[:14],q[:14],*f.shape[:2],a),cv2.INTER_LINEAR)
def holds(P):return [h for h in(6,9) if np.hypot(*(P[h]-_on(P,h)))<17]
def parts(f,P,kind,held=None):
    """the drawing without its weapon (what it hid painted in), the weapon by itself, and the hands that lie on it"""
    H,W=f.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(np.float32);d=P[15]-P[14];L=np.hypot(*d);d=d/L;s=(xx-P[14][0])*d[0]+(yy-P[14][1])*d[1];n=np.abs(-(xx-P[14][0])*d[1]+(yy-P[14][1])*d[0]);al=f[...,3]
    el=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));solid=cv2.morphologyEx((al>.5).astype(np.uint8),cv2.MORPH_OPEN,el(9 if kind=='blade' else 6));solid=cv2.dilate(solid,el(1))>0
    hs=holds(P) if held is None else held;at=[float((P[h]-P[14])@d) for h in hs] or [0];far=max(at) if max(at)-min(at)<35 else min(at);rgb=f[...,:3]/np.maximum(f[...,3:],.03);v=rgb.max(2);sat=(v-rgb.min(2))/np.maximum(v,.05)
    if kind=='blade':
        m=(n<24)&(s>far+5)&(s<L+50)&(al>.02)&~solid;st=(n<11)&(s>far+6)&(s<L+5)&(v>.42)&(sat<.24);st=cv2.morphologyEx(st.astype(np.uint8),cv2.MORPH_OPEN,el(1));st=cv2.dilate(st,el(2))>0;m|=st&(n<13)
        m|=(s>-4)&(s<far+14)&(n<5.5)|(s>far+4)&(s<far+17)&(n<9.5)&(s>0)
    else:m=(n<4.6)&(s>-4)&(s<L+4)|(s>L-95)&(s<L+9)&(n<26)&~solid|(s>L-60)&(s<L+5)&(n<13)|(s<16)&(s>-7)&(n<6.5)|(s>L-100)&(s<L-35)&(n<21)&(rgb[...,2]>.2)&(rgb[...,2]>1.9*rgb[...,1])&(rgb[...,2]>1.9*rgb[...,0])
    m&=al>.02;q,l,z,_=cv2.connectedComponentsWithStats(m.astype(np.uint8));
    if q>1:
        for i in range(1,q):
            if z[i,4]<30 or kind=='blade' and not ((l==i)&(s<L-4)).any():m[l==i]=False
    M=cv2.GaussianBlur(m.astype(np.float32),(0,0),.5)[...,None];hand=np.zeros((H,W),np.float32)
    for h in hs:hand=np.maximum(hand,np.clip((10.5-np.hypot(xx-P[h][0],yy-P[h][1]))/1.6,0,1))
    hand=hand[...,None];wp=f*M;hd=f*hand;hole=cv2.dilate(m.astype(np.uint8),el(1))>0;big=cv2.morphologyEx(cv2.morphologyEx((solid&~hole).astype(np.uint8),cv2.MORPH_OPEN,el(3)),cv2.MORPH_CLOSE,el(11 if kind=='blade' else 8))>0
    # what lay under it: the cloth and armour on both sides go on, mirrored at the edge
    sg=-(xx-P[14][0])*d[1]+(yy-P[14][1])*d[0];hm=hole.astype(np.float32);b=f*(1-M);acc=np.zeros((H,W,4),np.float32);wt=np.zeros((H,W,1),np.float32);ok0=(solid&~cv2.dilate(hm.astype(np.uint8),el(1)).astype(bool)).astype(np.float32)
    for w in(7,11,15):
        for z in(1,-1):
            t=z*2*(w-z*sg);X=np.float32(xx-d[1]*t);Y=np.float32(yy+d[0]*t);ok=cv2.remap(ok0,X,Y,cv2.INTER_LINEAR);ok=np.where((ok>.95)&(z*sg<w),1,0)*np.exp(-np.abs(t)/9);acc+=cv2.remap(f,X,Y,cv2.INTER_LINEAR)*ok[...,None];wt+=ok[...,None]
    u=(rgb.clip(0,1)*255).astype(np.uint8);u=cv2.inpaint(u,hole.astype(np.uint8),4,cv2.INPAINT_TELEA).astype(np.float32)/255;u=np.dstack([u,np.ones((H,W),np.float32)]);u=np.where(wt>1e-4,acc/np.maximum(wt,1e-5),u);k=hole&solid&big;g=cv2.GaussianBlur(k.astype(np.float32),(0,0),.8)[...,None]*k[...,None];g=np.where(k[...,None],np.maximum(g,M),0);b=b*(1-g)+u*g;return crumbs(b),wp,hd
def crumbs(f,part=.03):
    q,l,z,_=cv2.connectedComponentsWithStats((f[...,3]>.05).astype(np.uint8))
    if q<3:return f
    k=np.zeros(q,bool);k[1:]=z[1:,4]>=z[1:,4].max()*part;return f*k[l][...,None]
def noarc(f,P):
    """without the light that a drawn blow leaves behind it"""
    al=f[...,3];rgb=f[...,:3]/np.maximum(f[...,3:],.03);v=rgb.max(2);sat=(v-rgb.min(2))/np.maximum(v,.05);H,W=al.shape;yy,xx=np.mgrid[0:H,0:W].astype(np.float32);m=(al>.03)&(al<.9)&(v>.55)&(sat<.22)
    if len(P)==16:d=P[15]-P[14];L=np.hypot(*d);d=d/L;n=np.abs(-(xx-P[14][0])*d[1]+(yy-P[14][1])*d[0]);s_=(xx-P[14][0])*d[0]+(yy-P[14][1])*d[1];m&=~((n<11)&(s_<L+4)&(s_>0))
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8));n_=int(m.sum())
    if n_<160:return f,0
    m=cv2.dilate(m,np.ones((5,5),np.uint8))>0;m&=(al<.97)|(v>.75)&(sat<.15);g=f.copy();g[m]=0;q,l,z,_=cv2.connectedComponentsWithStats((g[...,3]>.05).astype(np.uint8));big=z[1:,4].max()
    for i in range(1,q):
        if z[i,4]<big*.02:g[l==i]=0
    return g,n_
def rigid(f,a,b):
    """f with the line a moved onto the line b"""
    u,v=a[1]-a[0],b[1]-b[0];k=float(np.clip(np.hypot(*v)/np.hypot(*u),.86,1.14));t=wrap(ang(v)-ang(u));c,s=np.cos(t)*k,np.sin(t)*k;M=np.float32([[c,-s,b[0][0]-c*a[0][0]+s*a[0][1]],[s,c,b[0][1]-s*a[0][0]-c*a[0][1]]]);return cv2.warpAffine(f,M,(f.shape[1],f.shape[0]),flags=cv2.INTER_LINEAR)
ang=lambda v:np.arctan2(v[1],v[0])
wrap=lambda a:(a+np.pi)%(2*np.pi)-np.pi
def pose(A,B,t,roll=None,swing=0,limb=None):
    """the joints at the moment t (0..1). roll: how far the whole body turns on the way, in degrees (clockwise +), when it goes over on the ground or in the air; swing: +1 or -1,
       the way a weapon goes round when it is not the short one"""
    n=min(len(A),len(B));o=np.zeros((n,2),np.float32);limb=t if limb is None else limb;ta,tb=ang(A[2]-A[3]),ang(B[2]-B[3]);T=np.deg2rad(roll) if roll is not None else wrap(tb-ta);o[3]=A[3]*(1-t)+B[3]*t
    for c,p in TREE:
        u,v=A[c]-A[p],B[c]-B[p];d=T if c==2 else T+wrap(ang(v)-ang(u)-T)
        if abs(d-T)>np.pi*.8:d=wrap(ang(v)-ang(u))
        a=ang(u)+T*t+(d-T)*limb;l=np.hypot(*u)*(1-limb)+np.hypot(*v)*limb;o[c]=o[p]+l*np.float32([np.cos(a),np.sin(a)])
    for k,f in((10,11),(12,13)):   # a foot that hardly goes anywhere stands still
        w=np.clip((95-np.hypot(*(A[f]-B[f])))/45,0,1)*(roll is None);e=(A[f]*(1-t)+B[f]*t-o[f])*w;o[f]+=e;o[k]+=e*.55
    if n==16:
        # the weapon is held where the hand is
        ga=min((np.hypot(*(A[h]-_on(A,h))),h) for h in(6,9));gb=min((np.hypot(*(B[h]-_on(B,h))),h) for h in(6,9));u,v=A[15]-A[14],B[15]-B[14];d=wrap(ang(v)-ang(u))
        if swing and d*swing<0:d+=2*np.pi*swing
        a=ang(u)+d*t;e=np.float32([np.cos(a),np.sin(a)]);L=np.hypot(*u)*(1-t)+np.hypot(*v)*t;g=[]
        for P,h in((A,ga[1]),(B,gb[1])):w=P[15]-P[14];l=np.hypot(*w);w=w/l;q=P[h]-P[14];g.append((h,float(q@w),float(q@np.float32([-w[1],w[0]]))))
        H=o[g[0][0]]*(1-t)+o[g[1][0]]*t;x=g[0][1]*(1-t)+g[1][1]*t;y=g[0][2]*(1-t)+g[1][2]*t;o[14]=H-e*x-np.float32([-e[1],e[0]])*y;o[15]=o[14]+e*L
        # both hands on the shaft: the other one goes with it
        for h in(6,9):
            if np.hypot(*(A[h]-_on(A,h)))<16 and np.hypot(*(B[h]-_on(B,h)))<16 and h!=g[0][0]:
                k=lambda P:float((P[h]-P[14])@(P[15]-P[14])/np.hypot(*(P[15]-P[14])));z=o[14]+e*(k(A)*(1-t)+k(B)*t);dl=z-o[h];o[h]+=dl;o[h-1]+=dl*.5
    return o
def _on(P,h):d=P[15]-P[14];s=np.clip((P[h]-P[14])@d/(d@d),0,1);return P[14]+d*s
def along(P,Q):
    """P's weapon goes along with the hand that holds it, when the other pose has none"""
    if len(P)==16 and len(Q)==14:return P[:14],P[14:]
    return P,None
def go(f,P,m,a=1.25,kind='blade',held=None,cache=None):
    """the drawing f (joints P) in the posture m; its weapon keeps its shape"""
    X,Y=warp(P[:14],m[:14],*f.shape[:2],a);re=lambda g:cv2.remap(g,X,Y,cv2.INTER_LINEAR)
    if len(P)<16 or kind=='none':return re(f)
    k=(id(f),kind);c=cache if cache is not None else {};q=c.get(k) or c.setdefault(k,parts(f,P,kind,held));b,w,h=(re(q[0]),rigid(q[1],P[14:],m[14:]),re(q[2]));o=w+b*(1-w[...,3:]);return h+o*(1-h[...,3:])
def torn(X,Y,al):
    """how many points of the figure are folded or pulled out of shape by the bending"""
    xy,xx=np.gradient(X);yy,yx=np.gradient(Y);det=xx*yy-xy*yx;q=xx**2+xy**2+yx**2+yy**2;big=np.sqrt(np.maximum(q/2+np.sqrt(np.maximum(q*q/4-det*det,0)),0));return int(((cv2.remap(al,X,Y,cv2.INTER_LINEAR)>.3)&((det<.4)|(big>1.75)|(det>2.6))).sum())
def between(A,B,pa,pb,T,turn=.5,roll=None,swing=0,a=1.25,kind='blade',near=.72,most=70,cache=None):
    """near: the drawing is bent only so much of the way (the limbs less still, if they would be torn), the weapon goes all of it"""
    o=[];n=min(len(pa),len(pb))
    for t in T:
        f,P=(A,pa) if t<turn else (B,pb);g=1 if roll is not None else near;u=t*g if t<turn else 1-(1-t)*g
        for k in(near,near*.7,near*.45,near*.25,near*.1,0):
            m=pose(pa[:n],pb[:n],u,roll,swing,t*k if t<turn else 1-(1-t)*k)
            if torn(*warp(P[:14],m[:14],*f.shape[:2],a),f[...,3])<=most:break
        if n==16:
            M=pose(pa,pb,t,roll,swing);h=(holds(P) or [6])[0];e=(M[15]-M[14])/max(1,np.hypot(*(M[15]-M[14])));x=float((M[h]-M[14])@e);y=float((M[h]-M[14])@np.float32([-e[1],e[0]]));m[14]=m[h]-e*x-np.float32([-e[1],e[0]])*y;m[15]=m[14]+(M[15]-M[14])
        if len(P)>len(m):   # the other has no weapon: this one moves with the hand
            h=min((6,9),key=lambda h:np.hypot(*(P[h]-_on(P,h))));r=wrap(ang(m[h]-m[h-1])-ang(P[h]-P[h-1]));c,s=np.cos(r),np.sin(r);R_=np.float32([[c,-s],[s,c]]);by=np.hypot(*(P[h]-_on(P,h)))<30
            m=np.vstack([m,np.float32([m[h]+R_@(P[i]-P[h]) if by else P[i]+(m[3]-P[3]) for i in(14,15)])])
        o.append(go(f,P,m,a,kind,None,cache))
    return o
def recoil(P,deg=-13,down=5,back=-5):
    """struck: the upper body and the head go back, the knees give way"""
    m=P.copy();r=np.deg2rad(deg);rot=lambda p,c,t:c+np.float32([[np.cos(t),-np.sin(t)],[np.sin(t),np.cos(t)]])@(p-c);w=P[3]
    for i in(2,1,0,4,5,6,7,8,9)+((14,15) if len(P)>14 else ()):m[i]=rot(P[i],w,r)
    for i in(1,0):m[i]=rot(m[i],m[2],r*.7)
    for i in range(len(P)):
        if i not in(11,13):m[i]=m[i]+np.float32([back,down])*(.5 if i in(10,12) else 1)
    return m.astype(np.float32)
