"""The sixty-four buildings of the eastern peoples: cut out of the player's nine sheets (A1-A9) -> webp + the entries for src/sim/easthouse.js
   What the game has alive is taken out of the paintings: smoke, the pigs in the pen, the guards before the hall; so are the numbers of the sheets.
   EAST=<dir with 01.png..09.png, out/> python3 -I tools/easthouse/cut.py"""
import os,cv2,numpy as np,io,base64,json
from PIL import Image
D=os.environ['EAST']+'/'
# per sheet: name, door (x,y in the sheet), extra {smoke:[x,y,size], light:[x,y,size], fs, big}; upper row from left to right, then the lower one
S=[
 [('as_pit_brush',(478,580),{'big':1.1}),('as_pit_frame',(1145,585),{}),('as_pit_oval',(1812,575),{}),('as_pit_wicker',(2424,590),{'big':1.05}),('as_pit_stone',(497,1265),{}),('as_pit_porch',(1168,1260),{'big':1.05}),('as_pit_fish',(1795,1275),{'big':1.05}),('as_pit_brick',(2215,1265),{})],
 [('as_store_stilt',(455,470),{}),('as_kiln_old',(1090,560),{'smoke':(1008,265,.9),'light':(1080,535,1.2)}),('as_fishrack',(1700,640),{}),('as_pigpen',(2480,560),{}),('as_altar',(430,1330),{}),('as_gate',(1220,1330),{'fs':1}),('as_chief',(2270,1215),{'light':(2255,1385,.8)})],
 [('as_h_mud',(455,560),{}),('as_h_yard',(975,440),{'big':1.2}),('as_h_storey',(1780,600),{}),('as_h_farm',(2425,520),{}),('as_h_shop',(430,1290),{}),('as_h_tower',(995,1165),{'big':1.2}),('as_h_raised',(1785,1190),{}),('as_h_tile',(2390,1275),{})],
 [('as_smithy',(350,500),{'smoke':(515,310,1),'light':(495,445,1.3)}),('as_kiln',(1010,480),{'smoke':(888,325,1),'light':(985,465,1.3)}),('as_silk',(1625,510),{}),('as_granary',(2360,590),{}),('as_mill',(700,1190),{}),('as_market',(1480,1110),{}),('as_inn',(2290,1190),{})],
 [('as_hall',(555,460),{'light':(495,665,.8)}),('as_temple_old',(1535,420),{}),('as_que',(2190,620),{}),('as_barracks',(1100,1075),{'light':(850,995,.8)}),('as_armoury',(1905,1150),{})],
 [('at_noble',(445,535),{}),('at_town',(1110,550),{}),('at_fence',(1710,520),{'big':1.1}),('at_shop',(2215,590),{}),('at_veranda',(490,1190),{'big':1.05}),('at_court',(1060,1130),{'big':1.2}),('at_storey',(1835,1270),{}),('at_small',(2370,1225),{'big':1.1})],
 [('at_tea',(540,570),{}),('at_paper',(1310,470),{}),('at_smithy',(2210,570),{'smoke':(2365,255,1),'light':(2345,435,1.3)}),('at_temple',(550,1230),{}),('at_pagoda',(1360,1320),{}),('at_office',(2125,1180),{})],
 [('am_shop',(440,620),{}),('am_moon',(960,470),{'big':1.2}),('am_samurai',(1705,480),{'big':1.2}),('am_machiya',(2215,600),{}),('am_stone',(470,1270),{}),('am_garden',(1080,1130),{'big':1.2}),('am_storey',(1795,1290),{}),('am_walled',(2370,1255),{'big':1.12})],
 [('am_smithy',(370,560),{'smoke':(470,250,1),'light':(455,465,1.3)}),('am_kiln',(900,590),{'smoke':(1155,200,1.1),'light':(900,560,1)}),('am_brewery',(1690,620),{'smoke':(1822,232,.7)}),('am_inn',(2465,610),{}),('am_market',(690,1290),{}),('am_store',(1440,1200),{}),('am_mill',(2130,1230),{})]]
# painted smoke: the box above goes; where a roof stands in it, everything above the line of the roof (x,y, x,y ...)
SMOKE={2:[(900,150,1110,246)],4:[(500,130,700,300),(870,150,945,318)],9:[(462,100,680,246),(1140,20,1420,192)]}
ROOF={4:[[(880,318),(948,310),(985,262),(1000,226),(1014,211),(1040,211)]],7:[[(2337,170),(2390,224),(2441,270),(2470,292),(2560,292)]],9:[[(1740,227),(1823,202),(1838,192),(1844,182),(1853,183),(1857,196),(1864,210),(1975,317),(2020,317)]]}
# beasts in an open yard, cut out
CLEAR={2:[[(2292,381),(2310,378),(2335,385),(2355,398),(2363,410),(2374,407),(2375,418),(2366,424),(2372,443),(2330,450),(2292,432)],[(2408,424),(2425,420),(2450,425),(2475,438),(2501,455),(2503,480),(2490,500),(2430,500),(2410,470)],[(2296,520),(2330,488),(2385,484),(2396,500),(2385,555),(2365,567),(2345,556),(2318,566),(2300,545)]]}
# figures: the ground beside them is laid over them (outline, dx, dy)
OUT={5:[([(757,470),(780,468),(797,476),(797,572),(757,574)],40,-20),([(535,590),(552,585),(570,588),(583,602),(583,676),(540,682),(534,640)],-110,55),
        ([(2065,548),(2080,570),(2095,570),(2110,585),(2110,662),(2065,662)],42,21),([(2203,628),(2222,642),(2236,636),(2252,656),(2252,728),(2203,730)],118,59)]}
# painted numerals on flags: the cloth is made plain
FLAG={5:[(822,328,852,366),(396,520,424,566),(1360,330,1384,366),(1628,436,1652,478),(2040,316,2070,356),(2376,464,2402,504),(2536,374,2564,412)]}
SC=[.62,.60,.62,.62,.60,.62,.62,.62,.60]
def mask(im,P,soft=0):
    m=np.zeros(im.shape[:2],np.float32);cv2.fillPoly(m,[np.array(P,np.int32)],1.);return cv2.GaussianBlur(m,(0,0),soft) if soft else m
def fix(im,n):
    for x0,y0,x1,y1 in SMOKE.get(n,[]):im[y0:y1,x0:x1,3]=0
    for R in ROOF.get(n,[]):im[...,3][mask(im,R+[(R[-1][0],0),(R[0][0],0)])>0]=0
    for C in CLEAR.get(n,[]):im[...,3][mask(im,C)>0]=0
    for C,dx,dy in OUT.get(n,[]):
        m=mask(im,C,1.6)[...,None];q=np.roll(im,(-dy,-dx),(0,1));im[...,:3]=(im[...,:3]*(1-m)+q[...,:3]*m+.5).astype(np.uint8)
    for x0,y0,x1,y1 in FLAG.get(n,[]):
        r=im[y0:y1,x0:x1,:3];med=np.median(r.reshape(-1,3),axis=0);lum=r.astype(np.float32).mean(2);k=(np.abs(lum-med.mean())>14)[...,None];k=cv2.GaussianBlur(cv2.dilate(k.astype(np.float32),np.ones((3,3))),(0,0),1);im[y0:y1,x0:x1,:3]=(r*(1-k[...,None])+cv2.GaussianBlur(np.full_like(r,med.astype(np.uint8)),(0,0),1)*k[...,None]).astype(np.uint8)
P={};E=[]
for n,spec in enumerate(S,1):
    im=cv2.imread(D+'%02d.png'%n,-1);fix(im,n)
    if n==4:   # a burnt hole in the thatch of the pottery: closed with the thatch beside it
        x0,y0,x1,y1=992,262,1066,338;dx,dy=74,30;src=im[y0+dy:y1+dy,x0+dx:x1+dx,:3].astype(np.float32);m=np.zeros((y1-y0,x1-x0),np.float32);cv2.fillPoly(m,[np.array([[8,42],[40,6],[66,20],[68,52],[34,70],[10,66]])],1.);m=cv2.GaussianBlur(m,(0,0),4)[...,None];im[y0:y1,x0:x1,:3]=(im[y0:y1,x0:x1,:3]*(1-m)+src*m).astype(np.uint8)
    H,W=im.shape[:2];a=im[...,3].copy();a[a<26]=0;sc=SC[n-1]
    N,L,s,c=cv2.connectedComponentsWithStats((a>90).astype(np.uint8),connectivity=8);big=[i for i in range(1,N) if s[i,4]>60000];assert len(big)==len(spec),(n,len(big),len(spec))
    big.sort(key=lambda i:(s[i,1]+s[i,3]>H*.62,c[i][0]));own={i:k for k,i in enumerate(big)};dist=[cv2.distanceTransform((L!=i).astype(np.uint8),cv2.DIST_L2,5) for i in big];M=np.full(N,-1)
    for i in range(1,N):
        if i in own:M[i]=own[i];continue
        if s[i,4]<24:continue
        x,y,w,h=s[i,:4];q0=L[y:y+h,x:x+w]==i;col=im[y:y+h,x:x+w,:3][q0].astype(np.int32)
        if n>=4 and h>30 and h<52 and w<40 and np.ptp(col.mean(0))<16 and col.mean()<75:continue   # the number of the picture
        d=[q[y:y+h,x:x+w][q0].min() for q in dist];j=int(np.argmin(d))
        if d[j]<60:M[i]=j
    lab=M[L]
    for j,(name,door,o) in enumerate(spec):
        m=cv2.dilate((lab==j).astype(np.uint8),np.ones((9,9),np.uint8));m=m*(a>0)*((lab==j)|(lab==-1));ys,xs=np.nonzero(m);x0,x1,y0,y1=int(xs.min()),int(xs.max())+1,int(ys.min()),int(ys.max())+1
        f=im[y0:y1,x0:x1].astype(np.float32)/255;f[...,3]=a[y0:y1,x0:x1]/255.*m[y0:y1,x0:x1];f[...,:3]*=f[...,3:]
        w,h=x1-x0,y1-y0;g=cv2.resize(cv2.GaussianBlur(f,(0,0),.36/sc),(round(w*sc),round(h*sc)),interpolation=cv2.INTER_AREA);b=np.where(g[...,3:]>.004,g[...,:3]/np.maximum(g[...,3:],.004),0).clip(0,1)
        q=Image.fromarray((np.dstack([b[...,::-1],g[...,3]])*255+.5).astype(np.uint8),'RGBA');O=io.BytesIO();q.save(O,'WEBP',quality=86,alpha_quality=90,method=6);P['b_'+name]='data:image/webp;base64,'+base64.b64encode(O.getvalue()).decode();q.save(D+'out/'+name+'.png')
        fx=lambda p:'%.2f,%.2f'%((p[0]-x0)/w,(p[1]-y0)/h);fs=o.get('fs') or min(1,(.86/(h/w))**.5);e="%s:{k:'b',w:%d,h:%d,ax:.5,ay:.96,fs:%.2f,door:[%s]"%(name,q.width,q.height,fs,fx(door))
        if 'smoke' in o:e+=',smoke:[[%s,%g]]'%(fx(o['smoke']),o['smoke'][2])
        L0=o.get('light');e+=',light:[[%s,%g]]'%(fx(L0 if L0 else (door[0],door[1]-30)),L0[2] if L0 else 1)
        if 'big' in o:e+=',big:%g'%o['big']
        E.append(e+'}');print(name,q.size,len(O.getvalue()),'fs %.2f'%fs)
open(D+'out/assets.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(P,separators=(',',':'))+');\n');open(D+'out/entries.js','w').write(',\n '.join(E))
print(len(P),'pictures',os.path.getsize(D+'out/assets.js'))
