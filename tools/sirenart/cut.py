"""body and loose pieces of every drawing -> cells/<k><row><i>.png (600x600, rgba) : body alone, fx alone"""
import cv2,numpy as np,sys,json
from concurrent.futures import ThreadPoolExecutor
S='/tmp/claude-0/s/365600678939/scratchpad/siren/'
CX=[642,1082,1521,1963,2404];W=640
def one(a):
    k,j=a;im=cv2.imread(S+f'src/{k}{j}_raw.png',-1);al=im[...,3].astype(np.float32)/255;H={}
    for r,(y0,y1) in enumerate(((215,800),(880,1428))):
        A=al[y0:y1];I=im[y0:y1];hard=(A>.62).astype(np.uint8);n,L,st,ce=cv2.connectedComponentsWithStats(hard,connectivity=4)
        big=sorted([c for c in range(1,n) if st[c,4]>9000 and st[c,0]>300],key=lambda c:-st[c,4])
        for i,cx in enumerate(CX):
            mine=[c for c in big if abs(st[c,0]+st[c,2]/2-cx)<215]
            if not mine:print('none',k,j,r,i);continue
            m=np.isin(L,mine[:2] if k+str(j)+str(r)+str(i) in('a30'+'0','b30'+'0') else mine[:1]).astype(np.uint8)
            near=cv2.dilate(m,np.ones((7,7),np.uint8));body=np.where(near>0,A,0)
            x0=cx-W//2;cell=np.zeros((600,W,4),np.uint8);fx=np.zeros_like(cell);h=y1-y0;xs=max(0,x0);xe=min(im.shape[1],x0+W)
            cell[:h,xs-x0:xe-x0,:3]=I[:,xs:xe,:3];cell[:h,xs-x0:xe-x0,3]=(body[:,xs:xe]*255).astype(np.uint8)
            o=A.copy();o[near>0]=0;v=I[...,:3].max(2);o[v<70]=0;o[:,:max(0,cx-218)]=0;o[:,cx+218:]=0
            fx[:h,xs-x0:xe-x0,:3]=I[:,xs:xe,:3];fx[:h,xs-x0:xe-x0,3]=(o[:,xs:xe]*255).astype(np.uint8)
            cv2.imwrite(S+f'cells/{k}{j}{r}{i}.png',cell);cv2.imwrite(S+f'cells/{k}{j}{r}{i}_fx.png',fx)
import os;os.makedirs(S+'cells',exist_ok=True)
with ThreadPoolExecutor(4) as X:list(X.map(one,[(k,j) for k in 'abc' for j in(1,2,3)]))
