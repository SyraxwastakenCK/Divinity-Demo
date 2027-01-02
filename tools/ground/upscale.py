#!/usr/bin/env python3
"""The painted grounds of the game four times as sharp: the same paintings (256 points), enlarged by Real-ESRGAN (BSD-3, an image model that redraws edges
and brush strokes), wrapped round at the edges so that they still tile, with the colours of the painting kept (the low frequencies are put back).
   python3 tools/ground/upscale.py MODEL.onnx IN_DIR OUT_DIR name ...      needs onnxruntime, numpy, opencv, scipy"""
import sys,os,time,numpy as np,cv2,onnxruntime as ort
from scipy.ndimage import gaussian_filter
M,I,O=sys.argv[1:4];o=ort.SessionOptions();o.intra_op_num_threads=int(os.environ.get('T','2'));s=ort.InferenceSession(M,o,providers=['CPUExecutionProvider']);n=s.get_inputs()[0];P=32
os.makedirs(O,exist_ok=True)
def run(a):                                       # a: 0..1 rgb
    sh=n.shape;h,w=a.shape[:2];x=a.transpose(2,0,1)[None].astype(np.float32);return s.run(None,{n.name:x})[0][0].transpose(1,2,0)
for k in sys.argv[4:]:
    t=time.time();a=cv2.imread(f'{I}/tx_g_{k}.webp')[...,::-1].astype(np.float32)/255;b=np.pad(a,((P,P),(P,P),(0,0)),mode='wrap');r=run(b);z=r.shape[0]//b.shape[0];r=r[P*z:-P*z,P*z:-P*z]
    u=cv2.resize(np.pad(a,((8,8),(8,8),(0,0)),mode='wrap'),None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC)[8*z:-8*z,8*z:-8*z];g=lambda q:gaussian_filter(q,(5*z/4*2,5*z/4*2,0),mode='wrap');r=np.clip(r+g(u)-g(r),0,1)
    cv2.imwrite(f'{O}/{k}.png',(r[...,::-1]*255+.5).astype(np.uint8));print(k,r.shape,round(time.time()-t,1),flush=True)
