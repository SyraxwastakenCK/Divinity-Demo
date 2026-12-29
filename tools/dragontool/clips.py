from ground import *
import sys
# ---------- the death sheets: larger and redder; brought to the size and colour of the others, turned to the right
SC=.8
DLr={
'die1':[(456,257),(400,215),(330,290),(270,250),(245,270),(305,390),(290,315),(170,395),(165,335),(210,310),(125,230),(110,125),(90,85),(182,70),(32,90),(60,165),(165,150),(185,185),(215,215),(245,165),(245,80),(243,48),(333,20),(465,30),(443,108),(392,172),(322,212),(235,240),(12,20),(95,27),(198,137)],
'die2':[(338,195),(385,240),(340,285),(268,170),(250,210),(280,330),(285,265),(150,308),(160,255),(205,235),(130,170),(95,200),(62,222),(90,133),(28,258),(75,285),(85,120),(185,125),(225,140),(250,100),(205,25),(172,30),(318,35),(412,118),(404,185),(313,152),(268,132),(243,172),(14,62),(118,60),(150,88)],
'die3':[(353,12),(312,70),(355,140),(285,155),(260,165),(232,262),(240,225),(165,262),(200,245),(200,235),(150,240),(95,280),(65,257),(135,203),(15,280),(30,305),(125,190),(180,195),(240,140),(260,195),(225,285),(200,308),(320,292),(412,218),(388,170),(330,168),(282,172),(228,170),(32,178),(75,78),(160,28)],
'die4':[(380,20),(330,50),(392,95),(290,72),(280,95),(368,135),(320,110),(355,125),(310,140),(210,160),(130,175),(85,185),(62,162),(140,115),(15,182),(30,205),(125,110),(185,125),(240,60),(262,140),(190,195),(173,218),(300,222),(418,177),(378,152),(326,142),(290,128),(235,112),(15,130),(72,83),(160,68)],
'die5':[(403,137),(450,85),(390,60),(310,40),(290,75),(390,100),(345,85),(378,92),(315,110),(215,135),(140,145),(95,150),(68,122),(148,75),(17,147),(38,172),(140,85),(200,90),(240,25),(272,108),(210,162),(188,184),(312,188),(435,155),(388,132),(345,115),(302,100),(235,88),(15,102),(70,57),(170,47)],
'crash1':[(478,393),(430,425),(375,370),(310,270),(290,280),(325,380),(325,305),(260,390),(225,330),(240,285),(165,215),(170,110),(185,68),(107,83),(233,55),(225,135),(150,130),(240,185),(285,220),(290,165),(285,85),(290,50),(370,22),(490,25),(465,118),(410,182),(347,213),(275,232),(12,73),(75,80),(60,162)],
'crash2':[(62,12),(110,62),(170,110),(205,160),(180,215),(110,155),(155,175),(120,150),(145,225),(220,320),(260,360),(310,375),(353,367),(335,305),(395,390),(350,437),(295,310),(235,290),(240,225),(180,285),(170,370),(160,393),(75,325),(14,200),(80,207),(130,228),(170,252),(200,255),(405,258),(410,175),(370,68)]}
def fixd(n):
    im=rd(n)
    if n=='crash2':
        for p in([(208,136),(222,146),(232,165),(255,205),(259,216),(250,210),(236,184),(222,170),(210,155)],[(262,170),(296,170),(303,190),(290,193),(284,206),(262,190)],[(314,262),(346,255),(346,302),(318,304)]):im=im*(1-mask(im.shape,p,.6))
    if n=='crash2':  # the smoke drawn over the far wing: back to the colour of the skin
        a=im[...,3:];q=im[...,:3]/np.maximum(a,1e-3);m=mask(im.shape,[(296,192),(316,200),(330,228),(330,262),(305,264),(303,240),(306,226),(296,206)],3);l=q.max(2,keepdims=True);k=np.clip((l-.18)/.12,0,1)*m;c=np.array([.55,.68,.90]);q=q*(1-k)+np.clip(l*1.22,0,.93)*c*k;im=im.copy();im[...,:3]=q*a
    if n in('die3','die4','die5','crash1','crash2'):
        q=un(im)[...,:3].astype(int);low=(im[...,3]<.75)&(q.max(2)-q.min(2)<60);im=im*(1-(low&(q.max(2)>70)).astype(np.float32))[...,None]
    if n!='crash2':im=im[:,::-1].copy()
    h,w=im.shape[:2];return clean(cv2.resize(im,(int(w*SC),int(h*SC)),interpolation=cv2.INTER_AREA))
for n,L in DLr.items():
    w=rd(n).shape[1];L=np.array(L,float)
    if n!='crash2':L[:,0]=w-1-L[:,0]
    FL[n]=L*SC;IM[n]=fixd(n)
gD=(meanc(B['T2'])/meanc(IM['die5'])).astype(np.float32);print('tone die',gD);gD=1+(gD-1)*.85
for n in DLr:IM[n]=tone(IM[n],gD)
SHO=np.array([430,422.])
def setp(n,i,to):KP[n]=np.array(to,float)-FL[n][i]
for n,x in(('die1',340),('die2',340)):setp(n,5,(x,GND[1]+2))
for n,dx in(('die3',0),('die4',6),('die5',8)):KP[n]=np.array([0,GND[1]+14-bottom(IM[n])],float);KP[n][0]=440+dx-FL[n][17][0]
setp('crash1',17,SHO);KP['crash2']=np.array([430-FL['crash2'][17][0]-20,GND[1]+10-bottom(IM['crash2'])],float)
# ---------- the joints of a composed pose, in the order of the death sheets
def dl_of(P,n,r):  # P body joints, n near wing, r far wing
    O=list(NW['up'][1]);g=lambda k:n[O.index(k)];q=lambda k:r[O.index(k) if 0 else list(FW['up'][1]).index(k)]
    return np.array([P[0],P[2],P[3],P[4]+(6,-10),P[5],P[7],P[6],P[8],P[9],P[10],P[11],P[15],P[16],P[17],P[19],P[20],P[13],P[22],P[23]+(20,0),g('E'),g('W'),g('C'),g('F1'),g('T1'),g('T2'),g('T3'),g('V3R'),g('R'),q('T1'),q('F1'),q('W')])
def pose_dl(w,ph=None,s=None,mv=(0,0),arc=0):
    P=geo(w)+np.array(mv)+arc*ARC;ns=sum(SHX[k][0]*v for k,v in w.items())+np.array(mv);fs=sum(SHX[k][1]*v for k,v in w.items())+np.array(mv);sc=sum(SHX[k][2]*v for k,v in w.items());f=s if s else (lambda lag=0:cyc(ph-lag/6.283))
    n,_=cwing(nw,f,LAG,ns,sc);r,_=cwing(fw,f,LAG,fs,sc);return dl_of(P,n,r)
def blendimg(A,LA,C,LC,t,tt=None):
    M=LA*(1-t)+LC*t;a=splat(A,LA,M,CW,CH,.002);c=splat(C,LC,M,CW,CH,.002);u=t if tt is None else tt(t);return a if u<.04 else c if u>.96 else rif(a,c,u)
sh=lambda t:sm((t-.5)/.6+.5);ez=lambda t:sm(t);SI=lambda x:np.sin(2*np.pi*x)
S0=.1
stS=lambda lag=0:S0
def STAND(**k):return pose({'T2':1},s=stS,**k)
# ---------- living stillness: breath, tail, head
def live(n,ph,br=2.2,tail=5,head=2.):
    M=np.array(FL[n],float)+KP[n];b=(1-np.cos(2*np.pi*ph))/2
    if len(M)==29:
        for i,k in((17,1),(18,.9),(10,.5),(19,.5),(13,.8),(14,.9),(15,.8)):M[i,1]-=br*b*k
        M[26,1]+=br*.5*b
        for i,k in((0,1),(1,.6),(2,.25)):M[i]+=(tail*k*SI(ph),tail*.4*k*SI(ph-.15))
        for i in range(20,26):M[i,1]-=head*b*(.5 if i==25 else 1)
    return splat(key(n),FL[n],M,CW,CH,.002)
C={}
def seq(name,fn,n,loop,fps,**k):C[name]=dict(fn=fn,n=n,loop=loop,fps=fps,**k)
# in the air
def flyf(i,n=28,k=0):
    ph=i/n;b=SI(ph-.52);return pose({'U':1},ph,arc=.85*cyc(ph-.08),tail=(0,18*SI(ph-.35)),head=(0,5*SI(ph-.1)),mv=(0,-9*b))
seq('fly',lambda i:flyf(i),28,1,27)
bob=lambda ph:-10*SI(ph-.52)
def hin(i,n=26):
    t=i/n;ph=t%1;a=ez(t/.42);g=ez((t-.62)/.3);w={'U':1-a,'H1':a} if g<=0 else {'H1':1-g,'H2':g};w={k:v for k,v in w.items() if v>0};f=1-a
    return pose(w,ph,arc=.85*cyc(ph-.08)*f,tail=(0,18*SI(ph-.35)*f),head=(-7*np.sin(np.pi*min(1,t/.62))**2+5*g*np.sin(np.pi*g),0),mv=(-8*np.sin(np.pi*ez(t/.62)),bob(ph)))
seq('hin',hin,26,0,30)
def hb(i,n=28):
    ph=i/n;return pose({'H2':1},ph,tail=(9*SI(ph-.3),6*SI(ph)),head=(3*SI(ph-.2)+1.2*SI(ph*5),3*SI(ph-.45)+1.0*SI(ph*7)),mv=(-2,bob(ph)))
seq('hb',hb,28,1,28)
def hout(i,n=22):
    t=(i+1)/n;ph=t%1;a=ez(t/.34);g=ez((t-.4)/.5);w={'H2':1-a,'H5':a} if g<=0 else {'H5':1-g,'U':g};w={k:v for k,v in w.items() if v>0};return pose(w,ph,arc=.85*cyc(ph-.08)*g,tail=(0,18*SI(ph-.35)*g),mv=(-2*(1-t),bob(ph)))
seq('hout',hout,22,0,28)
# up from the ground, and down to it
def launch(i,n=22):
    t=i/n
    if t<.32:c=np.sin(np.pi*t/.32/2);s=S0*(1-c);return pose({'T2':1},s=lambda lag=0:s,mv=(0,0),head=(-5*c,11*c))
    u=(t-.32)/.68;g=ez((u-.12)/.55);return pose({k:v for k,v in {'T2':1-g,'U':g}.items() if v>0},u%1,arc=.85*cyc(u-.08)*g,head=(-5*(1-ez(u*3)),11*(1-ez(u*3))),tail=(0,18*SI(u-.35)*g),mv=(0,-9*SI(u-.52)*g))
seq('launch',launch,22,0,26)
def touch(i,n=24):
    t=(i+1)/n;a=ez(t/.45);g=ez((t-.45)/.35);w={'U':1-a,'H5':a} if g<=0 else {'H5':1-g,'T2':g};w={k:v for k,v in w.items() if v>0};k=ez((t-.8)/.2);ph=min(.999,t/.8)
    s=(lambda lag=0:cyc(ph-lag/6.283)*(1-k)+S0*k);c=np.sin(np.pi*ez((t-.6)/.4));return pose(w,s=s,arc=.85*cyc(ph-.08)*(1-a),mv=(0,bob(ph)*(1-g)),head=(0,9*c))
seq('touch',touch,24,0,26)
# from four legs to two: the wing-arms leave the ground and open
FN=dict(I=dict(S=(240,155),E=(163,175),W=(203,285),C=(178,308),F1=(82,199),T1=(65,45),F2=(115,190),T2=(98,67),F3=(143,183),T3=(136,97),V12=(83,98),V23=(120,122),V3R=(150,140),R=(185,154),A=(250,182),P=(206,225)))
HF=('takeoff2',dict(S=(278,125),E=(232,87),W=(262,22),C=(285,22),F1=(172,27),T1=(87,95),F2=(190,45),T2=(102,140),F3=(215,85),T3=(168,122),V12=(112,82),V23=(150,86),V3R=(208,118),R=(229,149),A=(270,130),P=(266,90)),
 [(83,98),(98,74),(170,20),(250,8),(287,8),(292,27),(276,24),(265,34),(264,90),(290,110),(292,126),(272,135),(229,152),(221,140),(207,118),(185,113),(172,118),(168,127),(162,115),(164,95),(150,84),(116,125),(102,146),(96,130),(111,95),(100,82)])
hfw=layer('takeoff2',HF[2],1)
ON=list(NW['up'][1])
FFI=dict(S=(300,150),E=(316,190),W=(338,272),C=(385,295),F1=(300,240),T1=(300,245),F2=(290,225),T2=(290,225),F3=(270,216),T3=(268,217),V12=(300,240),V23=(280,220),V3R=(280,210),R=(300,195))
def openw(u):
    """u 0: wings folded, hands on the ground; 1: open, as he stands"""
    w={k:v for k,v in {'I':1-ez((u-.12)/.8),'T2':ez((u-.12)/.8)}.items() if v>0};P=geo(w);P=swayit(P,(0,0),(0,-6*np.sin(np.pi*u)))
    b=bodydraw(P,w);v=ez((u-.12)/.8);sI=FN['I']['S']+OFF['I'];ns=sI*(1-v)+SHX['T2'][0]*v
    f=np.array([FN['I'][n] for n in ON],float)-FN['I']['S'];h=np.array([HF[1][n] for n in ON],float)-HF[1]['S'];o,_=cwing(nw,stS,LAG,np.zeros(2),SHX['T2'][2])
    lag=np.array([.0 if n in('S','A') else .0 if n in('W','E','C','P') else .10 if n[0]=='F' else .16 for n in ON]);uu=np.array([ez((u*1.16-l)/.62) for l in lag])[:,None];vv=np.array([ez((u*1.16-l-.45)/.55) for l in lag])[:,None]
    G=f*(1-uu)+h*uu;G[:,0]-=(np.sin(np.pi*uu[:,0])*np.array([26 if n in('W','C','P') else 12 if n=='E' else 0 for n in ON]));G=G*(1-vv)+o*vv+ns
    a=ez((u-.26)/.24);c=ez((u-.62)/.26);N=0
    for im,L,k in((KB['I'][0],FN['I'],1-a),(hfw,HF[1],a*(1-c)),(nw['up'][0],NW['up'][1],a*c)):
        if k>.01:N=N+k*splat(im,np.array([L[n] for n in ON],float),G,CW,CH,.004)
    # the far one: the leg rises behind the breast, the wing comes up behind the neck
    fs=SHX['T2'][1];q,_=cwing(fw,stS,LAG,fs,SHX['T2'][2]);fo=list(FW['up'][1]);F=0;e=ez((u-.3)/.7);k1=1-ez((u-.42)/.12);k2=ez((u-.36)/.16)
    if k1>.01:
        im=KB['I'][2].copy();up=im.copy();up[140:]=0;lo=im.copy();lo[:140]=0;L=np.array([FFI[n] for n in('S','E','W','C','T3')],float);to=L+OFF['I'];r=ez(u/.55);to[2]+=(-62*r,-118*r);to[3]+=(-84*r,-140*r);to[1]+=(-30*r,-52*r);to[4]+=(-10*r,-60*r);d=(ns-sI)
        F=F+k1*splat(lo,L,to+d*.6,CW,CH,.004)+k1*put(up,CW,CH,*(OFF['I']+d+np.array((22*r,34*r))))
    if k2>.01:
        q2=(q-fs)*np.array([.82+.18*e,.35+.65*e])+fs+(1-e)*np.array([0,16]);F=F+k2*wdraw(fw,q2,S0)
    return over(N,over(b,F))
seq('unfold',lambda i:openw(i/14),14,0,28)
# fire from the ground
gs=lambda ph,a=.05,m=.13:(lambda lag=0:m+a*SI(ph-lag/6.283))
def gin(i,n=22):
    t=i/n;a=ez(t/.5);g=ez((t-.7)/.28);w={'T2':1-a,'G1':a} if g<=0 else {'G1':1-g,'G2':g};w={k:v for k,v in w.items() if v>0};s=S0-.09*np.sin(np.pi*ez(t/.7))+(.13-S0)*g;return pose(w,s=lambda lag=0:max(0,s),head=(-6*np.sin(np.pi*ez((t-.3)/.5)),-4*np.sin(np.pi*ez((t-.3)/.5))))
seq('gin',gin,22,0,28)
def gb(i,n=28):
    ph=i/n;return pose({'G2':1},s=gs(ph),tail=(7*SI(ph),9*SI(ph-.2)),head=(3*SI(ph)+1.3*SI(ph*5),2.5*SI(ph-.3)+1*SI(ph*7)),mv=(0,0))
seq('gb',gb,28,1,28)
def gout(i,n=20):
    t=(i+1)/n;a=ez(t/.45);g=ez((t-.5)/.5);w={'G2':1-a,'G5':a} if g<=0 else {'G5':1-g,'T2':g};w={k:v for k,v in w.items() if v>0};s=.13*(1-t)+S0*t;return pose(w,s=lambda lag=0:s)
seq('gout',gout,20,0,26)
# on two legs with open wings, waiting
def ready(i,n=30):
    ph=i/n;return pose({'T2':1},s=lambda lag=0:S0+.045*SI(ph-lag/6.283),head=(2*SI(ph-.1),3*SI(ph)),tail=(5*SI(ph-.2),7*SI(ph-.3)))
seq('ready',ready,30,1,18)
# still on the ground
seq('idle',lambda i:live('idle1',i/36,3.4,9,3),36,1,13)
def there(n,k,hold,br=2.2):
    N=k+hold+k
    def f(i):
        if i<k:return morph('idle1',n,ez((i+1)/(k+1)),sh)
        if i<k+hold:return live(n,(i-k)/hold,br)
        return morph('idle1',n,ez((N-i)/(k+1)),sh)
    return f,N
for nm,n,k,h in(('look','idle2',6,18),('back','idle3',6,20),('low','idle4',9,18)):
    f,N=there(n,k,h);seq(nm,f,N,0,16)
def tailround(M,t):
    M=M.copy();k=np.sin(np.pi*t)
    for j,o in((0,(-78,34)),(1,(-52,40)),(2,(-10,18))):M[j]+=np.array(o)*k
    return M
def taildrop(M,t):
    M=M.copy();k=np.sin(np.pi*t)
    for j,o in((0,(-22,-4)),(1,(-34,-6)),(2,(-26,-8))):M[j]+=np.array(o)*k
    return M
def settle(i):
    A=[('idle1','idle4',9),('idle4','sleep5',12),('sleep5','sleep1',11),('sleep2','sleep4',12),('sleep4','sleep3',10)]
    for a,b,n in A:
        if i<n:return morph(a,b,ez((i+1)/n),sh,curve=tailround if a=='idle4' else None)
        i-=n
seq('settle',settle,54,0,18)
def lids(im):
    return im
seq('sleep',lambda i:live('sleep3',i/36,3.2,0,1.5),36,1,9)
# death on the ground, and from the air
def die(i):
    if i<9:
        t=ez((i+1)/9);return blendimg(STAND(),pose_dl({'T2':1},s=stS),place('die1'),FL['die1']+KP['die1'],t,sh)
    i-=9
    for a,b,n,e in(('die1','die1',4,0),('die1','die2',11,1),('die2','die3',9,2),('die3','die4',9,1),('die4','die5',9,1)):
        if i<n:
            t=(i+1)/n;t=0 if e==0 else ez(t) if e==1 else t*t;return morph(a,b,t,sh,curve=taildrop if b=='die5' else None)
        i-=n
seq('die',die,51,0,20)
def tumble(t):
    """struck, he goes over: each pose keeps its shape and turns, and only in the middle the one becomes the other"""
    t=t*t*(3-2*t);LA=FL['crash1']+KP['crash1'];LB=FL['crash2']+KP['crash2'];M=turnmid(LA,LB,t);a=LA-LA.mean(0);b=LB-LB.mean(0);th=np.arctan2((a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum(),(a*b).sum());R=lambda q:np.array([[np.cos(q),np.sin(q)],[-np.sin(q),np.cos(q)]]);C=LA.mean(0)*(1-t)+LB.mean(0)*t
    PA=a@R(th*t)+C;PB=b@R(th*(t-1))+C
    if t<=.42:k=.3*t/.42;return splat(key('crash1'),FL['crash1'],PA*(1-k)+M*k,CW,CH,.002)
    if t>=.62:k=.3*(1-t)/.38;return splat(key('crash2'),FL['crash2'],PB*(1-k)+M*k,CW,CH,.002)
    u=(t-.42)/.2;P=(PA*.7+M*.3)*(1-u)+(PB*.7+M*.3)*u
    return rif(splat(key('crash1'),FL['crash1'],P*.5+(PA*.7+M*.3)*.5,CW,CH,.002),splat(key('crash2'),FL['crash2'],P*.5+(PB*.7+M*.3)*.5,CW,CH,.002),u)
def cr(i):
    if i<6:
        t=ez((i+1)/6);return blendimg(flyf(0),pose_dl({'U':1},0,arc=0,mv=(0,-9*SI(-.52))),place('crash1'),FL['crash1']+KP['crash1'],t,sh)
    i-=6
    if i<4:return live('crash1',i/4)
    return tumble((i-3)/12)
seq('hit',cr,22,0,24)
def fall(i,n=20):
    ph=i/n;M=np.array(FL['crash2'],float)+KP['crash2'];q=lambda k,l:k*SI(ph*2-l)
    for j,l in((22,.0),(23,.22),(24,.2),(25,.15),(26,.1)):M[j]+=(q(3,l),q(9 if j==23 else 6,l))
    for j,l in((29,.1),(30,.3)):M[j]+=(q(6,l),q(5,l))
    for j,k in((0,1),(1,.6),(2,.2)):M[j]+=(12*k*SI(ph-.1),4*k*SI(ph))
    for j in(5,6,7):M[j]+=(4*SI(ph*2),3*SI(ph*2+.2))
    return splat(key('crash2'),FL['crash2'],M,CW,CH,.002)
seq('fall',fall,20,1,26)
def impact(i):
    for a,b,n,e in(('crash2','die3',4,2),('die3','die4',11,1),('die4','die5',11,1)):
        if i<n:t=(i+1)/n;return morph(a,b,ez(t) if e==1 else t,sh,curve=taildrop if b=='die5' else None)
        i-=n
seq('impact',impact,26,0,20)
# ---------- walking: four limbs, each its own layer, planted while the body goes over them
import fold as _f
_W=_f.KB['W'];_ow=OFF['W']
_wim=_W[1];LEGN=[(150,196),(212,186),(212,196),(202,210),(178,219),(168,232),(176,262),(178,284),(118,284),(118,262),(128,232),(126,214),(140,204)]
_legsrc=_wim*mask(_wim.shape,LEGN,1.2)
_farI=rd('idle1');_farI=_farI*mask(_farI.shape,[(211,222),(262,219),(268,235),(258,250),(240,254),(250,268),(277,274),(286,295),(250,299),(230,292),(220,276),(208,258),(217,240)],.8);_farI=tone(_farI,np.array([.84,.8,.78],np.float32))
_body=_wim*(1-mask(_wim.shape,[(110,226),(133,223),(136,217),(170,222),(222,205),(236,196),(300,192),(300,300),(110,300)],1.2))
_near=_W[0];_far=_W[2]
def foot(ph,st=.62,A=1.,L=1.):
    p=ph%1
    if p<st:return 1-2*p/st,0,0
    u=(p-st)/(1-st);e=u*u*(3-2*u);return -1+2*e,np.sin(np.pi*u)**.8,u
WN=ON
def walk(i,n=32):
    ph=i/n;bob=2.4*SI(ph*2+.1);sw=SI(ph);mvb=np.array([0,bob])
    P=Lm['W']+_ow+mvb;P=swayit(P,(4*SI(ph-.2),10*SI(ph-.1)),(2*SI(ph*2-.1),3.2*SI(ph*2-.2)))
    for k in(6,7,8,9):P[k]=Lm['W'][k]+_ow          # the legs are drawn apart
    b=splat(_body,Lm['W'],P,CW,CH,.003)
    o=_ow
    # hind legs
    def hind(im,src,phz,cx,sx,sy,lift):
        x,l,u=foot(phz);dx=x*sx+cx;dy=-l*lift;S=np.array(src,float);T=S+o+np.array(OFFH)*0
        hip,kn,he,to,tp=S;T=S+base;T[0]+=mvb;T[1]+=(dx*.42+l*7,-l*lift*.45+bob*.7);T[2]+=(dx*.86-l*4,dy*1.15);T[3]+=(dx,dy*.8);T[4]+=(dx-l*5,dy*.55+l*5)
        return splat(im,src,T,CW,CH,.002)
    OFFH=(0,0)
    base=o+np.array((0,0));HN=hind(_legsrc,[(182,196),(150,206),(133,236),(140,268),(168,276)],ph,4,34,0,19)
    base=o+np.array((-22,-29));HF_=hind(_farI,[(236,222),(258,234),(220,254),(236,282),(278,290)],ph+.5,-10,34,0,18)
    # the near wing-arm: the hand walks, the folded wing hangs from the arm
    x,l,u=foot(ph+.25);dx=x*38+2;dy=-l*24;L=dict(S=(262,130),E=(192,142),W=(245,255),C=(272,278),F1=(100,168),T1=(62,18),F2=(142,160),T2=(104,38),F3=(170,155),T3=(150,66),V12=(90,92),V23=(124,95),V3R=(165,115),R=(205,120),A=(270,152),P=(237,195));K=dict(S=(0,0),A=(0,0),R=(.02,0),E=(.34,.25),P=(.55,.5),W=(1,1),C=(1,1),F1=(.42,.4),F2=(.42,.42),F3=(.4,.4),T1=(-.05,.1),T2=(0,.12),T3=(.04,.12),V12=(.0,.2),V23=(.05,.2),V3R=(.05,.1))
    src=np.array([L[k] for k in WN],float);dst=src+o+mvb+np.array([(K[k][0]*dx+(l*9 if k=='E' else 0)-(l*8 if k=='C' else 0),K[k][1]*dy-(bob if k in('W','C') else 0)+(l*7 if k=='C' else 0)) for k in WN]);NN=splat(_near,src,dst,CW,CH,.002)
    # the far arm
    x,l,u=foot(ph+.75);dx=x*38-26;dy=-l*24;src=np.array([(335,150),(350,195),(375,248),(412,268),(300,195),(195,15),(240,40),(210,95),(285,85)],float);k2=np.array([(0,0),(.42,.4),(1,1),(1,.7),(.15,.1),(0,0),(0,0),(0,0),(0,0)]);dst=src+o+mvb+k2*np.array((dx,dy));dst[2:4,1]-=bob;dst[3]+=(-l*8,l*8);dst[1,0]+=l*8;FF_=splat(_far,src,dst,CW,CH,.002)
    return over(NN,over(HN,over(b,over(HF_,FF_))))
seq('walk',walk,32,1,0)
# the first step: from standing into the walk where its feet stand alike (frame 11)
def stepin(i,n=9):
    global _w11
    if '_w11' not in globals():
        ph=11/32;P=Lm['W']+OFF['W']+np.array([0,2.4*SI(ph*2+.1)]);P=swayit(P,(4*SI(ph-.2),10*SI(ph-.1)),(2*SI(ph*2-.1),3.2*SI(ph*2-.2)));_w11=(walk(11),np.array([(261.6,443.7),(219,480),(205,501),(250,528),(298,509),(252,310),(293,328),(338,359),(278,459),(367,433),(456,412),(398,559),(387,580),(360,304),(425,330),(471,380),(587,559),(398,383),(482,385),(529,367),(535,332),(577,330),(599,394),P[19],P[20],(566,412),(482,483),(335,565),(424,549)],float))
    t=ez((i+1)/(n+1));return blendimg(place('idle1'),FL['idle1']+KP['idle1'],_w11[0],_w11[1],t,sh)
stepin(0) if 'stepin' in sys.argv else None
seq('stepin',stepin,9,0,26)
if __name__=='__main__':
    P=sys.argv[1:] or list(C)
    for n in P:
        c=C[n];fly.W_,fly.H_=CW,CH;L=pmap(c['fn'],range(c['n']));np.save(D+f'c_{n}.npy',(np.stack([un(x) for x in L])));S=[L[int(j*c['n']/12)] for j in range(12)] if c['n']>12 else L;S=[x[60:700,40:740] for x in S];sheet(S,D+f'../v_{n}.png',6,s=.42);print(n,c['n'],flush=True)
