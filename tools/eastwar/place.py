"""Every drawing on the common canvas: a standing man is 200 points tall, the floor is at AY."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cut import *
CW,CH,AX,AY=640,400,320,360
K=dict(k0=.386,k1=.375,k2=.38,g0=.43,g1=.43,g2=.43,g3=.43,s0=.44,s1=.43,s2=.6,s3=.293,s4=.293,n0=.42,n1=.425,n2=.33,n2b=.435,n3=.592,n4=.6,a0=.43,a1=.41,a2=.415,a3=.44,m0=.45,m1=.44,m2=.45,m3=.473)
_p={}
def scale(n,r):return K['n2b'] if n=='n2' and r else K[n]
def feet(a,b,k):
    """the middle between the feet"""
    y1=b[1]+b[3];u=np.unique(np.where(a[y1-int(14/k):y1-1]>.6)[1]);return (u[0]+u[-1])/2
def pose(n,r,i,how='feet',dx=0,low=0,full=0):
    """how: 'feet', 'box' the middle of the figure, or the x on its own window"""
    key=(n,r,i,how,dx,low,full)
    if key in _p:return _p[key]
    f,c,b,_=cut(n)[r][i];g=f if full else c;k=scale(n,r);ax=feet(g[...,3],b,k) if how=='feet' else b[0]+b[2]/2 if how=='box' else how;ay=b[1]+b[3]-1
    h=cv2.GaussianBlur(g,(0,0),.36/k) if k<.9 else g;_p[key]=cv2.warpAffine(h,np.float32([[k,0,AX-ax*k+dx],[0,k,AY-ay*k+low]]),(CW,CH),flags=cv2.INTER_LINEAR);return _p[key]
BG=np.float32([.55,.72,.62])
def grid(f,x0=180,y0=130,w=290,h=250,z=2,name=''):
    c=f[y0:y0+h,x0:x0+w];c=c[...,:3]+(1-c[...,3:])*BG;c=(cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC)*255).clip(0,255).astype(np.uint8)
    for X in range((x0+19)//20*20,x0+w,20):p=(X-x0)*z;cv2.line(c,(p,0),(p,h*z),(0,0,255) if X%100==0 else (225,235,225),1);cv2.putText(c,str(X),(p+1,9),0,.32,(0,0,200),1)
    for Y in range((y0+19)//20*20,y0+h,20):p=(Y-y0)*z;cv2.line(c,(0,p),(w*z,p),(0,0,255) if Y%100==0 else (225,235,225),1);cv2.putText(c,str(Y),(0,p+9),0,.32,(0,0,200),1)
    cv2.putText(c,name,(w*z-90,h*z-8),0,.6,(0,0,0),2);return c
if __name__=='__main__':
    # place.py out.jpg columns sheet,row,i[,how[,dx]] ...
    o=[];
    for q in sys.argv[3:]:
        a=q.split(',');h=a[3] if len(a)>3 else 'feet';h=h if h in('feet','box') else float(h);f=pose(a[0],int(a[1]),int(a[2]),h,float(a[4]) if len(a)>4 else 0);o.append(grid(f,name=q[:7]))
    c=int(sys.argv[2])
    while len(o)%c:o.append(o[0]*0)
    cv2.imwrite(sys.argv[1],np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]))
