import cv2,numpy as np,subprocess,os,glob
from concurrent.futures import ThreadPoolExecutor
D='/tmp/claude-0/s/365600678939/scratchpad/dk/'
RI=glob.glob('/tmp/claude-0/s/365600678939/scratchpad/rife/*/rife-ncnn-vulkan')[0];RD=os.path.dirname(RI)
def rd(n):
    im=cv2.imread(D+n+'.png' if '/' not in n else n,-1).astype(np.float32)/255
    im[...,:3]*=im[...,3:];return im     # premultiplied BGRA
def un(p):
    a=p[...,3:].clip(0,1);o=np.zeros_like(p);o[...,3:]=a;o[...,:3]=np.where(a>1/255,p[...,:3]/np.maximum(a,1/255),0);return (o.clip(0,1)*255+.5).astype(np.uint8)
def save(n,p):cv2.imwrite(n,un(p))
def put(im,W,H,x,y):
    M=np.float32([[1,0,x],[0,1,y]]);return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_LINEAR)
def on(p,bg):
    return p[...,:3]+(1-p[...,3:])*np.array(bg,np.float32)
_c=[0]
def rife(a,b,ts,tag,m='rife-v4.6'):
    """in-betweens of two premultiplied frames; drawn on black and on white, so that the transparency comes out too"""
    T=D+'t/';os.makedirs(T,exist_ok=True);jobs=[]
    for k,bg in(('b',(0,0,0)),('w',(1,1,1))):
        for q,im in(('0',a),('1',b)):cv2.imwrite(f'{T}{tag}{k}{q}.png',(on(im,bg).clip(0,1)*255+.5).astype(np.uint8))
        for i,t in enumerate(ts):jobs.append([RI,'-0',f'{T}{tag}{k}0.png','-1',f'{T}{tag}{k}1.png','-o',f'{T}{tag}{k}_{i}.png','-s',str(t),'-m',RD+'/'+m,'-g','-1','-j','1:1:1'])
    with ThreadPoolExecutor(4) as X:list(X.map(lambda j:subprocess.run(j,capture_output=True),jobs))
    out=[]
    for i in range(len(ts)):
        B=cv2.imread(f'{T}{tag}b_{i}.png').astype(np.float32)/255;Wt=cv2.imread(f'{T}{tag}w_{i}.png').astype(np.float32)/255
        al=1-(Wt-B).mean(2);al=np.clip((al-.03)/.94,0,1);p=np.dstack([np.minimum(B,al[...,None]),al]);out.append(p)
    return out
def sheet(L,out,C,bg=(80,150,110),s=.5,names=None):
    h,w=L[0].shape[:2];h2,w2=int(h*s),int(w*s);R=-(-len(L)//C);B=np.zeros((R*h2,C*w2,3),np.float32);B[:]=np.array(bg)/255
    for i,p in enumerate(L):
        q=cv2.resize(p,(w2,h2),interpolation=cv2.INTER_AREA);y=i//C*h2;x=i%C*w2;B[y:y+h2,x:x+w2]=q[...,:3]+B[y:y+h2,x:x+w2]*(1-q[...,3:])
    B=(B.clip(0,1)*255).astype(np.uint8).copy()
    for i in range(len(L)):cv2.putText(B,str(names[i] if names else i),(i%C*w2+6,i//C*h2+18),0,.5,(255,255,255),1)
    cv2.imwrite(out,B)
def bottom(p):return int(np.where((p[...,3]>.6).sum(1)>3)[0].max())
def align(ref,im,y0,y1,rx=90,ry=14):
    """how far im has to move to lie on ref, judged by the rows y0..y1 of ref"""
    a=ref[y0:y1];best=(1e9,0,0)
    A=cv2.resize(a,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    for dy in range(-ry,ry+1,2):
        for dx in range(-rx,rx+1,2):
            b=cv2.warpAffine(im,np.float32([[1,0,dx],[0,1,dy]]),(im.shape[1],im.shape[0]))[y0:y1] if 0 else np.roll(np.roll(im,dy,0),dx,1)[y0:y1]
            e=float(np.abs(A-b[::2,::2]).mean())
            if e<best[0]:best=(e,dx,dy)
    return best
