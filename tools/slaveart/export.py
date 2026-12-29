"""Everything of the slave master and the slaves -> pictures of many frames in dist/assets_14.js and their numbers in src/content/slavers_art.js
   python3 tools/slaveart/export.py        (parts are kept in OUT/parts, so that one can be made again: export.py woman master ...)"""
import sys,json,base64,pickle,io
from poses import *
from figures import *
import horse
from PIL import Image
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.18,.82);TX=(.1,.9)
def laid(n,k,idx,s,W,H,box,up=0,cut=None):
    F={i:cell(n,k+i,W,H,s,up,(lambda g,b,i=i:cut(i,g,b)) if cut else None) for i in idx};r=F[idx[0]]
    for i in idx[1:]:F[i],v=lay(r,F[i],box);print(n,k,i,round(v,2),flush=True)
    return F
def slaves(who):
    w=who=='woman';k0=0 if w else 8;G=dict();FP=dict()
    W=(woman if w else man)();org=(20,90) if w else (10,770);K=.333;n=16;L=[W.frame(i/n,slave,140,230,K,org,46) for i in range(n)]
    x=(W.hips[0][0]+W.hips[1][0])/2;y=W.J[3][1]+W.drop+3;G['walk']=(L,(x-org[0])*K,(y-org[1])*K,dict(fps=0,go=2*slave['s']/slave['duty']*K))
    s0=cell(0,k0,256,256,.333,.13);G['idle']=(breathe(s0,12,40,180,1.3,.014,.5),128,242,dict(fps=5))
    for j,(i,nm) in enumerate(((0,'sit'),(1,'sit2'),(5,'sit3'))):
        s=cell(2,k0+i,256,256,.333,.3);G[nm]=(breathe(s,10,118 if i!=5 else 110,215,1.2,.014,.4),128,242,dict(fps=4.5))
    for i,nm in((0,'sleep'),(6 if w else 1,'sleep2')):s=cell(3,k0+i,256,256,.366,.6);G[nm]=(breathe(s,10,170,238,1.5,.004),128,242,dict(fps=3.6))
    B=(58,161,163,240)
    F=laid(4,k0,[0,1,2],.4,256,256,(70,175,190,240),.3);L,at=loop(F,[0,1,2],[T3,T2,T2],who+'e');a,b,c=at;e=len(L)
    G['eat']=(L,128,242,dict(fps=7,o=[0,0,*range(a,b),b,b,b,*range(b,c),c,c,c,c,c,*range(c,e)]))
    F=laid(5,k0,[0,1,2,3,4],.458,256,256,B)
    L,at=loop(F,[0,1,2,3,4],[TW,T3,TW,T2 if w else TX,T2 if w else TX],who+'d');a=at+[len(L)];G['dig']=(L,120,242,dict(fps=9.5,o=[0,0,*range(1,a[1]),a[1],*range(a[1],a[2]),a[2],a[2],a[2],*range(a[2],a[3]),a[3],a[3],*range(a[3],a[4]),a[4],a[4],a[4],*range(a[4],a[5])],hit=a[2]))
    F=laid(6,k0,[1,2,3,4],.458,256,256,B)
    L,at=loop(F,[1,2,3,4],[(.15,.85),(.8,),(.3,),(.12,.85)],who+'h');a=at+[len(L)];G['hammer']=(L,118,242,dict(fps=11,o=[0,0,0,*range(1,a[1]),a[1],*range(a[1]+1,a[2]),a[2],a[2],*range(a[2]+1,a[3]),a[3],a[3],a[3],*range(a[3]+1,a[4])],hit=a[2]))
    s=cell(5,k0+7,256,256,.458);G['lean']=(breathe(s,10,50,190,1.5,.012,.6),120,242,dict(fps=4.5))
    s=cell(6,k0+6,256,256,.458);G['wipe']=(breathe(s,10,50,190,1.5,.012,.6),118,242,dict(fps=5))
    return G
def masters(who):
    G={};n=16;K=.377;W=master();org=(1000,805);y=W.J[3][1]+W.drop+4;G['walk']=([W.frame(i/n,stride,160,232,K,org) for i in range(n)],((W.hips[0][0]+W.hips[1][0])/2-org[0])*K,(y-org[1])*K,dict(fps=0,go=2*stride['s']/stride['duty']*K))
    W=runner();org=(-20,170);y=W.J[3][1]+W.drop+20;G['run']=([W.frame(i/n,race,170,240,K,org) for i in range(n)],((W.hips[0][0]+W.hips[1][0])/2-org[0])*K,(y-org[1])*K,dict(fps=0,go=2*race['s']/race['duty']*K))
    G['idle']=(breathe(cell(7,0,256,256,K),12,45,180,1.4,.014,.5),128,242,dict(fps=5));G['idle2']=(breathe(cell(7,4,256,256,K),12,45,180,1.4,.014,.5),128,242,dict(fps=5))
    G['sleep']=(breathe(cell(8,8,256,256,.43),10,150,235,1.4,.005),128,242,dict(fps=3.6))
    F=laid(9,0,[0,1,2,3,5,6,7],.45,256,256,(60,175,180,240));L,at=loop(F,[0,1,2,3,5,6,7],[T2,T2,T2,T2,T3,T3,T2],'me');a=at+[len(L)]
    o=[0,0,0]
    for i,h in((0,0),(1,4),(2,6),(3,4)):o+=[a[i]]*h+list(range(a[i],a[i+1]))
    o+=[a[4]]*3+list(range(a[4],a[5]))+[a[5]]*6+list(range(a[5],a[6]))+[a[6]]*4+list(range(a[6],a[7]));G['eat']=(L,128,242,dict(fps=7.5,o=o))
    def cut(i,g,b):
        P=np.array([(1712,1066),(1750,1056),(1750,1100),(1712,1114)]);w=poly(g.shape,P,1.5);xx=np.mgrid[0:g.shape[0],0:g.shape[1]][1][...,None];yy=np.mgrid[0:g.shape[0],0:g.shape[1]][0][...,None];m=np.clip(np.where(yy<1150,1712,1668)-xx+.5,0,1).astype(np.float32)
        return g*np.maximum(m,w) if i==4 else g*(1-np.maximum(m,w))
    F={}
    for i in(0,1,2,3):F[i]=cell(9,8+i,448,256,.45)
    f,b,_=sheet(9)[12]
    for i,x0 in((4,1343),(5,1687)):g=cut(i,f,b);F[i]=put(g,(x0,896,250,406),448,256,x0+122,b[1]+b[3],.45)
    F[6]=cell(9,13,448,256,.45);F[7]=cell(9,14,448,256,.45);r=F[0]
    for i in range(1,8):
        F[i],v=lay(F[i-1] if i not in(1,) else r,F[i],(150,175,300,240) if i not in(1,2) else (170,60,280,240),90,True);print('whip',i,round(v,2),flush=True)
    L,at=loop(F,[0,1,2,3,4,5,6,7],[(.15,.85),TX,TX,(.08,),(.12,.88),TX,(.1,.85),None],'mw',False);a=at;o=[0,0,*range(1,a[1]),a[1],a[1],*range(a[1]+1,a[2]),a[2],a[2],a[2],*range(a[2]+1,a[3]),a[3],*range(a[3]+1,a[4]),a[4],a[4],*range(a[4]+1,a[5]),a[5],a[5],a[5],*range(a[5]+1,a[6]),a[6],a[6],*range(a[6]+1,a[7]+1),a[7]]
    G['whip']=(L,224,242,dict(fps=16,o=o,once=1,hit=a[4]))
    F=laid(10,0,[0,1,3,4],.45,320,256,(120,60,200,160),.09);L,at=loop(F,[0,1,3,4],[T3,T3,T3,T3],'mp');G['pull']=(L,160,242,dict(fps=9))
    return G
def riders(who):
    G={};KG={}
    for kind,nm in(('ride','ride'),('lead','lead')):
        st,w,r,(HW,HR,hs,ax,ay)=horse.draw(kind);b=[cv2.warpAffine(st,np.float32([[1,0,0],[0,1,0]]),(st.shape[1],st.shape[0]))];b=breathe(st,10,60,300,1.2,.002,.3)
        h={} if kind=='ride' else dict(h=1);sp=lambda q:[(x-ax,y-ay) for x,y in q]
        G[nm+'_idle']=(b,ax,ay,dict(fps=4.5,**({'hand':sp([hs])} if h else {})));G[nm+'_walk']=(w,ax,ay,dict(fps=0,go=98.4*.57/.6,**({'hand':sp(HW)} if h else {})));G[nm+'_run']=(r,ax,ay,dict(fps=0,go=372*.57/.6,**({'hand':sp(HR)} if h else {})))
    F=laid(12,0,[0,1,2,3,4],.57,384,384,(265,60,335,170),.13);L,at=loop(F,[0,1,2,3,4],[(.12,.25,.8,.92),(.12,.88),(.12,.3,.8,.92),T3,None],'rm',False);G['mount']=(L,192,370,dict(fps=11,once=1))
    F2=laid(12,5,[0,1,2,3,4],.57,384,384,(265,60,335,170),.13)
    for i in F2:F2[i],v=lay(F[0],F2[i],(265,60,335,170));
    L,at=loop({**{i+1:F2[i] for i in F2},0:F[4]},[0,1,2,3,4,5],[TX,(.1,.9),(.12,.25,.85),(.1,.9),(.15,.3,.7,.85),None],'rd',False);G['dismount']=(L,192,370,dict(fps=11,once=1))
    return G
def pack(name,G):
    P={};S={}
    for k,(L,ax,ay,o) in G.items():
        L,x,y=crop(L,ax,ay);h,w=L[0].shape[:2];n=len(L);c=max(1,min(n,int(round((n*h/w)**.5))));r=-(-n//c)
        while w*c>2040:c-=1;r=-(-n//c)
        sh=np.zeros((r*h,c*w,4),np.float32)
        for i,f in enumerate(L):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
        a=sh[...,3:].clip(0,1);a[a<.012]=0;rgb=np.where(a>0,sh[...,:3]/np.maximum(a,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=86,alpha_quality=92,method=6)
        A=dict(n=n,c=c,w=w,h=h,ax=round(x,1),ay=round(y,1));o=dict(o)
        if 'hand' in o:o['hand']=[[round(float(p[0]),1),round(float(p[1]),1)] for p in o['hand']]
        if 'go' in o:o['go']=round(o['go'],1)
        A.update(o);S[name+'_'+k]=A;P['beast_'+name+'_'+k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();print(name,k,n,w,h,len(b.getvalue())//1024,'KB',flush=True)
    pickle.dump((S,P),open(D+'parts/'+name+'.pkl','wb'));show([f for k in G for f in G[k][0][:1]] ,D+'parts/'+name+'.png',8) if len({G[k][0][0].shape for k in G})==1 else None
JOB=dict(woman=('slf',lambda:slaves('woman')),man=('slm',lambda:slaves('man')),master=('smf',lambda:masters('m')),rider=('smh',lambda:riders('r')))
if __name__=='__main__':
    os.makedirs(D+'parts',exist_ok=True)
    for k in sys.argv[1:]:pack(JOB[k][0],JOB[k][1]())
