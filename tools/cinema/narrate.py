"""The narrator, first half: every line of the opening spoken several times, to choose from.
The voice belongs to nobody: it was described in words (DESIGN below) to Qwen3-TTS VoiceDesign (Apache-2.0), and what came of that is
the pattern (ref.wav) from which Qwen3-TTS Base speaks all the lines, so that it is one voice from the first to the last.
usage: narrate.py <models folder with design/ and base/> <out folder> <takes> [part/parts]   ONLY=file: only the sentences named in it (key_number)
SAY: what is said in one breath; '|' marks where the subtitle goes on to its next line. voice2.py chooses and finishes."""
import sys,os
SAY={'void':['There was no darkness, for no light had ever given it a name.','There was no silence, for nothing had ever spoken.','And then... something stirred.'],
'spark':['One spark.','And eternity... opened its eyes.'],
'cosmos':['Light ran out across the endless night,|and wherever it came to rest, a star was born.','Ten thousand suns took up the song.','And among them all... one place lay waiting, for you.'],
'a1':['Dust. The ashes of the first stars.','Call to it, and it will remember how to be a world.'],
'a2':['It was born burning.','A heart of iron... and a skin of fire.'],'a2b':['And from its deepest wound, a moon was made,|to keep watch over the night.'],
'a3':['For a thousand years... the sky wept.'],'a3b':['The fires bowed their heads. The valleys drank.','And the first wave broke upon the first shore.'],
'a4':['But the deep... was keeping a secret.'],'a4b':['Rise!','Mountains shouldered the sky,|and the sea drew back before them.'],
'a5':['Bare stone, waiting for a colour.'],'a5b':['And the green came like a tide:|forest, and meadow, and golden plain.','And the wind learned to sing in the leaves.'],
'a6':['Listen.','A world, without a heartbeat.'],'a6b':['There! Hoof upon the earth. Wing upon the wind.','And the silence was over... forever.'],
'a7':['Seven acts. One world.','Soon its children will wake, and they will look up, and wonder.','They will raise temples in your name. They will curse it, too.','Shelter them. Test them. Or turn your face away.'],
'a7b':['It was never yours to finish.','Only... to begin.']}
if os.environ.get('SAY'):   # other lines than the opening's (saga.py): a json of the same shape
    import json;SAY=json.load(open(os.environ['SAY']))
DESIGN="Male, about sixty-five years old, an ancient god telling the story of creation. Extremely deep, resonant bass voice with a rich chest rumble, warm and gravelly. Refined British stage accent. Very slow, solemn and majestic, with long weighty pauses and quiet, immense authority, as the narrator of an epic film trailer."
REF="It was born burning. A heart of iron... and a skin of fire. And from its deepest wound, a moon was made, to keep watch over the night."
if __name__=='__main__':
    import torch,soundfile as sf,time
    from qwen_tts import Qwen3TTSModel
    M,O,K=sys.argv[1],sys.argv[2],int(sys.argv[3]);a,b=map(int,(sys.argv[4] if len(sys.argv)>4 else '0/1').split('/'));os.makedirs(O,exist_ok=True);torch.set_num_threads(max(1,os.cpu_count()//b));R=O+'/ref.wav'
    if not os.path.exists(R):
        m=Qwen3TTSModel.from_pretrained(M+'/design',device_map='cpu',dtype=torch.bfloat16);torch.manual_seed(1);w,sr=m.generate_voice_design(text=REF,language='English',instruct=DESIGN,max_new_tokens=400);sf.write(R,w[0],sr);del m
    m=Qwen3TTSModel.from_pretrained(M+'/base',device_map='cpu',dtype=torch.bfloat16);P=m.create_voice_clone_prompt(ref_audio=R,ref_text=REF)
    J=[(f'{k}_{i}_{t}',s.replace('|',' ')) for t in range(K) for k,L in SAY.items() for i,s in enumerate(L)];J=[j for j in J if not os.path.exists(f'{O}/{j[0]}.wav')];ON=set(open(os.environ['ONLY']).read().split()) if os.environ.get('ONLY') else 0;J=[j for j in J if not ON or j[0].rsplit('_',1)[0] in ON];J.sort(key=lambda j:(int(j[0][-1]),len(j[1])));J=J[a::b]
    for i in range(0,len(J),6):
        B=J[i:i+6];t=time.time();torch.manual_seed(1000+i*7+a);w,sr=m.generate_voice_clone(text=[x[1] for x in B],language=['English']*len(B),voice_clone_prompt=P,max_new_tokens=170)
        for (n,_),x in zip(B,w):sf.write(f'{O}/{n}.wav',x,sr)
        print(i,len(J),[round(len(x)/sr,1) for x in w],round(time.time()-t),flush=True)
