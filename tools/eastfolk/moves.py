"""The movements of the people of the medieval east, made of the player's drawings -> parts/<set>.pkl (pack.py writes the game's files).
   Walking and running: the leg and the forearms are cut at the joints and stepped (Strider, tools/desertfolk/rig.py). Standing, eating, lying and dying are the drawn
   pictures with in-betweens. What was not drawn is put together from what was: who sits, gathers and works (the head of the calm picture on the body of another).
   Everything is made once with the colours and twice more with the labels (eastlabels.py), step for step alike.   moves.py epm epw ebm egf enm enw enq"""
import os,sys
os.environ.setdefault('EASTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ea');os.environ['DESERTFOLK']=os.environ['EASTFOLK']
H_=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H_);sys.path.insert(0,os.path.join(H_,'..','desertfolk'))
import cv2,numpy as np,pickle
import rig as RG                      # the desert people's joints
from rig import Strider,Skin,splat,over,poly,rot,SI,CO,T_,bodyf,R
from dlib import rife
import eastlabels as LB
from sheets import *
import between as BT
Strider.SOFT=34;MODE=[0];CODE={1:(0,0),2:(0,1),3:(0,2),4:(1,0),5:(1,1),6:(1,2)}
LAY={};MID={};KEY=[0]
def src(n,r,i):
    """a drawing (MODE 0) or its labels as colours (1, 2), on its canvas, and the place of that canvas on the sheet"""
    f,org=LB.drawn(n,r,i)
    if MODE[0]:
        o=LB.label(n,r,i);a=f[...,3];f=f.copy();f[...,:3]=0
        for k,(p,c) in CODE.items():
            if p==MODE[0]-1:f[...,c]=(o==k)*a
    return f,org
pl=lambda P,o:[(x-o[0],y-o[1]) for x,y in P]
CW,CH=384,256
def put(f,K,ax,ay=None,dx=0,rt=0):
    """on the common canvas: the point ax,ay of the figure's own canvas stands in the middle of the floor"""
    b=box(f);ay=b[1]+b[3] if ay is None else ay;M=cv2.getRotationMatrix2D((float(ax),float(ay)),rt,K);M[0,2]+=CW/2+dx-ax;M[1,2]+=CH-14-ay;g=cv2.GaussianBlur(f,(0,0),.42/K) if K<.8 else f
    return cv2.warpAffine(g,M,(CW,CH),flags=cv2.INTER_LINEAR).clip(0,1)
def lay(ref,im,bx,tag,r=40,flat=True):
    """im moved sideways (and up or down) so that what lies in the box of ref lies in the same place"""
    if MODE[0]:M=LAY[tag]
    else:
        x0,y0,x1,y1=bx;on=lambda f:f[...,:3]+(1-f[...,3:])*.75;g=np.full((CH+2*r,CW+2*r,3),.75,np.float32);g[r:-r,r:-r]=on(im);q=cv2.matchTemplate(g[y0:y1+2*r,x0:x1+2*r],on(ref)[y0:y1,x0:x1],cv2.TM_CCOEFF_NORMED)
        if flat:q[:r-4]=-1;q[r+5:]=-1
        _,v,_,p=cv2.minMaxLoc(q);M=LAY[tag]=np.float32([[1,0,r-p[0]],[0,1,0 if flat else r-p[1]]]);print(tag,'%.2f'%v,M[:,2],flush=True)
    return cv2.warpAffine(im,M,(CW,CH))
grey=lambda f:(cv2.cvtColor((f[...,:3]+(1-f[...,3:])*.72).clip(0,1),cv2.COLOR_BGR2GRAY)*255).astype(np.uint8)
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def seq(F,mid,tag,hold,fps,loop=True):
    """poses F with in-betweens at the moments mid[i] (never in the middle of a wide swing), each pose held for hold[i]"""
    at=[];L=[];key=tag
    for i,f in enumerate(F):at.append(len(L));L+=[i]+[(i,t) for t in (mid[i] if i<len(F)-1 or loop else ())]
    o=[]
    for i,h in enumerate(hold):o+=[at[i]]*h+list(range(at[i]+1,at[i+1] if i+1<len(at) else len(L)))
    if not MODE[0]:
        O=[]
        for i,f in enumerate(F):
            O.append(f)
            if i<len(F)-1 or loop:O+=rife(f,F[(i+1)%len(F)],list(mid[i]),'%d%s%d'%(os.getpid(),tag,i)) if mid[i] else []
        MID[key]=O
    else:
        O=[];C=MID[key]
        for k,q in enumerate(L):
            if not isinstance(q,tuple):O.append(F[q]);continue
            i,t=q;j=i if t<=.5 else (i+1)%len(F);fl=dis.calc(grey(C[k]),grey(C[at[j]]),None);yy,xx=np.mgrid[0:CH,0:CW].astype(np.float32);O.append(cv2.remap(F[j],xx+fl[...,0],yy+fl[...,1],cv2.INTER_LINEAR))
    d=dict(fps=fps,o=o)
    if not loop:d['once']=1
    return O,CW/2,CH-14,d
def breathe(f,n,top,bot,amp=1.2,wide=.012,nod=.3):
    yy,xx=np.mgrid[0:CH,0:CW].astype(np.float32);a=f[...,3];cx=float((a*xx).sum()/a.sum());t=np.clip((bot-yy)/max(1,bot-top),0,1.15);t=t*t*(3-2*np.minimum(t,1));c=np.exp(-((yy-(top*.55+bot*.45))/(.3*(bot-top)))**2);o=[]
    for i in range(n):s=.5-.5*np.cos(2*np.pi*i/n);o.append(cv2.remap(f,(xx-(xx-cx)*wide*s*c-nod*s*t*t).astype(np.float32),(yy+amp*s*t).astype(np.float32),cv2.INTER_LINEAR))
    return o
def film(k,Q,fps):
    """Q: [pose, name, held for, pictures on the way to the next, how it goes there ('' even, '<' faster and faster, '~' softly; a number after it: where the drawings change)]"""
    L=[];o=[];mark={}
    for i,(f,n,h,m,e) in enumerate(Q):
        mark[n]=len(o);o+=[len(L)]*h;L.append(f)
        if m:
            T=[(j+1)/(m+1) for j in range(m)];T=[t**1.5 if e[:1]=='<' else t*t*(3-2*t) if e[:1]=='~' else t for t in T];G=BT.between(f,Q[i+1][0],BT.J[k][n],BT.J[k][Q[i+1][1]],T,float(e[1:] or .49),1 if Q[i+1][1] in('B1','D4','L') or k=='enw' and Q[i+1][1]=='D3' else .5);o+=range(len(L),len(L)+m);L+=G
    d=dict(fps=fps,o=o,once=1,film=1)
    for n,v in mark.items():
        if n in('N','S'):d['at'+n]=v      # where in the order he kneels, where he sits
    return L,CW/2,CH-14,d
def still(f,n,top,bot,amp,fps,**k):return breathe(f,n,top,bot,amp,**k),CW/2,CH-14,dict(fps=fps)
def head(body,cut,hd,out,a,b,turn=0,s=1.):
    """another head: what lies in cut goes from the body; out is taken from the drawing hd, its point a comes to b"""
    f,o=src(*body);g,p=src(*hd);f=f*(1-poly(f.shape,pl(cut,o),.6));h=g*poly(g.shape,pl(out,p),.6);a=pl([a],p)[0];b=pl([b],o)[0];M=cv2.getRotationMatrix2D((float(a[0]),float(a[1])),-turn,s);M[0,2]+=b[0]-a[0];M[1,2]+=b[1]-a[1]
    return over(cv2.warpAffine(h,M,(f.shape[1],f.shape[0]),flags=cv2.INTER_LINEAR),f),o
# ---- who walks and runs: the drawing, hem, outline of the front leg, hip-knee-ankle-toe, the two hips, forearms
ARM=lambda P,a,b,g,ph:(P,a,b,g,ph)
WALK=dict(
 epm=dict(d=('pm1',1,4),hem=[(2340,1226),(2366,1238),(2385,1240),(2405,1234),(2416,1230),(2435,1240),(2458,1228)],leg=[(2374,1232),(2443,1232),(2447,1280),(2455,1302),(2442,1320),(2453,1350),(2456,1380),(2472,1386),(2503,1386),(2503,1402),(2470,1414),(2436,1414),(2433,1385),(2428,1358),(2411,1322),(2400,1302),(2397,1280),(2384,1256)],
   J=[(2400,1176),(2424,1286),(2446,1386),(2492,1394)],hips=((2386,1177),(2402,1176)),drop=8,up=60,rise=40,sway=3,waist=1160,arms=[ARM([(2306,1128),(2353,1128),(2354,1160),(2351,1236),(2344,1246),(2300,1246)],(2330,1128),(2331,1215),10,.25),ARM([(2453,1136),(2490,1128),(2518,1195),(2514,1218),(2483,1216),(2468,1174),(2450,1162)],(2466,1140),(2500,1204),10,.75)]),
 epw=dict(d=('pw1',1,2),hem=[(1448,1263),(1470,1277),(1490,1286),(1510,1291),(1540,1292),(1560,1287),(1575,1281)],leg=[(1518,1286),(1570,1284),(1576,1312),(1569,1326),(1574,1360),(1579,1385),(1602,1396),(1622,1398),(1620,1412),(1592,1422),(1556,1422),(1555,1390),(1544,1350),(1534,1329),(1523,1315),(1519,1298)],
   J=[(1530,1190),(1546,1300),(1565,1394),(1612,1404)],hips=((1506,1192),(1530,1190)),drop=7,up=70,rise=50,sway=8,waist=1150,arms=[ARM([(1424,1122),(1473,1126),(1470,1158),(1452,1166),(1450,1200),(1452,1236),(1440,1244),(1412,1240),(1410,1214),(1424,1170)],(1450,1122),(1437,1210),9,.25),ARM([(1574,1134),(1608,1128),(1640,1190),(1637,1216),(1606,1212),(1594,1175),(1574,1164)],(1586,1136),(1622,1198),9,.75)]),
 ebm=dict(d=('bm1',1,2),hem=[(1487,720),(1505,729),(1513,722),(1516,731),(1530,734),(1545,731),(1553,724)],leg=[(1517,732),(1549,727),(1554,745),(1558,755),(1554,763),(1557,780),(1577,786),(1577,794),(1556,797),(1540,797),(1540,780),(1536,761),(1527,755),(1523,742)],
   J=[(1524,690),(1541,742),(1548,781),(1571,790)],hips=((1516,690),(1526,690)),drop=3,up=30,rise=22,sway=2,waist=695,arms=[ARM([(1546,686),(1556,682),(1578,700),(1575,716),(1550,710)],(1546,694),(1570,708),9,.75),ARM([(1478,684),(1500,692),(1495,714),(1472,714),(1474,698)],(1489,686),(1482,708),9,.25)]),
 egf=dict(d=('gf1',1,2),hem=[(1466,750),(1480,761),(1500,771),(1520,776),(1545,773),(1564,763)],leg=[(1537,768),(1559,763),(1558,780),(1578,787),(1577,794),(1556,797),(1540,797),(1541,782)],
   J=[(1532,690),(1540,738),(1549,782),(1571,790)],hips=((1518,690),(1532,690)),drop=3,up=40,sway=5,waist=695,arms=[ARM([(1546,686),(1556,682),(1578,700),(1575,716),(1550,710)],(1546,694),(1570,708),9,.75),ARM([(1474,684),(1494,692),(1492,714),(1470,714),(1472,698)],(1486,686),(1480,708),9,.25)]),
 enm=dict(d=('nm1',1,1),hem=[(966,1350),(990,1367),(1010,1379),(1040,1391),(1065,1398),(1100,1395),(1130,1386),(1160,1371),(1183,1360)],leg=[(1140,1374),(1172,1364),(1177,1380),(1198,1370),(1208,1378),(1206,1390),(1190,1403),(1160,1414),(1145,1414),(1143,1395)],
   J=[(1108,1170),(1128,1282),(1158,1384),(1198,1386)],hips=((1070,1172),(1108,1170)),drop=7,up=70,sway=12,waist=1150,arms=[]),
 enw=dict(d=('nw1',1,1),hem=[(956,1343),(985,1369),(1005,1381),(1040,1395),(1070,1401),(1110,1401),(1145,1389),(1178,1374)],leg=[(1136,1390),(1160,1378),(1185,1380),(1196,1376),(1200,1386),(1180,1404),(1142,1412),(1139,1399)],
   J=[(1094,1172),(1116,1284),(1146,1392),(1192,1390)],hips=((1060,1174),(1094,1172)),drop=7,up=70,sway=12,waist=1150,arms=[]),
 enq=dict(d=('qw1',1,1),hem=[(908,1372),(930,1384),(960,1372),(985,1391),(1020,1401),(1060,1407),(1100,1409),(1130,1403),(1160,1389),(1194,1377)],leg=[(1146,1400),(1170,1384),(1196,1372),(1215,1366),(1215,1394),(1182,1407),(1150,1413)],
   J=[(1098,1180),(1118,1290),(1152,1397),(1198,1392)],hips=((1062,1182),(1098,1180)),drop=6,up=70,sway=12,waist=1160,arms=[]))
RUN=dict(
 epm=dict(d=('pm2',0,1),hem=[(1020,586),(1043,608),(1052,600),(1066,613),(1095,605),(1118,600),(1126,613),(1147,602)],leg=[(1074,605),(1129,602),(1142,640),(1149,675),(1144,690),(1144,705),(1152,735),(1168,744),(1201,746),(1202,764),(1170,780),(1132,784),(1131,755),(1120,730),(1105,697),(1094,686),(1093,665),(1080,630)],
   J=[(1086,552),(1120,658),(1142,753),(1192,760)],hips=((1074,553),(1088,552)),drop=3,up=80,rise=70,sway=5,waist=540,arms=[ARM([(982,472),(1034,476),(1032,500),(1022,572),(980,570),(984,500)],(1010,478),(1002,560),16,.25),ARM([(1156,480),(1190,466),(1224,468),(1226,512),(1182,537),(1154,530)],(1160,505),(1212,492),14,.75)]),
 epw=dict(d=('pw2',0,3),hem=[(1886,614),(1905,636),(1925,646),(1950,657),(1975,659),(2000,653),(2020,644),(2035,640)],leg=[(1984,650),(2033,638),(2040,675),(2034,688),(2042,720),(2047,745),(2062,748),(2090,746),(2094,762),(2062,780),(2028,787),(2025,770),(2021,740),(2004,702),(1984,691),(1983,665)],
   J=[(1984,566),(2013,668),(2036,756),(2082,760)],hips=((1964,568),(1984,566)),drop=3,up=80,rise=70,sway=14,waist=520,arms=[ARM([(1862,462),(1916,468),(1910,500),(1903,550),(1888,563),(1866,548),(1873,505),(1862,492)],(1890,466),(1885,548),15,.25),ARM([(2036,466),(2068,476),(2112,474),(2112,514),(2066,524),(2034,522)],(2038,497),(2100,497),13,.75)]),
 ebm=dict(d=('bm1',2,0),hem=[(598,1027),(613,1042),(620,1035),(634,1047),(650,1042),(660,1038),(671,1036)],leg=[(630,1043),(669,1035),(677,1050),(683,1068),(681,1080),(685,1095),(692,1099),(709,1093),(711,1101),(691,1116),(672,1120),(673,1106),(663,1090),(655,1079),(651,1067),(641,1056)],
   J=[(640,1008),(667,1060),(681,1102),(705,1101)],hips=((632,1009),(641,1008)),drop=2,up=34,rise=30,sway=3,waist=1000,arms=[ARM([(583,962),(610,972),(603,994),(590,1014),(572,1000),(586,984)],(602,978),(586,1003),16,.25),ARM([(688,990),(708,974),(712,963),(732,970),(730,987),(712,1008),(688,1008)],(692,1000),(721,977),14,.75)]),
 egf=dict(d=('gf1',2,0),hem=[(584,1042),(596,1077),(620,1093),(645,1094),(665,1086),(688,1077)],leg=[(661,1084),(686,1075),(684,1092),(700,1095),(712,1093),(708,1106),(690,1116),(673,1120),(675,1105),(667,1091)],
   J=[(640,1008),(664,1054),(680,1098),(704,1099)],hips=((624,1010),(640,1008)),drop=2,up=40,sway=8,waist=1005,arms=[ARM([(583,962),(610,972),(603,994),(590,1014),(572,1000),(586,984)],(602,978),(586,1003),16,.25),ARM([(688,990),(708,974),(712,963),(732,970),(730,987),(712,1008),(688,1008)],(692,1000),(721,977),14,.75)]))
K=dict(epm=.426,epw=.39,ebm=.6,egf=.6,enm=.386,enw=.386,enq=.386)
G=dict(epm=dict(duty=.62,s=57,lift=21,heel=16,toe=T_(32,30),body=bodyf(4.4,.8,2,3)),epw=dict(duty=.64,s=50,lift=17,heel=14,toe=T_(28,24),body=bodyf(3.6,.7,2,2.5)),
 ebm=dict(duty=.61,s=27,lift=11,heel=8,toe=T_(32,30),body=bodyf(2.4,1,1,1.5)),egf=dict(duty=.62,s=24,lift=9,heel=7,toe=T_(28,26),body=bodyf(2.2,1,1,1.3)),
 enm=dict(duty=.66,s=38,lift=12,heel=10,toe=T_(24,20),body=bodyf(3,.6,2,2)),enw=dict(duty=.68,s=33,lift=9,heel=8,toe=T_(20,16),body=bodyf(2.4,.6,2,2)),enq=dict(duty=.7,s=29,lift=8,heel=7,toe=T_(18,14),body=bodyf(2.1,.5,2,1.6)))
def rn(s,lift,b,l):return dict(duty=.37,s=s,lift=lift,heel=s*.28,off=s*.15,toe=lambda x,sw,h:(44*max(0,-x-.2)-14*max(0,x-.3) if sw==0 else 62*sw*max(0,.58-x*.73))-16,body=lambda u:(b*CO(2*(u-.17))-2,2*SI(2*u+.1),0,l*SI(2*u+.2)))
GR=dict(epm=rn(92,74,10,4),epw=rn(78,58,9,3),ebm=rn(44,37,5,2),egf=rn(38,28,5,1.6))
def gait(k,run=0,n=16):
    q=(RUN if run else WALK)[k];f,o=src(*q['d']);g=(GR if run else G)[k];P=lambda L:pl(L,o);r=Strider(f,P(q['hem']),P(q['leg']),P(q['J']),hips=tuple(P(q['hips'])),drop=q['drop'],up=q['up'],sway=q['sway'],waist=q['waist']-o[1],arms=[(P(a[0]),P([a[1]])[0],P([a[2]])[0],a[3],a[4]) for a in q['arms']])
    r.rise=q.get('rise',0)
    b=box(f);W,H=int(b[2]*K[k])+90,int(b[3]*K[k])+44;og=(b[0]-45/K[k],b[1]-30/K[k]);L=[r.frame(i/n,g,W,H,K[k],og) for i in range(n)];y=r.J[3][1]+r.drop+(4 if k[1]!='b' and k[1]!='g' else 3)
    return L,((r.hips[0][0]+r.hips[1][0])/2+g.get('off',0)*.5-og[0])*K[k],(y-og[1])*K[k],dict(fps=0,go=2*g['s']/g['duty']*K[k])
T4=(.2,.4,.6,.8);T3=(.25,.5,.75);T2=(.3,.7);TW=(.14,.86);TX=(.08,.92);N=()
def row(k,L,bx,tag,chain=False,K_=None):
    F=[]
    for j,q in enumerate(L):
        f,o=q if isinstance(q[0],np.ndarray) else src(*q);b=box(f);c=put(f,K_ or K[k],b[0]+b[2]/2)
        if j and bx:c=lay(F[-1] if chain else F[0],c,bx,tag+str(j),60 if chain else 40)
        F.append(c)
    return F
# ---- what was not drawn
HD=dict(pm=(('pm1',0,1),[(1030,300),(1125,300),(1125,372),(1115,388),(1103,399),(1092,400),(1080,394),(1069,385),(1064,385),(1063,402),(1045,404),(1030,392)],(1097,398)),
 pw=(('pw2',1,0),[(588,915),(660,915),(693,950),(691,990),(677,1016),(662,1018),(648,1013),(634,1001),(630,1009),(618,1006),(604,985),(588,965)],(661,1015)),
 nm=(('nm1',0,0),[(596,255),(674,255),(681,310),(677,346),(665,366),(657,370),(645,366),(631,352),(626,346),(612,341),(610,310),(596,295)],(659,368)),
 nw=(('nw1',0,0),[(572,255),(692,255),(694,366),(674,374),(665,371),(656,373),(641,363),(633,353),(633,374),(614,374),(572,362)],(658,372)),
 qw=(('qw1',0,0),[(568,225),(706,225),(706,378),(682,382),(677,374),(668,381),(659,372),(645,368),(633,353),(633,367),(610,373),(574,382)],(657,370)),
 bm=(('bm1',0,0),[(596,236),(692,236),(682,300),(667,313),(652,314),(636,309),(626,302),(612,303),(598,290)],(654,312)),gf=(('gf1',0,0),[(594,236),(694,236),(694,310),(676,310),(668,308),(652,314),(638,309),(626,302),(612,314),(594,312)],(654,312)),
 bz=(('bm1',3,0),[(598,1210),(692,1210),(686,1262),(679,1275),(669,1296),(656,1305),(642,1302),(628,1289),(614,1289),(598,1265)],(655,1303)),gz=(('gf1',3,0),[(576,1215),(692,1215),(692,1260),(685,1302),(675,1302),(671,1287),(662,1301),(650,1304),(638,1301),(625,1288),(600,1298),(576,1290)],(653,1302)))
def sit(k):
    if k=='epm':return head(('pm3',0,0),[(540,385),(646,385),(644,436),(638,446),(638,470),(634,479),(625,482),(610,476),(598,466),(592,462),(585,468),(581,480),(560,482),(543,470)],*HD['pm'],(630,480),-2)
    if k=='epw':return head(('pw3',0,0),[(536,383),(622,383),(638,420),(635,452),(620,460),(618,478),(612,490),(600,492),(588,485),(578,475),(566,476),(555,462),(549,440),(536,430)],*HD['pw'],(604,490),-3)
    if k=='enm':return head(('nm2',1,1),[(1108,1038),(1182,1038),(1184,1110),(1174,1125),(1162,1146),(1144,1158),(1133,1153),(1121,1141),(1117,1130),(1108,1128)],*HD['nm'],(1146,1155),7)
    if k=='enw':return head(('nw2',1,1),[(1106,1043),(1228,1043),(1228,1130),(1206,1132),(1181,1167),(1162,1165),(1149,1156),(1142,1146),(1135,1142),(1117,1142),(1103,1125)],*HD['nw'],(1164,1162),8)
    if k=='enq':return head(('qw2',1,2),[(1548,1073),(1674,1073),(1674,1237),(1638,1237),(1638,1192),(1619,1217),(1600,1216),(1584,1201),(1575,1191),(1565,1197),(1546,1197)],*HD['qw'],(1602,1212),9)
    # the children have put away what they were eating
    n='bm1' if k=='ebm' else 'gf1';f,o=head((n,3,4),[(2345,1205),(2460,1205),(2452,1250),(2441,1262),(2440,1290),(2433,1297),(2410,1296),(2396,1291),(2385,1283),(2374,1286),(2345,1300)],*HD[n[:2]],(2422,1299),3);g,_=src(n,3,4);x,y=pl([(2392,1345)],o)[0];c=np.median(g[y-4:y+5,x-4:x+5].reshape(-1,4),0)
    m=poly(f.shape,pl([(2408,1299),(2434,1299),(2437,1316),(2428,1324),(2412,1320)],o),.8);ln=(g[...,:3].max(2,keepdims=True)>.35*np.maximum(g[...,3:],.01)) if not MODE[0] else None
    if MODE[0]:m=m*KEEP[k]
    else:KEEP[k]=ln.astype(np.float32);m=m*KEEP[k]
    hd,p=src(*HD[n[:2]][0]);q=f*(1-m)+c*m;return q,o
KEEP={}
def kneel(k):
    """on one's knees, the hands at the ground: who gathers"""
    if k=='epm':return head(('pm3',1,1),[(1103,1083),(1146,1094),(1162,1068),(1198,1070),(1210,1115),(1202,1142),(1177,1166),(1165,1173),(1152,1166),(1143,1146),(1139,1126),(1125,1127),(1103,1120)],*HD['pm'],(1164,1170),27)
    return head(('pw3',1,1),[(1140,1028),(1217,1026),(1238,1085),(1234,1115),(1222,1122),(1217,1150),(1206,1147),(1200,1132),(1190,1142),(1178,1140),(1165,1121),(1160,1109),(1146,1100),(1149,1070),(1140,1060)],*HD['pw'],(1188,1139),24)
def gather(k):
    f,o=kneel(k);A=[(pl(P,o),pl([a],o)[0],pl([b],o)[0],g,ph) for P,a,b,g,ph in(([([(1066,1215),(1092,1205),(1160,1255),(1160,1282),(1120,1290),(1060,1250)]),(1078,1228),(1140,1265),11,.0],[[(1180,1262),(1200,1240),(1225,1250),(1275,1300),(1270,1330),(1235,1330),(1180,1290)],(1198,1268),(1250,1310),9,.35]) if k=='epm' else
      ([[(1104,1250),(1135,1222),(1150,1235),(1205,1275),(1200,1312),(1160,1310),(1100,1268)],(1128,1248),(1180,1292),11,.0],[[(1180,1250),(1212,1228),(1230,1250),(1278,1272),(1278,1318),(1230,1308),(1186,1268)],(1206,1246),(1248,1290),9,.35]))]
    n=14;F=[];L=[];b=f.copy()
    for P,a,e,g,ph in A:m=poly(f.shape,P,.7);L.append((b*m,a,e,g,ph));b=b*(1-m)
    Y,X=np.mgrid[0:f.shape[0],0:f.shape[1]].astype(np.float32);bx=box(f)
    for i in range(n):
        u=i/n;c=b
        for im,J,E,g,ph in L:
            d=np.subtract(E,J).astype(float);an=-R(g*(.5-.5*CO(u+ph)))*1.;t=np.clip(((X-J[0])*d[0]+(Y-J[1])*d[1])/(d@d),0,1)*2;t=np.minimum(t,1);t=t*t*(3-2*t);q=an*t;dx,dy=X-J[0],Y-J[1];c=over(cv2.remap(im,(J[0]+dx*np.cos(q)-dy*np.sin(q)).astype(np.float32),(J[1]+dx*np.sin(q)+dy*np.cos(q)).astype(np.float32),cv2.INTER_LINEAR),c)
        z=put(c,K[k],bx[0]+bx[2]*.55,bx[1]+bx[3]);F.append(breathe(z,n,90,190,1.6,.006,1.2)[i])
    return F,CW/2,CH-14,dict(fps=10)
def work(k):
    """the arm is raised and the hammer comes down"""
    m=k=='epm';d=WALK[k]['d'];f,o=src(*d);P=lambda L:pl(L,o);n=18;K_=K[k]
    if m:arm=[(2438,1044),(2458,1068),(2472,1104),(2490,1130),(2520,1195),(2516,1219),(2483,1217),(2468,1172),(2460,1165),(2450,1155),(2449,1100),(2444,1070)];cut=[(2455.5,1070),(2475,1100),(2494,1132),(2522,1195),(2517,1222),(2481,1219),(2467,1174),(2451.5,1164),(2451,1120),(2453.5,1092)];B=[(2446,1066),(2464,1142),(2502,1204)];foot=(2405,1410)
    else:arm=[(1558,1034),(1580,1060),(1594,1100),(1612,1130),(1640,1190),(1637,1218),(1606,1214),(1590,1174),(1574,1162),(1570,1140),(1571,1090),(1566,1060)];cut=[(1577.5,1066),(1597,1100),(1615,1130),(1643,1190),(1638,1221),(1604,1216),(1588,1174),(1574,1164),(1573,1140),(1576,1100)];B=[(1566,1052),(1586,1136),(1622,1200)];foot=(1525,1416)
    A=f*poly(f.shape,P(arm),.7);f=f*(1-poly(f.shape,P(cut),.7));B=P(B);foot=P([foot])[0];bx=box(f);W,H=int(bx[2]*K_)+110,int(bx[3]*K_)+64;org=(bx[0]-20/K_,foot[1]+14/K_-H/K_);sk=Skin(A,[(B[0],B[1]),(B[1],B[2])]);l1=np.hypot(*np.subtract(B[1],B[0]));l2=np.hypot(*np.subtract(B[2],B[1]));s=l2/76.;ys,xs=np.where(f[...,3]>0);O=[]
    for i in range(n):
        u=i/n;t=(u/.55) if u<.55 else 1-(u-.55)/.11 if u<.66 else 0;t=min(1,max(0,t));t=t*t*(3-2*t) if u<.55 else t;t+=np.sin(np.clip((u-.66)/.2,0,1)*np.pi)*.1
        a1=R(60+(2-60)*t);a2=R(12+(-84-12)*t);a3=R(32+(-148-32)*t);r=R(4.5-7*t);C=foot;w=lambda y:np.clip((C[1]-y-170*s)/(170*s),0,1);mv=lambda x,y:(C[0]+(x-C[0])*np.cos(r*w(y))-(y-C[1])*np.sin(r*w(y)),C[1]+(x-C[0])*np.sin(r*w(y))+(y-C[1])*np.cos(r*w(y)))
        X,Y=mv(xs*1.,ys*1.);c=splat(f,xs,ys,X-org[0],Y-org[1],W,H,K_);p0=np.array(mv(np.array(B[0][0]*1.),np.array(B[0][1]*1.)));p1=p0+l1*np.array([np.cos(a1),np.sin(a1)]);p2=p1+l2*np.array([np.cos(a2),np.sin(a2)]);dv=np.array([np.cos(a3),np.sin(a3)]);e=np.array([-dv[1],dv[0]]);g=p1+(p2-p1)*1.04
        v=lambda p:((p[0]-org[0])*K_*4,(p[1]-org[1])*K_*4);T=np.zeros((H*4,W*4,4),np.uint8);Z=lambda *p:np.int32([v(x) for x in p])
        for col,ww in(((10,14,20,255),30),((42,74,112,255),17)):cv2.polylines(T,[Z(g-dv*24*s,g+dv*80*s)],False,col,int(ww*s*K_*4/2.4*1.1),cv2.LINE_AA)
        h=g+dv*84*s
        for col,x,y in(((12,12,14,255),16,31),((92,96,100,255),10.5,25.5),((140,146,150,255),5,23)):cv2.fillPoly(T,[Z(h-dv*x*s-e*y*s,h+dv*x*s-e*y*s,h+dv*x*s+e*y*s,h-dv*x*s+e*y*s)],col,cv2.LINE_AA)
        T=cv2.resize(T.astype(np.float32)/255,(W,H),interpolation=cv2.INTER_AREA);T[...,:3]=np.minimum(T[...,:3],T[...,3:])
        if MODE[0]:T[...,:3]=0
        # the arm is on the far side of the body, and the hammer in its hand
        O.append(over(c,over(sk.put([(p0,p1),(p1,p2)],W,H,K_,org),T)))
    return O,(foot[0]-org[0])*K_,(foot[1]-4-org[1])*K_,dict(fps=17,hit=12)
def child_lies(k):
    """asleep on the side, the knees drawn up: the standing child with the eyes of the one that eats"""
    n='bm1' if k=='ebm' else 'gf1';f,o=head((n,0,0),[(590,236),(696,236),(696,318),(676,318),(668,306),(656,315),(640,311),(628,304),(612,318),(590,318)],*HD['bz' if k=='ebm' else 'gz'],(655,313),0);B=pl([(640,318),(641,400),(641,436),(641,474)],o);q=[(np.subtract(B[i+1],B[i])) for i in range(3)];sk=Skin(f,[(B[0],B[1]),(B[1],B[2]),(B[2],B[3])],4)
    t=R(84);d=lambda v,a:np.array([v[0]*np.cos(a)-v[1]*np.sin(a),v[0]*np.sin(a)+v[1]*np.cos(a)]);p=[np.array([0.,0.])]
    for v,a in zip(q,(t,t-R(46),t+R(18))):p.append(p[-1]+d(v,a))
    W,H=340,190;og=(-210,-110);z=sk.put([(p[0],p[1]),(p[1],p[2]),(p[2],p[3])],W,H,1.,og);return z
def lying(k):
    z=child_lies(k);y,x=np.where(z[...,3]>.4);M_=np.float32([[K[k],0,CW/2-(x.min()+x.max())/2*K[k]],[0,K[k],CH-14-y.max()*K[k]]]);c=cv2.warpAffine(cv2.GaussianBlur(z,(0,0),.42/K[k]),M_,(CW,CH))
    R_=cv2.getRotationMatrix2D((192.,210.),-9,1.);g=cv2.warpAffine(c,R_,(CW,CH));dy=CH-14-np.where(g[...,3].max(1)>.4)[0].max();R_[1,2]+=dy
    if 'L0' not in BT.J[k]:BT.J[k]['L0']=p=BT.J[k]['L'];BT.J[k]['L']=(p@R_[:,:2].T+R_[:,2]).astype(np.float32)
    return cv2.warpAffine(c,R_,(CW,CH)),y
def make(k):
    M={};P=k[1:] if k!='enq' else 'qw';n1,n2,n3=P+'1',P+'2',P+'3';child=k in('ebm','egf');noble=k in('enm','enw','enq')
    M['walk']=gait(k)
    if k in RUN:M['run']=gait(k,1)
    I=[1,2,3] if k=='epm' else [0,1,2,3,4] if k!='enq' else [0,2,3,4];bx=(150,150,235,235) if not child else (160,170,225,240)
    F=row(k,[(n1,0,i) for i in I],bx,k+'i');M['idle']=seq(F,[T4]*len(F),k+'i',[9,7,9,6,7][:len(F)],6)
    er=3 if child else 1 if P in('pm','pw') else 0;en=n1 if child else n2
    E=row(k,[(en,er,i) for i in range(5)],(150,150,235,235) if not child else (150,190,235,240),k+'e');M['eat']=seq(E,[T3,T2,T3,T2,T2] if child or noble else [T3,T3,T3,TW,TW],k+'e',[5,3,6,5,6],7)
    s=sit(k);b=box(s[0]);S=put(s[0],K[k],b[0]+b[2]*(.46 if not noble else .5));M['sit']=still(S,12,CH-14-b[3]*K[k],CH-50,1.3,5)
    if k in('epm','epw'):
        M['gather']=gather(k);M['work']=work(k);kn=M['gather'][0][0];f0=F[0];z=K[k] if k=='epm' else .395
        M['sitdown']=film(k,[(f0,'F',1,6,'~'),(kn,'N',1,5,''),(S,'S',1,0,'')],15)
        B=row(k,[(n3,0,i) for i in(1,2,3,4)],(90,170,200,240),k+'z',True,z);M['liedown']=film(k,[(f0,'F',1,6,'~'),(kn,'N',1,5,'')]+([(B[0],'B0',1,5,'')] if k=='epm' else [])+[(B[1],'B1',1,0,'')],13);M['sleep']=seq(B[1:] if k=='epw' else B[2:],[T4]*(3 if k=='epw' else 2),k+'y',[5]*(3 if k=='epw' else 2),3.2)
        y=seq([B[1],B[2]],[T3,N],k+'Y',[1,1],9,False)[0];l=M['liedown'];l[3]['o']=list(l[3]['o'])+[len(l[0])+i for i in range(4)];l[0].extend(y[1:])
        D=row(k,[(n3,1,i) for i in range(5)],(90,60,320,240),k+'d',True,z);y=seq([D[3],D[4]],[T3,N],k+'D',[1,1],9,False)[0]
        M['die']=film(k,[(D[0],'D0',3,5,'<'),(D[1],'D1',2,5,'<'),(D[2],'D2',1,5,'<'),(D[3],'D3',2,0,'')],15);l=M['die'];l[3]['o']=list(l[3]['o'])+[len(l[0])+i for i in(0,0,1,1,2,2,3)];l[0].extend(y[1:])
    elif noble:
        D=row(k,[(n2,1,i) for i in range(5)],(60,60,320,240),k+'d',True);f0=F[0];M['sitdown']=film(k,[(f0,'F',1,8,'~'),(S,'S',1,0,'')],13);y=seq([D[1],D[2]],[T3,N],k+'D',[1,1],9,False)[0]
        rest=[(D[3],'D3',1,5,' .4'),(D[4],'D4',1,0,'')] if k!='enw' else [(D[3],'D3',1,0,'')]
        M['liedown']=film(k,[(f0,'F',1,8,'~'),(S,'S',1,6,'')]+rest,12);a=film(k,[(D[0],'D0',3,7,'<'),(D[1],'D1',1,0,'')],13);b=film(k,[(D[2],'D2',2,6,'<')]+rest,13);n=len(a[0]);m=n+3
        M['die']=(a[0]+y[1:4]+b[0],CW/2,CH-14,dict(fps=13,once=1,film=1,o=a[3]['o']+[n-1,n,n+1,n+2]+[m+i for i in b[3]['o']]))
        last=D[4]
        if k=='enw':
            y=seq([D[3],D[4]],[T3,N],k+'E',[1,1],9,False)[0]
            for q in('liedown','die'):l=M[q];l[3]['o']=list(l[3]['o'])+[len(l[0])+i for i in range(4)];l[0].extend(y[1:])
        M['sleep']=still(last,14,170,CH-16,1.5,4.2,wide=.004,nod=0)
    else:
        c,y=lying(k);M['sleep']=still(c,12,CH-14-(y.max()-y.min())*K[k],CH-16,1.4,4.4,wide=.004,nod=0)
        M['sitdown']=film(k,[(F[0],'F',1,6,'~'),(S,'S',1,0,'')],14);M['liedown']=film(k,[(F[0],'F',1,6,'~'),(S,'S',1,6,''),(c,'L',1,0,'')],12);M['die']=film(k,[(F[0],'F',2,6,'~'),(S,'S',2,6,'<'),(c,'L',1,0,'')],11)
    return M
def crop(L,ax,ay,pad=2):
    a=np.max([f[...,3] for f in L],0)>.03;ys=np.where(a.any(1))[0];xs=np.where(a.any(0))[0];return max(0,ys[0]-pad),min(a.shape[0],ys[-1]+1+pad),max(0,xs[0]-pad),min(a.shape[1],xs[-1]+1+pad)
if __name__=='__main__':
    os.makedirs(D+'parts',exist_ok=True)
    for k in sys.argv[1:]:
        LAY.clear();MID.clear();C=[]
        for m in(0,1,2):MODE[0]=m;C.append(make(k));print(k,'pass',m,flush=True)
        out={}
        for q,(L,ax,ay,o) in C[0].items():
            y0,y1,x0,x1=crop(L,ax,ay);P=[f[y0:y1,x0:x1] for f in L];T=[]
            for i in range(len(L)):
                a=np.maximum(L[i][...,3],.02);v=np.zeros((*a.shape,7),np.float32)
                for t,(p,c) in CODE.items():v[...,t]=C[p+1][q][0][i][...,c]/a
                t=v.argmax(2).astype(np.uint8);t[(v.max(2)<.36)|(L[i][...,3]<.1)]=0;T.append(cv2.medianBlur(t,3)[y0:y1,x0:x1])
            out[q]=(P,T,ax-x0,ay-y0,o)
        pickle.dump(out,open(D+'parts/%s.pkl'%k,'wb'));print(k,{q:(len(v[0]),v[0][0].shape[:2]) for q,v in out.items()},flush=True)
        R_=[]
        for q,v in out.items():
            J=v[0][::max(1,len(v[0])//8)][:9];h=max(f.shape[0] for f in J);S_=[cv2.copyMakeBorder(f[...,:3]+(1-f[...,3:])*np.float32([.62,.74,.62]),h-f.shape[0],0,0,4,cv2.BORDER_CONSTANT) for f in J];R_.append(np.hstack(S_))
        w=max(r.shape[1] for r in R_);cv2.imwrite(D+'v/m_%s.jpg'%k,np.vstack([cv2.copyMakeBorder(r,0,4,0,w-r.shape[1],cv2.BORDER_CONSTANT) for r in R_])*255)
