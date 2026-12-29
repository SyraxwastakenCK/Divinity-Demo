"""The pirate ship of the player of this world, whole and burning -> parts/ship.pkl (join.py writes the assets file).
   The sails and flags are taken off as pictures of their own, so that they can move: under them the ship is painted on for a few pixels (inpainting),
   where a sail gives way. All numbers are shares of the picture (1000 x 1000 of the drawing of 2048)."""
import cv2,numpy as np,os,pickle,io,base64,sys
from PIL import Image
S=os.environ.get('S','/tmp/claude-0/s/365600678939/scratchpad')+'/pir/';OUT=S+'parts/'
N=1180                                  # the working size
x0,y0,x1,y1=20,34,956,1000              # what is kept of the 1000 x 1000
# the sails of the whole ship: name, outline (clockwise), the fixed edge is the upper one
SAIL=dict(
 upm=[(314,220),(494,226),(512,292),(516,378),(497,366),(478,357),(440,345),(400,344),(360,350),(325,364),(286,392),(284,386),(312,336),(322,280)],
 upf=[(502,220),(668,226),(694,290),(694,346),(676,342),(640,334),(600,334),(560,338),(524,350),(490,374),(488,368),(512,322),(516,270)],
 main=[(284,396),(486,394),(502,440),(506,500),(505,560),(500,620),(470,611),(420,606),(380,612),(335,630),(290,652),(288,644),(312,560),(314,480),(306,430)],
 fore=[(478,390),(688,388),(712,440),(720,500),(738,560),(742,590),(728,606),(690,590),(640,586),(590,590),(545,606),(488,638),(486,630),(508,560),(510,480),(498,430)],
 jib=[(624,290),(660,312),(720,362),(780,410),(850,480),(894,522),(840,514),(790,514),(730,532),(722,526),(716,470),(696,410),(664,350)])
FLAG=dict(f1=[(252,58),(391,58),(391,130),(252,136)],f2=[(486,98),(568,98),(568,154),(486,154)])
FLAGB=dict(f1=[(268,58),(391,58),(391,130),(268,146)])
def load(f):
    im=np.asarray(Image.open(S+'in/'+f).convert('RGBA').resize((N,N),Image.LANCZOS)).astype(np.float32)/255;return im
def mask(P,soft=1.1):
    m=np.zeros((N,N),np.uint8);cv2.fillPoly(m,[np.round(np.float32(P)*N/1000*16).astype(np.int32)],255,cv2.LINE_AA,4);return cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),soft)
def tight(im,P,grow=1.5):
    """inside the outline only what is sail: cream, skull and its black border (the open sky is left out by its alpha)"""
    m=mask(P,.8);return m*(im[...,3]>.02)
def cut(im,m):
    o=im.copy();o[...,3]*=m;return o
def box(m,pad=2):
    y,x=np.where(m>.02);return max(0,x.min()-pad),max(0,y.min()-pad),min(N,x.max()+pad+1),min(N,y.max()+pad+1)
def enc(im,q=84):
    a=im[...,3:];r=np.dstack([im[...,:3],a]);b=io.BytesIO();Image.fromarray((r.clip(0,1)*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=q,alpha_quality=90,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def paint(im,hole,r=5):
    """fills the hole from round it, colour and alpha"""
    h=(hole>.02).astype(np.uint8);pre=im.copy();pre[...,:3]*=pre[...,3:];L=[cv2.inpaint((pre[...,i]*255).astype(np.uint8),h,r,cv2.INPAINT_TELEA).astype(np.float32)/255 for i in range(4)];o=np.dstack(L);o[...,:3]=np.where(o[...,3:]>.01,o[...,:3]/np.maximum(o[...,3:],.01),0);k=np.clip(cv2.GaussianBlur(h.astype(np.float32),(0,0),.8)*1.2,0,1)[...,None];return im*(1-k)+o*k
def go(f,name,sails,flags,A,P):
    im=load(f);base=im.copy();lay={}
    for k,p in flags.items():
        m=tight(im,p);lay[k]=(cut(im,m),m)
    for k,p in sails.items():
        m=tight(im,p);lay[k]=(cut(im,m),m)
    hole=np.zeros((N,N),np.float32)
    for k in flags:
        hole=np.maximum(hole,cv2.dilate(lay[k][1],np.ones((5,5))))
    base[...,3]*=1-np.clip(hole*1.4,0,1)       # behind the flags there is only sky
    # a band along the free edges of the sails: what a sail uncovers when it gives way
    band=np.zeros((N,N),np.float32);w=max(3,int(N*.0055))
    un=np.zeros((N,N),np.float32)
    for k in sails:un=np.maximum(un,lay[k][1])
    if sails:
        core=cv2.erode(un,np.ones((2*w+1,2*w+1)));band=np.clip(cv2.dilate(un,np.ones((3,3)))-core,0,1);yy=np.mgrid[0:N,0:N][0]
        # the upper edges are held by the yards: they stay
        base=paint(base,band,6)
    X0,Y0,X1,Y1=[int(v*N/1000) for v in (x0,y0,x1,y1)];W_,H_=X1-X0,Y1-Y0
    P['beast_prs_'+name]=enc(base[Y0:Y1,X0:X1],82);A[name]=dict(n=1,c=1,w=W_,h=H_,ax=0,ay=0)
    for k,(p,m) in lay.items():
        a,b,c,d=box(m);q=p[b:d,a:c];P['beast_prs_%s_%s'%(name,k)]=enc(q,86);A[name+'_'+k]=dict(n=1,c=1,w=c-a,h=d-b,ax=0,ay=0,x=round((a-X0)/W_,4),y=round((b-Y0)/H_,4),fw=round((c-a)/W_,4),fh=round((d-b)/H_,4))
    return base,lay
A={};P={}
b,l=go('ship.png','hull',SAIL,FLAG,A,P);b2,l2=go('shipb.png','burn',{},FLAGB,A,P)
# where the water lies on the hull (the keel is below it): shares of the kept picture
fx=lambda x:round((x-x0)/(x1-x0),4);fy=lambda y:round((y-y0)/(y1-y0),4)
WL=[[fx(196),fy(800)],[fx(240),fy(832)],[fx(330),fy(850)],[fx(430),fy(858)],[fx(540),fy(858)],[fx(640),fy(850)],[fx(708),fy(832)],[fx(748),fy(802)]]
M=dict(A=A,wl=WL,c=[fx(478),fy(852)],u=1.0,lamp=[[fx(172),fy(627),1]],guns=[[fx(x),fy(y)] for x,y in ((309,789),(363,792),(422,789),(483,783),(545,773))],fire=[[fx(x),fy(y),s] for x,y,s in ((240,650,1.5),(395,668,.8),(480,700,1.),(578,660,.8),(690,640,.8),(738,612,.6),(455,284,.7),(640,460,.6))],smoke=[fx(170),fy(560)],w=x1-x0,h=y1-y0)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);pickle.dump((M,P),open(OUT+'ship.pkl','wb'));print({k:len(v)//1024 for k,v in P.items()},sum(map(len,P.values()))//1024,'KB')
    def show(im,f):
        X0,Y0,X1,Y1=[int(v*N/1000) for v in (x0,y0,x1,y1)];im=im[Y0:Y1,X0:X1];bg=np.float32([.35,.51,.63]);o=im[...,:3]*im[...,3:]+bg*(1-im[...,3:]);Image.fromarray((o.clip(0,1)*255).astype(np.uint8)).save(S+f)
    show(b,'s_base.png');show(b2,'s_burn.png')
    allr=np.zeros((N,N,4),np.float32);off=0;ims=[]
    for k,(p,m) in l.items():
        a,bb,c,d=box(m);q=p[bb:d,a:c];bg=np.float32([.9,.2,.6]);ims.append((q[...,:3]*q[...,3:]+bg*(1-q[...,3:])))
    W_=sum(i.shape[1]+6 for i in ims);H_=max(i.shape[0] for i in ims);o=np.ones((H_,W_,3),np.float32);x=0
    for i in ims:o[:i.shape[0],x:x+i.shape[1]]=i;x+=i.shape[1]+6
    Image.fromarray((o*255).astype(np.uint8)).save(S+'s_lay.png')
