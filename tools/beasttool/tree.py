from mposes import *
D=dict(cut=['nfore','pad','nup','nfoot','nshin','nthigh','ffoot','ffore','fup','fshin','fthigh'],
 order=['ffore','fup','fthigh','fshin','ffoot','nthigh','nshin','nfoot','torso','nup','pad','nfore'],
 poly=dict(
 nfore=[(55,312),(58,230),(78,180),(92,150),(106,150),(108,178),(118,168),(124,171),(127,185),(131,198),(141,196),(141,215),(133,232),(123,245),(136,262),(129,295),(118,312)],
 nup=[(121,172),(133,158),(148,146),(160,158),(196,150),(204,148),(204,162),(193,172),(180,175),(163,186),(150,192),(138,198),(130,199),(127,185)],
 pad=[(143,122),(158,126),(163,112),(162,96),(176,88),(182,116),(190,118),(206,136),(206,148),(192,157),(178,155),(165,155),(144,161),(152,148),(144,138)],
 nthigh=[(140,234),(158,232),(167,225),(180,228),(192,238),(200,252),(202,268),(196,284),(190,295),(180,302),(165,306),(152,300),(148,290),(151,275),(150,255)],
 nshin=[(138,280),(148,288),(152,300),(165,306),(180,302),(180,322),(168,326),(159,331),(158,340),(128,330),(108,330),(118,298)],
 nfoot=[(82,352),(82,325),(108,326),(128,330),(158,338),(178,360),(178,372),(82,372)],
 fthigh=[(226,262),(236,246),(243,234),(264,236),(270,250),(284,262),(286,290),(281,302),(268,302),(262,292),(245,285),(230,274)],
 fshin=[(247,290),(245,284),(262,292),(268,302),(283,300),(285,312),(292,308),(290,320),(283,330),(262,330),(238,338),(230,312),(240,300)],
 ffoot=[(216,366),(216,345),(238,338),(262,330),(284,325),(322,355),(322,370),(216,370)],
 fup=[(262,180),(272,172),(285,176),(293,200),(292,206),(284,222),(270,217),(262,205)],
 ffore=[(262,226),(271,216),(284,222),(292,204),(302,184),(312,184),(330,200),(345,228),(360,262),(356,312),(318,312),(306,295),(307,264),(295,274),(280,274),(276,246)]),
 fill=dict(nup=[(150,130),(200,130),(200,160),(155,160)],nthigh=[[(172,220),(204,226),(204,262),(180,250)],[(156,280),(186,280),(182,310),(156,308)]],nshin=[(130,322),(160,322),(156,345),(126,345)],fshin=[(244,318),(282,318),(280,345),(242,345)],fup=[(262,164),(284,164),(286,184),(262,184)],fthigh=[(236,226),(262,228),(262,250),(240,250)],
   torso=[[(188,146),(206,146),(204,164),(188,172)],[(262,176),(276,172),(272,214),(262,206)]]),
 piv=dict(torso=(215,235),pad=(178,146),nup=(188,160),nfore=(131,186),nthigh=(184,240),nshin=(166,294),nfoot=(140,333),fthigh=(246,248),fshin=(270,294),ffoot=(262,333),fup=(275,182),ffore=(280,214)),
 join=dict(nshin='nthigh',nfoot='nshin',fshin='fthigh',ffoot='fshin'),rad=dict(nthigh=20,fthigh=18,nup=16,fup=14,pad=6,nfoot=17,ffoot=19,nfore=13,ffore=13,nshin=17,fshin=15),
 par=dict(pad='torso',nup='torso',nfore='nup',fup='torso',ffore='fup'))
def biggest(q,e=0):
    n,L,S,_=cv2.connectedComponentsWithStats((q[...,3]>.45).astype(np.uint8));k=1+np.argmax(S[1:,4]);return q*cv2.dilate((L==k).astype(np.uint8),np.ones((3,3),np.uint8))[...,None]
def cutout(P):return lambda im:biggest(im*(1-mask(im.shape,P,1)))
def nodust(im):
    c=im[...,:3]/np.maximum(im[...,3:],.01);s=(c.max(2)-c.min(2)<.27)&(c.max(2)>.60)&((np.arange(im.shape[0])[:,None]>205)|(np.arange(im.shape[1])[None,:]<140)|((np.arange(im.shape[1])[None,:]>400)&(np.arange(im.shape[0])[:,None]<200)))|((im[...,3]<.7)&(np.arange(im.shape[0])[:,None]>236));s=cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_OPEN,np.ones((4,4),np.uint8));s=cv2.dilate(s,np.ones((5,5),np.uint8))>0;q=im.copy();q[s]=0;return q
def noshade(im):
    c=im[...,:3]/np.maximum(im[...,3:],.01);s=(c.max(2)-c.min(2)<.2)&(c.max(2)>.42)&(np.arange(im.shape[0])[:,None]>396);s=cv2.dilate(cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)),np.ones((5,5),np.uint8))>0;q=im.copy();q[s]=0;return q
R2=[(70,432),(95,395),(112,350),(150,342),(165,355),(172,345),(158,300),(188,275),(130,240),(130,50),(240,10),(430,30),(440,220),(398,280),(410,330),(402,365),(424,385),(478,430),(445,442),(400,428),(378,413),(350,397),(338,420),(345,440),(332,480),(300,480),(268,472),(262,432),(252,420),(215,434),(150,432),(110,438)]
def foot(n,L):
    if n=='ti_die5':return AX-300,GY-226
    y=L[21][1]
    if n=='ti_die3':y=L[8][1]-6
    if n=='ti_die4':y=L[8][1]-4
    if n=='ta_root2':y=L[21][1]+4
    return AX-L[16][0],GY-y
F=Fig(mlm.TI,'ti_idle1',lambda n:.727 if n.startswith('ta_c') else .70 if n.startswith('ta') else 1,foot,dx={'ta_claw2':8,'ta_claw4':8,'ti_die3':0,'ti_die2':0,'ta_root2':4},
 fix={'ta_root2':lambda im:biggest(noshade(im*mask(im.shape,R2,1.5))),'ta_claw2':cutout([(322,308),(384,274),(394,290),(342,328),(331,318)]),'ta_claw4':cutout([(316,329),(440,248),(457,262),(400,320),(336,340)]),'ti_die3':nodust})
RP=np.array(mlm.TI['ti_walk1'],float);PU=parts('ti_walk1',D,W=W,H=H,at=(AX-214,GY-360))
def leaves(p):   # what the near arm hid is the dark of the crown
    im=p.P['torso']['im'];src=np.roll(np.roll(im,40,0),44,1)*.8;src[...,3:]=np.minimum(1,src[...,3:]/.8);g=src[...,1:2]>src[...,2:3]*1.02;m=mask(im.shape,[(126,150),(190,142),(190,176),(172,192),(140,200),(128,188)],2)*g;p.P['torso']['im']=over(im,src*m)
leaves(PU)
PART=['torso']*4+['pad','nup','nfore','nfore','nfore','fup','fup','ffore','ffore','ffore']+['torso']*5+['nshin','nfoot','nfoot','fshin','ffoot','ffoot']+['torso']*4
E1='ti_idle1'
def hair(im,L,ph,k=1):
    """leaves of the crown stir, more the further they hang from the head"""
    hx,hy=L[2]
    def f(x,y):
        d=np.clip((hx-15-x)/110,0,1)*np.clip((L[9][1]+40-y)/60,0,1);e=np.clip((x-hx-30)/40,0,1)*np.clip((hy+50-y)/60,0,1)*.6
        s=2.6*k*(d*(np.sin(2*np.pi*(ph-(hx-x)/260))+.35*np.sin(2*np.pi*(2*ph+y/90)))+e*np.sin(2*np.pi*(ph+.3+y/200)));return s,.45*k*(d+e)*2.6*np.cos(2*np.pi*(ph-(hx-x)/200))
    return wob(im,f)
def breath(ph,a=1):
    def d(L):
        b=(1-CO(ph))/2*a
        for i in(0,1,2,3,25,26,27,28):
            if i<len(L):L[i]+=(.9*SI(ph)*a,-2.4*b)
        for i in(4,9):L[i]+=(-.6*b if i==4 else .6*b,-2.8*b)
        for i in(14,15):L[i]+=(0,-2*b)
        for i,k in((5,.6),(6,1),(7,1.3),(8,1.6),(10,.6),(11,1),(12,1.3),(13,1.6)):L[i]+=(2*k*SI(ph-.12)*a,-1.5*b)
        return L
    return d
def walk(i,n=32):
    p=walkpose(D,i/n,A=27,L=22,bob=4.5,arm=(19,16),lean=2.6,sh=4.5);im=PU.draw(p);R=PU.mats(p);L=np.array([(R[k]@np.array([*q,1.]))[:2] for q,k in zip(mlm.TI['ti_walk1'],PART)]);return hair(im,L,i/n*2,1.3),L
eo=lambda t:1-(1-t)**2.2;ei=lambda t:t**1.8;lin=lambda t:t
def chain(K):
    O=[]
    for (a,_,_),(b,n,e) in zip(K,K[1:]):
        for i in range(n):O.append((a,b,e((i+1)/n)))
    return O
def cutmix(a,b,t,c=.5):
    A,LA=F.get(a);C,LC=F.get(b);g=~(np.isnan(LA[:,0])|np.isnan(LC[:,0]));m=LA*(1-t)+LC*t;X,L=(A,LA) if t<c else (C,LC);return splat(X,L[g],m[g],W,H,.002)
def shiver(i):
    def d(L):L[:,0]+=.8*np.sin(i*2.3);L[:,1]+=.4*np.sin(i*3.7);return L
    return d
def mixed(K,cuts={},limb={}):
    J=chain(K)
    def f(i):
        a,b,t=J[i]
        if a==b:o=F.move(a,shiver(i))
        elif (a,b) in cuts:o=cutmix(a,b,t,cuts[(a,b)])
        elif (a,b) in limb:o=limbmix(F,PU,RP,a,b,t,**limb[(a,b)])
        elif b=='ti_die5':
            A,C=F.get(a)[0],F.get(b)[0];o=A if t<=0 else C if t>=1 else rif2(A,C,t)
        else:o=F.mix(a,b,t)
        if b in('ti_die3','ti_die4','ti_die5'):return o
        L=F.get(a)[1]*(1-t)+F.get(b)[1]*t;L=np.where(np.isnan(L),F.get(a)[1],L);L=np.where(np.isnan(L),F.get(E1)[1],L);return hair(o,L,i/24.,1.3)
    return f,len(J)
CL={}
CL['idle']=(lambda i:hair(F.move(E1,breath(i/48)),F.get(E1)[1],i/48*1,1.6),48,1,16)
CL['walk']=(lambda i:walk(i)[0],32,1,0)
def stepin(i,n=9):
    global _w
    if '_w' not in globals():_w=walk(3)
    return F.mix(E1,_w,sm((i+1)/(n+1)))
CL['stepin']=(stepin,9,0,20)
def reg(n,q,fps):CL[n]=(q[0],q[1],0,fps)
reg('claw',mixed([(E1,0,0),('ta_claw1',10,sm),('ta_claw1',2,lin),('ta_claw2',3,lambda t:t**1.3),('ta_claw4',3,eo),('ta_claw4',4,lin),('ta_claw5',8,sm),(E1,6,sm)],{('ta_claw1','ta_claw2'):.4,('ta_claw4','ta_claw5'):-1},{(E1,'ta_claw1'):{}}),22)
CL['claw']=(mixed([(E1,0,0),('ta_claw1',10,sm),('ta_claw1',2,lin),('ta_claw2',3,lambda t:t**1.3),('ta_claw4',3,eo),('ta_claw4',4,lin),('ta_claw5',8,sm),(E1,6,sm)],{('ta_claw1','ta_claw2'):.4,('ta_claw4','ta_claw5'):.42},{(E1,'ta_claw1'):{}})[0],CL['claw'][1],0,22)
reg('root',mixed([(E1,0,0),('ta_root1',11,sm),('ta_root1',4,lin),('ta_root2',4,lambda t:t**1.6),('ta_root2',18,lin),('ta_root5',11,sm),(E1,6,sm)],{('ta_root1','ta_root2'):.3},{(E1,'ta_root1'):{},('ta_root2','ta_root5'):dict(c=.35)}),22)
reg('die',mixed([(E1,0,0),('ti_die1',6,eo),('ti_die1',4,lin),('ti_die2',12,sm),('ti_die2',4,lin),('ti_die3',8,ei),('ti_die3',2,lin),('ti_die4',12,eo),('ti_die4',14,lin),('ti_die5',16,sm)],{('ti_die2','ti_die3'):.5},{(E1,'ti_die1'):dict(c=.4,d=.5),('ti_die1','ti_die2'):dict(c=.35,d=.4)}),16)
CL['hit']=(lambda i:F.mix(E1,'ti_die1',[.14,.28,.34,.3,.2,.1,.03][i],tt=lambda t:0),7,0,18)
NAME='tree'

def one(q):
    n,i=q;r=CL[n][0](i);r[...,3]=np.where(r[...,3]<.02,0,r[...,3]);return r
def run(names):
    from concurrent.futures import ProcessPoolExecutor
    import time;t0=time.time()
    for n in names or CL:
        with ProcessPoolExecutor(4) as X:R=list(X.map(one,[(n,i) for i in range(CL[n][1])]))
        np.save(M+f'c_{NAME}_{n}.npy',np.stack([un(r) for r in R]));print(n,len(R),round(time.time()-t0,1),flush=True)
if __name__=='__main__':run(sys.argv[1:])
