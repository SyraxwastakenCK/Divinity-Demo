import cv2,numpy as np,sys
def load(n,flip=False):
    im=cv2.imread('mk/'+n+'.png',-1);return im
def grid(names,out,s=2,cols=None,st=20,lab=100):
    T=[]
    for n in names:
        im=load(n);ys,xs=np.where(im[...,3]>60);x0,x1,y0,y1=max(0,xs.min()-8),min(im.shape[1],xs.max()+8),max(0,ys.min()-8),min(im.shape[0],ys.max()+8)
        im=im[y0:y1,x0:x1].astype(np.float32);A=im[...,3:]/255;b=im[...,:3]*A+(1-A)*np.array([205,225,210]);b=b*.72+70;b=cv2.resize(b.clip(0,255).astype(np.uint8),None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC);H,W=b.shape[:2]
        for v in range((x0+st-1)//st*st,x1,st):
            X=int((v-x0)*s);m=v%lab==0;cv2.line(b,(X,0),(X,H),(0,0,255) if m else (200,120,60),1 if not m else 1)
            if v%(lab//2)==0:cv2.putText(b,str(v),(X+2,11),0,.42,(0,0,180),1)
        for v in range((y0+st-1)//st*st,y1,st):
            Y=int((v-y0)*s);m=v%lab==0;cv2.line(b,(0,Y),(W,Y),(0,0,255) if m else (200,120,60),1)
            if v%(lab//2)==0:cv2.putText(b,str(v),(1,Y-2),0,.42,(0,0,180),1)
        cv2.putText(b,n,(W//2-50,H-6),0,.6,(0,0,0),2);T.append(b)
    c=cols or len(T);R=[]
    for i in range(0,len(T),c):
        r=T[i:i+c];h=max(t.shape[0] for t in r);R.append(np.hstack([cv2.copyMakeBorder(t,0,h-t.shape[0],0,6,cv2.BORDER_CONSTANT) for t in r]))
    w=max(r.shape[1] for r in R);cv2.imwrite(out,np.vstack([cv2.copyMakeBorder(r,0,6,0,w-r.shape[1],cv2.BORDER_CONSTANT) for r in R]))
if __name__=='__main__':grid(sys.argv[2].split(','),sys.argv[1],float(sys.argv[3]),int(sys.argv[4]) if len(sys.argv)>4 else None)
