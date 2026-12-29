"""Which pixel is what: 1 skin, 2 beard, 3 cloth of the head, 4 the main cloth (vest, dress, red coat, cloak), 5 the light cloth (shirt, sleeves, robe),
   6 the third cloth (trousers, blue tunic, sash), 0 left as drawn. Marked on the drawings themselves, then carried through the very same steps
   as the pictures; in the frames between two drawings the optical flow carries it.
   labels.py show N  -> picture for the eye"""
from rig import *
import rig
from zones import Z
from scipy import ndimage as nd
def who(n,i):
    if n==0:return('pw','nw','nm','pm','pe')[i]
    return'nm' if n in(1,2,3) else 'nw' if n in(4,5,6) else 'pm' if n in(7,8,9) else 'pw'
yy_=lambda a:np.mgrid[0:a.shape[0],0:a.shape[1]][0]
def label(n,i,f,b):
    w=who(n,i);x,y,W,H=b;g=f[y:y+H,x:x+W];a=g[...,3];c=np.where(a[...,None]>.05,g[...,:3]/np.maximum(a[...,None],.05),0).clip(0,1)
    q=cv2.cvtColor(cv2.bilateralFilter((c*255).astype(np.uint8),7,26,4),cv2.COLOR_BGR2HSV_FULL).astype(np.float32);h=q[...,0]*360/255;s=q[...,1]/2.55;v=q[...,2]/2.55;h=np.where(h>330,h-360,h);al=a>.3;o=np.zeros(a.shape,np.uint8)
    k=dict(Z.get((n,i),{}));P=lambda L:poly(a.shape,L,0)[...,0]>.5;U=lambda L:np.any([P(p) for p in L],0) if L else np.zeros(a.shape,bool)
    big=lambda m,r:cv2.GaussianBlur(m.astype(np.float32),(0,0),r)
    if w in('nm','nw'):
        # faces and hands: blobs of skin; brooches and embroidery are too small or too yellow
        sk=al&(h>12)&(h<27.5)&(s>30)&(s<64)&(v>46);sk=cv2.morphologyEx(sk.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8));N,L,st,_=cv2.connectedComponentsWithStats(sk);F=np.zeros(a.shape,np.uint8);u=1 if n else 4;big1=sorted([(st[j,4],j) for j in range(1,N)],reverse=True)[:4]
        for z,j in big1:
            x1,y1,w1,h1=st[j,:4]
            if z>150*u and z>.38*w1*h1 and w1<3.2*h1:q=np.argwhere(L==j)[:,::-1].astype(np.int32);cv2.fillConvexPoly(F,cv2.convexHull(q),1)
        F=cv2.dilate(F,np.ones((5,5),np.uint8))>0
        red=(h<19)&(s>36)&(v>9)|(h<24.5)&(s>50)&(v>9)&(v<56)&(big((h<14)&(s>42)&(v>12),9)>.3)
        o[al&red&~F]=4;o[al&(h>25)&(h<46)&(s<52)&(v>34)&(o==0)&~F]=3
        if w=='nm':o[al&(h>185)&(h<330)&(s>8)&(v>9)&~F]=6
        if w=='nm':o[(o==4)&(h>14)&((yy_(a)>.86*H)|(big(o==4,9)<.4))]=0   # the boots and the cane stay as they are
        o[(o==3)&(big(o==3,5)<.45)]=0;o[(o==4)&(big(o==4,4)<.2)]=0
        return o
    if 'S' not in k:return o
    S=U(k['S']);K=U(k.get('K',[]));Hd=P(k['H'])
    skin=al&S&(h>4)&(h<(30 if w=='pm' else 29))&(s>(33 if w=='pm' else 45))&(v>14)
    yy=np.mgrid[0:a.shape[0],0:a.shape[1]][0]
    if w=='pm':   # vest, shirt, trousers and boots go over into each other: one cloth, whose shade says which it is
        face=P(k['S'][0]);beard=al&face&(v<34)&(s>18)&(h<34);o[al]=4;o[al&Hd]=3;o[skin]=1;o[beard&~skin|beard&(v<30)]=2;o[al&(v<9)]=0
        bt=BOOT.get((n,i))
        if bt:o[al&(yy>bt[0])&(np.mgrid[0:a.shape[0],0:a.shape[1]][1]>bt[1])]=0
    elif w=='pw':
        o[al&(h>=26)]=5;o[al&(h<26)&(s>40)]=4;o[al&(h>=25)&(s>55)&(v>42)]=6;o[al&(big(o==6,5)<.35)&(o==6)]=5;o[al&(o==5)&(v<47)&(s>50)]=0
        low=HEM.get((n,i))   # stains and the skirt under the dress go with the dress
        if low:o[al&(yy>low[0])]=4
        if low and len(low)>1:o[al&(np.mgrid[0:a.shape[0],0:a.shape[1]][1]<low[1])&((o==5)|(o==6)|(o==0))&~Hd&~S]=4
        o[al&Hd&((h>25)|(s<48))&(v>20)]=3;o[al&Hd&(o!=3)&(yy<max(q[1] for q in k['S'][0]))]=0;o[al&Hd&(o==0)&(yy<max(q[1] for q in k['S'][0]))&(s>45)&(v>20)&(h<30)]=1;o[skin]=1;o[al&(v<9)]=0
    else:o[al]=4;o[al&(v<9)]=0
    o[K&~((o==1)&S)]=0
    return o
HEM={(0,0):(690,),(10,1):(322,),(10,6):(328,),(10,7):(268,),(10,8):(236,),(10,9):(272,),(10,10):(256,),(10,11):(232,),(11,3):(318,),(12,0):(288,),(12,1):(282,),(12,2):(999,92),(12,3):(999,125),(12,4):(999,130),(12,5):(999,120),(12,6):(262,),**{(11,i):(236,) for i in range(6,12)}}
BOOT={(0,3):(860,0),(7,3):(437,0),(7,5):(405,0),(7,6):(382,0),(8,1):(398,0),(9,5):(385,0),**{(7,i):(296,92) for i in(7,8,9)},**{(8,i):(292,85) for i in range(5,10)}}
CODE={1:(0,0),3:(0,1),4:(0,2),5:(1,0),6:(1,1),2:(1,2)}
if __name__=='__main__':
    C=np.float32([(0,0,0),(.4,.5,.95),(.1,.1,.35),(.95,.95,.4),(.2,.2,.85),(.3,.85,.95),(.85,.45,.2)]);R=[]
    n=int(sys.argv[1]);D=os.environ['SLAVEART']+'/'
    for i,(f,b,_) in enumerate(cells(n)):
        o=label(n,i,f,b);x,y,W,H=b;g=f[y:y+H,x:x+W];l=g[...,:3].mean(2,keepdims=True);t=C[o]*(.35+l*.9)+(1-g[...,3:])*.8;R.append(cv2.copyMakeBorder(t,0,560-H if n else 1080-H,0,6,cv2.BORDER_CONSTANT))
    m=len(R)//2 if n else 5;cv2.imwrite(D+'l%02d.png'%n,cv2.resize(np.vstack([np.hstack([cv2.copyMakeBorder(r,0,0,0,500-min(500,r.shape[1]),cv2.BORDER_CONSTANT)[:,:500] if n else r for r in R[j:j+m]]) for j in range(0,m*(2 if n and len(R)%m==0 else 1),m)])*255,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA).clip(0,255))
