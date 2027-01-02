"""the movements of the sirens: drawn poses with in-betweens (RIFE), and a wave through the body where one pose is enough -> seq/<k>_<name>.pkl"""
import sys,os,pickle;sys.path.insert(0,'/home/user/divinity-demo/tools/dragontool')
from dlib import *
S=os.environ.get('SIREN','/tmp/claude-0/s/365600678939/scratchpad/siren/')
N3=[.25,.5,.75];B2=[.17,.83];T4=[.2,.4,.6,.8]
# name: (loop, fps, [pose, in-betweens to the next, pose ...])
SEQ=dict(
 a_idle=(1,9,['a100',T4,'a102',T4,'a104',T4]),a_song=(1,10,['a200',B2,'a201',T4,'a202',T4,'a201',B2]),a_cry=(1,12,['a200',T4,'a204',T4]),
 a_attack=(0,15,['a210',B2,'a211',N3,'a212',N3,'a214',N3,'a211']),a_grab=(0,12,['a301',T4,'a302',B2,'a303']),a_drag=(0,12,['a304',N3,'a310',N3,'a311',B2,'a313',T4,'a314']),
 b_idle=(1,9,['b100',T4,'b101',T4,'b103',T4,'b104',T4]),b_song=(1,10,['b200',T4,'b201',T4,'b202',T4,'b201',T4]),b_cry=(0,12,['b201',B2,'b203',N3,'b203',B2,'b204']),
 b_attack=(0,15,['b211',N3,'b212',N3,'b213',N3,'b212',N3,'b211']),b_grab=(0,12,['b300',N3,'b301',T4,'b302',T4,'b303']),b_drag=(0,12,['b304',B2,'b310',N3,'b311',T4,'b312',T4,'b313',T4,'b314']),
 c_cry=(0,12,['c211',T4,'c212',T4,'c212',T4,'c214']),
 c_attack=(0,15,['c201',N3,'c202',N3,'c203',N3,'c202',N3,'c201']),c_grab=(0,12,['c302',T4,'c303',B2,'c304']),c_drag=(0,12,['c310',N3,'c311',T4,'c312',T4,'c313']))
WAVE=dict(a_swim=('a114',-1),b_swim=('b111',-1),c_swim=('c114',1),c_idle=('c104',0),c_song=('c102',0))
# singing: the forearms rise and sink round the elbows (x, y, side, degrees, when)
ARM=dict(c_song=[(250,232,-1,10,0.),(420,228,1,11,1.3)])
def arms(im,k,t):
    h,w=im.shape[:2];X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32));dx=X*0;dy=X*0
    for cx,cy,d,a,f in ARM.get(k,()):
        u=((X-cx)*d/34+.35).clip(0,1);u=u*u*(3-2*u)*np.clip((cy+70-Y)/50,0,1);g=u*np.radians(a*np.sin(t+f))*d;c,s=np.cos(g),np.sin(g);px,py=X-cx,Y-cy;dx+=px*c-py*s-px;dy+=px*s+py*c-py
    return cv2.remap(im,X+dx,Y+dy,cv2.INTER_LINEAR) if k in ARM else im
# REG=1: the same movements of the maps of regions.py -> sqr/
REG=os.environ.get('REG');SRC,OUT=('reg/','sqr/') if REG else ('cov/','seq/')
def R(n):
    im=rd(S+SRC+n+'.png');p=np.zeros((608,640,4),np.float32);p[:600]=im;return p
def wave(k):
    n,d=WAVE[k];im=IM=R(n);h,w=im.shape[:2];a=im[...,3]>.3;xs=np.where(a.any(0))[0];ys=np.where(a.any(1))[0];X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32));O=[];M=20
    for i in range(M):
        t=i/M*2*np.pi
        im=arms(IM,k,t)
        if d:
            s=((X-xs[0])/(xs[-1]-xs[0]) if d<0 else (xs[-1]-X)/(xs[-1]-xs[0])).clip(-.2,1.2);A=5+44*s.clip(0)**1.9;dy=A*np.sin(s*4.1-t);dx=-d*3*np.sin(t*1+s*2);O.append(cv2.remap(im,X+dx.astype(np.float32),Y-dy.astype(np.float32),cv2.INTER_LINEAR))
        else:
            s=((Y-262)/(ys[-1]-262)).clip(0,1.1);dx=26*s**1.7*np.sin(s*2.6-t)+(3.2*np.sin(Y*.016-t)*(np.abs(X-314)/110).clip(0,1.3)*(1-s).clip(0,1));dy=3*np.cos(t)*(1-s*.5)+4*np.sin(X*.02+t)*((np.abs(X-314)-34)/90).clip(0,1)*s.clip(0,1);O.append(cv2.remap(im,X-dx.astype(np.float32),Y-dy.astype(np.float32),cv2.INTER_LINEAR))
    return O
def make(k):
    if k in WAVE:L,loop,fps=wave(k),1,(16 if k[2:]=='swim' else 9)
    else:
        loop,fps,Q=SEQ[k];L=[];P=Q[::2]
        for i,p in enumerate(P):
            L.append(R(p));ts=Q[i*2+1] if i*2+1<len(Q) else None
            if ts is None:break
            n=P[(i+1)%len(P)];L+=[L[-1]]*len(ts) if n==p else rife(R(p),R(n),ts,('sr' if REG else 'sq')+k)
    for q in L:q[q[...,3]<.02]=0
    pickle.dump((loop,fps,[q.astype(np.float16) for q in L] if REG else L),open(S+OUT+k+'.pkl','wb'));print(k,len(L),flush=True)
if __name__=='__main__':
    os.makedirs(S+OUT[:-1],exist_ok=True)
    for k in (sys.argv[1:] or [*SEQ,*WAVE]):make(k)
