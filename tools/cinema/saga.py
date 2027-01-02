"""Afterwards: python3 tools/pack_sounds.py dist  (the recordings as real mp3 files, sounds_N.mp3).
The narrator inside the game: the lines of src/content/saga_lines.js, spoken by the same voice as the opening (ref.wav of narrate.py).
usage: saga.py lines <say.json>                        the sentences, from the game's own file
       SAY=say.json narrate.py <models> <takes> 2 a/2  (the takes folder holds the opening's ref.wav)
       SAY=say.json voice2.py <takes> <whisper> <out>  chooses and finishes, as for the opening
       saga.py pack <out> <music> <dist/assets_11.js> [old|new|pir|dark|sir|est]  (old: the lines before 'slaver_first', assets_11; new: those from it on, assets_18; pir: those from 'pir_first' on, assets_23; dark: those from 'pir_dark' on, assets_26) (music: saga_music.py) mp3 -> window.SAGA_AUDIO, fetched only when a world is played
A line that ends with a comma is spoken in one breath with the next one."""
import sys,os,json,glob,base64,subprocess
from concurrent.futures import ThreadPoolExecutor
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/content/saga_lines.js')
def lines():
    J=json.loads(subprocess.run(['node','-e',"const s=require('fs').readFileSync(process.argv[1],'utf8').replace('const SAGA=','globalThis.SAGA=');(0,eval)(s);console.log(JSON.stringify(SAGA))",SRC],capture_output=True,check=True,text=True).stdout);o={}
    for k,q in J.items():
        for i,v in enumerate(q['v']):
            L=[]
            for s in v:
                if L and L[-1].endswith(','):L[-1]+='|'+s
                else:L.append(s)
            o[f'{k}-{i}']=L
    return o
def enc(p):return os.path.basename(p)[2:-4],subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-ar','32000','-c:a','libmp3lame','-b:a','56k' if '/n_' in p else '80k','-f','mp3','-'],capture_output=True,check=True).stdout
if __name__=='__main__':
    if sys.argv[1]=='lines':json.dump(lines(),open(sys.argv[2],'w'),indent=1);print(sum(map(len,lines().values())),'sentences')
    else:
        V,M,O=sys.argv[2:5];H=sys.argv[5] if len(sys.argv)>5 else '';LN=list(lines());SI=[k for k in LN if k.startswith('sir_')];ES=[k for k in LN if k.startswith(('est_','hid_')) or k[:-2] in('palace_gold','palace_begun_e')];LN=[k for k in LN if k not in SI+ES];B=LN.index('slaver_first-0');E=LN.index('pir_first-0');Z=LN.index('pir_dark-0');LN=SI if H=='sir' else ES if H=='est' else LN[:B] if H=='old' else LN[B:E] if H=='new' else LN[E:Z] if H=='pir' else LN[Z:] if H=='dark' else LN;N=json.load(open(V+'/narr.json'))
        with ThreadPoolExecutor(4) as X:R=dict(X.map(enc,[f'{V}/n_{k}.wav' for k in LN]));T=set(R);R.update(('s_'+a,b) for a,b in X.map(enc,glob.glob(M+'/s_*.wav')))
        open(O,'w').write('/* the narrator inside the game (tools/cinema/saga.py) */\n{const A=window.SAGA_AUDIO||(window.SAGA_AUDIO={narr:{},a:{}}),B='+json.dumps({'narr':{k:{'d':N[k]['d'],'at':N[k]['at']} for k in T},'a':{k:base64.b64encode(v).decode() for k,v in R.items()}},separators=(',',':'))+';Object.assign(A.narr,B.narr);Object.assign(A.a,B.a)}\n');print(os.path.getsize(O),len(T),'lines',round(sum(N[k]['d'] for k in T)),'s')
