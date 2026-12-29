"""The unfree do not all look alike: what is skin, hair, cloth, beard and kerchief in every frame of slm_* and slf_*.
The zones were marked by hand on the first frame of each movement and are carried to the others by optical flow; the colours of the
pixels decide the rest. Out: one grey picture for each sheet (same size): 0 nothing, 1 skin, 2 hair, 3 cloth, 4 beard (skin), 5 upper hair
(where a kerchief lies), and what is under long hair when it is cut: 6 cloth, 7 nothing, 8 skin, 9 the new outline; 10 the upper edge of the beard.   -> $S/sk/mask/*.png"""
import os,json,sys,cv2,numpy as np
from scipy import ndimage as nd
S=os.environ['S'];M=json.load(open(S+'/sk/meta.json'))
# hair: where hair may be; face: where it may not; beard; ker: hair above this line (left to right) can lie under a kerchief; prop: wood, earth
Z={
'slf_walk':dict(cut=[(38,34),(60,40),(74,40),(92,38)],hair=[[(40,45),(40,28),(50,8),(60,3),(78,3),(87,20),(84,48),(78,50),(73,48),(73,42),(78,36),(62,40),(61,43),(60,56),(54,56),(49,44)]],face=[(62,22),(72,17),(77,15),(79,22),(79,34),(75,40),(69,40),(62,35),(61,28)],ker=[(44,31),(58,22),(74,15),(88,18)]),
'slf_eat':dict(cut=[(26,40),(58,47),(76,47),(94,44)],hair=[[(28,48),(30,36),(42,22),(52,8),(66,3),(82,10),(90,28),(88,40),(85,55),(78,70),(72,68),(72,50),(76,47),(62,47),(60,50),(58,70),(52,70),(50,48),(36,44)]],face=[(61,34),(68,27),(76,23),(81,24),(82,36),(76,47),(70,48),(62,42),(60,38)],ker=[(38,32),(56,27),(74,20),(90,25)],prop=[[(70,78),(100,74),(100,100),(72,100)]]),
'slf_dig':dict(cut=[(40,34),(68,44),(82,44),(100,42)],hair=[[(44,38),(46,30),(56,18),(62,10),(74,4),(88,10),(97,24),(97,42),(90,62),(82,62),(81,52),(80,45),(70,42),(68,44),(68,62),(62,62),(60,42),(52,38)]],face=[(70,30),(76,25),(88,20),(91,24),(90,34),(84,44),(79,45),(72,40),(69,35)],ker=[(50,26),(64,24),(82,17),(97,22)],dig=1,tool=[[(56,88),(98,120),(143,125),(143,160),(96,150),(94,124),(52,92)]]),
'slf_hammer':dict(cut=[(44,46),(72,57),(84,60),(104,56)],hair=[[(46,50),(50,42),(60,32),(66,22),(80,18),(92,24),(99,36),(98,52),(96,66),(92,72),(86,72),(85,62),(84,58),(74,56),(70,60),(70,76),(63,74),(60,55),(54,50)]],face=[(72,44),(78,38),(88,35),(93,37),(92,48),(86,56),(79,60),(73,55),(71,50)],ker=[(54,42),(68,39),(86,32),(100,36)],prop=[[(56,184),(144,168),(144,208),(56,208)]],tool=[[(14,0),(42,0),(46,48),(40,50),(36,30),(26,14)]]),
'slf_lean':dict(cut=[(30,34),(56,42),(70,42),(84,44)],hair=[[(32,40),(34,32),(44,22),(50,10),(60,3),(74,6),(82,18),(79,20),(70,17),(68,22),(60,24),(56,30),(56,36),(55,40),(56,60),(50,58),(48,42),(40,38)],[(72,34),(78,28),(81,30),(79,43),(72,44)],[(70,52),(77,52),(76,60),(70,60)]],face=[(57,28),(62,25),(68,24),(74,30),(72,38),(68,42),(63,43),(58,38)],ker=[(38,29),(54,25),(68,18),(84,18)],prop=[[(56,60),(80,60),(84,130),(145,150),(145,192),(72,192)]]),
'slf_wipe':dict(cut=[(38,34),(68,42),(84,44),(94,44)],hair=[[(42,38),(46,30),(52,22),(60,10),(74,3),(88,8),(95,19),(90,18),(84,16),(78,20),(72,25),(69,30),(69,38),(66,42),(66,60),(60,58),(58,42),(52,36)],[(86,34),(90,30),(91,30),(90,40),(86,41)],[(80,50),(86,50),(86,56),(80,56)]],face=[(70,28),(76,25),(84,26),(88,32),(86,38),(80,43),(74,43),(70,36)],ker=[(48,28),(64,25),(80,18),(96,18)],prop=[[(52,160),(142,150),(142,188),(52,188)]],tool=[[(8,82),(20,82),(24,88),(10,88)],[(36,92),(66,102),(66,118),(48,114),(34,99)]]),
'slf_sleep':dict(hair=[[(83,37),(85,12),(92,7),(112,7),(121,18),(122,30),(128,36),(126,42),(114,44),(112,38),(95,38)]],face=[(91,22),(100,20),(110,22),(113,28),(110,32),(106,36),(98,37),(92,34),(90,28)],kerp=[(96,4),(124,4),(124,30),(114,30),(110,20),(98,18)]),
'slf_sleep2':dict(hair=[[(64,34),(66,10),(72,5),(92,3),(101,12),(104,26),(110,34),(108,38),(104,41),(99,40),(98,30),(90,32),(76,33),(72,38)]],face=[(74,22),(82,18),(90,20),(95,25),(94,30),(88,33),(80,34),(74,29)],kerp=[(76,2),(106,2),(106,26),(97,26),(92,18),(80,15)]),
'slm_walk':dict(hair=[[(50,36),(50,10),(60,3),(84,4),(88,14),(86,30),(80,30),(62,30),(62,38),(58,42),(55,42)]],face=[(63,24),(68,21),(80,21),(81,30),(79,38),(74,43),(66,40),(61,32),(62,26)],beard=[(62,30),(66,33),(70,35),(76,34),(80,34),(78,41),(74,44),(68,43),(61,37)],ker=[(48,24),(62,18),(76,15),(90,17)]),
'slm_eat':dict(hair=[[(33,40),(33,14),(40,5),(56,3),(70,8),(74,18),(72,30),(66,31),(60,27),(46,27),(43,33),(41,38)]],face=[(45,28),(52,25),(62,26),(68,29),(67,34),(64,42),(57,49),(50,47),(44,38),(43,32)],beard=[(43,34),(48,39),(54,41),(60,40),(65,41),(60,49),(55,51),(48,47),(43,40)],ker=[(32,24),(44,22),(58,19),(74,20)],prop=[[(49,73),(90,71),(90,98),(52,98)]]),
'slm_dig':dict(hair=[[(66,38),(65,15),(76,9),(90,9),(100,20),(99,33),(94,34),(90,30),(76,30),(73,34),(72,38)]],face=[(74,32),(80,28),(90,29),(95,33),(93,40),(86,50),(79,47),(74,40),(73,35)],beard=[(72,36),(77,41),(82,42),(91,42),(88,50),(82,52),(75,48),(72,41)],ker=[(64,29),(76,25),(88,22),(101,25)],dig=1,tool=[[(52,92),(100,124),(146,132),(146,165),(98,155),(96,128),(50,97)]]),
'slm_hammer':dict(hair=[[(69,50),(68,26),(76,20),(92,21),(103,32),(101,44),(96,46),(92,41),(78,40),(75,46),(74,50)]],face=[(76,42),(82,38),(92,40),(97,44),(95,52),(89,60),(82,60),(76,52),(75,46)],beard=[(74,47),(79,53),(83,54),(92,54),(89,61),(82,62),(76,57),(74,51)],ker=[(66,39),(78,35),(90,33),(104,36)],prop=[[(60,186),(146,170),(146,210),(60,210)]],tool=[[(20,0),(44,0),(50,48),(40,50),(36,30),(28,14)]]),
'slm_lean':dict(hair=[[(53,32),(53,10),(62,4),(78,5),(88,16),(87,28),(82,31),(76,22),(66,21),(62,27),(59,32)]],face=[(62,26),(68,21),(76,22),(81,27),(80,34),(75,43),(66,42),(61,34)],beard=[(60,30),(64,35),(68,37),(78,37),(76,44),(68,45),(61,39)],ker=[(52,23),(64,18),(76,16),(89,19)],prop=[[(60,78),(82,66),(90,130),(147,150),(147,196),(44,196),(44,184),(70,176)]]),
'slm_wipe':dict(hair=[[(62,30),(62,14),(70,5),(86,5),(97,20),(92,21),(86,17),(80,18),(78,22),(72,26),(69,30),(68,34)]],face=[(70,28),(76,24),(82,25),(88,30),(86,38),(80,45),(73,43),(69,36)],beard=[(69,33),(72,37),(76,35),(85,37),(83,44),(77,47),(71,44),(68,38)],ker=[(60,24),(72,20),(84,14),(98,16)],prop=[[(54,164),(146,152),(146,196),(54,196)]],tool=[[(8,84),(20,84),(26,92),(12,90)],[(38,94),(66,103),(66,120),(50,116),(36,101)]]),
'slm_sleep':dict(hair=[[(90,22),(92,14),(102,8),(114,9),(122,20),(122,32),(120,40),(108,41),(109,33),(113,24),(100,20),(96,20)]],face=[(93,22),(100,21),(110,23),(112,28),(108,34),(104,39),(95,37),(92,30)],beard=[(91,27),(96,28),(100,30),(102,34),(103,39),(95,39),(91,34)],kerp=[(103,6),(124,6),(124,34),(116,34),(112,22),(104,17)]),
'slm_sleep2':dict(hair=[[(72,20),(74,12),(84,4),(96,5),(105,16),(104,32),(100,31),(96,22),(84,19),(76,21)]],face=[(76,22),(84,20),(94,21),(97,27),(92,31),(84,35),(78,34),(75,28)],beard=[(74,28),(79,29),(84,31),(88,34),(84,37),(77,36),(74,32)],kerp=[(85,2),(107,2),(107,28),(99,28),(95,20),(86,15)]),
}
LIKE={'idle':'walk','sit':'walk','sit2':'walk','sit3':'walk'}
def cells(n):
    A=M[n];im=cv2.imread(S+f'/sk/{n}.webp',-1);return A,im,[im[i//A['c']*A['h']:][:A['h'],i%A['c']*A['w']:][:,:A['w']] for i in range(A['n'])]
def grey(f):
    a=f[:,:,3:4]/255.;return cv2.cvtColor((f[:,:,:3]*a+np.array([110,150,120])*(1-a)).astype(np.uint8),cv2.COLOR_BGR2GRAY)
def poly(sh,ps):
    m=np.zeros(sh,np.uint8)
    for p in ps:cv2.fillPoly(m,[np.array(p,np.int32)],255)
    return m
def shift(z,dx,dy):
    t=lambda p:[(x+dx,y+dy) for x,y in p];o={}
    for k,v in z.items():
        if k not in('prop','tool','dig'):o[k]=[t(p) for p in v] if k=='hair' else t(v)
    return o
def zones(sh,z):
    ker=z.get('kerp') or z['ker']+[(z['ker'][-1][0]+3,-40),(z['ker'][0][0]-3,-40)]
    e=[(0,0)]
    return dict(hair=poly(sh,z['hair']),face=poly(sh,[z['face']]),beard=poly(sh,[z.get('beard',e)]) if 'beard' in z else np.zeros(sh,np.uint8),ker=poly(sh,[ker]),cut=poly(sh,[z['cut']+[(z['cut'][-1][0]+6,400),(z['cut'][0][0]-6,400)]]) if 'cut' in z else np.zeros(sh,np.uint8),prop=poly(sh,z.get('prop',[])),tool=poly(sh,z.get('tool',[])))
import re
WORK=re.compile('dig|hammer|lean|wipe|eat')
def segment(f,z,name,dig,fr=0):
    al=f[:,:,3]>70;h=cv2.cvtColor(cv2.bilateralFilter(f[:,:,:3].copy(),5,22,2),cv2.COLOR_BGR2HSV_FULL).astype(float);H,s,V=h[...,0]*360/255,h[...,1]/2.55,h[...,2]/2.55
    H=np.where(H>300,H-360,H);prop=z['prop']>127
    tool=z['tool']>127;yy,xx=np.mgrid[0:al.shape[0],0:al.shape[1]]
    if dig:tool=tool|(xx>97)&(yy>120)|((xx>57)&(yy>172) if 2<=fr<=8 else (xx>93)&(yy>158))
    work=bool(WORK.search(name));low=33+np.clip((70-V)*.25,0,8)+np.maximum(0,H-22)*1.2 if work else 33.5+np.maximum(0,H-22)
    hand=(H>=8)&(H<=23.5)&(V>=58)&(s<58)
    if re.search('hammer|wipe',name):hand&=xx<92
    lit=al&(H>=6)&(H<=27.5)&(s>=low)&(s<66)&(V>=50)&(~prop|hand)&(~tool|bool(dig)&hand&(s<47)&(xx<97)&(yy<150))
    lit=nd.binary_opening(lit,np.ones((2,2)))
    lab,n=nd.label(lit,np.ones((3,3)));sz=nd.sum(lit,lab,range(n+1));lit&=sz[lab]>=9
    face=z['face']>127
    # hair: dark brown inside its zone, neither skin nor cloth
    zone=(z['hair']>127)&~face
    pale=(s<30)&(V>45)
    hair=al&zone&~pale&(V<66)&~(lit&(V>58)&((s<47)|(H<21)))&~((V>50)&(H<19.5)&(s<52))
    hair=nd.binary_opening(hair,np.ones((2,2)))|hair&nd.binary_dilation(nd.binary_opening(hair,np.ones((2,2))),np.ones((3,3)))
    lab,n=nd.label(hair,np.ones((3,3)));sz=nd.sum(hair,lab,range(n+1));hair&=sz[lab]>=14
    hair|=nd.binary_closing(hair,np.ones((3,3)))&al&zone&~lit
    # skin: the lit parts and the shade next to them
    dark=al&~hair&~prop&~tool&(H>=-4)&(H<=29)&(s>=33)&(V>=22)&(V<62)
    skin=lit&~hair
    for _ in range(3):skin|=dark&nd.binary_dilation(skin,np.ones((3,3)))
    more=al&~hair&~prop&~tool&(H>=2)&((H<=26)&(s>=low-2)&(V>=48) if work else (H<=30)&(s>=29)&(V>=51))
    for _ in range(12):skin|=more&nd.binary_dilation(skin,np.ones((3,3)))
    skin|=face&al&(s>20)&(V>14)&~hair
    cloth=al&~skin&~hair&~prop&(s<40)&(s>(14 if WORK.search(name) else 5))&(V>30)&(H>=22)&(H<=62)
    lab,n=nd.label(nd.binary_opening(cloth,np.ones((2,2))));sz=nd.sum(cloth,lab,range(n+1));big=sz[lab]>=60;big[lab==0]=0;cloth&=nd.binary_dilation(big,np.ones((3,3)))
    if name=='slf_dig' and 2<=fr<=6:   # her upper hand lies in the shade
        q=nd.binary_opening(al&~hair&(xx>=26)&(xx<=50)&(yy>=57)&(yy<=78)&(H<=25)&(s>=24)&(V>=40),np.ones((2,2)));skin|=q;cloth&=~q
    # spots on an arm or a leg are skin as well
    for w in(cloth,al&~cloth&~skin&~hair&~prop&~tool&(V>30)):
        lab,n=nd.label(w)
        for q in range(1,n+1):
            c=lab==q;k=int(c.sum())
            if k>170:continue
            ring=nd.binary_dilation(c,np.ones((3,3)),iterations=2)&~c&al
            if ring.sum() and (skin&ring).sum()/ring.sum()>(.62 if s[c].mean()>20 else .85):skin|=c;cloth&=~c
    if work:   # and spots on the cloth are cloth
        lab,n=nd.label(skin&~face)
        for q in range(1,n+1):
            c=lab==q
            if c.sum()>(260 if name[2]=='f' else 45):continue
            ring=nd.binary_dilation(c,np.ones((3,3)),iterations=2)&~c&al
            if (cloth&ring).sum()>.55*max(1,ring.sum()):cloth|=c;skin&=~c
    o=np.zeros(al.shape,np.uint8);o[cloth]=3;o[skin]=1;o[hair]=2
    # little holes: what most of the neighbours are
    for _ in range(2):
        c=np.stack([nd.uniform_filter((o==k).astype(float),3) for k in(1,2,3)]);b=c.argmax(0)+1;m=c.max(0);o=np.where((o==0)&al&(m>.6)&~prop&~(tool&(b==1)),b,o).astype(np.uint8)
    bz=z['beard']>127;o[(o==1)&bz]=4;o[(o==4)&(nd.distance_transform_edt(bz)<=2.2)&nd.binary_dilation((o==1)&face,np.ones((3,3)),iterations=3)]=10;o0=np.where(o==10,4,o);o[(o==2)&(z['ker']>127)]=5
    male=name[2]=='m'
    if male and True:   # cut short: the outline comes nearer to the head
        d=nd.distance_transform_edt(np.pad(al,1,constant_values=True))[1:-1,1:-1];rim=al&(z['hair']>127)&~face&(z['ker']>127)&((o==5)|(V<34));o[o==5]=2;o[rim&(d<=2.3)]=7;o[rim&(d>2.3)&(d<=3.5)]=9
    elif (z['cut']>127).any():
        st=(o0==2)&(z['cut']>127);g=nd.binary_dilation(st,np.ones((3,3)),iterations=2)&al&((o0==0)&(V<40)|st)&(z['cut']>127);D=[nd.distance_transform_edt(~w) for w in((o0==3),~al,(o0==1)|(o0==4))];D[1]=D[1]*.45-1.2;k=np.argmin(D,0);o[g&(k==0)]=6;o[g&(k==1)]=7;o[g&(k==2)]=8
        rest=nd.binary_dilation(g,np.ones((3,3)))&((o==2)|(o==5));o[rest]=9
    faint=(f[:,:,3]>0)&~al;o[faint&nd.binary_dilation(o==7,np.ones((3,3)),iterations=3)]=7
    return o,al
def run(n):
    A,im,F=cells(n);g,a=n.split('_');sh=(A['h'],A['w'])
    if a in LIKE:
        b=g+'_'+LIKE[a];B,_,G=cells(b);x0,y0,x1,y1=(38,2,90,48);T=G[0][y0:y1,x0:x1];best=None
        q=np.pad(grey(F[0]),((0,0),(20,20)),constant_values=int(grey(np.zeros((1,1,4),np.uint8))[0,0]));r=cv2.matchTemplate(q[:80],grey(T),cv2.TM_CCOEFF_NORMED);_,v,_,l=cv2.minMaxLoc(r);z=shift(Z[b],l[0]-20-x0,l[1]-y0);print(n,'like',b,'%.2f'%v,l[0]-20-x0,l[1]-y0)
    else:z=Z[n]
    z0=zones(sh,z);out=np.zeros(im.shape[:2],np.uint8);dis=cv2.DISOpticalFlow_create(2);dis.setFinestScale(0);g0=grey(F[0]);yy,xx=np.mgrid[0:sh[0],0:sh[1]].astype(np.float32);U=[]
    # from the first frame outwards, step by step both ways round; each step warps the zones of its neighbour
    Zs={0:z0};N=A['n'];order=[]
    for k in range(1,N//2+1):
        order.append((k,k-1))
        if N-k>k:order.append((N-k,(N-k+1)%N))
    fc=np.array(z['face']);x0,y0=np.maximum(0,fc.min(0)-[16,18]);x1,y1=np.minimum([sh[1],sh[0]],fc.max(0)+[10,8]);T=g0[y0:y1,x0:x1];off={0:(0,0)};P=34
    for i,j in order:
        q=np.pad(grey(F[i]),P,constant_values=int(g0[0,0]));r=cv2.matchTemplate(q,T,cv2.TM_CCOEFF_NORMED);px,py=off[j];Y,X=np.mgrid[0:r.shape[0],0:r.shape[1]];w=r-.0045*np.hypot(X-P-x0-px,Y-P-y0-py)-.002*np.hypot(X-P-x0,Y-P-y0);w[(abs(X-P-x0)>26)|(abs(Y-P-y0)>26)]=-9;cy,cx=np.unravel_index(w.argmax(),w.shape);off[i]=(int(cx-P-x0),int(cy-P-y0))
        dx,dy=off[i];W=np.float32([[1,0,dx],[0,1,dy]]);sf={k:cv2.warpAffine(z0[k],W,(sh[1],sh[0])) for k in('hair','face','beard','ker','cut')};b=cv2.warpAffine(F[0],W,(sh[1],sh[0]));fl=cv2.GaussianBlur(dis.calc(grey(F[i]),grey(b),None),(0,0),4);mg=np.hypot(fl[...,0],fl[...,1]);fl*=np.minimum(1,3/np.maximum(mg,.01))[...,None]
        Zs[i]={k:cv2.remap(v,xx+fl[...,0],yy+fl[...,1],cv2.INTER_LINEAR) for k,v in sf.items()};fl=dis.calc(grey(F[i]),grey(F[j]),None);Zs[i]['tool']=cv2.remap(Zs[j]['tool'],xx+fl[...,0],yy+fl[...,1],cv2.INTER_LINEAR);Zs[i]['prop']=z0['prop']
    if max(map(abs,sum(off.values(),())))>2:print(n,[off[i] for i in range(N)])
    for i,f in enumerate(F):
        o,_=segment(f,Zs[i],n,z.get('dig'),i);y,x=i//A['c']*A['h'],i%A['c']*A['w'];d=out[y:y+sh[0],x:x+sh[1]];d[:]=o[:d.shape[0],:d.shape[1]]
    if re.match('slm_(eat|dig|hammer|lean|wipe)',n):
        W=cv2.imread(S+f'/sk/{n}.webp',-1);t=trousers(W[...,[2,1,0]].astype(float),W[...,3],out,n);out[t]=11
    os.makedirs(S+'/sk/mask',exist_ok=True);cv2.imwrite(S+f'/sk/mask/{n}.png',out);return n
def trousers(r,a,m,n):
    """11: his trousers, brown in the working pictures and off-white in the others; the game gives them the colour of the others"""
    c=m==3;L=r@np.array([.3,.55,.15]);hi=nd.percentile_filter(np.where(c&(a>200),L,0),85,size=11);d=c&(hi<(134 if n=='slm_eat' else 139))
    d=c&(nd.uniform_filter(d.astype(float),7)/np.maximum(nd.uniform_filter(c.astype(float),7),1e-3)>.5)
    l,k=nd.label(d);d&=(nd.sum(d,l,range(k+1))>90)[l];u=c&~d;l,k=nd.label(u);return d|u&(nd.sum(u,l,range(k+1))<60)[l]
def join():
    """masks -> dist/assets_14.js (mask_slm_walk ...); $S/sk/*.webp and meta.json are the sheets of dist/assets_14.js itself"""
    import base64
    p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','dist','assets_14.js');t=open(p).read();i=t.index('{',t.index('||{}')+4);P=json.loads(t[i:t.rindex('}')+1]);n0=len(t)
    for n in M:P['mask_'+n]='data:image/png;base64,'+base64.b64encode(cv2.imencode('.png',cv2.imread(S+f'/sk/mask/{n}.png',0)*20,[cv2.IMWRITE_PNG_COMPRESSION,9])[1]).decode()
    open(p,'w').write(t[:i]+json.dumps(P,separators=(',',':'))+');\n');print(len(P),n0,os.path.getsize(p))
if __name__=='__main__':
    a=sys.argv[1:]
    if a==['join']:join()
    else:
        for n in(a or M):run(n)
