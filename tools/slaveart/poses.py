"""The drawn poses laid over each other, with in-betweens (RIFE), and the slow breath of those who stand, sit and sleep."""
from cells import *
from dlib import rife
_c={}
def sheet(n):
    if n not in _c:_c[n]=cells(n)
    return _c[n]
def cell(n,i,W,H,s,up=0,cut=None):
    f,b,r=sheet(n)[i];g=clean(f,b,up) if up else f
    if cut:g=cut(g,b)
    return put(g,b,W,H,b[0]+b[2]/2,b[1]+b[3],s)
def lay(ref,im,box,r=60,flat=False):
    """moves im so that what lies in the box of ref lies in the same place"""
    x0,y0,x1,y1=box;H,W=ref.shape[:2];on=lambda f:(f[...,:3]+(1-f[...,3:])*.75);g=np.full((H+2*r,W+2*r,3),.75,np.float32);g[r:r+H,r:r+W]=on(im);t=on(ref)[y0:y1,x0:x1];q=cv2.matchTemplate(g[y0:y1+2*r,x0:x1+2*r],t,cv2.TM_CCOEFF_NORMED);_,v,_,p=cv2.minMaxLoc(q)
    # to a part of a pixel
    d=[0,0]
    for k,(a,b_) in enumerate(((q[p[1],max(0,p[0]-1)],q[p[1],min(q.shape[1]-1,p[0]+1)]),(q[max(0,p[1]-1),p[0]],q[min(q.shape[0]-1,p[1]+1),p[0]]))):
        e=a+b_-2*v;d[k]=0 if abs(e)<1e-9 else float(np.clip(.5*(a-b_)/e,-.5,.5))
    if flat:   # both stand on the ground already: only to the side
        _,v,_,p2=cv2.minMaxLoc(q[r-7:r+8]);p=(p2[0],r);d[1]=0
    return cv2.warpAffine(im,np.float32([[1,0,r-p[0]-d[0]],[0,1,r-p[1]-d[1]]]),(W,H),flags=cv2.INTER_LINEAR),v
def loop(F,seq,mid,tag,closed=True):
    """seq: the poses in their order; mid: for each step the moments between it and the next at which a picture is made (never in the
    middle of a wide swing: there a quick jump looks better than a blurred ghost). Returns the pictures and where each pose stands"""
    o=[];at=[]
    for i,k in enumerate(seq):
        at.append(len(o));o.append(F[k])
        if i==len(seq)-1 and not closed:break
        q=seq[(i+1)%len(seq)];t=mid[i] if isinstance(mid,list) else mid
        if t:o+=rife(F[k],F[q],list(t),'%d%s%d'%(os.getpid(),tag,i))
    return o,at
def breathe(f,n,top,bot,amp=1.1,wide=.012,nod=0):
    """the chest rises and falls: rows between bot (still) and top move up a little"""
    H,W=f.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(np.float32);a=f[...,3];cx=float((a*xx).sum()/a.sum());t=np.clip((bot-yy)/max(1,bot-top),0,1.15);t=t*t*(3-2*np.minimum(t,1));c=np.exp(-((yy-(top*.55+bot*.45))/(.3*(bot-top)))**2);o=[]
    for i in range(n):
        s=.5-.5*np.cos(2*np.pi*i/n);o.append(cv2.remap(f,(xx-(xx-cx)*wide*s*c-nod*s*t*t).astype(np.float32),(yy+amp*s*t).astype(np.float32),cv2.INTER_LINEAR))
    return o
def crop(L,ax,ay,pad=2):
    a=np.max([f[...,3] for f in L],0)>.03;ys=np.where(a.any(1))[0];xs=np.where(a.any(0))[0];y0,y1,x0,x1=max(0,ys[0]-pad),min(a.shape[0],ys[-1]+1+pad),max(0,xs[0]-pad),min(a.shape[1],xs[-1]+1+pad);return [f[y0:y1,x0:x1] for f in L],ax-x0,ay-y0
