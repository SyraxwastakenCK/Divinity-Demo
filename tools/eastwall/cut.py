"""The walls of the east, out of the player's three sheets (front.png, corner.png, rev.png) -> dist/assets_35.js, src/content/eastwalls_art.js
   EASTWALL=<dir of the sheets> python3 -I tools/eastwall/cut.py [look]
   Drawn by the player: the plain run, the corner, the roofed run, the run with a watch house, the gatehouse, each from outside and from inside. Made from them here:
     half, short   the plain run, with whole merlons taken out of its middle
     post          a tower that stands by itself: the bastion of the watch house, its face mirrored to the left, the house on top
     g0 .. g3      the gate of the outer side with its two leaves swinging inwards; the passage behind them is that of the sheet seen from inside"""
import os,sys,cv2,numpy as np,io,base64,json
from PIL import Image
D=os.environ['EASTWALL']+'/';R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');SC=.95
I={n:cv2.imread(D+n+'.png',-1) for n in('front','corner','rev')}
def piece(n,j):
    """the j-th of the four drawings of a sheet, premultiplied floats on the whole sheet"""
    im=I[n];a=im[...,3].copy();a[a<24]=0;a[:250]=0;a[1250:]=0;N,L,s,c=cv2.connectedComponentsWithStats((a>40).astype(np.uint8));big=sorted([i for i in range(1,N) if s[i,4]>150000],key=lambda i:c[i][0]);assert len(big)==4,(n,len(big))
    m=(L==big[j]);x,y,w,h=s[big[j],:4]
    for i in range(1,N):   # grass and dust beside it
        if i not in big and s[i,4]>=14:
            d=[max(s[b,0]-c[i][0],c[i][0]-s[b,0]-s[b,2],0) for b in big]
            if int(np.argmin(d))==j and d[j]<26:m|=L==i
    m=cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8));f=im.astype(np.float32)/255;f[...,3]=a/255.*m;f[...,:3]*=f[...,3:];return f
def poly(P,soft=0,shape=(1512,2688)):
    m=np.zeros(shape,np.uint8);cv2.fillPoly(m,[np.round(np.array(P,np.float32)*16).astype(np.int32)],255,cv2.LINE_AA,4);m=m.astype(np.float32)/255;return cv2.GaussianBlur(m,(0,0),soft) if soft else m
def over(a,b):return b+a*(1-b[...,3:])
def banners(f,B):
    """the letters on the cloth are no letters of any tongue: the cloth is plain"""
    for P in B:
        m=(poly(P)>.5)&(f[...,3]>.9);q=f[...,:3];lum=q.mean(2);c=np.median(q[m&(lum>.6)],axis=0);light=(m&(np.abs(q-c).max(2)<.16)).astype(np.uint8)
        light=cv2.morphologyEx(light,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8));cs,_=cv2.findContours(light,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);k=max(cs,key=cv2.contourArea);cl=np.zeros(m.shape,np.uint8);cv2.drawContours(cl,[k],-1,1,-1);cl=cv2.morphologyEx(cl,cv2.MORPH_CLOSE,np.ones((31,31),np.uint8))*m.astype(np.uint8);inn=cv2.erode(cl,np.ones((5,5),np.uint8));Q=np.array(P,float);inn|=((poly((Q-Q.mean(0))*.72+Q.mean(0))>.5)&(cv2.erode(m.astype(np.uint8),np.ones((5,5),np.uint8))>0)).astype(np.uint8)
        bad=cv2.dilate(((inn>0)&(np.abs(q-c).max(2)>.08)).astype(np.uint8),np.ones((5,5),np.uint8))*inn
        far=cv2.dilate((poly(P)>.5).astype(np.uint8),np.ones((25,25),np.uint8));src=cv2.erode(light*inn*(1-bad),np.ones((3,3),np.uint8));hole=far*(1-src)   # only cloth gives its colour
        g=cv2.inpaint((np.clip(q,0,1)*255).astype(np.uint8),hole,4,cv2.INPAINT_TELEA).astype(np.float32)/255;f[...,:3]=np.where(bad[...,None]>0,g,q)
    return f
OUT={};E=[];FT={};LM={}
def save(k,f,feet,lamps=(),blur=1):
    """cut to its edges, made smaller, its feet in widths of the picture"""
    a=f[...,3];ys,xs=np.nonzero(a>.06);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;q=f[y0:y1,x0:x1];w,h=round((x1-x0)*SC),round((y1-y0)*SC);g=cv2.resize(cv2.GaussianBlur(q,(0,0),.36/SC),(w,h),interpolation=cv2.INTER_AREA);b=np.where(g[...,3:]>.004,g[...,:3]/np.maximum(g[...,3:],.004),0).clip(0,1)
    im=Image.fromarray((np.dstack([b[...,::-1],g[...,3].clip(0,1)])*255+.5).astype(np.uint8),'RGBA');o=io.BytesIO();im.save(o,'WEBP',quality=86,alpha_quality=90,method=6);OUT['b_wall_be_'+k]='data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode();W=x1-x0
    E.append('wall_be_%s:{k:"b",w:%d,h:%d,ax:.5,ay:.98}'%(k,w,h));FT['wall_be_'+k]=[[round((p[0]-x0)/W,4),round((p[1]-y0)/W,4)] for p in feet]
    if lamps:LM['wall_be_'+k]=[[round((p[0]-x0)/W,3),round((p[1]-y0)/W,3)] for p in lamps]
    if len(sys.argv)>1:
        t=np.array([158,184,140],np.float32)*(1-g[...,3:])+g[...,:3]*255;t=t.clip(0,255).astype(np.uint8).copy()
        for p in feet:cv2.circle(t,(int((p[0]-x0)*SC),int((p[1]-y0)*SC)),4,(0,0,255),-1)
        for p in lamps:cv2.circle(t,(int((p[0]-x0)*SC),int((p[1]-y0)*SC)),4,(0,255,255),1)
        cv2.imwrite(D+'../out/p_'+k+'.png',t)
    print(k,w,h,len(o.getvalue())//1024,'KB')
# ---------- the plain run and its shorter ones
S=piece('front',0);FL,FR=(214,1171),(630,936);save('straight',S,[FL,FR])
per=None;best=9e9
for dx in range(47,61):
    for dy in range(-37,-23):
        A=S[700:1150,300:520];B=S[700+dy:1150+dy,300+dx:520+dx];d=float(np.abs(A-B).mean())
        if d<best:best=d;per=(dx,dy)
print('one merlon',per,round(best,4))
for k,n in(('half',5),('short',6)):
    dx,dy=round(per[0]*n*1.),round(per[1]*n*1.);M=np.float32([[1,0,-dx],[0,1,-dy]]);B=cv2.warpAffine(S,M,(S.shape[1],S.shape[0]));cut=FL[0]+ (FR[0]-FL[0]-dx)*.55
    # the seam follows the slant of the end: upright
    X=np.arange(S.shape[1],dtype=np.float32)[None,:];w=np.clip((X-cut)/5+.5,0,1)[...,None];w=np.broadcast_to(w,S.shape[:2]+(1,));save(k,S*(1-w)+B*w,[FL,(FR[0]-dx,FR[1]-dy)])
# ---------- the corner from inside (with the ladder)
save('corner',piece('rev',0),[(214,1171),(340,1103),(471,1171)])
# ---------- the roofed run, from both sides
BN=[[(696,697),(733,686),(740,790),(715,815),(697,800)],[(1146,474),(1180,458),(1180,560),(1152,575)]]
save('roof',banners(piece('front',1),BN),[(829,1173),(1276,921)]);save('roofb',banners(piece('rev',1),BN),[(829,1173),(1276,921)])
# ---------- the run with the watch house, from both sides
T=piece('front',2);LT=[(1488,580),(1626,645),(1774,573),(1474,745)];save('tower',T,[(1473,1191),(1918,938)],LT);save('towerb',piece('rev',2),[(1473,1191),(1918,938)],[(1488,580),(1626,645),(1774,573),(1776,702)])
# ---------- a tower by itself
z=lambda L:[(1300+x/1.3,400+y/1.3) for x,y in L]
face=z([(420,612),(436,592),(478,582),(500,592),(500,612),(508,609),(508,562),(545,541),(570,551),(572,577),(582,571),(582,512),(622,491),(650,505),(650,575),(656,590),(664,765),(679,772),(679,836),(455,962),(452,890),(447,690),(444,668),(420,640)])
merl=z([(420,612),(436,592),(478,582),(500,592),(500,612),(508,609),(508,562),(545,541),(570,551),(572,577),(582,571),(582,512),(622,491),(650,505),(650,575),(445,690),(420,640)])
house=z([(205,0),(655,0),(655,258),(624,280),(604,282),(597,292),(597,346),(606,349),(606,362),(572,392),(590,548),(565,556),(505,585),(500,600),(420,605),(386,574),(330,592),(266,574),(284,392),(249,362),(253,290),(205,290)])
cx=1300+452/1.3;H_,W_=T.shape[:2];mir=lambda f:cv2.warpAffine(f,np.float32([[-1,0,2*cx],[0,1,0]]),(W_,H_));mv=lambda f,d:cv2.warpAffine(f,np.float32([[1,0,d[0]],[0,1,d[1]]]),(W_,H_))
Fc=mv(T*poly(face)[...,None],(-2.4,0));Mr=T*poly(merl)[...,None];dark=np.array([.90,.90,.90,1],np.float32);Fl=mir(Fc)*dark;v=(198/1.3,-98/1.3)
fl=poly([(cx,400+650/1.3),(cx+v[0],400+552/1.3),(cx,400+454/1.3),(cx-v[0],400+552/1.3)])[...,None];yy,xx=np.mgrid[0:H_,0:W_].astype(np.float32);half=np.clip(xx-cx+1,0,1)[...,None];Fl=Fl*np.clip(cx+1-xx,0,1)[...,None];Fc=Fc*half;side=(np.abs(xx-cx)<193/1.3)[...,None].astype(np.float32);ln=((xx*.5+yy)%11<1.3).astype(np.float32);deck=np.dstack([np.full((H_,W_),b,np.float32)*(1-.3*ln) for b in(.235,.345,.455)]+[np.ones((H_,W_),np.float32)])*fl
P=np.zeros_like(T);P=over(P,deck);P=over(P,mv(Mr*np.array([.86,.86,.86,1],np.float32),(-v[0],v[1]))*side);P=over(P,mv(mir(Mr)*np.array([.8,.8,.8,1],np.float32),v)*side);P=over(P,T*poly(house)[...,None]);P=over(P,Fl);P=over(P,Fc)
b=(1300+455/1.3,400+962/1.3);rt=(1300+679/1.3,400+836/1.3);save('post',P,[(2*cx-rt[0],rt[1]),(cx,b[1]),rt],LT[:3])
# ---------- the gatehouse: from inside one picture is enough, the leaves are on the far side of the passage
G=piece('front',3);B=piece('rev',3);LG=[(2138,563),(2292,632),(2466,552)];GF=[(2129,1214),(2617,945)];save('gb',B,GF,LG)
hole=[(2371,1004),(2439.5,967),(2439.5,1077),(2405,1095),(2382,1101)];hm=poly(hole)[...,None]
ins=cv2.warpAffine(B,np.float32([[1,0,-35],[0,1,-8]]),(W_,H_));sh=np.clip((yy-960)/150,0,1)[...,None];ins=ins*np.concatenate([np.repeat(.50+.22*sh,3,2),np.ones_like(sh)],2);gnd=np.zeros_like(ins);gnd[...,3]=.42;ins=over(gnd,ins)
lq=np.float32([(2371,1004),(2404,986),(2404,1094),(2382,1101)]);rq=np.float32([(2404,986),(2439.5,967),(2439.5,1077),(2404,1094)]);Lw=33.;
def leaf(src,q0,hinge,th,left):
    """hinge: top and bottom of its post; the free edge swings inwards (up and to the left as we look)"""
    c,s=np.cos(th),np.sin(th);al=(Lw,-.55*Lw) if left else (-35.5,.53*35.5);inn=(-34.,-.55*34);d=(al[0]*c+inn[0]*s,al[1]*c+inn[1]*s);t,bm=hinge;ft=(t[0]+d[0],t[1]+d[1]);fb=(bm[0]+d[0],bm[1]+d[1])
    q1=np.float32([t,ft,fb,bm]) if left else np.float32([ft,t,bm,fb]);Mx=cv2.getPerspectiveTransform(q0,q1);g=cv2.warpPerspective(src*poly(q0.tolist())[...,None],Mx,(W_,H_),flags=cv2.INTER_LINEAR);return g*np.array([1-.34*s]*3+[1],np.float32)
save('g0',G,GF,LG)
for i,th in((1,32),(2,62),(3,90)):
    th=np.radians(th);q=ins.copy()
    if i<2:q=over(q,leaf(G,lq,((2371,1004),(2382,1101)),th,True))
    q=over(q,leaf(G,rq,((2439.5,967),(2439.5,1077)),th,False));save('g%d'%i,G*(1-hm)+q*hm,GF,LG)
open(R+'/dist/assets_35.js','w').write('window.TREE_ASSETS=Object.assign(window.TREE_ASSETS||{},'+json.dumps(OUT,separators=(',',':'))+');\n')
open(R+'/src/content/eastwalls_art.js','w').write("""/* ---- src/content/eastwalls_art.js ---- */
/* Written by tools/eastwall/cut.py from the three sheets of the player of this world: the walls of the medieval east (dist/assets_35.js).
   EASTWALL_FEET: where the foot of each piece stands, in widths of its picture (as GREAT_FEET); EASTWALL_LAMPS: its paper lanterns, likewise. */
Object.assign(CIV_SPRITES,{"""+',\n '.join(E)+"""});
const EASTWALL_FEET="""+json.dumps(FT,separators=(',',':'))+""";
const EASTWALL_LAMPS="""+json.dumps(LM,separators=(',',':'))+""";
;
""");print(len(OUT),os.path.getsize(R+'/dist/assets_35.js'))
