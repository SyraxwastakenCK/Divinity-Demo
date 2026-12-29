"""Afterwards: python3 tools/pack_sounds.py dist  (the recordings as real mp3 files, sounds_N.mp3).
mp3 of every cue and line -> dist/assets_10.js (window.CINE_AUDIO), fetched only when the opening plays.
usage: pack.py <music folder> <voice folder> <dist/assets_10.js>"""
import sys,os,json,glob,base64,subprocess
from concurrent.futures import ThreadPoolExecutor
M,V,O=sys.argv[1:4];LOOP={'void':16,'choice':12,'b1':16,'b2':16,'b3':16,'b4':16,'b5':16,'b6':16,'x_rumble':8,'x_rain':8,'x_wind':8}
def enc(p):
    k=os.path.basename(p)[:-4];n=k.startswith('n_');b=k[0]=='b' or k in('void','choice');af='anull' if n or k[0]=='x' else 'treble=g=%s:f=2300,equalizer=f=260:t=q:w=1:g=-1.5,alimiter=limit=.93:level=0'%(1.5 if b else 2.5)
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-af',af,'-ar','44100','-c:a','libmp3lame','-b:a','80k' if n else '112k','-f','mp3','-'],capture_output=True,check=True).stdout;return k,r
with ThreadPoolExecutor(4) as X:R=dict(X.map(enc,sorted(glob.glob(M+'/*.wav')+glob.glob(V+'/n_*.wav'))))
J={'loop':LOOP,'narr':json.load(open(V+'/narr.json')),'a':{k:base64.b64encode(v).decode() for k,v in R.items()}}
open(O,'w').write('/* the music, the narrator and the sounds of the opening (tools/cinema) */\nwindow.CINE_AUDIO='+json.dumps(J,separators=(',',':'))+';\n')
print(os.path.getsize(O),{k:len(v)//1024 for k,v in R.items()})
