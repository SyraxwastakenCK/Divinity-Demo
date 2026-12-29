"""parts/*.pkl -> dist/assets_20.js (animals), dist/assets_21.js (people of the first ages) and src/content/smooth_art.js. Sleeping and sitting of the older sets need no
   new pictures: the game mixes the old ones. The rest is brought to the size it is seen at (parts/s_*.pkl keeps what was already packed)"""
import os,json,glob,pickle,io,base64,sys,numpy as np,cv2
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
S=os.environ.get('ANIMALS','/tmp/claude-0/s/365600678939/scratchpad/an')+'/';R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
M=json.load(open(S+'meta.json'));B={}
for k,a in M['anims'].items():
    for q,v in a['seq'].items():B[k+'_'+q]=v
for k,a in M['civ'].items():
    for q,v in a.items():
        if isinstance(v,dict):B['a_'+k+'_'+q]=v
def small(f):
    k=os.path.basename(f)[:-4];o=S+'small/'+k+'.pkl'
    if os.path.exists(o):return
    m,s=pickle.load(open(f,'rb'));z=.7 if k[:2]=='a_' else .8 if k in B else 1.;a=np.array(Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA')).astype(np.float32)/255;a[...,:3]*=a[...,3:];w,h,c,n=m['w'],m['h'],m['c'],m['n'];w2,h2=max(1,round(w*z)),max(1,round(h*z));r=-(-n//c);sh=np.zeros((r*h2,c*w2,4),np.float32)
    for i in range(n):
        g=a[i//c*h:i//c*h+h,i%c*w:i%c*w+w];sh[i//c*h2:i//c*h2+h2,i%c*w2:i%c*w2+w2]=cv2.resize(g,(w2,h2),interpolation=cv2.INTER_AREA) if z<1 else g
    al=sh[...,3:].clip(0,1);al[al<.02]=0;rgb=np.where(al>0,sh[...,:3]/np.maximum(al,.004),0).clip(0,1);b=io.BytesIO();Image.fromarray((np.dstack([rgb,al])*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=66,alpha_quality=70,method=6)
    if k in B:m['ax']=B[k]['ax']*w2;m['ay']=B[k]['ay']*h2;m['z']=h2/h
    m['w'],m['h']=w2,h2;m.pop('k',None);pickle.dump((m,'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()),open(o,'wb'))
if __name__=='__main__':
    os.makedirs(S+'small',exist_ok=True);F=[f for f in sorted(glob.glob(S+'parts/*.pkl')) if not(os.path.basename(f)[:-4] in B and os.path.basename(f)[:-4].split('_')[-1] in('sleep','sit','glide'))]
    with ProcessPoolExecutor(2) as X:list(X.map(small,F,chunksize=4))
    A={};P=[{},{}]
    for f in F:
        k=os.path.basename(f)[:-4];m,s=pickle.load(open(S+'small/'+k+'.pkl','rb'));A[k]={x:(int(y) if float(y)==int(y) else round(float(y),3)) for x,y in m.items()};P[k[:2]=='a_']['sm_'+k]=s
    for i in(0,1):p=R+'/dist/assets_%d.js'%(20+i);open(p,'w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P[i],separators=(',',':'))+');\n');print(len(P[i]),os.path.getsize(p)//1024,'KB')
    open(R+'/src/content/smooth_art.js','w').write("/* ---- src/content/smooth_art.js ---- */\n/* Written by tools/animaltool/join.py: the finer movements of animals (dist/assets_20.js) and of the people of the first ages (dist/assets_21.js). n pictures in rows of c,\n   each w x h, standing on (ax,ay); px: height of the drawing in them, st: length of a stride in heights, fps, m: new pictures to an old one, loop, z: size beside the old ones */\nconst SMOOTH_ART="+json.dumps(A,separators=(',',':'))+";\n")
