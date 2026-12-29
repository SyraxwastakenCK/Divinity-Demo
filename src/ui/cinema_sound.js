/* ---- src/ui/cinema_sound.js ---- */
'use strict';
/* ===== The opening, heard =====
   Music, narrator and great sounds are made by tools/cinema (nothing borrowed) and kept in sounds_10.mp3, which is fetched
   only when the opening plays. One bed of music at a time: a new cue fades the old one out, so nothing piles up. The music
   steps back while the narrator speaks. Three volumes: Settings.v.music, .fx, .voice. Without the file (or without sound)
   the opening still runs, with its subtitles; the lines and their times then come from NARR below. */
const CINE_LINES={void:['There was no darkness, for no light had ever given it a name.','There was no silence, for nothing had ever spoken.','And then… something stirred.'],spark:['One spark.','And eternity opened its eyes.'],cosmos:['Light ran out across the endless night,','and wherever it came to rest, a star was born.','Ten thousand suns took up the song.','And among them all, one place lay waiting for you.'],
  a1:['Dust. The ashes of the first stars.','Call to it, and it will remember how to be a world.'],
  a2:['It was born burning.','A heart of iron, and a skin of fire.'],a2b:['And from its deepest wound, a moon was made,','to keep watch over the night.'],
  a3:['For a thousand years, the sky wept.'],a3b:['The fires bowed their heads. The valleys drank.','And the first wave broke upon the first shore.'],
  a4:['But the deep was keeping a secret.'],a4b:['Rise!','Mountains shouldered the sky,','and the sea drew back before them.'],
  a5:['Bare stone, waiting for a colour.'],a5b:['And the green came like a tide:','forest, and meadow, and golden plain.','And the wind learned to sing in the leaves.'],
  a6:['Listen.','A world without a heartbeat.'],a6b:['There! Hoof upon the earth. Wing upon the wind.','And the silence was over, forever.'],
  a7:['Seven acts. One world.','Soon its children will wake, and they will look up, and wonder.','They will raise temples in your name. They will curse it, too.','Shelter them. Test them. Or turn your face away.'],a7b:['It was never yours to finish.','Only to begin.']};
const CineSound={
  B:null,buf:{},cur:null,loops:{},say:null,narr:null,
  fetch(){return this.fp||(this.fp=(async()=>{if(window.CINE_AUDIO)return true;try{if(window.dvLoad&&dvLoad.no||location.protocol==='file:')throw 0;window.CINE_AUDIO=await dvRead(10);return true}catch(e){if(await dvScript(10))return!!window.CINE_AUDIO;this.fp=null;return false}})())},
  /* when each sentence begins, and how long a line is: from the recordings, or a fair reading speed */
  line(k){const q=window.CINE_AUDIO&&CINE_AUDIO.narr[k];if(q&&q.at.length===CINE_LINES[k].length)return{d:q.d,at:q.at,tx:CINE_LINES[k]};let t=0;const at=[];for(const s of CINE_LINES[k]){at.push(t);t+=.9+s.length*.062}return{d:t,at,tx:CINE_LINES[k]}},
  open(){Sound.armed=1;Sound.start();const c=Sound.c;if(!c)return false;if(c.state==='suspended')c.resume().catch(()=>{});if(this.B)return true;const B=this.B={};B.out=c.createGain();/* the whole orchestra and a voice over it: nothing may break */B.lim=c.createDynamicsCompressor();for(const[k,v]of[['threshold',-7],['knee',6],['ratio',12],['attack',.004],['release',.22]])B.lim[k].value=v;B.out.connect(B.lim);B.lim.connect(Sound.B.master);/* where words live the music steps aside while they are spoken */B.dip=c.createBiquadFilter();B.dip.type='peaking';B.dip.frequency.value=1900;B.dip.Q.value=.6;B.dip.gain.value=0;for(const k of['music','duck','fx','voice'])B[k]=c.createGain();B.duck.connect(B.dip);B.dip.connect(B.music);B.music.connect(B.out);B.fx.connect(B.out);B.voice.connect(B.out);this.vol(1);for(const k in Sound.L)Sound.L[k].g.gain.setTargetAtTime(0,c.currentTime,.4);return true},
  vol(now){if(!this.B)return;const v=Settings.v,t=Sound.c.currentTime,set=(g,x)=>now?g.gain.setValueAtTime(x,t):g.gain.setTargetAtTime(x,t,.05);set(this.B.music,v.music*2.35);set(this.B.fx,v.fx*1.25);set(this.B.voice,(v.voice==null?.9:v.voice)*2.1)},
  /* sounds are opened only for the act that plays and the one after it (all of them at once is some 200 MB: too much for a phone) */
  ing:{},ahead(i){const keep=new Set(['x_pulse','x_boom','x_rumble','x_rain','x_wind']);for(const Q of[CINE[i],CINE[i+1]])if(Q)for(const k of[Q.bed,Q.rise,Q.narr&&'n_'+Q.narr,Q.narr2&&'n_'+Q.narr2])if(k)keep.add(k);for(const k in this.buf)if(!keep.has(k))delete this.buf[k];const A=(L,j=0)=>j<L.length&&this.B?this.load([L[j]]).then(()=>A(L,j+1)):0;return A([...keep])},
  async load(L){if(!Sound.c||!await this.fetch())return;const c=Sound.c,A=CINE_AUDIO.a;await Promise.all(L.filter(k=>A[k]&&!this.buf[k]).map(k=>this.ing[k]||(this.ing[k]=this.open1(c,A,k).finally(()=>{delete this.ing[k]}))))},
  async open1(c,A,k){try{this.buf[k]=await c.decodeAudioData(await dvBytes(A[k]))}catch(e){this.er=String(e)}},
  src(k,bus,v,at){const c=Sound.c,b=this.buf[k];if(!c||!b||!this.B)return null;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=v;s.connect(g);g.connect(this.B[bus]);const L=CINE_AUDIO.loop[k];let off=0;if(L){s.loop=true;s.loopStart=.06;s.loopEnd=.06+L;off=.06}s.start(at||c.currentTime,off);s.onended=()=>{try{g.disconnect()}catch(e){}};return{s,g,k}},
  drop(n,f){if(!n)return;const t=Sound.c.currentTime;try{n.g.gain.cancelScheduledValues(t);n.g.gain.setTargetAtTime(0,t,f/3);n.s.stop(t+f*1.6)}catch(e){}},
  music(k,fade=1.6,v=1){if(!this.B||this.cur&&this.cur.k===k)return;const o=this.cur,n=this.src(k,'duck',0);if(!n){if(o&&!this.buf[k]&&Sound.c)this.load([k]).then(()=>{if(this.B&&this.want===k)this.music(k,fade,v)});this.want=k;return}this.want=k;const t=Sound.c.currentTime;n.g.gain.setValueAtTime(0,t);n.g.gain.linearRampToValueAtTime(v,t+Math.min(fade,.06+fade*.5));this.drop(o,fade);this.cur=n},
  fx(k,v=1){return this.src(k,'fx',v)},
  loop(k,v,f=.5){if(!this.B)return;let n=this.loops[k];if(!n){if(v<.01)return;n=this.src(k,'fx',0);if(!n)return;this.loops[k]=n}if(Math.abs((n.v||0)-v)<.004)return;n.v=v;n.g.gain.setTargetAtTime(v,Sound.c.currentTime,f)},
  speak(k){this.hush(.25);if(!this.B)return;const d=this.line(k).d;this.say=this.src('n_'+k,'voice',1);if(this.say){const t=Sound.c.currentTime,g=this.B.duck.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.66,t,.22);g.setTargetAtTime(1,t+d,.8);const q=this.B.dip.gain;q.cancelScheduledValues(t);q.setTargetAtTime(-5,t,.2);q.setTargetAtTime(0,t+d,.8)}},
  hush(f=.5){if(this.say){this.drop(this.say,f);this.say=null;const g=this.B.duck.gain,t=Sound.c.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(1,t,.5);const q=this.B.dip.gain;q.cancelScheduledValues(t);q.setTargetAtTime(0,t,.5)}},
  pause(p){const c=Sound.c;if(!c)return;if(p)c.suspend().catch(()=>{});else c.resume().catch(()=>{})},
  /* everything stops and is let go */
  end(f=2){if(!this.B)return;const B=this.B;this.drop(this.cur,f);this.hush(.4);for(const k in this.loops)this.drop(this.loops[k],f);this.cur=null;this.loops={};this.want='';this.B=null;setTimeout(()=>{for(const k in B)try{B[k].disconnect()}catch(e){}},f*1800+400);this.buf={}},
};
DV.on('settings',()=>CineSound.vol());

;
