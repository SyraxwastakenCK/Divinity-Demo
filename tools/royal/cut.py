"""The two palaces and the five shipyards, cut out of the player's drawings -> parts/places.pkl"""
import cv2,numpy as np,io,base64,pickle,os
from PIL import Image
D=os.environ.get('ROYAL','/tmp/claude-0/s/365600678939/scratchpad/royal')+'/'
# name: sheet, width in the game's file, painted smoke that goes (the game has smoke that moves)
L=dict(palace_sand=(1,930,[]),palace_grand=(2,1160,[]),yard_dry=(10,790,[]),yard_dry_great=(11,1160,[]),yard_great=(12,1160,[[(120,30),(225,30),(208,97),(140,97)],[(250,5),(360,5),(345,64),(292,73),(258,73)]]),yard_mid=(13,880,[]),yard_small=(14,790,[]))
P={};A={}
for k,(n,w,sm) in L.items():
    im=cv2.imread(D+'%02d.png'%n,-1);a=im[...,3].copy()
    if sm:
        # what is grey and pale up there
        q=im.shape[1]/950.;hsv=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV);R=np.zeros_like(a)
        for p in sm:cv2.fillPoly(R,[(np.array(p,np.float32)*q).astype(np.int32)],1)
        a[(R>0)&(a<235)]=0
        N,Q,s,_=cv2.connectedComponentsWithStats((a>30).astype(np.uint8))
        for i in range(1,N):
            if s[i,4]<4000:
                m=Q==i
                if (R[m]>0).mean()>.6:a[m]=0
    a[a<20]=0;N,Q,s,_=cv2.connectedComponentsWithStats((a>40).astype(np.uint8));bad=np.isin(Q,[i for i in range(1,N) if s[i,4]<60]);a[bad]=0
    ys,xs=np.nonzero(a);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;f=im[y0:y1,x0:x1].astype(np.float32)/255;f[...,3]=a[y0:y1,x0:x1]/255.;f[...,:3]*=f[...,3:];sc=w/(x1-x0);h=round((y1-y0)*sc)
    g=cv2.resize(cv2.GaussianBlur(f,(0,0),.36/sc),(w,h),interpolation=cv2.INTER_AREA);b=np.where(g[...,3:]>.004,g[...,:3]/np.maximum(g[...,3:],.004),0).clip(0,1);q=Image.fromarray((np.dstack([b[...,::-1],g[...,3]])*255+.5).astype(np.uint8),'RGBA')
    o=io.BytesIO();q.save(o,'WEBP',quality=86,alpha_quality=90,method=6);P['b_'+k]='data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode();A[k]=(w,h);q.save(D+'parts/'+k+'.png');print(k,w,h,len(o.getvalue())//1024,'KB',flush=True)
pickle.dump((A,P),open(D+'parts/places.pkl','wb'))
