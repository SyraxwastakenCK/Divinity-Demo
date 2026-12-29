"""The player's sheets of the slave master and the slaves: figures found, cut out, the painted patch of ground taken away.
   Folder of the sheets (00.png .. 15.png) in SHEETS; results go to OUT."""
import sys,os,cv2,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dragontool'))
D=os.environ.get('SLAVEART','/tmp/claude-0/s/365600678939/scratchpad/sl')+'/'
def cells(n):
    """the figures of a sheet, each on its own canvas (premultiplied float), in reading order, with their place"""
    im=cv2.imread(D+'in/%02d.png'%n,-1);a=im[...,3];h=(a>150).astype(np.uint8);N,L,s,c=cv2.connectedComponentsWithStats(cv2.dilate(h,np.ones((5,5),np.uint8)))
    B=sorted([(int((s[i,1]+s[i,3]/2)//756) if n not in(10,11,13) else 0,int(s[i,0]),i) for i in range(1,N) if s[i,4]>9000]);O=[]
    for r,x,i in B:
        # the figure and what lies loose round it (dust, crumbs), but not its neighbour
        x0,y0,w,hh=[int(v) for v in s[i,:4]];m=(L==i);
        for j in range(1,N):
            if j==i or s[j,4]>9000:continue
            cx,cy=c[j];
            if x0-6<cx<x0+w+30 and y0-8<cy<y0+hh+20:m|=L==j
        m=cv2.dilate(m.astype(np.uint8),np.ones((7,7),np.uint8));f=im.astype(np.float32)/255;f[...,:3]*=f[...,3:];f=f*m[...,None];O.append((f,(x0,y0,w,hh),r))
    return O
def clean(f,box,up=.12,sat=None):
    """the painted patch of ground under the feet goes: it is flooded from outside, stopping at the dark outlines"""
    x0,y0,w,h=box;a=f[...,3];c=f[...,:3]/np.maximum(a[...,None],.02);lum=c.mean(2);Y=y0+h-int(h*up)
    yy=np.arange(f.shape[0])[:,None]
    ground=(lum>.33)|(a<.75);out=(a<.06)
    region=(ground&(yy>=Y))|out
    N,L=cv2.connectedComponents(region.astype(np.uint8),connectivity=4);keep=np.unique(L[out&(yy>=Y-60)]);keep=keep[keep>0];fl=np.isin(L,keep)&~out&(yy>=Y)
    k=1-cv2.GaussianBlur(cv2.dilate(fl.astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32),(0,0),.8);k=np.where(yy>=Y-2,k,1);g=f*k[...,None]
    # what is left loose (pebbles, dashes)
    N,L,s,_=cv2.connectedComponentsWithStats((g[...,3]>.3).astype(np.uint8));
    for i in range(1,N):
        if s[i,4]<420 and s[i,1]>Y-30:g[cv2.dilate((L==i).astype(np.uint8),np.ones((7,7),np.uint8))>0]=0
    return g
def put(f,box,CW,CH,ax,ay,S,dx=0,dy=0):
    """figure on a canvas CW x CH: ax,ay (sheet pixels) at the middle of the canvas floor"""
    M=np.float32([[S,0,CW/2-ax*S+dx],[0,S,CH-14-ay*S+dy]]);g=cv2.GaussianBlur(f,(0,0),.42/S) if S<.8 else f
    return cv2.warpAffine(g,M,(CW,CH),flags=cv2.INTER_AREA if 0 else cv2.INTER_LINEAR).clip(0,1)
def show(L,p,c=8,bg=(.72,.78,.74),s=1):
    r=[]
    for f in L:q=f[...,:3]+(1-f[...,3:])*np.float32(bg);q=q.copy();q[:, :1]=0;r.append(q)
    while len(r)%c:r.append(r[-1]*0+1)
    o=np.vstack([np.hstack(r[i:i+c]) for i in range(0,len(r),c)]);o=cv2.resize(o,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);cv2.imwrite(p,(o*255).clip(0,255).astype(np.uint8))
