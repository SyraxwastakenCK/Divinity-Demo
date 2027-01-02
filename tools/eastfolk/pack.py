"""parts/*.pkl (moves.py) -> dist/assets_33.js (beast_<set>_<movement>, and mask_<set>_<movement>: what is skin, hair, cloth; label x 20) and src/content/eastfolk_art.js.
   Run from the project folder with EASTFOLK=the working folder. What is already packed and unchanged is taken from assets_33.js."""
import os,re,io,json,base64,pickle,sys
import numpy as np,cv2
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hair
D=os.environ.get('EASTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ea')+'/parts/';SETS=['epm','epw','ebm','egf','enm','enw','enq'];OUT='dist/assets_33.js'
only=sys.argv[1:] or SETS
def clean(f,t):
    """crumbs left behind by the cutting go"""
    n,l,s,_=cv2.connectedComponentsWithStats((f[...,3]>.04).astype(np.uint8),connectivity=8);big=s[1:,4].max();m=np.zeros(n,bool);m[1:]=s[1:,4]>max(14,big*.006);k=m[l]
    if not k.all():f=f*k[...,None];t=t*k
    return f,crumbs(t)
def crumbs(t):
    """a cloth's mark on a few points in the middle of something else is a mistake: they get the mark of what is around them"""
    o=t.copy()
    for l in(3,4,5,6):
        n,m,st,_=cv2.connectedComponentsWithStats((t==l).astype(np.uint8),connectivity=8)
        for j in range(1,n):
            x,y,w,h,a=st[j]
            if a>70:continue
            Y,X=slice(max(0,y-2),y+h+2),slice(max(0,x-2),x+w+2);c=m[Y,X]==j;r=(cv2.dilate(c.astype(np.uint8),np.ones((3,3),np.uint8))>0)&~c;b=np.bincount(t[Y,X][r],minlength=13)
            q=int(b.argmax())
            if b[q]>.5*r.sum() and not(q==0 and b[1:].sum()==0):o[Y,X][c]=q
    return o
def tidy(k,f,t):
    """the same piece of cloth has the same mark in every movement, or it would change its colour when a person gets up"""
    if k not in('epm','epw','ebm'):return t
    o=t.copy();E=lambda r:np.ones((r,r),np.uint8);CC=lambda m:cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8);near=lambda m,r:cv2.dilate(m.astype(np.uint8),E(r))>0
    if k=='epm':   # the sash stays as drawn; a piece of the collar that was taken for trousers
        y,x=np.where(t==2);hy,hx=np.median(y),np.median(x);n,m,st,c=CC(t==5)
        for j in range(1,n):
            if st[j,4]<450:o[m==j]=6 if np.hypot(c[j][0]-hx,c[j][1]-hy)<62 else 0
        # who strides shows the other leg too
        ys=np.where(f[...,3].max(1)>.5)[0]
        if np.ptp(ys)>165 and (o==5).any():
            v=(f[...,:3]/np.maximum(f[...,3:],.05)).max(2);y5=np.where(o==5)[0];Y=np.mgrid[0:t.shape[0],0:t.shape[1]][0];g=(o==0)&(f[...,3]>.8)&(v>.16)&(v<.46)&(Y>np.percentile(y5,8))&(Y<np.percentile(y5,97)+4)
            g=cv2.morphologyEx(g.astype(np.uint8),cv2.MORPH_OPEN,E(7));n,m,st,c=CC(g)
            for j in range(1,n):
                if st[j,4]>=130:o[near(m==j,3)&(o==0)&(f[...,3]>.5)]=5
        return o
    if k=='ebm':   # the belt goes with the jacket
        Y=np.mgrid[0:t.shape[0],0:t.shape[1]][0]
        big=cv2.morphologyEx((t==5).astype(np.uint8),cv2.MORPH_OPEN,E(9));keep=near(big,7);n,m,st,c=CC((t==5)&~keep)
        for j in range(1,n):
            r=near(m==j,3)&(m!=j);b=np.bincount(t[r],minlength=7)
            if b[4]>b[0]*.5 and b[4]>b[1]:o[m==j]=4
        if (o==5).sum()<60:return o
        # the far knee of who sits
        c=cv2.medianBlur((np.where(f[...,3:]>.3,f[...,:3]/np.maximum(f[...,3:],.05),0).clip(0,1)*255).astype(np.uint8),3).astype(np.float32);d=lambda q:np.linalg.norm(c-q,axis=2);med=lambda m:np.median(c[m],axis=0);y5,_=np.where(o==5)
        tone=c/(c.sum(2,keepdims=True)+1);tr=(np.linalg.norm(tone-np.median(tone[o==5],axis=0),axis=2)<.055)&(c[...,2]<128);g=(o==0)&(f[...,3]>.8)&tr&(c[...,2]>50)&(Y>y5.min()-14)&(Y<y5.max());n,m,st,_=CC(cv2.morphologyEx(g.astype(np.uint8),cv2.MORPH_OPEN,E(7)))
        for j in range(1,n):
            if st[j,4]>=110:o[near(m==j,5)&(o==0)&(f[...,3]>.5)&tr]=5
        return o
    # the woman: her trousers are the dull dark brown, her dress the red one; wrappings and sandals stay as drawn
    c=np.where(f[...,3:]>.3,f[...,:3]/np.maximum(f[...,3:],.05),0).clip(0,1);z=cv2.cvtColor(cv2.medianBlur((c*255).astype(np.uint8),3),cv2.COLOR_BGR2HSV_FULL).astype(np.float32);h=z[...,0]*360/255;h=np.where(h>330,h-360,h);sa=z[...,1]/255;v=z[...,2]/255;al=f[...,3]>.5
    y,x=np.where(t==2);hy,hx=np.median(y),np.median(x);Y,X=np.mgrid[0:t.shape[0],0:t.shape[1]];far=np.hypot(X-hx,Y-hy)>46
    dull=al&far&(v>.17)&(v<.50)&(h>14)&(h<40)&(sa<.45)&(sa>.12);q=cv2.morphologyEx(dull.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)));n,m,st,_=CC(q);leg=np.zeros(t.shape,bool)
    for j in range(1,n):
        if st[j,4]>=90:leg|=m==j
    leg=cv2.morphologyEx(leg.astype(np.uint8),cv2.MORPH_CLOSE,E(5))>0;leg|=near(leg,5)&al&(v<.33)&(sa<.5);leg&=~np.isin(t,(1,2))|(v<.5)
    o[t==5]=0;o[leg&(t!=3)]=5;red=al&(o==0)&(t==5)&(h<17)&(sa>.42);o[red]=4
    n,m,st,_=CC(o==3)
    for j in range(1,n):
        g=m==j
        if st[j,4]<500 and(near(g,7)&(o==5)).any() or not(near(g,5)&(o==4)).any():o[g]=0
    n,m,st,_=CC(o==4);b=1+int(np.argmax(st[1:,4])) if n>1 else 0
    for j in range(1,n):
        g=m==j
        if j!=b and st[j,4]<160 and(near(g,3)&(o==1)).sum()>3:o[g&(v>.3)]=1;o[g&(v<=.3)]=0
    hand=(o==4)&(v>.72)&(h>17);o[hand]=1
    o[(o==4)&(np.hypot(X-hx,Y-hy)<36)&(h>13)&(v>.25)&near(t==1,5)&(Y<hy+34)]=1   # the shadow under the chin
    # the apron of those who fall
    n,m,st,_=CC(cv2.morphologyEx(((o==0)&al&far&(h>18)&(h<42)&(sa>.15)&(sa<.5)&(v>.5)).astype(np.uint8),cv2.MORPH_OPEN,E(5)))
    for j in range(1,n):
        g=m==j
        if st[j,4]<120:continue
        r=near(g,7)&~g
        if (o[r]==4).sum()>.3*r.sum():o[near(g,3)&(o==0)&al]=3
    return o
def sheet(a):
    k,q,(L,T,ax,ay,o),hd=a;P=[clean(f,t) for f,t in zip(L,T)];h,w=P[0][0].shape[:2];n=len(P);c=max(1,min(n,int(round((n*h/w)**.5))))
    while w*c>2040:c-=1
    r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32);mk=np.zeros((r*h,c*w),np.uint8)
    for i,(f,t) in enumerate(P):y,x=i//c*h,i%c*w;sh[y:y+h,x:x+w]=f;mk[y:y+h,x:x+w]=t*20
    A=sh[...,3:].clip(0,1);A[A<.012]=0;rgb=np.where(A>0,sh[...,:3]/np.maximum(A,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],A])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=86,alpha_quality=92,method=6);m=io.BytesIO();Image.fromarray(mk).convert('RGB').save(m,'WEBP',lossless=True,quality=100,method=6)
    Q=dict(n=n,c=c,w=w,h=h,ax=round(float(ax),1),ay=round(float(ay),1));o=dict(o)
    if q in('walk','run','idle','meal','work'):o['hx'],o['hy']=heads(T,ax,ay)
    if q in('walk','run'):o['st']=int(np.argmin([np.ptp(np.where(f[int(ay-34):,:,3].max(0)>.4)[0]) for f in L]))
    if hd and k in('epw','egf'):o['hd']=[v for x,y,a,z in hd for v in(round(float(x),1),round(float(y),1),round(a),round(z*100))]
    if 'go' in o:o['go']=round(float(o['go']),1)
    Q.update(o);e=lambda z:'data:image/webp;base64,'+base64.b64encode(z.getvalue()).decode();return k,q,Q,e(b),e(m),len(b.getvalue())//1024,len(m.getvalue())//1024
def heads(T,ax,ay):
    """where the head is in every picture, from the standing point: so that one movement can go over into another head on head"""
    X=[];Y=[]
    for t in T:
        y,x=np.where(np.isin(t,(2,7,11,12)));top=np.percentile(y,2);m=y<top+26;X.append(int(round(x[m].mean()-ax)));Y.append(int(round(top-ay)))
    return X,Y
def base(k,G):
    """the colour of each part as drawn: the middle of its lit surfaces"""
    o={};F=[(f,t) for q in('idle','walk') for f,t in zip(G[q][0][::4],G[q][1][::4])]
    for l in range(1,7):
        p=np.concatenate([f[...,:3][(t==l)&(f[...,3]>.97)] for f,t in F])
        if len(p)<(30 if k!='enq' else 90):continue
        v=p.mean(1);p=p[(v>=np.percentile(v,45))&(v<=np.percentile(v,80))] if l!=2 else p[v>=np.percentile(v,50)];o[l]=[int(round(float(x)*255)) for x in np.median(p,0)[::-1]]
    return o
if __name__=='__main__':
    B={};N={}
    if os.path.exists(OUT):t=open(OUT).read();B=json.JSONDecoder().raw_decode(t[t.index('||{},{')+5:])[0]
    if os.path.exists(D+'numbers.json'):N=json.load(open(D+'numbers.json'))
    W=[];C=N.setdefault('cloth',{})
    for k in only:
        G=pickle.load(open(D+k+'.pkl','rb'));C[k]=base(k,G);N[k]={};HD={}
        for q in G:G[q]=(G[q][0],[tidy(k,f,t) for f,t in zip(*G[q][:2])],*G[q][2:])
        if os.path.exists(D+k+'.hair.pkl'):
            HD=pickle.load(open(D+k+'.hair.pkl','rb'))
            for q in G:G[q]=(G[q][0],[hair.line(P,k,f,hair.mend(k,f,t)) if k in('epm','ebm') else hair.marks(P,k,f,hair.mend(k,f,t)) for P,f,t in zip(HD[q],*G[q][:2])],*G[q][2:])
        [B.pop(z) for z in [z for z in B if z.split('_')[1]==k]];W+=[(k,'meal' if q=='eat' and k not in('ebm','egf') else q,v,HD.get(q)) for q,v in G.items()]   # grown people eat standing: not 'eat', which is done sitting (desertfolk_art.js)
    with ThreadPoolExecutor(3) as ex:
        for k,q,Q,b,m,x,y in ex.map(sheet,W):N[k][q]=Q;B['beast_%s_%s'%(k,q)]=b;B['mask_%s_%s'%(k,q)]=m;print(k,q,Q['n'],Q['w'],Q['h'],x,'+',y,'KB',flush=True)
    n_=json.dumps(N);open(D+'numbers.json','w').write(n_);open(OUT,'w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(B,separators=(',',':'))+');\n');J=lambda v:json.dumps(v,separators=(',',':'))
    s="""/* ---- src/content/eastfolk_art.js ---- */
/* Written by tools/eastfolk/pack.py from the fourteen sheets of the player of this world: the medieval people of the east.
   epm, epw: common man and woman; ebm, egf: boy and girl; enm, enw: nobleman and noblewoman; enq: the queen.
   n frames in c columns of w x h, ax/ay the standing point, go: how much ground one round covers (0 fps), o: the order of the frames, once: plays once.
   hx/hy: where the head is in every picture, st: the step nearest to standing, film: every picture is a step on the way, atN/atS: where in the order they kneel, or sit.
   An adult is 200 points tall, a child as drawn. All look to the viewer's right. EAST_BASE: the colours of the drawing by the marks in mask_*:
   1 skin, 2 hair, 3 light cloth (head band, apron, under-robe), 4 main cloth, 5 dark cloth (trousers, the nobles' sash), 6 collar; 7 knot and buns, 11 and 12 the
   points inside and outside where they leave the skull (tools/eastfolk/hair.py). hd: x, y, angle and size (%) of the head in every picture. */
const EAST_ANIMS={
"""+',\n'.join(' '+k+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in N[k].items())+'}' for k in SETS if k in N)+'};\nconst EAST_BASE='+J(C)+';\n;\n'
    open('src/content/eastfolk_art.js','w').write(s);print(os.path.getsize(OUT)/1e6,'MB',C)
