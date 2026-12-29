"""Twelve animals that had one standing picture and a rough strip for the walk: horse, cow, sheep, pig, boar, bears, foxes, badger, raccoon.
   The legs are cut from the standing drawing and stepped with real footfalls (tools/holytool/puppet.py, the class made for the wolf and the stag), the trunk
   gives, head and tail follow. Joints are in the pixels of the drawing (150 high). The animals are seen a little from the front, so the ground they cover
   runs down to the left: sl.   quad.py name ...  -> parts/<name>_<movement>.pkl and a strip to look at;   quad.py view name ... only the strip"""
import os,sys,json,glob,pickle,io,base64
H0=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H0+'/../slaveart')
from walk import *
from scipy import ndimage as nd
import re
from PIL import Image
S=os.environ.get('ANIMALS','/tmp/claude-0/s/365600678939/scratchpad/an')+'/'
_=open(H0+'/../holytool/puppet.py').read();W,H,GY=520,400,330;full=None
exec(_[_.index('def splat('):_.index('def headswap(')],globals())
sn=lambda u:np.sin(2*np.pi*u);TAU=2*np.pi
OX,OY=70,40   # where the drawing lies on the canvas, in its pixels
A=dict(
 horse_saddled=dict(nf=[(58,62),(62,88),(65,112),(64,132),(59,140)],ff=[(46,68),(47,90),(49,112),(49,127),(43,133)],nh=[(118,45),(114,66),(127,90),(126,110),(121,120)],fh=[(106,60),(103,76),(108,87),(103,106),(97,115)],
  B=dict(head=((14,50),(28,22)),neck=((32,38),(56,40)),breast=((42,66),(56,80)),chest=((64,80),(66,48)),back=((76,38),(102,38)),belly=((76,82),(98,76)),rump=((108,32),(126,45)),tail=((129,38),(133,62)),tip=((133,64),(136,94))),
  cut=(90,90,84,82),line=[(0,100),(36,84),(45,88),(56,90),(70,88),(82,86),(94,85),(97,79),(106,70),(112,72),(122,84),(132,86),(145,100)],fur=(13,10,11),kind='horse'),
 horse_spotted=dict(nf=[(60,60),(65,86),(66,110),(66,132),(61,140)],ff=[(46,64),(46,88),(49,112),(49,128),(44,134)],nh=[(120,45),(114,66),(126,90),(125,110),(121,120)],fh=[(106,58),(102,76),(107,86),(102,106),(96,115)],
  B=dict(head=((12,50),(28,22)),neck=((34,36),(58,34)),breast=((40,62),(54,78)),chest=((64,78),(66,46)),back=((78,40),(102,36)),belly=((76,82),(98,74)),rump=((110,30),(126,44)),tail=((130,36),(136,62)),tip=((137,64),(143,94))),
  cut=(88,88,83,80),line=[(0,100),(38,82),(46,87),(58,88),(68,86),(80,84),(94,78),(106,68),(112,68),(121,82),(132,86),(152,100)],fur=(13,10,11),kind='horse'),
 cow=dict(nf=[(80,58),(86,88),(83,112),(83,132),(80,140)],ff=[(62,66),(63,92),(63,112),(62,126),(58,133)],nh=[(148,40),(146,68),(156,88),(154,106),(151,115)],fh=[(132,58),(127,80),(130,90),(126,102),(123,109)],
  B=dict(head=((18,66),(34,28)),neck=((50,46),(66,42)),breast=((50,70),(66,88)),chest=((84,80),(84,40)),back=((100,40),(132,30)),belly=((100,84),(122,78)),rump=((140,24),(158,40)),tail=((164,30),(167,60)),tip=((167,62),(169,84))),
  cut=(94,97,86,87),line=[(0,110),(44,74),(54,90),(66,97),(80,94),(92,87),(110,88),(122,85),(128,87),(142,88),(147,76),(152,84),(160,86),(166,92),(177,110)],fur=(14,11,12),kind='cow'),
 sheep=dict(nf=[(70,66),(73,94),(73,112),(73,130),(70,137)],ff=[(50,70),(51,92),(53,110),(52,124),(49,130)],nh=[(134,50),(130,74),(139,92),(138,108),(134,118)],fh=[(118,60),(114,80),(115,92),(112,104),(107,109)],
  B=dict(head=((20,44),(34,16)),neck=((44,32),(60,36)),breast=((38,62),(52,86)),chest=((76,84),(76,40)),back=((92,36),(124,30)),belly=((92,82),(112,76)),rump=((132,30),(146,48))),
  cut=(100,97,86,84),line=[(0,110),(34,88),(46,96),(62,98),(72,100),(82,99),(90,91),(104,91),(116,83),(124,81),(132,85),(142,87),(156,110)],fur=(11,9,10),kind='cow'),
 pig=dict(nf=[(82,66),(86,92),(84,114),(83,128),(79,136)],ff=[(54,80),(55,98),(56,112),(56,122),(52,127)],nh=[(146,50),(142,74),(152,92),(150,106),(146,113)],fh=[(128,66),(124,84),(127,93),(124,100),(119,105)],
  B=dict(head=((14,88),(44,56)),neck=((60,56),(74,50)),breast=((58,84),(70,92)),chest=((90,86),(92,40)),back=((106,34),(134,30)),belly=((104,90),(124,78)),rump=((144,28),(162,48)),tail=((152,16),(162,14))),
  cut=(104,102,88,89),line=[(0,110),(14,99),(36,103),(50,101),(68,101),(74,102),(96,98),(112,94),(124,88),(132,84),(138,78),(146,86),(158,86),(174,110)],fur=(15,12,12),kind='pig'),
 boar=dict(nf=[(88,62),(90,94),(90,114),(88,130),(82,138)],ff=[(62,76),(61,98),(61,114),(60,124),(54,129)],nh=[(146,50),(140,74),(154,90),(153,106),(149,115)],fh=[(130,66),(125,84),(128,92),(123,104),(117,109)],
  B=dict(head=((10,92),(44,50)),neck=((58,50),(76,44)),breast=((64,84),(76,92)),chest=((92,84),(94,36)),back=((108,30),(134,26)),belly=((106,86),(126,76)),rump=((142,28),(158,44)),tail=((160,34),(170,54)),tip=((170,56),(174,74))),
  cut=(102,100,88,90),line=[(0,110),(10,100),(28,104),(40,102),(54,98),(70,98),(78,100),(98,98),(102,94),(122,91),(130,82),(135,78),(148,86),(159,86),(170,80),(181,110)],fur=(16,12,13),kind='pig'),
 brown_bear=dict(nf=[(80,64),(84,94),(84,114),(80,130),(66,138)],ff=[(48,74),(47,96),(46,110),(42,122),(30,127)],nh=[(140,50),(134,76),(146,96),(142,108),(130,115)],fh=[(118,66),(112,84),(110,94),(108,102),(102,106)],
  B=dict(head=((14,76),(36,46)),neck=((50,50),(66,44)),breast=((50,76),(66,88)),chest=((86,84),(88,36)),back=((102,34),(128,26)),belly=((104,84),(122,76)),rump=((138,28),(154,48))),
  cut=(102,90,96,90),line=[(0,110),(6,87),(30,87),(36,87),(60,94),(68,100),(98,96),(100,92),(110,91),(122,89),(126,90),(140,94),(156,94),(164,110)],fur=(27,24,24),kind='bear'),
 black_bear=dict(nf=[(82,64),(84,94),(84,114),(81,130),(66,138)],ff=[(50,74),(51,96),(50,110),(47,122),(33,128)],nh=[(138,48),(132,76),(143,96),(140,108),(128,115)],fh=[(118,66),(112,84),(110,94),(108,102),(102,106)],
  B=dict(head=((12,76),(36,46)),neck=((50,50),(66,44)),breast=((50,76),(66,88)),chest=((86,84),(88,36)),back=((102,34),(128,26)),belly=((104,84),(122,76)),rump=((138,28),(152,48))),
  cut=(102,90,96,90),line=[(0,110),(6,86),(28,86),(36,86),(60,94),(68,100),(98,96),(100,92),(110,91),(120,88),(126,90),(140,94),(154,94),(162,110)],fur=(27,24,24),kind='bear'),
 red_fox=dict(nf=[(72,62),(73,88),(73,112),(72,130),(66,137)],ff=[(54,68),(53,92),(53,112),(51,126),(43,130)],nh=[(134,48),(122,76),(140,92),(138,112),(131,120)],fh=[(118,62),(108,80),(115,92),(109,106),(101,112)],
  B=dict(head=((18,56),(38,26)),neck=((50,40),(62,44)),breast=((40,68),(54,82)),chest=((72,80),(76,46)),back=((88,42),(112,36)),belly=((84,82),(104,76)),rump=((120,34),(134,46)),tail=((142,46),(160,66)),tip=((162,68),(186,86))),
  cut=(92,92,90,82),line=[(0,110),(24,62),(32,76),(44,88),(60,91),(66,90),(74,90),(80,88),(100,82),(113,72),(118,78),(130,88),(140,88),(146,86),(160,94),(190,95),(199,110)],fur=(11,8,9),kind='fox'),
 arctic_fox=dict(nf=[(72,62),(72,92),(71,112),(71,128),(65,138)],ff=[(52,70),(49,94),(48,110),(46,120),(39,126)],nh=[(132,50),(120,78),(138,94),(136,108),(127,117)],fh=[(116,62),(108,84),(112,92),(106,104),(97,110)],
  B=dict(head=((16,58),(38,24)),neck=((52,38),(64,40)),breast=((38,70),(54,86)),chest=((72,84),(76,46)),back=((88,40),(112,32)),belly=((86,84),(106,76)),rump=((122,32),(136,46)),tail=((142,46),(158,66)),tip=((160,68),(190,76))),
  cut=(99,96,96,88),line=[(0,110),(20,64),(30,82),(42,93),(56,97),(66,98),(78,98),(84,92),(100,86),(111,81),(118,88),(128,98),(140,92),(150,93),(170,95),(204,110)],fur=(12,9,10),kind='fox'),
 badger=dict(nf=[(98,66),(96,94),(94,114),(90,126),(72,134)],ff=[(62,78),(60,96),(58,108),(54,118),(41,124)],nh=[(160,54),(152,78),(166,96),(162,104),(148,110)],fh=[(136,66),(128,84),(126,92),(122,96),(116,100)],
  B=dict(head=((12,92),(44,60)),neck=((60,62),(80,58)),breast=((66,84),(84,90)),chest=((104,84),(106,40)),back=((120,36),(146,28)),belly=((118,88),(138,80)),rump=((156,30),(172,52)),tail=((180,60),(202,74))),
  cut=(98,94,94,93),line=[(0,110),(10,101),(24,103),(46,92),(60,90),(72,98),(80,98),(112,95),(116,94),(136,90),(145,88),(150,94),(174,92),(178,83),(206,90),(215,110)],fur=(24,20,18),kind='bear'),
 raccoon=dict(nf=[(84,70),(78,96),(76,112),(72,126),(61,136)],ff=[(56,78),(50,98),(50,110),(47,120),(36,126)],nh=[(132,60),(122,86),(138,102),(132,112),(119,119)],fh=[(112,74),(106,90),(108,98),(102,104),(95,108)],
  B=dict(head=((28,84),(52,50)),neck=((66,56),(80,50)),breast=((58,80),(72,92)),chest=((88,84),(92,40)),back=((104,34),(124,26)),belly=((98,86),(112,80)),rump=((132,30),(146,56)),tail=((152,66),(170,74)),tip=((172,76),(192,84))),
  cut=(102,96,102,97),line=[(0,110),(28,92),(40,92),(54,96),(62,98),(84,104),(96,98),(100,94),(114,94),(118,98),(130,104),(140,102),(146,86),(170,94),(190,94),(205,110)],fur=(16,12,12),kind='fox'))
A.update(
 rabbit=dict(nf=[(62,84),(66,104),(64,118),(62,128),(52,135)],ff=[(44,86),(46,104),(46,116),(45,124),(37,130)],nh=[(106,82),(92,106),(116,122),(94,129),(82,132)],fh=[(98,80),(86,102),(108,118),(86,125),(74,128)],
  B=dict(ears=((58,40),(66,16)),head=((22,76),(52,56)),neck=((54,78),(62,66)),breast=((36,90),(48,108)),chest=((66,104),(66,74)),back=((78,72),(98,68)),belly=((76,112),(90,112)),rump=((104,66),(120,90)),tail=((126,104),(131,112))),
  cut=(112,110,108,108),line=[(0,125),(30,100),(40,112),(56,114),(70,114),(80,118),(100,122),(120,122),(142,130)],fur=(12,10,9),kind='hop',far=1),
 hare=dict(nf=[(48,84),(52,106),(48,120),(46,130),(39,136)],ff=[(36,84),(38,104),(35,118),(33,126),(28,131)],nh=[(88,82),(76,108),(96,122),(76,130),(66,134)],fh=[(80,80),(68,104),(88,118),(56,124),(46,125)],
  B=dict(ears=((44,36),(52,14)),head=((18,66),(38,50)),neck=((38,74),(48,64)),breast=((26,86),(36,100)),chest=((52,100),(52,72)),back=((62,72),(80,72)),belly=((58,110),(72,112)),rump=((88,72),(99,92)),tail=((101,108),(107,110))),
  cut=(108,106,112,114),line=[(0,125),(24,100),(34,104),(44,108),(56,112),(66,116),(84,122),(98,122),(114,130)],fur=(9,8,8),kind='hop'),
 hedgehog=dict(nf=[(94,100),(92,112),(90,120),(86,126),(77,132)],ff=[(62,98),(61,106),(60,112),(56,117),(47,121)],nh=[(150,94),(150,104),(148,110),(143,116),(135,120)],fh=[(138,92),(138,100),(136,106),(131,112),(123,116)],
  B=dict(head=((24,104),(48,88)),neck=((64,86),(72,64)),breast=((72,100),(84,106)),chest=((92,92),(92,46)),back=((104,40),(124,36)),belly=((108,100),(126,100)),rump=((140,50),(156,78))),
  cut=(112,108,109,106),line=[(0,125),(18,109),(36,112),(52,108),(70,110),(86,113),(100,117),(130,112),(150,110),(164,104),(180,115)],fur=(13,11,11),kind='hog'))
# walk and run by build: s, lift as shares of the length of the leg; how far head, trunk and tail go
KIND=dict(horse=dict(w=(.25,.13),r=(.46,.27),bob=1,flex=1.6,nod=2.4,pitch=4.5,up=7),cow=dict(w=(.23,.11),r=(.36,.2),bob=.9,flex=1.2,nod=1.6,pitch=3.5,up=5),pig=dict(w=(.25,.14),r=(.42,.24),bob=1,flex=1.6,nod=1.5,pitch=4,up=5),
 bear=dict(w=(.25,.1),r=(.4,.15),bob=1.2,flex=3.2,nod=2.2,pitch=5,up=6),hop=dict(w=(.2,.1),r=(.3,.2),bob=1,flex=2,nod=2,pitch=4,up=4),hog=dict(w=(.3,.2),r=(.42,.3),bob=1,flex=1.5,nod=2.5,pitch=3,up=3),fox=dict(w=(.27,.17),r=(.52,.3),bob=1,flex=4.5,nod=1.5,pitch=5,up=7))
pic=lambda k:np.array(Image.open(glob.glob(S+'src/'+k+'.*')[0]).convert('RGBA')).astype(np.float32)[...,[2,1,0,3]]/255
def big(p):
    p=p.copy();p[...,:3]*=p[...,3:];return cv2.warpAffine(p,np.float32([[4,0,4*OX+1.5],[0,4,4*OY+1.5]]),(2*W,2*H),flags=cv2.INTER_CUBIC).clip(0,1)
U=lambda p:((p[0]+OX)*2,(p[1]+OY)*2)
def fringe(p,reach):
    """a light rim or a white patch left round the drawing by the old cut: what is near white and hangs together with the outside goes, down to the drawn outline"""
    a=p[...,3];lo=p[...,:3].min(-1);wh=(lo>.7)&(p[...,:3].max(-1)-lo<.14);out=a<.35;z=out.copy()
    for i in range(reach):z=z|(nd.binary_dilation(z)&(wh|(a<.35)))
    low=np.arange(p.shape[0])[:,None]>p.shape[0]*.5;pure=(lo>.925)&low   # a painted patch of light between the legs
    for i in range(70):z=z|(nd.binary_dilation(z)&pure)
    for i in range(2):z=z|(nd.binary_dilation(z)&wh&low)
    k=cv2.GaussianBlur((z&~out).astype(np.float32),(0,0),.5);p=p.copy();p[...,3]=a*(1-np.where(z,1,np.minimum(k*.8,1)));return p
class Quad:
    def __init__(s,name):
        a=A[name];s.a=a;J={q:[U(p) for p in a[q]] for q in('nf','ff','nh','fh')};B={k:(U(v[0]),U(v[1])) for k,v in a['B'].items()};im=big(fringe(pic(name+'_stand'),a.get('fr',5)) if name not in('arctic_fox','hedgehog','rabbit') else pic(name+'_stand'));im[...,:3]=np.minimum(im[...,:3],im[...,3:])
        L=[U(p) for p in a['line']];f=a['fur'];fur={q:tuple(v*(.92 if q[0]=='f' else 1) for v in f) for q in J}
        yy,xx=np.mgrid[0:2*H,0:2*W];x=(xx+.5)/2;y=(yy+.5)/2;by=np.interp(x,[p[0] for p in L],[p[1] for p in L]);d=np.min([seg(x,y,v[i],v[i+1])/fur[q][i-1] for q,v in J.items() for i in(1,2,3)],0);tl=np.min([seg(x,y,*B[t]) for t in('tail','tip') if t in B] or [x*0+99],0)
        im*=(1-np.clip((y-by-1)/2,0,1)*np.clip((d-1.22)*6,0,1)*np.clip((tl-(24 if a['kind']=='fox' else 13))/3,0,1))[...,None]   # a painted patch of light under the belly is not part of the animal
        c=a['cut'];s.B=Beast(im.astype(np.float32),J,B,{q:(c[i]+OY)*2 for i,q in enumerate(('nf','ff','nh','fh'))},L,fur);s.J=J;s.bo=B
        if a['kind'] in('bear','hog'):   # the far hind leg is a stump behind the belly: the near one stands in for it, darker and a little ahead
            o=np.array([(a['fh'][4][0]-a['nh'][4][0]+2)*2,-12.]);src=s.B.S['nh'].im;im2=cv2.warpAffine(src,np.float32([[1,0,2*o[0]],[0,1,2*o[1]]]),(2*W,2*H));im2[...,:3]*=.62;s.B.J['fh']=[p+o for p in s.B.J['nh']];v=s.B.J['fh']
            s.B.S['fh']=Skin(im2,[(v[i],v[i+1]) for i in range(4)],5,[1.5,1.1,1,1]);r=s.B.rest;x0,x1=a['nf'][2][0]+12,a['nh'][1][0]-14;r[(below:=(y-by)>3.5)&(x>U((x0,0))[0])&(x<U((x1,0))[0])]=0
        s.sl=(a['nf'][4][1]-a['nh'][4][1])/(a['nh'][4][0]-a['nf'][4][0]);s.len=(a['nf'][4][1]-a['nf'][0][1])*2;s.lh=(a['nh'][4][1]-a['nh'][0][1])*2
        s.piv=np.array(B['back'][0])*.5+np.array(B['back'][1])*.5+(0,8)
    def body(s,m):
        B=s.bo;nk=np.array(B['chest'][1])*.35+np.array(B['neck'][1])*.65;hd=np.array(B['neck'][0]);tl=np.array(B['tail'][0]) if 'tail' in B else None;tt=np.array(B['tip'][0]) if 'tip' in B else None
        def f(u):
            b,pi,fl,no,ta,ti=m(u)
            def mv(part,p):
                p=np.array(p,float)
                if part=='head':p=rot(p,hd,-no*.5)
                if part in('head','neck'):p=rot(p,nk,-no)
                if part=='tip':p=rot(p,tt,ti)
                if part in('tail','tip'):p=rot(p,tl,ta)
                if part in('head','neck','fore','chest'):p=rot(p,s.piv,-fl)
                if part in('hind','rump','tail','tip'):p=rot(p,s.piv,fl)
                return rot(p,s.piv,-pi)+(0,b)
            return dict(mv=mv,part=dict(head='head',neck='neck',breast='chest',chest='chest',back='back',belly='back',rump='rump',tail='tail',tip='tip'))
        return f
    def gait(s,u,q):
        if s.a['kind']=='hop':return s.hop(u,q)
        k=KIND[s.a['kind']];run=q=='run';sh,lf=k['r'] if run else k['w'];B=s.B
        if run:
            ph=dict(nh=0,fh=.1,nf=.47,ff=.57);o=s.body(lambda u:(-k['up']*np.sin(TAU*(u-.16))-k['up']*.6,k['pitch']*np.sin(TAU*(u-.42)),k['flex']*np.cos(TAU*(u-.06)),-k['nod']*2*np.sin(TAU*(u-.38)),(-8 if s.a['kind']!='horse' else -14)+8*sn(u-.2),-5+9*sn(u-.32)))(u)
        else:ph=dict(nh=0,nf=.75,fh=.5,ff=.25);o=s.body(lambda u:(1.4*k['bob']*sn(2*u+.1),.6*sn(2*u+.35),.45*sn(2*u),k['nod']*sn(2*u+.3),3*sn(u+.1),5*sn(u-.05)))(u)
        mv=o['mv'];legs={}
        for q_ in('nf','ff','nh','fh'):
            f=q_[1]=='f';J=B.J[q_];L=J[4][1]-J[0][1];L=min(L,s.len if f else s.lh)*(.94 if q_[0]=='f' else 1);S_=(s.len+s.lh)/2*sh;duty=.29 if run else .63;x,h,sw,p=step(u+ph[q_],duty,S_,L*lf,.6)
            rest=np.degrees(np.arctan2(J[3][0]-J[2][0],J[3][1]-J[2][1]));a=(24 if f else 20)*(1.3 if run else .8);kx=x/S_;top=mv('fore' if f else 'hind',J[0]);top=top+np.array([x*.1,0])
            phi=rest+a*kx*(1 if f else .8)+((74 if f else 24)*sw if s.a['kind']!='bear' else (26 if f else 14)*sw);toe=(48 if f else 34)*sw+((30*max(0,p*6-5)) if p is not None and p>0 else 0)
            if p is not None and p>0:h=max(0,p*6-5)*(.055*L)
            an=(J[3][0]+x,J[3][1]-h-x*s.sl);legs[q_]=B.leg(q_,top,an,phi,toe)
        return B.frame({b:tuple(mv(o['part'][b],p) for p in B.body[b]) for b in B.names},legs)
    def idle(s,u):
        k=KIND[s.a['kind']];o=s.body(lambda u:(.7*sn(u),.0,.25*sn(u+.2),1.6*k['nod']/2*sn(u-.1)+.8*sn(2*u),4*sn(2*u),7*sn(2*u-.12)))(u);mv=o['mv'];legs={}
        for q,J in s.B.J.items():
            top=mv('fore' if q[1]=='f' else 'hind',J[0]);r=np.degrees(np.arctan2(J[3][0]-J[2][0],J[3][1]-J[2][1]));legs[q]=s.B.leg(q,top,J[3],r,0)
        return s.B.frame({b:tuple(mv(o['part'][b],p) for p in s.B.body[b]) for b in s.B.names},legs)
    def hop(s,u,q):
        import hop;return hop.at(s,u,q)
    def stride(s,q):
        if s.a['kind']=='hop':return .62 if q=='run' else .4
        k=KIND[s.a['kind']];return 2*(s.len+s.lh)/2*(k['r'] if q=='run' else k['w'])[0]/(.29 if q=='run' else .63)/2/150   # ground covered in one round, in heights of the drawing
def tidy(f):
    a=f[...,3];N,L,st,_=cv2.connectedComponentsWithStats((a<.9).astype(np.uint8),connectivity=4);g=np.zeros(a.shape,np.uint8)
    for i in range(1,N):
        if st[i,4]<60 and st[i,0]>0:g[L==i]=1
    if g.any():
        g=cv2.dilate(g,np.ones((3,3),np.uint8));u=(f[...,:3]/np.maximum(a[...,None],.05)).clip(0,1);b=cv2.inpaint((u*255).astype(np.uint8),g,3,cv2.INPAINT_TELEA).astype(np.float32)/255;w=(g*(1-a))[...,None];f=f.copy();f[...,:3]+=b*w;f[...,3:]+=w
    n_,lb,st,_=cv2.connectedComponentsWithStats((f[...,3]>.12).astype(np.uint8))
    if n_>2:
        k=1+np.argmax(st[1:,4])
        for i in range(1,n_):
            if i!=k and st[i,4]<260:f=f*(1-(lb==i)[...,None].astype(np.float32))
    return f
def still(name,pose,n,amp,nod=0):
    """a drawn pose that breathes and chews: the back rises, the head goes a little up and down"""
    from poses import breathe
    q_=pic(name+'_'+pose);p=cv2.resize(big(q_ if name in('arctic_fox','hedgehog','rabbit') else fringe(q_,5)),(W,H),interpolation=cv2.INTER_AREA);yy=np.where(p[...,3].max(1)>.3)[0];xx=np.where(p[...,3].max(0)>.3)[0];y0,y1,x0,x1=yy[0],yy[-1],xx[0],xx[-1];Y,X=np.mgrid[0:H,0:W].astype(np.float32);o=[]
    top=np.clip((y1-4-Y)/(y1-y0),0,1);hx=np.clip(1-(X-x0)/((x1-x0)*.42),0,1);hx=hx*hx*(3-2*hx)
    for i in range(n):
        u=i/n;b=(.5-.5*np.cos(TAU*u))*amp;d=(sn(u*3)*.6+sn(u*2+.2)*.4)*nod
        dy=b*top*(1-hx*.6)+d*hx*np.clip((y1-Y)/(y1-y0)*1.4,0,1);cx=(x0+x1)/2;dx=(X-cx)*.006*amp*(.5-.5*np.cos(TAU*u))*top;o.append(cv2.remap(p,np.float32(X-dx),np.float32(Y+dy),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT).clip(0,1))
    return o
def pack(L,meta,k=.5):
    """k: canvas -> the size of the drawing in the game (150 high)"""
    a=np.max([f[...,3] for f in L],0);yy=np.where(a.max(1)>.03)[0];xx=np.where(a.max(0)>.03)[0];x0,x1,y0,y1=max(0,xx[0]-3),min(W,xx[-1]+4),max(0,yy[0]-3),min(H,yy[-1]+4)
    R=[cv2.resize(f[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_AREA) for f in L];h,w=R[0].shape[:2];n=len(R);c=max(1,min(n,int(np.ceil((n*h/w)**.5))));r=-(-n//c);sh=np.zeros((r*h,c*w,4),np.float32)
    for i,f in enumerate(R):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
    al=sh[...,3:].clip(0,1);al[al<.012]=0;rgb=np.where(al>0,sh[...,:3]/np.maximum(al,.004),0).clip(0,1);b=io.BytesIO();Image.fromarray((np.dstack([rgb[...,::-1],al])*255+.5).astype(np.uint8),'RGBA').save(b,'WEBP',quality=84,alpha_quality=88,method=5)
    return dict(n=n,c=c,w=w,h=h,x0=x0*k/1,y0=y0*k/1,**meta),'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def make(name,only=None):
    import squirrel,hopstrip;q=None if name in('squirrel','rabbit','hare') else Quad(name);M=json.load(open(S+'meta.json'))['sprites'][name];st=pic(name+'_stand').shape;foot=(M['stand'][0]*st[1]+OX,M['stand'][1]*st[0]+OY);O={}
    ax,ay=foot   # standing point on the canvas in drawing pixels
    def put(k,L,meta,an=(ax,ay)):
        z=.36 if name in('hedgehog','squirrel','rabbit','hare') else .5;m,s=pack([tidy(f) for f in L],meta,z);m['ax']=round(float(an[0]*2*z-m.pop('x0')),1);m['ay']=round(float(an[1]*2*z-m.pop('y0')),1);m['px']=round(300*z*m.get('k',1));O[k]=(m,s);pickle.dump((m,s),open(S+'parts/'+name+'_'+k+'.pkl','wb'));print(name,k,m['n'],m['w'],m['h'],len(s)//1024,'KB',flush=True)
    if name=='squirrel':put('walk',squirrel.frames(18,.6),dict(st=.45));put('run',squirrel.frames(16,1.),dict(st=.8));put('idle',still(name,'stand',24,.9,1.2),dict(fps=8))
    elif q is None:
        L,k=hopstrip.at(name);F=1/k   # strip canvas -> the size of the standing drawing; the sitting hop is the standing drawing itself
        R_=[cv2.resize(f,None,fx=F*2,fy=F*2,interpolation=cv2.INTER_CUBIC if F*2>1 else cv2.INTER_AREA).clip(0,1) for f in L];HH,WW=R_[0].shape[:2];global W,H;w0,h0=W,H;W,H=WW,HH
        a0=np.where(R_[0][...,3]>.4);b0=np.where(pic(name+'_stand')[...,3]>.4);dx=a0[1].min()/2-b0[1].min();dy=a0[0].max()/2-b0[0].max();put('walk',R_,dict(st=1.05 if name=='hare' else .95),(dx+M['stand'][0]*st[1],dy+M['stand'][1]*st[0]));W,H=w0,h0;put('idle',still(name,'stand',24,1.1,1.),dict(fps=8))
    else:put('walk',[q.gait(i/20,'walk') for i in range(20)],dict(st=round(q.stride('walk'),3)));put('run',[q.gait(i/16,'run') for i in range(16)],dict(st=round(q.stride('run'),3)));put('idle',[q.idle(i/24) for i in range(24)],dict(fps=8))
    for pose,k,n,amp,nod,fps in(('eat','eat',18,.8,2.6,9),('drink','drink',12,.6,1.4,7),('sleep','sleep',16,3.,0,5)):
        if not glob.glob(S+'src/'+name+'_'+pose+'.*'):continue
        a_=M['eat' if pose=='drink' else pose];s_=pic(name+'_'+pose).shape;R=M[('eat' if pose=='drink' else pose)+'R'];put(k,still(name,pose,n,amp,nod),dict(fps=fps,k=round(R*150/s_[0],4)),(a_[0]*s_[1]+OX,a_[1]*s_[0]+OY))
if __name__=='__main__':
    os.makedirs(S+'parts',exist_ok=True)
    if sys.argv[1]=='view':
        for n in sys.argv[2:]:
            q=Quad(n);L=[tidy(q.gait(i/8,'walk')) for i in range(8)]+[tidy(q.gait(i/8,'run')) for i in range(8)];show([cv2.resize(f[40:375,60:],None,fx=.62,fy=.62,interpolation=cv2.INTER_AREA) for f in L],S+'v_'+n+'.png',8,s=1);print(n,flush=True)
    else:
        for n in sys.argv[1:]:make(n)
