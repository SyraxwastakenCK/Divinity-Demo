"""the altar and the temple of the Voice in the Sea: the game's own sacred pool and offering terraces in the grey-green of the sea, with its own corals, and painted shells and pearls
   python3 tools/sirenart/shrines.py OUT_DIR   (from the project folder)"""
import re,base64,io,glob,sys,json,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
O=sys.argv[1];T={};DES=len(sys.argv)>2   # a second word: the sand-coloured pair for the desert
for f in glob.glob('dist/assets_*.js'):
    s=open(f).read()
    for m in re.finditer('"(b_sacred_pool|b_grand_offering_shrine|b_standing_stones|coral_reef)":"data:image/webp;base64,([^"]+)"',s):T[m[1]]=Image.open(io.BytesIO(base64.b64decode(m[2]))).convert('RGBA')
for k,i in T.items():print(k,i.size)
Z=4
def shell(w,c=(244,214,196)):
    W=int(w*Z);i=Image.new('RGBA',(W+16,W+16));d=ImageDraw.Draw(i);cx=W/2+8;by=W*.9+8;n=9;pts=[]
    for k in range(n*6+1):
        a=math.pi*(1.02+ .96*k/(n*6))  ;r=W*.5*(1+.05*abs(math.sin(k/6*math.pi)));pts.append((cx+math.cos(a)*r*1.02,by-W*.14+math.sin(a)*r*1.35))
    d.polygon([(cx-W*.10,by)]+pts+[(cx+W*.10,by)],fill=c+(255,),outline=(84,52,50,255))
    for k in range(1,n):
        a=math.pi*(1.02+.96*k/n);d.line([(cx,by-4),(cx+math.cos(a)*W*.46,by-W*.14+math.sin(a)*W*.62)],fill=(196,132,122,255),width=max(2,W//34))
    for r in (.34,.52):d.arc([cx-W*r*1.02,by-W*.14-W*r*1.35,cx+W*r*1.02,by-W*.14+W*r*1.35],184,356,fill=(255,238,226,255),width=max(2,W//30))
    d.line([(cx-W*.10,by)]+pts+[(cx+W*.10,by),(cx-W*.10,by)],fill=(74,46,46,255),width=max(3,W//26));return i.resize((i.width//Z,i.height//Z),Image.LANCZOS)
def pearl(w):
    W=int(w*Z);y,x=np.mgrid[0:W+8,0:W+8];c=W/2+4;r=np.hypot(x-c,y-c)/(W/2);l=np.hypot(x-c+W*.16,y-c+W*.18)/(W/2);v=np.clip(1.08-l*.42,0,1)[...,None];col=np.array([250,244,238])*v+np.array([150,176,196])*(1-v)*.9
    h=np.exp(-((x-c+W*.17)**2+(y-c+W*.2)**2)/(2*(W*.085)**2))[...,None];col=col*(1-h)+255*h;o=np.clip((r-.84)/.1,0,1)[...,None];col=col*(1-o)+np.array([78,74,92])*o;a=np.clip((1-r)*W/3+.5,0,1)
    i=Image.fromarray(np.dstack([col.clip(0,255),a*255]).astype(np.uint8),'RGBA');return i.resize((i.width//Z,i.height//Z),Image.LANCZOS)
def sea(i,k=.5):
    a=np.asarray(i).astype(float)
    if DES:   # the offering terraces are of sandstone already; the grey basin is warmed
        l=(a[...,:3]@[.3,.59,.11])[...,None];wet=(a[...,2]>a[...,0]+14)[...,None]|(a[...,0]-a[...,2]>95)[...,None];w=0 if k>.7 else .82;return Image.fromarray(np.dstack([np.where(wet,a[...,:3],a[...,:3]*(1-w)+np.minimum(255,l*np.array([1.27,1.06,.77]))*w).clip(0,255),a[...,3]]).astype(np.uint8),'RGBA')
    a=a;l=(a[...,:3]@[.3,.59,.11])[...,None];s=a[...,:3]*(1-k)+l*np.array([.93,1.05,1.04])*k;return Image.fromarray(np.dstack([s.clip(0,255),a[...,3]]).astype(np.uint8),'RGBA')
def put(c,i,x,y,w,fl=0,sh=1):
    i=i.resize((int(w),max(1,int(w*i.height/i.width))),Image.LANCZOS)
    if fl:i=i.transpose(Image.FLIP_LEFT_RIGHT)
    c.alpha_composite(i,(int(x-i.width/2),int(y-i.height)))
def reef(part):   # one coral bush out of the reef picture
    i=T['coral_reef'];w,h=i.size;return i.crop([int(w*part[0]),int(h*part[1]),int(w*part[2]),int(h*part[3])])
def soft(i):
    a=np.asarray(i).copy().astype(float);h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w];e=np.minimum(np.minimum(x,w-1-x)/(w*.10),np.minimum(y/(h*.06),(h-1-y)/(h*.14)));a[...,3]*=np.clip(e,0,1);return Image.fromarray(a.astype(np.uint8),'RGBA')
R1=soft(reef((.40,.0,.84,.34)));R2=soft(reef((.0,.20,.30,.74)));R3=soft(reef((.70,.40,1.,.84)));R0=soft(reef((.16,.06,.44,.42)))
def fin(c,n):
    b=c.getbbox();c=c.crop(b);c.save(f'{O}/{n}.png');return c
K=2
p=T['b_sacred_pool'];p=p.resize((p.width*K,p.height*K),Image.LANCZOS);w,h=p.size;A=Image.new('RGBA',(w+60,h+150));A.alpha_composite(sea(p,.45),(30,110));g=lambda x,y:(30+x*w,110+y*h)
for r,x,y,s,f in[(R1,.27,.52,.24,0),(R0,.74,.50,.20,1),(R2,.10,.98,.20,0),(R3,.90,1.0,.20,0)]:put(A,r,*g(x,y),s*w,f)
for x,y,s in[(.50,1.0,.15),(.33,.93,.085),(.69,.95,.095)]:put(A,shell(60,(246,218,200) if s>.1 else (236,206,214)),*g(x,y),s*w)
for x,y,s in[(.42,.96,.035),(.59,.97,.04),(.50,.66,.030),(.445,.68,.026),(.56,.68,.026),(.24,.90,.03),(.79,.90,.03)]:put(A,pearl(30),*g(x,y),s*w)
A=fin(A,'siren_altar')
p=T['b_grand_offering_shrine'];p=p.resize((int(p.width*2.4),int(p.height*2.4)),Image.LANCZOS);w,h=p.size;B=Image.new('RGBA',(w+80,h+260));B.alpha_composite(sea(p,.74),(40,220));g=lambda x,y:(40+x*w,220+y*h)
q=T['b_sacred_pool'];ww,hh=q.size;q=sea(q.crop((int(ww*.27),int(hh*.33),int(ww*.73),int(hh*.84))),.4)
# the basin alone: an ellipse
m=Image.new('L',q.size);ImageDraw.Draw(m).ellipse([0,-int(q.height*.02),q.width-1,q.height*1.0],fill=255);m=m.filter(ImageFilter.GaussianBlur(1.2));q.putalpha(Image.fromarray(np.minimum(np.asarray(m),np.asarray(q)[...,3])))
put(B,q,*g(.5,.50),.25*w)
for r,x,y,s,f in[(R1,.36,.34,.16,0),(R0,.66,.33,.14,1),(R2,.09,.88,.14,0),(R3,.93,.90,.14,0),(R0,.24,.70,.10,0),(R1,.79,.70,.11,1)]:put(B,r,*g(x,y),s*w,f)
put(B,shell(90,(248,226,206)),*g(.5,.30),.20*w);put(B,pearl(50),*g(.5,.265),.062*w)
for x,y,s in[(.34,.97,.07),(.67,.98,.07),(.20,.80,.05),(.84,.83,.05)]:put(B,shell(60,(238,208,212)),*g(x,y),s*w)
for x,y,s in[(.40,.93,.024),(.60,.94,.024),(.43,.53,.02),(.57,.53,.02),(.28,.93,.02),(.74,.95,.02),(.50,.55,.022)]:put(B,pearl(30),*g(x,y),s*w)
B=fin(B,'siren_temple')
D={};N={}
for n,i,W in(('siren_altar',A,440),('siren_temple',B,620)):
    i=i.resize((W,int(W*i.height/i.width)),Image.LANCZOS);b=io.BytesIO();i.save(b,'WEBP',quality=88,method=6);n+=('_d' if DES else '');D['b_'+n]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();N[n]=dict(k='b',w=i.width,h=i.height,ax=.5,ay=.96)
json.dump(D,open(O+'/shr.json','w'));print(N)
V=Image.new('RGBA',(1160,560),(110,140,90,255));V.alpha_composite(A.resize((500,int(500*A.height/A.width))),(10,60));V.alpha_composite(B.resize((620,int(620*B.height/B.width))),(530,20));V.convert('RGB').save(O+'/v.jpg')
