/* ---- src/ui/siren_song.js ---- */
'use strict';
/* ===== The siren's voice =====
   Made here like every other sound (audio.js): three singing voices out of oscillators, breath and the formants of a human mouth. What is heard hangs
   on how far the one who listens is from her (the middle of the screen, and how high above the sea):
     far          one voice, thin, mostly air and echo: one is not sure of having heard it
     middle       three voices in a slow mode, vowels that open and close, a warm vibrato: the song
     near         the voices drift apart, the harmony turns sour, the vibrato shakes
     very near    the mouth grows too large for a human one, the tone is torn (ring modulation, saturation) and falls and rises like a cry
   It is a slide, not four recordings: one number (bad, 0..1) drives all of it. What happens at sea pushes the same number: a ship close to her.
   It comes from her side (pan), wind, rain and storm take the heights out of it, it lies over the music and presses it down a little, and it dies away
   slowly when she stops. The guardian sings lower and sterner, the curious one softly and high, and hers hardly ever turns. */
const SirenSong={
  V:null,acc:0,lv:0,bad:0,next:0,ix:0,duck:0,
  MODE:{hunter:{r:220,s:[0,2,3,5,7,8,10],v:1,t:1.15},guardian:{r:174.6,s:[0,1,3,5,7,8,10],v:.95,t:1.35},curious:{r:261.6,s:[0,2,4,7,9],v:.75,t:1.05}},
  VOW:{a:[800,1180,2900],o:[450,820,2700],u:[340,640,2500],e:[440,1750,2650]},
  /* how far the one who listens is from a place, in cells */
  dist(x,y){const pc=Math.max(.5,cam.z*W.K),up=Math.max(0,150/pc-3.2);return Math.hypot(cam.x/W.K-x,cam.y/W.K-y)+up},
  loud(D){return D>46?0:D>20?.05+.2*Math.pow(1-(D-20)/26,1.6):.25+.75*Math.pow(1-D/20,.8)},
  make(c,out,hall){const g=()=>c.createGain(),V={c,o:[],mix:g(),clean:g(),torn:g(),ring:g(),out:g(),lp:c.createBiquadFilter(),f:[],voices:[]},on=n=>{V.o.push(n);n.start();return n};V.out.gain.value=0;V.lp.type='lowpass';V.lp.frequency.value=5200;
    /* the mouth */
    for(let k=0;k<3;k++){const F=c.createBiquadFilter(),a=g();F.type='bandpass';F.frequency.value=this.VOW.a[k];F.Q.value=[7,9,11][k];a.gain.value=[1,1.15,1.5][k]*3.2;V.mix.connect(F);F.connect(a);a.connect(V.clean);a.connect(V.ring);V.f.push(F)}
    const body=g();body.gain.value=.16;V.mix.connect(body);body.connect(V.clean);
    /* torn: a second copy multiplied by a low tone, and pressed */
    const m=V.rm=on(c.createOscillator()),md=V.rd=g();m.frequency.value=47;md.gain.value=.9;V.ring.gain.value=.1;m.connect(md);md.connect(V.ring.gain);const S=V.ws=c.createWaveShaper(),C=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;C[i]=Math.tanh(x*11)*.42}S.curve=C;V.ring.connect(S);S.connect(V.torn);V.torn.gain.value=0;
    V.clean.connect(V.lp);V.torn.connect(V.lp);V.lp.connect(V.out);if(c.createStereoPanner){V.pan=c.createStereoPanner();V.out.connect(V.pan);V.pan.connect(out)}else V.out.connect(out);if(hall){V.wet=g();V.wet.gain.value=.5;V.out.connect(V.wet);V.wet.connect(hall)}
    /* the vibrato, never quite even */
    const lf=V.lf=on(c.createOscillator()),l2=on(c.createOscillator());V.vib=g();lf.frequency.value=5.1;l2.frequency.value=.37;const l2g=g();l2g.gain.value=.6;l2.connect(l2g);l2g.connect(lf.frequency);V.vib.gain.value=12;lf.connect(V.vib);
    for(let k=0;k<3;k++){const a=on(c.createOscillator()),b=on(c.createOscillator()),e=g(),bg=g();a.type='sawtooth';b.type='triangle';a.frequency.value=b.frequency.value=220;bg.gain.value=.55;a.detune.value=k*3-3;b.detune.value=4-k*4;V.vib.connect(a.detune);V.vib.connect(b.detune);const ag=g();ag.gain.value=.5;a.connect(ag);ag.connect(e);b.connect(bg);bg.connect(e);e.gain.value=0;e.connect(V.mix);V.voices.push({a,b,e,v:[1,.55,.4][k]})}
    /* breath */
    const n=c.createBufferSource(),N=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=N.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=N;n.loop=true;on(n);V.br=g();V.br.gain.value=0;n.connect(V.br);V.br.connect(V.mix);return V},
  /* one note for the three voices; bad bends the harmony from thirds and fifths to what hurts */
  note(V,M,at,bad,far){const P=V.ph||(V.ph={i:4,d:1,n:0}),R=V.rnd||Math.random;if(P.n<=0){P.n=3+(R()*4|0);P.rest=1;P.d=R()<.5?1:-1}P.n--;P.i=cl(P.i+(R()<.72?P.d:-P.d)*(R()<.25?2:1),0,M.s.length+3);const hz=i=>M.r*Math.pow(2,Math.floor(i/M.s.length)+M.s[i%M.s.length]/12),L=M.t*(1+R()*.9)*(P.n===0?1.7:1)*(1-bad*.25),vow=['a','o','u','a','e'][R()*5|0],F=this.VOW[vow],size=1-bad*.36;
    V.f.forEach((f,k)=>f.frequency.setTargetAtTime(F[k]*size*(1+(R()-.5)*.08),at,.28));
    V.voices.forEach((v,k)=>{const sour=k===0?0:(k===1?-.9:1.1)*bad*(R()<.5?1:-.6),f=hz(P.i+(k===1?2:k===2?4:0))*(k===2?.5:1)*Math.pow(2,sour/12)*(1-bad*bad*.16*(k===2?1.6:1)),loud=v.v*(k===0?1:cl(1.15-far*1.3)),att=.22+R()*.22+k*.06,G=v.e.gain;
      for(const o of[v.a,v.b]){o.frequency.cancelScheduledValues(at);o.frequency.setTargetAtTime(f,at,.07+k*.03+bad*.05);if(bad>.45&&R()<bad*.55){/* it breaks: a fall, or a cry upward */const to=R()<.55?f*.53:f*1.9;o.frequency.setTargetAtTime(to,at+L*.45,.13+R()*.25)}}
      G.cancelScheduledValues(at);G.setTargetAtTime(loud*.2,at,att*.55);G.setTargetAtTime(loud*.2*(P.n===0?.02:.55),at+L*.72,.24)});
    V.br.gain.setTargetAtTime(.016+far*.022+bad*.05,at,.3);V.br.gain.setTargetAtTime(.006,at+L*.7,.3);return L+(P.n===0?.7+R()*1.3:0)},
  /* vol 0..1, bad 0..1, pan, air: how much the weather takes */
  drive(V,o,t){const a=(p,v,k)=>p.setTargetAtTime(v,t,k||.5),b=o.bad;a(V.out.gain,o.vol*.55,o.vol>.01?.9:2.2);a(V.clean.gain,1-b*.55);a(V.torn.gain,b*b*.9);a(V.rm.frequency,38+b*64,.8);a(V.vib.gain,11+b*b*90,.6);a(V.lf.frequency,5.1+b*3.4,.6);a(V.lp.frequency,Math.max(700,(1500+5200*(1-o.far))*(1-o.air*.55)),.7);if(V.pan)a(V.pan.pan,o.pan*.85,.3);if(V.wet)a(V.wet.gain,.35+o.far*.9,.6);V.voices.forEach((v,k)=>{a(v.a.detune,(k-1)*(3+b*26),.7);a(v.b.detune,(1-k)*(4+b*38),.7)})},
  stop(){const V=this.V;this.V=null;if(V)for(const n of V.o)try{n.stop()}catch(e){}if(V)try{V.pan?V.pan.disconnect():V.out.disconnect();V.wet&&V.wet.disconnect()}catch(e){}},
  /* who is heard, and how */
  hear(){let b=null,bv=0;if(typeof Sirens!=='undefined')for(const S of Sirens.list){if(S.song<.03)continue;const D=this.dist(S.x,S.y),v=S.song*this.loud(D);if(v>bv){bv=v;b={S,D,v}}}if(!b)return null;const S=b.S,s=S.tgt&&Sea.get(S.tgt),d=s?Math.hypot(s.x-S.x,s.y-S.y):99,near=cl((7.5-b.D)/6.2),sea=cl((6-d)/5)*cl((22-b.D)/12)*.8;b.bad=S.nat==='curious'?near*.3:Math.max(near,sea);if(/^(grab|drag|lunge)$/.test(S.st))b.bad=Math.max(b.bad,.9*cl((26-b.D)/14));b.far=cl((b.D-9)/20);b.pan=cl((Iso.sx(S.x,S.y)/cv.width-.5)*1.7,-1,1);const wx=Env.wx||'clear';b.air=wx==='storm'?.9:/rain|snow/.test(wx)?.5:/fog/.test(wx)?.3:.1;b.v*=1-b.air*.4;if(speed>10)b.v*=.4;if(speed===0)b.v*=.7;return b},
  frame(dt){const c=Sound.c;if(!c||c.state!=='running'||!W||!Env.G||document.hidden||typeof Cinema!=='undefined'&&Cinema.on||typeof Menu!=='undefined'&&Menu.on){if(this.V&&(!W||typeof Menu!=='undefined'&&Menu.on)){this.stop();this.press(0)}return}if((this.acc+=dt)<.12)return;const e=this.acc;this.acc=0;const h=Settings.v.ambient>0&&Settings.v.master>0?this.hear():null,t=c.currentTime;
    if(!h){if(this.V){this.lv-=e/7;this.drive(this.V,{vol:0,bad:this.bad,pan:this.pn||0,far:1,air:.3},t);this.press(Math.max(0,this.lv)*.3);if(this.lv<=-.3){this.stop();this.press(0)}}return}
    if(!this.V){this.V=this.make(c,Sound.B.ambient,Sound.hallF);this.next=t+.1;this.bad=h.bad;this.lv=0}if(this.who!==h.S.id){this.who=h.S.id;this.V.ph=null}
    this.bad+=(h.bad-this.bad)*Math.min(1,e*.7);this.lv+=(h.v-this.lv)*Math.min(1,e*.8);this.pn=h.pan;this.drive(this.V,{vol:Math.max(0,this.lv),bad:this.bad,pan:h.pan,far:h.far,air:h.air},t);this.press(this.lv);
    const M=this.MODE[h.S.nat];if(this.next<t)this.next=t+.05;let g=0;while(this.next<t+.9&&g++<4)this.next+=this.note(this.V,M,this.next,this.bad,h.far)},
  /* the music draws back before her */
  press(v){const d=Math.round(Math.min(.55,v*.75)*50)/50;if(d===this.duck||!Sound.c)return;this.duck=d;Sound.B.music.gain.setTargetAtTime(Settings.v.music*(1-d),Sound.c.currentTime,1.2)},
};
DV.on('frame',dt=>{try{SirenSong.frame(dt)}catch(e){if(!SirenSong.err){SirenSong.err=1;console.error('SirenSong',e)}}});
DV.on('settings',()=>{SirenSong.duck=0});
DV.on('worldReset',()=>{if(SirenSong.V){SirenSong.stop();SirenSong.press(0)}});
