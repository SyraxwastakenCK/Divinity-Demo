"""The three bases of the pirates (pictures of the player of this world) -> parts/base.pkl: each picture without the glow round its lanterns and the
drawn smoke (the game lights and smokes them itself), its flags cut off the poles as pictures of their own, and where lights and fires are."""
import cv2,numpy as np,io,base64,pickle,os,sys
from PIL import Image
S=os.environ.get('S','/tmp/claude-0/s/365600678939/scratchpad');D=S+'/base/';W=1180
B={'pb1':dict(f='18524c79',fl=[(1183,128,1432,302),(747,376,840,446),(371,682,462,753)],li=[(1456,612,.8),(1844,1037,.9),(884,931,.7),(534,1412,.7),(750,1500,.9),(1609,1219,.7)],fi=[],ay=1880),
   'pb2':dict(f='a440bb38',fl=[(698,118,922,286),(1032,356,1122,429)],li=[(537,472,.8),(844,469,.8),(1412,847,.7),(1194,1047,.8),(1594,1484,.8),(366,994,.9),(481,1000,.9)],fi=[],ay=1880),
   'pb3':dict(f='d436d994',fl=[(1467,110,1682,256),(1721,562,1815,636)],li=[(975,1265,.8),(1231,1328,.8),(1175,890,.6),(1550,922,.6),(1672,875,.6),(1634,1609,.6),(334,1006,.6),(1744,1172,.6)],fi=[(451,596,1.25),(406,1446,.85),(1444,1470,.85)],ay=1890)}
def web(a,q):
    al=a[...,3:].clip(0,1);al=np.where(al<.012,0,al);r=np.dstack([a[...,2::-1].clip(0,1),al]);b=io.BytesIO();Image.fromarray((r*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=q,alpha_quality=88,method=6);return'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def size(a,k):   # resized with the colour weighted by the cover
    p=np.dstack([a[...,:3]*a[...,3:],a[...,3:]]);p=cv2.resize(p,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);c=p[...,3:];return np.dstack([np.where(c>0,p[...,:3]/np.maximum(c,1e-3),0),c])
A={};P={};prev=[]
for n,q in B.items():
    im=cv2.imread(D+q['f']+'-image.png',-1).astype(np.float32)/255;a=im[...,3]
    # everything soft that hangs in the air: glow and smoke. What is solid, with its edge, stays
    top=np.zeros_like(a);top[:1100]=1
    solid=cv2.dilate((a>.8).astype(np.uint8),np.ones((5,5)));core=cv2.dilate(cv2.morphologyEx((a>.8).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2))),np.ones((4,4)))
    a=np.where((top>0)&(core==0),0,np.where(top>0,a*np.clip((a-.45)/.4,0,1),a));im[...,3]=a
    if n=='pb3':im[430:560,470:760,3]*=im[430:560,470:760,3]>.97
    F=[]
    for x0,y0,x1,y1 in q['fl']:
        F.append(im[y0:y1,x0:x1].copy());im[y0:y1,x0:x1,3]=0
    ys,xs=np.where(im[...,3]>.03);X0,X1,Y0,Y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;w,h=X1-X0,Y1-Y0;k=W/w
    o=size(im[Y0:Y1,X0:X1],k);P['beast_'+n]=web(o,86);R=lambda x,y:(round((x-X0)/w,4),round((y-Y0)/h,4))
    A[n]=dict(w=o.shape[1],h=o.shape[0],ax=.5,ay=round((q['ay']-Y0)/h,4),flag=[],light=[list(R(x,y))+[z] for x,y,z in q['li']],fire=[list(R(x,y))+[z] for x,y,z in q['fi']])
    for i,(f,(x0,y0,x1,y1)) in enumerate(zip(F,q['fl'])):
        yy,xx=np.where(f[...,3]>.05);y2=yy.max()+1;x2=xx.max()+1;y3=yy.min();f=f[y3:y2,:x2];g=size(f,k*1.25);P['beast_%s_f%d'%(n,i+1)]=web(g,88);A[n]['flag'].append([*R(x0,y0+y3),round(x2/w,4),round((y2-y3)/h,4)])
    print(n,o.shape,A[n],len(P['beast_'+n])//1024,'KB');bg=np.float32((.55,.42,.2));prev.append((o[...,:3]*o[...,3:]+bg*(1-o[...,3:]))[:1190])
H=max(p.shape[0] for p in prev);cv2.imwrite(D+'out.png',np.hstack([cv2.copyMakeBorder(p,0,H-p.shape[0],0,0,cv2.BORDER_CONSTANT) for p in prev])*255)
os.makedirs(S+'/pir/parts',exist_ok=True);pickle.dump((A,P),open(S+'/pir/parts/base.pkl','wb'))
