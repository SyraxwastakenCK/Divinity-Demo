"""The fourteen sheets of the people of the medieval east, drawn by the player of this world: every figure on a small canvas of its own.
   EASTFOLK: the working folder with src/<name>.png. Names: pm, pw the common man and woman, bm, gf the boy and the girl, nm, nw the nobles, qw the queen;
   the sheets are numbered from 1. All measures are those of a sheet 2688 points wide (pw1 came at half that size)."""
import os,cv2,numpy as np
D=os.environ.get('EASTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ea')+'/'
CX=[642,1082,1521,1963,2404]
R4=((215,500),(540,815),(860,1135),(1185,1435));R2=((215,800),(870,1430))
_s={};_c={}
def raw(n):
    if n not in _s:
        im=cv2.imread(D+'src/%s.png'%n,-1)
        if im.shape[1]<2000:im=cv2.resize(im,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
        _s[n]=im
    return _s[n]
def pose(n,r,i):
    """the figure alone, colours times alpha (0..1), on a canvas of 560 wide; and where that canvas lies on the sheet"""
    k=(n,r,i)
    if k not in _c:
        y0,y1=(R4 if n in('bm1','gf1') else R2)[r];x0=CX[i]-280;im=raw(n);o=np.zeros((y1-y0,560,4),np.float32);a,b=max(0,x0),min(im.shape[1],x0+560);o[:,a-x0:b-x0]=im[y0:y1,a:b].astype(np.float32)/255
        N,L,s,c=cv2.connectedComponentsWithStats((o[...,3]>.4).astype(np.uint8));best=max(range(1,N),key=lambda j:s[j,4]-9*abs(c[j][0]-280))
        # earrings and tassels may hang loose; a number or a neighbour never does
        m=(L==best).astype(np.uint8);B=s[best]
        for j in range(1,N):
            if j!=best and s[j,4]>6 and B[0]-20<c[j][0]<B[0]+B[2]+20 and B[1]-20<c[j][1]<B[1]+B[3]*.9:m|=(L==j).astype(np.uint8)
        m=cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32),(0,0),.7);o[...,3]*=m;o[...,:3]*=o[...,3:];_c[k]=(o,(x0,y0))
    return _c[k][0].copy(),_c[k][1]
def box(f):
    a=f[...,3]>.3;y=np.where(a.any(1))[0];x=np.where(a.any(0))[0];return int(x[0]),int(y[0]),int(x[-1]-x[0]+1),int(y[-1]-y[0]+1)
