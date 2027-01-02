"""The people of the medieval desert: walking and running figures built from the player's drawings (see tools/slaveart/walk.py for the leg
   with real footfalls). Here also: arms that swing, a robe that follows the hips, and a staff or cane that is set down and carried forward."""
import os,sys
os.environ['SLAVEART']=os.environ.get('DESERTFOLK','/tmp/claude-0/s/365600678939/scratchpad/ds')
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','slaveart'))
from walk import *
import poses
from poses import cell,lay,loop,breathe,crop,sheet
_cells=cells
def cells(n):
    O=_cells(n);O.sort(key=lambda o:((o[1][1]+o[1][3]/2)//756 if n else 0,o[1][0]));return O
poses.cells=cells
SRC=[None]   # the drawing itself, while labels go through the same steps (masks.py)
def flipped(f):return f[:,::-1].copy()
class Strider(Walker):
    """arms: [(polygon, joint, end, swing in degrees, moment)] forearm and hand, bent softly from the joint on;
       prop: (polygons, hand, tip, reach, moment, colour, width): a staff behind the hand; sway: how far the hem goes with the hips; waist: from here on down"""
    def __init__(s,f,hem,leg,J,arms=(),prop=None,sway=0,waist=0,layer=(),**k):
        sh=f.shape;s.arm=[];s.prop=None
        if prop:
            m=np.zeros((*sh[:2],1),np.float32)
            for P in prop[0]:m=np.maximum(m,poly(sh,P,.6))
            st=f*m;f=f*(1-m)
            if prop[6]:l=stroke(sh,[prop[0][0][-1],prop[0][-1][0]] if len(prop[0])>1 else [prop[1],prop[1]],1)
            for a,b in prop[7] if len(prop)>7 else ():
                w=stroke(sh,[a,b],prop[6]+7);st=st+np.float32([*[c*.12 for c in prop[5]],1])*w*(1-st[...,3:]);w=stroke(sh,[a,b],prop[6]);st=st*(1-w)+np.float32([*prop[5],1])*w
            ys,xs=np.where(st[...,3]>0);s.prop=(st,xs,ys,*prop[1:5])
        for P,a,b,g,ph in arms:
            m=poly(sh,P,.7);A=f*m;f=f*(1-m);ys,xs=np.where(A[...,3]>0);s.arm.append((A,xs,ys,np.array(a,float),np.array(b,float),g,ph))
        for A,a,b,g,ph in layer:ys,xs=np.where(A[...,3]>0);s.arm.append((A,xs,ys,np.array(a,float),np.array(b,float),g,ph))
        s.sway=sway;s.waist=waist;s.top=min(y for x,y in hem)-1
        super().__init__(f,hem,leg,J,**k)
    def frame(s,u,g,W,H,k,org,ch=None):
        bo=g['body'](u);C=g.get('C',s.hips[1]);mv=lambda p:rot(p,C,bo[1])+(bo[2],bo[0]);A={};o=np.zeros((H,W,4),np.float32);SX={}
        for q,ph,hip,near in(('f',.5,s.hips[1],0),('n',0,s.hips[0],1)):
            x,h,sw=step(u+ph,g);SX[q]=x;an=np.array([hip[0]+g.get('off',0)+x,s.J[2][1]+(s.drop if near else 0)-h]);hp=mv(hip);t=g['toe'](x/g['s'],sw,h)
            kn,a2=ik(hp,an,s.l[0]*(1.06 if near else 1),s.l[1]*(1.03 if near else 1));b=s.toe+R(t);toe=a2+s.l[2]*np.array([np.cos(b),np.sin(b)]);A[q]=(hp,kn,a2,toe)
        top=np.clip(np.arange(H)[:,None,None]-(s.top-getattr(s,'rise',0)+bo[0]-org[1])*k,0,1).astype(np.float32)   # no thigh is seen above the hem (rise: but so much of a knee that is lifted)
        L=lambda q,sk:sk.put([(A[q][i],A[q][i+1]) for i in range(3)],W,H,k,org)*top
        q=R(bo[1]);lean=bo[3] if len(bo)>3 else 0
        def warp(im,xx,yy,ex=0,ey=0):
            dx,dy=xx+ex-C[0],yy+ey-C[1];sh=lean*np.clip((C[1]-yy)/300.,0,1.4)
            t=np.clip((yy-s.waist)/max(1,s.J[3][1]-s.waist),0,1.2)
            if s.sway:sh=sh+s.sway*t**1.4*(np.sin(2*np.pi*(u-.12)-t*1.1)*.55+np.sin(4*np.pi*(u-.1)-t*1.3+(xx-C[0])*.012)*.45)
            return splat(im,xx,yy,C[0]+dx*np.cos(q)-dy*np.sin(q)+bo[2]+sh-org[0],C[1]+dx*np.sin(q)+dy*np.cos(q)+bo[0]-org[1],W,H,k)
        def limb(a):
            im,xs,ys,J,E,gd,ph=a;d=E-J;l2=d@d;t=np.clip(((xs-J[0])*d[0]+(ys-J[1])*d[1])/l2,0,1);t=np.minimum(1,t*2.2);t=t*t*(3-2*t);an=R(gd*np.sin(2*np.pi*(u+ph))+gd*.12)*t;X=J[0]+(xs-J[0])*np.cos(an)-(ys-J[1])*np.sin(an);Y=J[1]+(xs-J[0])*np.sin(an)+(ys-J[1])*np.cos(an);return warp(im,xs,ys,X-xs,Y-ys)
        o=L('f',s.far)
        if s.prop:
            im,xs,ys,hand,tip,reach,ph=s.prop;h2=np.array(hand,float);x,h,sw=step(u+ph,dict(g,s=reach,lift=reach*.28,heel=0));hx=float(np.interp(0,[0,1],[0,0]));l=tip[1]-hand[1];an=-np.arctan2(x,l);X=h2[0]+(xs-h2[0])*np.cos(an)-(ys-h2[1])*np.sin(an);Y=h2[1]+(xs-h2[0])*np.sin(an)+(ys-h2[1])*np.cos(an)-h*.6-bo[0]*(sw==0)
            o=over(warp(im,xs,ys,X-xs,Y-ys),o)
        o=over(L('n',s.leg),o)
        c=s.b;yy,xx=np.mgrid[c[0]:c[1],c[2]:c[3]];o=over(warp(s.body,xx.ravel(),yy.ravel()),o)
        for a in s.arm:o=over(limb(a),o)
        return o
def nobleman():
    f,b,_=cells(1)[0]
    return Strider(f,[(384,684),(404,699),(420,712),(445,722),(464,728),(470,716),(477,691),(500,695),(546,697),(552,692),(556,704),(575,701),(580,700),(582,719),(590,712),(604,700),(606,690)],
      [(478,680),(556,680),(557,706),(549,719),(543,724),(545,748),(549,758),(580,775),(580,792),(560,799),(530,799),(518,792),(517,775),(513,760),(515,745),(507,722),(492,712)],
      [(520,540),(528,655),(535,765),(575,788)],hips=((478,542),(520,540)),drop=8,up=60,
      prop=([[(625,545),(645,545),(642,600),(626,782),(613,782),(616,740)]],(634,538),(620,782),36,.52,(.25,.5,.68),9,[((635,530),(634,556))]),sway=9,waist=520)
def noblewoman():
    f,b,_=cells(4)[1]
    return Strider(f,[(836,716),(858,733),(880,754),(900,758),(930,761),(960,770),(985,768),(1000,764),(1030,760),(1048,752),(1055,743),(1068,736)],
      [(998,766),(1031,759),(1057,778),(1057,785),(1035,786),(1012,777),(1000,777)],[(1005,540),(1008,660),(1012,764),(1052,783)],hips=((940,542),(990,540)),drop=9,up=46,sway=13,waist=500)
def peasant():
    f,b,_=cells(7)[3];f=clean(f,b,.13)
    return Strider(f,[(1720,606),(1743,614),(1770,614),(1800,614),(1807,604),(1825,614),(1841,613),(1854,604)],
      [(1750,604),(1826,604),(1823,655),(1822,680),(1820,700),(1821,708),(1816,713),(1816,750),(1822,764),(1852,788),(1852,800),(1783,800),(1781,780),(1784,762),(1778,730),(1775,709),(1768,708),(1768,690),(1766,665),(1765,650),(1758,625)],
      [(1785,555),(1795,680),(1800,770),(1845,792)],hips=((1745,556),(1785,555)),drop=12,up=60,sway=3,waist=520,
      arms=[([(1675,470),(1722,470),(1720,505),(1718,602),(1680,602),(1672,520)],(1700,470),(1692,590),7,.25),([(1838,480),(1885,470),(1915,560),(1912,590),(1874,590),(1866,545),(1840,512)],(1862,480),(1888,580),7,.75)])
def villager():
    f,b,_=cells(10)[1];f=f.copy()
    # the skirt goes on behind the hand
    P=[(655,522),(700,522),(694,560),(680,585),(684,612),(652,606),(652,570)];m=poly(f.shape,P,.7);A=f*m;g=f*(1-m)
    for y in range(532,612):
        e=int(np.interp(y,[532,612],[694,674]));q=e
        while g[y,q,3]<.98 or q<e+3 or (g if SRC[0] is None else SRC[0])[y,q,:3].sum()<.5:q+=1
        g[y,e:q]=g[y,q];g[y,e-1:e+2]=(.06,.07,.1,1)
    f=g
    return Strider(f,[(658,694),(675,706),(690,717),(718,727),(740,735),(760,735),(785,727),(792,717),(800,709),(804,690)],
      [(736,731),(761,731),(762,745),(792,764),(792,777),(765,780),(735,771),(736,755),(738,745)],[(748,560),(748,660),(749,750),(785,773)],hips=((706,561),(744,560)),drop=8,up=50,sway=9,waist=520,
      layer=[(A,(680,520),(668,605),7,.25)],arms=[([(786,530),(822,512),(842,575),(842,600),(815,598),(808,565)],(806,520),(830,590),7,.75)])
W0=2687
def elder():
    f,b,_=cells(0)[4];f=flipped(f);F=lambda P:[(W0-x,y) for x,y in P]
    return Strider(f,F([(2445,1175),(2400,1196),(2390,1207),(2360,1217),(2330,1219),(2300,1210),(2262,1219),(2230,1209),(2180,1206),(2170,1200),(2145,1196),(2120,1172)]),
      F([(2176,1196),(2226,1196),(2234,1250),(2230,1264),(2170,1285),(2110,1286),(2097,1270),(2104,1248),(2150,1230),(2175,1215)]),
      F([(2205,860),(2204,1040),(2206,1235),(2110,1275)]),hips=(F([(2340,862)])[0],F([(2225,860)])[0]),drop=36,up=90,
      prop=([F([(1955,500),(2024,500),(2024,560),(2026,640),(2030,702),(1995,702),(1996,640),(1955,560)]),F([(2010,774),(2042,774),(2050,900),(2074,1290),(2044,1290),(2012,900)])],F([(2024,738)])[0],F([(2060,1285)])[0],58,.5,(.25,.4,.52),18,[(F([(2014,690)])[0],F([(2026,790)])[0])]),sway=14,waist=840)
def jogger():
    f,b,_=cells(8)[1];f=clean(f,b,.1)
    return Strider(f,[(838,566),(860,592),(870,603),(884,570),(886,606),(912,606),(925,598),(942,584),(960,572),(972,570),(990,582),(1010,590)],
      [(905,600),(930,575),(972,568),(1000,585),(1012,612),(1010,628),(1000,650),(998,660),(982,664),(980,680),(964,692),(952,704),(950,722),(966,755),(966,768),(940,768),(918,750),(902,725),(902,712),(920,690),(930,655),(934,650),(944,640),(944,622),(925,615)],
      [(925,560),(985,625),(925,715),(958,762)],hips=((905,562),(925,560)),drop=4,up=26,sway=5,waist=500,
      arms=[([(845,405),(815,425),(790,500),(790,540),(835,540),(850,470),(858,448),(850,420)],(840,430),(810,530),16,.25),([(1040,450),(1062,410),(1105,405),(1105,460),(1060,512),(1025,505)],(1035,495),(1090,440),12,.75)])
def runaway():
    f,b,_=cells(11)[3]
    return Strider(f,[(1428,666),(1445,685),(1450,697),(1465,710),(1478,717),(1500,718),(1530,724),(1550,722),(1575,710),(1600,704),(1632,707),(1634,698),(1640,670)],
      [(1576,706),(1604,700),(1598,722),(1606,745),(1624,755),(1624,764),(1612,764),(1590,756),(1565,736),(1564,728),(1575,720)],[(1562,555),(1592,640),(1586,728),(1618,758)],hips=((1540,556),(1562,555)),drop=6,up=30,sway=16,waist=530,
      arms=[([(1598,495),(1650,475),(1672,478),(1672,512),(1610,530),(1590,522)],(1600,512),(1660,495),9,.75)])
T_=lambda lo,hi:(lambda x,sw,h:(lo*max(0,-x-.5)-12*max(0,x-.55) if sw==0 else hi*sw*(1 if x<0 else .15)-12*max(0,x)))
def bodyf(b,r,x,l):return lambda u:(b*CO(2*u)+b*.5,r*SI(u+.1),x*SI(u),l*SI(2*u+.2))
G=dict(nobleman=dict(duty=.66,s=46,lift=15,heel=12,toe=T_(26,22),body=bodyf(3.2,.6,2,2)),
  noblewoman=dict(duty=.68,s=34,lift=9,heel=8,toe=T_(20,16),body=bodyf(2.4,.6,2,2)),
  peasant=dict(duty=.62,s=66,lift=24,heel=18,toe=T_(32,30),body=bodyf(5,.8,2,3)),
  villager=dict(duty=.64,s=48,lift=18,heel=14,toe=T_(28,24),body=bodyf(3.6,.7,2,2.5)),
  elder=dict(duty=.7,s=62,lift=22,heel=10,toe=T_(16,14),body=bodyf(6,1.,4,5)),
  jogger=dict(duty=.36,s=112,lift=92,heel=32,off=18,toe=lambda x,sw,h:(46*max(0,-x-.2)-14*max(0,x-.3) if sw==0 else 64*sw*max(0,.55-x*.75))-18,body=lambda u:(12*CO(2*(u-.17))-2,2*SI(2*u+.1),0,4*SI(2*u+.2))),
  runaway=dict(duty=.4,s=84,lift=52,heel=26,off=14,toe=lambda x,sw,h:(40*max(0,-x-.2)-12*max(0,x-.3) if sw==0 else 50*sw*max(0,.6-x*.7))-14,body=lambda u:(10*CO(2*(u-.17))-2,1.8*SI(2*u+.1),0,3*SI(2*u+.2))))
K=dict(nobleman=.365,noblewoman=.377,peasant=.37,villager=.44,elder=.203,jogger=.375,runaway=.445)
ORG=dict(nobleman=(330,240),noblewoman=(750,240),peasant=(1620,250),villager=(600,310),elder=(100,310),jogger=(720,270),runaway=(1340,310))
if __name__=='__main__':
    D=os.environ['SLAVEART']+'/';n=8
    for w in sys.argv[1:] or list(G):
        r=globals()[w]();show([r.frame(i/n,G[w],190,236,K[w],ORG[w]) for i in range(n)],D+'w_'+w+'.png',8,s=1);print(w)
