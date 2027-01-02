"""The two palaces and the five houses of nobles of the east, cut out of the player's three sheets -> dist/assets_36.js, src/content/eastpalace_art.js
   EASTPAL=<dir with great.png small.png nobles.png> python3 -I tools/eastpalace/cut.py [look]
   The gates of the houses of nobles all open to the right, as the court before them does in the game (Nobles.yard): two of the five are mirrored."""
import os,sys,cv2,numpy as np,io,base64,json
from PIL import Image
D=os.environ['EASTPAL']+'/';R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
# name: sheet, box x0 y0 x1 y1 or None, width in the game's file, mirrored, door, ground before the gate, lamps and fires at night (all in points of the sheet), how much larger than its plot
G=1.152;N=1.344
L=dict(
 palace_han=('small',None,940,0,(560*G,1150*G),(424*G,1322*G),[(687,375,.7),(1277,362,.7),(624,535,.7),(1340,525,.7),(975,510,.8),(1415,695,.6),(1485,728,.6),(1573,727,.6)],G,{}),
 palace_han_great=('great',None,1200,0,(545*G,1215*G),(285*G,1385*G),[(438,1115,.9),(622,1190,.9),(1383,1175,.9),(1477,1205,.7),(1544,1100,.9),(1594,1137,.7),(802,266,.6),(1198,266,.6),(768,350,.6),(1233,350,.6),(1000,344,.6)],G,{}),
 manor_a=('nobles',(30,90,880,760),660,0,(505*N,465*N),(545*N,532*N),[(414,485,.9),(580,405,.9)],N,{}),
 manor_b=('nobles',(905,130,1790,760),660,1,(848*N,455*N),(795*N,500*N),[(848,440,.7)],N,{}),
 manor_c=('nobles',(1800,70,2660,760),660,1,(1510*N,455*N),(1462*N,520*N),[(1508,440,.7)],N,{}),
 manor_d=('nobles',(370,750,1320,1450),700,0,(795*N,950*N),(850*N,1012*N),[(795,925,.7)],N,{}),
 manor_e=('nobles',(1385,750,2300,1450),690,0,(1535*N,960*N),(1595*N,1008*N),[(1535,940,.7),(1215,945,.7)],N,{}))
P={};E=[];I={}
for k,(n,box,w,mir,door,yard,lamps,sc0,o) in L.items():
    if n not in I:I[n]=cv2.imread(D+n+'.png',-1)
    im=I[n].copy();a=im[...,3].copy()
    if n=='great':   # the pagoda in the mist behind the left tower: a ghost on the ground of the game
        q=np.zeros_like(a);cv2.fillPoly(q,[np.array([(671,418),(680,418),(690,470),(722,480),(720,508),(710,518),(708,532),(714,548),(722,560),(722,580),(700,590),(658,610),(655,566),(632,566),(632,500),(634,482)],np.int32)],1)
        # the blossoms on the terrace and their branch stand before it: what has colour or is dark stays there
        c=im[...,:3].astype(np.int32);z=np.zeros_like(a);cv2.fillPoly(z,[np.array([(622,515),(674,515),(674,566),(622,566)],np.int32)],1);keep=(z>0)&(((c[...,2]-c[...,1])>18)|((c[...,2]>c[...,0]+22)&(c.max(2)<150))|(c.max(2)<85))
        keep=cv2.morphologyEx(keep.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0;keep=cv2.dilate(keep.astype(np.uint8),np.ones((2,2),np.uint8))>0;q[(z>0)]=1;q[560:,:656]=0;q[530:,:636]=0;a[(q>0)&~keep]=0
    if box:
        x0,y0,x1,y1=box;k2=np.zeros_like(a);k2[y0:y1,x0:x1]=1;a=a*k2
    a[a<20]=0;C,Q,s,_=cv2.connectedComponentsWithStats((a>40).astype(np.uint8));a[np.isin(Q,[i for i in range(1,C) if s[i,4]<160])]=0
    ys,xs=np.nonzero(a>20);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;f=im[y0:y1,x0:x1].astype(np.float32)/255;f[...,3]=a[y0:y1,x0:x1]/255.;f[...,:3]*=f[...,3:];sc=w/(x1-x0);h=round((y1-y0)*sc)
    g=cv2.resize(cv2.GaussianBlur(f,(0,0),.36/sc),(w,h),interpolation=cv2.INTER_AREA);b=np.where(g[...,3:]>.004,g[...,:3]/np.maximum(g[...,3:],.004),0).clip(0,1);z=np.dstack([b[...,::-1],g[...,3]])
    if mir:z=z[:,::-1]
    q=Image.fromarray((z*255+.5).astype(np.uint8),'RGBA');O=io.BytesIO();q.save(O,'WEBP',quality=86,alpha_quality=90,method=6);P['b_'+k]='data:image/webp;base64,'+base64.b64encode(O.getvalue()).decode()
    fx=lambda p:(lambda u,v:(1-u if mir else u,v))((p[0]-x0)/(x1-x0),(p[1]-y0)/(y1-y0));v=lambda p:'%.3f,%.3f'%fx(p)
    # the lowest corner of the ground it stands on, in the middle
    e="%s:{k:'b',w:%d,h:%d,ax:.5,ay:.965,door:[%s],yard:[%s],light:[%s]%s}"%(k,w,h,v(door),v(yard),','.join('[%s,%g]'%(v((x*sc0,y*sc0)),r) for x,y,r in lamps),',big:1.16' if box else '');E.append(e);print(e,len(O.getvalue())//1024,'KB')
    if len(sys.argv)>1:
        t=np.full((h,w,3),(140,184,158),np.float32);A=z[...,3:];t=t*(1-A)+z[...,2::-1]*255*A;t=t.astype(np.uint8).copy()
        for p,c in((fx(door),(0,0,255)),(fx(yard),(255,0,255))):cv2.circle(t,(int(p[0]*w),int(p[1]*h)),7,c,-1)
        for x,y,r in lamps:p=fx((x*sc0,y*sc0));cv2.circle(t,(int(p[0]*w),int(p[1]*h)),5,(0,255,255),2)
        cv2.imwrite(D+'../out/'+k+'.jpg',t)
open(R+'/dist/assets_36.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n')
open(R+'/src/content/eastpalace_art.js','w').write("""/* ---- src/content/eastpalace_art.js ---- */
/* Written by tools/eastpalace/cut.py from the three sheets of the player of this world: two palaces and five houses of nobles of the east (dist/assets_36.js).
   door: the gate, yard: the ground before it, light: lamps and fires at night [x, y, how big], all in parts of the picture (Nobles.yard, Settle.door, buildings.js). */
Object.assign(CIV_SPRITES,{"""+',\n '.join(E)+"""});
for(const k of["""+','.join("'%s'"%k for k in L)+"""])if(!(window.TREE_ASSETS&&TREE_ASSETS['b_'+k]))delete CIV_SPRITES[k];
const MANORS=['manor_a','manor_b','manor_c','manor_d','manor_e'].filter(k=>CIV_SPRITES[k]);
;
""");print(os.path.getsize(R+'/dist/assets_36.js'))
