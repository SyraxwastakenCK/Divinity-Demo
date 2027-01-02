"""The king, the royal guard, the samurai, the ninja, the archer and the swordsman of the army of the medieval east, from the player's twenty-five sheets.
   EASTWAR: the working folder with in/<sheet>.png: k0-2 king, g0-3 guard, s0-4 samurai, n0-4 ninja, a0-3 archer, m0-3 melee soldier.
   cut(n): the figures of a sheet, row by row: (the drawing with its own light and dust, the same without them, box), premultiplied float BGRA on the
   whole sheet's own small window; off: where that window lies on the sheet."""
import os,cv2,numpy as np
D=os.environ.get('EASTWAR','/tmp/claude-0/s/365600678939/scratchpad/ew')+'/'
ROWS=dict(k0=[5,5],k1=[5,5],k2=[5,5],g0=[5,5],g1=[5,5],g2=[5,5],g3=[5,5],s0=[5,5],s1=[5,5],s2=[5,5,5],s3=[5],s4=[5],n0=[5,6],n1=[5,6],n2=[6,6],n3=[6,6,6],n4=[6,6,6],a0=[6,6],a1=[6,6],a2=[6,6],a3=[6,6],m0=[6,6],m1=[6,6],m2=[6,6],m3=[6,6])
# where a blade lies on the next figure: its outline, and what of the other peeps out on the far side
SPLIT=dict(k2=[(2240,541),(2262,546),(2290,555),(2304,560),(2297,567),(2280,569.5),(2262,568),(2240,563)],g2=[(2165,622),(2176,637),(2186,645),(2200,654),(2228,694),(2200,685),(2184,673),(2172,655),(2160,640)]);ERASE=dict(g2=[(2150,655),(2166,652),(2180,668),(2160,680),(2148,676)])
_c={};PAD=70
def cut(n):
    if n in _c:return _c[n]
    f=cv2.imread(D+'in/%s.png'%n,-1).astype(np.float32)/255;a=f[...,3];H,W=a.shape
    if n in SPLIT:
        m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.int32(SPLIT[n])],1);r=(cv2.dilate(m,np.ones((7,7),np.uint8))>0)&(m==0);r&=np.arange(W)[None]>min(p[0] for p in SPLIT[n])+8;a[r]=0
        if n in ERASE:m[:]=0;cv2.fillPoly(m,[np.int32(ERASE[n])],1);a[(m>0)]=0
    N,Q,s,c=cv2.connectedComponentsWithStats((a>.45).astype(np.uint8));K=[i for i in range(1,N) if s[i,4]>9000];tot=sum(ROWS[n])
    K=sorted(sorted(K,key=lambda i:-s[i,4])[:tot],key=lambda i:s[i,1]+s[i,3]);assert len(K)==tot,(n,len(K))
    o=[]
    for r in ROWS[n]:o.append(sorted(K[:r],key=lambda i:s[i,0]+s[i,2]/2));K=K[r:]
    fl=[i for r in o for i in r];lab=np.zeros_like(Q)
    for k,i in enumerate(fl):lab[Q==i]=k+1
    d,near=cv2.distanceTransformWithLabels((lab==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);T=np.zeros(near.max()+1,np.uint8);T[near[lab>0]]=lab[lab>0];own=T[near];lum=f[...,:3].max(-1)
    # loose pieces: a weapon on the ground, a tassel. Black letters and numbers are none
    for i in range(1,N):
        if i in fl or s[i,4]<40:continue
        m=Q==i;L=lum[m].mean();u=f[...,:3][m];sat=(u.max(1)-u.min(1)).mean()
        if L>.16 and s[i,1]>H*.09 and (d[m].min()<75) and (sat>.07 or L>.5):lab[m]=own[m][d[m].argmin()]
    d2,near=cv2.distanceTransformWithLabels((lab==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);T=np.zeros(near.max()+1,np.uint8);T[near[lab>0]]=lab[lab>0];own=T[near];O=[]
    for k,i in enumerate(fl):
        m=lab==k+1;ys,xs=np.where(m);b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);x0,y0,x1,y1=max(0,b[0]-PAD),max(0,b[1]-PAD),min(W,b[2]+PAD),min(H,b[3]+PAD);Z=np.s_[y0:y1,x0:x1]
        g=f[Z].copy();A=g[...,3];me=own[Z]==k+1;body=A*me*np.clip(2.6-d2[Z],0,1);fx=A*me*((d2[Z]<60)&((lum[Z]>.3)|(d2[Z]<3)))
        # numbers and letters under and beside the figure
        for j in np.unique(Q[Z]):
            if j and j not in fl and not (lab[Z][Q[Z]==j]==k+1).any():fx[cv2.dilate((Q[Z]==j).astype(np.uint8),np.ones((9,9),np.uint8))>0]*=0
        full=np.dstack([g[...,:3]*np.maximum(body,fx)[...,None],np.maximum(body,fx)]);clean=np.dstack([g[...,:3]*body[...,None],body]);O.append((full,clean,(b[0]-x0,b[1]-y0,b[2]-b[0],b[3]-b[1]),(x0,y0)))
    i=0;R=[]
    for r in ROWS[n]:R.append(O[i:i+r]);i+=r
    _c[n]=R;return R
