"""The narrator, second half: of the takes narrate.py made the best is chosen (every word heard by a listener, Whisper; deep, slow, moving,
not cut off), the sentences are set at their distances, and the voice is given its size: a little lower, a second body an octave
below it, breath and closeness on top, and a very large hall. usage: voice2.py <takes> <whisper base.en folder> <out folder>
Writes n_*.wav and narr.json (for each line its length and when each subtitle begins)."""
import sys,os,re,json,glob,difflib,subprocess,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from narrate import SAY
T,W,OUT=sys.argv[1:4];os.makedirs(OUT,exist_ok=True)
GAP={'void':[1.0,1.1],'spark':[.95],'cosmos':[.8,.8],'a1':[.8],'a2':[.9],'a3b':[.6],'a4b':[.75],'a5b':[.6],'a6':[1.0],'a6b':[.7],'a7':[1.0,.75,.9],'a7b':[.9]}
BIG={('a4b',0):1.35,('a7b',1):1.1,('a6b',0):1.12,('void',2):.92,('a6',0):.92}
words=lambda s:re.sub(r"[^a-z ]",'',s.lower().replace('|',' ').replace('-',' ')).split()
def f0(x,sr):
    o=[];n=sr//50;w=int(.05*sr)
    for i in range(0,len(x)-w-n,int(.02*sr)):
        a=x[i:i+w+n]
        if np.sqrt((a**2).mean())<.02:continue
        c=np.array([np.dot(a[:w],a[j:j+w])/np.sqrt((a[:w]**2).sum()*(a[j:j+w]**2).sum()+1e-9) for j in range(sr//260,n)]);j=c.argmax()
        if c[j]>.75:
            k=(j+sr//260)
            o.append(sr/k)
    return np.array(o) if len(o)>4 else np.array([120.]*5)
def cut(x,sr):
    e=np.sqrt(np.convolve(x**2,np.ones(240)/240,'same'));z=np.where(e>e.max()*.022)[0];return x[max(0,z[0]-int(.03*sr)):z[-1]+int(.10*sr)]
def weigh(f):
    x,sr=sf.read(f);x=cut(x,sr);x=x/np.abs(x).max()*.7;y=resample_poly(x,2,3);q=f0(resample_poly(x,1,3),8000);st=12*np.log2(q/np.median(q));tail=np.sqrt((x[-int(.05*sr):]**2).mean())/np.sqrt((x**2).mean());return f,x,sr,y,float(np.median(q)),float(np.percentile(st,90)-np.percentile(st,10)),float(tail)
if __name__=='__main__':
    import sherpa_onnx
    d=W+'/base.en-';R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=4)
    with ProcessPoolExecutor(4) as X:A=list(X.map(weigh,sorted(f for f in glob.glob(T+'/*_*_*.wav'))))
    best={};HEARD=json.load(open(os.environ['HEARD'])) if os.environ.get('HEARD') else {}   # what the listener already wrote down
    for f,x,sr,y,m,mv,tail in A:
        k,i,t=os.path.basename(f)[:-4].rsplit('_',2);i=int(i)
        if k not in SAY or i>=len(SAY[k]):continue
        nm=os.path.basename(f)[:-4]
        if nm in HEARD:tx=HEARD[nm][5]
        else:s=R.create_stream();s.accept_waveform(16000,np.concatenate([np.zeros(4000),y,np.zeros(8000)]).astype('float32'));R.decode_stream(s);tx=s.result.text.strip()
        a,b=words(SAY[k][i]),words(tx);hit=difflib.SequenceMatcher(None,' '.join(a),' '.join(b)).ratio();pace=len(x)/sr/len(SAY[k][i])
        sc=(1-hit)*14+max(0,m-84)*.05-min(mv,9)*.16+max(0,tail-.12)*6+max(0,.055-pace)*60+max(0,pace-.16)*25;best.setdefault((k,i),[]).append((sc,t,x,sr,m,mv,hit,pace,tx))
    SR=44100;rs=np.random.RandomState(7);n=int(SR*3.6);t=np.arange(n)/SR
    def ir():
        x=rs.randn(n);o=np.zeros(n)
        for lo,hi,Q,g in((90,400,3.0,.8),(400,1800,2.7,1),(1800,7000,1.5,.9)):o+=g*sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)*np.exp(-6.9*t/Q)
        d=int(.055*SR);o=np.concatenate([np.zeros(d),o])[:n];return o/np.sqrt((o**2).sum())
    IR=[ir(),ir()];J={}
    def ff(i,o,af):subprocess.run(['ffmpeg','-y','-loglevel','error','-i',i,'-af',af,'-ar',str(SR),o],check=True);return sf.read(o)[0]
    def make(k):
        parts=[];at=[];c=0
        for i,s in enumerate(SAY[k]):
            L=sorted(best[(k,i)],key=lambda q:q[0]);sc,tk,x,sr,m,mv,hit,pace,tx=L[0];log.append(f'{k}.{i} take {tk} of {len(L)}  {m:.0f} Hz, moves {mv:.1f}, heard {hit:.2f}: {tx}');x=x/np.sqrt((x[np.abs(x)>.03]**2).mean())*.12*BIG.get((k,i),1);f=min(400,len(x)//9);x[:f]*=np.linspace(0,1,f);x[-1400:]*=np.linspace(1,0,1400);at.append(c/sr)
            if '|' in s:   # the next line begins after the pause nearest to where its words should be
                e=np.sqrt(np.convolve(x**2,np.ones(1200)/1200,'same'));p=s.index('|')/len(s);a=int((p-.16)*len(x));b=int((p+.16)*len(x));at.append((c+a+int(e[a:b].argmin()))/sr+.06)
            g=np.zeros(int((GAP.get(k,[.85]*8 if '-' in k else [])+[0]*9)[i]*sr)) if i<len(SAY[k])-1 else np.zeros(0);parts+=[x,g];c+=len(x)+len(g)
        x=np.concatenate(parts);p=f'{OUT}/_{k}';sf.write(p+'t.wav',x,sr)
        v=ff(p+'t.wav',p+'u.wav',f'rubberband=pitch={2**(-1.3/12)}:formant=shifted,highpass=f=52,equalizer=f=105:t=q:w=.9:g=3,equalizer=f=330:t=q:w=1.1:g=-2.5,equalizer=f=2900:t=q:w=1:g=2.5,treble=g=3:f=6500,deesser=i=.4,acompressor=threshold=-22dB:ratio=3:attack=12:release=190:makeup=4dB')
        low=ff(p+'t.wav',p+'v.wav',f'rubberband=pitch={2**(-13.3/12)},highpass=f=34,lowpass=f=420,acompressor=threshold=-24dB:ratio=3:attack=15:release=220:makeup=4dB')
        N=max(len(v),len(low))+int(SR*3);pad=lambda y,d=0:np.concatenate([np.zeros(d),y,np.zeros(N)])[:N];v,low=pad(v),pad(low);r=np.sqrt((v[np.abs(v)>.02]**2).mean());v=v/r*.105;low=low/r*.105
        st=np.stack([v+.34*low+.10*pad(v,int((.017+.007*c)*SR))+.30*fftconvolve(v+.2*low,IR[c])[:N] for c in(0,1)],1);st=np.tanh(st*1.1)/1.1;f=int(SR*.9);st[-f:]*=np.linspace(1,0,f)[:,None];sf.write(f'{OUT}/n_{k}.wav',st,SR)
        for q in'tuv':os.remove(p+q+'.wav')
        return k,{'d':round(c/sr,2),'at':[round(a,2) for a in at],'tx':[z.strip() for s in SAY[k] for z in s.split('|')]}
    log=[]
    with ThreadPoolExecutor(4) as X:J=dict(X.map(make,SAY))
    print('\n'.join(sorted(log)));json.dump(J,open(OUT+'/narr.json','w'),indent=1);print({k:q['d'] for k,q in J.items()},round(sum(q['d'] for q in J.values())))
