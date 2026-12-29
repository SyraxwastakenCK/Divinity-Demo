"""All movements of the king and the queen -> parts/*.pkl (join.py writes the assets file).   export.py king | queen"""
import json,base64,pickle,io
from rig import *
import poses
from poses import sheet,lay,loop,crop
from PIL import Image
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.14,.86);TX=(.08,.92)
CW,CH=384,288;LOW=40;AX,AY=CW/2,CH-LOW   # LOW: room under the feet, for what falls to the ground before them
flip=lambda L:[f[:,::-1] for f in L]
def base(n,i,s,ax):
    f,b,_=sheet(n)[i]
    if not(n in(5,8) and i>4):f=f.copy();f[b[1]+b[3]+4:]=0   # the number under the drawing
    return put(f,b,CW,CH,ax,b[1]+b[3],s,0,14-LOW)
def row(n,idx,s,box,ax,chain=False,flat=False,r=60):
    """ax: how far from the left edge of the first drawing the feet are; every drawing is laid over the first (chain: the one before) by what is in
       the box, given as shares of the first drawing's frame"""
    F=[];b0=sheet(n)[idx[0]][1]
    def B(b):
        x0=CW/2-ax*b0[2]*s;y0=AY-b0[3]*s;return tuple(int(v) for v in (x0+b[0]*b0[2]*s,y0+b[1]*b0[3]*s,x0+b[2]*b0[2]*s,min(CH-1,y0+b[3]*b0[3]*s)))
    bx=box if callable(box) else lambda i:box
    for k,i in enumerate(idx):
        b=sheet(n)[i][1];c=base(n,i,s,b[0]+ax*b0[2]+(b[2]-b0[2])*.5*(k>0))
        if k:c,v=lay(F[-1] if chain else F[0],c,B(bx(i)),r,flat);print(n,i,round(float(v),2),flush=True)
        F.append(c)
    return F
def seq(L,at,hold,o=None):
    a=at+[len(L)];o=[]
    for i,h in enumerate(hold):o+=[at[i]]*h+(list(range(at[i]+1,a[i+1])) if i<len(at) else [])
    return o
def fin(L,o):return flip(L),AX,AY,o
def once(F,mid,tag,hold,fps):
    L,at=loop({i:f for i,f in enumerate(F)},list(range(len(F))),mid+[None],tag,False);return fin(L,dict(fps=fps,once=1,o=seq(L,at,hold)))
def round_(F,mid,tag,hold,fps):
    L,at=loop({i:f for i,f in enumerate(F)},list(range(len(F))),mid,tag);return fin(L,dict(fps=fps,o=seq(L,at,hold)))
def gait(w,n=16):
    r=globals()[w]();g=G[w];k=K[w];o=ORG[w];L=[r.frame(i/n,g,W1,H1,k,o) for i in range(n)];y=r.J[3][1]+r.drop+4
    return L,((r.hips[0][0]+r.hips[1][0])/2-o[0])*k,(y-o[1])*k,dict(fps=0,go=2*g['s']/g['duty']*k)
def seat(F):
    """the drinking king was drawn without his stool and his plate: from the lap down he is the picture before"""
    a,b=F[2],F[3];b=cv2.warpAffine(b,np.float32([[1,0,-3],[0,1,7]]),(CW,CH));lo=poly(a.shape,[(0,153),(149,153),(151,148),(162,147),(170,146),(182,150),(192,152),(205,157),(214,160),(384,160),(384,288),(0,288)],.7)
    return over(a*lo,b*poly(a.shape,[(0,0),(384,0),(384,164),(0,164)],.7))
def king_():
    G={'walk':gait('king')};k=K['king'];q=(.05,.75,.95,1.)
    F=row(3,[0,1,2,3,4],k,(.1,.8,.9,1.),.55);G['idle']=round_(F,[T3]*5,'ki',[3,2,2,2,3],6)
    k2=k*539/544;F=row(4,[6,5,7,8,9],k2,(.55,.0,1.,.35),.5);G['sit']=round_([F[2],F[3],F[4],F[3]],[T4]*4,'kt',[14,16,18,10],6)
    G['sitdown']=once([F[1],F[0],F[2]],[TW,T2],'kc',[3,2,1],9)
    F=row(5,[0,1,2,3],k,(.5,.55,1.,1.),.5);G['_e']=F;F[3]=seat(F);G['eat']=round_(F,[TW,T3,TW,TW],'ke',[5,3,7,7],7)
    F=row(6,list(range(10)),k*539/531,(.45,.75,1.,1.),.62);G['fed']=round_(F,[TW,TW,TW,TW,TW,T2,T2,TW,TW,TW],'kf',[6,6,5,6,5,7,5,7,6,12],7)
    F=row(5,[5,6,7,8,9],k,(.0,.3,1.,1.),.55,chain=True,flat=True);G['die']=once(F,[TW,TW,TW,T2],'kd',[2,2,1,2,1],8)
    return G
def queen_():
    G={'walk':gait('queen')};k=K['queen']
    F=row(3,[5,6,7,8,9],k*569/557,(.1,.8,.9,1.),.45);G['idle']=round_(F,[T3]*5,'qi',[3,2,2,2,3],6)
    F=row(7,[5,6,7,8,9],k,(.0,.75,1.,1.),.5);G['sit']=round_(F,[TW,T3,TW,TW,T3],'qt',[16,8,8,12,8],6)
    F=row(8,[1,2,3,4],k,(.2,.6,1.,1.),.5);G['eat']=round_(F,[T3,TW,TW,TW],'qe',[4,7,6,6],7)
    F=row(9,[0,1,2,3,4],k,(.0,.45,.55,1.),.42);G['fed']=round_(F,[TX,TX,TW,TX,T3],'qf',[10,9,10,7,9],6)
    F=row(9,[5,6,7,8,9],k,(.0,.45,.55,1.),.42);G['drink']=round_(F,[TX,TX,TX,TW,TX],'qd',[8,8,10,9,9],6)
    F=row(8,[5,6,7,8,9],k,(.0,.3,1.,1.),.55,chain=True,flat=True);G['die']=once(F,[TW,TW,TW,T2],'qx',[2,2,1,2,1],8)
    return G
def pack(name,G):
    P={};A_={}
    for k,v in G.items():
        if k[0]=='_':continue
        L,ax,ay,o=v;L,x,y=crop(L,ax,ay);h,w=L[0].shape[:2];n=len(L);c=max(1,min(n,int(round((n*h/w)**.5))));r=-(-n//c)
        while w*c>2040:c-=1;r=-(-n//c)
        sh=np.zeros((r*h,c*w,4),np.float32)
        for i,f in enumerate(L):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
        a=sh[...,3:].clip(0,1);a[a<.012]=0;rgb=np.where(a>0,sh[...,:3]/np.maximum(a,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=86,alpha_quality=92,method=6)
        A=dict(n=n,c=c,w=w,h=h,ax=round(float(x),1),ay=round(float(y),1));o=dict(o)
        if 'go' in o:o['go']=round(float(o['go']),1)
        A.update(o);A_[name+'_'+k]=A;P['beast_'+name+'_'+k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();im.save(D+'parts/%s_%s.webp'%(name,k),'WEBP',quality=86,alpha_quality=92,method=6);print(name,k,n,w,h,len(b.getvalue())//1024,'KB',flush=True)
    pickle.dump((A_,P),open(D+'parts/'+name+'.pkl','wb'))
if __name__=='__main__':
    os.makedirs(D+'parts',exist_ok=True)
    for w in sys.argv[1:]:pack(*dict(king=('drk',king_),queen=('drq',queen_))[w][:1],dict(king=king_,queen=queen_)[w]())
