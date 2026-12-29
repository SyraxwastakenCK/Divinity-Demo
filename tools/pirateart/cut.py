"""The pirates from the player's sixteen sheets: the captain, a woman (0-3), the captain, a man (4-7), a man of the crew (8-11), a woman of the crew (12-15),
   the strong one (16-19), the one with whip and chain (20-24).
   cut(n): the figures of a sheet in reading order, each alone on its canvas (premultiplied float, BGRA) with its box: its own light (the sweep of
   a blade, sparks) stays with it; numbers, captions and the dark haze round the drawings go."""
import os,sys,cv2,numpy as np
D=os.environ.get('PIRATES','/tmp/claude-0/s/365600678939/scratchpad/pir')+'/'
ROWS={i:[5,5] for i in range(50)}
# the chains between the fat man's hand and whoever hangs on it: the game draws them to the captives who are really there
CHAIN=[[(572,625),(520,674),(437,734),(387,755),(268,759)],[(972,602),(925,662),(862,721),(838,739)],[(717,750),(694,750)],[(1413,611),(1369,665),(1300,725),(1263,741)],[(1148,759),(1130,759)],[(1854,617),(1800,677),(1737,727),(1685,746)],[(1565,759),(1545,759)],[(2289,619),(2237,675),(2175,721),(2127,741)],[(2032,750),(1996,750)],
  [(567,1264),(500,1327),(437,1377),(387,1392),(268,1395)],[(978,1216),(937,1265),(875,1340),(837,1373)],[(720,1387),(690,1387)],[(1400,1230),(1350,1296),(1300,1346),(1273,1370)],[(1164,1387),(1127,1387)],[(1838,1264),(1787,1321),(1737,1359),(1704,1377)],[(1590,1390),(1548,1390)],[(2275,1277),(2225,1325),(2175,1359),(2136,1380)],[(2027,1390),(2000,1390)]]
TOE=[[(789,1372),(794,1381),(803,1383),(812,1386),(826,1388),(830,1372),(815,1360)],[(1227,1373),(1231,1380),(1238,1383),(1246,1386),(1262,1388),(1268,1370),(1240,1360)],[(1657,1376),(1660,1387),(1668,1390),(1676,1392),(1690,1394),(1694,1372),(1672,1364)]]   # the last links over the boots
_c={}
def cut(n):
    if n in _c:return _c[n]
    f=cv2.imread(D+'in/%02d.png'%n,-1).astype(np.float32)/255;a=f[...,3]
    if n==47:
        e=np.zeros(a.shape,np.uint8)
        for P in CHAIN:cv2.polylines(e,[np.int32(P)],False,1,30)
        for P in TOE:cv2.fillPoly(e,[np.int32(P)],1)
        f[...,3]=a=np.where(e>0,0,a)
    big=a.sum()/1e5>6
    m0=(a>.43).astype(np.uint8)
    if n==23:cv2.polylines(m0,[np.int32([(1788,1214),(1815,1198)])],False,0,5)   # two whips that touch
    N,Q,s,_=cv2.connectedComponentsWithStats(m0);K=[i for i in range(1,N) if s[i,4]>12000];K.sort(key=lambda i:s[i,1]+s[i,3])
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
        for r in X.map(one,[int(x) for x in sys.argv[1:]] or range(25)):print(*r,flush=True)
