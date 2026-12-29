"""The six watchtowers of one sheet: cut out, their painted flames and flags taken off (the game draws living ones there), the stone
   brought to the grey of the walls and houses of green country, and a trodden, shaded ground under each.
   python3 -I tools/fortart/towers.py <sheet.png> <work>   ->  <work>/towers.pkl = (assets, sizes, fires and flags)"""
import sys,io,base64,pickle,json,numpy as np,cv2
from PIL import Image
from scipy import ndimage as nd
SRC,M=sys.argv[1:3];A=np.array(Image.open(SRC).convert('RGBA'))
# box on the sheet; fl: flames (x0,y0,x1,y1, size of the living flame in shares of the height); fg: flags (box of the cloth, pole x, top y, length)
T={
 'wt_wood':dict(b=(306,192,700,712),fl=[(526,334,564,374,.10)],fg=[],g=(.62,.13)),
 'wt_guard':dict(b=(1128,178,1580,716),fl=[(1468,490,1502,548,.075)],fg=[((1513,284,1580,336),1511,288,.115)],g=(.60,.13)),
 'wt_stone':dict(b=(2030,106,2364,712),fl=[],fg=[((2201,122,2330,190),2198,122,.20)],g=(.86,.14)),
 'wt_coast':dict(b=(320,820,650,1396),fl=[(422,885,480,950,.13)],fg=[],g=(.9,.15)),
 'wt_heavy':dict(b=(1126,855,1564,1396),fl=[],fg=[],g=(.92,.16)),
 'wt_citadel':dict(b=(1930,824,2470,1398),fl=[(2060,980,2094,1012,.075),(2303,980,2337,1012,.075),(2133,1024,2167,1056,.08),(2233,1020,2267,1052,.08)],fg=[((2117,840,2200,886),2114,838,.125),((2289,846,2372,894),2286,846,.125)],g=(.62,.13)),
}
def tone(rgb):
    """warm sandy stone -> the grey of the other walls; wood, thatch, cloth and metal stay as they are"""
    h=cv2.cvtColor(rgb.astype(np.float32)/255,cv2.COLOR_RGB2LAB);c=np.hypot(h[...,1],h[...,2]);L=h[...,0]
    k=(np.clip((24-c)/9,0,1)*np.clip((L-38)/16,0,1))[...,None];g=h.copy();g[...,1]=h[...,1]*.45+.2;g[...,2]=h[...,2]*.5;g[...,0]=L*.905;h=h*(1-k)+g*k
    return(cv2.cvtColor(h.astype(np.float32),cv2.COLOR_LAB2RGB).clip(0,1)*255)
AS={};SP={};NU={}
for n,d in T.items():
    x0,y0,x1,y1=d['b'];p=14;x0-=p;y0-=p;x1+=p;y1+=p;c=A[y0:y1,x0:x1].copy();L,k=nd.label(c[...,3]>60);z=np.bincount(L.ravel());z[0]=0;keep=nd.binary_dilation(L==z.argmax(),iterations=2)
    for i in range(1,k+1):                               # the captions of the sheet do not belong to it
        if z[i]>500 and nd.find_objects(L)[i-1][0].start<(y1-y0)*.8:keep|=nd.binary_dilation(L==i,iterations=2)
    c[~keep]=0;f=c.astype(np.float32);fires=[];flags=[]
    def poly(Q,gr=0):
        im=np.zeros((f.shape[0]*4,f.shape[1]*4),np.uint8);cv2.fillPoly(im,[np.int32([((x-x0)*4,(y-y0)*4) for x,y in Q])],255);k=cv2.resize(im,(f.shape[1],f.shape[0]),interpolation=cv2.INTER_AREA).astype(np.float32)/255;return cv2.dilate(k,np.ones((2*gr+1,)*2)) if gr else k
    def pits(cx,cy,rx,ry):                               # burnt-out coals in the bowl
        yy,xx=np.mgrid[0:f.shape[0],0:f.shape[1]];k=np.clip((1-np.hypot((xx-cx+x0)/rx,(yy-cy+y0)/ry))*4,0,1)[...,None];v=np.random.RandomState(3).rand(*f.shape[:2],1)*26;f[...,:3]=f[...,:3]*(1-k)+(np.float32([44,38,34])+cv2.GaussianBlur(v,(0,0),.7)[...,None]*1.6)*k
    def cool(a,b,e,g,L0=0.):                              # the painted glow on the stones round a fire
        z=(slice(b-y0,g-y0),slice(a-x0,e-x0));q=cv2.cvtColor(f[z][...,:3]/255,cv2.COLOR_RGB2LAB);c=np.hypot(q[...,1],q[...,2]);k=np.clip((c-15)/8,0,1)*np.clip((q[...,0]-36)/14,0,1);q[...,1]=q[...,1]*(1-k)+k*1.;q[...,2]=q[...,2]*(1-k)+k*9;q[...,0]-=k*L0;f[z][...,:3]=cv2.cvtColor(q.astype(np.float32),cv2.COLOR_LAB2RGB).clip(0,1)*255
    def heal(Q,gr=3):
        global_w=(poly(Q,gr)>.3);near=nd.binary_dilation(global_w,iterations=14)&(f[...,3]<200);q=cv2.inpaint(f[...,:3].clip(0,255).astype(np.uint8)[...,::-1].copy(),(global_w|near).astype(np.uint8),6,cv2.INPAINT_NS)[...,::-1];k=cv2.GaussianBlur(global_w.astype(np.float32),(0,0),.8)[...,None];f[...,:3]=f[...,:3]*(1-k)+q*k
    if n=='wt_wood':heal([(526,368),(527,345),(533,328),(548,326),(556,338),(560,352),(560,368)],3);pits(543,369,14,5);fires=[(543-x0,369-y0,.10)]
    if n=='wt_guard':
        k=poly([(1471,484),(1510,484),(1510,546),(1491,546),(1478,543),(1471,541)])[...,None];f*=1-k;cool(1410,466,1474,640,4.);fires=[(1484-x0,541-y0,.075)]
    if n=='wt_coast':
        k=poly([(440,885),(468,885),(468,929),(478,929),(478,936),(425,936),(425,924),(434,918)])[...,None];f*=1-k
        for a,b in(((424,905),(467,899)),((424,919),(467,914)),((424,912),(424,936))):cv2.line(f,(a[0]-x0,a[1]-y0),(b[0]-x0,b[1]-y0),(46,47,56,255),3,cv2.LINE_AA)
        k=poly([(424,931),(480,929),(482,944),(420,944)])[...,None];f[...]=f*(1-k)+np.float32([188,180,168,255])*k;pits(452,947,33,12);cv2.ellipse(f,(452-x0,948-y0),(33,12),0,150,390,(52,50,54,255),3,cv2.LINE_AA);fires=[(452-x0,948-y0,.13)]
    if n=='wt_citadel':
        for cx,y,b in((2075,977,1010),(2146,1027,1048),(2248,1022,1053),(2318,980,1011)):heal([(cx-10,b),(cx-10,y+14),(cx-2,y),(cx+4,y),(cx+10,y+14),(cx+10,b)],3);cool(cx-26 if cx!=2146 else cx-6,y-8,cx+26,b+2);pits(cx,b,10,3.4);fires.append((cx-x0,b-y0,.078))
    for (a,b,e,g),px,py,ln in d['fg']:f[b-y0:g-y0,a-x0:e-x0]=0;flags.append((px-x0,py-y0+3,ln))
    f[...,:3]=tone(f[...,:3])
    # the ground: a trodden patch with a ragged rim, darker close to the foot, and the tower's shadow to the right
    H,W=f.shape[:2];pad=int(W*.16);bot=int(W*.09);G=np.zeros((H+bot,W+2*pad,4),np.float32);HH,WW=G.shape[:2];al=f[...,3]>120;ys=np.where(al.any(1))[0].max()
    low=al[int(H*.80):];xs=np.where(low.any(0))[0];cx=(xs[0]+xs[-1])/2+pad;rw=(xs[-1]-xs[0])/2*1.12+6;cy=ys-rw*.44;yy,xx=np.mgrid[0:HH,0:WW].astype(np.float32);rng=np.random.RandomState(len(n)*7)
    no=sum(a*cv2.resize(rng.randn(int(HH/s)+3,int(WW/s)+3).astype(np.float32),(WW,HH),interpolation=cv2.INTER_CUBIC) for s,a in((46,.6),(20,.35),(8,.2)))
    di=np.abs(xx-cx)/rw+np.abs(yy-cy)/(rw*.56);di=.55*di+.45*np.hypot((xx-cx)/rw,(yy-cy)/(rw*.54))*1.1;e=di+no*.055
    soil=np.clip((1.04-e)/.13,0,1)*.62;dark=np.clip((.98-di)/.34,0,1);sh=np.clip(1-np.hypot((xx-cx-rw*.34)/(rw*1.02),(yy-cy+rw*.02)/(rw*.50)),0,1)**.8*.55
    col=np.float32([118,106,74])*(1-dark[...,None]*.34)+no[...,None]*7;a=soil+sh*(1-soil);G[...,:3]=np.where(a[...,None]>0,(col*soil[...,None]+np.float32([18,20,14])*(sh*(1-soil))[...,None])/np.maximum(a,1e-3)[...,None],0);G[...,3]=a*255
    t=np.zeros_like(G);t[:H,pad:pad+W]=f;ta=t[...,3:]/255;ga=G[...,3:]/255;oa=ta+ga*(1-ta);o=np.where(oa>0,(t[...,:3]*ta+G[...,:3]*ga*(1-ta))/np.maximum(oa,1e-4),0);O=np.concatenate([o,oa*255],-1).clip(0,255)
    m=O[...,3]>5;Y=np.where(m.any(1))[0];X=np.where(m.any(0))[0];X0,X1,Y0,Y1=X[0],X[-1]+1,Y[0],Y[-1]+1
    hw=max(cx-X0,X1-cx);X0=int(max(0,cx-hw));X1=int(min(WW,cx+hw));O=O[Y0:Y1,X0:X1];h,w=O.shape[:2];s=600/h
    pm=O.copy();pm[...,:3]*=pm[...,3:]/255;pm=cv2.resize(pm,(round(w*s),600),interpolation=cv2.INTER_AREA);pa=np.maximum(pm[...,3:]/255,1e-3);pm[...,:3]=np.where(pm[...,3:]>1,pm[...,:3]/pa,0);im=Image.fromarray(pm.clip(0,255).astype(np.uint8))
    b=io.BytesIO();im.save(b,'webp',quality=86,alpha_quality=88,method=6);im.save(f'{M}/{n}.png');AS['b_'+n]=base64.b64encode(b.getvalue()).decode()
    # ax, ay as in CIV_SPRITES: the middle of the ground is (foot/4) above the anchor line
    SP[n]=dict(k='b',w=im.width,h=600,ax=round(float((cx-X0)/w),3),ay=round(float((cy-Y0+rw*.5)/h),3),fs=round(float(w/(2*rw)),3))
    sx=lambda x:round(float((x+pad-X0)/w),4);sy=lambda y:round(float((y-Y0)/h),4);NU[n]=dict(fire=[[sx(x),sy(y),q] for x,y,q in fires],flag=[[sx(x),sy(y),q] for x,y,q in flags]);print(n,im.size,SP[n],NU[n],len(b.getvalue())//1024,'KB')
pickle.dump((AS,SP,NU),open(M+'/towers.pkl','wb'))
o=Image.new('RGBA',(1800,1240),(104,128,72,255));i=0
for n in T:q=Image.open(f'{M}/{n}.png');o.alpha_composite(q,(i%3*600+20,i//3*620+10));i+=1
o.convert('RGB').save(M+'/towers_look.png')
