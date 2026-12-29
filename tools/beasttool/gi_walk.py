from mon import *
W,H=560,470;GY=420
def parts(img,D,W=W,H=H,at=(0,0)):
    im=ld(img);sh=im.shape;p=Puppet(W,H,at);left=np.ones(sh[:2]+(1,),np.float32);cut={}
    for n in D['cut']:
        m=poly(sh,D['poly'][n],.7)*left;cut[n]=im*m;left=left*(1-(m>.5)*1.) if 0 else left*(1-m)
    cut['torso']=im*left
    for n,F in D.get('fill',{}).items():
        for f in F if isinstance(F[0][0],(list,tuple)) else [F]:cut[n]=paintin(cut[n],poly(sh,f,0)*(im[...,3:]>.97))
    er=cv2.erode((im[...,3]>.97).astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32);solid=cv2.GaussianBlur(er,(0,0),.7)[...,None]
    for n in cut:
        a=cut[n];N,L,S,_=cv2.connectedComponentsWithStats((a[...,3]>.35).astype(np.uint8));k=1+np.argmax(S[1:,4]);cut[n]=a*cv2.dilate((L==k).astype(np.uint8),np.ones((3,3),np.uint8))[...,None]
    for c,pa in D['par'].items() | {(k,'torso') for k in D['piv'] if k!='torso' and k not in D['par']}:
        pa=D.get('join',{}).get(c,pa);lo,hi=(c,pa) if D['order'].index(c)<D['order'].index(pa) else (pa,c);r=D.get('rad',{}).get(c,17);yy,xx=np.mgrid[:sh[0],:sh[1]];pv=D['piv'][c];d=np.hypot(xx-pv[0],yy-pv[1]);disc=np.clip(r-d,0,1).astype(np.float32)[...,None]*solid;cut[lo]=over(cut[lo],im*disc)
    for n in D['order']:p.part(n,cut[n],D['piv'][n],D['par'].get(n))
    return p
GI=dict(cut=['nfore','pad','nup','nfoot','nshin','nthigh','ffore','fup','ffoot','fshin','fthigh'],
 order=['ffore','fup','fthigh','fshin','ffoot','nthigh','nshin','nfoot','torso','nup','pad','nfore'],
 poly=dict(
 nfore=[(55,155),(92,158),(103,166),(110,180),(117,201),(134,197),(146,200),(142,240),(134,250),(145,262),(145,300),(125,315),(55,315)],
 pad=[(108,122),(118,100),(128,70),(160,60),(172,84),(192,84),(199,110),(198,134),(188,146),(172,152),(150,152),(116,146)],
 nup=[(98,172),(103,150),(112,140),(168,146),(174,158),(166,182),(152,193),(136,198),(117,202),(110,182)],
 nfoot=[(118,380),(118,345),(131,331),(140,334),(152,331),(170,337),(178,341),(190,360),(190,380)],
 nshin=[(125,345),(131,320),(146,304),(158,300),(163,290),(178,283),(193,289),(203,300),(196,325),(180,345),(150,340)],
 nthigh=[(150,240),(174,234),(190,241),(206,250),(216,262),(219,275),(206,300),(192,320),(150,306)],
 ffore=[(298,232),(318,206),(333,204),(345,176),(362,178),(410,260),(410,310),(340,310),(330,270)],
 fup=[(294,196),(300,176),(312,160),(345,160),(350,176),(340,200),(330,210),(312,212)],
 ffoot=[(248,380),(248,345),(258,341),(268,346),(282,338),(300,334),(330,345),(335,380)],
 fshin=[(250,346),(254,318),(248,300),(267,297),(284,298),(285,286),(298,278),(314,284),(313,310),(304,330),(306,342),(280,350)],
 fthigh=[(226,282),(238,272),(250,252),(262,236),(278,238),(300,262),(318,284),(300,300),(268,303),(246,292)]),
 fill=dict(nup=[(122,120),(168,120),(172,150),(118,150)],nthigh=[[(176,232),(212,236),(214,262),(180,250)],[(164,290),(192,290),(190,310),(168,308)]],fthigh=[[(246,236),(276,226),(290,250),(250,262)],[(284,284),(306,284),(304,306),(286,306)]],
  nshin=[(136,325),(178,328),(174,350),(138,350)],fshin=[(262,325),(300,325),(296,352),(264,352)],fup=[(302,140),(338,140),(344,170),(302,176)],
  torso=[[(150,96),(172,84),(200,96),(200,140),(168,152),(150,140)],[(150,140),(196,130),(196,215),(180,205),(160,190)],[(290,170),(306,160),(304,200),(294,205)]]),
 piv=dict(torso=(222,235),pad=(160,125),nup=(146,142),nfore=(118,192),fup=(320,150),ffore=(328,200),nthigh=(196,248),nshin=(178,303),nfoot=(152,338),fthigh=(268,246),fshin=(294,296),ffoot=(280,342)),
 join=dict(nshin='nthigh',nfoot='nshin',fshin='fthigh',ffoot='fshin'),rad=dict(nthigh=24,fthigh=24,nup=20,fup=20,pad=8,nfoot=15,ffoot=15,nfore=16,ffore=15,nshin=18,fshin=17),
 par=dict(pad='torso',nup='torso',nfore='nup',fup='torso',ffore='fup'))
def leg(ph,duty=.62):
    """foot along its way: x -1..1, lift 0..1, pitch"""
    ph%=1
    if ph<duty:u=ph/duty;return 1-2*u,0,(6*max(0,(u-.8)/.2) if u>.8 else -9*max(0,1-u/.1))
    u=(ph-duty)/(1-duty);e=sm(u);return -1+2*e,np.sin(np.pi*u)**1.0*(1-.25*u),(30*(1-u)**2*min(1,u*5+.2) if u<.55 else -9*(u-.55)/.45)
def walkpose(D,ph,A=30,L=26,bob=5,no=-14,fo=14,arm=(17,14),lean=2.2,sh=3.5):
    pv=D['piv'];P={};by=bob*(.5-.5*CO(2*ph-.12))+1.5;sx=sh*SI(ph+.12);P['torso']=(lean*SI(ph+.08)+.8,sx*.5,-by+3)
    T=P['torso'];gn=pv['nfoot'][1];gf=pv['ffoot'][1]
    for s,off,o in(('n',0,no),('f',.5,fo)):
        hip=np.array(pv[s+'thigh'],float)+(sx*.35+(2.0 if s=='n' else -2.0)*SI(ph+.05)*0,-by+3+(1.6 if s=='n' else -1.6)*SI(ph+.2));k0=np.array(pv[s+'shin'],float);a0=np.array(pv[s+'foot'],float);h0=np.array(pv[s+'thigh'],float)
        x,l,pit=leg(ph+off);an=np.array([pv[s+'thigh'][0]+o+A*x,a0[1]+(x*3.)-L*l]);l1=np.hypot(*(k0-h0));l2=np.hypot(*(a0-k0));kn=ik(hip,an,l1*1.02,l2*1.03,1)
        d1=ang(kn-hip)-ang(k0-h0);d2=ang(an-kn)-ang(a0-k0);P[s+'thigh']=(d1,*(hip-h0));P[s+'shin']=(d2,*(kn-k0));P[s+'foot']=(pit*.8,*(an-a0))
    P['nup']=(arm[0]*SI(ph+.27)*-1+2,0,0);P['nfore']=(-arm[1]*max(-.25,SI(ph+.27-.07))*1.1,0,0);P['fup']=(arm[0]*SI(ph+.27)*.6+3,0,0);P['ffore']=(arm[1]*SI(ph+.27-.07)*.6+4,0,0);P['pad']=(-3*SI(ph+.25),0,0)
    return P
if __name__=='__main__':
    p=parts('gi_walk5',GI,at=(60,52));look([p.draw({})[40:,60:510]]+[p.draw(walkpose(GI,i/9))[40:,60:510] for i in range(9)],'v.png',5,1.1)
