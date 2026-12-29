"""All movements of the people of the medieval desert -> parts/*.pkl (join.py writes dist/assets_15.js).   export.py nm | nw | pm | pw | old"""
import json,base64,pickle,io
from rig import *
import rig
from PIL import Image
D=os.environ['SLAVEART']+'/'
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.14,.86);TX=(.08,.92)
CW,CH=384,256   # sides that 32 divides: the maker of in-betweens wants them
def base(n,i,s,ax=None,up=0,fy=0):
    f,b,_=sheet(n)[i];g=clean(f,b,up) if up else f;return put(g,b,CW,CH,b[0]+b[2]/2 if ax is None else ax,b[1]+b[3]-fy,s)
def row(n,idx,s,ax,box,up=0,r=70,chain=False,flat=False,step={}):
    """the pictures of one movement; every one laid over the first (chain: over the one before) by what is in the box"""
    F=[]
    for k,i in enumerate(idx):
        c=base(n,i,s,ax if k==0 else None,up)
        if k:c,v=lay(F[-1] if chain else F[0],c,step.get(i,box),r,flat);print(n,i,round(float(v),2),flush=True)
        F.append(c)
    return F
def gait(w,n=16):
    r=getattr(rig,w)();g=rig.G[w];k=rig.K[w];o=ORG[w];L=[r.frame(i/n,g,196,236,k,o) for i in range(n)];y=r.J[3][1]+r.drop+(4 if w!='elder' else 12);return L,((r.hips[0][0]+r.hips[1][0])/2+g.get('off',0)*.5-o[0])*k,(y-o[1])*k,dict(fps=0,go=2*g['s']/g['duty']*k)
AX,AY=CW/2,CH-14
def seq(L,at,hold,back=False):
    a=at+[len(L)];o=[]
    for i,h in enumerate(hold):o+=[at[i]]*h+(list(range(at[i]+1,a[i+1])) if i<len(at) else [])
    return o
def once(F,mid,tag,hold,fps):
    L,at=loop({i:f for i,f in enumerate(F)},list(range(len(F))),mid+[None],tag,False);return L,AX,AY,dict(fps=fps,once=1,o=seq(L,at,hold))
def round_(F,mid,tag,hold,fps):
    L,at=loop({i:f for i,f in enumerate(F)},list(range(len(F))),mid,tag);return L,AX,AY,dict(fps=fps,o=seq(L,at,hold))
def still(f,n,top,bot,amp,fps,wide=.012,nod=.4):return breathe(f,n,top,bot,amp,wide,nod),AX,AY,dict(fps=fps)
def noble(who):
    m=who=='nm';G={};K=rig.K['nobleman' if m else 'noblewoman'];G['walk']=gait('nobleman' if m else 'noblewoman')
    G['idle']=still(base(0,2 if m else 1,200/1066*1.03 if m else 200/1032),14,45,180,1.4,5,.013,.5)
    q=1 if m else 4;k=K/.98;F=row(q,[5,6,7,8,9],k,b0(q,5,m),(70,205,130,240) if m else (70,190,300,238),0)
    G['sitdown']=once(F,[TW,T2,T2,T2],who+'s',[1,2,2,2,1],11)
    G['sit']=round_([F[3],F[4]],[T4,T4],who+'t',[14,22],7)
    q=2 if m else 5;k=K/(1.06 if m else 1.08);E=row(q,[0,1,2,3] if m else [0,1,2,3,4],k,b0(q,0,m),(60,150,300,240),0)
    G['eat']=round_(E,[TW,T3,TW,T3] if m else [TW,T3,T3,T3,T3],who+'e',[5,2,7,5] if m else [5,2,6,6,4],7)
    k=K/.98;B=row(q,[5,6,7,8,9],k,b0(q,5,m),(60,190,300,240),0,chain=True,step={7:(60,130,140,240)} if m else {})
    G['liedown']=once(B[:3],[T2,TW],who+'l',[1,4,1],7);G['sleep']=round_([B[3],B[4]],[T4,T4],who+'z',[6,6],3.2)
    F=row(3 if m else 6,[0,1,2,3,4],K,None,(60,60,320,240),0,chain=True,flat=True)
    G['die']=once(F,[TW,TW,TW,T2],who+'d',[2,2,1,2,1],9);return G
def b0(q,i,m):
    """where the feet are, not the middle of the seat"""
    x,y,w,h=sheet(q)[i][1];return {(1,5):x+w*.66,(2,0):x+w*.45,(2,5):x+w*.55,(4,5):x+w*.62,(5,0):x+w*.42,(5,5):x+w*.5}[(q,i)]
def common(who):
    m=who=='pm';G={};K=rig.K['peasant' if m else 'villager'];G['walk']=gait('peasant' if m else 'villager');G['run']=gait('jogger' if m else 'runaway')
    G['idle']=still(base(0,3 if m else 0,200/(984 if m else 997)),14,45,180,1.4,5,.013,.5)
    if m:
        F=row(7,[5,6,7,8,9],K/1.02,None,(150,60,230,240),.12,chain=True,flat=True);G['sitdown']=once(F,[T2,TW,T2,T2],who+'s',[1,2,2,1,1],11);G['sit']=round_([F[3],F[4]],[T4,T4],who+'t',[14,18],6)
        G['gather']=round_([F[0],F[1]],[T4,T4],who+'g',[2,5],8)
        E=row(8,[5,6,7,8,9],K/1.03,None,(130,150,250,240),.12,flat=True);G['eat']=round_(E,[TW,T3,T3,TW,TW],who+'e',[5,2,7,4,6],7)
        B=row(9,[0,1,2,3,4],K,None,(90,170,190,240),.16,chain=True,flat=True);G['liedown']=once(B[:3],[TW,T2],who+'l',[2,3,1],8);G['sleep']=round_([B[3],B[4]],[T4,T4],who+'z',[6,6],3.2)
        F=row(9,[5,6,7,8,9],K,None,(90,60,320,240),.13,chain=True,flat=True);G['die']=once(F,[TX,TW,TW,T2],who+'d',[2,1,1,2,1],10)
    else:
        F=row(10,[6,7,8,9,10,11],K/1.01,None,(140,60,250,240),0,chain=True,flat=True);G['sitdown']=once(F,[TW,T2,TW,T2,T2],who+'s',[1,2,2,1,1,1],12);G['sit']=round_([F[4],F[5]],[T3,T3],who+'t',[16,16],6)
        G['gather']=round_([F[1],F[2]],[T4,T4],who+'g',[3,5],8)
        E=row(11,[6,7,8,9,10,11],K,None,(120,170,260,240),0);G['eat']=round_(E,[T3]*6,who+'e',[5,3,3,5,4,6],7)
        B=row(12,[6,7,9,10,11],K,None,(90,170,190,240),0,chain=True,flat=True);G['liedown']=once(B[:3],[TX,T2],who+'l',[3,3,1],8);G['sleep']=round_([B[3],B[4]],[T4,T4],who+'z',[6,6],3.2)
        F=row(12,[0,1,2,3,4,5],K/1.03,None,(90,60,320,240),0,chain=True,flat=True);G['die']=once(F,[TW,TW,T2,TW,T2],who+'d',[2,2,1,1,2,1],10)
    G['work']=work(who);return G
def work(who):
    """the arm is raised and the hammer comes down"""
    m=who=='pm';n=18;K=rig.K['peasant' if m else 'villager'];org=(1590,205) if m else (560,265)
    if m:
        f,b,_=cells(7)[3];f=clean(f,b,.13);P=[(1838,396),(1846,384),(1862,384),(1880,440),(1892,480),(1915,560),(1912,590),(1874,590),(1862,545),(1838,508),(1842,470),(1850,440)];B=[(1851,408),(1866,488),(1892,570)];foot=(1765,800)
    else:
        f,b,_=cells(10)[1];P=[(792,432),(798,426),(808,436),(820,505),(842,575),(842,600),(815,598),(802,560),(788,528),(790,490),(794,450)];B=[(800,450),(806,516),(828,590)];foot=(728,780)
    q=poly(f.shape,P,.7);A=f*q;f=f*(1-q);sk=Skin(A,[(B[0],B[1]),(B[1],B[2])]);l1=np.hypot(*np.subtract(B[1],B[0]));l2=np.hypot(*np.subtract(B[2],B[1]));ys,xs=np.where(f[...,3]>0);o=[];s=l2/84
    H,W=236,230
    for i in range(n):
        u=i/n;t=(u/.55) if u<.55 else 1-(u-.55)/.11 if u<.66 else 0;t=min(1,max(0,t));t=t*t*(3-2*t) if u<.55 else t;rec=np.sin(np.clip((u-.66)/.2,0,1)*np.pi)*.1;t+=rec
        a1=R(58+(6-58)*t);a2=R(14+(-88-14)*t);a3=R(30+(-150-30)*t);r=R(4.5-7*t);C=foot;mv=lambda x,y:(C[0]+(x-C[0])*np.cos(r*w(y))-(y-C[1])*np.sin(r*w(y)),C[1]+(x-C[0])*np.sin(r*w(y))+(y-C[1])*np.cos(r*w(y)));w=lambda y:np.clip((C[1]-y-170*s)/(170*s),0,1)
        X,Y=mv(xs*1.,ys*1.);c=splat(f,xs,ys,X-org[0],Y-org[1],W,H,K);p0=np.array(mv(np.array(B[0][0]*1.),np.array(B[0][1]*1.)));p1=p0+l1*np.array([np.cos(a1),np.sin(a1)]);p2=p1+l2*np.array([np.cos(a2),np.sin(a2)]);d=np.array([np.cos(a3),np.sin(a3)]);e=np.array([-d[1],d[0]]);g=p1+(p2-p1)*1.06
        v=lambda p:((p[0]-org[0])*K*4,(p[1]-org[1])*K*4);T=np.zeros((H*4,W*4,4),np.uint8);Z=lambda *p:np.int32([v(x) for x in p])
        for col,ww in(((10,14,20,255),30),((42,74,112,255),17)):cv2.polylines(T,[Z(g-d*26*s,g+d*88*s)],False,col,int(ww*s*K*4/2.4*1.25),cv2.LINE_AA)
        h=g+d*92*s
        for col,x,y in(((12,12,14,255),17,33),((92,96,100,255),11,27),((140,146,150,255),5,24)):cv2.fillPoly(T,[Z(h-d*x*s-e*y*s,h+d*x*s-e*y*s,h+d*x*s+e*y*s,h-d*x*s+e*y*s)],col,cv2.LINE_AA)
        T=cv2.resize(T.astype(np.float32)/255,(W,H),interpolation=cv2.INTER_AREA);T[...,:3]=np.minimum(T[...,:3],T[...,3:]);c=over(T,c) if t<.5 else over(c,T)
        o.append(over(sk.put([(p0,p1),(p1,p2)],W,H,K,org),c))
    return o,(foot[0]-org[0])*K,(foot[1]+(-4 if m else 0)-org[1])*K,dict(fps=17,hit=12)
def old(who):
    G={'walk':gait('elder')};f,b,_=sheet(0)[4];f=flipped(f);x,y,w,h=b;c=put(f,b,CW,CH,2687-(x+w*.47),y+h,.203);G['idle']=(breathe(c,14,45,190,1.3,.01,.6),AX,AY,dict(fps=4.4));return G
def pack(name,G):
    P={};A_={}
    for k,(L,ax,ay,o) in G.items():
        L,x,y=crop(L,ax,ay);h,w=L[0].shape[:2];n=len(L);c=max(1,min(n,int(round((n*h/w)**.5))));r=-(-n//c)
        while w*c>2040:c-=1;r=-(-n//c)
        sh=np.zeros((r*h,c*w,4),np.float32)
        for i,f in enumerate(L):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
        a=sh[...,3:].clip(0,1);a[a<.012]=0;rgb=np.where(a>0,sh[...,:3]/np.maximum(a,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=86,alpha_quality=92,method=6)
        A=dict(n=n,c=c,w=w,h=h,ax=round(float(x),1),ay=round(float(y),1));o=dict(o)
        if 'go' in o:o['go']=round(float(o['go']),1)
        A.update(o);A_[name+'_'+k]=A;P['beast_'+name+'_'+k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();im.save(D+'parts/%s_%s.webp'%(name,k),'WEBP',quality=86,alpha_quality=92,method=6);print(name,k,n,w,h,len(b.getvalue())//1024,'KB',flush=True)
    pickle.dump((A_,P),open(D+'parts/'+name+'.pkl','wb'))
SETS=dict(nm=('dnm',noble),nw=('dnw',noble),pm=('dpm',common),pw=('dpw',common),old=('dpe',old))
if __name__=='__main__':
    os.makedirs(D+'parts',exist_ok=True)
    for k in sys.argv[1:]:pack(SETS[k][0],SETS[k][1](k))
