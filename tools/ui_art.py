#!/usr/bin/env python3
"""The materials of the interface: wood, parchment, stone (seamless), the frames and cards (nine-slice), and the lettering.
Writes src/ui/theme_art.css: everything as data: URIs behind CSS variables. Run again only when a material changes.
usage: python3 tools/ui_art.py [preview folder]"""
import numpy as np,io,base64,os,sys
from PIL import Image,ImageDraw,ImageFilter,ImageChops
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
rng=np.random.default_rng(7)
def noise(h,w,fy,fx,p=2.0):
    """periodic noise: power falls with frequency; fy,fx stretch it (wood: long in x)"""
    ky=np.fft.fftfreq(h)[:,None]*h*fy;kx=np.fft.fftfreq(w)[None,:]*w*fx
    a=(ky**2+kx**2+1)**(-p/2);n=np.fft.ifft2(np.fft.fft2(rng.standard_normal((h,w)))*a).real
    return (n-n.mean())/n.std()
def hexc(s):return np.array([int(s[i:i+2],16) for i in(1,3,5)],float)
def ramp(v,stops):
    v=np.clip(v,0,1);xs=[s[0] for s in stops];return np.stack([np.interp(v,xs,[hexc(s[1])[k] for s in stops]) for k in range(3)],-1)
def img(a):return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def wood(h=192,w=512,planks=3,stops=((0,'#3a2314'),(.35,'#5a371f'),(.65,'#70472a'),(1,'#8a5a35'))):
    y=np.arange(h)[:,None]*np.ones((1,w));ph=h//planks;out=np.zeros((h,w))
    warp=noise(h,w,2.2,6)*5
    for k in range(planks):
        g=np.sin((y+warp+rng.random()*50)*(.34+.07*k)+noise(h,w,1,9)*1.2)*.5+.5
        f=noise(h,w,.25,14,1.1);v=.5+(g-.5)*.2+f*.07+(rng.random()-.5)*.16
        m=(y//ph)==k;out[m]=v[m]
    e=y%ph;out-=np.where(e<2,.42,0)+np.where((e>=2)&(e<4),-.14,0)+np.where(e>ph-4,.12,0)
    return img(ramp(out,stops))
def parch(n=384):
    a=noise(n,n,1.4,1.4,2.2)*.05+noise(n,n,9,2,1)*.012+rng.standard_normal((n,n))*.012
    fib=np.clip(noise(n,n,1.2,7,1.2)-1.9,0,2)*.05;v=.62+a-fib
    return img(ramp(v,((0,'#cfae74'),(.35,'#e6d0a0'),(.6,'#f3e5c3'),(.8,'#faf0d6'),(1,'#fff8e6'))))
def stone(n=256,stops=((0,'#474650'),(.4,'#605f69'),(.65,'#75747c'),(1,'#96949a'))):
    a=noise(n,n,1.5,1.5,1.9);gy=np.roll(a,1,0)-np.roll(a,-1,0);gx=np.roll(a,1,1)-np.roll(a,-1,1)
    v=.5+a*.055+(gx+gy)*.35+rng.standard_normal((n,n))*.018;cr=np.clip(1-np.abs(noise(n,n,3,3,2))/.035,0,1);return img(ramp(v-cr*.1,stops))
def uri(im,q=82,png=False):
    b=io.BytesIO();im.save(b,'PNG') if png else im.save(b,'WEBP',quality=q,method=6,alpha_quality=90);return 'data:image/%s;base64,'%('png' if png else 'webp')+base64.b64encode(b.getvalue()).decode()
W=wood();P=parch();ST=stone()
SS=3
def tiled(t,w,h):
    o=Image.new('RGB',(w,h));[o.paste(t,(x,y)) for x in range(0,w,t.width) for y in range(0,h,t.height)];return o
def rr(size,box,r,s=SS):
    m=Image.new('L',(size[0]*s,size[1]*s));ImageDraw.Draw(m).rounded_rectangle([v*s for v in box],r*s,fill=255);return m.resize(size,Image.LANCZOS)
def put(base,col,mask):
    """col: a colour or an RGB picture"""
    top=(Image.new('RGB',base.size,col) if isinstance(col,(str,tuple)) else col).convert('RGBA');top.putalpha(mask);return Image.alpha_composite(base,top)
def shade(im,mask,light=(255,240,205),dark=(20,8,0),a=.45,b=3):
    """a soft bevel: light falls from the upper left"""
    m=mask.filter(ImageFilter.GaussianBlur(b));A=np.asarray(m,float)/255;dx=np.roll(A,1,1)-np.roll(A,-1,1);dy=np.roll(A,1,0)-np.roll(A,-1,0);v=-(dx+dy)*2.2;M=np.asarray(mask,float)/255
    for s,c in((1,light),(-1,dark)):
        al=np.clip(v*s,0,1)*M*a*255;L=Image.new('RGBA',im.size,c+(0,));L.putalpha(Image.fromarray(al.astype('uint8')));im=Image.alpha_composite(im,L)
    return im
GOLD=lambda w,h:img(ramp(np.linspace(1,.12,h)[:,None]*np.ones((1,w))+rng.standard_normal((h,w))*.012,((0,'#8f5a17'),(.35,'#c98a26'),(.65,'#efbd4c'),(1,'#ffe79a'))))
def leaf(s,size):
    """golden corner: a clasp with two curling leaves and a stud (upper left corner), size px, drawn at s times"""
    n=size*s;m=Image.new('L',(n,n));d=ImageDraw.Draw(m);u=lambda *v:[x*s for x in v]
    d.rounded_rectangle(u(1,1,50,16),8*s,fill=255);d.rounded_rectangle(u(1,1,16,50),8*s,fill=255);d.pieslice(u(-12,-12,42,42),0,90,fill=255)
    for a,b in((0,0),(1,1)):
        q=(lambda x,y,r:d.ellipse(u(x-r,y-r,x+r,y+r),fill=255)) if not a else (lambda x,y,r:d.ellipse(u(y-r,x-r,y+r,x+r),fill=255))
        q(54,10,9);q(66,8.5,6.5);q(76,7.5,4.2);q(40,20,8);q(50,22,5)
    d.ellipse(u(24,24,41,41),fill=255);d.ellipse(u(36,36,46,46),fill=255)
    return m.resize((size,size),Image.LANCZOS)
def frame(n=240,band=22,r=30,fill=None):
    """the wooden frame of a panel at twice its size; corners of 88"""
    o=Image.new('RGBA',(n,n));out=rr((n,n),(1,1,n-2,n-2),r);inn=rr((n,n),(band,band,n-1-band,n-1-band),r-14)
    body=ImageChops.subtract(rr((n,n),(4,4,n-5,n-5),r-3),rr((n,n),(band-3,band-3,n+2-band,n+2-band),r-12))
    wood_=tiled(W,n,n);wv=wood_.rotate(90)
    ax=np.arange(n);X,Y_=np.meshgrid(ax,ax);side=np.minimum(X,n-1-X)<np.minimum(Y_,n-1-Y_);mix=Image.composite(wv,wood_,Image.fromarray((side*255).astype('uint8')))
    if fill is not None:o=put(o,tiled(fill,n,n),inn)
    o=put(o,'#25140a',ImageChops.subtract(out,inn));o=put(o,mix,body);o=shade(o,body,a=.75,b=2)
    g=ImageChops.subtract(rr((n,n),(band-7,band-7,n+6-band,n+6-band),r-9),rr((n,n),(band-3,band-3,n+2-band,n+2-band),r-12));o=put(o,GOLD(n,n),g)
    c=leaf(4,88);full=Image.new('L',(n,n));full.paste(c,(0,0));f2=ImageChops.lighter(full,full.transpose(Image.FLIP_LEFT_RIGHT));full=ImageChops.lighter(f2,f2.transpose(Image.FLIP_TOP_BOTTOM))
    grow=full.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.6));o=put(o,'#2a1608',grow);o=put(o,GOLD(n,n),full);o=shade(o,full,a=.8,b=1.6)
    st=Image.new('L',(n*SS,n*SS));d=ImageDraw.Draw(st)
    for x in(12,n-13):
        for y in(12,n-13):d.ellipse([(x-7)*SS,(y-7)*SS,(x+7)*SS,(y+7)*SS],fill=255)
    st=st.resize((n,n),Image.LANCZOS);o=put(o,'#2a1608',st.filter(ImageFilter.MaxFilter(3)));o=put(o,'#c8472f',st.filter(ImageFilter.MinFilter(3)));return shade(o,st,a=.9,b=1.6)
def beam(n=(200,96)):
    """a wooden beam with golden end bands: the top plates and the row of tabs"""
    w,h=n;o=Image.new('RGBA',n);out=rr(n,(1,1,w-2,h-2),22);body=rr(n,(4,4,w-5,h-5),19);o=put(o,'#25140a',out);t=W.crop((0,2,W.width,66)).resize((W.width,h-8),Image.LANCZOS);t2=Image.new('RGB',n);t2.paste(t,(0,4));o=put(o,t2,body);o=shade(o,body,a=.9,b=3)
    g=ImageChops.subtract(rr(n,(9,9,w-10,h-10),15),rr(n,(12,12,w-13,h-13),13));o=put(o,'#2a1608',g.filter(ImageFilter.MaxFilter(3)));o=put(o,GOLD(w,h),g)
    st=Image.new('L',(w*SS,h*SS));d=ImageDraw.Draw(st)
    for x in(11,w-12):
        for y in(11,h-12):d.ellipse([(x-8)*SS,(y-8)*SS,(x+8)*SS,(y+8)*SS],fill=255)
    st=st.resize(n,Image.LANCZOS);o=put(o,'#2a1608',st.filter(ImageFilter.MaxFilter(3)));o=put(o,GOLD(w,h),st.filter(ImageFilter.MinFilter(3)));return shade(o,st,a=.9,b=1.6)
def card(n=(200,140)):
    """a piece of parchment with worn, browned edges"""
    w,h=n;s=2;y,x=np.mgrid[0:h,0:w];d=np.minimum(np.minimum(x,w-1-x),np.minimum(y,h-1-y)).astype(float)
    cx=np.clip(16-np.minimum(x,w-1-x),0,16);cy=np.clip(16-np.minimum(y,h-1-y),0,16);d=np.minimum(d,16-np.hypot(cx,cy)+ (np.minimum(cx,cy)==0)*99)
    e=d-3+noise(h,w,7,7,1.2)*1.3;a=np.clip(e,0,1);t=np.asarray(tiled(P,w,h),float);k=np.clip(1-e/11,0,1)[...,None];t=t*(1-k*.42)+hexc('#a9713a')*(k*.42);ln=((e<1.8)[...,None]);t=np.where(ln,hexc('#7a4d24'),t)
    o=img(t).convert('RGBA');o.putalpha(Image.fromarray((a*255).astype('uint8')));return o
B64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
art={'wood':uri(W,86),'parch':uri(P,84),'stone':uri(ST,80)}
FR,BM,CD=frame(),beam(),card();art.update(frame=uri(FR,88),beam=uri(BM,88),card=uri(CD,84))
css='/* made by tools/ui_art.py: do not edit by hand */\n'
for fam,wt,f in(('DivTitle',400,'berkshire-swash-latin-400-normal'),('DivText',600,'nunito-latin-600-normal'),('DivText',800,'nunito-latin-800-normal')):css+='@font-face{font-family:%s;font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2")}\n'%(fam,wt,B64('tools/fonts/'+f+'.woff2'))
css+=':root{'+';'.join('--tx-%s:url(%s)'%(k,v) for k,v in art.items())+'}\n'
open('src/ui/theme_art.css','w').write(css);print({k:len(v) for k,v in art.items()},len(css))
if len(sys.argv)>1:
    for n,i in dict(wood=W,parch=P,stone=ST,frame=FR,beam=BM,card=CD).items():i.save(sys.argv[1]+'/ui_'+n+'.png')
