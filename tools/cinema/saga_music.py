"""Four short pieces for the narrator inside the game: an entrance, then a soft bed under the words. Same orchestra as the opening.
usage: saga_music.py <out folder> <VSCO-2-CE folder>"""
import sys,os,zlib,numpy as np,soundfile as sf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import orchestra as O
C={}
def cue(L,rms):
    def w(f):C[f.__name__]=(f,L,rms);return f
    return w
@cue(11,.10)
def s_bright(m):   # what is won, built, crowned
    m.boom(0,.8,38);m.timp('D2',0,.8);m.crash(0,.5);m.full(0,2.0,'D2 A2','D3 F#3 A3','D5 F#5',.82,.03,.7,.75,.5)
    m.tune('hn','D4:.5 A4:1.5 -:.3 B4:.7 A4:1 F#4:1.4 G4:1 E4:1 D4:2.6',0,.62,1,a=.05,r=.5)
    m.play('cb','D2',2,8,v=.35,a=.8,r=2);m.many('vla','F#3 A3',2,4,v=.34,a=1,r=1.4);m.many('vla','G3 B3',6,2,v=.32,a=.8,r=1);m.many('vla','F#3 A3',8,2.4,v=.32,a=.8,r=2)
    m.choir('D3 A3',2,7.6,.26,1.6,2.4,'oo');m.harps('D4 F#4 A4 D5 F#5 A5 D6',.1,.09,.4);m.harps('D4 A4 F#4 D5',3,.75,.24,9)
@cue(11,.10)
def s_dark(m):     # war, fire, plague, what comes out of the dark
    m.boom(0,1.1,33);m.drum(0,.9);m.gong(0,.7,.7);m.full(0,1.7,'D2 A2','D3 F3 Ab3','D4 F4',.8,.03,.9,.9,.35)
    m.drum(2.2,.45);m.drum(5.2,.4);m.drum(8.2,.35);m.play('cb','D2',1.4,8.4,v=.42,a=.8,r=2);m.many('vcT','D3 F3',1.6,4,v=.36,a=1.2,r=1);m.many('vcT','Eb3 G3',5.6,2.6,v=.38,a=1,r=1);m.many('vcT','D3 F3',8.2,2,v=.3,a=.8,r=1.8)
    m.choir('D3 A3',1.8,7.6,.3,1.6,2.2,'oo');m.tune('tbn','-:1.8 D3:1.6 F3:1.2 Ab3:1.6 A3:2.6',0,.4,.9,a=.3,r=.7)
@cue(11,.075)
def s_mystic(m):   # firsts, discoveries, signs in the sky, faith
    m.boom(0,.45,41);m.tbell('D5',0,.5);m.tbell('A4',.9,.28);m.harps('D4 E4 A4 B4 D5 E5 A5 B5 D6 E6',0,.11,.42)
    m.play('cb','D2',0,10,v=.3,a=1,r=2);m.many('vla','A3 E4',0,5,v=.32,a=1,r=1.4);m.many('vla','G3 D4',5,3,v=.32,a=1,r=1.2);m.many('vla','A3 E4',8,2.4,v=.3,a=1,r=2)
    m.choir('D3 A3 E4',.2,9.6,.32,1.6,2.4,'oo');m.play('vln','A5',.6,8.6,v=.22,a=2,r=2,g=.6);m.tune('fl','-:.8 E5:1.1 D5:.7 B4:1 A4:2 -:1 D5:.8 E5:2.4',0,.4,.8,a=.12,r=.6);m.harps('D5 A5 E5 B5',3.4,.8,.2,8)
@cue(11,.08)
def s_grief(m):    # what ends
    m.boom(0,.5,36);m.timp('D2',0,.45);m.tbell('D5',.02,.34)
    m.play('cb','D2',0,4,v=.4,a=.5,r=1.4);m.play('cb','Bb1',4,3.4,v=.36,a=.7,r=1.2);m.play('cb','D2',7.4,3,v=.32,a=.7,r=2)
    m.many('vla','D3 A3',0,4,v=.36,a=.7,r=1.4);m.many('vla','D3 F3',4,3.4,v=.34,a=.8,r=1.2);m.many('vla','D3 A3',7.4,3,v=.3,a=.8,r=2)
    m.tune('vc','A3:1.4 F4:1.6 E4:.7 D4:1.6 C4:.7 Bb3:1.7 A3:3',.2,.6,1.2,a=.14,r=.5);m.choir('D3 A3',1,9,.22,1.8,2.4,'oo')
if __name__=='__main__':
    os.makedirs(O.A[1],exist_ok=True)
    for k in C:
        f,L,rms=C[k];O.S.rs.seed(zlib.crc32(k.encode())%99991);m=O.Orc(L,3);f(m);O.open_up(m,1);x=O.master(m,0,rms,2.5);sf.write(f'{O.A[1]}/{k}.wav',x,O.SR);b=np.sqrt((x[:len(x)//22050*22050].reshape(-1,22050,2)**2).mean((1,2)));print(k,round(len(x)/O.SR,1),'s peak',round(float(np.abs(x).max()),2),' '.join('%d'%(v*100) for v in b),flush=True)
