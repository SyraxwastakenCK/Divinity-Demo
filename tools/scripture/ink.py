"""The drawings (PNG, on their own paper) -> the picture files of the Book.
   The paper is taken away, so that only ink and washes are left on pure white; the game turns white into nothing (Drawing.ink in
   src/ui/scripture_draw.js) and the leaf of the Book itself shows through.
   python3 ink.py <folder of png> <dist folder> <scripture_pics.js>   makes book/<name>.webp and the list of all that lie there."""
import sys,os,io,base64,json,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
cv2.setNumThreads(1)
OWN={'kill_east'}   # drawn by the player: the colours stay as they were sent
def ink(path,w=1024):
    im=Image.open(path).convert('RGB');a=np.asarray(im).astype(np.float32)/255;H,W=a.shape[:2]
    # the paper: its colour along the edge, carried smoothly from side to side
    b=int(H*.035);e=np.zeros((H,W),bool);e[:b]=e[-b:]=e[:,:b]=e[:,-b:]=True
    y,x=np.mgrid[0:H,0:W].astype(np.float32);u=x/W-.5;v=y/H-.5;B=np.stack([np.ones_like(u),u,v,u*u,v*v,u*v],-1);s=np.zeros((H,W),bool);s[::3,::3]=True;P=np.zeros_like(a)
    for c in range(3):
        k=e&s
        for _ in range(4):
            q=np.linalg.lstsq(B[k],a[...,c][k],rcond=None)[0];r=a[...,c]-B@q;k=e&s&(r>-.035)&(r<.05)
            if k.sum()<60:break
        P[...,c]=np.clip(B@q,.6,1)
    n=np.clip(a/P/.975,0,1)
    f=np.clip(np.minimum(x,W-1-x)/W/.05,0,1)*np.clip(np.minimum(y,H-1-y)/H/.065,0,1);f=(f*f*(3-2*f))[...,None]
    n=1-(1-n)*f
    # one hand, one box of colours: no drawing much paler or louder than the others
    L=cv2.cvtColor(n.astype(np.float32),cv2.COLOR_RGB2LAB);c=np.hypot(L[...,1],L[...,2]);m=L[...,0]<92;q=float(c[m].mean()) if m.any() else 20;k=1 if os.path.basename(path)[:-4] in OWN else np.clip((26/max(q,1))**.7,.88,1.7);L[...,1:]*=k
    n=np.clip(cv2.cvtColor(L,cv2.COLOR_LAB2RGB),0,1);n=1-(1-n)*f
    return Image.fromarray((n*255+.5).astype(np.uint8)).resize((w,round(H*w/W)),Image.LANCZOS)
def one(p,q=74):
    o=io.BytesIO();ink(p).save(o,'WEBP',quality=q,method=6);return o.getvalue()
if __name__=='__main__':
    D,O,L=sys.argv[1:4];N=sorted(f[:-4] for f in os.listdir(D) if f.endswith('.png'))
    with ThreadPoolExecutor(2) as X:B=dict(zip(N,X.map(lambda k:one(D+'/'+k+'.png'),N)))
    os.makedirs(O+'/book',exist_ok=True)
    for k in N:open('%s/book/%s.webp'%(O,k),'wb').write(B[k])
    print(len(N),'drawings',sum(map(len,B.values()))//1024,'KB')
    open(L,'w').write('/* made by tools/scripture/ink.py: the drawings of the Holy Book, each a file in book/ */\nconst SCR_PICS='+json.dumps(sorted(f[:-5] for f in os.listdir(O+'/book') if f.endswith('.webp')),separators=(',',':'))+';\n')
