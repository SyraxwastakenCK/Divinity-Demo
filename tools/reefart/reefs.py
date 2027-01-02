"""sea rocks: the game's own painted rocks, enlarged, put together in groups, cut at the water, wet and dark below, with weed at the tide line.
   REEF=folder with the cut rocks (png, from the game's own sheets); writes reef.json (pictures, they are in dist/assets_31.js) and reef_num.json (their measures, REEF_ART in src/sim/reefs.js)"""
import sys,os,io,base64,json,numpy as np,cv2
D=os.environ.get('REEF','/tmp/claude-0/s/365600678939/scratchpad/reef/');Z=3
def up(n):
    a=cv2.imread(D+n+'.png',-1).astype(np.float32)/255;al=np.clip((a[...,3]-.86)/.12,0,1);b=a[...,:3]
    if n=='rock_arch':al[88:,106:157]=0;al[150:]=0;al[118:,:24]=0;al[118:,243:]=0          # the sand under the arch
    g=(b[...,1]-np.maximum(b[...,0],b[...,2])*1.02)>.03;b=np.where(g[...,None],cv2.blur(b,(25,25))*.9,b)          # no grass on a sea rock
    if os.path.exists(D+'up/'+n+'.png'):u=cv2.imread(D+'up/'+n+'.png').astype(np.float32)/255;u=cv2.resize(u,(a.shape[1]*Z,a.shape[0]*Z),interpolation=cv2.INTER_AREA);gg=cv2.resize(g.astype(np.float32),(u.shape[1],u.shape[0]));bb=cv2.resize(b,(u.shape[1],u.shape[0]),interpolation=cv2.INTER_CUBIC);u=u*(1-gg[...,None])+bb*gg[...,None]
    else:u=cv2.resize(b,None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC)
    # only the largest pieces: pebbles and crumbs of sand go
    A=cv2.resize(al,(u.shape[1],u.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1);n_,lb,st,_=cv2.connectedComponentsWithStats((A>.5).astype(np.uint8));
    for i in range(1,n_):
        if st[i,4]<A.size*.006:A[lb==i]=0
    A=np.clip((cv2.GaussianBlur(A,(0,0),1.6)-.45)*4,0,1);return np.dstack([u.clip(0,1),A])
def tone(r,t):                                   # t: target colour (bgr) at mid grey, how much
    c,k=t;l=(r[...,0]*.11+r[...,1]*.59+r[...,2]*.3)[...,None];r=r.copy();r[...,:3]=r[...,:3]*(1-k)+l*np.array(c,np.float32)*2*k;return r
rng=np.random.default_rng(5)
def noise(h,w,s):return cv2.resize(rng.random((int(h/s)+2,int(w/s)+2)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
GREY=((.47,.49,.48),.55);GREYB=((.45,.47,.48),.86);DARK=((.44,.42,.42),.5);BROWN=((.38,.43,.47),.7)
def sea(name,parts,W,H):
    """parts: (picture, x of its middle, y of its water line, scale, mirrored, part under water, tone)"""
    O=np.zeros((H,W,4),np.float32);L=[]
    for n,x,y,s,m,cut,t in parts:
        r=tone(up(n),t);ys=np.where(r[...,3].max(1)>.3)[0];xs=np.where(r[...,3].max(0)>.3)[0];r=r[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
        if m:r=r[:,::-1]
        r=cv2.resize(r,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);h,w=r.shape[:2];wl=h*(1-cut);X,Y=np.meshgrid(np.arange(w),np.arange(h));e=(X-w/2)/(w/2);line=wl-(np.abs(e)**2.4)*h*.13*(1.2-cut)+np.sin(X*.035)*h*.006+np.sin(X*.081+1)*h*.004
        d=(line-Y);r[...,3]*=np.clip(d/2+.5,0,1);wet=np.clip(1-d/(h*.2),0,1)**.8+np.clip(noise(h,w,24)-.55,0,1)*np.clip(1-d/(h*.34),0,1)
        r[...,:3]=r[...,:3]**1.16*.95*np.array([1.03,1,.97]);r[...,:3]*=(1-.6*np.clip(wet,0,1))[...,None];weed=np.clip(1-np.abs(d-h*.045)/(h*.07),0,1)*np.clip(noise(h,w,15)*1.9-.55,0,1);l=r[...,:3].mean(2,keepdims=True);r[...,:3]=r[...,:3]*(1-.62*weed[...,None])+np.array([.1,.27,.2])*(.55+l*1.6)*.62*weed[...,None]
        top=np.clip(1-Y/(h*.5),0,1)*np.clip(noise(h,w,12)*3.4-2.3,0,1)*(l[...,0]>.42);
        x0=int(x-w/2);y0=int(y-wl);r[...,:3]*=r[...,3:];L.append((n,round(x),round(y),round(w)))
        a=max(0,-y0);b=min(h,H-y0);c0=max(0,-x0);c1=min(w,W-x0);q=O[y0+a:y0+b,x0+c0:x0+c1];q[:]=r[a:b,c0:c1]+q*(1-r[a:b,c0:c1,3:])
    al=O[...,3];xs=np.where(al.max(0)>.05)[0];ys=np.where(al.max(1)>.05)[0];x0,x1,y0,y1=xs[0]-3,xs[-1]+4,ys[0]-3,ys[-1]+4;x0=max(0,x0);y0=max(0,y0);O=O[y0:y1,x0:x1]
    return name,O,[(n,x-x0,y-y0,w) for n,x,y,w in L]
S=[sea('reef_stack',[('spires_grey',330,430,.95,0,.12,GREY),('boulder_grey',560,452,.42,0,.3,GREY),('ledge_grey',160,455,.4,1,.3,GREY)],760,520),
 sea('reef_needle',[('spires_grey',250,430,.95,1,.15,DARK),('coal_med',420,452,.5,0,.25,BROWN)],640,520),
 sea('reef_shelf',[('spires_grey',400,330,.62,0,.18,GREY),('slab_grey',330,400,.72,0,.3,GREY),('boulder_pair_grey',620,420,.4,1,.3,GREY)],800,500),
 sea('reef_black',[('coal_large2',300,380,.95,0,.2,BROWN),('basalt_block',520,410,.5,0,.28,BROWN),('coal_med',110,410,.42,1,.25,BROWN)],720,480),
 sea('reef_arch',[('rock_arch',330,410,.95,0,.1,GREYB),('boulder_grey',120,425,.3,1,.3,GREY),('coal_med',238,430,.3,1,.25,BROWN),('boulder_pair_grey',590,430,.36,0,.3,GREY),('basalt_block',442,432,.22,0,.3,GREY)],760,500),
 sea('reef_low',[('ledge_grey',270,260,.5,0,.38,GREY),('basalt_block',470,285,.3,1,.35,GREY)],640,340),
 sea('reef_teeth',[('coal_med',230,250,.55,1,.25,BROWN),('spires_grey',400,270,.36,1,.2,DARK),('boulder_grey',90,275,.24,0,.35,DARK)],560,340)]
if __name__=='__main__':
    V=np.zeros((1700,1640,3),np.float32)+np.array([112,84,38])/255.;x=y=0;rh=0
    for n,o,p in S:
        h,w=o.shape[:2]
        if x+w>1640:x=0;y+=rh+10;rh=0
        V[y:y+h,x:x+w]=V[y:y+h,x:x+w]*(1-o[...,3:])+o[...,:3];x+=w+10;rh=max(rh,h)
    cv2.imwrite(D+'v.jpg',V*255)
    from PIL import Image
    A={};B={}
    for n,o,p in S:
        k=.6;q=cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);h,w=q.shape[:2];al=q[...,3:];al[al<.012]=0;rgb=np.where(al>0,q[...,:3]/np.maximum(al,.004),0).clip(0,1);b=io.BytesIO();Image.fromarray((np.dstack([rgb[...,::-1],al])*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=86,alpha_quality=90,method=6);B[n]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();A[n]=dict(w=w,h=h,p=[[round(x*k/w,3),round(y*k/h,3),round(m*k/w,3)] for _,x,y,m in p])
    json.dump(B,open(D+'reef.json','w'));json.dump(A,open(D+'reef_num.json','w'));print(A)
