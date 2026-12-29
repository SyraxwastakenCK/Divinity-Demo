"""In-betweens (RIFE) for the older frame sets: camel, lion, deer, desert animals, birds, and the people of the tribes and of the first desert ages.
   between.py animals|people part parts  -> parts/<key>.pkl; every drawn picture stays, two or three new ones come between it and the next"""
import sys,os,json,glob,pickle,time
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dragontool'))
import cv2,numpy as np,io,base64
from dlib import rife
from PIL import Image
S=os.environ.get('ANIMALS','/tmp/claude-0/s/365600678939/scratchpad/an')+'/';M=json.load(open(S+'meta.json'))
SLOW=('sleep','idle','graze','feed','drink','perchfeed','glide','sit','eat','chant','channel','heal')
def job(kind):
    o=[]
    if kind=='animals':
        for k,A in M['anims'].items():
            for q,v in A['seq'].items():
                if v['n']>1:o.append((k+'_'+q,v['n'],bool(v.get('loop')),q))
    else:
        for k,A in M['civ'].items():
            for q,v in A.items():
                if isinstance(v,dict) and v.get('n',1)>1:o.append(('a_'+k+'_'+q,v['n'],q in('walk','run','idle','sleep','chant','channel','heal','sit','eat') and not(q=='sleep' and k[:5]=='tribe') and not(q=='sit' and k[:5]=='tribe'),q))
    return o
def grid(F):
    h,w=F[0].shape[:2];n=len(F);c=max(1,min(n,int(np.ceil((n*h/w)**.5))));r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32)
    for i,f in enumerate(F):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
    al=sh[...,3:].clip(0,1);al[al<.012]=0;rgb=np.where(al>0,sh[...,:3]/np.maximum(al,.004),0).clip(0,1);b=io.BytesIO();Image.fromarray((np.dstack([rgb[...,::-1],al])*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=80,alpha_quality=85,method=5);return c,w,h,'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def one(key,n,loop,q):
    a=np.array(Image.open(glob.glob(S+'src/'+key+'.*')[0]).convert('RGBA')).astype(np.float32)[...,[2,1,0,3]]/255;a[...,:3]*=a[...,3:];h=a.shape[0];w=a.shape[1]//n;m=3 if q not in('sleep',) else 4
    Z=1.5 if h<150 else 1.;W2=-(-int(w*Z+16)//32)*32;H2=-(-int(h*Z+16)//32)*32;F=[a[:,i*w:i*w+w] for i in range(n)]
    def big(f):
        p=np.zeros((H2,W2,4),np.float32);g=cv2.resize(f,(int(w*Z),int(h*Z)),interpolation=cv2.INTER_CUBIC).clip(0,1) if Z!=1 else f;p[8:8+g.shape[0],8:8+g.shape[1]]=g;return p
    B=[big(f) for f in F];O=[]
    for i in range(n):
        O.append(F[i])
        if i<n-1 or loop:
            j=(i+1)%n;d=np.abs(F[i]-F[j]).mean()
            if d<.0004:O+=[F[i]]*(m-1);continue
            for g in rife(B[i],B[j],[t/m for t in range(1,m)],'bt%d'%os.getpid()):
                g=g[8:8+int(h*Z),8:8+int(w*Z)];O.append(cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA) if Z!=1 else g)
    c,w,h,s=grid(O);pickle.dump((dict(n=len(O),c=c,w=w,h=h,m=m,loop=int(loop)),s),open(S+'parts/'+key+'.pkl','wb'));print(key,n,'->',len(O),len(s)//1024,'KB',flush=True)
if __name__=='__main__':
    L=job(sys.argv[1]);p,N=int(sys.argv[2]),int(sys.argv[3])
    if len(sys.argv)>4:L=[x for x in L if x[0] in sys.argv[4:]]
    for x in L[p::N]:
        if not os.path.exists(S+'parts/'+x[0]+'.pkl'):one(*x)
