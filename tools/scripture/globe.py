"""The world on the title leaf of the Holy Book is the player's own drawing: it is cut out of their picture of the leaf, redrawn four times as sharp by Real-ESRGAN
   and taken off its parchment (what the paper shows through stays see-through).   python3 tools/scripture/globe.py PICTURE MODEL.onnx dist/book/b_globe.webp"""
import sys,numpy as np,onnxruntime as ort
from PIL import Image,ImageFilter
P,M,O=sys.argv[1:4];im=Image.open(P).convert('RGB');a=np.asarray(im.crop((247,862,648,1206))).astype(np.float32)/255;H,Wd=a.shape[:2]
so=ort.SessionOptions();so.intra_op_num_threads=3;s=ort.InferenceSession(M,so,providers=['CPUExecutionProvider']);n=s.get_inputs()[0].name;Z=4;r=np.zeros((H*Z,Wd*Z,3),np.float32);T=128;Q=12
for y in range(0,H,T):
    for x in range(0,Wd,T):
        y0,x0,y1,x1=max(0,y-Q),max(0,x-Q),min(H,y+T+Q),min(Wd,x+T+Q);o=s.run(None,{n:a[y0:y1,x0:x1].transpose(2,0,1)[None]})[0][0].transpose(1,2,0)
        ye,xe=min(H,y+T),min(Wd,x+T);r[y*Z:ye*Z,x*Z:xe*Z]=o[(y-y0)*Z:(ye-y0)*Z,(x-x0)*Z:(xe-x0)*Z]
r=np.clip(r,0,1);h,w=r.shape[:2];yy,xx=np.mgrid[0:h,0:w]
cx,cy,rx,ry=(255+502.5*.385-247)*Z,474*.385*Z,355*.385*Z,344.5*.385*Z   # the golden ring round the world
d=np.hypot((xx-cx)/rx,(yy-cy)/ry)
# the paper: what is light round about, smoothed over the drawing
f=np.asarray(Image.fromarray((r*255).astype('uint8')).resize((w//8,h//8),Image.LANCZOS)).astype(float)/255;D=np.hypot((np.mgrid[0:h//8,0:w//8][1]*8-cx)/rx,(np.mgrid[0:h//8,0:w//8][0]*8-cy)/ry);ok=(D>1.22)&(f.min(2)>.68);bg=np.median(f[ok],0);print('paper',bg)
q=np.clip(r/bg,0,1);al=np.clip((1-q.min(2)-.05)/.55,0,1);al=np.where(d<1.0,1,al);al=np.where(d>1.37,0,al)
al=np.where((d>=1.0)&(d<1.006),1,al);c=np.where(al[...,None]>.02,np.clip((r-bg*(1-al[...,None]))/np.maximum(al[...,None],.02),0,1),r)
v=Image.fromarray((np.dstack([c,al])*255+.5).astype('uint8'),'RGBA');z=int(rx*1.36);v=v.crop((int(cx)-z,int(cy)-z,int(cx)+z,int(cy)+z)).resize((720,720),Image.LANCZOS);v.save(O,quality=88,method=6)
