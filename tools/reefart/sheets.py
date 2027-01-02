"""the sea rocks of the two sheets of 2 January 2027 (drawn for the game): cut out, the painted water of the first sheet taken away (the game has its own sea),
   wet and dark at the water line. python3 -I tools/reefart/sheets.py SHEET1 SHEET2 OUT"""
import sys,io,json,base64,numpy as np,cv2
from PIL import Image
A1,A2,O=sys.argv[1:4]
def rd(f):return cv2.imread(f,-1).astype(np.float32)/255
S1,S2=rd(A1),rd(A2);K=S1.shape[1]/2000
# name: (sheet, box in the 2000-wide picture, where the water line lies in it, scale)
B=dict(reef_tower=(2,(150,90,560,560),.5),reef_gate=(2,(740,170,1260,550),.5),reef_islet=(2,(1430,170,1870,555),.5),reef_twins=(2,(160,680,560,1012),.5),reef_flat=(2,(745,750,1260,1000),.5),reef_crag=(2,(1460,675,1830,1005),.5),
 reef_pillar=(1,(200,125,560,545),.5),reef_bridge=(1,(740,150,1265,550),.5),reef_steps=(1,(1370,210,1880,575),.5),reef_jag=(1,(125,695,620,1005),.5),reef_cave=(1,(735,685,1235,1000),.5),reef_surf=(1,(1410,690,1870,990),.5))
def noise(h,w,s,rng):return cv2.resize(rng.random((int(h/s)+2,int(w/s)+2)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
# two of them fade out on the left in the sheet: their edge is drawn again (points from the top down, in the 2000-wide picture)
q=lambda ox,oy,P:[(ox+x/2.15,oy+y/2.15) for x,y in P]
EDGE=dict(reef_steps=q(1365,215,[(205,50),(112,70),(98,100),(104,166),(32,206),(26,226),(38,264),(42,350),(66,364),(42,404),(38,442),(50,470),(32,506),(36,545),(80,576),(94,640),(140,682),(186,692),(214,722),(262,716)]),
 reef_cave=q(725,735,[(290,33),(252,86),(150,120),(112,142),(94,166),(92,226),(102,300),(88,326),(62,372),(54,412),(32,455),(26,482),(74,500)]))
def cut(n):
    sh,b,z=B[n];x0,y0,x1,y1=[int(v*K) for v in b];i=(S1 if sh==1 else S2)[y0:y1,x0:x1].copy();c,a=i[...,:3],np.clip((i[...,3]-.86)/.12,0,1);h,w=a.shape
    if n in EDGE:
        P=np.array([((x*K-x0),(y*K-y0)) for x,y in EDGE[n]],np.float32);ys=np.arange(int(P[0][1]),int(P[-1][1]));xl=np.interp(ys,P[:,1],P[:,0]);XX=np.arange(w)[None];m=XX-xl[:,None];al=a[ys[0]:ys[-1]+1];al[:]=np.where(m<0,0,np.where(m<75,1,al));L=np.zeros((h,w),np.uint8);cv2.polylines(L,[(P*8).astype(np.int32).reshape(-1,1,2)],False,255,6,cv2.LINE_AA,3);l=(L/255.).astype(np.float32);c=c*(1-l[...,None]*.9);a=np.maximum(a,l)
    if sh==1:
        bl,g,r=c[...,0],c[...,1],c[...,2];mx=c.max(2);mn=c.min(2);blue=((bl-r>.055)&(mx>.2)).astype(np.uint8);blue=cv2.morphologyEx(blue,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
        n_,lb,st,_=cv2.connectedComponentsWithStats(blue,connectivity=8);W=np.zeros(a.shape,np.uint8)
        for k in range(1,n_):
            if st[k,4]>260:W[lb==k]=1
        foam=((mn>.66)&(bl-r>-.03)).astype(np.uint8);near=cv2.dilate(W,np.ones((13,13),np.uint8));foam=foam&near
        for _ in range(5):foam=foam|(((mn>.60)&(bl-r>-.03)).astype(np.uint8)&cv2.dilate(foam,np.ones((7,7),np.uint8)))
        M=cv2.morphologyEx(((a>.4)&(W==0)&(foam==0)).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)));M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
        a=np.minimum(a,cv2.GaussianBlur(M.astype(np.float32),(0,0),1.5))
    n_,lb,st,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8))
    for k in range(1,n_):
        if st[k,4]<(900 if sh==1 else 500):a[lb==k]=0
    i=np.dstack([c,a]);ys=np.where(a.max(1)>.3)[0];xs=np.where(a.max(0)>.3)[0];i=i[max(0,ys[0]-4):ys[-1]+5,max(0,xs[0]-4):xs[-1]+5];i[...,:3]*=i[...,3:];i=cv2.resize(i,None,fx=z,fy=z,interpolation=cv2.INTER_AREA);h,w=i.shape[:2]
    # the foot of every column: dark and wet toward it, and it ends in the water
    al=i[...,3];X,Y=np.meshgrid(np.arange(w),np.arange(h));foot=np.where(al.max(0)>.4,h-1-np.argmax(al[::-1]>.4,0),0).astype(np.float32);foot=cv2.GaussianBlur(foot[None],(0,0),3)[0];d=foot[None]-Y;rng=np.random.default_rng(3);wet=np.clip(1-d/(h*.13),0,1)**.9+np.clip(noise(h,w,18,rng)-.5,0,1)*np.clip(1-d/(h*.24),0,1)
    i[...,:3]*=(1-.5*np.clip(wet,0,1))[...,None];i*=np.clip(d/(4.)+.35,0,1)[...,None]
    return i,foot,al
if __name__=='__main__':
    D={};N={};V=np.zeros((1260,1700,3),np.float32)+np.array([150,118,48])/255.;x=y=rh=0
    for n in B:
        i,foot,al=cut(n);h,w=i.shape[:2];a=i[...,3:].copy();a[a<.012]=0;rgb=np.where(a>0,i[...,:3]/np.maximum(a,.004),0).clip(0,1);b=io.BytesIO();Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=86,alpha_quality=92,method=6);D[n]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
        # where it stands in the water: the pieces along its foot (middle, water line, width), as parts of the picture
        m=(a[...,0]>.4).astype(np.uint8);k,lb,st,ce=cv2.connectedComponentsWithStats(m);P=[]
        for q in range(1,k):
            if st[q,4]<h*w*.012:continue
            X0,Y0,ww,hh=st[q,:4];low=lb[int(Y0+hh*.72):Y0+hh]==q;cols=np.where(low.any(0))[0];
            # split where the foot is hollow (arches)
            for g in np.split(cols,np.where(np.diff(cols)>w*.06)[0]+1):
                if len(g)<w*.06:continue
                yy=np.percentile(foot[g],70);P.append([round(float((g[0]+g[-1])/2/w),3),round(float(yy/h),3),round(len(g)/w,3)])
        P.sort(key=lambda p:-p[2]);N[n]=dict(w=w,h=h,p=P[:5])
        if x+w>1700:x=0;y+=rh+6;rh=0
        V[y:y+h,x:x+w]=V[y:y+h,x:x+w]*(1-i[...,3:])+i[...,:3];x+=w+8;rh=max(rh,h)
    cv2.imwrite(O+'/v.jpg',V[:y+rh]*255);json.dump(D,open(O+'/reef.json','w'));json.dump(N,open(O+'/num.json','w'));print(json.dumps(N),sum(len(v) for v in D.values())/1e6)
