"""All movements of the six pirates -> parts/<who>.pkl (join.py writes the assets file).   export.py capf|capm|crem|cref|stro|whip [movement ...]
   A drawing is named by its place on the sheet; ~5 is the fifth one mirrored, so that everybody looks to the right."""
from gait import *
import poses,pickle,io,base64
from poses import loop,breathe,crop
from PIL import Image
CW,CH=704,384;AX,AY=290,312
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.12,.88);TX=(.08,.92);W0=2688
WHO_=[None]
FL={0,1,2,24,25,26,27,28}   # these sheets look to the left
B={1:.98,2:.98,5:.98,6:.98,9:.98,10:.98}
SL=dict(capf=1.16,capm=1.08,cref=1.08,stro=1.06,pdf=1.08,pdh=1.06)
_f={}
def fig(n,i):
    k=(n,i)
    if k in _f:return _f[k]
    m=i<0;g,b=sc.cut(n)[~i if m else i]
    if m!=(n in FL):g=g[:,::-1].copy();b=(W0-b[0]-b[2],b[1],b[2],b[3])
    _f[k]=(g,b);return g,b
def ground(n,i):
    g,b=fig(n,i);x,y,w,h=b;a=g[y:y+h,x:x+w,3]>.9;return y+np.where(a.sum(1)>5)[0].max()+1
def feet(n,i):
    g,b=fig(n,i);y1=ground(n,i);u=np.unique(np.where(g[y1-int(b[3]*.05)-3:y1-2,:,3]>.9)[1]);d=np.where(np.diff(u)>26)[0];return u,d,y1
def stance(n,i):
    u,d,y1=feet(n,i)
    if not len(d):return u.mean(),y1
    j=d[np.argmax(np.diff(u)[d])];return (u[:j+1].mean()+u[j+1:].mean())/2,y1
def rear(n,i,to):
    u,d,y1=feet(n,i);r=u[:d[0]+1] if len(d) else u;return r.mean()+to/scale(n),y1
def scale(n):return SC[WHO_[0]]*B.get(n,1)
def place(n,i,ax,ay,m=1):
    g,b=fig(n,i);k=scale(n)*m;g=cv2.GaussianBlur(g,(0,0),.36/k) if k<.9 else g;return cv2.warpAffine(g,np.float32([[k,0,AX-ax*k],[0,k,AY-ay*k]]),(CW,CH),flags=cv2.INTER_LINEAR)
def row(n,idx,mode='stance',to=0,m=1,low=0):
    F=[]
    for j,i in enumerate(idx):
        g,b=fig(n,i)
        if mode=='stance':ax,ay=stance(n,i)
        elif mode=='rear':ax,ay=rear(n,i,to)
        else:ax,ay=b[0]+b[2]*(mode[j] if isinstance(mode,(list,tuple)) else mode),b[1]+b[3]
        lo=low[j] if isinstance(low,(list,tuple)) else low;F.append(place(n,i,ax,ay-lo/scale(n),m))
    return F
def level(F,box):
    """what sits stays where it sits: all drawings are laid on the first by what lies in the box"""
    return [F[0]]+[poses.lay(F[0],f,box,24)[0] for f in F[1:]]
def seq(L,at,hold):
    a=at+[len(L)];o=[]
    for i,h in enumerate(hold):o+=[at[i]]*h+(list(range(at[i]+1,a[i+1])) if i<len(at) else [])
    return [int(v) for v in o]
HEAD={};HP={}
def head(f,near=None):
    """the head (72 x 60 pixels round it) of the man standing: found again in every other pose"""
    w=WHO_[0]
    if w not in HEAD:
        q=row(*STAND[w])[0].copy()
        if w=='pdt':q[:,:AX-22]=0      # the club over his shoulder is not his head
        y0=np.where((q[...,3]>.9).sum(1)>14)[0].min();r=q[y0+16:y0+52,:,3]>.9;cx=int(np.mean(np.where(r)[1]));HEAD[w]=(q[y0:y0+52,cx-26:cx+26].copy(),)
    T=HEAD[w][0];M=cv2.matchTemplate(np.float32(f[:AY-60,:,:]),np.float32(T),cv2.TM_CCORR_NORMED,mask=np.float32(np.repeat((T[...,3:]>.5),4,2)));M=np.where(np.isfinite(M)&(M<=1.001),M,-1);
    if near is not None:Y,X=np.mgrid[0:M.shape[0],0:M.shape[1]];M=M-.0022*np.hypot(X+26-near[0],(Y+26-near[1])*1.3)
    _,v,_,(x,y)=cv2.minMaxLoc(M);return np.float32([x+26,y+26]),v
def bridge(A,B,ts):
    """between two far poses: the body leans over whole (never transparent), what jumps (arm, blade) leaves a trail"""
    a,va=head(A,HP.get(id(A),(AX+24,AY-165)));b,vb=head(B,a);HP[id(B)]=b;d=b-a;yy,xx=np.mgrid[0:CH,0:CW].astype(np.float32);O=[]
    def w(f,h,k):
        u=np.clip((AY-yy)/max(60,AY-h[1]),0,1.15);u=u*u*(3-2*np.clip(u,0,1));return cv2.remap(f,xx-d[0]*k*u,yy-d[1]*k*u,cv2.INTER_LINEAR)
    for t in ts:
        e=t*t*(3-2*t);p,q=w(A,a,e),w(B,b,e-1);m=p if t<.5 else q;r=np.minimum(p[...,3:],q[...,3:]);r=cv2.GaussianBlur(cv2.erode(r,np.ones((3,3))),(0,0),1.2)[...,None]*r if r.ndim==3 else r;r=np.clip(r*1.3,0,1);bl=p*(1-t)**1.6+q*t**1.6 if False else p*np.clip(1.4-2*t,0,1)+q*np.clip(2*t-.6,0,1);O.append(np.clip(m*r+bl*(1-r),0,1))
    return O,(va,vb,d)
def mkb(F,ts,tag,hold,fps,**k):
    """a blow: ts[j] the moments between drawing j and the next"""
    L=[];at=[];n=len(F)
    for j,f in enumerate(F):
        at.append(len(L));L.append(f);q,i=bridge(f,F[(j+1)%n],ts);L+=q;print('   ',tag,j,[round(float(v),2) for v in (i[0],i[1],*i[2])])
    return L,AX,AY,dict(fps=fps,o=seq(L,at,hold),**k)
STAND=dict(capf=(0,[0]),capm=(4,[2]),crem=(8,[1]),cref=(12,[1]),stro=(16,[0]),whip=(20,[1]),pdf=(25,[0]),pdm=(30,[1]),pdh=(34,[1]),pdk=(38,[1]),pdt=(42,[1]))
B3=(.25,.5,.75)
def mk(F,mid,tag,hold,fps,once=False,**k):
    L,at=loop({i:f for i,f in enumerate(F)},list(range(len(F))),mid if not once else mid+[None],WHO_[0]+tag,not once);o=dict(fps=fps,o=seq(L,at,hold),**k)
    if once:o['once']=1
    return L,AX,AY,o
def live(F,tag,top,bot,fps=6,rounds=2,amp=1.5,between=T4,nod=0):
    """each drawing breathes for a while before it goes over into the next"""
    P=[];o=[];n=4;L=[]
    for j,f in enumerate(F):
        b=breathe(f,n,top,bot,amp,.012,nod);bi=[]
        for a in range(n):
            bi.append(len(L));L.append(b[a]);q=poses.rife(b[a],b[(a+1)%n],[.5],'%d%s%s%d_%d'%(os.getpid(),WHO_[0],tag,j,a));bi.append(len(L));L+=q
        o+=bi*rounds+[bi[0]]
        if len(F)>1:
            q=poses.rife(f,F[(j+1)%len(F)],list(between),'%d%s%sx%d'%(os.getpid(),WHO_[0],tag,j));o+=list(range(len(L),len(L)+len(q)));L+=q
    return L,AX,AY,dict(fps=fps,o=[int(v) for v in o])
def hurt(f):
    """a blow against him: the body gives way backwards and comes up again (the feet stay)"""
    yy,xx=np.mgrid[0:CH,0:CW].astype(np.float32);t=np.clip((AY-yy)/200.,0,1.2);L=[]
    for a,d in((0,0),(9,1),(19,4),(23,6),(20,6),(14,4),(8,2),(3,1)):
        s=a*t**1.35;L.append(cv2.remap(f,xx+s,yy-d*t-(.6*d)*np.clip(1-abs(t-.35)*3,0,1),cv2.INTER_LINEAR))
    return L,AX,AY,dict(fps=16,o=list(range(8)))
def die(f,n=13):
    """he falls: the knees give, then he goes over backwards and lies still"""
    L=[];yy,xx=np.mgrid[0:CH,0:CW].astype(np.float32)
    for i in range(n):
        u=i/(n-1);kn=np.sin(np.pi*min(1,u*1.5))*.13;w=np.clip((u-.16)/.7,0,1);an=-R(86)*w**2.1;bounce=np.sin(np.pi*np.clip((u-.86)/.14,0,1))*R(4);an+=bounce
        # the drawing is squeezed a little at the knees, then turned about the heels
        c,s=np.cos(an),np.sin(an);px,py=AX-14,AY-6-8*w;dx,dy=xx-px,yy-py-8*w;X=dx*c+dy*s;Y=-dx*s+dy*c;Y=Y/(1-kn);L.append(cv2.remap(f,(px+X+np.clip(-Y/200,0,1)*kn*60).astype(np.float32),(py+Y).astype(np.float32),cv2.INTER_LINEAR))
    return L,AX,AY,dict(fps=13,o=list(range(n)),once=1)
def common(w,stand):
    G={};G['walk']=lambda:gait(w,'walk');G['run']=lambda:gait(w,'run');G['hurt']=lambda:hurt(row(*stand)[0]);G['die']=lambda:die(row(*stand)[0]);return G
ST=(120,240)
def capf():
    G=common('capf',(0,[0]))
    G['idle']=lambda:live(row(0,[0,2]),'i',*ST)
    G['sit']=lambda:live(row(1,[6,7,8],.55),'s',130,250,5)
    G['eat']=lambda:mk(row(2,range(5),.55),[T2,T2,T2,T2,T2],'e',[7,8,9,9,6],8)
    G['sleep']=lambda:live(row(2,[6,7],.5,m=SL['capf']),'z',215,300,5,2,2.)
    G['attack']=lambda:mkb(row(3,range(5),'rear',50),B3,'a',[2,4,2,3,2],24,hit=2)
    G['shoot']=lambda:mk(row(3,[5,6,7,8,~9],'rear',50),[T2,(),T2,T2,T2],'b',[3,5,3,5,2],13,hit=2)
    return G
def capm():
    G=common('capm',(4,[2]))
    G['idle']=lambda:live(row(4,[2,3]),'i',*ST)
    G['sit']=lambda:live(row(5,[5,6,7,8],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(6,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,9,6],8)
    G['sleep']=lambda:live(row(6,[5,8],.5,m=SL['capm']),'z',215,300,5,2,2.)
    G['attack']=lambda:mkb(row(7,range(5),'rear',50),B3,'a',[2,4,2,4,2],24,hit=3)
    G['shoot']=lambda:mk(row(7,range(5,10),'rear',50),[T2,(),T2,T2,T2],'b',[3,5,3,4,3],13,hit=2)
    return G
def crem():
    G=common('crem',(8,[1]))
    G['idle']=lambda:live(row(8,[1,3]),'i',*ST)
    G['sit']=lambda:live(row(9,[5,7],.45),'s',130,250,5)
    G['eat']=lambda:mk(row(10,range(5),.45),[T2,T2,T2,T2,T2],'e',[7,8,9,7,9],8)
    G['sleep']=lambda:live(row(10,[7,9],.45),'z',130,250,5,2,2.2,nod=2)
    G['attack']=lambda:mkb(row(11,range(5),'rear',50),B3,'a',[2,4,2,4,2],24,hit=2)
    G['shoot']=lambda:mk(row(11,range(5,10),'rear',50),[T2,(),T2,T2,T2],'b',[3,5,3,4,3],13,hit=2)
    return G
def cref():
    G=common('cref',(12,[1]))
    G['idle']=lambda:live(row(12,[1,3]),'i',*ST)
    G['sit']=lambda:live(row(14,[0],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(13,range(5,10)),[T2,T2,T2,T2,T2],'e',[7,8,9,7,9],8)
    G['sleep']=lambda:live(row(14,[5,6],.5,m=SL['cref']),'z',215,300,5,2,2.)
    G['attack']=lambda:mkb(row(15,range(5),'rear',50),B3,'a',[2,4,3,3,2],24,hit=2)
    G['attack2']=lambda:mkb(row(15,range(5,10),'rear',50,low=[0,10,30,0,0]),B3,'a2',[2,3,3,4,2],24,hit=3)
    return G
def stro():
    G=common('stro',(16,[0]))
    G['idle']=lambda:live(row(16,[0,2]),'i',*ST)
    G['sit']=lambda:live(row(17,[6,7,8],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(18,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,9,6],8)
    G['sleep']=lambda:live(row(18,[7,9],.5,m=SL['stro']),'z',215,300,5,2,2.)
    G['attack']=lambda:mkb(row(19,range(5),'rear',50),B3,'a',[2,4,3,3,2],23,hit=2)
    G['attack2']=lambda:mkb(row(19,range(5,10),'rear',50),B3,'a2',[2,4,3,2,2],24,hit=2)
    return G
def whip():
    G=common('whip',(20,[1]))
    G['idle']=lambda:live(row(20,[1,3]),'i',*ST)
    G['sit']=lambda:live(row(21,[6,8],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(22,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,9,6],8)
    G['sleep']=lambda:live(row(22,[9],.5),'z',150,250,5,1,2.)
    G['attack']=lambda:mk(row(23,[0,1,3,4,5,6,7,8,9],'rear',50),[T2,TX,TX,T2,TX,T2,TX,T2,TX],'a',[1,2,2,1,1,3,2,2,2],16,hit=5)
    G['drag']=lambda:gait('whip','drag')
    G['haul']=lambda:live(row(24,[5,6,7],'stance'),'h',120,250,6,1,2.,T2)
    return G
# ----- the dark crew -----
def alone(n,i):
    """only the figure and what is close to it in its colours: sparks and little signs under it go"""
    g,b=sc.cut(n)[i];N,q,t,_=cv2.connectedComponentsWithStats((g[...,3]>.25).astype(np.uint8));k=np.zeros(N,bool);k[1:]=t[1:,4]>1500;m=cv2.GaussianBlur(cv2.dilate(k[q].astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32),(0,0),.8)[...,None];sc.cut(n)[i]=(g*m,b)
COL=[642,1082,1521,1962,2403]
def column(n,idx):
    """each drawing stands in the middle of its place on the sheet: a fall goes where it was drawn to go"""
    o=[]
    for i in idx:x=COL[i%5];x=W0-x if n in FL else x;b=fig(n,i)[1];o.append((x-b[0])/b[2])
    return o
def pdf():
    G=common('pdf',(25,[0]))
    G['idle']=lambda:live(row(25,[0,2]),'i',*ST)
    G['guard']=lambda:live(row(25,[5,7]),'g',*ST)
    G['sit']=lambda:live(row(27,[6,8],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(27,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,9,6],8)
    G['sleep']=lambda:live(row(28,[3,4],.5,m=SL['pdf']),'z',215,300,5,2,2.)
    G['attack']=lambda:mkb(row(29,range(5),'rear',50),B3,'a',[2,4,2,3,2],24,hit=2)
    G['attack2']=lambda:mkb(row(29,range(5,10),'rear',50),B3,'a2',[2,3,4,3,2],24,hit=2)
    def die():
        alone(28,9);I=[5,6,7,8,9];return mk(row(28,I,column(28,I)),[(.2,.4,.6,.8),(.25,.5,.75),(.25,.5,.75),(.33,.67)],'d',[1,1,1,1,1],13,once=True)
    G['die']=die
    return G
def pdm():
    G=common('pdm',(30,[1]))
    G['idle']=lambda:live(row(30,[1,3]),'i',*ST)
    G['sit']=lambda:live(row(31,[5,6,9],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(32,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,7,9],8)
    G['sleep']=lambda:live(row(32,[5,6],.5),'z',130,250,5,2,2.2,nod=2)
    G['attack']=lambda:mkb(row(33,range(5),'rear',50),B3,'a',[2,4,3,3,2],24,hit=2)
    G['attack2']=lambda:mkb(row(33,[5,7,8,9],'rear',50),B3,'a2',[3,4,4,2],24,hit=1)
    return G
def pdh():
    G=common('pdh',(34,[1]))
    G['idle']=lambda:live(row(34,[1,3]),'i',*ST)
    G['sit']=lambda:live(row(35,[5,6,8],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(36,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,7,9],8)
    G['sleep']=lambda:live(row(36,[9],.5,m=SL['pdh']),'z',215,300,5,2,2.)
    G['attack']=lambda:mkb(row(37,range(5),'rear',50),B3,'a',[2,3,3,4,3],24,hit=2)
    G['attack2']=lambda:mkb(row(37,range(5,10),'rear',50,low=[0,12,0,0,0]),B3,'a2',[2,2,4,3,2],24,hit=2)
    return G
def pdk():
    G=common('pdk',(38,[1]))
    G['idle']=lambda:live(row(38,[1,3]),'i',*ST)
    G['sit']=lambda:live(row(39,[5,7,8],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(40,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,9,6],8)
    G['sleep']=lambda:live(row(40,[5,6],.5),'z',130,250,5,2,2.2,nod=2)
    G['attack']=lambda:mkb(row(41,range(5),'rear',50),B3,'a',[2,4,3,3,2],24,hit=2)
    G['attack2']=lambda:mkb(row(41,range(5,10),'rear',50),B3,'a2',[2,4,3,3,2],24,hit=2)
    return G
def pdt():
    G=common('pdt',(42,[1]))
    G['idle']=lambda:live(row(42,[1,3]),'i',*ST)
    G['sit']=lambda:live(row(43,[5,7,8],.5),'s',130,250,5)
    G['eat']=lambda:mk(row(44,range(5),.5),[T2,T2,T2,T2,T2],'e',[7,8,9,7,9],8)
    G['sleep']=lambda:live(row(44,[9],.45),'z',150,250,5,1,2.)
    G['attack']=lambda:mkb(row(45,range(5),'rear',50),B3,'a',[3,3,3,3,3],23,hit=2)
    G['attack2']=lambda:mkb(row(45,range(5,10),'rear',50),B3,'a2',[2,4,2,4,3],23,hit=3)
    G['drag']=lambda:gait('pdt','drag')
    G['haul']=lambda:live(row(47,[5,6,7],'stance'),'h',120,250,6,1,2.,T2)
    return G
def pcv():
    """the captive on the ground behind the fat man, from the first drawings of the two rows of sheet 46; the chain to the hand is drawn by the game"""
    import cv2 as cv
    f=cv2.imread(D+'in/46.png',-1).astype(np.float32)/255;F=[];k=.43
    for y0,cy in((590,772),(1228,1409)):
        g=f[y0:y0+215,215:560].copy();e=np.zeros(g.shape[:2],np.uint8);d=0 if y0<900 else -1
        cv2.fillPoly(e,[np.int32([(312,58+d*3),(345,20),(345,120),(326,120),(322,76),(316,68)])],1);g[...,3]=np.where(e>0,0,g[...,3])
        N,q,t,_=cv2.connectedComponentsWithStats((g[...,3]>.43).astype(np.uint8));K=1+np.argmax(t[1:,4]);m=np.clip(2.4-cv2.distanceTransform((q!=K).astype(np.uint8),cv2.DIST_L2,5),0,1);a=np.clip((g[...,3]-.38)/.5,0,1)*m;g=np.dstack([g[...,:3]*a[...,None],a])
        g=cv2.GaussianBlur(g,(0,0),.36/k);ax,ay=300-215,cy-y0;F.append((g,ax+85,ay))
    def at(j,an,dx,dy):
        g,ax,ay=F[j];c,s=np.cos(an)*k,np.sin(an)*k;return cv2.warpAffine(g,np.float32([[c,-s,AX+dx-c*ax+s*ay],[s,c,AY+dy-s*ax-c*ay]]),(CW,CH),flags=cv2.INTER_LINEAR)
    def drag():
        # dragged by jerks: pulled up a little by the collar, down again, and on
        L=[];n=20
        for i in range(n):
            u=i/n;j=np.sin(2*np.pi*u);L.append((at(0,-.022*max(0,j)-.004*np.sin(6*np.pi*u),1.5*j,-.6*max(0,j)),at(1,-.022*max(0,j),1.5*j,-.6*max(0,j)),float(np.clip((max(0,j)-.25)/.5,0,1))))
        return [p*(1-w)+q*w if w in(0,1) else poses.rife(p,q,[w],'cv%d'%i)[0] for i,(p,q,w) in enumerate(L)],AX,AY,dict(fps=11,o=list(range(n)))
    return dict(drag=drag)
def pack(name,k,v):
    L,ax,ay,o=v;L,x,y=crop(L,ax,ay);h,w=L[0].shape[:2];n=len(L);c=max(1,min(n,int(round((n*h/w)**.5))))
    while w*c>2040:c-=1
    r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32)
    for i,f in enumerate(L):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
    a=sh[...,3:].clip(0,1);a[a<.012]=0;rgb=np.where(a>0,sh[...,:3]/np.maximum(a,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=80,alpha_quality=86,method=5)
    A=dict(n=n,c=c,w=w,h=h,ax=round(float(x),1),ay=round(float(y),1));o=dict(o)
    if 'go' in o:o['go']=round(float(o['go']),1)
    if 'hit' in o:o['hit']=int(o['hit'])
    A.update(o);return A,'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(),L
if __name__=='__main__':
    w=sys.argv[1];WHO_[0]=w;G=globals()[w]();P=D+'parts/';os.makedirs(P,exist_ok=True)
    # inside this program the names of the rigs are taken: gait.py keeps its own
    for q in sys.argv[2:] or G:
        A,s,L=pack(w,q,G[q]());pickle.dump((A,s),open(P+w+'_'+q+'.pkl','wb'));sc.view([L[i] for i in np.linspace(0,len(L)-1,min(len(L),10)).astype(int)],P+w+'_'+q+'.png',10,s=.6);print(w,q,A['n'],A['w'],A['h'],len(s)//1024,'KB',flush=True)
