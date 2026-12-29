"""(Used until the player sent sheets of the guard, which guard2.py cuts; kept as it was.) The guard of the king and the queen: the man of the desert from the player's sheets, in armour: a tunic in the colour of the house, scales over the
   breast, a pointed helmet above the turban, bracers, a round shield, a long spear. Walk and watch.   guard.py -> parts/drg.pkl; guard.py show"""
import os,sys
R0=os.environ.get('ROYAL','/tmp/claude-0/s/365600678939/scratchpad/royal');os.environ['DESERTFOLK']=os.environ.get('FOLK','/tmp/claude-0/s/365600678939/scratchpad/ds')
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','desertfolk'))
from rig import *
import labels
SS=4;X0,Y0,X1,Y1=1600,170,1960,820
INK=(.045,.05,.06)
class Pen:
    """lines and fields in the manner of the drawings: dark outline, two or three shades"""
    def __init__(s):s.a=np.zeros(((Y1-Y0)*SS,(X1-X0)*SS,4),np.float32)
    def p(s,P):return np.int32([((x-X0)*SS*16,(y-Y0)*SS*16) for x,y in P])
    def mask(s,P):m=np.zeros(s.a.shape[:2],np.uint8);cv2.fillPoly(m,[s.p(P)],255,cv2.LINE_AA,4);return m.astype(np.float32)/255
    def put(s,m,col):m=m[...,None];c=np.asarray(col,np.float32);c=c if c.ndim>1 else c[None,None];s.a=s.a*(1-m)+np.concatenate([np.broadcast_to(c,(*m.shape[:2],3))*m,m],-1)
    def line(s,P,w,col=INK,closed=False):m=np.zeros(s.a.shape[:2],np.uint8);cv2.polylines(m,[s.p(P)],closed,255,int(round(w*SS)),cv2.LINE_AA,4);s.put(m.astype(np.float32)/255,col)
    def field(s,P,col,light=(1.18,.72),w=3.2,ink=True):
        """col from the light side (left above) to the dark one"""
        m=s.mask(P);xs=[q[0] for q in P];ys=[q[1] for q in P];yy,xx=np.mgrid[0:m.shape[0],0:m.shape[1]].astype(np.float32);t=np.clip(((xx/SS+X0-min(xs))/max(1,max(xs)-min(xs))*.7+(yy/SS+Y0-min(ys))/max(1,max(ys)-min(ys))*.3),0,1)[...,None];s.put(m,np.clip(np.float32(col)*(light[0]*(1-t)+light[1]*t),0,1))
        if ink:s.line(P,w,closed=True)
        return m
    def done(s,sh):
        q=cv2.resize(s.a,None,fx=1/SS,fy=1/SS,interpolation=cv2.INTER_AREA);o=np.zeros((*sh[:2],4),np.float32);o[Y0:Y1,X0:X1]=q;return o
def ring(cx,cy,r,ry=None,a=0,b=6.2832,n=48):ry=ry or r;return[(cx+np.cos(a+(b-a)*i/n)*r,cy+np.sin(a+(b-a)*i/n)*ry) for i in range(n+1)]
STEEL=(.62,.60,.55);GOLD=(.30,.60,.82);RED=(.24,.17,.62);WOOD=(.20,.36,.55)
def drawing():
    f,b,_=cells(7)[3];f=clean(f,b,.13);x,y,w,h=b;l=labels.label(7,3,f,b);L=np.zeros(f.shape[:2],np.uint8);L[y:y+h,x:x+w]=l;yy,xx=np.mgrid[0:f.shape[0],0:f.shape[1]]
    # one cloth in the colour of the house; vest and shirt alike
    m=((L==4)&(yy<617)).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),.7)[...,None];lum=(f[...,:3]@np.float32((.15,.55,.3)))[...,None];wide=cv2.GaussianBlur(lum[...,0]*(L==4),(0,0),14)/np.maximum(cv2.GaussianBlur((L==4).astype(np.float32),(0,0),14),.05);t=lum/np.maximum(wide[...,None],.12);t=np.clip(t,0,1.7);red=np.float32(RED)*(.30+.70*t)*np.clip(t*2.2,0,1)
    g=f.copy();g[...,:3]=f[...,:3]*(1-m)+red*f[...,3:]*m
    # head cloth and scarf dark
    m=cv2.GaussianBlur((L==3).astype(np.float32),(0,0),.7)[...,None];g[...,:3]=g[...,:3]*(1-m)+(lum*np.float32((.62,.70,.80))*1.02)*m
    hand=f*poly(f.shape,[(1868,540),(1907,540),(1908,582),(1884,584),(1868,578)],.6)
    p=Pen()
    # hanging end of the sash
    p.field([(1764,520),(1799,520),(1802,596),(1783,612),(1762,598)],RED,(1.25,.85));p.line([(1769,524),(1767,594),(1783,605),(1797,593),(1794,524)],2.4,GOLD)
    # scales over the breast
    P=[(1741,396),(1760,384),(1776,400),(1800,410),(1824,400),(1836,384),(1848,396),(1847,440),(1843,494),(1741,494),(1734,470),(1738,430)];m=p.mask(P);p.put(m,np.float32(STEEL)*.55)
    q=Pen()
    for j,yv in enumerate(np.arange(380,500,11.5)):
        for i in range(-1,13):
            x=1730+i*10.6+(5.3 if j%2 else 0);sh=1.12-.5*np.clip((x-1735)/115,0,1);d=[(x-5.3,yv),(x+5.3,yv),(x+5.3,yv+8),(x,yv+15),(x-5.3,yv+8)];q.put(q.mask(d),np.float32(STEEL)*sh);q.line(d,1.1,(.12,.12,.13),True);q.line([(x-3,yv+2),(x-3,yv+8)],1.3,np.clip(np.float32(STEEL)*sh*1.35,0,1))
    p.a=p.a*(1-m[...,None]*q.a[...,3:])+q.a*m[...,None];p.line(P,3.4,closed=True);p.line([(1744,489),(1840,489)],3.2,GOLD)
    # shoulders
    for P in([(1712,378),(1744,371),(1750,398),(1740,426),(1703,421),(1699,398)],[(1835,379),(1853,384),(1866,412),(1861,427),(1841,415)]):
        p.field(P,STEEL);x0=min(a for a,_ in P);x1=max(a for a,_ in P);ym=[y for _,y in P]
        for k in(.42,.72):p.line([(x0+(x1-x0)*.06,min(ym)+(max(ym)-min(ym))*k),(x1-(x1-x0)*.1,min(ym)+(max(ym)-min(ym))*(k+.02))],1.8)
    p.line([(1704,417),(1739,422)],2.6,GOLD)
    # bracer of the hand with the spear
    p.field([(1849,494),(1869,486),(1888,532),(1874,543)],STEEL);p.line([(1853,496),(1872,488)],2.4,GOLD);p.line([(1874,538),(1887,530)],2.4,GOLD)
    # helmet over the turban
    P=[(1755,294),(1756,270),(1766,251),(1784,239),(1793,224),(1801,239),(1819,250),(1829,270),(1830,288),(1812,282),(1792,282),(1772,287)];p.field(P,STEEL,(1.3,.62));p.line([(1793,240),(1792,280)],1.8);p.line([(1772,252),(1768,284)],1.5);p.line([(1813,252),(1818,281)],1.5);p.line([(1756,291),(1773,284),(1792,279),(1812,279),(1829,285)],7.4);p.line([(1756,291),(1773,284),(1792,279),(1812,279),(1829,285)],4.4,GOLD)
    p.line([(1793,228),(1793,206)],6.4);p.line([(1793,228),(1793,208)],3.2,GOLD);p.line([(1776,252),(1770,272)],2.6,(.86,.85,.82))
    a=p.done(f.shape)
    # the spear stands behind the fingers
    s=Pen();top,bot=232,776;X=lambda y:1893+(y-560)*.012
    s.line([(X(top),top),(X(bot),bot)],10.4);s.line([(X(top),top),(X(bot),bot)],6.2,WOOD);s.line([(X(top)-1.4,top),(X(bot)-1.4,bot)],1.8,(.34,.53,.74));s.field([(X(240)-4.4,226),(X(240)+4.4,226),(X(240)+5,246),(X(240)-5,246)],GOLD,w=2)
    s.field([(X(200),168+6),(X(200)+9,204),(X(200)+4.4,226),(X(200)-4.4,226),(X(200)-9,204)],STEEL,(1.35,.75),2.6);s.line([(X(200),182),(X(200),224)],1.6)
    for i in range(-2,3):s.line([(X(244)+i*2.2,247),(X(262)+i*3.6,268-abs(i)*2)],4.2);s.line([(X(244)+i*2.2,247),(X(262)+i*3.4,266-abs(i)*2)],2.4,np.float32(RED)*1.25)
    s=s.done(f.shape)
    # the shield, on the other arm
    d=Pen();c=(1689,540);d.put(d.mask(ring(*c,59)),INK);m=d.mask(ring(*c,56));yy2,xx2=np.mgrid[0:m.shape[0],0:m.shape[1]].astype(np.float32);t=np.clip(((xx2/SS+X0-c[0])+(yy2/SS+Y0-c[1]))/80+.5,0,1)[...,None];d.put(m,np.float32(GOLD)*(1.2-.6*t));d.put(d.mask(ring(*c,48.5)),INK);d.put(d.mask(ring(*c,46.5)),np.clip(np.float32(RED)*(1.3-.62*t),0,1))
    for i in range(8):
        an=i*np.pi/4+.2;d.line([(c[0]+np.cos(an)*17,c[1]+np.sin(an)*17),(c[0]+np.cos(an)*41,c[1]+np.sin(an)*41)],3.4,np.float32(GOLD)*.95)
        d.put(d.mask(ring(c[0]+np.cos(an+.39)*52.3,c[1]+np.sin(an+.39)*52.3,2.2)),INK)
    d.put(d.mask(ring(*c,18.5)),INK);d.put(d.mask(ring(*c,16)),np.float32(STEEL)*(1.35-.75*t));d.put(d.mask(ring(c[0]-4,c[1]-5,4.5)),(.93,.92,.9));d=d.done(f.shape)
    # brows of the turban stay in front of the helmet's rim? no: the rim lies on it
    o=over(a,g);o=over(s,o);o=over(hand,o);return over(d,o)
def guard():
    f=drawing()
    return Strider(f,[(1620,606),(1720,606),(1743,614),(1770,614),(1800,614),(1807,604),(1825,614),(1841,613),(1854,604),(1874,604),(1875,785),(1920,785)],
      [(1750,604),(1826,604),(1823,655),(1822,680),(1820,700),(1821,708),(1816,713),(1816,750),(1822,764),(1852,788),(1852,800),(1783,800),(1781,780),(1784,762),(1778,730),(1775,709),(1768,708),(1768,690),(1766,665),(1765,650),(1758,625)],
      [(1785,555),(1795,680),(1800,770),(1845,792)],hips=((1745,556),(1785,555)),drop=12,up=60,sway=0,waist=520)
KG=.36;OG=(1560,166)
GW=dict(duty=.64,s=50,lift=17,heel=14,toe=T_(26,24),body=bodyf(3.4,.6,1.6,2))
def frames():
    r=guard();n=16;L=[r.frame(i/n,GW,170,240,KG,OG) for i in range(n)];B=[];m=12
    for i in range(m):
        s=.5-.5*np.cos(2*np.pi*i/m);g=dict(duty=.64,s=17,lift=0,heel=0,toe=lambda x,sw,h:0,body=lambda u,s=s:(-1.8*s,.25*s,0,.6*s));B.append(r.frame(0,g,170,240,KG,OG))
    return r,L,B
if __name__=='__main__':
    r,L,B=frames();y=r.J[3][1]+r.drop+4
    if sys.argv[1:]==['show']:
        show([L[0],L[4],L[8],L[12],B[0],B[6]],R0+'/guard.png',6,(.55,.72,.80),2);sys.exit()
    ax,ay=((r.hips[0][0]+r.hips[1][0])/2-OG[0])*KG,(y-OG[1])*KG;G=dict(walk=(L,ax,ay,dict(fps=0,go=2*GW['s']/GW['duty']*KG)),idle=(B,ax,ay,dict(fps=5)))
    import io,base64,pickle
    from PIL import Image
    from poses import crop
    P={};A_={}
    for k,(F,ax,ay,o) in G.items():
        F,x,yv=crop(F,ax,ay);h,w=F[0].shape[:2];n=len(F);c=int(round((n*h/w)**.5));q=-(-n//c);sh=np.zeros((q*h,c*w,4),np.float32)
        for i,f in enumerate(F):sh[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=f
        a=sh[...,3:].clip(0,1);a[a<.012]=0;rgb=np.where(a>0,sh[...,:3]/np.maximum(a,.004),0).clip(0,1);im=Image.fromarray((np.dstack([rgb[...,::-1],a])*255+.5).astype(np.uint8),'RGBA');b=io.BytesIO();im.save(b,'WEBP',quality=86,alpha_quality=92,method=6)
        A_['drg_'+k]=dict(n=n,c=c,w=w,h=h,ax=round(float(x),1),ay=round(float(yv),1),**{a:round(float(v),1) for a,v in o.items()});P['beast_drg_'+k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();im.save(R0+'/parts/drg_%s.webp'%k,'WEBP',quality=86);print(k,n,w,h,len(b.getvalue())//1024,'KB')
    pickle.dump((A_,P),open(R0+'/parts/drg.pkl','wb'))
