"""The desert soldiers from the player's fifteen sheets: scout (0-3), spearman (4-6), swordsman (7-10), chieftain (11-14).
   cut(n): the figures of a sheet in reading order, each alone on its canvas (premultiplied float, BGRA) with its box: its own light (the sweep of
   a blade, sparks) stays with it; numbers, captions and the dark haze round the drawings go."""
import os,sys,cv2,numpy as np
D=os.environ.get('SOLDIERS','/tmp/claude-0/s/365600678939/scratchpad/sol')+'/'
ROWS={0:[4,5,5,4],1:[5,5,5,5],2:[5],3:[5],4:[5]*4,5:[5,5],6:[5]*4,7:[5]*4,8:[5,5],9:[5]*4,10:[5],11:[5]*4,12:[5,5],13:[5]*4,14:[5]}
_c={}
def cut(n):
    if n in _c:return _c[n]
    f=cv2.imread(D+'in/%02d.png'%n,-1).astype(np.float32)/255;a=f[...,3];big=a.sum()/1e5>6
    N,Q,s,_=cv2.connectedComponentsWithStats((a>.43).astype(np.uint8));K=[i for i in range(1,N) if s[i,4]>12000];K.sort(key=lambda i:s[i,1]+s[i,3])
    o=[];
    for c in ROWS[n]:o+=sorted(K[:c],key=lambda i:s[i,0]);K=K[c:]
    lab=np.zeros_like(Q)
    for k,i in enumerate(o):lab[Q==i]=k+1
    # weapons that lie by themselves belong to the figure nearest to them; captions are black, they do not
    dd,nn=cv2.distanceTransformWithLabels((lab==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);T0=np.zeros(nn.max()+1,np.uint8);T0[nn[lab>0]]=lab[lab>0];L0=f[...,:3].max(-1)
    A=np.bincount(Q.ravel(),L0.ravel(),N)/np.maximum(1,s[:,4])
    for i in range(1,N):
        if s[i,4]<12000 and s[i,4]>60 and A[i]>.24:
            x,y,w,h=s[i,:4];Z=np.s_[y:y+h,x:x+w];m=Q[Z]==i;v=dd[Z][m]
            if v.min()<60:lab[Z][m]=T0[nn[Z][m][v.argmin()]]
    # colour without the alpha, and how dark it is: the haze is black, light is not
    lum=f[...,:3].max(-1);soft=(a>.03)&(lab==0);bright=soft&(lum>.34);N,q,t,_=cv2.connectedComponentsWithStats(cv2.dilate(bright.astype(np.uint8),np.ones((3,3),np.uint8)));keep=np.zeros(N,bool);keep[1:]=t[1:,4]>26;fx=keep[q]&soft&(lum>.2)
    d,near=cv2.distanceTransformWithLabels((lab==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);T=np.zeros(near.max()+1,np.uint8);T[near[lab>0]]=lab[lab>0];own=T[near];O=[]
    # the figure: its outline goes on for a pixel and a half, the haze behind it does not
    edge=np.clip((a-.38)/.5,0,1)*np.clip(2.6-d,0,1);body=np.where(lab>0,np.maximum(edge,np.clip((a-.43)/.4,0,1)),edge)
    fa=np.where(fx,cv2.GaussianBlur(fx.astype(np.float32),(0,0),.8)*np.clip((lum-.18)/.2,0,1)*a,0);al=np.maximum(body,fa)
    for k in range(len(o)):
        m=(own==k+1)&(d<130);g=np.zeros_like(f);g[...,3]=al*m;c=f[...,:3].copy();q=(fa>body)[...,None];c=np.where(q,c/np.maximum(lum,.05)[...,None]*.96,c);g[...,3]=np.where(q[...,0]&m,np.minimum(1,g[...,3]*1.5),g[...,3]);g[...,:3]=c*g[...,3:];ys,xs=np.where(cv2.morphologyEx((lab==k+1).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0);O.append((g,(int(xs.min()),int(ys.min()),int(xs.max()+1-xs.min()),int(ys.max()+1-ys.min()))))
    _c[n]=O;return O
def view(L,p,c=5,bg=(.55,.72,.78),s=1):
    o=[f[...,:3]+(1-f[...,3:])*np.float32(bg) for f in L]
    while len(o)%c:o.append(np.ones_like(o[0]))
    r=np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]);cv2.imwrite(p,(cv2.resize(r,None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC)*255).clip(0,255).astype(np.uint8))
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    def one(n):
        L=[]
        W=max(b[2] for _,b in cut(n))+90;H=max(b[3] for _,b in cut(n))+90
        for g,b in cut(n):
            q=np.zeros((H,W,4),np.float32);x0=max(0,b[0]-45);y0=max(0,b[1]-45);p=g[y0:y0+H,x0:x0+W];q[:p.shape[0],:p.shape[1]]=p;L.append(q)
        _c.clear();view(L,D+'v%02d.png'%n,5,s=1 if len(L)>10 else .6);return n,len(L)
    with ProcessPoolExecutor(2) as X:
        for r in X.map(one,[int(x) for x in sys.argv[1:]] or range(15)):print(*r,flush=True)
