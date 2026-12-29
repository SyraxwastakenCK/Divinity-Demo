"""Labels for every frame: the movement is made once with the drawings and once more, step for step, with their labels in place of the colours.
   masks.py nm | nw | pm | pw | old   ->  parts/mask_<set>_<movement>.png (label times 20)"""
import export as X,rig,poses,labels
from rig import *
D=X.D;CODE={1:(0,0),3:(0,1),4:(0,2),5:(1,0),6:(1,1),2:(1,2)}
M=dict(mode=0,lay=[],loop=[],i=0,j=0);REAL={n:getattr(m,n) for m,n in((poses,'lay'),(poses,'loop'),(poses,'crop'),(rig,'cells'),(rig,'clean'))};OF={}
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def everywhere(n,f):
    for m in(X,rig,poses):
        if hasattr(m,n):setattr(m,n,f)
def lay(ref,im,box,r=60,flat=False):
    if M['mode']==0:
        # the same as poses.lay, but the way it went is kept
        H,W=im.shape[:2];gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32));wa=cv2.warpAffine;got=[]
        cv2.warpAffine=lambda a,m,s,**k:(got.append(m.copy()),wa(a,m,s,**k))[1]
        try:o=REAL['lay'](ref,im,box,r,flat)
        finally:cv2.warpAffine=wa
        M['lay'].append(got[-1]);return o
    m=M['lay'][M['i']];M['i']+=1;return cv2.warpAffine(im,m,(im.shape[1],im.shape[0])),1
grey=lambda f:(cv2.cvtColor((f[...,:3]+(1-f[...,3:])*.72).clip(0,1),cv2.COLOR_BGR2GRAY)*255).astype(np.uint8)
def loop(F,seq,mid,tag,closed=True):
    if M['mode']==0:o,at=REAL['loop'](F,seq,mid,tag,closed);M['loop'].append((o,at));return o,at
    O,at=M['loop'][M['j']];M['j']+=1;o=[]
    for k in range(len(O)):
        i=max(q for q in range(len(at)) if at[q]<=k)
        if at[i]==k:o.append(F[seq[i]]);continue
        n=at[i+1] if i+1<len(at) else len(O);nx=(i+1)%len(at);q=i if k-at[i]<=n-k else nx;f=F[seq[q]]
        fl=dis.calc(grey(O[k]),grey(O[at[q]]),None);yy,xx=np.mgrid[0:f.shape[0],0:f.shape[1]].astype(np.float32);o.append(cv2.remap(f,xx+fl[...,0],yy+fl[...,1],cv2.INTER_LINEAR))
    return o,at
LAB={}
def cells(n):
    poses._c.clear();OF.clear()   # one sheet at a time: they are large
    if M['mode']==0:
        return REAL['cells'](n)
    L=[]
    for i,(f,b,r) in enumerate(REAL['cells'](n)):
        if (n,i) not in LAB:LAB[n,i]=labels.label(n,i,f,b)
        o=LAB[n,i];x,y,W,H=b;g=np.zeros_like(f);g[...,3]=f[...,3]
        for k,(p,ch) in CODE.items():
            if p==M['mode']-1:g[y:y+H,x:x+W,ch]=(o==k)*f[y:y+H,x:x+W,3]
        OF[id(g)]=(f,g);L.append((g,b,r))
        if (n,i)==(10,1):rig.SRC[0]=f
    return L
def clean(f,box,up=.12,sat=None):
    if id(f) not in OF or M['mode']==0:return REAL['clean'](f,box,up,sat)
    s=OF[id(f)][0];q=REAL['clean'](s,box,up,sat);return f*(q[...,3:]/np.maximum(s[...,3:],1e-3)).clip(0,1)
for n,f in(('lay',lay),('loop',loop),('cells',cells),('clean',clean)):everywhere(n,f)
if __name__=='__main__':
    for k in sys.argv[1:]:
        name,fn=X.SETS[k];M.update(mode=0,lay=[],loop=[]);G=fn(k);C=[]
        for md in(1,2):M.update(mode=md,i=0,j=0);poses._c.clear();C.append(fn(k))
        A=X.pickle.load(open(D+'parts/'+name+'.pkl','rb'))[0]
        for q,(L,ax,ay,o) in G.items():
            Q=A[name+'_'+q];w,h,c=Q['w'],Q['h'],Q['c'];x0=int(round(ax-Q['ax']));y0=int(round(ay-Q['ay']));out=np.zeros((h*-(-Q['n']//c),w*c),np.uint8);assert len(L)==Q['n']
            for i in range(len(L)):
                cut=lambda f:f[y0:y0+h,x0:x0+w];a=np.maximum(cut(L[i])[...,3],.02);v=np.zeros((h,w,7),np.float32)
                for p in(0,1):
                    g=cut(C[p][q][0][i])[...,:3]/a[...,None]
                    # a hammer or a staff lies in all three alike
                    g=np.where(g.max(2,keepdims=True)-np.median(g,2,keepdims=True)>.2,g,0)
                    for t,(pp,ch) in CODE.items():
                        if pp==p:v[...,t]=g[...,ch]
                t=v.argmax(2).astype(np.uint8);t[(v.max(2)<.42)|(cut(L[i])[...,3]<.1)]=0
                # no single specks
                t=cv2.medianBlur(t,3);out[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=t
            cv2.imwrite(D+'parts/mask_%s_%s.png'%(name,q),out*20,[cv2.IMWRITE_PNG_COMPRESSION,9]);print(name,q,os.path.getsize(D+'parts/mask_%s_%s.png'%(name,q))//1024,'KB',flush=True)
