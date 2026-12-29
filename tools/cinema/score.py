"""The music and the great sounds of the opening, written and played here: nothing is sampled, nothing is borrowed.
An ensemble is many voices reading a one-period wave whose harmonics are shaped by the body of the instrument (strings,
horns, low brass, choir, flute); harp strings are plucked delay lines; drums, bells and cymbals are sums of modes and noise.
All of it stands in one computed hall. usage: score.py <out folder> [cue ...]
beds loop without a seam (their tail is folded into their beginning; each file carries a little more than one turn)."""
import sys,os,json,zlib,numpy as np,soundfile as sf
from scipy.signal import lfilter,butter,sosfilt,fftconvolve
SR=44100;TAU=2*np.pi
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
rs=np.random.RandomState(1)
N={n:i for i,n in enumerate(['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'])}
def hz(s):  # 'D4'
    o=int(s[-1]);return 440*2**((N[s[:-1]]-9)/12+(o-4))
def pk(f,c,w,g):return g*np.exp(-.5*(np.log2(np.maximum(f,1)/c)/w)**2)
BODY={'str':lambda f:(.55+pk(f,300,.5,.6)+pk(f,560,.35,.45)+pk(f,1250,.4,.35)+pk(f,2800,.45,.3))/(1+(f/5200)**3),
 'low':lambda f:(.7+pk(f,120,.6,.6)+pk(f,320,.5,.5)+pk(f,900,.5,.2))/(1+(f/2600)**2.4),
 'horn':lambda f:(.35+pk(f,340,.75,1.3)+pk(f,800,.5,.4))/(1+(f/1500)**2.6),
 'brass':lambda f:(.5+pk(f,220,.7,.8)+pk(f,900,.6,.7)+pk(f,1800,.5,.35))/(1+(f/3300)**2.4),
 'ah':lambda f:.06+pk(f,680,.20,1.6)+pk(f,1100,.17,.95)+pk(f,2700,.16,.36)+pk(f,3500,.14,.2)+pk(f,220,.6,.5),
 'oo':lambda f:.03+pk(f,330,.33,1.6)+pk(f,820,.22,.4)+pk(f,2500,.2,.05),
 'flute':lambda f:1/(1+(f/1500)**2.2)}
SLOPE={'str':1.0,'low':1.0,'horn':1.05,'brass':.85,'ah':1.25,'oo':1.5,'flute':1.7}
_T={}
def table(k,f,bright):
    key=(k,round(f,1),bright)
    if key not in _T:
        n=np.arange(1,int(min(90,13000/f))+1);a=n**-(SLOPE[k]*(1 if bright else 1.55))*BODY[k](n*f)
        r=np.random.RandomState(int(f*10)%9999);ph=r.rand(len(n))*TAU*(.35 if k in('horn','brass') else 1);t=np.arange(2048)/2048*TAU
        w=(a[:,None]*np.sin(n[:,None]*t+ph[:,None])).sum(0);w/=np.sqrt((w**2).mean())+1e-9;_T[key]=np.append(w,w[0])
    return _T[key]
SET={'str':(9,9,.0048,5.6),'low':(6,7,.004,4.9),'horn':(4,3,.0022,4.6),'brass':(4,2.5,.002,4.8),'ah':(12,13,.0062,5.2),'oo':(10,12,.0055,4.9),'flute':(2,4,.0055,5.1)}
def slow(n,rate):
    m=int(n/SR*rate)+4;return np.interp(np.arange(n)/SR*rate,np.arange(m),rs.randn(m))
class Mix:
    def __init__(s,L,tail=6):s.L=L;s.n=int((L+tail)*SR);s.d=np.zeros((s.n,2));s.w=np.zeros((s.n,2))
    def put(s,x,at,g=1,wet=.35):
        i=int(at*SR);x=x[:max(0,s.n-i)];s.d[i:i+len(x)]+=x*g;s.w[i:i+len(x)]+=x*g*wet
    def ens(s,k,note,at,d,v=.5,a=.9,r=1.4,wet=.4,swell=0,pan=0,wide=.8,g=1):
        """d: until it is let go; a, r: seconds to rise and to fade; v: how strongly (louder is brighter); swell: grows by this"""
        f=hz(note) if isinstance(note,str) else note;V,cents,vd,vr=SET[k];n=int((d+r*1.6)*SR);t=np.arange(n)/SR
        e=np.minimum(1,t/a);e=e*e*(3-2*e);q=np.clip((t-d)/r,0,1.6);e=e*np.exp(-3.4*q**1.25)
        if swell:e=e*(1-swell+swell*np.clip(t/max(d,.1),0,1)**1.5)
        T0,T1=table(k,f,0),table(k,f,1);o=np.zeros((n,2));b=np.clip(v*e*1.25,0,1)
        for i in range(V):
            dt=(rs.rand()-.5)*2*cents;vv=vd*(.7+.6*rs.rand())*np.clip((t-.35)/.9,0,1);ff=f*2**(dt/1200)*(1+vv*np.sin(TAU*vr*(.92+.16*rs.rand())*t+rs.rand()*6)+.0011*slow(n,2.2))
            p=np.cumsum(ff)/SR*2048+rs.rand()*2048;j=p.astype(np.int64);fr=p-j;j&=2047
            x=(T0[j]*(1-fr)+T0[j+1]*fr)*(1-b)+(T1[j]*(1-fr)+T1[j+1]*fr)*b
            x=x*(1+.13*slow(n,3.5));dl=int(rs.rand()*.045*SR);x=np.concatenate([np.zeros(dl),x[:n-dl]]);pp=np.clip(pan+wide*(2*(i+.5)/V-1),-1,1)*.785+.785
            o[:,0]+=x*np.cos(pp);o[:,1]+=x*np.sin(pp)
        if k in('ah','oo','flute'):
            br=sosfilt(butter(2,[1800,6500] if k!='flute' else [f*1.5,min(9000,f*6)],'band',fs=SR,output='sos'),rs.randn(n))*(.10 if k!='flute' else .22);o+=br[:,None]
        s.put(o*(e*v/np.sqrt(V))[:,None],at,g*.33,wet)
    def chord(s,k,notes,at,d,**kw):
        for q in notes.split():s.ens(k,q,at+rs.rand()*.03,d,**kw)
    def harp(s,note,at,v=.5,pan=0,wet=.5,damp=.5):
        f=hz(note);n=int(SR*min(6,2.2+260/f*2));P=SR/f;D=int(P-.5);fr=P-.5-D;x=np.zeros(n);b=rs.randn(D);b=lfilter([1-.75*(1-v)],[1,-.75*(1-v)],b);b-=np.roll(b,max(1,int(D*.17)));x[:D]=b
        g=.5**(1/(f*(.9+280/f*.8)));a=np.zeros(D+3);a[0]=1;c0,c1=(1-damp*.5),damp*.5
        a[D]-=g*c0*(1-fr);a[D+1]-=g*(c0*fr+c1*(1-fr));a[D+2]-=g*c1*fr;y=lfilter([1],a,x);y=y/np.sqrt((y[:SR//4]**2).mean())*.16*v;y[-2000:]*=np.linspace(1,0,2000);p=(pan+1)*.785
        s.put(np.stack([y*np.cos(p),y*np.sin(p)],1),at,1.1,wet)
    def bell(s,note,at,v=.4,pan=0,kind='cel',wet=.7):
        f=hz(note);n=int(SR*(3.2 if kind=='cel' else 7));t=np.arange(n)/SR;M=((1,1,1.5),(3.0,.24,.7),(4.02,.3,.5),(6.7,.09,.25)) if kind=='cel' else ((.5,.5,6),(1,1,5),(1.19,.55,3.8),(1.56,.35,2.8),(2,.6,3),(2.66,.3,1.8),(3.01,.25,1.4),(4.17,.14,.9),(5.43,.09,.6))
        y=sum(a*np.sin(TAU*f*m*t+rs.rand())*np.exp(-t*6.9/T/1.5) for m,a,T in M if f*m<15000);y*=np.minimum(1,t/.002)*np.minimum(1,(n/SR-t)/.3);p=(pan+1)*.785;s.put(np.stack([y*np.cos(p),y*np.sin(p)],1),at,.17*v,wet)
    def timp(s,note,at,v=.7,wet=.4):
        f=hz(note);n=int(SR*2.6);t=np.arange(n)/SR;y=sum(a*np.sin(TAU*f*m*(1+.012*np.exp(-t*28))*t)*np.exp(-t/T) for m,a,T in((1,1,.75),(1.5,.6,.55),(1.99,.35,.42),(2.44,.22,.3),(2.9,.12,.24)));y+=sosfilt(butter(2,900,fs=SR,output='sos'),rs.randn(n))*np.exp(-t*70)*.9;s.put(np.stack([y*.95,y*1.02],1),at,.34*v,wet)
    def roll(s,note,at,d,v0,v1):
        t=0
        while t<d:u=t/d;s.timp(note,at+t,(v0+(v1-v0)*u**1.6)*(.85+.3*rs.rand()));t+=.085+.02*rs.rand()
    def taiko(s,at,v=.8,f=62,wet=.35):
        n=int(SR*2);t=np.arange(n)/SR;y=np.sin(TAU*np.cumsum(f*(1+.9*np.exp(-t*34)))/SR)*np.exp(-t*4.6)+.45*np.sin(TAU*f*1.62*t)*np.exp(-t*9)+sosfilt(butter(2,[180,1500],'band',fs=SR,output='sos'),rs.randn(n))*np.exp(-t*42)*1.3;p=.785+(rs.rand()-.5)*.5;s.put(np.stack([y*np.cos(p),y*np.sin(p)],1),at,.62*v,wet)
    def boom(s,at,v=1,f=38,L=5):
        n=int(SR*L);t=np.arange(n)/SR;y=np.sin(TAU*np.cumsum(f*(1+1.5*np.exp(-t*11)))/SR)*np.exp(-t*1.25)*np.minimum(1,t/.004);z=sosfilt(butter(2,240,fs=SR,output='sos'),rs.randn((n)))*np.exp(-t*3.2)*2.2;y=np.tanh((y+z*.6)*1.4);s.put(np.stack([y,y],1),at,.5*v,.35)
    def cym(s,at,d,v=.5,crash=0):
        """a swell that reaches its height after d seconds; crash: it is struck there"""
        n=int(SR*(d+4.5));t=np.arange(n)/SR;e=np.where(t<d,(t/max(d,.01))**2.6,np.exp(-(t-d)*(1.05)));x=np.stack([sosfilt(butter(2,[2600,13500],'band',fs=SR,output='sos'),rs.randn(n)) for _ in(0,1)],1);
        for fq in(3170,4310,5230,6890,8210):x+=(np.sin(TAU*fq*t+3*np.sin(TAU*211*t))*.10)[:,None]
        s.put(x*e[:,None],at,.34*v,.3)
        if crash:s.put(x[:int(4*SR)]*np.exp(-t[:int(4*SR)]*1.5)[:,None],at+d,.4*crash,.35)
    def air(s,at,d,lo,hi,v=.2,a=2,r=2,wet=.4):
        n=int(d*SR);t=np.arange(n)/SR;x=np.stack([sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rs.randn(n)) for _ in(0,1)],1);e=np.minimum(1,t/a)*np.minimum(1,(d-t)/r)*(1+.35*slow(n,.6));s.put(x*e[:,None],at,v,wet)
    def riser(s,at,d,v=.4):
        n=int(d*SR);t=np.arange(n)/SR;u=t/d;o=np.zeros((n,2))
        for i in range(8):
            f=hz('D3')*2**(rs.randint(0,3))*(1+(rs.rand()-.5)*.03)*2**(u**2*1.0);x=np.sin(TAU*np.cumsum(f)/SR+rs.rand()*6);p=rs.rand()*1.57;o+=np.stack([x*np.cos(p),x*np.sin(p)],1)*.2
        z=rs.randn(n);z=z-lfilter([.06],[1,-.94],z);o+=np.stack([z,np.roll(z,311)],1)*.25;s.put(o*(u**2.4*np.minimum(1,(d-t)/.05))[:,None],at,v*.5,.5)
def hall():
    r=np.random.RandomState(3);n=int(SR*4.2);t=np.arange(n)/SR;o=np.zeros((n,2))
    for lo,hi,T,g in((60,250,3.6,.9),(250,1000,3.3,1),(1000,3500,2.4,.9),(3500,9000,1.3,.6)):
        for c in(0,1):o[:,c]+=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),r.randn(n))*np.exp(-6.9*t/T)*g
    o*=np.minimum(1,t/.02)[:,None];o=np.concatenate([np.zeros((int(.028*SR),2)),o])[:n]
    for k in range(9):i=int((.011+.007*k+.004*r.rand())*SR);o[i,k%2]+=6*(.8**k)
    return o/np.sqrt((o**2).sum(0))
IR=hall()
def master(m,loop=0,rms=.1,fade=0):
    w=np.stack([fftconvolve(m.w[:,c],IR[:,c]) for c in(0,1)],1)[:m.n];x=m.d+w*1.15
    x=sosfilt(butter(2,28,'high',fs=SR,output='sos'),x,axis=0)
    if loop:
        L=int(m.L*SR);y=x[:L].copy();z=x[L:]
        while len(z):y[:min(L,len(z))]+=z[:L];z=z[L:]
        x=y
    # the loudness of its loud parts, not of its silences
    b=np.sqrt((x[:len(x)//4410*4410].reshape(-1,4410,2)**2).mean((1,2)));x=x*rms/(np.percentile(b,85)+1e-9);x=np.where(np.abs(x)>.5,np.sign(x)*(.5+.45*np.tanh((np.abs(x)-.5)/.45)),x)
    if loop:p=int(.15*SR);x=np.concatenate([x[-p:],x,x[:p]])
    else:f=int(SR*(fade or 1.5));x[-f:]*=np.linspace(1,0,f)[:,None]**1.5
    return x
C={}
def cue(L,loop=0,rms=.1,tail=6,fade=0):
    def w(f):C[f.__name__]=(f,L,loop,rms,tail,fade);return f
    return w
def pad(m,at,d,lo,mid,hi='',v=.45,choir=0,sw=0,a=1.2):
    for q in lo.split():m.ens('low',q,at,d,v=v,a=a,r=1.8,swell=sw)
    for q in mid.split():m.ens('str',q,at,d,v=v*.8,a=a,r=1.8,swell=sw,g=.85)
    for q in hi.split():m.ens('str',q,at,d,v=v*.7,a=a*1.2,r=2,swell=sw,g=.7)
    if choir:
        for q in mid.split():m.ens('ah',q,at,d,v=choir,a=a*1.3,r=2,swell=sw,wet=.6)
def tune(m,k,S,at,v=.6,g=1,**kw):
    """S: 'D4:2 A4:1.5 ...' lengths in seconds"""
    t=at
    for q in S.split():
        n,d=q.split(':');d=float(d)
        if n!='-':m.ens(k,n,t,d*.98,v=v,a=kw.get('a',.16),r=kw.get('r',.7),wet=kw.get('wet',.5),g=g,pan=kw.get('pan',0),wide=.4)
        t+=d
# ---------------------------------------------------------------- the birth of the universe
@cue(16,1,.05)
def void(m):
    for q,v in(('D1',.5),('A1',.25),('D2',.3)):m.ens('low',q,0,14,v=v,a=3,r=3,wet=.6)
    m.air(0,16,60,190,.16,4,4);m.air(3,11,1900,5200,.012,4,5,1)
    for t,n,p in((2.5,'A5',-.5),(6.8,'D6',.6),(11.2,'E6',-.2)):m.bell(n,t,.16,p,wet=1.2)
    m.ens('oo','D3',6,7,v=.16,a=4,r=3,wet=.9)
@cue(12,0,.085,5)
def spark(m):
    m.boom(0,.9,41);m.cym(0,.02,.16);m.bell('D5',.05,.5,0,'bell');m.air(0,9,3000,9000,.035,.05,8,1)
    for i,(t,n) in enumerate(((.4,'D3'),(1.2,'A3'),(2.4,'E4'),(3.6,'A4'),(5,'D5'))):m.ens('ah',n,t,10-t,v=.4,a=2.2,r=2,wet=.7,swell=.5);m.ens('str',n,t,10-t,v=.35,a=2.5,r=2,swell=.5)
    for i,n in enumerate('D5 A5 E6 A6 D6 E6 A6 D7'.split()):m.bell(n,.7+i*.62,.34,(-1)**i*.6)
    m.ens('low','D2',.3,10,v=.4,a=2,r=2);m.riser(2.5,5.5,.35);m.cym(3.3,4.6,.3)
@cue(26,0,.13,6)
def cosmos(m):
    m.boom(0,1.1,36);m.cym(0,.01,.4,.5);m.timp('D2',0,.9)
    P=((0,5,'D1 D2 A2','D3 F3 A3','D4 A4'),(5,5,'Bb1 F2','D3 F3 Bb3','D4 F4'),(10,5,'F1 F2 C2','C3 F3 A3','C4 A4'),(15,4,'C2 G2','E3 G3 C4','E4 G4'),(19,7,'D1 D2 A2','D3 F#3 A3','D4 F#4 A4'))
    for t,d,lo,mid,hi in P:pad(m,t,d,lo,mid,hi,v=.55+.02*t,choir=.42+.015*t,a=.7);m.timp(lo.split()[0].replace('1','2'),t,.7)
    tune(m,'horn','D4:2.5 A4:2.5 Bb4:1.7 A4:1.6 G4:1.7 A4:2.5 F4:2.5 G4:2 E4:2 F#4:6',0,.75,1.15)
    tune(m,'str','- :0'.replace(' ','')+' D5:5 F5:3.4 E5:1.6 C5:2.5 F5:2.5 G5:4 A5:7',0,.5,.8,a=.5)
    for i in range(52):t=i*.5;c=P[min(4,[k for k in range(5) if P[k][0]<=t][-1])];q=(c[3]+' '+c[4]).split();m.harp(q[(i*2+i//4)%len(q)],t,.4,np.sin(i*.8)*.6)
    m.roll('D2',16.6,2.4,.1,.8);m.cym(15.4,3.6,.5,.5);m.boom(19,.9,36);m.taiko(19,.9)
@cue(12,1,.05)
def choice(m):
    m.ens('low','D2',0,11,v=.3,a=2.5,r=2.5);m.ens('low','A2',0,11,v=.24,a=2.5,r=2.5)
    for q in('D3','E3','A3'):m.ens('oo',q,.3,10.5,v=.26,a=3,r=3,wet=.7)
    for i in range(16):m.bell('D5 A5 E6 F#6 A6 E6 D6 A5'.split()[i%8],i*.75,.2+.08*(i%4==0),np.sin(i)*.7,wet=.9)
# ---------------------------------------------------------------- the seven acts: a bed that waits, and what the pulse lets loose
@cue(16,1,.065)
def b1(m):
    pad(m,0,8,'D1 D2 A2','D3 F3','',.38);pad(m,8,8,'Bb1 F2','D3 F3','',.38);m.air(0,16,90,400,.06,3,3)
    for i in range(32):
        if i%8 in(0,3,6):m.ens('low','D2' if i<16 else 'Bb1',i*.5,.3,v=.5,a=.03,r=.3,wet=.3)
    for t,n in((1,'A4'),(4.5,'F5'),(9,'D5'),(12.5,'Bb4')):m.bell(n,t,.22,rs.rand()-.5)
    m.ens('horn','D3',4,3.4,v=.3,a=1);m.ens('horn','F3',12,3.4,v=.3,a=1)
@cue(12,0,.13,5)
def r1(m):
    m.boom(0,1.2,36);m.taiko(0,1);m.cym(0,.01,.3,.3)
    for t,d,lo,mid,hi in((0,3,'D1 D2 A2','D3 F3 A3','D4'),(3,3,'Bb1 F2','D3 F3 Bb3','F4'),(6,3,'C2 G2','E3 G3 C4','G4'),(9,3,'D1 D2 A2','D3 F3 A3','D4 A4')):pad(m,t,d,lo,mid,hi,.6,.4,a=.35);m.taiko(t,.8);m.taiko(t+1.5,.5);m.taiko(t+2.25,.4)
    tune(m,'brass','D3:1.5 F3:1.5 G3:1.5 F3:1.5 G3:1.5 C4:1.5 D4:3',0,.7,.9)
@cue(16,1,.075)
def b2(m):
    pad(m,0,8,'G1 D2 G2','Bb2 D3 G3','',.45);pad(m,8,8,'D1 D2 A2','A2 D3 F3','',.45);m.air(0,16,40,130,.35,2,2,.2)
    for i in range(32):
        v=(.75,0,.3,.42,0,.3,.55,.25)[i%8]
        if v:m.taiko(i*.5,v*.75,58 if i%8 else 50)
    tune(m,'brass','G2:3 Bb2:1 A2:4 D2:3 F2:1 E2:4',0,.45,.8,a=.3)
@cue(12,0,.145,5)
def r2(m):
    m.boom(0,1.4,32);m.cym(0,.01,.5,.7)
    for t,d,lo,mid,hi in((0,3,'G1 G2 D2','G3 Bb3 D4','G4'),(3,3,'Eb2 Bb1','G3 Bb3 Eb4','G4'),(6,3,'C2 G2','G3 C4 Eb4','G4'),(9,3,'D1 D2 A2','F#3 A3 D4','A4')):pad(m,t,d,lo,mid,hi,.72,.5,a=.2)
    for i in range(24):m.taiko(i*.5,(.9,.35,.55,.7)[i%4],52 if i%4==0 else 66)
    tune(m,'brass','G3:1.5 D4:1.5 Eb4:1 D4:1 Bb3:1 C4:1.5 Eb4:1.5 D4:3',0,.85,1.1,a=.08);m.roll('D2',9.4,2.2,.6,.1)
@cue(16,1,.065)
def b3(m):
    pad(m,0,8,'Bb1 F2','D3 F3 A3','C5',.32,.2);pad(m,8,8,'F1 C2','C3 E3 A3','G4',.32,.2);m.air(0,16,500,4200,.03,4,4,.6)
    for i in range(64):q=('Bb2 F3 A3 C4 D4 F4 A4 C5' if i<32 else 'F2 C3 G3 A3 C4 E4 G4 A4').split();k=i%16;m.harp(q[k if k<8 else 15-k],i*.25,.34+.1*(i%8==0),np.sin(i*.4)*.7)
    for t,n in((2,'F5'),(6,'A5'),(10,'E5'),(13,'G5')):m.bell(n,t,.22,rs.rand()-.5)
@cue(12,0,.12,5)
def r3(m):
    m.boom(0,.9,40);m.cym(0,1.4,.45,.3)
    P=((0,3,'Bb1 F2','D3 F3 Bb3','D4 F4'),(3,3,'F1 C2','C3 F3 A3','C4 F4'),(6,3,'C2 G2','E3 G3 C4','E4 G4'),(9,3,'D2 A2','D3 F3 A3','D4 A4'))
    for t,d,lo,mid,hi in P:pad(m,t,d,lo,mid,hi,.55,.5,a=.6)
    for i in range(72):c=P[min(3,i//18)];q=(c[2]+' '+c[3]+' '+c[4]).split();k=i%14;m.harp(q[(k if k<7 else 13-k)%len(q)],i/6,.5,np.sin(i*.35)*.8)
    tune(m,'str','F5:1.5 D5:1.5 C5:1.5 A4:1.5 G4:1 C5:1 E5:1 D5:3',0,.6,1,a=.3);tune(m,'flute','- :0 F5:3 A5:3 G5:3 A5:3'.replace('- :0 ',''),0,.45,.7,a=.4)
@cue(16,1,.07)
def b4(m):
    pad(m,0,8,'D1 D2 A2','D3 F3 A3','',.42);pad(m,8,8,'C2 G2','C3 E3 G3','',.42);m.roll('D2',2,5.5,.05,.28);m.roll('C2',10,5.5,.05,.28);m.air(0,16,35,110,.35,3,3,.2)
    tune(m,'horn','D3:2 A3:4 G3:2 C3:2 G3:4 A3:2',0,.4,.95,a=.35)
@cue(14,0,.16,6)
def r4(m):
    m.boom(0,1.5,31);m.cym(0,.01,.6,.9);m.taiko(0,1.2)
    for t,d,lo,mid,hi in((0,3,'F1 F2 C2','F3 A3 C4','F4 A4'),(3,2,'C2 G2','E3 G3 C4','G4'),(5,2,'D2 A2','F3 A3 D4','F4'),(7,2,'Bb1 F2','F3 Bb3 D4','F4 Bb4'),(9,5,'C2 G2 C1','G3 C4 E4','G4 C5')):pad(m,t,d,lo,mid,hi,.8,.62,a=.2);m.timp(lo.split()[0].replace('1','2'),t,1);m.taiko(t+1,.6);m.taiko(t+1.5,.45)
    tune(m,'horn','F4:1.5 C5:1.5 Bb4:.7 A4:.7 G4:.6 A4:1.3 D4:.7 F4:1 D5:1 C5:5',0,.95,1.3,a=.09);tune(m,'brass','F3:1.5 C4:1.5 E4:2 D4:2 Bb3:2 C4:5',0,.85,1);m.cym(7.2,1.8,.5,.7);m.roll('C2',10,3,.7,.1)
@cue(16,1,.065)
def b5(m):
    for t,lo,mid in((0,'C2 G2','E3 G3 B3'),(4,'G1 D2','D3 G3 B3'),(8,'A1 E2','C3 E3 A3'),(12,'F1 C2','C3 F3 A3')):pad(m,t,4,lo,mid,'',.34,.14)
    tune(m,'flute','E5:1.5 G5:.5 B5:2 A5:1 G5:1 D5:2 C5:1.5 E5:.5 A5:2 G5:1 F5:1 C5:2',0,.42,.75,a=.12)
    for i in range(32):q='C4 E4 G4 B4;D4 G4 B4 D5;C4 E4 A4 C5;C4 F4 A4 C5'.split(';')[i//8].split();m.harp(q[(0,2,1,3,2,1,3,2)[i%8]],i*.5,.32,np.sin(i*.7)*.6)
    m.air(0,16,400,2400,.03,5,5,.5)
@cue(12,0,.13,5)
def r5(m):
    m.boom(0,.8,41);m.cym(0,1.2,.45,.3)
    for t,d,lo,mid,hi in((0,3,'C2 G2','E3 G3 C4','E4 G4'),(3,3,'G1 D2','D3 G3 B3','D4 G4'),(6,3,'A1 E2','E3 A3 C4','E4 A4'),(9,3,'F1 C2','F3 A3 C4','F4 A4')):pad(m,t,d,lo,mid,hi,.6,.5,a=.35);m.timp(lo.split()[0].replace('1','2'),t,.5)
    tune(m,'str','G5:1.5 E5:1.5 D5:1 G5:1 B5:1 C6:1.5 B5:.75 A5:.75 A5:3',0,.65,1.1,a=.2);tune(m,'horn','C4:1.5 G4:1.5 B4:3 A4:1.5 E4:1.5 F4:3',0,.65,1)
    for i in range(48):q='C4 E4 G4 C5 E5;D4 G4 B4 D5 G5;A3 E4 A4 C5 E5;F3 C4 F4 A4 C5'.split(';')[i//12].split();m.harp(q[i%5],i*.25,.42,np.sin(i*.5)*.7)
@cue(16,1,.065)
def b6(m):
    for t,lo,mid in((0,'D2 A2','F#3 A3 D4'),(4,'G1 D2','G3 B3 D4'),(8,'B1 F#2','F#3 B3 D4'),(12,'A1 E2','E3 A3 C#4')):pad(m,t,4,lo,mid,'',.32,.2)
    for i in range(32):
        q='D4 F#4 A4 D5;G4 B4 D5 G5;F#4 B4 D5 F#5;E4 A4 C#5 E5'.split(';')[i//8].split();m.harp(q[(0,1,2,3,1,3,2,1)[i%8]],i*.5,.4,np.sin(i*.9)*.6,damp=.7)
        if i%4==2:m.bell(q[3],i*.5,.2,-np.sin(i)*.6)
    tune(m,'flute','- :0 A5:1 F#5:1 D5:2 B5:1.5 A5:.5 G5:2 F#5:1 D5:1 F#5:2 E5:4'.replace('- :0 ',''),0,.4,.7,a=.1)
@cue(14,0,.14,6)
def r6(m):
    m.boom(0,.9,40);m.cym(0,.6,.5,.5)
    for t,d,lo,mid,hi in((0,3,'D2 A2','F#3 A3 D4','F#4 A4'),(3,3,'G1 D2','G3 B3 D4','G4 B4'),(6,2,'E2 B2','G3 B3 E4','G4'),(8,2,'A1 E2','E3 A3 C#4','E4 A4'),(10,4,'D1 D2 A2','F#3 A3 D4','F#4 A4 D5')):pad(m,t,d,lo,mid,hi,.66,.6,a=.25);m.timp(lo.split()[0].replace('1','2'),t,.75);m.taiko(t+1,.35);m.taiko(t+1.5,.3)
    tune(m,'horn','D4:1.5 A4:1.5 B4:1 A4:1 G4:1 E4:1 G4:1 A4:2 D5:4',0,.85,1.2,a=.1);tune(m,'str','F#5:3 D5:1.5 G5:1.5 B5:2 A5:2 A5:4',0,.6,.9,a=.3)
    for i in range(56):q='D4 F#4 A4 D5 F#5'.split() if i//12 in(0,4) else 'G4 B4 D5 G5 B5'.split() if i//12==1 else 'A4 C#5 E5 A5 E5'.split();m.harp(q[i%5],i*.25,.4,np.sin(i*.6)*.7)
@cue(30,0,.085,8,6)
def b7(m):
    for t,d,lo,mid,hi,v in((0,5,'D2 A2','D3 F#3 A3','',.28),(5,5,'B1 F#2','D3 F#3 B3','',.32),(10,5,'G1 D2','B2 D3 G3','D4',.36),(15,5,'A1 E2','C#3 E3 A3','E4',.4),(20,5,'Bb1 F2','D3 F3 Bb3','D4 F4',.48),(25,7,'C2 G2','E3 G3 C4','E4 G4',.58)):pad(m,t,d,lo,mid,hi,v,v*.7,a=1.4)
    tune(m,'flute','D5:2.5 A5:2.5 B5:2.5 A5:1.2 F#5:1.3 G5:5',0,.36,.7,a=.3);tune(m,'horn','A3:2.5 E4:2.5 D4:2.5 F4:2.5 E4:2.5 G4:4.5',15,.5,1,a=.3)
    for i in range(60):q='D4 F#4 A4;D4 F#4 B4;D4 G4 B4;E4 A4 C#5;F4 Bb4 D5;G4 C5 E5'.split(';')[min(5,i//10)].split();m.harp(q[i%3],i*.5,.26+.003*i,np.sin(i*.7)*.6)
    m.roll('C2',26,5,.05,.5);m.cym(26,5,.4)
@cue(30,0,.17,7,7)
def r7(m):
    m.boom(0,1.6,29,7);m.cym(0,.01,.8,1.1);m.taiko(0,1.3);m.bell('D4',0,.8,0,'bell')
    for t,d,lo,mid,hi,v in((0,4,'D1 D2 A2','F#3 A3 D4','F#4 A4 D5',.9),(4,3,'G1 D2 G2','G3 B3 D4','G4 B4',.85),(7,3,'B1 F#2','F#3 B3 D4','F#4 D5',.8),(10,3,'A1 E2 A2','E3 A3 C#4','E4 A4',.85),(13,3,'Bb1 F2 Bb2','F3 Bb3 D4','F4 Bb4',.85),(16,3,'C2 G2 C1','G3 C4 E4','G4 C5',.9),(19,9,'D1 D2 A2','F#3 A3 D4','F#4 A4 D5',.8)):
        pad(m,t,d,lo,mid,hi,v,v*.8,a=.2);m.timp(lo.split()[0].replace('1','2'),t,1)
        for q,z in((1,.5),(1.5,.4),(2.5,.45)):
            if t<19:m.taiko(t+q,z)
    tune(m,'horn','D4:2 A4:2 B4:1 A4:1 G4:1 A4:1.5 D5:1.5 C#5:1.5 A4:1.5 Bb4:1.5 D5:1.5 E5:3 F#5:4 D5:5',0,1,1.35,a=.08)
    tune(m,'brass','D3:4 G3:3 B3:3 A3:3 Bb3:3 C4:3 D4:8',0,.85,1.05);tune(m,'str','F#5:4 G5:3 F#5:3 E5:3 F5:3 G5:3 A5:9',0,.7,1,a=.25)
    m.cym(16.6,2.4,.7,1);m.boom(19,1.3,30,7);m.taiko(19,1.2);m.bell('D5',19,.6,.2,'bell');m.bell('A4',23,.4,-.3,'bell');m.roll('D2',19.1,3,.8,.05)
    for i in range(20):m.bell('D6 A5 F#6 E6 A6'.split()[i%5],19.4+i*.42,.26*(1-i/24),np.sin(i)*.7)
# ---------------------------------------------------------------- the great sounds
@cue(5,0,.15,3)
def x_pulse(m):
    n=int(SR*4);t=np.arange(n)/SR
    m.boom(0,.8,44,4);m.air(0,3.6,900,7000,.16,.05,3.4,.9)
    for i,q in enumerate('D5 A5 D6 E6 A6'.split()):m.bell(q,.03+i*.055,.55,(-1)**i*.5,wet=1)
    m.ens('ah','D4',0,1.6,v=.5,a=.12,r=1.8,wet=1);m.ens('ah','A4',0,1.6,v=.45,a=.12,r=1.8,wet=1)
@cue(5,0,.17,3)
def x_boom(m):m.boom(0,1.6,30,5);m.taiko(0,1.2);m.taiko(.04,1,48);m.cym(0,.01,.25,.3)
@cue(6,0,.12,2)
def x_rise(m):m.riser(0,5.8,1);m.cym(0,5.8,.7);m.air(0,6,120,900,.3,5,.2)
@cue(8,1,.09)
def x_rumble(m):
    m.air(0,8,28,90,1,.01,.01,.2);m.air(0,8,90,320,.25,.01,.01,.2)
    for t in(1.1,2.9,4.2,6.4):m.boom(t,.35,34+rs.rand()*14,2)
@cue(8,1,.07)
def x_rain(m):
    m.air(0,8,900,8500,.5,.01,.01,.2);m.air(0,8,150,700,.35,.01,.01,.2)
    for t in(2.2,6.1):
        n=int(SR*3.5);q=np.arange(n)/SR;x=sosfilt(butter(2,180,fs=SR,output='sos'),rs.randn(n))*np.exp(-q*1.3)*np.minimum(1,q/.12)*(1+.7*slow(n,6));m.put(np.stack([x,np.roll(x,400)],1),t,1.6,.6)
@cue(8,1,.05)
def x_wind(m):
    for f in(330,520,780):
        n=int(SR*8);w=sosfilt(butter(2,[f*.8,f*1.25],'band',fs=SR,output='sos'),rs.randn(n))*(1+.7*np.sin(TAU*np.arange(n)/n*rs.randint(1,4)+rs.rand()*6));p=rs.rand()*1.57;m.put(np.stack([w*np.cos(p),w*np.sin(p)],1),0,1,.4)
if __name__=='__main__':
    for k in (sys.argv[2:] or C):
        f,L,loop,rms,tail,fade=C[k];rs.seed(zlib.crc32(k.encode())%99991);m=Mix(L,tail);f(m);x=master(m,loop,rms,fade);sf.write(f'{OUT}/{k}.wav',x,SR)
        print(k,round(len(x)/SR,1),'s peak',round(np.abs(x).max(),2),'rms',round(np.sqrt((x**2).mean()),3),flush=True)
