"""The five great siege engines, each taken apart into what stands still and what moves.
   python3 -I tools/fortart/engines.py <work>  ->  <work>/engines.pkl = (assets, numbers)"""
import sys,pickle,io,base64,json,math,numpy as np,cv2
from PIL import Image,ImageDraw
from scipy import ndimage as nd
M=sys.argv[1];A=np.array(Image.open(M+'/s01.png'))
BOX=dict(trebuchet=(193,132,781,756),ram=(1045,204,1694,754),tower=(1965,78,2469,758),ballista=(198,920,831,1369),catapult=(1048,907,1680,1368))
Z=dict(trebuchet=(1,0,0),catapult=(1,0,0),ram=(1.5,1030,190),tower=(1.6,1950,60),ballista=(1.6,180,900))
class E:
    def __init__(s,k):
        s.k=k;b=BOX[k];p=10;s.x0,s.y0=max(0,b[0]-p),max(0,b[1]-p);c=A[s.y0:b[3]+p,s.x0:b[2]+p].copy();L,n=nd.label(c[...,3]>30)
        z=np.bincount(L.ravel());z[0]=0;m=nd.binary_dilation(np.isin(L,np.where(z>400)[0]),iterations=2)
        if k=='tower':m[:max(0,0)]=0
        c[~m]=0;s.im=c;s.h,s.w=c.shape[:2];s.parts={};s.num={}
    def P(s,x,y):z=Z[s.k];return x/z[0]+z[1]-s.x0,y/z[0]+z[2]-s.y0
    def pt(s,x,y):return[round(v,1) for v in s.P(x,y)]
    def poly(s,*Q):
        k=3;im=Image.new('L',(s.w*k,s.h*k));d=ImageDraw.Draw(im)
        for q in Q:d.polygon([(a*k,b*k) for a,b in (s.P(*p) for p in q)],fill=255)
        return np.array(im.resize((s.w,s.h),Image.LANCZOS)).astype(np.float32)/255
    def cut(s,m,im=None):o=(s.im if im is None else im).copy();o[...,3]=(o[...,3]*m).astype(np.uint8);return o
    def add(s,n,im,at=(0,0)):
        im=im.copy();m=im[...,3]>40;c=nd.binary_dilation(nd.binary_opening(m,np.ones((3,3))),iterations=4)&(im[...,3]>0);L,q=nd.label(c);z=np.bincount(L.ravel());z[0]=0;im[~np.isin(L,np.where(z>220)[0])]=0;im[L==0]=0
        ys,xs=np.where(im[...,3]>6);a,b,c,d=xs.min(),xs.max()+1,ys.min(),ys.max()+1;s.parts[n]=(im[c:d,a:b],int(a),int(c))
    def arm(s,n,im,P,Q,H,over,fill):
        """an arm laid flat: its axis from P to Q runs to the right; H half height, over: how far it reaches past P and Q"""
        (px,py),(qx,qy)=s.P(*P),s.P(*Q);l=math.hypot(qx-px,qy-py);c,q=(qx-px)/l,(qy-py)/l;W=int(l+over[0]+over[1]);yy,xx=np.mgrid[0:2*H,0:W].astype(np.float32);u=xx-over[0];v=yy-H
        pm=im.astype(np.float32);pm[...,:3]*=pm[...,3:]/255;o=cv2.remap(pm,(px+u*c-v*q).astype(np.float32),(py+u*q+v*c).astype(np.float32),cv2.INTER_CUBIC,borderValue=0)
        if fill:o[:H-13,:int(l*.68+over[0])]=0;o[H+17:,:int(l*.68+over[0])]=0
        if fill:   # what the frame hid of it: the grain carried on from the part that is seen
            a,b=[int(x*l+over[0]) for x in fill]
            for x in range(0,a):t=(a-x)%(2*(b-a));t=t if t<b-a else 2*(b-a)-t-1;o[:,x]=o[:,a+t]
        o=o.clip(0,255);al=np.maximum(o[...,3:],1);o[...,:3]=(o[...,:3]*255/al).clip(0,255);s.parts[n]=(o.astype(np.uint8),over[0],H);s.num[n]=round(l,1)
    def wheel(s,i,c,R,sl):
        r=R/Z[s.k][0];cx,cy=s.P(*c);n=int(r*1.15);yy,xx=np.mgrid[-1:1:complex(0,2*n),-1:1:complex(0,2*n)];o=cv2.remap(s.im,(cx+xx*r*.727).astype(np.float32),(cy+yy*r+xx*r*.308*sl).astype(np.float32),cv2.INTER_CUBIC)
        a=np.clip((.955-np.hypot(xx,yy))*n,0,1);o[...,3]=(a*255).astype(np.uint8);s.parts[f'w{i}']=(o,n,n);s.num.setdefault('wh',[]).append([round(cx,1),round(cy,1),round(r,1),sl])
def comp(lo,hi):
    a=hi[...,3:].astype(np.float32)/255;b=lo[...,3:].astype(np.float32)/255;o=a+b*(1-a);c=(hi[...,:3]*a+lo[...,:3]*b*(1-a))/np.maximum(o,1e-4);return np.dstack([c,o*255]).clip(0,255).astype(np.uint8)
def shift(im,dx,dy,k=1):o=np.zeros_like(im);h,w=im.shape[:2];o[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=im[max(0,-dy):h+min(0,-dy),max(0,-dx):w+min(0,-dx)];o[...,:3]=(o[...,:3]*k).astype(np.uint8);return o
def heal(im,m,r=5):
    x=im.copy();a=x[...,3]>40;src=x[...,:3].copy();mm=((m>.02)|~a).astype(np.uint8);near=nd.binary_dilation(m>.02,iterations=2);z=cv2.inpaint(src,(mm&nd.binary_dilation(near,iterations=8)).astype(np.uint8),r,cv2.INPAINT_TELEA);x[near,:3]=z[near];x[near,3]=255;return x
OUT={}
# ---- the trebuchet (it throws to the right: the long arm lies on the side of the windlass)
e=E('trebuchet');ARM=[(206,130),(236,126),(275,150),(370,193),(440,234),(495,247),(514,260),(536,264),(568,283),(570,290),(622,308),(697,348),(697,378),(672,394),(600,363),(562,336),(530,342),(506,332),(506,304),(492,303),(480,294),(462,292),(438,278),(350,232),(270,192),(232,164),(206,152)]
CW=[(626,342),(652,344),(654,388),(672,393),(694,378),(706,393),(740,415),(757,458),(755,507),(738,522),(690,540),(632,549),(613,541),(567,498),(573,455),(588,412),(620,398)];CW2=[(666,324),(694,328),(694,350),(668,341)]
SL=[(224,158),(238,158),(242,205),(271,350),(268,397),(236,399),(210,397),(190,372),(190,338),(205,318),(220,205)]
RO=[(252,172),(360,226),(462,290),(461,302),(366,292),(366,404),(358,450),(342,452),(320,464),(298,468),(288,464),(326,300),(320,285),(252,185)]
arm,cw,sl,ro=e.poly(ARM),e.poly(CW,CW2),e.poly(SL),e.poly(RO);arm0=arm*(1-cw)
NEAR=[[(459,298),(482,290),(511,300),(511,642),(459,642)],[(488,372),(511,364),(616,690),(576,692)]]
st=e.cut((1-arm)*(1-cw)*(1-sl)*(1-ro));hole=np.clip(nd.binary_dilation(arm+cw>.3,iterations=3).astype(np.float32),0,1)
far=shift(e.cut(e.poly(*NEAR)),108,-50,.8);far[...,3]=(far[...,3]*hole).astype(np.uint8);e.add('body',comp(far,st))
e.add('front',e.cut(e.poly(*NEAR,[(452,352),(476,378),(396,602),(356,588)],[(456,400),(484,402),(408,690),(374,682)])*(1-arm)))
im=heal(e.im,e.poly([(624,340),(656,342),(656,384),(624,372)],[(660,322),(696,326),(696,352),(664,344)]));e.arm('arm',e.cut(np.clip(arm,0,1),im),(535,303),(214,144),46,(178,16),None)
e.add('cw',e.cut(e.poly(CW)));s0=e.cut(sl);e.add('sling',s0);t=s0.copy();yy,xx=np.mgrid[0:e.h,0:e.w];cx,cy=e.P(231,349);b=e.im[...,:3].astype(int);t[(np.hypot(xx-cx,(yy-cy)*1.05)<35)&(b.max(2)-b.min(2)<34),3]=0;e.add('sling0',t)
e.num.update(o=e.pt(485,622),s=196,piv=e.pt(535,303),hin=e.pt(640,356),st=e.pt(231,158),win=[e.pt(300,474),e.pt(350,458)],face=1);OUT['trebuchet']=e
# ---- the catapult (it throws to the left)
e=E('catapult');AR=[(1380,1096),(1484,1008),(1512,984),(1505,966),(1512,936),(1548,908),(1590,903),(1624,924),(1625,962),(1602,1008),(1558,1028),(1532,1016),(1513,1044),(1500,1048),(1404,1124)]
ar=e.poly(AR);rp=e.poly([(1508,1036),(1518,1036),(1545,1112),(1533,1116)]);st=e.cut((1-ar)*(1-rp));H=e.poly([(1384,1100),(1420,1062),(1470,1068),(1492,1084),(1480,1112),(1400,1118)]);e.add('body',st)
e.add('front',e.cut(e.poly([(1164,984),(1200,966),(1226,980),(1398,1036),(1398,1092),(1336,1102),(1296,1068),(1190,1030)],[(1334,1036),(1396,1036),(1396,1252),(1334,1252)],[(1326,1092),(1372,1100),(1290,1296),(1240,1276)],[(1384,1084),(1404,1086),(1494,1202),(1430,1230),(1384,1150)],[(1270,1230),(1330,1236),(1600,1112),(1640,1270),(1280,1375)])*(1-ar)))
e.arm('arm',e.cut(ar),(1300,1168),(1566,962),78,(10,74),(.42,.62));z=e.parts['arm'];q=z[0].copy();hh,ww=q.shape[:2];yy,xx=np.mgrid[0:hh,0:ww];l=e.num['arm'];d=np.hypot((xx-10-l+4)/44,(yy-78+2)/40);g=(1-np.clip((d-.9)*8,0,1))[...,None]*(q[...,3:]>200);col=np.dstack([58+22*(yy/hh),60+20*(yy/hh),66+20*(yy/hh)]);q[...,:3]=(q[...,:3]*(1-g)+col*g).astype(np.uint8);e.parts['arm0']=(q,z[1],z[2]);e.num['arm0']=l
e.wheel(0,(1340,1309),53.5,-1);e.wheel(1,(1587,1203),50,-1);e.num.update(o=e.pt(1350,1245),s=292,piv=e.pt(1300,1168),win=[e.pt(1540,1118)],face=-1);OUT['catapult']=e
# ---- the covered ram
e=E('ram');LOG=[(95,592),(125,581),(152,598),(188,592),(212,600),(222,572),(262,564),(290,560),(380,532),(440,512),(540,470),(690,408),(760,392),(818,362),(850,364),(870,392),(870,440),(846,470),(800,484),(750,502),(560,567),(435,610),(380,627),(302,652),(292,664),(245,688),(212,694),(190,682),(172,738),(150,747),(122,740),(108,690),(92,640)]
OC=[[(378,440),(438,440),(438,770),(378,770)],[(552,420),(612,400),(612,680),(552,690)],[(742,340),(800,320),(800,610),(742,620)],[(520,440),(585,440),(585,505),(560,500)],[(700,365),(760,380),(765,440),(745,430)],[(655,400),(685,402),(662,560),(648,560)]]
HID=[(380,380),(395,470),(460,470),(500,488),(552,440),(600,400),(690,402),(760,350),(850,300),(850,200),(380,200)]
lg,oc=e.poly(LOG),e.poly(*OC,HID);vis=lg*(1-oc);lim=e.im.copy()
S1=np.array([1,-.36]);bad=(lg>.3)&(oc>.02);yy,xx=np.where(bad);col=e.im[...,:3].copy()
for y,x in zip(yy,xx):
    for r in range(6,150,3):
        for sg in(1,-1):
            X,Y=int(x+sg*r),int(y-sg*r*.36)
            if 0<=X<e.w and 0<=Y<e.h and vis[Y,X]>.95 and e.im[Y,X,3]>240:lim[y,x,:3]=col[Y,X];lim[y,x,3]=255;break
        else:continue
        break
log=e.cut(lg,lim);e.add('log',log);st=e.cut(1-vis)
yy,xx=np.mgrid[0:e.h,0:e.w];X,Y=(xx+e.x0-1030)*1.5,(yy+e.y0-190)*1.5;c0=683+(X-300)*.42;bd=(X>88)&(X<306)&(Y>c0-1)&(Y<c0+42)&(st[...,3]<200)
for y,x in zip(*np.where(bd)):
    t=(306-X[y,x])/1.5;t=t%44;t=22-abs(t-22);a,b_=int(x+(306-X[y,x])/1.5+2+t),int(y+((306-X[y,x])/1.5+2+t)*.42)
    if 0<=a<e.w and 0<=b_<e.h and e.im[b_,a,3]>200:st[y,x]=e.im[b_,a]
e.add('body',st);e.add('front',e.cut(np.maximum(oc,e.poly([(380,640),(980,500),(985,690),(300,860)]))*(1-vis)))
# seen from behind: a plain end near us, the iron head at the far end
b=log.copy();b[:,:int(e.P(240,0)[0])]=0;o=Image.fromarray(b);d=ImageDraw.Draw(o);cx,cy=e.P(240,628);rx,ry=25,39
d.ellipse((cx-rx-2,cy-ry-2,cx+rx+2,cy+ry+2),fill=(28,18,11,255))
for i,c in enumerate([(150,108,68),(168,124,80),(146,103,64),(172,128,84),(140,98,60)]):f=1-i*.2;d.ellipse((cx-rx*f,cy-ry*f,cx+rx*f,cy+ry*f),fill=c+(255,),outline=(92,60,34,255))
b=np.array(o);X=int(e.P(808,0)[0]);yy,xx=np.mgrid[0:e.h,0:e.w];mm=(xx>X)&(b[...,3]>0);g=b[...,:3].mean(2);b[mm,:3]=np.dstack([g*.95+22,g*1+24,g*1.05+30])[mm].clip(0,255);e.add('logb',b)
e.wheel(0,(503,768),68,-1);e.wheel(1,(929,594),65,-1);e.num.update(o=e.pt(500,665),s=232,ax=[.727,-.308],face=-1);OUT['ram']=e
# ---- the siege tower
e=E('tower');e.im[:int(e.P(0,54)[1]),:int(e.P(300,0)[0])]=0;BR=[(20,596),(195,510),(212,526),(400,598),(400,612),(246,668),(215,690),(180,692),(44,638),(20,616)];C1,C2=[(206,358),(224,364),(78,606),(52,598)],[(386,402),(404,412),(248,668),(222,658)]
FL=[(622,56),(712,56),(840,80),(840,175),(690,175),(622,152)];br,c1,c2,fl=e.poly(BR),e.poly(C1),e.poly(C2),e.poly(FL);yy,xx=np.mgrid[0:e.h,0:e.w];L=int(e.P(200,0)[0]);inn=(xx>L)
base=e.cut(1-fl);cm=np.clip(c1+c2,0,1);x=base.copy();x[((cm>.02)|(br>.02))&~inn,3]=0
q=shift(base,0,-72);mb=(nd.binary_dilation(br>.02,iterations=2)&inn);x[mb]=q[mb];x=heal(x,cm*inn*(br<.02),4);e.add('body',x)
o=e.im;(ha,hb,oa)=((205,520),(398,600),(24,598));hx=np.float32([e.P(30,598),e.P(200,524),e.P(388,596),e.P(214,664)]);W_,H_=150,130   # rectified: across = hinge edge, down = away from the tower
T=cv2.getPerspectiveTransform(np.float32([[0,H_],[0,0],[W_,0],[W_,H_]]),hx);z=cv2.warpPerspective(e.im,T,(W_,H_),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
mc=cv2.warpPerspective((cm*255).astype(np.uint8),T,(W_,H_),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP);z[...,:3]=cv2.inpaint(z[...,:3].copy(),nd.binary_dilation(mc>10,iterations=2).astype(np.uint8),5,cv2.INPAINT_TELEA);z[...,3]=255
for a in(z[:3],z[-4:],z[:,:3],z[:,-3:]):a[...,:3]=(28,18,11)
e.parts['bridge']=(z,0,0)
# from behind: the side with the hides on both faces, and the ladder on the near one
mx=int(e.P(415,0)[0]);r=base.copy();fx=2*mx-xx;ok=(fx>=0)&(fx<e.w);mir=np.zeros_like(r);mir[ok]=base[yy[ok],fx[ok]];X,Y=(xx+e.x0-1950)*1.6,(yy+e.y0-60)*1.6;line=350+(X-190)*.357+12
use=(X<404)&(Y>line)&~((X>278)&(Y>940));r[use]=mir[use];lad=(X>643+(Y-335)*.085)&(Y>335)&(Y<(850+np.abs(X-712)*.25));r[lad,3]=0;r[(X<404)&(Y<=line)&(X<188),3]=0;e.add('back',r)
f=e.cut(fl);g=f[...,:3].astype(np.float32).max(2);g=(g/140*225).clip(0,255);f[...,:3]=g[...,None].repeat(3,2).astype(np.uint8);e.add('flag',f)
e.wheel(0,(484,1030),75,-1);e.wheel(1,(716,932),72,-1)
e.num.update(o=e.pt(430,950),s=186,ha=e.pt(203,518),hb=e.pt(396,596),out=[round((24-203)/1.6,1),round((600-518)/1.6,1)],ca=e.pt(212,362),cb=e.pt(394,408),fa=e.pt(425,440),fb=e.pt(640,512),face=-1);OUT['tower']=e
# ---- the ballista (it shoots to the right)
e=E('ballista');BO=[(722,224),(850,243),(908,226),(1046,286),(896,304),(886,276),(722,252)];S1_,S2_=[(388,134),(768,48),(772,62),(396,152)],[(298,174),(320,178),(257,346),(236,341)]
bo,ss=e.poly(BO),e.poly(S1_,S2_);yy,xx=np.mgrid[0:e.h,0:e.w];X,Y=(xx+e.x0-180)*1.6,(yy+e.y0-900)*1.6;st=heal(e.im,ss*((X>262)&(X<330)&(Y>164)&(Y<236)),3);st=heal(st,bo*(X<842),4);out=np.maximum(bo*(X>=842),ss*~((X>262)&(X<330)&(Y>164)&(Y<236)));st[nd.binary_dilation(out>.02,iterations=2),3]=0;e.add('body',st);e.add('bolt',e.cut(bo));e.wheel(0,(155,524),84,1);e.wheel(1,(466,652),88,1)
e.num.update(o=e.pt(485,560),s=318,s1=e.pt(770,58),s2=e.pt(246,344),nk=e.pt(345,160),fw=e.pt(618,205),mz=e.pt(1040,286),face=1);OUT['ballista']=e
AS={};N={}
for k,e in OUT.items():
    x=y=h=0;W=1000;R={};L=sorted(e.parts.items(),key=lambda q:-q[1][0].shape[0])
    for n,(im,ax,ay) in L:
        if x+im.shape[1]+3>W:x=0;y+=h+3;h=0
        R[n]=[x,y,im.shape[1],im.shape[0],ax,ay];x+=im.shape[1]+3;h=max(h,im.shape[0])
    a=np.zeros((y+h,max(r[0]+r[2] for r in R.values()),4),np.uint8)
    for n,(im,ax,ay) in L:r=R[n];a[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]=im
    im=Image.fromarray(a);b=io.BytesIO();im.save(b,'WEBP',quality=86,alpha_quality=90,method=6);AS['siege_'+k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    o=Image.new('RGB',im.size,(205,225,210));o.paste(im,(0,0),im);o.save(f'{M}/at_{k}.png');N[k]=dict(w=e.w,h=e.h,p=R,**e.num)
pickle.dump((AS,N),open(M+'/engines.pkl','wb'));print({k:(len(v)//1024) for k,v in AS.items()});print(json.dumps(N)[:900])
