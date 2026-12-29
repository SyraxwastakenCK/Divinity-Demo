"""The narrator of the opening (src/ui/cinema*.js). Kokoro-82M (Apache-2.0) speaks each sentence; it is then lowered,
warmed and set in a large hall. usage: voice.py <folder with kokoro.onnx, voices.bin> <out folder>
Writes one wav per line and narr.json: for each line its length and when each sentence begins (for the subtitles)."""
import sys,json,os,subprocess,numpy as np,soundfile as sf
from scipy.signal import fftconvolve,butter,sosfilt
from kokoro_onnx import Kokoro
D,OUT=sys.argv[1],sys.argv[2];os.makedirs(OUT,exist_ok=True)
L={ # (sentence, silence after it)
'void':[("Before time had a name,",.55),("before light had found a home,",.6),("there was only the silence of the infinite.",0)],
'spark':[("And from the silence,",.5),("the first light was born.",0)],
'cosmos':[("Light crossed the endless void.",.55),("Stars awakened.",.55),("The heavens unfolded,",.35),("and the foundations of existence were set.",0)],
'a1':[("From the remnants of creation, matter gathered.",.6),("The first foundation of a world began to take form.",0)],
'a2':[("Fire shaped the stone.",.6),("The restless heart of the world forged the foundations beneath its future.",0)],
'a3':[("Then came the waters.",.55),("They filled the empty depths, carved the valleys,",.35),("and gave the world its first breath of life.",0)],
'a4':[("From the deep, the land rose.",.55),("Mountains reached toward the heavens,",.35),("while valleys opened the paths of destiny.",0)],
'a5':[("Seasons were born.",.45),("The winds found their paths.",.45),("Forests covered the earth,",.3),("and every region received its own nature.",0)],
'a6':[("And life awakened.",.6),("From the smallest roots to the mighty beasts,",.4),("the world was no longer silent.",0)],
'a7':[("Seven acts have shaped this world.",.6),("Its mountains stand, its waters flow, and life walks upon its soil.",.9),("But its story has yet to be written.",1.1),("Create.",.5),("Protect.",.5),("Transform.",.6),("Or let the world choose its own destiny.",1.2),("The creation is yours.",0)]}
k=Kokoro(D+'/kokoro.onnx',D+'/voices.bin');v=.55*k.get_voice_style('bm_george')+.45*k.get_voice_style('bm_lewis')
SR=44100;rs=np.random.RandomState(7);n=int(SR*2.6);t=np.arange(n)/SR
def ir():
    x=rs.randn(n);o=np.zeros(n)
    for lo,hi,T in((120,500,2.4),(500,2000,1.9),(2000,6500,1.0)):o+=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)*np.exp(-6.9*t/T)
    d=int(.032*SR);o=np.concatenate([np.zeros(d),o])[:n];return o/np.sqrt((o**2).sum())
IR=[ir(),ir()];J={}
def trim(a):
    e=np.where(np.abs(a)>.012)[0];return a[max(0,e[0]-400):e[-1]+1800]
for key,S in L.items():
    parts=[];at=[];c=0
    for s,gap in S:
        a,sr=k.create(s,voice=v,speed=.8,lang='en-gb');a=trim(np.asarray(a,float));f=min(300,len(a)//8);a[:f]*=np.linspace(0,1,f);a[-900:]*=np.linspace(1,0,900)
        at.append(c/sr);g=np.zeros(int(gap*sr));parts+= [a,g];c+=len(a)+len(g)
    x=np.concatenate(parts);sf.write(OUT+'/_t.wav',x,sr)
    # two and a half semitones down (the length is kept), then an even, close, warm voice
    r=2**(-2.4/12);subprocess.run(['ffmpeg','-y','-loglevel','error','-i',OUT+'/_t.wav','-af',f'rubberband=pitch={r}:formant=shifted,aresample={SR},highpass=f=62,equalizer=f=135:t=q:w=.9:g=3.2,equalizer=f=420:t=q:w=1.1:g=-2,equalizer=f=3100:t=q:w=1:g=1.6,lowpass=f=10500,deesser=i=.35,acompressor=threshold=-21dB:ratio=3:attack=9:release=160:makeup=4dB',OUT+'/_u.wav'],check=True)
    y,_=sf.read(OUT+'/_u.wav');y=np.concatenate([y,np.zeros(int(SR*2.2))]);dry=y/np.sqrt((y[np.abs(y)>.02]**2).mean())*.105
    st=np.stack([dry+.30*fftconvolve(dry,IR[c])[:len(dry)] for c in(0,1)],1);st=np.tanh(st*1.15)/1.15;f=int(SR*.8);st[-f:]*=np.linspace(1,0,f)[:,None]
    sf.write(OUT+'/n_'+key+'.wav',st,SR);J[key]={'d':round(c/sr,2),'at':[round(a,2) for a in at],'tx':[s for s,_ in S]}
for f in('_t','_u'):os.remove(OUT+'/'+f+'.wav')
json.dump(J,open(OUT+'/narr.json','w'),indent=1);print({k:q['d'] for k,q in J.items()})
