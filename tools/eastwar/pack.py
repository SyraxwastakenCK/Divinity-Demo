"""parts/*.pkl (moves.py) -> dist/assets_34.js (beast_<set>_<movement>) and src/content/eastwar_art.js.   pack.py [set ...]
   Run from the project folder with EASTWAR=the working folder. What is packed already and not named stays as it is."""
import os,io,json,base64,pickle,sys
import numpy as np,cv2
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
D=os.environ.get('EASTWAR','/tmp/claude-0/s/365600678939/scratchpad/ew')+'/parts/';SETS=['ekg','egd','esm','enj','ear','emw'];OUT='dist/assets_34.js';only=sys.argv[1:] or SETS
# the picture in which the blow lands, or the arrow leaves
HIT=dict(ekg=dict(attack=7),egd=dict(attack=6,attack2=11),esm=dict(attack=9,attack2=6),enj=dict(attack=6,attack2=7,shoot=6),ear=dict(shoot=10,shoot2=7),emw=dict(attack=5,attack2=4))
def clean(f):
    """crumbs left by the cutting go; what has been laid down beside a fallen man is no crumb"""
    a=f[...,3];n,l,s,_=cv2.connectedComponentsWithStats((a>.05).astype(np.uint8),connectivity=8);big=s[1:,4].max();m=np.zeros(n,bool);m[1:]=s[1:,4]>max(30,big*.012)
    for j in range(1,n):   # faint smears are dust
        if m[j] and s[j,4]<big*.05 and a[l==j].max()<.75:m[j]=False
    k=m[l]
    return f*k[...,None] if not k.all() else f
def heads(L,ax,ay):
    """where the head is, from the standing point: so that one movement can go over into another head on head"""
    X=[];Y=[]
    for f in L:
        a=f[...,3]>.5;h,w=a.shape;c=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_OPEN,np.ones((15,15),np.uint8));y,x=np.where(c>0);d=np.abs(x-ax)<60;y,x=y[d],x[d];top=np.percentile(y,.6);m=y<top+20;X.append(int(round(float(x[m].mean())-ax)));Y.append(int(round(float(top-ay))))
    return X,Y
def sheet(a):
    k,q,(L,_,ax,ay,o)=a;L=[clean(f) for f in L];al=np.max([f[...,3] for f in L],0)>.02;ys=np.where(al.any(1))[0];xs=np.where(al.any(0))[0];y0,y1,x0,x1=max(0,ys[0]-1),ys[-1]+2,max(0,xs[0]-1),xs[-1]+2;L=[f[y0:y1,x0:x1] for f in L];ax-=x0;ay-=y0
    h,w=L[0].shape[:2];n=len(L);c=max(1,min(n,int(round((n*h/w)**.5))))
    while w*c>2040:c-=1
    while (-(-n//c))*h>2040 and w*(c+1)<=2040:c+=1
    r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32)
    for i,f in enumerate(L):y,x=i//c*h,i%c*w;sh[y:y+h,x:x+w]=f
    A=sh[...,3:].clip(0,1);A[A<.012]=0;rgb=np.where(A>0,sh[...,:3]/np.maximum(A,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],A])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=85,alpha_quality=90,method=6)
    o=dict(o);Q=dict(n=n,c=c,w=w,h=h,ax=round(float(ax),1),ay=round(float(ay),1))
    if q in('walk','run','idle','meal'):o['hx'],o['hy']=heads(L,ax,ay)
    if q in('walk','run'):o['st']=int(np.argmin([np.ptp(np.where(f[int(ay-34):,:,3].max(0)>.4)[0]) for f in L]))
    if 'go' in o:o['go']=round(float(o['go']),1)
    if q in HIT.get(k,{}):o['hit']=o['o'].index(HIT[k][q])
    Q.update(o);return k,q,Q,'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(),len(b.getvalue())//1024
if __name__=='__main__':
    B={};N={}
    if os.path.exists(OUT):t=open(OUT).read();B=json.JSONDecoder().raw_decode(t[t.index('||{},{')+5:])[0]
    if os.path.exists(D+'numbers.json'):N=json.load(open(D+'numbers.json'))
    W=[]
    for k in only:G=pickle.load(open(D+k+'.pkl','rb'));N[k]={};[B.pop(z) for z in [z for z in B if z.split('_')[1]==k]];W+=[(k,q,v) for q,v in G.items()]
    with ThreadPoolExecutor(4) as ex:
        for k,q,Q,b,x in ex.map(sheet,W):N[k][q]=Q;B['beast_%s_%s'%(k,q)]=b;print(k,q,Q['n'],Q['w'],Q['h'],x,'KB',flush=True)
    json.dump(N,open(D+'numbers.json','w'));open(OUT,'w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(B,separators=(',',':'))+');\n');J=lambda v:json.dumps(v,separators=(',',':'))
    s="""/* ---- src/content/eastwar_art.js ---- */
/* Written by tools/eastwar/pack.py from the twenty-five sheets of the player of this world: the king and the warriors of the medieval east.
   ekg: the king; egd: the guard of the king and the queen, with the spear; esm: the samurai; enj: the ninja; ear: the archer and emw: the swordsman of the army.
   n frames in c columns of w x h, ax/ay the standing point, go: how much ground one round covers (0 fps), o: the order of the frames, once: plays once, film: every picture
   is a step on the way, atS: where in the order they sit, hx/hy: where the head is, st: the step nearest to standing, hit: where in the order the blow lands or the arrow flies.
   A man is 200 points tall without what he wears on his head. All look to the viewer's right. */
const EASTWAR_ANIMS={
"""+',\n'.join(' '+k+':{\n'+',\n'.join('  '+q+':'+J(v) for q,v in N[k].items())+'}' for k in SETS if k in N)+'};\n;\n'
    open('src/content/eastwar_art.js','w').write(s);print(os.path.getsize(OUT)/1e6,'MB')
