"""The hound of the game with twice the pictures: one in-between (RIFE) after each drawn frame. python3 hound.py [names]; then hound.py join
in: $HOUND/src/<seq>.webp and a.json (its numbers), out: $HOUND/out/<seq>.webp, joined into dist/assets_14.js and src/content/hound_smooth.js"""
import sys,os,json,base64,cv2,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dragontool'))
from dlib import rife,un
from PIL import Image
H=os.environ.get('HOUND','/tmp/claude-0/s/365600678939/scratchpad/hd')+'/';A=json.load(open(H+'a.json'));R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def one(s):
    q=A['seq'][s];n=q['n'];im=np.array(Image.open(H+'src/'+s+'.webp').convert('RGBA'))[...,[2,1,0,3]].astype(np.float32)/255;im[...,:3]*=im[...,3:];h=im.shape[0];w=im.shape[1]//n;Z=2;W2=-(-(w*Z)//32)*32;H2=-(-(h*Z)//32)*32
    def big(i):
        p=np.zeros((H2,W2,4),np.float32);p[:h*Z,:w*Z]=cv2.resize(im[:,i*w:(i+1)*w],(w*Z,h*Z),interpolation=cv2.INTER_CUBIC).clip(0,1);return p
    F=[im[:,i*w:(i+1)*w] for i in range(n)];O=[]
    for i in range(n):
        O.append(F[i])
        if i<n-1 or q['loop']:
            m=rife(big(i),big((i+1)%n),[.5],'h%s%d'%(s,i))[0][:h*Z,:w*Z];O.append(cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA))
    B=un(np.concatenate(O,1));Image.fromarray(B[...,[2,1,0,3]]).save(H+'out/'+s+'.webp',quality=82,method=6,alpha_quality=90);print(s,n,'->',len(O),os.path.getsize(H+'out/'+s+'.webp')//1024,'KB',flush=True)
if sys.argv[1:]==['join']:
    J=open(R+'/dist/assets_14.js').read();i=J.index('{},')+3;P=json.loads(J[i:J.rindex(')')]);N={}
    for s,q in A['seq'].items():
        P['hound_'+s]='data:image/webp;base64,'+base64.b64encode(open(H+'out/'+s+'.webp','rb').read()).decode();N[s]=dict(q,n=q['n']*2-(0 if q['loop'] else 1),fps=q['fps']*2)
    P['hound_smooth']=P['hound_sleep'][:23]
    open(R+'/dist/assets_14.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n')
    open(R+'/src/content/hound_smooth.js','w').write("/* ---- src/content/hound_smooth.js ---- */\n/* Written by tools/slaveart/hound.py: the hound with twice the pictures in every movement (dist/assets_14.js). Without that file the hound of\n   content/animal_anims_beasts.js runs as before. */\nif(window.TREE_ASSETS&&TREE_ASSETS.hound_smooth){delete TREE_ASSETS.hound_smooth;ANIMAL_ANIMS.hound.seq="+json.dumps(N,separators=(',',':'))+"}\n;\n");print(len(P))
else:
    for s in sys.argv[1:] or list(A['seq']):one(s)
