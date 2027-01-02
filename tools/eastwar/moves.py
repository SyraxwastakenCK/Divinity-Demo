"""The movements of the king, the royal guard, the samurai, the ninja, the archer and the swordsman of the medieval east, made of the player's drawings
   -> parts/<set>.pkl (pack.py writes the game's files). Walking and running: one drawn figure whose leg is cut at the joints and stepped (Strider, tools/desertfolk/rig.py).
   Standing and eating: the drawn pictures with in-betweens (rife). Blows, parries, falls, lying down: bones.py between the drawn poses.   moves.py ekg egd esm enj ear emw"""
import os,sys,pickle
H_=os.path.dirname(os.path.abspath(__file__));os.environ.setdefault('EASTWAR','/tmp/claude-0/s/365600678939/scratchpad/ew');os.environ['DESERTFOLK']=os.environ['EASTWAR']
sys.path.insert(0,H_)
import cv2,numpy as np
import place as PL
from place import pose as raw,CW,CH,AX,AY,BG
import joints as JT,bones as BN
D=os.environ['EASTWAR']+'/'
sys.path.insert(1,os.path.join(H_,'..','desertfolk'));sys.path.insert(2,os.path.join(H_,'..','dragontool'))
_a=sys.argv;sys.argv=['x']
import rig as RG
from rig import Strider,over,poly,SI,CO,T_,bodyf,R
from dlib import rife
sys.argv=_a
TRY=os.environ.get('TRY','')   # only films, quickly, to look at
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.12,.88);N=()
# ---- standing still and eating
def shift(f,dx,dy=0):return cv2.warpAffine(f,np.float32([[1,0,dx],[0,1,dy]]),(CW,CH),flags=cv2.INTER_LINEAR) if dx or dy else f
def lay(ref,im,bx,r=46):
    """im moved sideways so that what lies in the box of ref lies in the same place"""
    x0,y0,x1,y1=bx;on=lambda f:f[...,:3]+(1-f[...,3:])*.75;g=np.full((CH,CW+2*r,3),.75,np.float32);g[:,r:-r]=on(im);q=cv2.matchTemplate(g[y0:y1,x0:x1+2*r],on(ref)[y0:y1,x0:x1],cv2.TM_CCOEFF_NORMED)[0];p=int(q.argmax())
    a,b,c=q[max(0,p-1)],q[p],q[min(len(q)-1,p+1)];s=.5*(a-c)/(a-2*b+c) if 0<p<len(q)-1 and a-2*b+c else 0;return shift(im,r-p-s),float(q[p])
def row(n,r,I,bx,how='feet',ref=None,full=0):
    F=[];v=[]
    for i in I:
        f=raw(n,r,i,how,full=full)
        if F or ref is not None:f,q=lay(F[0] if F else ref,f,bx);v.append('%.2f'%q)
        F.append(f)
    print(n,r,'laid',*v,flush=True);return F
def seq(F,mid,tag,hold,fps,loop=True,**k):
    at=[];O=[]
    for i,f in enumerate(F):
        at.append(len(O));O.append(f)
        if (i<len(F)-1 or loop) and mid[i] and not TRY:O+=rife(f,F[(i+1)%len(F)],list(mid[i]),'%d%s%d'%(os.getpid(),tag,i))
    o=[]
    if TRY:return O,AX,AY,dict(fps=fps,o=list(range(len(O))))
    for i,h in enumerate(hold):o+=[at[i]]*h+list(range(at[i]+1,at[i+1] if i+1<len(at) else len(O)))
    d=dict(fps=fps,o=o,**k)
    if not loop:d['once']=1
    return O,AX,AY,d
def breathe(f,n,top,bot,amp=1.2,wide=.012,nod=.3):
    yy,xx=np.mgrid[0:CH,0:CW].astype(np.float32);a=f[...,3];cx=float((a*xx).sum()/a.sum());t=np.clip((bot-yy)/max(1,bot-top),0,1.15);t=t*t*(3-2*np.minimum(t,1));c=np.exp(-((yy-(top*.55+bot*.45))/(.3*(bot-top)))**2);o=[]
    for i in range(n):s=.5-.5*np.cos(2*np.pi*i/n);o.append(cv2.remap(f,(xx-(xx-cx)*wide*s*c-nod*s*t*t).astype(np.float32),(yy+amp*s*t).astype(np.float32),cv2.INTER_LINEAR))
    return o
def still(f,n,top,bot,amp,fps,**k):return breathe(f,n,top,bot,amp,**k),AX,AY,dict(fps=fps,o=list(range(n)))
# ---- blows, parries, falls
class Q:
    """a drawn pose on the canvas with its joints; x: where the middle of the two feet (or foot: 'l' the left one, 'r' the right one, 'w' the waist) stands, from the middle of the floor"""
    def __init__(s,n,r,i,how='feet',x=None,by='m',rise=0,full=1):
        s.f=raw(n,r,i,how,full=full);s.c=raw(n,r,i,how);s.p=JT.at('%s.%d.%d'%(n,r,i));s.name='%s.%d.%d'%(n,r,i);s.c,s.arc=BN.noarc(s.c,s.p)
        if x is not None or rise:
            p=s.p;a={'m':(p[11]+p[13])/2,'l':min(p[11],p[13],key=lambda q:q[0]),'r':max(p[11],p[13],key=lambda q:q[0]),'w':p[3]}[by];dx=AX+x-a[0] if x is not None else 0;s.f=shift(s.f,dx,-rise);s.c=shift(s.c,dx,-rise);s.p=p+np.float32([dx,-rise])
ease={'':lambda t:t,'<':lambda t:t**1.6,'>':lambda t:1-(1-t)**1.6,'~':lambda t:t*t*(3-2*t)}
CA={}
def hurt(q,fps=14,kind='blade',**k):
    """struck: the same drawing thrown back"""
    m=BN.recoil(q.p,**k);f=[BN.go(q.c,q.p,q.p*(1-t)+m*t,1.25,kind,None,CA) for t in(.55,1,.75,.35)];return [q.f]+f,AX,AY,dict(fps=fps,once=1,o=[1,2,2,2,3,4,0])
def film(L,fps,**k):
    """L: [pose, held for, pictures to the next, how ('' even, '<' faster, '>' slower, '~' softly), {name, turn, roll, swing}]"""
    O=[];o=[];mark={};kind=k.pop('kind','blade');near=k.pop('near',.72);cl=lambda q:getattr(q,'c',q.f)
    for i,q in enumerate(L):
        p,h,m=q[:3];e=q[3] if len(q)>3 else '';z=dict(q[4]) if len(q)>4 else {}
        if 'name' in z:mark[z.pop('name')]=len(o)
        o+=[len(O)]*h;O.append(p.f)
        if m:
            T=[ease[e]((j+1)/(m+1)) for j in range(m)][z.pop('skip',0):][:z.pop('cut',99)];m=len(T);b_=L[i+1][0];aa,ab=getattr(p,'arc',0),getattr(b_,'arc',0)
            if 'turn' not in z and (aa>0)!=(ab>0):z['turn']=1.1 if ab else -.1
            G=BN.between(cl(p),cl(L[i+1][0]),p.p,L[i+1][0].p,T,**{**dict(kind=kind,near=near,cache=CA),**z});o+=range(len(O),len(O)+m);O+=G
    d=dict(fps=fps,o=o,once=1,**k)
    for n,v in mark.items():d[n]=v
    return O,AX,AY,d
def glue(a,b):
    """one film goes on into the next"""
    n=len(a[0]);d=dict(a[3]);m=len(d['o']);d['o']=list(d['o'])+[i+n for i in b[3]['o']];[d.__setitem__(k,v+m) for k,v in b[3].items() if k in('hit','atS')];return a[0]+b[0],AX,AY,d
# ---- who walks and runs, marked on the common canvas: hem, outline of the front leg, hip-knee-ankle-toe, the two hips, forearms (outline, elbow, hand, swing, moment, what was behind them)
P_=lambda s:[tuple(float(v) for v in q.split(',')) for q in s.split()]
def G_(s,lift,heel,duty,lo,hi,b,r,x,l,**k):return dict(duty=duty,s=s,lift=lift,heel=heel,toe=T_(lo,hi),body=bodyf(b,r,x,l),**k)
def rn(s,lift,b,l,duty=.37):return dict(duty=duty,s=s,lift=lift,heel=s*.28,off=s*.15,toe=lambda x,sw,h:(44*max(0,-x-.2)-14*max(0,x-.3) if sw==0 else 62*sw*max(0,.58-x*.73))-16,body=lambda u:(b*CO(2*(u-.17))-1,2*SI(2*u+.1),0,l*SI(2*u+.2)))
WALK=dict(
 ekg=dict(d=('k0',1,0),hem='220,345 264,345 270,342 276,348 288,351 300,355 320,358 341,356 352,350 357,346',leg='341,352 350,350 356,346 364,345 366,350 362,356 350,358 342,358',J='330,250 338,303 346,353 363,350',hips='318,250 330,250',drop=2,up=27,sway=4.5,waist=245,g=G_(15,4.6,3.9,.68,24,20,1.1,.5,.8,.8),arms=[]),
 egd=dict(d=('g0',1,4),hem='225,336 273,336 280,333 281,311 300,321 314,325 318,318 332,325 341,316 348,319 356,315',leg='331,320 345,312 356,314 352,320 350,330 351,342 356,351 366,350 366,354 352,360 337,359 336,345 334,328',J='330,262 340,311 344,351 362,352',hips='313,262 326,262',drop=3,up=34,sway=1.4,waist=255,rise=38,g=G_(20,7,6,.63,30,28,1.7,.7,.8,1.2),
   arms=[('343,243 352,239 362,252 368,266 364,277 352,272 351,262 346,255','350,244','360,268',10,.75,'')]),
 esm=dict(d=('s0',1,2),hem='240,302 277,302 278,300 290,307 304,310 309,303 312,302 335,304 340,303 345,305 351,300',leg='313,303 335,303 347,302 347,318 350,335 352,346 366,344 369,347 356,357 343,359 341,350 334,340 328,325 320,318',J='325,262 340,314 349,347 365,348',hips='313,262 325,262',drop=3,up=30,sway=1,waist=255,rise=38,g=G_(22,8.5,6,.63,30,28,1.8,.8,.8,1.2),
   arms=[('271,244 284,240 292,255 300,262 302,272 294,278 286,274 280,262 273,252','277,243','296,270',7,.25,'287,262 304,256 304,280 286,280')]),
 enj=dict(d=('n0',1,2),hem='250,318 288,318 289,300 299,300 306,297 315,297 318,284 324,286 336,293 341,293',leg='304,298 316,296 318,284 337,292 342,300 346,315 343,322 346,340 352,346 365,347 365,352 355,358 341,360 338,350 330,335 325,322 321,310 312,303',J='319,262 336,312 345,350 362,350',hips='311,263 320,262',drop=3,up=24,sway=1,waist=262,rise=38,g=G_(25,9,7,.6,34,34,1.2,.6,.8,1),
   arms=[('272,256 284,253 287,270 286,290 270,290 270,272','279,255','278,288',10,.25,''),('345,266 352,262 362,271 368,277 366,288 354,287 352,278 344,272','346,266','361,281',9,.75,'')]),
 ear=dict(d=('a0',1,1),hem='250,300 285,300 288,298 300,303 315,307 328,305 330,300 344,298',leg='328,302 344,298 346,308 348,318 344,325 349,340 352,347 368,346 370,350 360,357 343,360 341,348 334,335 331,326 325,322 326,310',J='325,262 338,318 348,350 366,350',hips='309,263 321,262',drop=3,up=34,sway=1.5,waist=258,rise=38,g=G_(20,7,6.5,.62,32,30,1.8,.8,.8,1.2),arms=[]),
 emw=dict(d=('m0',1,2),hem='270,305 283,305 292,310 308,313 313,302 325,307 334,302 338,299 348,307 354,302',leg='327,306 334,302 340,299 348,306 353,304 352,318 352,330 355,342 362,346 371,345 371,350 358,356 346,358 343,345 336,332 334,325 331,318 329,310',J='325,262 342,314 350,349 368,349',hips='313,262 325,262',drop=3,up=32,sway=1.2,waist=258,rise=38,g=G_(23,8.5,6.5,.62,32,30,1.8,.8,.8,1.2),
   arms=[('275,250 289,247 289,265 292,278 286,285 278,280 276,265','282,248','286,280',9,.25,'286,262 296,260 296,286 284,286'),('345,243 352,238 358,252 363,268 361,278 350,276 350,266','349,243','356,272',9,.75,'')]))
RUN=dict(
 egd=dict(d=('g1',0,0),hem='215,322 249,322 252,302 272,302 276,305 290,321 304,327 312,317 315,320 326,329 340,321 342,300 352,300 354,312 360,318 368,311',leg='341,298 352,298 356,312 361,318 363,330 366,342 372,347 381,343 383,350 372,357 358,360 355,345 348,333 342,322',J='329,262 352,317 362,350 380,349',hips='318,262 330,262',drop=1.5,up=34,sway=2.4,waist=262,rise=38,g=rn(34,26,4,1.6),
   arms=[('353,239 366,245 380,243 383,256 372,262 364,258 353,252','356,246','374,252',12,.75,'')]),
 esm=dict(d=('s1',0,2),hem='205,300 232,300 234,298 250,308 259,313 264,303 270,303 285,305 296,303 300,300 309,307 318,300',leg='277,306 285,304 300,300 316,302 317,310 316,330 317,345 332,345 335,349 322,357 308,360 306,350 301,340 297,324 288,318',J='291,262 309,317 313,350 332,348',hips='281,263 291,262',drop=1.5,up=34,sway=2,waist=262,rise=38,g=rn(35,28,4,1.6),
   arms=[('229,240 243,238 246,260 248,276 236,280 231,262','237,241','241,272',14,.25,'241,264 253,262 253,282 236,282'),('312,246 322,241 340,238 340,254 320,260 308,258','313,251','334,246',13,.75,'')]),
 enj=dict(d=('n1',0,2),hem='205,295 236,295 252,299 260,294 264,298 270,294 276,284 290,284 296,286 303,290',leg='262,297 275,285 290,282 303,289 309,303 312,315 308,322 312,340 317,345 335,344 336,349 325,356 309,360 305,348 296,335 292,325 288,320 283,308 270,300',J='284,262 301,315 312,350 332,348',hips='265,264 276,262',drop=1.5,up=14,sway=2.4,waist=268,rise=38,g=rn(40,32,4.4,2.2,.34),
   arms=[('229,238 241,240 238,256 236,272 222,272 220,260','236,240','228,268',16,.25,''),('313,252 325,245 326,238 340,238 343,255 330,262 318,266','316,257','336,247',15,.75,'')]),
 ear=dict(d=('a1',0,2),hem='240,300 251,300 262,307 276,311 281,303 286,304 290,298 302,297 310,297',leg='284,305 300,296 310,297 311,308 314,318 311,325 315,340 320,347 333,345 334,350 325,356 311,360 308,350 302,335 298,328 293,320 292,312',J='291,262 304,316 315,350 331,348',hips='279,264 291,262',drop=1.5,up=34,sway=2.6,waist=262,rise=38,g=rn(37,30,4.2,1.8),
   arms=[('248,240 262,235 262,252 266,262 262,272 250,272 252,255','255,241','256,268',12,.25,'249,255 267,250 267,276 248,276')]),
 emw=dict(d=('m1',0,1),hem='235,300 245,298 258,308 270,313 276,302 283,290 290,295 292,299 303,304 310,299',leg='281,296 290,296 303,303 310,300 312,312 312,322 314,335 318,346 333,344 334,349 325,355 311,360 307,347 300,335 295,325 291,322 290,312 284,304',J='290,264 304,317 314,350 331,348',hips='279,265 290,264',drop=1.5,up=34,sway=2.2,waist=264,rise=38,g=rn(36,29,4.2,1.7),
   arms=[('239,240 252,238 251,256 251,272 240,274 236,268','246,240','244,270',14,.25,''),('314,250 325,243 328,236 340,235 343,248 330,256 318,262','315,252','335,243',13,.75,'')]))
def big(n,r,i,z=2):
    """a drawing z times as large as on the common canvas"""
    f,c,b,_=PL.cut(n)[r][i];k=PL.scale(n,r);ax=PL.feet(c[...,3],b,k);ay=b[1]+b[3]-1;h=cv2.GaussianBlur(c,(0,0),.36/(k*z)) if k*z<.9 else c
    return cv2.warpAffine(h,np.float32([[k*z,0,(AX-ax*k)*z],[0,k*z,(AY-ay*k)*z]]),(CW*z,CH*z),flags=cv2.INTER_CUBIC).clip(0,1)
def whole(o):
    """a boot that is bent opens at the instep: closed again with the leather round it"""
    a=o[...,3];c=cv2.morphologyEx(a,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)));c=np.maximum(a,np.clip(cv2.GaussianBlur(c,(0,0),1.1)*1.6-.45,0,1));h=np.clip(c-a,0,1)
    if h.max()<.05:return o
    s=(a>.9)[...,None].astype(np.float32);w=cv2.GaussianBlur(s,(0,0),2.2)[...,None] if s.ndim==3 else s;col=cv2.GaussianBlur(o[...,:3]*s,(0,0),2.2)/np.maximum(w,1e-4);q=o.copy();q[...,:3]+=col*h[...,None];q[...,3]=c;return q
def gait(k,run=0,n=16):
    if TRY:return [raw(*((RUN if run else WALK)[k]['d']))],AX,AY,dict(fps=0)
    q=(RUN if run else WALK)[k];Z=2;f=np.ascontiguousarray(big(*q['d'],Z));S=lambda s:[(x*Z,y*Z) for x,y in P_(s)];g=dict(q['g']);L=[]
    for a,j,e,sw,ph,un in q['arms']:
        m=poly(f.shape,S(a),.7);A=f*cv2.dilate(poly(f.shape,S(a),.7),np.ones((7,7),np.uint8)).reshape(*f.shape[:2],1);E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r));hole=cv2.dilate((m[...,0]>.02).astype(np.uint8),E(5));f=f*(1-m);al=(f[...,3]>.5).astype(np.uint8)
        # slivers of the arm that stayed on the body go
        thin=(f[...,3]>0)&(cv2.dilate(hole,E(13))>0)&(cv2.dilate(cv2.morphologyEx(al,cv2.MORPH_OPEN,E(9)),E(5))==0);f[thin]=0
        if un:   # what the arm hid is painted in from around it, as far as there is cloth on both sides of it
            u=(hole>0)&(poly(f.shape,S(un),0)[...,0]>.5)&(cv2.morphologyEx((f[...,3]>.5).astype(np.uint8),cv2.MORPH_CLOSE,E(41))>0);rgb=(np.where(f[...,3:]>.3,f[...,:3]/np.maximum(f[...,3:],.05),0).clip(0,1)*255).astype(np.uint8);rgb=cv2.inpaint(rgb,(f[...,3]<.95).astype(np.uint8),5,cv2.INPAINT_TELEA).astype(np.float32)/255;f[u]=np.dstack([rgb,np.ones(rgb.shape[:2],np.float32)])[u]
        L.append((A,S(j)[0],S(e)[0],sw,ph))
    Strider.SOFT=16;h=tuple(S(q['hips']));r=Strider(f,S(q['hem']),S(q['leg']),S(q['J']),hips=h,drop=q['drop']*Z,up=int(q['up']*Z),sway=q['sway']*Z,waist=q['waist']*Z,layer=L);r.rise=q.get('rise',0)*Z
    for sk in(r.leg,r.far):sk.put=(lambda P:lambda *a:whole(P(*a)))(sk.put)
    for v in('s','lift','heel','off'):
        if v in g:g[v]=g[v]*Z
    bo=g['body'];g['body']=lambda u:(lambda b:(b[0]*Z,b[1],b[2]*Z,b[3]*Z))(bo(u))
    O=[r.frame(i/n,g,CW,CH,1/Z,(0,0)) for i in range(n)];y=r.J[3][1]/Z+q['drop']+2;x=(h[0][0]+h[1][0])/2/Z+q['g'].get('off',0)*.5
    return O,x,y,dict(fps=0,go=2*q['g']['s']/q['g']['duty'])
# ---- the sets
def king():
    M={};n='k0';M['walk']=gait('ekg');F=row('k0',0,range(5),(240,300,400,362));M['idle']=seq(F,[T4]*5,'ki',[8,6,8,6,7],6);f0=Q('k0',0,0)
    S=row('k1',1,range(5),(230,180,300,362),'box');M['sit']=seq(S,[T3]*5,'ks',[9,6,7,6,8],6)
    E=row('k1',0,range(5),(190,290,420,362),'box');M['meal']=seq(E,[T3,T3,T3,TW,TW],'ke',[4,3,5,5,6],7)
    M['attack']=film([(Q('k2',0,0,x=0),2,3,'~'),(Q('k2',0,1,x=0),2,2,'<',dict(swing=0)),(Q('k2',0,2,x=6),2,3,''),(Q('k2',0,3,x=6),2,3,'~',dict(turn=1.1)),(Q('k2',0,0,x=0),1,0)],15)
    d=Q('k2',0,0,x=0);b=breathe(d.f,8,160,350,1.2);M['defend']=(b,AX,AY,dict(fps=9,once=1,o=[0,0,1,2,3,4,5,6,7,0]))
    K=[Q('k2',1,0,x=0),Q('k2',1,1,'box',x=-14,by='w'),Q('k2',1,2,'box',x=-6,by='w'),Q('k2',1,3,'box',x=-30,by='w'),Q('k2',1,4,'box',x=-30,by='w')]
    M['hurt']=film([(f0,1,2,'>'),(K[0],3,3,'~'),(f0,1,0)],13)
    M['die']=film([(K[0],3,4,'<'),(K[1],2,4,''),(K[2],2,5,'<'),(K[3],2,4,'~'),(K[4],1,0)],13)
    M['liedown']=film([(f0,1,6,'~'),(K[1],1,4,''),(K[2],1,5,'~',dict(atS=0) and {}),(K[3],1,4,'~'),(K[4],1,0)],12,film=1)
    M['sleep']=still(K[4].f,12,285,356,1.5,4.2,wide=.004,nod=0);return M
def guard():
    M={};M['walk']=gait('egd');M['run']=gait('egd',1);F=row('g0',0,range(5),(270,290,370,362));M['idle']=seq(F,[T4]*5,'gi',[9,6,8,6,7],6);f0=Q('g0',0,0)
    E=row('g1',1,range(5),(280,290,380,362),ref=None);M['meal']=seq(E,[N,T3,N,T3,N],'ge',[7,5,6,6,6],7)
    A=[Q('g2',0,i,x=-62,by='l') for i in range(4)];R_=Q('g3',0,4,x=-62,by='l');M['attack']=film([(A[0],2,2,'~'),(A[1],3,2,'<'),(A[2],3,3,''),(A[3],2,3,'~'),(R_,2,0)],15,kind='shaft')
    B=[Q('g3',0,i,x=-62,by='l') for i in range(4)];M['attack2']=film([(B[0],1,3,'~'),(B[1],3,2,'<'),(B[2],2,3,''),(B[3],2,3,'~'),(R_,2,0)],15,kind='shaft')
    b=breathe(R_.f,8,160,350,1.4);M['defend']=(b,AX,AY,dict(fps=10,once=1,o=[0,1,2,3,4,5,6,7,0]))
    L=[Q('g2',1,0,x=0,by='w'),Q('g2',1,1,x=-10,by='w'),Q('g2',1,2,x=-10,by='w'),Q('g2',1,3,'box',x=-30,by='w'),Q('g2',1,4,'box',x=-30,by='w')]
    M['sit']=still(L[0].f,12,195,350,1.3,5);M['sitdown']=film([(f0,1,6,'~'),(L[0],1,0)],14,kind='shaft',film=1)
    M['liedown']=film([(f0,1,6,'~'),(L[0],1,5,'~'),(L[1],1,5,'~'),(L[2],1,6,'~'),(L[3],1,4,'~'),(L[4],1,0)],12,kind='shaft',film=1,atS=7);M['sleep']=still(L[4].f,12,275,352,1.5,4.2,wide=.004,nod=0)
    K=[Q('g3',1,0,x=0),Q('g3',1,1,x=0,by='w'),Q('g3',1,2,'box',x=-4,by='w'),Q('g3',1,3,'box',x=-30,by='w'),Q('g3',1,4,'box',x=-30,by='w')]
    M['hurt']=film([(R_,1,2,'>'),(K[0],2,3,'~'),(R_,1,0)],14,kind='shaft');M['die']=film([(K[0],3,4,'<'),(K[1],2,0),(K[2],2,3,'<',dict(kind='none',cut=1)),(K[3],2,4,'~',dict(kind='none')),(K[4],1,0)],13,kind='shaft');return M
def tip(q,deg,x,y,low):
    """the whole figure tips over about a point"""
    M_=cv2.getRotationMatrix2D((float(x),float(y)),-deg,1);f=cv2.warpAffine(q.f,M_,(CW,CH),flags=cv2.INTER_LINEAR);b=np.where(f[...,3].max(1)>.4)[0].max();d=AY+low-b;f=shift(f,0,d);p=(q.p@M_[:,:2].T+M_[:,2]+np.float32([0,d])).astype(np.float32);return f,p
def samurai():
    M={};M['walk']=gait('esm');M['run']=gait('esm',1);F=row('s0',0,range(5),(270,290,380,362));M['idle']=seq(F,[T4]*5,'si',[9,7,8,6,7],6);f0=Q('s0',0,0)
    E=row('s1',1,range(5),(270,290,380,362));M['meal']=seq(E,[T3,T3,N,N,N],'se',[6,5,7,7,6],7)
    A=[Q('s2',0,i,x=-62,by='l') for i in range(5)];M['attack']=film([(A[0],1,3,'~'),(A[1],2,2,'<'),(A[2],3,2,'<'),(A[3],3,3,'~'),(A[4],2,0)],16)
    B=[Q('s2',1,i,x=-62,by='l') for i in range(5)];M['attack2']=film([(B[0],2,2,'~'),(B[1],3,2,'<',dict(swing=1)),(B[2],2,3,'',dict(swing=-1)),(B[3],3,3,'~'),(B[4],2,0)],16)
    P=[Q('s2',2,i,x=-62,by='l') for i in range(4)];M['defend']=film([(P[0],2,2,'>',dict(turn=1.1)),(P[1],3,2,'~',dict(kind='none')),(P[2],5,0),(P[3],3,0)],15)
    K=row('s3',0,range(5),(230,290,330,362),'box');k=[Q('s3',0,0,'box'),Q('s3',0,3,'box')]
    M['sit']=still(K[0],12,200,345,1.2,5);M['sitdown']=film([(f0,1,7,'~'),(k[0],1,0)],14,film=1);y=seq([K[0],K[1],K[2],K[3]],[T2,T2,T2,N],'sl',[1,1,1,1],9,False);M['liedown']=glue(film([(f0,1,7,'~'),(k[0],1,0)],12,film=1),y);M['liedown'][3]['atS']=8
    M['sleep']=still(K[3],14,210,345,1.6,4.2,wide=.006,nod=.6)
    # struck, he goes down on his knees, and the body falls forward over them
    M['hurt']=hurt(P[0])
    q=type('q',(),{})();z=Q('s3',0,3,'box');q.f=z.f;q.p=z.p[:14]
    g=[]
    for a,low in((12,0),(30,2),(52,3),(68,4),(76,4)):t=type('q',(),{})();t.f,t.p=tip(nosword(q),a,352,352,low);g.append(t)
    w=type('q',(),{})();w.f=nosword(q).f;w.p=q.p
    o=film([(Q('s2',2,0,x=-40,by='l'),3,6,'<'),(w,4,0)],13);n_=len(o[0]);o[0].extend(t.f for t in g);o[3]['o']=list(o[3]['o'])+list(range(n_,n_+5));M['die']=o
    S4=row('s4',0,range(5),(230,290,330,362),'box',ref=K[0]);r=seq(S4,[T3,(.1,.9),T3,T2,N],'sr',[9,7,5,6,1],8,False);M['rite']=r;return M
def nosword(q):
    """the blade that stands beside him in the ground stays where it is"""
    if hasattr(q,'ns'):return q.ns
    f=q.f.copy();m=poly(f.shape,[(353,233),(366,233),(366,300),(362,356),(340,358),(342,340),(351,330),(354,300),(356,270)],.6);t=type('q',(),{})();t.f=BN.crumbs(f*(1-m));t.p=q.p;q.ns=t;return t
def ninja():
    M={};M['walk']=gait('enj');M['run']=gait('enj',1);F=row('n0',0,range(5),(250,290,400,362));M['idle']=seq(F,[T4]*5,'ni',[8,6,8,6,7],7);f0=Q('n0',0,0)
    E=row('n2',0,range(6),(250,300,390,362),'box');M['eat']=seq(E[:5],[T3,T3,N,N,N],'ne',[5,4,6,6,5],7);s=Q('n2',0,5,'box');M['sit']=still(E[5],12,235,350,1.2,5);d=E[5];s.f=d
    M['sitdown']=film([(f0,1,7,'~'),(s,1,0)],15,film=1)
    L=row('n1',1,range(6),(200,280,420,362),'box');l=Q('n2',1,5,'box');M['liedown']=film([(f0,1,7,'~'),(s,1,0)],13,film=1,atS=8);M['liedown']=glue(M['liedown'],cross([s.f,L[0]],5));M['sleep']=seq(L,[T2]*6,'nz',[3]*6,4.5)
    X=-66;A=[Q('n3',0,i,x=X,by='l') for i in range(6)];M['attack']=film([(A[5],1,2,'~'),(A[2],3,2,'<'),(A[3],3,0),(A[4],3,4,'~'),(A[5],2,0)],18)
    B=[Q('n3',1,i,x=X+(0,10,10,0,0)[i],by='l') for i in range(5)];M['attack2']=film([(B[0],2,0),(B[1],2,1,''),(B[2],1,3,'<',dict(swing=1)),(B[3],3,2,'~',dict(turn=1.1)),(B[4],3,0)],18)
    P=[Q('n3',2,i,x=X,by='l') for i in range(5)];M['defend']=film([(P[0],2,1,'~',dict(turn=1.1)),(P[1],3,1,'~',dict(turn=-.1)),(P[2],2,2,'~'),(P[3],2,3,'~'),(P[4],2,0)],16)
    T=[Q('n4',0,i,x=X,by='l') for i in range(5)];M['shoot']=film([(T[0],2,2,'~'),(T[1],3,2,'<'),(T[2],3,2,'~'),(T[3],3,3,'~'),(T[0],2,0)],17)
    V=[Q('n4',1,0,x=-40,by='w'),Q('n4',1,1,'box',x=-22,by='w'),Q('n4',1,2,'box',x=0,by='w'),Q('n4',1,3,'box',x=8,by='w'),Q('n4',1,4,x=30,by='w'),Q('n4',1,5,x=30,by='w')]
    M['roll']=film([(V[0],1,2,'~'),(V[1],1,0),(V[2],1,2,''),(V[3],1,0),(V[4],1,3,'~'),(V[5],1,0)],18)
    U=[Q('n4',2,0,x=-30,by='w'),Q('n4',2,1,'box',x=-20,by='w',rise=24),Q('n4',2,2,'box',x=-6,by='w',rise=46),Q('n4',2,3,'box',x=12,by='w',rise=40),Q('n4',2,4,'box',x=26,by='w')]
    M['flip']=film([(U[0],2,2,'<'),(U[1],1,3,'',dict(roll=-150)),(U[2],1,1,'',dict(roll=-20)),(U[3],1,3,'',dict(roll=-165)),(U[4],3,4,'~'),(Q('n4',1,5,x=26,by='w'),1,0)],18)
    K=[Q('n2',1,0,x=0),Q('n2',1,1,'box',x=0,by='w'),Q('n2',1,2,'box',x=-10,by='w')];D3=[raw('n2',1,i,'box',full=1) for i in(3,5)]
    M['hurt']=hurt(P[4]);a=film([(K[0],3,4,'<'),(K[1],2,0)],14);M['die']=glue(a,cross([K[1].f,D3[0],D3[1]],5));return M
def cross(F,n,fps=12):
    """the one picture goes over into a very different one while it falls: a few flow-made steps"""
    O=[F[0]]
    for a,b in zip(F,F[1:]):O+=rife(a,b,[.06,.94],'%dx%d'%(os.getpid(),len(O)))+[b]
    return O,AX,AY,dict(fps=fps,o=list(range(len(O))))
def archer():
    M={};M['walk']=gait('ear');M['run']=gait('ear',1);F=row('a0',0,range(6),(270,290,370,362));M['idle']=seq(F,[T3]*6,'ai',[8,6,7,6,7,6],6);f0=Q('a0',0,0)
    E=row('a1',1,range(6),(250,290,380,362),'box');M['eat']=seq(E[:4]+[E[5]],[N,N,N,N,N],'ae',[7,7,6,7,6],7);s=Q('a1',1,4,'box');s.f=E[4];M['sit']=still(E[4],12,185,345,1.2,5);M['sitdown']=film([(f0,1,7,'~',dict(turn=.62)),(s,1,0)],14,kind='none',film=1)
    L=[Q('a2',0,1,'box'),Q('a2',0,2,'box'),Q('a2',0,3,'box')];Y=row('a2',0,(3,4,5),(200,260,420,362),'box');M['liedown']=film([(f0,1,7,'~',dict(turn=.62)),(s,1,0)],13,kind='none',film=1,atS=8);M['liedown']=glue(M['liedown'],cross([s.f,L[0].f],3));M['liedown']=glue(M['liedown'],film([(L[0],2,6,'~'),(L[1],2,5,'~'),(L[2],1,0)],13,kind='none'));M['sleep']=seq(Y,[T4]*3,'az',[4]*3,4)
    X=0;A=[Q('a3',0,i,x=X) for i in(0,1,2)]+[Q('a3',0,4,x=X,full=0)];e=noarrow(A[3],[(358,196),(442,196),(442,216),(358,216)],(391,208))
    M['shoot']=film([(A[0],2,3,'~'),(A[1],1,4,'~',dict(swing=-1)),(A[2],4,0),(A[3],1,0),(e,3,4,'~'),(A[0],1,0)],15,kind='none')
    B=[Q('a3',1,1,x=X),Q('a3',1,2,x=X),Q('a3',1,4,x=X,full=0)];e2=noarrow(B[2],[(316,231),(408,220),(408,234),(316,245)],(354,234));M['shoot2']=film([(B[0],2,5,'~',dict(swing=-1)),(B[1],4,0),(B[2],1,0),(e2,3,4,'~'),(B[0],1,0)],15,kind='none')
    c=Q('a3',1,0,x=0);b=breathe(c.f,8,180,350,1.4);M['defend']=(b,AX,AY,dict(fps=10,once=1,o=[0,1,2,3,4,5,6,7,0]))
    K=[Q('a2',1,0,x=0),Q('a2',1,1,x=-10,by='m'),Q('a2',1,2,'box',x=-16,by='w'),Q('a2',1,3,'box',x=-16,by='w'),Q('a2',1,4,'box',x=-16,by='w'),Q('a2',1,5,'box',x=-16,by='w')]
    for w_ in('f','c'):   # the dust under his hand is not part of him
        z=getattr(K[3],w_);c_=z[...,:3]/np.maximum(z[...,3:],.02);du=(poly(z.shape,[(225,310),(256,314),(272,334),(276,362),(225,362)],0)[...,0]>.5)|(poly(z.shape,[(335,318),(372,318),(372,345),(335,345)],0)[...,0]>.5);z[du&(c_.max(2)-c_.min(2)<.16)&(c_.max(2)>.3)]=0;setattr(K[3],w_,BN.crumbs(z))
    M['hurt']=film([(f0,1,2,'>'),(K[0],2,3,'~'),(f0,1,0)],14,kind='none');M['die']=film([(K[0],3,4,'~'),(K[1],2,4,'<'),(K[2],1,3,''),(K[3],2,4,'~'),(K[4],2,4,'~'),(K[5],1,0)],13,kind='none');return M
def noarrow(q,P,hand):
    """the arrow is off: the bow alone"""
    f=q.f.copy();H=f.shape;m=poly(H,P,.5)[...,0];rgb=f[...,:3]/np.maximum(f[...,3:],.02);yy,xx=np.mgrid[0:H[0],0:H[1]].astype(np.float32);keep=np.clip(2.-np.abs(xx-hand[0])/5,0,1)*(np.hypot(xx-hand[0],yy-hand[1])<16);f*=(1-m*(1-keep))[...,None];t=type('q',(),{})();t.f=f;t.p=q.p;return t
def melee():
    M={};M['walk']=gait('emw');M['run']=gait('emw',1);F=row('m0',0,range(6),(270,290,370,362));M['idle']=seq(F,[T3]*6,'mi',[8,6,7,6,7,6],6);f0=Q('m0',0,0)
    E=row('m1',1,range(6),(270,290,370,362));M['meal']=seq(E,[T3,T2,T3,T2,T2,T2],'me',[5,4,5,5,4,4],7)
    X=-62;A=[Q('m3',0,i,x=X,by='l') for i in range(6)];M['attack']=film([(A[5],1,2,'~',dict(turn=1.1,cut=1)),(A[1],3,2,'<',dict(swing=1)),(A[2],3,3,'~'),(A[4],2,4,'~'),(A[5],2,0)],15);M['attack2']=film([(A[5],2,3,'~',dict(cut=1)),(Q('m3',1,0,x=X,by='l'),2,3,'<',dict(cut=1)),(A[3],3,2,'~'),(A[4],3,3,'~'),(Q('m3',1,5,x=X,by='l'),2,0)],15)
    P=[Q('m3',1,i,x=X,by='l') for i in range(6)];M['defend']=film([(P[0],2,0),(P[1],5,0),(P[2],4,0),(P[4],3,2,'~',dict(turn=-.1,skip=1)),(P[5],2,0)],15)
    L=[Q('m2',0,0,'box',x=-6,by='w'),Q('m2',0,1,'box',x=-30,by='w'),Q('m2',0,2,'box',x=-30,by='w')];Y=row('m2',0,(3,4,5),(200,260,420,362),'box');M['sit']=still(L[0].f,12,230,350,1.2,5);M['sitdown']=film([(f0,1,7,'~'),(L[0],1,0)],14,film=1)
    M['liedown']=film([(f0,1,7,'~'),(L[0],1,5,'~'),(L[1],1,5,'~'),(L[2],1,0)],12,film=1,atS=8);M['liedown']=glue(M['liedown'],cross([L[2].f,Y[0]],4));M['sleep']=seq(Y,[T4]*3,'mz',[4]*3,4)
    K=[Q('m2',1,0,x=0),Q('m2',1,1,x=6),Q('m2',1,2,'box',x=-10,by='w'),Q('m2',1,3,'box',x=-10,by='w'),Q('m2',1,4,'box',x=-10,by='w'),Q('m2',1,5,'box',x=-10,by='w')]
    M['hurt']=hurt(P[5]);M['die']=film([(K[0],3,4,'~'),(K[1],2,4,'<'),(K[2],2,4,''),(K[3],2,4,'~'),(K[4],1,3,'~'),(K[5],1,0)],13);return M
SETS=dict(ekg=king,egd=guard,esm=samurai,enj=ninja,ear=archer,emw=melee)
def crop(L,pad=2):
    a=np.max([f[...,3] for f in L],0)>.03;ys=np.where(a.any(1))[0];xs=np.where(a.any(0))[0];return max(0,ys[0]-pad),min(a.shape[0],ys[-1]+1+pad),max(0,xs[0]-pad),min(a.shape[1],xs[-1]+1+pad)
def strip(k,q,L,o,c=9,n=99):
    y0,y1,x0,x1=crop(L);P=[L[i][y0:y1,x0:x1] for i in range(min(n,len(L)))];P=[p[...,:3]+(1-p[...,3:])*BG for p in P]
    while len(P)%c and len(P)>c:P.append(np.ones_like(P[0])*BG)
    im=np.vstack([np.hstack(P[i:i+c]) for i in range(0,len(P),c)]) if len(P)>c else np.hstack(P);cv2.imwrite(D+'v/m_%s_%s.jpg'%(k,q),(im*255).clip(0,255).astype(np.uint8))
if __name__=='__main__':
    os.makedirs(D+'parts',exist_ok=True)
    for k in sys.argv[1:]:
        M=SETS[k]();out={}
        for q,(L,ax,ay,o) in M.items():
            L=[f.clip(0,1).astype(np.float32) for f in L];y0,y1,x0,x1=crop(L);out[q]=([f[y0:y1,x0:x1] for f in L],None,ax-x0,ay-y0,o);strip(k,q,L,o)
        TRY or pickle.dump(out,open(D+'parts/%s.pkl'%k,'wb'));print(k,{q:(len(v[0]),v[0][0].shape[:2]) for q,v in out.items()},flush=True)
