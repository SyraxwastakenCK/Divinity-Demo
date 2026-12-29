"""the loose pieces of the drawn blows (burst, cracked ground, roots, sweep, splash) and the four towers -> mk/x_*.png + mk/x.json"""
from mposes import *
import giant,tree,json
X_={}
def save(n,im,**k):
    ys,xs=np.where(im[...,3]>.02);x0,x1,y0,y1=max(0,xs.min()-2),xs.max()+3,max(0,ys.min()-2),ys.max()+3;cv2.imwrite(M+f'x_{n}.png',(un(im)[y0:y1,x0:x1]));return x0,y0,x1-x0,y1-y0
# --- the flash of the fist (light: added to the picture)
im=ld('ga_punch3');h=giant.burst(im).astype(np.float32);h=cv2.GaussianBlur(h,(0,0),.8)[...,None];y,x=np.mgrid[:im.shape[0],:im.shape[1]];h=h*(y<380)[...,None]*(x>428)[...,None];b=save('burst',im*h);X_['burst']=dict(ax=(541-b[0]),ay=(260-b[1]),s=.92)
# --- broken ground
im=ld('ga_slam3');P=giant.B['ga_slam3'];body=mask(im.shape,P,1.5);kn=mask(im.shape,[(150,330),(205,325),(230,395),(165,400),(140,385)],2);g=im*(1-body)*(1-kn);Y=y[:im.shape[0],:1] if 0 else np.arange(im.shape[0])[:,None,None];g=g*sv((Y-338)/14);b=save('crack',g);X_['crack']=dict(ax=302-b[0],ay=425-b[1],s=.92)
# --- roots
im=ld('ta_root4');R4=[(188,275),(130,250),(130,50),(240,10),(430,30),(440,205),(385,262),(362,300),(372,340),(352,372),(362,392),(345,420),(322,430),(300,452),(262,452),(240,420),(205,412),(200,372),(182,330),(186,300)];body=mask(im.shape,R4,1.5)
c=im[...,:3]/np.maximum(im[...,3:],.01);sm_=cv2.dilate(((c.min(2)>.42)&(c.max(2)-c.min(2)<.2)).astype(np.uint8),np.ones((3,3),np.uint8));sm_=cv2.morphologyEx(sm_,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)).astype(np.float32);g=im*(1-body)*(1-.85*cv2.GaussianBlur(sm_,(0,0),1))[...,None]*(1-mask(im.shape,[(60,330),(150,330),(190,390),(180,440),(60,440)],2)*0)
b=save('roots',g);X_['roots']=dict(ax=293-b[0],ay=455-b[1],s=.70)
# --- the sweep of the claws
im=ld('ta_claw3');c=im[...,:3]/np.maximum(im[...,3:],.01);w=((c[...,1]>.52)&(c[...,1]>c[...,0]*1.05)&(c[...,2]>.46)&(c[...,2]-c[...,0]<.32)&(np.abs(c[...,1]-c[...,2])<.13))|(im[...,3]<.75)&(c[...,1]>.4);y,x=np.mgrid[:im.shape[0],:im.shape[1]];z=mask(im.shape,[(90,340),(230,355),(330,318),(400,262),(438,226),(470,190),(500,130),(470,60),(400,35),(440,30),(560,60),(570,240),(470,330),(330,370),(200,372),(90,360)],1)[...,0];w=cv2.GaussianBlur(cv2.morphologyEx((w*(z>.5)).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),.8);b=save('sweep',im*w[...,None]);X_['sweep']=dict(ax=300-b[0],ay=290-b[1],s=.727)
# --- water breaking
im=ld('sa_blast3');b=save('splash',im*mask(im.shape,[(410,40),(660,40),(660,260),(440,260),(500,200),(470,150),(500,95)],2));X_['splash']=dict(ax=560-b[0],ay=150-b[1],s=1)
# --- towers: [flames], [banners: polygon, axis, hinge]
TW={'tw_a1':dict(base=(328,494),fl=[(291,99,24),(361,97,24)],hot=[(273,56,310,102),(343,56,380,102)],ban=[([(170,340),(186,372),(190,396),(160,404),(146,414),(118,414),(118,372),(150,350)],'x'),([(462,290),(478,284),(500,306),(545,306),(545,350),(500,362),(480,350),(463,342)],'x')]),
'tw_a2':dict(base=(336,486),fl=[(259,91,28),(336,97,46),(413,89,28)],hot=[(240,40,279,97),(308,8,365,103),(394,38,433,95)],ban=[([(438,196),(440,206),(449,215),(461,254),(480,272),(512,312),(528,312),(532,160),(500,164)],'y')]),
'tw_b1':dict(base=(319,484),fl=[(224,242,28),(319,264,26),(412,242,28)],hot=[(206,198,244,250),(300,216,338,272),(393,198,432,250)],ban=[([(321,14),(345,12),(372,22),(432,22),(432,60),(372,70),(345,60),(321,54)],'x')]),
'tw_b2':dict(base=(341,486),fl=[(341,103,50),(390,102,22)],hot=[(304,0,380,108),(376,56,410,108)],ban=[([(443,187),(486,169),(510,166),(524,232),(514,284),(478,242),(459,230),(446,207)],'y')])}
for n,D in TW.items():
    im=ld(n);c=im[...,:3]/np.maximum(im[...,3:],.01);y,x=np.mgrid[:im.shape[0],:im.shape[1]];hot=(c[...,2]>.72)&(c[...,1]>.36)&(c[...,0]<.75);warm=(c[...,2]>c[...,0]*1.5)&(c[...,2]>.58)
    m=np.zeros(im.shape[:2],bool)
    for x0,y0,x1,y1 in D['hot']:m|=hot&(x>=x0)&(x<=x1)&(y>=y0)&(y<=y1)
    # windows and cracks that glow
    red=((c[...,2]>c[...,1]*1.35)&(c[...,2]>.45)&~m&(im[...,3]>.5));red=cv2.morphologyEx(red.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8)).astype(np.float32);r=im*red[...,None]
    o=im.copy()
    B=[]
    for i,(P,ax) in enumerate(D['ban']):
        k=mask(im.shape,P,1);l=o*k;o=o*(1-k);b=save(f'{n}_b{i}',l);B.append(dict(x=b[0]-D['base'][0],y=b[1]-D['base'][1],w=b[2],h=b[3],ax=ax))
    top={'tw_a1':175,'tw_a2':185,'tw_b1':150,'tw_b2':165}[n];rng=np.random.RandomState(7);xx=np.arange(im.shape[1]);nz=np.interp(xx,np.arange(99)*22,rng.uniform(-26,30,99));nz=np.round(nz/9)*9+np.interp(xx,np.arange(299)*7,rng.uniform(-5,5,299));u_=o[...,:3]/np.maximum(o[...,3:],.01);L_=u_.mean(2,keepdims=True);hotw=((u_[...,2]>u_[...,1]*1.3)&(u_[...,2]>.4))[...,None];q=np.where(hotw,L_*.22,u_*.55+L_*.33);
    if n=='tw_b1':
        z=(y<240)&(((x>200)&(x<248))|((x>388)&(x<438)))
    else:z=np.zeros(im.shape[:2],bool)
    q=np.where((L_>.62)&(y<300)[...,None],.13,q);cutl=(~z)&(y>top+nz[None,:]+30*np.abs(np.sin(xx/47.))[None,:]);cutl=cutl.astype(np.uint8);dead=np.dstack([q,np.ones(im.shape[:2])]).astype(np.float32)*o[...,3:]*cv2.GaussianBlur(cutl.astype(np.float32),(0,0),.6)[...,None];n_,Lb,S_,_=cv2.connectedComponentsWithStats((dead[...,3]>.3).astype(np.uint8));dead*=cv2.dilate((Lb==1+np.argmax(S_[1:,4])).astype(np.uint8),np.ones((3,3),np.uint8))[...,None]
    b=save(n,o);cv2.imwrite(M+f'x_{n}_r.png',un(dead)[b[1]:b[1]+b[3],b[0]:b[0]+b[2]]);ys,xs=np.where(o[...,3]>.02);cv2.imwrite(M+f'x_{n}_g.png',un(cv2.GaussianBlur(r,(0,0),.6))[b[1]:b[1]+b[3],b[0]:b[0]+b[2]]);X_[n]=dict(ax=D['base'][0]-b[0],ay=D['base'][1]-b[1],s=1,fl=[(q[0]-D['base'][0],q[1]-D['base'][1],q[2]) for q in D['fl']],ban=B,h=D['base'][1])
json.dump({k:{a:(v if not isinstance(v,np.integer) else int(v)) for a,v in d.items()} for k,d in X_.items()},open(M+'x.json','w'),default=int)
L=[ld('x_'+n) for n in('burst','crack','roots','sweep','splash','tw_a1','tw_a2','tw_b1','tw_b2','tw_a1_g','tw_b2_g','tw_a2_b0')];H=max(l.shape[0] for l in L);W=max(l.shape[1] for l in L);look([np.pad(l,((0,H-l.shape[0]),(0,W-l.shape[1]),(0,0))) for l in L],'va.png',5,.8)
