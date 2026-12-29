"""the finished frames of the giant, the tree giantess, the serpent, the whale, the pieces and the towers -> webp sheets and their numbers"""
import numpy as np,json,base64,io,math,cv2,os,sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
D='/tmp/claude-0/s/365600678939/scratchpad/mk/';OUT=__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','..'))+'/'
AX=dict(giant=(400,560),tree=(400,560),serpent=(410,460),whale=(400,430));SC=dict(giant=.78,tree=.78,serpent=.78,whale=.74)
CL=dict(giant=dict(idle=(16,1),walk=(0,1),stepin=(20,0),sitdown=(16,0),sit=(9,1),doze=(10,0),punch=(22,0),jab=(22,0),slam=(22,0),die=(16,0),hit=(18,0)),
 tree=dict(idle=(16,1),walk=(0,1),stepin=(20,0),claw=(22,0),root=(22,0),die=(16,0),hit=(18,0)),
 serpent=dict(idle=(14,1),swim=(0,1),bite=(20,0),blast=(18,0)),whale=dict(swim=(0,1),idle=(12,1),call=(14,0),lie=(9,1),flop=(15,0)))
def webp(A,q=74):b=io.BytesIO();Image.fromarray(cv2.cvtColor(A,cv2.COLOR_BGRA2RGBA)).save(b,'webp',quality=q,alpha_quality=74,method=5);return base64.b64encode(b.getvalue()).decode()
def small(f,S):
    f=f.astype(np.float32);f[...,:3]*=f[...,3:]/255;f=cv2.resize(f,None,fx=S,fy=S,interpolation=cv2.INTER_AREA);al=f[...,3:];f[...,:3]=np.where(al>.5,f[...,:3]/np.maximum(al,.5)*255,0);f[...,3]=np.where(f[...,3]<4,0,f[...,3]);return f.clip(0,255).round().astype(np.uint8)
def eyes(f,x0,y0,S,A):
    b,g,r,a=[f[...,i].astype(int) for i in range(4)];m=((r>225)&(g>110)&(g<205)&(b<105)&(a>220)).astype(np.uint8);n,L,s,c=cv2.connectedComponentsWithStats(m);k=sorted(((s[i,4],c[i]) for i in range(1,n) if s[i,4]>10),key=lambda q:-q[0])[:2];o=[]
    for _,p in sorted(k,key=lambda q:q[1][0]):o+=[round((p[0]-A[0])*S,1),round((p[1]-A[1])*S,1)]
    return o
def one(q):
    c,n=q;F=np.load(D+f'c_{c}_{n}.npy',mmap_mode='r');S=SC[c];A=AX[c];a=F[...,3].max(0)>3;ys,xs=np.where(a);x0,x1,y0,y1=max(0,xs.min()-2),xs.max()+3,max(0,ys.min()-2),ys.max()+3;N=len(F);w=(int(math.ceil((x1-x0)*S))+9)//8*8;h=(int(math.ceil((y1-y0)*S))+9)//8*8
    r,C=min(((math.ceil(N/k),k) for k in range(2,N+1) if k*w<=4000 and math.ceil(N/k)*h<=4000),key=lambda q:(q[0]*q[1],abs(q[1]*w-q[0]*h)));B=np.zeros((r*h,C*w,4),np.uint8);E=[]
    for i in range(N):
        f=small(np.array(F[i,y0:y1,x0:x1]),S);B[i//C*h:i//C*h+f.shape[0],i%C*w:i%C*w+f.shape[1]]=f
        if c in('giant','tree'):E.append(eyes(F[i],x0,y0,S,A))
    fps,lp=CL[c][n];m=dict(n=N,c=C,w=w,h=h,ax=round(float((A[0]-x0)*S),1),ay=round(float((A[1]-y0)*S),1),fps=fps)
    if lp:m['loop']=1
    if any(E):m['e']=E
    return c,n,webp(B),m
if __name__=='__main__':
    J=[(c,n) for c in CL for n in CL[c]]
    with ProcessPoolExecutor(4) as X:R=list(X.map(one,J))
    BE={c:dict(seq={}) for c in CL};AS={}
    for c,n,b,m in R:BE[c]['seq'][n]=m;AS[c+'_'+n]=b;print(c,n,m['n'],m['w'],m['h'],len(b)//1024,'KB','eyes',sum(1 for e in m.get('e',[]) if e))
    X=json.load(open(D+'x.json'));PC={}
    for n,d in X.items():
        S=d['s']*(.78 if not n.startswith('tw') else .8)
        for suf in('','_g','_r') if n.startswith('tw') else ('',):
            im=cv2.imread(D+f'x_{n}{suf}.png',-1);f=small(im,.78*d['s'] if not n.startswith('tw') else .8);AS['x_'+n+suf]=webp(f,82);wh=f.shape
        q=dict(w=wh[1],h=wh[0],ax=round(d['ax']*S,1),ay=round(d['ay']*S,1))
        if 'fl' in d:q['fl']=[[round(v*S,1) for v in z] for z in d['fl']]
        if 'ban' in d:
            q['ban']=[]
            for i,z in enumerate(d['ban']):AS[f'x_{n}_b{i}']=webp(small(cv2.imread(D+f'x_{n}_b{i}.png',-1),.8),82);q['ban'].append(dict(x=round(z['x']*S,1),y=round(z['y']*S,1),w=round(z['w']*S,1),h=round(z['h']*S,1),ax=z['ax']))
        PC[n]=q
    # points of the blows, from the standing point
    import giant,sea,tree
    def pt(F,n,i,S,A):p=F.get(n)[1][i];return[round(float((p[0]-A[0])*S),1),round(float((p[1]-A[1])*S),1)]
    g=BE['giant'];g['fist']=pt(giant.F,'ga_punch4',8,.78,AX['giant']);g['fist2']=pt(giant.F,'ga_punch3',13,.78,AX['giant']);p=[pt(giant.F,'ga_slam3',k,.78,AX['giant']) for k in(8,13)];g['slam']=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2]
    # stride of the walks: twice the reach of a foot over the part of the time it stands
    g['stride']=round(30*2/.62*.78,1);BE['tree']['stride']=round(27*2/.62*.78,1);BE['tree']['claw']=pt(tree.F,'ta_claw4',8,.78,AX['tree']);BE['serpent']['stride']=round(sea.LEN*.62*.78,1);BE['whale']['stride']=round(300*.74,1)
    mo=[];J=sea.chain([(0,0,0),(1,10,sea.sm),(1,8,sea.lin),(2,3,sea.eo),(3,6,sea.sm),(4,9,sea.sm),(3,9,sea.sm),(4,9,sea.sm),(0,12,sea.sm)]);K=['si_idle1','sa_blast1','sa_blast2','sa_blast3','sa_blast4']
    for i,(a,b,t) in enumerate(J):
        L=[]
        for k in(a,b):
            l=sea.F.get(K[k])[1].copy()
            if a==b:l=sea.sway(i/14.,.35)(l)
            L.append((l[0]+l[1])/2+np.array([-26,-8]))
        p=L[0]*(1-t)+L[1]*t;mo.append([round(float((p[0]-410)*.78),1),round(float((p[1]-460)*.78),1)])
    BE['serpent']['seq']['blast']['m']=mo;BE['serpent']['snap']=pt(sea.F,'sa_bite3',0,.78,AX['serpent'])
    for c,k in(('giant','idle'),('tree','idle'),('serpent','idle'),('whale','lie')):
        F=np.load(D+f'c_{c}_{k}.npy',mmap_mode='r')[0];ys,xs=np.where(F[...,3]>128);BE[c]['tall']=round(float((AX[c][1]-ys.min())*SC[c]),1);BE[c]['long']=round(float((xs.max()-xs.min())*SC[c]),1)
    open(OUT+'src/content/beast_anims.js','w').write("/* ---- src/content/beast_anims.js ---- */\n'use strict';\n/* The movements of the stone giant, the tree giantess, the sea serpent and the whale: written by tools/beasttool/export8.py\n   from the drawn poses. n frames in rows of c, each w x h, standing point (or water line) ax,ay; e = the eyes, frame by frame;\n   m = the mouth. BEAST_PIECES: single pictures (burst, cracked ground, roots, sweep, splash, the four black towers). */\nconst BEAST_ANIMS="+json.dumps(BE,separators=(',',':'))+";\nconst BEAST_PIECES="+json.dumps(PC,separators=(',',':'))+";\n\n;\n")
    open(OUT+'dist/assets_8.js','w').write("window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},{"+','.join('"beast_%s":"data:image/webp;base64,%s"'%(k,v) for k,v in AS.items())+"});\n")
    print(os.path.getsize(OUT+'dist/assets_8.js')/1e6,'MB',{c:{k:v for k,v in BE[c].items() if k!='seq'} for c in BE},{n:{k:v for k,v in PC[n].items()} for n in PC})
