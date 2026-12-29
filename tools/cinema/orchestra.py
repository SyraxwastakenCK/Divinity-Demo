"""The music of the opening, played by a real orchestra: every note is a recording of a player (Versilian Studios Chamber
Orchestra 2, Community Edition, by Sam Gossner and others; CC0, github.com/sgossner/VSCO-2-CE). The choir, the deepest booms
and the wind are still made in score.py, which also stays as the first, wholly computed score.
usage: orchestra.py <out folder> <VSCO-2-CE folder> [cue ...]   Same cues, same loops as score.py; x_* effects are layered."""
import sys,os,re,glob,zlib,numpy as np,soundfile as sf
from fractions import Fraction
from scipy.signal import resample_poly,butter,sosfilt
A=sys.argv[:];sys.argv=A[:2]
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import score as S
from score import SR,TAU,N,Mix,master
VS=A[2];CU=A[3:]
def md(s):return N[s[:-1]]+12*(int(s[-1])+1) if isinstance(s,str) else s
NS={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
# folder, octave the names are written below the sound, seat (-1 left .. 1 right), stands (how many different recordings sound at once), hall
I={'vln':('Strings/Violin Section/susVib',1,-.45,2,.45),'vlnT':('Strings/Violin Section/Trem',1,-.45,1,.45),'vlnS':('Strings/Violin Section/Spic',1,-.45,2,.4),
 'vla':('Strings/Viola Section/susvib',1,.12,1,.45),'vlaT':('Strings/Viola Section/trem',1,.12,1,.45),'vlaS':('Strings/Viola Section/spic',1,.12,2,.4),
 'vc':('Strings/Cello Section/susvib',1,.38,2,.42),'vcT':('Strings/Cello Section/trem',1,.38,1,.45),'vcS':('Strings/Cello Section/spic',1,.38,2,.38),
 'cb':('Strings/Solo Contrabass/SusVib',1,.5,3,.35),'cbS':('Strings/Solo Contrabass/Spic',1,.5,3,.3),
 'hn':('Brass/F Horn/sus',1,-.28,4,.75),'tbn':('Brass/Tenor Trombone/sus',1,.3,3,.55),'tbnS':('Brass/Tenor Trombone/stac',1,.3,3,.5),'tba':('Brass/Tuba/sus',1,.42,1,.5),'tpt':('Brass/Trumpet/sus',1,.16,3,.6),
 'fl':('Woodwinds/Flute/susvib',1,-.12,1,.65),'ob':('Woodwinds/Oboe/Vib',1,.06,1,.6),'cl':('Woodwinds/Clarinet/susLong',1,-.06,1,.6),'bsn':('Woodwinds/Bassoon/sus',1,.18,1,.55),
 'harp':('Strings/Harp',0,-.55,1,.5),'org':('Keys/Organ/Loud',0,0,1,.7),'orgq':('Keys/Organ/Quiet',0,0,1,.8)}
BANK={}
def load(f):
    x,r=sf.read(f,always_2d=True)
    if x.shape[1]==1:x=np.repeat(x,2,1)
    if r!=SR:q=Fraction(SR,r).limit_denominator(1000);x=resample_poly(x,q.numerator,q.denominator)
    return x
def bank(k):
    if k in BANK:return BANK[k]
    d,oc,*_=I[k];B={}
    for f in sorted(glob.glob(os.path.join(VS,d,'*.wav'))):
        b=os.path.basename(f)
        if k in('org','orgq'):
            n=int(re.findall(r'_(\d+)',b)[0]);m=(23+n if 'Pedal' in b else 35+n) if k=='org' else (n-28 if 'Pedal' in b else n-86);v=1
            if k=='org' and 'Pedal' in b and m>38 or k=='orgq' and 'Pedal' in b and m>47:continue
        else:
            q=re.search(r'_([A-G]#?)(\d)[_.]',b);m=NS[q[1]]+12*(int(q[2])+1+oc);z=re.search(r'_v(\d)',b);v=int(z[1]) if z else {'p':1,'mf':2,'f':3}.get((re.search(r'_(p|mf|f)[_.]',b) or [0,'mf'])[1],2)
        B.setdefault(m,{}).setdefault(v,[]).append(f)
    BANK[k]=B;return B
_C={}
def tone(k,f,m0,m1):
    """a recording moved to the pitch wanted, cut to where it begins, as loud as any other"""
    key=(f,round(m1-m0,2))
    if key not in _C:
        x=load(f);e=np.abs(x).max(1);pk=e.max();on=int(np.argmax(e>pk*(.10 if k in('vln','vla','vc','cb','hn') else .05)));x=x[max(0,on-int(.004*SR)):]
        L=len(e)-np.argmax(e[::-1]>pk*.10)-on;x=x[:max(L,2000)]
        r=2**((m0-m1)/12)
        if abs(r-1)>1e-4:q=Fraction(r).limit_denominator(240);x=resample_poly(x,q.numerator,q.denominator)
        a=x[int(.25*SR):int(1.6*SR)] if len(x)>SR else x[:int(.25*SR)]
        x=x/(np.sqrt((a**2).mean())+1e-9)*.1;x[:90]*=np.linspace(0,1,90)[:,None];_C[key]=x.astype(np.float32)
    return _C[key]
def hold(x,n):
    """long enough: the steady middle goes round, its seams laid over one another"""
    if len(x)>=n+int(.2*SR):return x[:n].astype(float)
    a,b=int(min(1.1*SR,len(x)*.3)),int(len(x)-min(.9*SR,len(x)*.2));X=int(min(.7*SR,(b-a)*.35));y=x[:b].astype(float);w=np.sqrt(np.linspace(0,1,X))[:,None]
    while len(y)<n+X:s=x[a+S.rs.randint(0,max(1,X//2)):b];y=np.concatenate([y[:-X],y[-X:]*w[::-1]+s[:X]*w,s[X:]])
    return y[:n]
class Orc(Mix):
    rr=0;q=(1,0)   # tempo: everything after the second number comes this much sooner, so that the height of a piece falls inside its scene
    def at_(s,t):k,h=s.q;return t if t<=h else h+(t-h)*k
    def len_(s,t,d):return s.at_(t+d)-s.at_(t)
    def ens(s,k,n,at,d,**kw):super().ens(k,n,s.at_(at),s.len_(at,d),**kw)
    def boom(s,at,*a,**kw):super().boom(s.at_(at),*a,**kw)
    def taiko(s,at,*a,**kw):super().taiko(s.at_(at),*a,**kw)
    def pick(s,k,m,skip=0):
        B=bank(k);q=sorted(B,key=lambda c:abs(c-m)+(.3 if c<m else 0));return q[min(skip,len(q)-1)]
    def play(s,k,note,at,d,v=.6,a=.1,r=.5,swell=0,g=1,wet=None,pan=None,stands=None):
        """one part: d until the bow lifts; v 0..1 how strongly (the louder recording comes in with it); swell: grows by this"""
        d=s.len_(at,d);at=s.at_(at);m=md(note);fo,oc,seat,st,hw=I[k];st=stands or st;n=int((d+r*1.5)*SR);t=np.arange(n)/SR
        e=np.minimum(1,t/max(a,.004));e=e*e*(3-2*e);q=np.clip((t-d)/r,0,1.5);e=e*np.exp(-4*q**1.2)*np.minimum(1,(n-np.arange(n))/400)
        if swell:e=e*(1-swell+swell*np.clip(t/max(d,.1),0,1)**1.4)
        b=np.clip((v*e-.28)/.5,0,1)[:,None];o=np.zeros((n,2));B=bank(k)
        for i in range(st):
            c=s.pick(k,m,i if abs(s.pick(k,m,i)-m)<5 else 0);V=sorted(B[c]);dt=(S.rs.rand()-.5)*(.16 if st>1 else .03);dl=int((S.rs.rand()*.028 if i else 0)*SR)
            lo=hold(tone(k,B[c][V[0]][0],c,m+dt),n);x=lo if len(V)<2 else lo*(1-b)+hold(tone(k,B[c][V[-1]][0],c,m+dt),n)*b
            if dl:x=np.concatenate([np.zeros((dl,2)),x[:-dl]])
            sp=(i-(st-1)/2)*.22 if st>1 else 0;p=np.clip((seat if pan is None else pan)+sp,-1,1);o+=x*np.array([np.sqrt(1-max(0,p)),np.sqrt(1+min(0,p))])
        s.put(o*(e*(.25+.75*v)*v**.6/np.sqrt(st))[:,None],at,g*1.5,hw if wet is None else wet)
    def hit(s,k,note,at,v=.6,g=1,wet=None):
        """a short stroke; the same recording never twice in a row"""
        at=s.at_(at);m=md(note);fo,oc,seat,st,hw=I[k];B=bank(k)
        for i in range(st):
            c=s.pick(k,m,i if abs(s.pick(k,m,i)-m)<5 else 0);V=sorted(B[c]);F=B[c][V[min(len(V)-1,int(v*len(V)))]];s.rr+=1;x=tone(k,F[s.rr%len(F)],c,m+(S.rs.rand()-.5)*.1);p=np.clip(seat+(i-(st-1)/2)*.2,-1,1);s.put(x*np.array([np.sqrt(1-max(0,p)),np.sqrt(1+min(0,p))]),at+S.rs.rand()*.012,g*1.5*(.2+.8*v)/np.sqrt(st),hw if wet is None else wet)
    def wav(s,f,at,g=1,wet=.4,rate=1,cut=0,peak=1,frm=0,pan=0):
        """a great single stroke. peak: the place of its height falls on `at`"""
        at=s.at_(at);key=(f,rate)
        if key not in _C:
            x=load(os.path.join(VS,f));e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>e.max()*.02))-60):]
            if rate!=1:q=Fraction(1/rate).limit_denominator(200);x=resample_poly(x,q.numerator,q.denominator)
            _C[key]=x/np.abs(x).max()
        x=_C[key]*np.array([np.sqrt(1-max(0,pan)),np.sqrt(1+min(0,pan))])
        if cut:x=x[:int(cut*SR)]*np.minimum(1,(int(cut*SR)-np.arange(min(len(x),int(cut*SR))))/(.25*cut*SR))[:,None]
        if peak==2:
            e=np.convolve(np.abs(x).max(1),np.ones(2205)/2205,'same');i=int(e.argmax());st=int(at*SR)-i
            if st<0:x=x[-st:]*np.minimum(1,np.arange(len(x)+st)/3000)[:,None];st=0
            at=st/SR
        s.put(x,at,g,wet)
    TM={1:41.85,2:34.65,3:37.4,4:40.15,5:42.5}
    def timp(s,note,at,v=.7,wet=.45):
        m=md(note)
        while m>46:m-=12
        while m<33:m+=12
        i=min(s.TM,key=lambda q:abs(s.TM[q]-m));s.rr+=1;V=4 if v>.7 and i>1 else 3 if v>.35 else 1;s.wav(f'Percussion/Timpani/Timpani{i}_Hit_v{V}_rr{s.rr%2+1}_Sum.wav',at,.62*v,wet,rate=round(2**((m-s.TM[i])/12),3))
    def troll(s,note,at,d,v0,v1):
        d=s.len_(at,d);at=s.at_(at);m=md(note)
        while m>46:m-=12
        while m<33:m+=12
        i=min(s.TM,key=lambda q:abs(s.TM[q]-m));x=load(os.path.join(VS,f'Percussion/Timpani/Rolls/Timpani{i}_Roll_v{4 if i==5 else 5}_rr1_Sum.wav'));q=Fraction(2**((s.TM[i]-m)/12)).limit_denominator(100);x=resample_poly(x,q.numerator,q.denominator);n=int((d+.5)*SR);x=hold(x/np.abs(x).max(),n);t=np.arange(n)/SR
        s.put(x*((v0+(v1-v0)*np.clip(t/d,0,1)**1.7)*np.minimum(1,(n/SR-t)/.5))[:,None],at,.6,.45)
    DR=['VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1.wav','VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_2.wav','VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_f_1.wav']
    def drum(s,at,v=.8,rate=.86,both=1):
        """the great drums: a skin as tall as a man, a deep one behind it"""
        s.rr+=1;s.wav(s.DR[s.rr%3],at,.62*v,.4,rate=round(rate*(1+.03*(s.rr%4)),3),pan=((s.rr*7)%5-2)*.18)
        if both:s.taiko(at,.55*v,54)
    def bass(s,at,v=1,rate=.9):s.wav('VSCO 1 Percussion/drums/bass/bdrum_fff_%d.wav'%(1+s.rr%2),at,.75*v,.45,rate=rate);s.rr+=1
    def crash(s,at,v=1):s.wav('VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_ff_loose.wav',at,.42*v,.4)
    def gong(s,at,v=1,rate=.8):s.wav('VSCO 1 Percussion/varMetal/Gong/gong_hit_ff.wav',at,.55*v,.4,rate=rate)
    def swell(s,at,v=1,kind='Median'):s.wav(glob.glob(os.path.join(VS,'Percussion',f'susCymb1-cresc-{kind}*'))[0][len(VS):].lstrip('/'),at,.42*v,.35,peak=2)
    def tbell(s,note,at,v=.6):
        m=md(note);T={60:'TB_hit_C4',67:'TB_hit_G4',72:'TB_hit_C5',77:'TB_hit_F5'};c=min(T,key=lambda q:abs(q-m));s.wav(glob.glob(os.path.join(VS,'Percussion',T[c]+'*'))[0][len(VS):].lstrip('/'),at,.4*v,.8,rate=round(2**((m-c)/12),3))
    def harps(s,notes,at,step,v=.4,n=None,pat=None,g=1):
        q=notes.split();n=n or len(q)
        for i in range(n):j=(pat[i%len(pat)] if pat else i)%len(q);s.pl(q[j],at+i*step,v*(1.15 if i%4==0 else .9),g)
    def pl(s,note,at,v=.4,g=1):
        at=s.at_(at);m=md(note);c=s.pick('harp',m);B=bank('harp');F=list(B[c].values())[0];x=tone('harp',F[0],c,m);n=min(len(x),int(3.2*SR));x=x[:n]*np.minimum(1,(n-np.arange(n))/(.6*SR))[:,None];s.put(x*np.array([1.18,.75]),at+S.rs.rand()*.012,g*1.0*v,.55)
    def choir(s,notes,at,d,v=.5,a=.9,r=1.8,vow='ah',swell=0):
        for q in notes.split():s.ens(vow,q,at+S.rs.rand()*.05,d,v=v,a=a,r=r,wet=.95,swell=swell,g=.8)
    def many(s,k,notes,at,d,**kw):
        for q in notes.split():s.play(k,q,at+S.rs.rand()*.02,d,**kw)
    def tune(s,ks,T,at,v=.7,g=1,a=.05,r=.28,up=0,**kw):
        """a line sung by one part or several: 'D4:1.5 A4:1.5 -:1 ...', each note leaning into the next"""
        t=at
        for q in T.split():
            n,d=q.split(':');d=float(d)
            if n!='-':
                for k in ks.split():s.play(k.split('+')[0],md(n)+up+(12*int(k.split('+')[1]) if '+' in k else 0),t,d+.05,v=v*(1.04 if d>=1.4 else .95),a=a,r=r,g=g,**kw)
            t+=d
    def run(s,k,P,at,step,n,v=.6,acc=(1,.62,.74,.62),v1=None,g=1):
        """a driving figure of short strokes"""
        q=P.split()
        for i in range(n):
            u=v if v1 is None else v+(v1-v)*i/n;c=q[i%len(q)]
            if c!='-':s.hit(k,c,at+i*step,u*acc[i%len(acc)],g)
    def full(s,at,d,lo,mid,hi,v=.8,a=.06,r=.6,brass=1,ch=0,sw=0,org=0):
        """everyone: basses, tuba and cellos below; violas, horns and trombones within; violins above"""
        L=lo.split();s.play('cb',L[0],at,d,v=v,a=a,r=r,swell=sw);s.play('vc',L[-1],at,d,v=v,a=a,r=r,swell=sw)
        for q in L[1:]:s.play('vc',q,at,d,v=v*.9,a=a,r=r,swell=sw)
        for q in mid.split():s.play('vla',q,at,d,v=v*.85,a=a,r=r,swell=sw,g=.85)
        for q in hi.split():s.play('vln',q,at,d,v=v*.9,a=a,r=r,swell=sw,g=.85)
        if brass:
            s.play('tba',L[0] if md(L[0])>=29 else md(L[0])+12,at,d,v=v*brass,a=a,r=r,swell=sw)
            for q in mid.split():s.play('tbn' if md(q)<58 else 'hn',q,at,d,v=v*brass*.9,a=a,r=r,swell=sw,g=.8)
        if ch:s.choir(mid+' '+hi,at,d,v=v*ch,a=max(a,.2),r=1.6,swell=sw)
        if org:
            for q in L[:1]+mid.split()+hi.split():s.play('org',q,at,d,v=v*org,a=.03,r=.8,g=.55)
C={}
def cue(L,loop=0,rms=.1,tail=6,fade=0):
    def w(f):C[f.__name__]=(f,L,loop,rms,tail,fade);return f
    return w
# ---------------------------------------------------------------- before anything, and the first light
@cue(16,1,.05)
def void(m):
    for n in('D2','A2'):m.play('cb',n,0,14.5,v=.3,a=3,r=2.5)
    m.play('orgq','D2',0,14.5,v=.35,a=4,r=3);m.air(0,16,60,170,.12,4,4)
    m.choir('D3',5,8,.16,4,3,'oo');m.choir('A3',8,6,.12,3,3,'oo')
    m.wav('Percussion/susCymb1-bow-1.wav',3,.10,1.2,rate=.7);m.wav('Percussion/susCymb1-bow-3.wav',9.5,.09,1.2,rate=.6)
    m.play('vln','A6',6,7,v=.12,a=3.5,r=2.5,g=.5)
    for t,n in((2.4,'A5'),(7.6,'D6'),(12,'E6')):m.pl(n,t,.16)
@cue(12,0,.09,5)
def spark(m):
    m.boom(0,.9,41);m.wav('VSCO 1 Percussion/varMetal/Gong/gong_hit_mp.wav',0,.5,.6,rate=.7);m.tbell('D5',.03,.5);m.wav('Percussion/BellTree_Stroke1_v1_Sum.wav' if os.path.exists(os.path.join(VS,'Percussion/BellTree_Stroke1_v1_Sum.wav')) else sorted(glob.glob(os.path.join(VS,'Percussion/BellTree*')))[0][len(VS):].lstrip('/'),.1,.16,1)
    for i,(t,n) in enumerate(((.3,'D3'),(1.3,'A3'),(2.5,'E4'),(3.7,'A4'),(5,'D5'),(6.2,'F#5'))):m.play('vlnT' if md(n)>=57 else 'vcT',n,t,10.6-t,v=.62,a=1.6,r=1.4,swell=.75);m.choir(n if md(n)<74 else 'D5',t,10.4-t,.42,2,1.8,swell=.6)
    m.play('cb','D2',.2,10.4,v=.55,a=1.5,r=1.6,swell=.5);m.play('orgq','D2',.2,10.4,v=.6,a=2,r=2,swell=.6)
    m.harps('D3 A3 D4 E4 F#4 A4 D5 E5 F#5 A5 D6 E6 F#6 A6',1.1,.17,.3);m.harps('A3 D4 F#4 A4 D5 F#5 A5 D6 F#6 A6 D7',6.6,.13,.42)
    m.tune('hn','A3:1.7 D4:1.7 E4:1.6',5.4,.5,a=.3);m.swell(10.4,.9,'Long');m.troll('D2',6.8,3.6,.03,.6)
@cue(26,0,.14,6)
def cosmos(m):
    P=((0,5,'D1 D2 A2','D3 F3 A3','D5 A5'),(5,5,'Bb1 F2','D3 F3 Bb3','D5 F5'),(10,5,'F1 F2 C3','C3 F3 A3','C5 A5'),(15,4,'C2 G2','E3 G3 C4','E5 G5'),(19,7,'D1 D2 A2','D3 F#3 A3','F#5 A5 D6'))
    m.boom(0,1.2,36);m.gong(0,.9);m.crash(0,.8);m.bass(0,1)
    for i,(t,d,lo,mid,hi) in enumerate(P):
        z=.62+.07*i;m.full(t,d-.1,lo,mid,hi,z,.08 if i else .03,.7,.62+.09*i,.72,org=0 if i<3 else .6);m.timp(lo.split()[0],t,.8);m.bass(t,.6)
        if i<4:
            q=(lo.split()[-1]+' '+mid).split();m.run('vcS',' '.join(q[j] for j in(0,1,2,1,3,1,2,1)),t,.25,int(d*4),.42+.08*i);m.run('vlaS',' '.join(q[j] for j in(1,2,3,2)),t,.25,int(d*4),.32+.08*i)
    th='D4:2 A4:2.2 G4:.4 A4:.4 Bb4:2 A4:1.4 G4:1.6 A4:2 C5:1.5 F4:1.5 G4:1.5 A4:1 G4:1.5 E4:.5 F#4:.0001'
    m.tune('hn',th,0,.86,1.5);m.tune('tbn','F#4:3.4 A4:3.4',19,.9,1.1);m.tune('hn','D4:1 A4:1.5 B4:.5 A4:4',19,1,1.5)
    m.tune('vln','D5:4.2 -:.8 F5:2 D5:1.4 E5:1.6 F5:2 A5:3 G5:2 C6:2',0,.74,1.1);m.tune('tpt','-:15 G4:1 C5:1 E5:1.5 G5:.5 A5:3 D5:4',0,.8,.95)
    for i in range(30):q=P[min(4,[k for k in range(5) if P[k][0]<=i*.5][-1])];H=(q[3]+' '+q[4]).split();m.pl(H[(i*2+i//4)%len(H)],i*.5,.34)
    m.swell(5,.5,'Short');m.swell(15,.7);m.swell(19,1,'Long');m.troll('A2',16.5,2.4,.1,.85);m.crash(19,1.1);m.gong(19,.7);m.drum(19,1);m.boom(19,1,35);m.tbell('D5',19,.7);m.tbell('A4',20.5,.5);m.tbell('D5',22,.45);m.harps('D4 F#4 A4 D5 F#5 A5 D6 F#6 A6 D7',19.1,.09,.5)
@cue(12,1,.05)
def choice(m):
    m.play('cb','D2',0,11,v=.35,a=2,r=2);m.play('vc','A2',0,11,v=.3,a=2,r=2);m.many('vla','D4 E4',0,11,v=.28,a=2.5,r=2)
    m.choir('D3 A3 E4',.3,10.4,.24,3,3,'oo');m.play('vln','A5',2,8,v=.2,a=3,r=2.5,g=.6)
    m.harps('D4 A4 E5 F#5 A5 E5 D5 A4',0,.75,.34,16);m.tune('hn','-:4 A3:2 D4:1.5 E4:3',0,.32,1,a=.4,r=.8)
# ---------------------------------------------------------------- I  dust and gravity
@cue(16,1,.062)
def b1(m):
    for t,b,q in((0,'D2','D3 F3'),(8,'Bb1','D3 F3')):m.play('cb',b,t,7.6,v=.42,a=1,r=1);m.many('vcT',q,t,7.6,v=.35,a=1.5,r=1.2);m.play('bsn',b if md(b)>=34 else 'Bb1',t,7.4,v=.3,a=1.5,r=1.4,g=.7)
    for i in range(32):
        if i%8 in(0,3,6):m.hit('cbS','D2' if i<16 else 'Bb1',i*.5,.55);m.hit('vcS','D3' if i<16 else 'Bb2',i*.5,.35)
    for t in(0,8):m.bass(t,.35)
    m.tune('hn','-:3 D3:1 A3:2.4 -:4.6 F3:1 D4:2.6',0,.42,1.1,a=.3,r=.9);m.play('vlnT','A5',2,5,v=.18,a=2,r=2,g=.5);m.play('vlnT','F5',10,5,v=.18,a=2,r=2,g=.5)
    m.choir('D3 F3',4,10,.2,3,2,'oo')
    for t,n in((1.5,'A5'),(5,'F5'),(9.5,'D6'),(13,'Bb5')):m.pl(n,t,.2)
@cue(12,0,.13,5)
def r1(m):
    m.boom(0,1.2,36);m.drum(0,1);m.bass(0,1);m.gong(0,.5)
    for i,(t,lo,mid,hi) in enumerate(((0,'D1 D2 A2','D3 F3 A3','D4 F4'),(2.4,'Bb1 F2','D3 F3 Bb3','D4 F4'),(4.8,'C2 G2','E3 G3 C4','E4 G4'),(7.2,'D1 D2 A2','D3 A3 D4','F#4 A4 D5'))):
        m.full(t,2.35 if i<3 else 4,lo,mid,hi,.62+.10*i,.06,.6,.8,.6,org=.6 if i==3 else 0);m.timp(lo.split()[0],t,.75+.08*i);m.drum(t,.8)
        if i<3:m.run('vcS',' '.join((lo.split()[-1],mid.split()[0],mid.split()[1],mid.split()[0])),t,.2,12,.5+.1*i);m.run('cbS',lo.split()[-1],t,.4,6,.6);m.drum(t+1.2,.5);m.drum(t+1.8,.55);m.drum(t+2.1,.6)
    m.tune('hn','D3:1.2 A3:1.2 Bb3:.9 A3:.3 G3:1.2 C4:1.2 E4:.8 G4:.4 A4:3.6',0,.9,1.4);m.tune('tbn','D3:2.4 F3:2.4 G3:2.4 A3:3.8',0,.8);m.swell(7.2,.9);m.crash(7.2,.9);m.troll('C2',5,2.2,.1,.7)
# ---------------------------------------------------------------- II  fire
@cue(16,1,.08)
def b2(m):
    for t,b,q in((0,'G1','G2 Bb2 D3'),(8,'D2','A2 D3 F3')):m.play('cb',b,t,7.9,v=.6,a=.3,r=.5);m.many('vcT',q.split()[0],t,7.9,v=.5,a=.4,r=.5);m.play('tba',b if md(b)>=33 else 'G1',t,7.6,v=.4,a=.8,r=.7)
    m.run('vcS','G2 G2 Bb2 G2 D3 G2 Bb2 A2',0,.25,32,.62);m.run('vcS','D3 D3 F3 D3 A3 D3 F3 E3',8,.25,32,.62);m.run('cbS','G2 - G2 - - G2 - -',0,.25,32,.7);m.run('cbS','D2 - D2 - - D2 - -',8,.25,32,.7)
    for i in range(32):
        v=(.85,0,.3,.5,0,.35,.62,.3)[i%8]
        if v:m.drum(i*.5,v*.8,.86 if i%8 else .74)
    m.tune('tbn','G2:3 Bb2:1 A2:3.8 -:.2 D3:3 F3:1 E3:1 C#3:2.8',0,.72,1.1,a=.12,r=.5);m.tune('hn','-:4 D3:1.5 Eb3:2.3 -:4.2 A3:1.5 Bb3:2.3',0,.55,1,a=.2,r=.6);m.air(0,16,40,120,.25,2,2,.2)
    m.wav('VSCO 1 Percussion/varMetal/Gong/gong_hit_mf.wav',0,.3,.5,rate=.6)
@cue(14,0,.15,5)
def r2(m):
    H=1.75
    m.riser(0,H,.9);m.troll('D2',0,H,.15,1);m.swell(H,1.1);m.many('vlnT','D5 Eb5 F#5 G5',0,H,v=.8,a=.9,r=.12,swell=.7);m.many('vlaT','D4 Eb4',0,H,v=.8,a=.9,r=.12,swell=.7);m.tune('hn tbn','D3:.45 Eb3:.45 F#3:.42 A3:.4',0,.8)
    m.boom(H,1.7,30,7);m.bass(H,1.2,.8);m.drum(H,1.2,.74);m.gong(H,1.3,.66);m.crash(H,1.2);m.wav('Percussion/Anvil_Hit1_v3_Sum.wav',H,.22,.8,rate=.6)
    for i,(t,d,lo,mid,hi) in enumerate(((0,3,'G1 G2 D3','G3 Bb3 D4','G4 D5'),(3,3,'Eb2 Bb2','G3 Bb3 Eb4','G4 Eb5'),(6,3,'C2 G2','G3 C4 Eb4','G4 C5'),(9,3,'D1 D2 A2','F#3 A3 D4','A4 D5'))):
        t+=H;m.full(t,d-.05,lo,mid,hi,.92-.05*i,.03,.6,1,.75,org=.55);m.timp(lo.split()[0],t,1)
        for j in range(12):m.drum(t+j*.25,(.9,.3,.4,.65,.3,.4,.75,.3,.55,.3,.6,.7)[j]*(1-.15*i),.74 if j==0 else .9)
        q=(lo.split()[-1]+' '+mid).split();m.run('vcS',f'{q[0]} {q[0]} {q[1]} {q[0]} {q[2]} {q[0]} {q[1]} {q[0]}',t,.125,24,.75);m.run('vlaS',f'{q[1]} {q[2]} {q[3]} {q[2]}',t,.125,24,.6)
    m.tune('hn','G3:1 D4:2 Eb4:.75 D4:.75 Bb3:1.5 C4:1.5 Eb4:1.5 D4:3',H,1,1.5);m.tune('tbn','G2:1 D3:2 Eb3:1.5 G3:1.5 G3:1.5 C3:1.5 D3:3',H,.95,1.1);m.tune('tpt','-:3 G4:1.5 Bb4:1.5 C5:1.5 Eb5:1.5 D5:3',H,.85,.9)
# ---------------------------------------------------------------- III  the rain
@cue(16,1,.06)
def b3(m):
    for t,b,q,h in((0,'Bb1','F3 A3 D4','D5'),(4,'G1','G3 Bb3 D4','D5'),(8,'F1','F3 A3 C4','C5'),(12,'C2','E3 G3 C4','E5')):m.play('cb',b,t,3.9,v=.36,a=.6,r=.8);m.many('vla',q,t,3.9,v=.3,a=.7,r=.8);m.play('vln',h,t,3.9,v=.26,a=.8,r=.9,g=.8)
    m.tune('vc','F3:1.5 A3:.5 D4:2 C4:.5 Bb3:.5 A3:1 G3:2 A3:1.5 C4:.5 F4:2 E4:1 D4:.5 C4:.5 E4:2',0,.6,1.5,a=.12,r=.5)
    for i in range(64):q=('Bb3 D4 F4 A4 D5 F5 A5 D6','G3 Bb3 D4 G4 Bb4 D5 G5 Bb5','F3 A3 C4 F4 A4 C5 F5 A5','C4 E4 G4 C5 E5 G5 C6 E6')[i//16].split();k=i%16;m.pl(q[k if k<8 else 15-k],i*.25,.26+.08*(k==0))
    m.choir('F3 A3',0,7.5,.2,2,2,'oo');m.choir('F3 C4',8,7.4,.2,2,2,'oo')
@cue(14,0,.13,5)
def r3(m):
    m.boom(0,1,38);m.swell(1,.9);m.bass(0,.8);m.troll('F2',0,1,.3,.8);m.crash(1,.7)
    P=((0,2.4,'Bb1 F2','D3 F3 Bb3','D5 F5'),(2.4,2.4,'F1 F2 C3','C3 F3 A3','C5 F5'),(4.8,2.4,'G1 G2 D3','D3 G3 Bb3','D5 G5'),(7.2,2.4,'C2 G2','E3 G3 C4','E5 G5'),(9.6,4.2,'F1 F2 C3','F3 A3 C4','F5 A5'))
    for i,(t,d,lo,mid,hi) in enumerate(P):
        m.full(t,d-.05,lo,mid,hi,.70+.05*i,.10,.7,.75,.65,org=.5 if i>2 else 0);m.timp(lo.split()[0],t,.75)
        if i<4:q=(mid+' '+hi).split();m.run('vlaS',' '.join((q[0],q[1],q[2],q[1],q[2],q[1])),t,.2,12,.5);m.harps(' '.join([x for x in q]+[q[3],q[2],q[1]]),t,.15,.42,16);m.drum(t,.6)
    m.tune('hn','F3:.8 Bb3:.8 D4:.8 F4:1.6 C4:.8 D4:1.2 G4:1.2 G4:1.2 E4:1.2 F4:3.8',0,.88,1.45);m.tune('vln','D5:.8 F5:1.6 A5:1.6 G5:.4 F5:.4 G5:1.2 Bb5:1.2 C6:2.4 A5:3.8',0,.85,1.35);m.tune('fl','-:4.8 Bb5:1.2 D6:1.2 C6:1.2 G6:1.2 F6:3',0,.5,.6);m.crash(9.6,.8);m.swell(9.6,.8)
# ---------------------------------------------------------------- IV  the land
@cue(16,1,.066)
def b4(m):
    for t,b,q in((0,'D2','D3 A3'),(8,'C2','C3 G3')):m.play('cb',b,t,7.8,v=.5,a=1,r=1);m.many('vcT',q,t,7.8,v=.42,a=1.2,r=1);m.play('tba',b if md(b)>34 else 'D2',t+1,6.4,v=.3,a=1.6,r=1.2);m.troll(b,t+3,4.8,.02,.28)
    m.tune('hn','D3:1.5 A3:3.5 -:3 C3:1.5 G3:1.5 E4:2.5',0,.55,1.3,a=.25,r=.9);m.tune('bsn','-:5.2 F3:1 E3:1.6 -:5.4 D3:1 E3:1.6',0,.4,1,a=.15);m.play('vlnT','D5',2,5.5,v=.22,a=2,r=1.5,g=.6);m.play('vlnT','E5',10,5.5,v=.22,a=2,r=1.5,g=.6);m.choir('D3 A3',1,6.5,.22,2.5,2,'oo');m.choir('C3 G3',9,6.5,.22,2.5,2,'oo')
    m.wav('VSCO 1 Percussion/drums/bass/bdrum_roll_long1.wav',0,.12,.4)
@cue(15,0,.165,6)
def r4(m):
    m.boom(0,1.5,30,7);m.bass(0,1.2,.8);m.gong(0,1,.66);m.drum(0,1.2,.74);m.crash(.02,1)
    P=((0,2.4,'F1 F2 C3','F3 A3 C4','F4 A4 C5'),(2.4,1.8,'C2 G2','E3 G3 C4','G4 C5 E5'),(4.2,1.8,'D1 D2 A2','F3 A3 D4','F4 A4 D5'),(6,1.8,'Bb1 F2 Bb2','F3 Bb3 D4','F4 Bb4 D5'),(7.8,2.0,'C2 G2','F3 G3 C4','G4 C5 F5'),(9.8,5,'F1 F2 C3','F3 A3 C4','A4 C5 F5'))
    for i,(t,d,lo,mid,hi) in enumerate(P):
        m.full(t,d-.04,lo,mid,hi,.92,.03,.6,1,.8,org=.75);m.timp(lo.split()[0],t,1);m.drum(t,1,.78)
        if i<5:
            q=(lo.split()[-1]+' '+mid).split();n=int(d/.15);m.run('vcS',f'{q[0]} {q[0]} {q[1]} {q[0]} {q[2]} {q[1]}',t,.15,n,.8);m.run('vlaS',f'{q[1]} {q[2]} {q[3]} {q[2]} {q[1]} {q[2]}',t,.15,n,.7);m.run('vlnS',f'{hi.split()[0]} {hi.split()[1]} {hi.split()[2]}',t,.15,n,.5)
            for j in range(int(d/.3)):m.drum(t+j*.3,(.0,.4,.6,.45,.8,.5,.7,.6)[j%8] or .01,.92,0)
    m.tune('hn','F3:.6 C4:.6 F4:1.2 G4:.9 E4:.9 A4:1.2 G4:.6 F4:.9 Bb4:.9 A4:.5 G4:1.5 C5:.0001',0,1,1.6);m.tune('hn','A4:4.8',9.8,1,1.5);m.tune('tpt','-:2.4 C5:.9 E5:.9 D5:1.2 A4:.6 D5:.9 F5:.9 F5:.5 E5:.5 C5:1 F5:4.8',0,.95,1.15);m.tune('tbn','F3:2.4 G3:1.8 A3:1.8 Bb3:1.8 C4:2 C4:4.8',0,.95,1.1);m.tune('vln','C5:2.4 G5:1.8 A5:1.8 Bb5:1.8 C6:2 A5:4.8',0,.9,1.25)
    m.swell(9.8,1.1);m.troll('C2',7.8,2,.2,1);m.crash(9.8,1.2);m.gong(9.8,.8);m.bass(9.8,1.1);m.boom(9.8,1,34);m.tbell('F5',9.8,.6)
# ---------------------------------------------------------------- V  the green
@cue(16,1,.06)
def b5(m):
    for t,b,q,h in((0,'C2','E3 G3 B3','G4'),(4,'G1','D3 G3 B3','G4'),(8,'A1','E3 A3 C4','A4'),(12,'F1','F3 A3 C4','A4')):m.play('cb',b,t,3.9,v=.32,a=.6,r=.8);m.many('vla',q,t,3.9,v=.3,a=.8,r=.8);m.play('vln',h,t,3.9,v=.26,a=.8,r=.9,g=.8)
    m.tune('fl','E5:1.5 G5:.5 B5:2 A5:.75 G5:.25 D5:3 C5:1 E5:.5 G5:.5 A5:2 G5:.5 F5:.5 C5:1 D5:2',0,.55,1.1,a=.05,r=.35);m.tune('ob','-:6 B4:.5 D5:.5 G5:1 -:6 A4:.5 C5:.5 B4:1',0,.42,.75,a=.06)
    for i in range(32):q=('C4 G4 B4 E5','G3 D4 G4 B4','A3 E4 A4 C5','F3 C4 F4 A4')[i//8].split();m.pl(q[(0,2,1,3,2,1,3,2)[i%8]],i*.5,.3)
    m.air(0,16,400,2200,.02,5,5,.5)
@cue(14,0,.135,5)
def r5(m):
    m.boom(0,.8,41);m.swell(.8,.8,'Short');m.bass(0,.7);m.harps('C4 E4 G4 C5 E5 G5 C6 E6 G6 C7',0,.08,.5)
    P=((0,2.4,'C2 G2','E3 G3 C4','E5 G5'),(2.4,2.4,'G1 G2 D3','D3 G3 B3','D5 G5'),(4.8,2.4,'A1 E2','E3 A3 C4','E5 A5'),(7.2,2.4,'F1 F2 C3','F3 A3 C4','F5 A5'),(9.6,4.2,'C2 G2','E3 G3 C4','G5 C6'))
    for i,(t,d,lo,mid,hi) in enumerate(P):
        m.full(t,d-.05,lo,mid,hi,.66+.05*i,.09,.7,.72,.6,org=.5 if i>2 else 0);m.timp(lo.split()[0],t,.65)
        if i<4:q=(lo.split()[-1]+' '+mid+' '+hi).split();m.harps(' '.join(q+q[-2:0:-1]),t,.15,.4,16);m.run('vlaS',f'{q[1]} {q[2]} {q[3]} {q[2]}',t,.15,16,.42);m.drum(t,.45);m.drum(t+1.2,.3)
    m.tune('vln','G5:1.2 E5:.9 D5:.3 G5:1.2 B5:1.2 C6:1.2 B5:.6 A5:.6 A5:1.2 F5:.6 A5:.6 G5:4',0,.88,1.5);m.tune('hn','C4:1.2 G4:1.2 B4:1.8 A4:.6 A4:1.2 E4:1.2 F4:1.2 C4:.6 F4:.6 E4:4',0,.85,1.35);m.tune('fl','-:4.8 E6:1.2 C6:1.2 C6:1.2 A5:1.2 C6:3.4',0,.5,.6);m.swell(9.6,.9);m.crash(9.6,.8);m.troll('G2',8.2,1.4,.1,.7);m.tbell('C5',9.6,.45)
# ---------------------------------------------------------------- VI  the first heartbeat
@cue(16,1,.058)
def b6(m):
    for t,b,q in((0,'D2','F#3 A3'),(8,'B1','F#3 B3')):m.play('cb',b,t,7.8,v=.3,a=1.2,r=1);m.many('vla',q,t,7.8,v=.24,a=1.5,r=1.2)
    m.play('vln','F#5',0,7.8,v=.16,a=2,r=1.5,g=.7);m.play('vln','D5',8,7.8,v=.16,a=2,r=1.5,g=.7)
    for i in range(8):m.bass(i*2,.42,.8);m.bass(i*2+.34,.26,.8)
    m.tune('cl','-:2 A4:1 F#4:.5 D4:.5 E4:3 -:3 B4:1 A4:.5 F#4:.5 D5:3',0,.42,1.2,a=.1,r=.6);m.harps('D4 A4 D5 F#5',0,1,.24,8);m.harps('B3 F#4 B4 D5',8,1,.24,8);m.choir('A3',4,9,.14,3,3,'oo')
@cue(16,0,.15,6)
def r6(m):
    m.boom(0,1,38);m.crash(0,.8);m.bass(0,.9);m.gong(0,.4)
    B=1.8;P=((0,1,'D2 A2','F#3 A3 D4','F#4 A4 D5'),(1,1,'G1 G2 D3','G3 B3 D4','G4 B4 D5'),(2,1,'B1 F#2 B2','F#3 B3 D4','F#4 B4 D5'),(3,1,'A1 E2 A2','E3 A3 C#4','E4 A4 E5'),(4,1,'G1 G2 D3','G3 B3 D4','G4 B4 G5'),(5,1,'A1 A2 E3','A3 C#4 E4','A4 C#5 E5'),(6,2.8,'D1 D2 A2','F#3 A3 D4','A4 D5 F#5'))
    for i,(b,d,lo,mid,hi) in enumerate(P):
        t=b*B;m.full(t,d*B-.05,lo,mid,hi,.74+.03*i,.05,.6,.85,.7,org=.6 if i>4 else 0);m.timp(lo.split()[0],t,.85)
        if i<6:
            q=(lo.split()[-1]+' '+mid).split();e=B/12   # a gallop: long, short-short
            for j in range(12):
                if j%3!=1:m.hit('vcS',q[0] if j%6<3 else q[1],t+j*e,.8 if j%3==0 else .55);m.hit('vlaS',q[1+j%3//2+(j//6)%2],t+j*e,.68 if j%3==0 else .46);m.drum(t+j*e,(.85 if j==0 else .55 if j%6==0 else .38 if j%3==0 else .24),.9,j%6==0)
            m.hit('cbS',lo.split()[-1],t,.8);m.hit('cbS',lo.split()[-1],t+B/2,.7)
    m.tune('hn','D4:.6 A4:1.2 B4:.6 A4:.6 G4:.6 F#4:.6 B4:.6 D5:.6 C#5:.9 A4:.9 B4:.6 A4:.6 G4:.6 A4:.6 C#5:.6 E5:.6 D5:4.8',0,.96,1.6);m.tune('tpt','-:7.2 D5:.6 E5:.6 G5:.6 E5:.6 A5:1.2 F#5:4.8',0,.88,1);m.tune('vln','F#5:1.8 G5:1.8 F#5:1.8 E5:1.8 B5:1.8 C#6:1.8 D6:4.8',0,.82,1.2);m.tune('tbn','D3:1.8 G3:1.8 F#3:1.8 E3:1.8 G3:1.8 A3:1.8 A3:4.8',0,.85)
    m.harps('D4 F#4 A4 D5 F#5 A5 D6 F#6 A6 D7',10.8,.08,.5);m.swell(10.8,1);m.crash(10.8,1.1);m.troll('A2',9,1.8,.15,.9);m.bass(10.8,1);m.gong(10.8,.6);m.tbell('D5',10.8,.6)
# ---------------------------------------------------------------- VII  yours
@cue(30,0,.09,8,6)
def b7(m):
    for i,(t,d,lo,mid,hi,v) in enumerate(((0,5,'D2 A2','F#3 A3 D4','',.30),(5,5,'B1 F#2','F#3 B3 D4','F#4',.34),(10,5,'G1 D2','G3 B3 D4','D5',.40),(15,5,'A1 E2','E3 A3 C#4','E5',.48),(20,5,'Bb1 F2','F3 Bb3 D4','F5',.58),(25,7,'C2 G2','G3 C4 E4','E5 G5',.72))):
        L=lo.split();m.play('cb',L[0],t,d,v=v,a=.7,r=1);m.play('vc',L[1],t,d,v=v,a=.7,r=1);m.many('vla',mid,t,d,v=v*.8,a=.8,r=1)
        if hi:m.many('vln',hi,t,d,v=v*.85,a=.8,r=1)
        m.choir(mid,t,d,v*.75,1.4,1.8,'oo' if i<3 else 'ah')
        if i>1:m.many('hn',mid,t,d,v=v*.7,a=.8,r=1,g=.6)
        if i>3:m.play('org',L[0],t,d,v=v,a=1,r=1.2,g=.5);m.many('tbn',mid.split()[0],t,d,v=v*.8,a=.8,r=1)
    m.tune('ob','D5:1.6 A5:2.4 B5:.5 A5:.5 G5:1 F#5:1.5 D5:2 -:.5',0,.5,1.05,a=.07,r=.5);m.tune('fl','G5:1.6 D6:2.4 B5:1 A5:3 C#6:1.8',10,.48,.9,a=.07);m.tune('hn','A3:1.6 E4:2 F#4:.5 E4:.9 D4:1.6 F4:2 G4:.5 F4:.9 E4:1.5 G4:2 C5:3.4',15,.72,1.4,a=.12,r=.5);m.tune('vln','F5:2.5 D5:2.5 G5:2 C6:4.4',20,.68,1.1,a=.15)
    m.harps('D4 A4 D5 F#5 A5 F#5 D5 A4',0,.625,.26,8);m.harps('B3 F#4 B4 D5 F#5 D5 B4 F#4',5,.625,.28,8);m.harps('G3 D4 G4 B4 D5 G5 D5 B4',10,.625,.3,8);m.harps('A3 E4 A4 C#5 E5 A5 E5 C#5',15,.625,.32,8);m.harps('Bb3 F4 Bb4 D5 F5 Bb5 F5 D5',20,.3125,.36,16);m.harps('C4 G4 C5 E5 G5 C6 G5 E5',25,.3125,.4,16)
    m.troll('C2',25,6,.03,.6);m.swell(31,.9,'Long')
@cue(32,0,.175,7,7)
def r7(m):
    m.boom(0,1.6,29,7);m.bass(0,1.3,.8);m.gong(0,1.2,.66);m.crash(0,1.3);m.drum(0,1.3,.74);m.tbell('D5',0,.9);m.wav('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_ff.wav',0,.3,.5)
    B=2.7;P=((0,1,'D1 D2 A2','F#3 A3 D4','F#4 A4 D5'),(1,1,'G1 G2 D3','G3 B3 D4','G4 B4 D5'),(2,1,'B1 F#2 B2','F#3 B3 D4','F#4 B4 D5'),(3,1,'A1 E2 A2','E3 A3 C#4','E4 A4 E5'),(4,1,'Bb1 F2 Bb2','F3 Bb3 D4','F4 Bb4 F5'),(5,1,'C2 G2 C3','G3 C4 E4','G4 C5 G5'),(6,3.6,'D1 D2 A2','F#3 A3 D4','A4 D5 F#5'))
    for i,(b,d,lo,mid,hi) in enumerate(P):
        t=b*B;m.full(t,d*B-.05,lo,mid,hi,.94,.03,.7 if i<6 else 3,1,.9,org=.95);m.timp(lo.split()[0],t,1);m.drum(t,1.1,.76);m.bass(t,.8)
        if i<6:
            q=(lo.split()[-1]+' '+mid).split();e=B/12;m.run('vcS',f'{q[0]} {q[0]} {q[1]} {q[0]} {q[2]} {q[1]}',t,e,12,.8);m.run('vlaS',f'{q[1]} {q[2]} {q[3]} {q[2]} {q[3]} {q[2]}',t,e,12,.7);m.crash(t,.5)
            for j,z in((4,.5),(6,.7),(8,.5),(10,.55),(11,.6)):m.drum(t+j*e,z,.9,j==6)
            H=(mid+' '+hi).split();m.harps(' '.join(H+H[-2:0:-1]),t,e,.42,12)
    th='D4:.9 A4:1.8 B4:.9 A4:.6 G4:.3 A4:.9 B4:.9 A4:.45 B4:.45 D5:.9 C#5:1.2 E5:.6 A4:.9 D5:1.35 F5:.9 D5:.45 E5:1.35 C5:.45 G5:.9'
    m.tune('hn',th,0,1,1.75);m.tune('hn','F#4:2.7 A4:2.7 D5:4.6',6*B,1,1.6);m.tune('tpt','F#4:2.7 G4:1.35 B4:1.35 D5:2.7 E5:2.7 F5:1.35 D5:1.35 G5:1.35 E5:1.35 F#5:2.7 E5:1.35 D5:1.35 F#5:4.6',0,.95,1.15);m.tune('vln','D5:.9 A5:1.8 B5:1.35 G5:1.35 F#5:1.8 D6:.9 C#6:2.7 Bb5:1.35 D6:1.35 C6:1.35 E6:1.35 D6:5.4 F#6:4.4',0,.92,1.4)
    m.tune('tbn tba','D3:2.7 G3:2.7 F#3:2.7 E3:2.7 F3:2.7 G3:2.7 A3:5.4 F#3:4.4',0,.95,1)
    t=6*B;m.swell(t,1.2,'Long');m.troll('A2',t-2.6,2.5,.2,1);m.crash(t,1.4);m.gong(t,1.1,.66);m.boom(t,1.4,30,7);m.bass(t,1.3,.8);m.harps('D3 A3 D4 F#4 A4 D5 F#5 A5 D6 F#6 A6 D7',t,.07,.6)
    for i,(q,n) in enumerate(((0,'D5'),(1.35,'A4'),(2.7,'D5'),(4.05,'F#5'),(5.4,'D5'),(8.1,'A4'))):m.tbell(n,t+q,.75-.08*i)
    m.troll('D2',t+.1,7.5,.7,.06);m.choir('D3 A3 D4 F#4 A4 D5',t,10,.85,.2,4)
# ---------------------------------------------------------------- the great sounds: recordings over what score.py made
def both(name,L,loop,rms,tail,f):
    q=S.C[name]
    def w(m):q[0](m);f(m)
    w.__name__=name;cue(L,loop,rms,tail)(w)
both('x_pulse',6,0,.15,3,lambda m:(m.gong(0,.45,.9),m.tbell('D5',0,.5),m.harps('D4 A4 D5 F#5 A5 D6',.02,.045,.4),m.many('hn','D3 A3 D4',0,1.3,v=.62,a=.05,r=1.4),m.bass(0,.7,.85)))
both('x_boom',7,0,.18,4,lambda m:(m.bass(0,1.3,.7),m.gong(0,1,.55),m.drum(0,1.2,.6),m.drum(.03,1,.7),m.wav('VSCO 1 Percussion/varMetal/Gong/gong_smack_low_1.wav',0,.4,.5,rate=.6)))
both('x_rise',6,0,.12,2,lambda m:(m.swell(5.9,.9,'Long'),m.many('vlnT','D5 A5',0,5.8,v=.6,a=4,r=.15,swell=.8)))
for q in('x_rumble','x_rain','x_wind'):C[q]=S.C[q]
def open_up(m,air=1):
    """the recordings were made close and warm: the room below 500 is thinned, the bows and the bells are let through, the floor is given back"""
    n=2**int(np.ceil(np.log2(m.n)));f=np.fft.rfftfreq(n,1/SR);g=10**(np.interp(np.log2(np.maximum(f,20)),np.log2([20,45,90,180,350,600,1200,2500,5000,9000,14000,22050]),[3,4.5,3,0,-3,-2.5,0,2.5,5,7.5*air,7*air,0])/20)
    for q in(m.d,m.w):
        for c in(0,1):q[:,c]=np.fft.irfft(np.fft.rfft(q[:,c],n)*g,n)[:m.n]
TEMPO={'cosmos':(.76,0),'r1':(.68,0),'r2':(.80,1.75),'r3':(.83,0),'r4':(.80,0),'r5':(.83,0),'r6':(.83,0)}
if __name__=='__main__':
    os.makedirs(A[1],exist_ok=True)
    for k in CU or C:
        f,L,loop,rms,tail,fade=C[k];S.rs.seed(zlib.crc32(k.encode())%99991);m=Orc(L,tail);m.q=TEMPO.get(k,(1,0));f(m);k in S.C and C[k] is S.C[k] or open_up(m,.6 if loop else 1);x=master(m,loop,rms,fade);sf.write(f'{A[1]}/{k}.wav',x,SR);b=np.sqrt((x[:len(x)//22050*22050].reshape(-1,22050,2)**2).mean((1,2)))
        print(k,round(len(x)/SR,1),'s peak',round(np.abs(x).max(),2),'rms',round(np.sqrt((x**2).mean()),3),'half-seconds',' '.join('%d'%(v*100) for v in b),flush=True)
