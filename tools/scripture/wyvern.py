"""The dragon of the drawings of the Holy Book is the dragon of this world, the player's own (dist/assets_7.js, cut from the player's sheets): its poses are the
   models from which the scenes are drawn, so that it has its head, horns, wings and tail, two hind legs, and wings for arms.
   python3 wyvern.py <folder>   makes sleep, fly, fire, perch, bow and dead.png"""
import sys,os,re,json,io,base64,numpy as np,cv2
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__))+'/../../';O=sys.argv[1];os.makedirs(O,exist_ok=True)
A=open(R+'dist/assets_7.js').read();T=open(R+'src/content/dragon_anims.js').read()
def frame(a,i):
    s=re.search(r'"dragon_%s":\s*"data:image/\w+;base64,([^"]+)"'%a,A);im=Image.open(io.BytesIO(base64.b64decode(s.group(1)))).convert('RGBA')
    m=re.search(r'\b"?%s"?:\s*\{([^{}]*)\}'%a,T[T.index('seq'):]).group(1);q=lambda k:float(re.search(r'"?\b%s"?:\s*([\d.]+)'%k,m).group(1));n,c=int(q('n')),int(q('c'));w=im.width/c;h=im.height/(-(-n//c));i%=n
    return im.crop((round(i%c*w),round(i//c*h),round((i%c+1)*w),round((i//c+1)*h)))
def sheet(name,a,i,H,x,y,flip=0):                     # H: height of the body on the sheet, x,y: its middle
    f=frame(a,i);f=f.crop(f.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox());f=f.transpose(Image.FLIP_LEFT_RIGHT) if flip else f
    k=H/f.height;f=f.resize((round(f.width*k),round(H)),Image.LANCZOS);r=np.asarray(f).astype(np.float32)/255;L=cv2.cvtColor(r[...,:3].copy(),cv2.COLOR_RGB2LAB);L[...,1]=L[...,1]*1.45+5;L[...,2]*=1.35   # the red that glows into orange
    r=np.dstack([np.clip(cv2.cvtColor(L,cv2.COLOR_LAB2RGB),0,1),r[...,3]]);f=Image.fromarray((r*255).astype(np.uint8),'RGBA')
    c=Image.new('RGB',(1024,640),'white');c.paste(f,(round(x-f.width/2),round(y-H/2)),f);c.save(O+'/'+name+'.png')
sheet('sleep','sleep',8,390,500,350);sheet('fly','fly',0,370,520,210);sheet('fire','hb',0,370,330,205);sheet('perch','idle',0,360,520,215);sheet('bow','low',18,380,320,300);sheet('dead','die',50,240,520,310)
