from dlib import *
def tps(src,dst,W,H,lam=0.0,step=4):
    """map that, for each pixel of the new picture, says where in the old one it comes from: new points dst <- old points src"""
    P=np.asarray(dst,np.float64);Q=np.asarray(src,np.float64);n=len(P)
    U=lambda r2:np.where(r2>1e-9,r2*np.log(np.maximum(r2,1e-9)),0)
    d=((P[:,None]-P[None])**2).sum(2);K=U(d)+lam*np.eye(n)*1e3;A=np.zeros((n+3,n+3));A[:n,:n]=K;A[:n,n]=1;A[:n,n+1:]=P;A[n,:n]=1;A[n+1:,:n]=P.T
    w=np.linalg.solve(A,np.vstack([Q,np.zeros((3,2))]))
    gx,gy=np.meshgrid(np.arange(0,W+step,step),np.arange(0,H+step,step));g=np.stack([gx.ravel(),gy.ravel()],1).astype(np.float64)
    B=np.hstack([U(((g[:,None]-P[None])**2).sum(2)),np.ones((len(g),1)),g]);m=(B@w).reshape(gx.shape+(2,)).astype(np.float32)
    # up to full size
    xx,yy=np.meshgrid(np.arange(W,dtype=np.float32)/step,np.arange(H,dtype=np.float32)/step)
    return cv2.remap(m[...,0],xx,yy,cv2.INTER_LINEAR),cv2.remap(m[...,1],xx,yy,cv2.INTER_LINEAR)
def warp(im,src,dst,W,H,lam=0.0):
    mx,my=tps(src,dst,W,H,lam);return cv2.remap(im,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0)).clip(0,1)
def mask(shape,poly,feather=1.2):
    m=np.zeros(shape[:2],np.uint8);cv2.fillPoly(m,[np.round(np.array(poly)*8).astype(np.int32)],255,shift=3);m=m.astype(np.float32)/255
    return cv2.GaussianBlur(m,(0,0),feather)[...,None] if feather else m[...,None]
def over(a,b):return a+b*(1-a[...,3:])       # a on b
def mix(a,b,t):return a*(1-t)+b*t
def sm(t):t=min(1,max(0,t));return t*t*(3-2*t)
def ang(a,b,s,c0,c1,short=None,fs=1):
    """a point swings round the joint: from a (round c0) to b (round c1)"""
    p=np.array(a,float)-c0;q=np.array(b,float)-c1;A=np.arctan2(p[1],p[0]);B=np.arctan2(q[1],q[0]);d=(B-A+np.pi)%(2*np.pi)-np.pi
    if short is not None and np.sign(d)!=short and abs(d)>.6:d+=2*np.pi*short
    r=np.hypot(*p)*(1-s)+np.hypot(*q)*s;t=A+d*s;return np.array([np.cos(t),np.sin(t)])*r*fs
def fwd(src,dst,pts,lam=0.0):
    P=np.asarray(src,np.float64);Q=np.asarray(dst,np.float64);n=len(P);U=lambda r2:np.where(r2>1e-9,r2*np.log(np.maximum(r2,1e-9)),0)
    d=((P[:,None]-P[None])**2).sum(2);A=np.zeros((n+3,n+3));A[:n,:n]=U(d)+lam*np.eye(n)*1e3;A[:n,n]=1;A[:n,n+1:]=P;A[n,:n]=1;A[n+1:,:n]=P.T
    w=np.linalg.solve(A,np.vstack([Q,np.zeros((3,2))]));B=np.hstack([U(((pts[:,None]-P[None])**2).sum(2)),np.ones((len(pts),1)),pts]);return B@w
def splat(im,src,dst,W,H,lam=0.0,ss=3,grow=9):
    """the picture carried forward by the joints: a sheet that turns edge-on or folds stays a sheet"""
    h,w=im.shape[:2];st=6;gx,gy=np.meshgrid(np.arange(0,w+st,st),np.arange(0,h+st,st));m=fwd(src,dst,np.stack([gx.ravel(),gy.ravel()],1).astype(float),lam).reshape(gx.shape+(2,)).astype(np.float32)
    big=cv2.resize(im,(w*ss,h*ss),interpolation=cv2.INTER_CUBIC).clip(0,1);xs=(np.arange(w*ss,dtype=np.float32)+.5)/ss-.5;ys=(np.arange(h*ss,dtype=np.float32)+.5)/ss-.5
    X,Y=np.meshgrid(xs/st,ys/st);U_=cv2.remap(m[...,0],X,Y,cv2.INTER_LINEAR);V_=cv2.remap(m[...,1],X,Y,cv2.INTER_LINEAR)
    al=cv2.dilate((im[...,3]>.02).astype(np.uint8),np.ones((grow,grow),np.uint8));al=cv2.resize(al,(w*ss,h*ss),interpolation=cv2.INTER_NEAREST)>0
    u=U_[al];v=V_[al];c=big[al];ok=(u>=0)&(v>=0)&(u<W-1.01)&(v<H-1.01);u=u[ok];v=v[ok];c=c[ok];iu=u.astype(int);iv=v.astype(int);fu=u-iu;fv=v-iv;ww=c[:,3]+.02
    acc=np.zeros((5,W*H))
    for dx,dy,k in((0,0,(1-fu)*(1-fv)),(1,0,fu*(1-fv)),(0,1,(1-fu)*fv),(1,1,fu*fv)):
        j=(iv+dy)*W+iu+dx;q=k*ww
        for ch in range(4):acc[ch]+=np.bincount(j,q*c[:,ch],W*H)
        acc[4]+=np.bincount(j,q,W*H)
    o=np.zeros((H*W,4),np.float32);g=acc[4]>.004;o[g]=(acc[:4,g]/acc[4,g]).T;return o.reshape(H,W,4).clip(0,1)
def fill(im,hole):
    """paint a small hole from what surrounds it"""
    a=im[...,3];m=((hole[...,0]>.05)&(a<.98)).astype(np.uint8);b=(un(im)[...,:3]);r=cv2.inpaint(b,m,5,cv2.INPAINT_TELEA).astype(np.float32)/255;o=im.copy();g=m>0;o[g,:3]=r[g];o[g,3]=1;return o
