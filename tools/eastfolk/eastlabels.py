"""Which point of a drawing is what. 1 skin, 2 hair, 3 the light cloth (head band, apron, under-robe), 4 the main cloth (tunic, dress, coat), 5 the dark one
   (trousers, teal sash and lining), 6 the collar; 0 stays as drawn: wrappings, sandals, gold, jade, food, lips.
   The drawings are cel pictures: dark lines part the cloths from each other, so whole fields are judged, not points.   eastlabels.py show -> a picture for the eye"""
from sheets import *
V=lambda L:[[(x/.75,y/.75) for x,y in P] for P in L];rc=lambda a,b,c,d:[(a,b),(c,b),(c,d),(a,d)]
# the wrappings and sandals of the common man have the colour of his tunic: where they are, on the sheet
FEET={('pm1',0):[rc(0,682,2688,800)],('pm1',1):[rc(0,1313,2688,1430)],('pm2',1):[rc(0,1322,2688,1430)],
 ('pm2',0,0):V([rc(380,465,441,552),rc(495,517,575,590)]),('pm2',0,1):V([rc(715,475,777,535),rc(828,517,905,590)]),('pm2',0,2):V([rc(1050,500,1113,585),rc(1128,517,1185,585)]),('pm2',0,3):V([rc(1365,470,1435,528),rc(1492,513,1570,590)]),('pm2',0,4):V([[(1700,480),(1752,480),(1778,505),(1778,520),(1735,565),(1700,565)],rc(1822,513,1905,590)]),
 ('pm1',1,0):V([[(405,985),(443,985),(478,990),(465,1062),(405,1062)],rc(484,985,565,1065)]),('pm1',1,3):V([rc(1385,983,1452,1065),rc(1490,985,1570,1065)]),('pm1',1,2):V([rc(1045,983,1110,1065),rc(1165,985,1245,1065)]),
 ('pm3',0,0):[[(708,632),(766,610),(785,670),(835,670),(835,745),(700,732),(704,682),(742,672)]],('pm3',0,1):[[(880,700),(935,640),(968,628),(1002,655),(950,720),(890,735)],[(950,735),(960,690),(1000,670),(1062,668),(1062,710),(1000,712)]],
 ('pm3',0,2):[[(1320,670),(1358,650),(1420,636),(1424,668),(1462,682),(1462,712),(1400,735),(1320,720)]],('pm3',0,3):[[(1760,650),(1800,640),(1862,634),(1866,668),(1890,680),(1892,704),(1760,720)]],('pm3',0,4):[[(2190,640),(2240,636),(2296,630),(2298,666),(2318,676),(2318,702),(2190,705)]],
 ('pm3',1,0):[[(585,1318),(632,1328),(625,1380),(615,1425),(570,1425),(572,1350)],[(715,1298),(758,1298),(765,1345),(812,1350),(815,1400),(735,1400)]],('pm3',1,1):[[(895,1325),(985,1338),(980,1385),(895,1400)],[(1050,1335),(1086,1342),(1088,1385),(1045,1388)]],
 ('pm3',1,2):[[(1310,1240),(1400,1236),(1402,1282),(1310,1312)],rc(1340,1345,1446,1395)],('pm3',1,3):[[(1755,1315),(1842,1312),(1846,1352),(1755,1385)]],('pm3',1,4):[[(2195,1310),(2298,1298),(2298,1362),(2195,1365)]]}
# fields whose shade would say something else: what they are
FIX={('pm1',1,1):[(4,[(995,1140),(1120,1140),(1120,1235),(995,1235)])],('pm3',0,1):[(4,[(1050,590),(1165,590),(1160,650),(1060,655)])],('pm3',0,2):[(4,rc(1480,560,1560,645)),(4,rc(1600,600,1690,665))],('pm3',0,3):[(4,rc(1935,560,1990,660)),(4,rc(2040,600,2110,670)),(5,rc(1890,660,1965,706))],
 ('pm3',0,4):[(4,rc(2388,560,2440,650)),(4,rc(2490,610,2560,680)),(5,rc(2300,660,2388,706))],('pm3',1,1):[(4,rc(1040,1250,1110,1322))],('pm3',1,2):[(4,rc(1500,1285,1545,1372))],('pm3',1,3):[(4,rc(1890,1262,1965,1355)),(4,rc(2030,1300,2070,1350))],('pm3',1,4):[(4,rc(2370,1270,2420,1376)),(4,rc(2430,1300,2535,1395))]}
# 45: what would be trousers here is tunic all the same
for i in range(5):
    FIX[('pm2',1,i)]=[(45,rc(CX[i]-90,1160,CX[i]+80,1250))];FIX[('pm2',0,i)]=[(45,rc(CX[i]-80,540,CX[i]+150,606))];FIX[('pm1',1,i)]=FIX.get(('pm1',1,i),[])+[(45,rc(CX[i]-90,1160,CX[i]+120,1232))]
    FIX[('pw2',1,i)]=[(45,rc(CX[i]-80,1085,CX[i]+80,1172))]
FIX[('pm2',1,4)].append((45,rc(2395,1040,2500,1150)))
for i,(x,y) in enumerate(((675,1081),(1112,1082),(1551,1074),(1992,1083))):FIX[('pw2',1,i)].insert(0,(0,[(x-1,y+3),(x+20,y-6),(x+46,y-10),(x+64,y+3),(x+57,y+24),(x+36,y+32),(x+14,y+25)]))
FIX[('pw2',1,2)].insert(0,(44,rc(1480,1105,1570,1160)));FIX[('pw2',1,4)].insert(0,(44,rc(2360,1105,2460,1165)))
FIX[('pw3',1,2)]=[(45,rc(1470,1230,1530,1320))]
# bowls keep their own colour
q=1.344;BOWL={}
for n,z,L in(('pm2',1/.75,[(502,823,547,858),(826,812,874,852),(1156,815,1202,852),(1488,824,1535,858),(1816,766,1860,799)]),('nm2',q,[(498,343,538,373),(814,290,856,322),(1148,339,1190,369),(1473,345,1516,376),(1803,350,1844,380)]),
 ('nw2',q,[(498,340,541,368),(822,322,864,351),(1148,319,1190,346),(1473,342,1519,369),(1806,357,1849,385)]),('qw2',q,[(497,343,537,369),(811,317,854,346),(1138,317,1180,346),None,(1801,352,1843,380)])):
    for i,b in enumerate(L):
        if b:BOWL[(n,1 if n=='pm2' else 0,i)]=[v*z for v in b]
lab={}
def spread(o,seed,far,ok):
    """the nearest field decides over the lines between"""
    d,i=cv2.distanceTransformWithLabels((seed==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);t=np.zeros(i.max()+1,np.uint8);t[i[seed>0]]=seed[seed>0];q=t[i];return np.where((o==0)&ok&(d<far),q,o)
def label(n,r,i):
    if (n,r,i) in lab:return lab[n,r,i].copy()
    f,(ox,oy)=pose(n,r,i);a=f[...,3];w=n[:2];c=np.where(a[...,None]>.05,f[...,:3]/np.maximum(a[...,None],.05),0).clip(0,1);q=cv2.bilateralFilter((c*255).astype(np.uint8),7,30,4)
    z=cv2.cvtColor(q,cv2.COLOR_BGR2HSV_FULL).astype(np.float32);h=z[...,0]*360/255;h=np.where(h>330,h-360,h);s=z[...,1]/2.55;v=z[...,2]/2.55;al=a>.5;o=np.zeros(a.shape,np.uint8);yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]
    feet=np.zeros(a.shape,np.uint8)
    for P in FEET.get((n,r,i),FEET.get((n,r),[])):cv2.fillPoly(feet,[np.int32([(x-ox,y-oy) for x,y in P])],1)
    feet=feet>0
    bw=BOWL.get((n,r,i));bowl=(xx+ox>bw[0])&(xx+ox<bw[2])&(yy+oy>bw[1])&(yy+oy<bw[3]) if bw else xx<0
    # hair: dark, no line, the largest such field; pins and the topknot with it
    dk=al&(v<(21 if w[1]=='m' and w!='bm' else 33 if w in('bm','gf') else 27))&(s<46);hr=cv2.morphologyEx(dk.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)) if w not in('bm','gf') else np.ones((5,5),np.uint8));N,L,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(hr,np.ones((3,3),np.uint8)))
    fy=lambda j:ce[j][1]-.35*ce[j][0]   # the head is above, or to the right of those who lie
    J=[j for j in range(1,N) if st[j,4]>160];hd=min(J,key=fy) if J else 0;hx,hy=ce[hd];near=np.hypot(xx-hx,yy-hy);R=dict(pm=62,bm=52,gf=52).get(w,66);hair=(cv2.dilate(hr,np.ones((5,5),np.uint8))>0)&dk&(near<R+12);o[hair]=2
    if w in('nm','nw','qw'):
        # pale skin: a field of the face, or a hand; the cream of the robes is yellower
        face=al&(h>15)&(h<30)&(s>20)&(s<53)&(v>70);face=cv2.morphologyEx(face.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8));N,L,st,ce=cv2.connectedComponentsWithStats(face);sk=np.zeros_like(face);B=sorted([(st[j,4],j) for j in range(1,N)],reverse=True)[:7]
        for g,j in B:
            if g<70:continue
            m=(L==j).astype(np.uint8);x,y,W,H=st[j,:4];hm=float(np.median(h[L==j]));sm=float(np.median(s[L==j]))
            if not(hm<(29 if sm>33 else 27.5) and W<75 and H<95):continue
            k=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0];cv2.fillPoly(sk,k,1)
        el=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r));head=near<62
        sk=(cv2.morphologyEx(sk,cv2.MORPH_CLOSE,el(9))>0)|head&al&(h>15)&(h<31)&(s>20)&(s<56)&(v>56)&~hair
        red=al&(h<17)&(s>42)&(v>17)&(v<68)&~bowl&~(sk&(near<80));teal=al&~bowl&(h>100)&(h<215)&(s>9)&(v>15)&(near>R+8);cream=al&(h>24)&(h<43)&(s>20)&(s<52)&(v>52)&(near>R-8)
        cream=cv2.morphologyEx(cream.astype(np.uint8),cv2.MORPH_OPEN,el(5));N,L,st,_=cv2.connectedComponentsWithStats(cream);g=np.zeros(N,bool);g[1:]=st[1:,4]>200;cream=cv2.morphologyEx(cv2.dilate(g[L].astype(np.uint8),el(5)),cv2.MORPH_CLOSE,el(19))>0;cream&=al&(h>20)&(h<46)&(s<66)&(v>36)
        # the broad golden borders are no cream, however pale they are here and there
        rich=cv2.boxFilter((al&(h>18)&(h<40)&(s>54)&(v>50)).astype(np.float32),-1,(17,17))/np.maximum(cv2.boxFilter((al&(h>18)&(h<46)&(v>45)).astype(np.float32),-1,(17,17)),.05);cream&=rich<.7
        cream&=w!='qw'
        o[cream&(o==0)]=3;o[red&(o!=2)]=4;o[teal&(o==0)]=5;o[sk&al&(h>14)&(h<31)&(v>48)&(o!=2)]=1;fc=(o==1)&(near<115);N,L,st,_=cv2.connectedComponentsWithStats(fc.astype(np.uint8));j=1+int(st[1:,4].argmax()) if N>1 else 0;hu=np.zeros(a.shape,np.uint8);y_,x_=np.where((L==j) if j else fc)
        if len(x_):cv2.fillConvexPoly(hu,cv2.convexHull(np.int32(np.stack([x_,y_],1))),1)
        fc=cv2.dilate(hu,el(5))>0;lip=(head|fc)&(h<15)&(s>40)&(o!=2);broad=cv2.dilate(cv2.morphologyEx(cv2.morphologyEx(lip.astype(np.uint8),cv2.MORPH_CLOSE,el(5)),cv2.MORPH_OPEN,el(17)),el(11))>0;o[lip&~broad]=0;o[fc&(o==4)&~broad]=0   # lips and the mark on the brow; not the shoulder of one who lies
        gold=al&(h>20)&(h<48)&(s>52)&(v>45)
        o=spread(o,np.where((o==4)|(o==5)|(o==1),o,0).astype(np.uint8),3.2,al&~gold&(v>11)&(o==0)&~(head&(v>40)));return lab.setdefault((n,r,i),o).copy()
    # fields between the lines
    ln=v<(25 if w=='pm' else 22);inn=al&~ln&(o!=2)
    # where a line is open two cloths would run together: first by colour, then by field
    hm=cv2.medianBlur(h.astype(np.float32),5);sm=cv2.medianBlur(s,5);vm=cv2.medianBlur(v,5);cl=((hm>19)&(sm>39.5)&(vm>57)).astype(int) if w=='pm' else np.where((hm<(17.5 if w=='gf' else 23.5 if n=='pw1' else 19.6))&(vm<(99 if w=='gf' else 74)),0,np.where((sm<38)&(vm>56),2,1))
    L=np.zeros(a.shape,np.int32);st=[np.zeros(5,int)];ce=[(0,0)]
    for c_ in range(3):
        N_,l_,s_,e_=cv2.connectedComponentsWithStats((inn&(cl==c_)).astype(np.uint8),connectivity=4);L=np.where(l_>0,l_+len(st)-1,L);st+=list(s_[1:]);ce+=list(e_[1:])
    N=len(st);wait=[];seed=np.zeros_like(o)
    for j in range(1,N):
        x,y,W,H,A=st[j]
        if A<5:continue
        u=(slice(y,y+H),slice(x,x+W));m=L[u]==j;hh,ss,vv=(float(np.median(t[u][m])) for t in(h,s,v));cx,cy=ce[j];d=np.hypot(cx-hx,cy-hy);ft=feet[int(cy),int(cx)] if feet.any() else False;k=0
        skin=18.5<hh<31 and(ss>=41 and vv>=(76 if n=='pw1' else 58 if d<R else 62) or ss>=35.5 and vv>=79 or w!='pm' and d<R and ss>=29 and vv>=72) and A>12 and not bowl[int(cy),int(cx)]
        fx=next((k_ for k_,P in FIX.get((n,r,i),[]) if cv2.pointPolygonTest(np.float32([(x_-ox,y_-oy) for x_,y_ in P]),(float(cx),float(cy)),False)>=0),None)
        if bowl[int(cy),int(cx)] and not skin and ss>37:k=0
        elif fx is not None and fx<9 and not skin:k=fx
        elif d<R and vv<44 and ss<43 and not(w=='pm' and ss<24 and cy>hy+46):k=2
        elif w=='pm':
            red=hh<21.5 and ss>36 and vv<62 and not(r==1 and n=='pm2' and d>70 and hh>19)
            if ft:k=0 if vv<72 or not skin else 1
            elif skin:k=1
            elif d<R and hh>24 and ss<38 and vv>34 and A<1600:k=3
            elif ss<(23 if vv<46 else 14):k=6 if vv<56 else 0
            elif red and i==0 or red and i==4 and n=='pm1' and r==0:k=4
            elif hh<22.5 and ss<37 and 30<vv<56 and i:k=0                      # the sash
            elif vv>=48:k=4
            elif vv<44.5 and A>350:k=5
            else:wait.append((j,u));continue
            if k==4 and A<300 and vv<53:wait.append((j,u));continue
        else:
            if skin:k=1
            elif w=='pw':k=0 if d<R else 3 if 24<hh<36 and ss<34.5 and vv>68 and A>40 else 4 if hh<(24 if n=='pw1' and vv>50 else 20.5) and ss>40 and vv>37 else 5 if vv<46 and A>150 and hh<24.5 else 0
            elif w=='bm':k=0 if d<R-8 and cy<hy+30 else 4 if hh<20.5 and ss>42 and vv>34 else 5 if vv<42 and A>40 else 0
            else:k=0 if d<R-12 and cy<hy+34 else 4 if hh<17.5 and ss>40 and vv>38 else 3 if 17<hh<34 and ss<40 and vv>70 and A>30 else 0
        if fx==45 and k in(0,5) and not skin and not(hh<20 and i):k=4
        if fx==44 and k in(0,5) and not skin:k=4
        seed[u][m]=k;o[u][m]=k if k else 0
        if not k:seed[u][m]=9
    for j,u in wait:
        m=(L==j).astype(np.uint8);g=(cv2.dilate(m,np.ones((15,15),np.uint8))>0)&(seed>0)&(seed<9);c=np.bincount(seed[g],minlength=10)
        c[1]=c[2]=c[6]=c[3]=0;k=int(c.argmax()) if c.sum()>20 else 0;k=k if k in(4,5) else 0;o[L==j]=k
    if w=='pw':   # the folds of the apron
        el=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r));g=cv2.morphologyEx((o==3).astype(np.uint8),cv2.MORPH_CLOSE,el(25))>0;o[g&al&(o!=4)&(o!=1)&(o!=2)&(hm>21)&(vm>34)]=3
    s2=o.copy();s2[(seed==9)&(o==0)]=9;q=spread(o,s2.astype(np.uint8),4.2,al&(v>9));q[q==9]=0;q[(o==0)&(seed==9)]=0
    for k_,P in FIX.get((n,r,i),[]):
        if k_==0:m=np.zeros_like(feet,np.uint8);cv2.fillPoly(m,[np.int32([(x-ox,y-oy) for x,y in P])],1);q[(m>0)&(q!=1)]=0
    return lab.setdefault((n,r,i),q).copy()
REF={}
def drawn(n,r,i):
    """the drawing; the main cloth of the common people has the same colour in all of them (the tunic is red in some pictures and beige in others)"""
    f,org=pose(n,r,i);w=n[:2]
    if w not in('pm','pw','bm','gf'):return f,org
    def mean(g,o):m=(o==4)&(g[...,3]>.9);p=g[m][:,:3];l=p.mean(1);p=p[(l>np.percentile(l,35))&(l<np.percentile(l,90))];return p.mean(0)
    if w not in REF:k=dict(pm=('pm1',0,1),pw=('pw2',1,0),bm=('bm1',0,0),gf=('gf1',0,0))[w];REF[w]=mean(pose(*k)[0],label(*k))
    o=label(n,r,i);k=REF[w]/mean(f,o);z=cv2.cvtColor((np.where(f[...,3:]>.05,f[...,:3]/np.maximum(f[...,3:],.05),0).clip(0,1)*255).astype(np.uint8),cv2.COLOR_BGR2HSV_FULL)[...,0].astype(np.float32)*360/255;z=cv2.medianBlur(z.astype(np.float32),5)
    t=(o==4)&((z<23.5)|(z>330)|(w!='pm')|(abs(k-1).max()<.12));m=cv2.GaussianBlur(t.astype(np.float32),(0,0),.6)[...,None];f[...,:3]=np.minimum(f[...,:3]*(1+(k-1)*m),f[...,3:]);return f,org
COL=np.float32([(0,0,0),(.45,.6,1),(.1,.1,.1),(.5,.95,.95),(.25,.3,.9),(.85,.5,.2),(.9,.4,.9)])
ALL={'pm1':2,'pm2':2,'pm3':2,'pw1':2,'pw2':2,'pw3':2,'bm1':4,'gf1':4,'nm1':2,'nm2':2,'nw1':2,'nw2':2,'qw1':2,'qw2':2}
if __name__=='__main__':
    import sys
    for n in sys.argv[2:] or ALL:
        R=[]
        for r in range(ALL[n]):
            L=[]
            for i in range(5):
                f,_=drawn(n,r,i);o=label(n,r,i);l=np.where(f[...,3:]>.05,f[...,:3]/np.maximum(f[...,3:],.05),0).mean(2,keepdims=True);t=COL[o]*(.3+l*.9)*f[...,3:]+(1-f[...,3:])*.78;b=(40,520)
                t[...][(o==0)&(f[...,3]>.5)]=(.55*l.squeeze(-1)[(o==0)&(f[...,3]>.5)])[:,None]+np.float32([.05,.15,.05]);
                if sys.argv[1]=='draw':t=f[...,:3]+(1-f[...,3:])*.78
                L.append(t[:,b[0]:b[1]])
            R.append(np.hstack(L))
        cv2.imwrite(D+'v/l_%s.jpg'%n,cv2.resize(np.vstack(R)*255,None,fx=.72,fy=.72,interpolation=cv2.INTER_AREA).clip(0,255))
