"""The royal guard of the desert from the player's six sheets (stand, walk, run, sleep, eat, die, strike, parry: seven drawings each) -> parts/drg.pkl.
   Walk and run are stepped with real footfalls from the drawings (tools/desertfolk/rig.py), the rest is drawn poses with in-betweens.   guard2.py [name ...] [pack]"""
import os,sys
os.environ['DESERTFOLK']=os.environ.get('ROYAL','/tmp/claude-0/s/365600678939/scratchpad/royal')
from rig import *
import poses,pickle,io,base64
from poses import loop,breathe,crop,lay
from PIL import Image
D=os.environ['DESERTFOLK']+'/';U=.541
S2=dict([(1,2688/2000),(2,2688/2000),(3,2520/2000),(4,3754/2000),(5,3754/2000),(6,3754/2000)])
CW,CH=512,320;AX,AY=256,290
_i={};_c={}
def img(n):
    if n not in _i:f=cv2.imread(D+'guard/g%d.png'%n,-1).astype(np.float32)/255;f[...,3]=np.where(f[...,3]<.02,0,f[...,3]);f[...,:3]*=f[...,3:];_i[n]=f
    return _i[n]
def cut(n):
    """the figures of a sheet in their order (rows above each other), each with the light, dust and tassels that are nearest to it"""
    if n in _c:return _c[n]
    f=img(n);a=f[...,3];N,Q,s,_=cv2.connectedComponentsWithStats((a>.24).astype(np.uint8));rows=2 if n<3 else 1;h=f.shape[0]/rows
    big=[i for i in range(1,N) if s[i,4]>(30000 if n>2 else 25000)];big.sort(key=lambda i:((s[i,1]+s[i,3]/2)//h,s[i,0]))
    lab=np.zeros_like(Q);
    for k,i in enumerate(big):lab[Q==i]=k+1
    if n==4:lab[Q==[i for i in range(1,N) if 9000<s[i,4]<10000][0]]=3   # the spear before the kneeling man
    d,near=cv2.distanceTransformWithLabels((lab==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);T=np.zeros(near.max()+1,int);T[near[lab>0]]=lab[lab>0];own=T[near]
    # the captions: small dark pieces that touch no figure
    N,Q,s,_=cv2.connectedComponentsWithStats((a>.1).astype(np.uint8));dark=np.zeros(a.shape,np.uint8);l=f[...,:3].max(-1);A=np.bincount(Q.ravel(),a.ravel(),N);B=np.bincount(Q.ravel(),l.ravel(),N);touch=set(np.unique(Q[lab>0]))
    bad=np.array([i>0 and i not in touch and (n<4 or B[i]/max(1e-6,A[i])<.3) and s[i,4]<9000 for i in range(N)]);dark=cv2.dilate(bad[Q].astype(np.uint8),np.ones((9,9),np.uint8))>0;dark&=lab==0;o=[]
    for k in range(len(big)):
        m=(own==k+1)&(a>0)&(d<(150 if n>3 else 4))&~dark;g=f*m[...,None]
        if n==5 and k==5:
            m=np.zeros(a.shape,np.uint8);cv2.fillPoly(m,[np.int32([(0,0),(3195,0),(3200,590),(3247,690),(3245,705),(3243,745),(3302,796),(3228,786),(3226,1088),(0,1088)])],1);g=f*m[...,None]*((own==6)&~dark)[...,None]
        ys,xs=np.where(g[...,3]>.1);o.append((g,(xs.min(),ys.min(),xs.max()+1-xs.min(),ys.max()+1-ys.min())))
    _c[n]=o;return o
def place(n,i,ax,ay,turn=True,W=CW,H=CH):
    """drawing i of sheet n, its point (ax, ay) of the sheet on the standing point"""
    g,b=cut(n)[i];k=U/S2[n];g=cv2.GaussianBlur(g,(0,0),.36/k);M=np.float32([[k,0,AX-ax*k],[0,k,AY-ay*k]]);o=cv2.warpAffine(g,M,(W,H),flags=cv2.INTER_LINEAR);return o[:,::-1].copy() if turn else o
def feet(n,i,q=.09):
    """the ground under a figure and the middle of its feet"""
    g,b=cut(n)[i];y1=b[1]+b[3];a=g[...,3]>.9;ys,xs=np.where(a[int(y1-b[3]*q):y1]);yy=np.where(a.any(1))[0].max()+1;return (xs.min()+xs.max())/2,yy
def row(n,idx,at,box=None,turn=True,flat=True,ground=None):
    F=[]
    for k,i in enumerate(idx):
        ax,ay=at(i);c=place(n,i,ax,ground if ground else ay,turn)
        if k and box:c,v=lay(F[0],c,box,26,flat);print(n,i,round(float(v),2),flush=True)
        F.append(c)
    return F
def seq(L,at,hold):
    a=at+[len(L)];o=[]
    for i,h in enumerate(hold):o+=[at[i]]*h+(list(range(at[i]+1,a[i+1])) if i<len(at) else [])
    return o
def mk(F,mid,tag,hold,fps,once=False):
    L,at=loop({i:f for i,f in enumerate(F)},list(range(len(F))),mid if not once else mid+[None],tag,not once);o=dict(fps=fps,o=[int(v) for v in seq(L,at,hold)])
    if once:o['once']=1
    return L,AX,AY,o
# ---------- walk and run
GW=2688;fl=lambda f:f[:,::-1].copy()
def legs():
    f=fl(cut(2)[4][0]);r=Strider(f,[(803,600),(827,552),(829,519),(840,525),(855,538),(870,539),(884,527),(900,531),(915,534),(930,546),(962,558),(968,525),(974,491),(978,493),(985,512),(989,525),(1000,523),(1010,522),(1013,531),(1016,553),(1020,554),(1032,543),(1038,525),(1041,505),(1170,505)],
      [(970,486),(984,508),(989,520),(1012,521),(1015,545),(1011,560),(1014,590),(1015,622),(1026,638),(1052,645),(1052,660),(1020,667),(990,666),(990,645),(983,622),(973,600),(967,576),(963,562),(966,530)],
      [(987,440),(992,562),(1003,636),(1042,655)],hips=((992,442),(958,442)),drop=3,up=70,keep=poly(f.shape,[(1062,498),(1092,498),(1060,636),(1030,636)],.5))
    return r
SP=[(2174,1107),(2193,1107),(2202,1060),(2242,1000),(2242,862),(2218,862),(2183,935),(2180,990),(2143,1010),(2143,1032),(2150,1072),(2166,1072),(2176,1072)]
def walker():
    f=fl(cut(1)[8][0]);r0=legs()
    r=Strider(f,[(1890,1312),(1919,1309),(1926,1270),(1940,1274),(1960,1289),(1975,1285),(1988,1276),(2000,1272),(2018,1279),(2044,1287),(2047,1284),(2064,1283),(2070,1262),(2076,1258),(2096,1255),(2099,1262),(2109,1276),(2118,1269),(2133,1251),(2141,1240),(2250,1240)],
      [(2070,1258),(2121,1258),(2121,1345),(2150,1385),(2086,1385)],[(2095,1180),(2108,1285),(2104,1352),(2140,1378)],hips=((2094,1172),(2052,1172)),drop=3,up=60,
      prop=([SP,[(2159,1139),(2181,1141),(2178,1180),(2146,1352),(2136,1358),(2129,1356),(2123.5,1340),(2124,1318),(2154,1175)]],(2176,1118),(2133,1352),34,.5,(.17,.19,.45),13,[((2184,1098),(2170,1150))]),sway=9,waist=1180)
    r.leg=r0.leg;r.far=r0.far;r.l=r0.l;r.toe=r0.toe;d=1387-r.J[3][1];r.J=[r0.J[0],r0.J[1],np.array([2104,1172+(r0.J[2][1]-r0.J[0][1])*1.02]),np.array([2140,1386.])];return r
GT=dict(walk=dict(duty=.64,s=43,lift=16,heel=13,toe=T_(28,24),body=bodyf(3.4,.6,2,2)),
  run=dict(duty=.4,s=80,lift=58,heel=26,off=8,toe=lambda x,sw,h:(40*max(0,-x-.2)-12*max(0,x-.3) if sw==0 else 54*sw*max(0,.6-x*.7))-8,body=lambda u:(9*CO(2*(u-.17))-2,1.6*SI(2*u+.1),0,3*SI(2*u+.2))))
def gait(q,n):
    k=U/S2[1];r=walker() if q=='walk' else legs();g=GT[q];r.sway=9 if q=='walk' else 16;r.waist=1180 if q=='walk' else 455
    hx=(r.hips[0][0]+r.hips[1][0])/2;gy=r.J[3][1]+r.drop+7;o=(hx-200/k*.62,gy-272/k);L=[r.frame(i/n,g,330,300,k,o) for i in range(n)];return L,(hx-o[0])*k,(gy-o[1])*k,dict(fps=0,go=2*g['s']/g['duty']*k)
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.12,.88);TX=(.08,.92)
def walk():return gait('walk',16)
def run():return gait('run',14)
def idle():
    x0,y=feet(1,0);F=row(1,range(7),lambda i:(x0+(cut(1)[i][1][0]-cut(1)[0][1][0]),feet(1,i)[1]),(120,190,330,272),flat=False);return mk(F,[T4]*7,'gi',[3,2,2,2,2,2,2],7)
def low(n,i,ax):return lambda j:None
def lie():
    """sits down with the spear, leans back, turns on his side, asleep"""
    F=[]
    for i in range(7,14):
        g,b=cut(2)[i];F.append(place(2,i,b[0]+b[2]*(.5 if i<9 else .52),b[1]+b[3]-(0 if i<9 else 14 if i==9 else 30)))
    # the drawing between has no arms with it: they lie there already
    m=poly(F[3].shape,[(184,238),(190,238),(207,248),(215,248),(225,246),(240,249),(248,257),(250,266),(258,271.5),(268,275),(280,279),(292,279),(325,300),(322,306),(290,298),(250,297),(245,285),(230,288),(205,284),(196,272),(196,260),(203,252),(184,246)],.5)
    F[2]=over(F[3]*m,cv2.warpAffine(F[2],np.float32([[1,0,9],[0,1,-13]]),(CW,CH)));return F
def liedown():F=lie()[:5];return mk(F,[T2,TW,TW,TW],'gl',[4,4,3,3,1],9,True)
def sleep():
    F=lie()[4:];G=[F[0]]
    for c in F[1:]:c,v=lay(F[0],c,(120,190,330,280),26);print('sleep',round(float(v),2));G.append(c)
    return mk(G,[T4,T4,T4],'gs',[7,5,6],6)
def eat():
    X=lambda i:(cut(3)[i][1][0]+cut(3)[i][1][2]*(.42 if i in(0,1,6) else .36 if i in(2,3,4) else .4),feet(3,i)[1]);F=row(3,range(7),X)
    L,at=loop({i:f for i,f in enumerate(F)},[0,1,2,3,2,3,4,5,6],[TW,TX,TW,TW,TW,TW,TX,TW,T2],'ge');return L,AX,AY,dict(fps=8,o=[int(v) for v in seq(L,at,[4,6,6,6,6,6,14,8,5])])
def die():
    Y=lambda i:(cut(4)[i][1][0]+cut(4)[i][1][2]*.5,cut(4)[i][1][1]+cut(4)[i][1][3]-(0 if i<2 else 22));return mk(D7(4,Y),[T2,TW,TW,TW,T2,TW],'gd',[2,4,4,4,3,3,1],10,True)
def D7(n,at,idx=None):
    # the spear that lies before the kneeling man is a piece of its own on the sheet
    o=[];C=cut(n);C=[c for c in C if c[1][3]>150]
    global _c;_c[n]=C
    return [place(n,i,*at(i)) for i in range(len(C))]
def stance(n):
    """the rear foot stays where it is"""
    def at(i):
        g,b=cut(n)[i];y1=feet(n,i)[1];a=g[...,3]>.9;ys,xs=np.where(a[y1-22:y1-4]);xs=np.sort(xs);j=np.where(np.diff(np.unique(xs))>60)[0];u=np.unique(xs);A=u[:j[0]+1] if len(j) else u;B=u[j[-1]+1:] if len(j) else u;return (A.mean()+B.mean())/2,y1
    return at
def attack():
    F=row(5,range(6),stance(5),None,False);b=stance(6)(6);F.append(place(6,6,*b,False));return mk(F,[TW,TX,TX,TX,TX,TW,T2],'ga',[3,4,1,4,2,3,2],18)
def defend():F=row(6,range(7),stance(6),None,False);return mk(F,[T2,TW,TX,TX,TW,T2,T2],'gp',[4,3,3,5,3,3,3],10)
ALL=dict(idle=idle,walk=walk,run=run,liedown=liedown,sleep=sleep,eat=eat,die=die,attack=attack,defend=defend)
def pack(name,G):
    P={};A_={}
    for k,v in G.items():
        L,ax,ay,o=v;L,x,y=crop(L,ax,ay);h,w=L[0].shape[:2];n=len(L);c=max(1,min(n,int(round((n*h/w)**.5))));
        while w*c>2040:c-=1
        r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32)
        for i,f in enumerate(L):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
        a=sh[...,3:].clip(0,1);a[a<.012]=0;rgb=np.where(a>0,sh[...,:3]/np.maximum(a,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=84,alpha_quality=90,method=6)
        A=dict(n=n,c=c,w=w,h=h,ax=round(float(x),1),ay=round(float(y),1));o=dict(o)
        if 'go' in o:o['go']=round(float(o['go']),1)
        A.update(o);A_[name+'_'+k]=A;P['beast_'+name+'_'+k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();im.save(D+'parts/%s_%s.webp'%(name,k),'WEBP',quality=84);print(name,k,n,w,h,len(b.getvalue())//1024,'KB',flush=True)
    return A_,P
def strip(L,out,c=8):
    o=[]
    for f in L:o.append(f[...,:3]+(1-f[...,3:])*np.float32((.62,.78,.82)))
    while len(o)%c:o.append(np.ones_like(o[0]))
    cv2.imwrite(out,(np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)])*255).clip(0,255).astype(np.uint8))
if __name__=='__main__':
    w=[a for a in sys.argv[1:] if a!='pack'] or ([] if 'pack' in sys.argv else list(ALL))
    for q in w:
        v=ALL[q]();pickle.dump(v,open(D+'parts/g_%s.pkl'%q,'wb'));L,ax,ay,o=v;L2,_,_=crop(L,ax,ay);strip(L2,D+'guard/s_%s.png'%q);print(q,len(L),L2[0].shape,o,flush=True)
    if len(w)==len(ALL) or 'pack' in sys.argv:pickle.dump(pack('drg',{q:pickle.load(open(D+'parts/g_%s.pkl'%q,'rb')) for q in ALL}),open(D+'parts/drg.pkl','wb'))
