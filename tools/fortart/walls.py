"""The high and wide walls (sandstone with red flags, grey stone with blue flags) and the five great siege engines.
   python3 -I tools/fortart/walls.py <work folder with s01.png s02.png s03.png>  ->  <work>/wall.pkl"""
import sys,pickle,io,base64,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
M=sys.argv[1];K=2688/2576;Y2=740
top=lambda *p:[(x*K,y*K) for x,y in p];bot=lambda *p:[(x*K,Y2+y*K) for x,y in p]
BOX=dict(straight=(134,207,792,711),gate=(984,183,1676,720),corner=(1883,194,2551,721),stairs=(134,883,790,1363),bastion=(1002,891,1683,1371),arch=(1871,875,2541,1367))
FEET=dict(straight=top((202,681),(757,452)),gate=top((1017,682),(1604,457)),corner=top((1804,517),(2123,690),(2443,517)),stairs=bot((200,597),(756,372)),bastion=bot((1035,604),(1612,380)),arch=bot((1868,600),(2433,367)))
OUT={}
def comp(A,b):
    p=6;x0,y0,x1,y1=max(0,b[0]-p),max(0,b[1]-p),b[2]+p,b[3]+p;c=A[y0:y1,x0:x1].copy();L,n=nd.label(c[...,3]>30);z=np.bincount(L.ravel());z[0]=0;m=nd.binary_dilation(L==z.argmax(),iterations=2);c[~m]=0;return c,x0,y0
def put(name,c,x0,y0,feet):
    ys,xs=np.where(c[...,3]>8);a,b,d,e=xs.min(),xs.max()+1,ys.min(),ys.max()+1;c=c[d:e,a:b];w=c.shape[1];OUT[name]=(Image.fromarray(c),[[round((x-x0-a)/w,4),round((y-y0-d)/w,4)] for x,y in feet])
def poly(shape,P,k=3):
    im=Image.new('L',(shape[1]*k,shape[0]*k));ImageDraw.Draw(im).polygon([(x*k,y*k) for x,y in P],fill=255);return np.array(im.resize((shape[1],shape[0]),Image.LANCZOS)).astype(np.float32)/255
def blend(c,rgb,m,al=None):
    o=c.astype(np.float32);m=m[...,None];o[...,:3]=o[...,:3]*(1-m)+rgb*m
    if al is not None:o[...,3]=np.maximum(o[...,3],al*255*m[...,0])
    return o.clip(0,255).astype(np.uint8)
def gate(c,x0,y0,t):
    """the great gate, its two leaves t open: they swing inwards, and behind them lies the passage"""
    if t<=0:return c
    h,w=c.shape[:2];q=lambda P:[(x-x0,y-y0) for x,y in P];D=[(1321,609.5),(1321,530),(1394,501),(1394,583)];m=poly(c.shape,q(D));yy,xx=np.mgrid[0:h,0:w].astype(np.float32);X,Y=xx+x0,yy+y0
    k=np.clip((Y-500)/110,0,1)[...,None];sh=np.stack([26+34*k[...,0],19+24*k[...,0],14+17*k[...,0]],-1)
    fl=poly(c.shape,q([(1321,609.5),(1394,583),(1348,559),(1275,585)]))[...,None];pave=c[min(h-1,int(612-y0)),int(1358-x0),:3].astype(np.float32);sh=sh*(1-fl)+(pave*.5)*fl
    lit=poly(c.shape,q([(1330,586),(1352,578),(1352,540),(1341,533),(1330,545)]))[...,None];sh=sh*(1-lit*.55)+np.float32([178,160,120])*lit*.55   # daylight at the far end
    src=c[...,:3].astype(np.float32);import math
    th=t*math.pi/2*.94;dep=(-34,-19.)
    for hx,hy,dx,dy in((1394,583,-37,13.4),(1321,609.5,37,-13.4)):   # a leaf: its strip of the picture laid on the turned plane
        ex,ey=dx*math.cos(th)+dep[0]*math.sin(th),dy*math.cos(th)+dep[1]*math.sin(th)
        if abs(ex)<1:continue
        u=(X-hx)/ex;v=Y-(hy+ey*u);ok=((u>=0)&(u<=1)&(v<=0)&(v>-108)).astype(np.float32);sx=hx+dx*u-x0;sy=np.maximum(hy+dy*u+np.maximum(v,-72),0)-y0
        z=np.stack([nd.map_coordinates(src[...,i],[sy,sx],order=1,mode='nearest') for i in range(3)],-1)*(1-.45*math.sin(th));sh=sh*(1-ok[...,None])+z*ok[...,None]
    grid=((Y<531-(X-1321)*.40)).astype(np.float32);m=m*(1-grid);return blend(c,sh,m)
def arch(c,x0,y0,d):
    """the arched gate: its grating let down (d=1), half way, or drawn up as it was painted (d=0)"""
    if d<=0:return c
    T=[(2188,1183),(2198,1180),(2209,1176),(2220,1171),(2233,1166),(2248,1159),(2261,1153),(2272,1148)];k=4;h,w=c.shape[:2];im=Image.new('RGBA',(w*k,h*k),(0,0,0,0));g=ImageDraw.Draw(im);P=lambda x,y:((x-x0)*k,(y-y0)*k);gr=lambda x:1262-.426*(x-2181)
    for col,wd in(((24,17,12,255),6.2),((112,88,68,255),4.)):
        for x,y in T:
            e=y+(gr(x)-y)*d;g.line([P(x,y-9),P(x,e-3)],fill=col,width=int(wd*k));g.polygon([P(x-wd/2,e-4),P(x+wd/2,e-4),P(x,e+(1 if wd<5 else 3))],fill=col)
        for j in range(1,6):
            o=20*j-10
            if o>(1183+0)*0+(gr(2230)-1167)*d-8:break
            a,b=(2183,1176+o),(2278,1176+o-.41*95);g.line([P(*a),P(*b)],fill=col,width=int((wd-1.2)*k))
    im=np.array(im.resize((w,h),Image.LANCZOS)).astype(np.float32);m=im[...,3]/255;fr=c[...,3].astype(np.float32)/255
    yy,xx=np.mgrid[0:h,0:w];X=xx+x0;keep=(X>2181.5)&(X<2300);m=m*keep;o=c.astype(np.float32);o[...,:3]=np.where(m[...,None]>0,o[...,:3]*(1-m[...,None])*(fr[...,None]>.02)+im[...,:3]*np.maximum(m[...,None],(fr[...,None]<=.02)*1.),o[...,:3]);o[...,3]=np.maximum(o[...,3],m*255);return o.clip(0,255).astype(np.uint8)
TW=top((1996,281),(2024,268),(2100,236),(2118,232),(2118,170),(2190,170),(2190,226),(2140,234),(2160,240),(2250,282),(2251,318),(2243,345),(2243,484),(2250,492),(2250,556),(2258,573),(2268,621),(2123,692),(2060,692),(2000,668),(1980,624),(1994,572),(2000,556),(2001,488),(2009,482),(2009,352),(1997,318))
for s,f in(('bs','s02'),('bg','s03')):
    A=np.array(Image.open(f'{M}/{f}.png'))
    for n,b in BOX.items():
        c,x0,y0=comp(A,b);F=FEET[n]
        if n=='gate':
            for i,t in enumerate((0,.3,.6,1)):put(f'wall_{s}_g{i}',gate(c,x0,y0,t),x0,y0,F)
        elif n=='arch':
            for i,d in enumerate((1,.5,0)):put(f'wall_{s}_a{i}',arch(c,x0,y0,d),x0,y0,F)
        else:put(f'wall_{s}_{n}',c,x0,y0,F)
        if n=='straight':   # a turret with its flag: the first two cells of the run
            h=c.copy();e=(410*K);h[:,int(e-x0):]=0;put(f'wall_{s}_half',h,x0,y0,[F[0],(e,F[0][1]+(F[1][1]-F[0][1])*(e-F[0][0])/(F[1][0]-F[0][0]))])
        if n=='arch':
            h=c.copy();e=1987*K;h[:,int(e-x0):]=0;put(f'wall_{s}_short',h,x0,y0,[F[0],(e,F[0][1]+(F[1][1]-F[0][1])*(e-F[0][0])/(F[1][0]-F[0][0]))])
        if n=='corner':
            m=poly(c.shape,[(x-x0,y-y0) for x,y in TW]);h=c.copy();h[...,3]=(h[...,3]*m).astype(np.uint8);put(f'wall_{s}_tower',h,x0,y0,top((1982,620),(2123,690),(2267,620)))
AS={};SP={};FT={}
for n,(im,F) in OUT.items():
    b=io.BytesIO();im.save(b,'WEBP',quality=84,alpha_quality=88,method=6);AS['b_'+n]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();SP[n]=dict(k='b',w=im.width,h=im.height,ax=.5,ay=.98);FT[n]=F
pickle.dump((AS,SP,FT),open(M+'/wall.pkl','wb'));print(len(AS),sum(map(len,AS.values()))//1024,'KB')
N=[n for n in OUT if '_bs_' in n]+['wall_bg_g3','wall_bg_a0','wall_bg_tower'];o=Image.new('RGB',(5*420,3*400),(120,150,96))
for i,n in enumerate(N[:15]):im=OUT[n][0].copy();im.thumbnail((410,390));o.paste(im,(i%5*420,i//5*400),im)
o.save(M+'/w.png')
