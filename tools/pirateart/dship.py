"""The gothic ship of the dark crew (one picture of the player of this world) -> parts/dship.pkl: hull, six sails and two flags as pictures of their own,
   and a burned one made from it (sails full of holes, everything charred). The outlines were read off the picture 2.2 times as large, from (240,100)."""
import cv2,numpy as np,os,pickle,io,base64
from PIL import Image
S=os.environ.get('S','/tmp/claude-0/s/365600678939/scratchpad');X0,Y0,X1,Y1=252,112,1068,728;Q=1.36;W,H=round((X1-X0)*Q),round((Y1-Y0)*Q)
pt=lambda P:np.float32([((x/2.2+240-X0)*Q,(y/2.2+100-Y0)*Q) for x,y in P])
SAIL=dict(
 miz=[(318,428),(592,716),(520,692),(440,678),(370,675),(302,690),(330,600),(335,520)],
 upm=[(614,264),(888,302),(918,380),(931,460),(922,520),(890,480),(830,458),(760,448),(690,452),(630,468),(575,487),(605,430),(622,370),(625,320)],
 main=[(554,524),(943,554),(972,620),(983,700),(978,780),(955,860),(940,888),(900,850),(840,832),(750,838),(660,860),(552,904),(580,840),(598,760),(598,640),(580,580)],
 upf=[(1014,364),(1248,400),(1282,470),(1289,540),(1278,592),(1240,560),(1180,540),(1110,540),(1040,550),(975,573),(1010,520),(1028,460),(1025,410)],
 fore=[(974,602),(1298,624),(1318,690),(1318,780),(1300,860),(1288,882),(1262,850),(1200,842),(1120,850),(1040,870),(965,904),(990,850),(1005,770),(1005,690)],
 jib=[(1310,462),(1500,640),(1700,817),(1620,782),(1540,764),(1460,764),(1388,774),(1390,700),(1368,600)])
FLAG=dict(f1=[(536,42),(743,48),(743,142),(640,168),(536,164)],f2=[(26,612),(147,620),(166,694),(110,734),(36,744)])
im=cv2.imread(S+'/base/dship.png',-1).astype(np.float32)/255
al=im[...,3];core=cv2.dilate((al>.8).astype(np.uint8),np.ones((4,4)));al=np.where(core>0,np.clip((al-.12)/.8,0,1),0);p=np.dstack([im[...,:3]*al[...,None],al])[Y0:Y1,X0:X1]
p=cv2.resize(p,(W,H),interpolation=cv2.INTER_CUBIC).clip(0,1);a=p[...,3:];im=np.dstack([np.where(a>.004,p[...,:3]/np.maximum(a,.004),0).clip(0,1),a])
def mask(P,s=1.1):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.round(pt(P)*16).astype(np.int32)],255,cv2.LINE_AA,4);return cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),s)
def cut(i,m):o=i.copy();o[...,3]*=m;return o
def box(m,q=2):y,x=np.where(m>.02);return max(0,x.min()-q),max(0,y.min()-q),min(W,x.max()+q+1),min(H,y.max()+q+1)
def enc(i,q):
    r=np.dstack([i[...,2::-1],np.where(i[...,3:]<.012,0,i[...,3:])]);b=io.BytesIO();Image.fromarray((r.clip(0,1)*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=q,alpha_quality=90,method=6);return'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def paint(i,hole,r=5):
    h=(hole>.02).astype(np.uint8);pre=i.copy();pre[...,:3]*=pre[...,3:];o=np.dstack([cv2.inpaint((pre[...,k]*255).astype(np.uint8),h,r,cv2.INPAINT_TELEA).astype(np.float32)/255 for k in range(4)]);o[...,:3]=np.where(o[...,3:]>.01,o[...,:3]/np.maximum(o[...,3:],.01),0);k=np.clip(cv2.GaussianBlur(h.astype(np.float32),(0,0),.8)*1.2,0,1)[...,None];return i*(1-k)+o*k
A={};P={};base=im.copy();lay={}
for k,q in{**SAIL,**FLAG}.items():m=mask(q,.8)*(im[...,3]>.02);lay[k]=(cut(im,m),m)
hole=np.maximum(*[cv2.dilate(lay[k][1],np.ones((5,5))) for k in FLAG]);base[...,3]*=1-np.clip(hole*1.4,0,1)
un=np.max([lay[k][1] for k in SAIL],0);w=6;band=np.clip(cv2.dilate(un,np.ones((3,3)))-cv2.erode(un,np.ones((2*w+1,2*w+1))),0,1);base=paint(base,band,6)
P['beast_prs_dhull']=enc(base,84);A['dhull']=dict(n=1,c=1,w=W,h=H,ax=0,ay=0)
for k,(q,m) in lay.items():
    x,y,c,d=box(m);P['beast_prs_dhull_'+k]=enc(q[y:d,x:c],87);A['dhull_'+k]=dict(n=1,c=1,w=int(c-x),h=int(d-y),ax=0,ay=0,x=round(x/W,4),y=round(y/H,4),fw=round((c-x)/W,4),fh=round((d-y)/H,4))
# burned: smooth noise eats the cloth, its rims glow and are black
rng=np.random.default_rng(5);nz=sum(cv2.resize(rng.random((H//s+2,W//s+2)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*g for s,g in((60,.5),(26,.3),(11,.2)));nz=(nz-nz.min())/(nz.max()-nz.min())
b=im.copy();b[...,3]*=1-np.clip(hole*1.4,0,1)*(np.mgrid[0:H,0:W][1]>0)
t=np.clip((nz-.5)/.035,0,1)*un;rim=np.clip(1-np.abs(nz-.5)/.035,0,1)*un;ch=np.clip((nz-.3)/.3,0,1)
b[...,:3]*=(1-.62*ch*(.55+.45*un))[...,None];b[...,:3]=b[...,:3]*(1-rim[...,None]*.7)+np.float32((.05,.3,.95))*rim[...,None]*.55;b[...,3]*=1-t
P['beast_prs_dburn']=enc(b,82);A['dburn']=dict(n=1,c=1,w=W,h=H,ax=0,ay=0)
def f(P):q=pt(P)/np.float32((W,H));return[[round(float(x),4),round(float(y),4)] for x,y in q]
G=lambda L:[z+[s] for z,(_,_,s) in zip(f([(x,y) for x,y,_ in L]),L)]
M=dict(A=A,wl=f([(265,1235),(330,1262),(460,1282),(650,1294),(850,1298),(1050,1292),(1200,1275),(1300,1245),(1352,1205)]),c=f([(805,1290)])[0],u=1.1,lamp=G([(150,835,1),(415,985,.8),(262,830,.6),(275,962,.7)]),
 guns=f([(405,1110),(497,1122),(590,1135),(690,1145),(795,1150),(898,1152),(1010,1150)]),fire=G([(400,760,1.4),(700,820,1.),(860,720,.9),(1110,790,.9),(1200,920,.7),(300,900,.9),(780,380,.7),(1150,470,.6)]),smoke=f([(150,800)])[0],w=W,h=H)
pickle.dump((M,P),open(S+'/pir/parts/dship.pkl','wb'));print(W,H,{k:len(v)//1024 for k,v in P.items()},sum(map(len,P.values()))//1024,'KB')
bg=np.float32((.55,.42,.2));V=lambda i:i[...,:3]*i[...,3:]+bg*(1-i[...,3:]);full=base.copy();pl=V(base)
for k,(q,m) in lay.items():
    dx=5;q2=np.roll(q,dx,1);pl=q2[...,:3]*q2[...,3:]+pl*(1-q2[...,3:])
cv2.imwrite(S+'/base/s1.png',np.hstack([pl,V(b)]).clip(0,1)*255)
