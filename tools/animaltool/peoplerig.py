"""Where the legs of the drawn people are: hem of the coat, the line between the legs, their outer edges; or a long robe. Reads the pictures (ppl.json: key -> webp
   base64), writes src/content/people_rig.js.  kind 1: legs, 2: robe or long skirt"""
import json,base64,io,os,sys,numpy as np,cv2
from PIL import Image
S=os.environ.get('ANIMALS','/tmp/claude-0/s/365600678939/scratchpad/an')+'/';P=json.load(open(S+'ppl.json'));R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
ROBE='elder_m king_m maid_f lady_f lady2_f lady3_f duchess_f chancellor_m handmaid_f bishop_m abbess_f friar_m peasant_f noble_f queen_f scribe_m priest_m priestess_f monk_m seer_m villager_f oldwoman_f shepherd_f trader_f queen2_f queenmother_f princess_f scholar_m priestess2_f priest2_m nun_f monk2_m wisewoman_f herbalist_f farmer_f paladin_m king2_m king3_m tribe_elder_m tribe_elder_f wanderer_f knight_m guard_m tribe_sun_f'.split()
def runs(r,m):
    o=[];x=0
    while x<len(r):
        if not r[x]:x+=1;continue
        e=x
        while e<len(r) and r[e]:e+=1
        if e-x>=m:o.append((x,e))
        x=e
    return o
OUT={};V=[]
for k,b in P.items():
    im=np.array(Image.open(io.BytesIO(base64.b64decode(b))).convert('RGBA'));a=im[...,3]>110;rgb=im[...,:3].astype(int);white=(rgb.min(2)>225);a&=~white   # patches of white left between the legs by the old cut
    h,w=a.shape;sp=[];wd=[]
    for y in range(int(h*.70),int(h*.965)):
        rr=runs(a[y],11)
        if len(rr)>=2:
            bst=sorted(rr,key=lambda q:-(q[1]-q[0]))[:2];bst.sort();
            if bst[1][0]-bst[0][1]<30:sp.append((y,(bst[0][1]+bst[1][0])/2,bst[0][0],bst[1][1]))
    foot=np.where(a[int(h*.9):].any(1))[0].max()+int(h*.9)
    if k in ROBE:OUT[k]=[2,int(h*.52),foot]
    else:
        if len(sp)>=5:
            sx=float(np.median([q[1] for q in sp]));hem=min(q[0] for q in sp);xl=min(q[2] for q in sp);xr=max(q[3] for q in sp);src='gap'
        else:
            rr=max(runs(a[int(h*.86)],11) or [(int(w*.3),int(w*.7))],key=lambda q:q[1]-q[0]);sx=(rr[0]+rr[1])/2;hem=int(h*.74);xl,xr=rr;src='mid'
        hem=int(np.clip(hem,h*.68,h*.78));lf=[np.where(a[int(h*.85):,int(u):int(v)].any(1))[0].max()+int(h*.85) for u,v in((max(0,xl),sx),(sx,min(w,xr)))]
        OUT[k]=[1,hem,int(round(sx)),int(xl)-3,int(xr)+3,int(lf[0]),int(lf[1])]
    q=np.dstack([im[...,2],im[...,1],im[...,0]]).copy();q[im[...,3]<60]=(180,196,188)
    if OUT[k][0]==1:_,hm,sx,xl,xr,f0,f1=OUT[k];cv2.line(q,(xl,hm),(xr,hm),(0,0,255),1);cv2.line(q,(sx,hm),(sx,h),(255,0,0),1);cv2.line(q,(xl,hm),(xl,h),(0,160,0),1);cv2.line(q,(xr,hm),(xr,h),(0,160,0),1)
    q=q[int(h*.5):];q=cv2.copyMakeBorder(q,0,2,0,max(0,130-w),cv2.BORDER_CONSTANT,value=(180,196,188))[:,:130];cv2.putText(q,k[:16],(1,8),0,.3,(0,0,200),1);V.append(q)
hh=max(v.shape[0] for v in V);V=[np.pad(v,((0,hh-v.shape[0]),(0,0),(0,0))) for v in V]
while len(V)%18:V.append(V[0]*0)
cv2.imwrite(S+'rig.png',np.vstack([np.hstack(V[i:i+18]) for i in range(0,len(V),18)]))
open(R+'/src/content/people_rig.js','w').write("/* ---- src/content/people_rig.js ---- */\n/* Written by tools/animaltool/peoplerig.py: for the people drawn as one picture, where their legs are, in its pixels.\n   [1, hem, line between the legs, outer left, outer right, sole left, sole right] or [2, waist, sole] for a robe or a long skirt (used by render/smooth.js) */\nconst PEOPLE_RIG="+json.dumps({k:[int(x) for x in v] for k,v in OUT.items()},separators=(',',':'))+";\n");print(len(OUT),sum(v[0]==1 for v in OUT.values()))
