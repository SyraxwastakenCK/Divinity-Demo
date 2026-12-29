"""Cuts the five sheets of the war camp, the desert and its trade into single pictures (Phase 8).
   python3 tools/campart.py <folder with the sheets> <work folder>
   writes dist/assets_6.js (pictures) and src/content/civ_camp.js (sizes). The sheets are found by the ids in their names."""
import sys,os
SRC,OUT=sys.argv[1],sys.argv[2];ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs(OUT,exist_ok=True)
from PIL import Image
import numpy as np,glob,json,io,base64
from scipy import ndimage as nd
U=lambda k:next(f for f in glob.glob(SRC+'/*.png') if k in f)
camp=['wagon','tent_war','tent_round','tent_ridge','tent_noble','rack_swords','armor_stand','supplies','archery','rack_spears','drums','standards','stakes','chest','map_table','tent_patched','brazier','tent_command','cauldron','tent_long']
nomad=['camel_rest','shade_rugs','waterskins','kiln_pots','jar_tripod','dates','windcatcher','astrolabe','tea_rug','litter','desert_forge','carpets','tandoor','cairn_sign','desert_gear','palm_screen','falcon_stand','saddle_stand','hookah','well_awning']
trade=['well_winch','trough_wood','trough_stone','amphorae','bucket','crates','sacks','barrels','handcart','parcel','spice_stall','scales_table','carpet_rack','spice_baskets','clay_oven','lean_tent','tripod_pot','packs','cart_ladder','signpost']
big1=['desert_han','desert_market','caravanserai','desert_bazaar','caravan_rest','trading_post'];big2=['guard_post','watch_tower','fort_outpost','border_outpost','defense_tower','signal_tower']
def comps(a,big):
    m=nd.binary_closing(a>200,iterations=6);L,n=nd.label(m);ob=nd.find_objects(L);sz=nd.sum(m,L,range(1,n+1))
    return [(o[1].start,o[0].start,o[1].stop,o[0].stop,i+1) for i,(s,o) in enumerate(zip(sz,ob)) if s>(60000 if big else 150)],L
META={}
def out(id,im,W,big):
    a=np.array(im).astype(float);al=a[...,3]
    # faint halo: alpha below 60 removed, the rest steepened
    al=np.clip((al-70)*255/150,0,255);a[...,3]=al
    # dark/blurred halo colour in the half transparent rim: take colour from the nearest opaque pixel
    op=al>240;ix=nd.distance_transform_edt(~op,return_distances=False,return_indices=True)
    rim=(al>0)&~op;a[...,:3][rim]=a[ix[0][rim],ix[1][rim],:3]
    ys,xs=np.where(al>40);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    c=Image.fromarray(a[y0:y1,x0:x1].astype('uint8'),'RGBA')
    w=min(W,c.width);h=round(c.height*w/c.width)
    # premultiplied resize
    p=np.array(c).astype(float);p[...,:3]*=p[...,3:]/255;p=np.stack([np.array(Image.fromarray(p[...,k].astype('float32')).resize((w,h),Image.LANCZOS)) for k in range(4)],-1)
    A=np.clip(p[...,3],0,255);p[...,:3]=np.where(A[...,None]>0,p[...,:3]*255/np.maximum(A[...,None],1),0);p[...,3]=A;c=Image.fromarray(np.clip(p,0,255).astype('uint8'),'RGBA')
    c.save(f'{OUT}/{id}.png');META[id]=(w,h)
def sheet(k,names,big,W):
    im=Image.open(U(k));A=np.array(im);C,L=comps(A[...,3],big);
    H=A.shape[0];rows=2 if big else 4
    if big:C.sort(key=lambda b:(b[1]>720,b[0]))
    else:
        # brazier flame etc.: assign by grid cell
        g={}
        for b in C:
            cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2;key=(int(cy//(H/4)),int(cx//(A.shape[1]/5)));g.setdefault(key,[]).append(b)
        C=[]
        for r in range(4):
            for c in range(5):
                q=g[(r,c)];C.append((min(b[0] for b in q),min(b[1] for b in q),max(b[2] for b in q),max(b[3] for b in q),[b[4] for b in q]))
    assert len(C)==len(names),(len(C),k)
    for n,b in zip(names,C):
        ids=b[4] if isinstance(b[4],list) else [b[4]];pad=26
        x0,y0,x1,y1=max(0,b[0]-pad),max(0,b[1]-pad),min(A.shape[1],b[2]+pad),min(H,b[3]+pad)
        s=A[y0:y1,x0:x1].copy();l=L[y0:y1,x0:x1]
        # keep only what touches this thing (and small loose bits within its own box that no other thing owns)
        soft,_=nd.label(s[...,3]>70);own=np.isin(l,ids);keep=np.unique(soft[own]);mask=np.isin(soft,keep)&(soft>0)
        yy,xx=np.mgrid[y0:y1,x0:x1];inside=(xx>=b[0]-4)&(xx<b[2]+4)&(yy>=b[1]-4)&(yy<b[3]+4)
        if not big:mask|=(s[...,3]>70)&inside
        s[...,3]=np.where(mask,s[...,3],0);out(('w_' if names is camp else 'n_' if names is nomad else 't_' if names is trade else 'g_')+n,Image.fromarray(s),W,big)
sheet('9fee455c',camp,0,300);sheet('f65c3432',nomad,0,260);sheet('42396f7c',trade,0,250);sheet('6f5e58e4',big1,1,560);sheet('1f0471f7',big2,1,520)
json.dump(META,open(OUT+'/meta.json','w'))
ids=list(META);print(len(ids))
import math
cw=230;im=Image.new('RGB',(cw*12,cw*math.ceil(len(ids)/12)),(96,132,70))
for k,i in enumerate(ids):
    c=Image.open(f'{OUT}/{i}.png');c.thumbnail((cw-10,cw-10));im.paste(c,((k%12)*cw+5,(k//12)*cw+5),c)
im.save(OUT+'/_sheet.png')

A={}
for i in ids:
    b=io.BytesIO();Image.open(f'{OUT}/{i}.png').save(b,'WEBP',quality=88,alpha_quality=90,method=6);A['b_'+i]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
open(ROOT+'/dist/assets_6.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(A,separators=(',',':'))+');')
S={i:dict(k='b',w=META[i][0],h=META[i][1],ax=.5,ay=.975 if i[0]=='g' else .93) for i in ids}
open(ROOT+'/src/content/civ_camp.js','w').write("""/* ---- src/content/civ_camp.js ---- */
'use strict';
/* Pictures of the war camp (w_), of life in the desert (n_), of trade goods (t_) and of the great desert buildings (g_): made by tools/campart.py, stored in assets_6.js */
Object.assign(CIV_SPRITES,"""+json.dumps(S,separators=(',',':'))+""");
""")
print('assets',os.path.getsize(ROOT+'/dist/assets_6.js'))
