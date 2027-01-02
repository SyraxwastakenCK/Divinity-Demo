/* ---- src/ui/saga.js ---- */
'use strict';
/* ===== The narrator, while the world lives =====
   The voice of the opening stays. When something great, strange or new happens it says a few words (src/content/saga_lines.js),
   over a short piece of the orchestra, and a caption tells who it is about; a touch on the caption leads to the place.
     told      what has been said, and when: kept with the world, so that a "first" is a first only once. A world saved before
               the narrator is read through quietly (adopt), so that its old firsts are not told as new
     cue       something happened. Not everything is said: the greatest goes first, there is quiet between two sayings, the same
               thing is not told again soon, and what waited too long is let go
     rules     most things come through the chronicle (one place where all is written); peoples, ages, beasts, inventions and
               the events of the world come from where they happen
   The recordings are in sounds_11.mp3, sounds_18.mp3 (the newer lines) and sounds_23.mp3 (pirates, alliances), fetched when a world is played; one is opened at a time and let go after it was heard.
   Without them the captions still come, at reading speed. Settings: how often (saga), how loud (voice), written or not (subs). */
SETTINGS.audio.rows.splice(SETTINGS.audio.rows.findIndex(r=>r[0]==='subs'),0,['saga','The narrator in the world','pick',{all:'At every great moment',great:'Only the greatest',none:'Silent'},'Beasts, first discoveries, new ages, kings, wars, the sea, disasters, wonders.'],['watch','The view goes to what is told','pick',{all:'Every time',great:'Only for the greatest',none:'Never'},'It flies there, lets you watch, and brings you back. Move the view and it is yours again.']);
SETTINGS.audio.rows.find(r=>r[0]==='voice')[4]='The voice of the opening, and of the great moments of your world.';
Settings.D.saga='all';if(Settings.v.saga==null)Settings.v.saga='all';Settings.D.watch='all';if(Settings.v.watch==null)Settings.v.watch='all';
/* which piece of music opens it */
const SAGA_MOOD={bright:'first_tribe tribe village town souls100 souls300 year100 era2 era3 era4 era5 era6 era7 era8 dragon_slain giant_slain serpent_slain wolf_slain curse_lifted tower_falls maneater rescue riddle wonder freedom kingdom peace plenty colony land age_hope age_sun age_wonders boats steam railways electricity chain_opened came_home bought_back no_sale royal_wedding palace palace_grand palace_gold royal_guard caravan nobles keel boat_first voyage_first voyage_home sea_trade lighthouse shipyard siege_lifted town_free hero city prayer_heard annexed',
  dark:'dragon_come dragon_seen giant_come serpent_come kraken hunt offering defy wrath burning tower risen vampire werewolf eruption quake impact tsunami storm tornado wildfire plague locusts war war_first uprising murder gunpowder ironworking age_chaos age_ash age_dark slaver_first slaver taken chain_revolt runaway hounds civil_war warship naval_yard blockade sea_battle landing pirates march war_camp battle_great siege siege_engine breach storm_wall town_falls raid resistance town_rises outlaws oath_broken fort',
  grief:'stag_slain wolf_haunts fall dark_age library_lost treant_slain beast_dead familiar_dead flood drought winter famine land_dies extinct vassal schism split age_sorrow age_tears sold_first sold for_bread king_dead crown_passes wreck sea_won battle_won captain_fell great_war starved_out rising_crushed prayer_silent slaver_dead'};
const Saga={
  told:{},q:[],cur:null,rest:0,run:0,acc:0,real:{},subT:[],d:null,B:null,er:'',
  P:{5:{gap:9,keep:100},4:{gap:28,keep:70},3:{gap:50,keep:40},2:{gap:80,keep:25}},   /* seconds of quiet before it, seconds it may wait */
  reset(){this.adv=0;this.bigB=0;this.hush(.2);this.told={};this.q=[];this.rest=5;this.real={};this.last=''},
  mood(k){k=k.replace('_first','');for(const m in SAGA_MOOD)if((' '+SAGA_MOOD[m]+' ').includes(' '+k+' '))return's_'+m;return's_mystic'},
  /* may it be told at all (once in a world, not again too soon) */
  fresh(k){const K=SAGA[k],T=this.told[k];if(!K)return false;if(!T)return true;return!K.once&&W.time-T.at>=(K.y==null?3:K.y)*YEAR},
  mark(k,at){const T=this.told[k]||(this.told[k]={n:0,at:0});T.n++;T.at=at==null?W.time:at;return T},
  /* o: {who: the words of the caption, x,y: where, t: people} */
  cue(k,o={}){const K=SAGA[k];if(!K||!W||this.quiet||!this.fresh(k))return false;const T=this.mark(k),v=(T.v==null?(cfg.seed+k).length+T.n:T.v+1)%K.v.length;T.v=v;if(Settings.v.saga==='none'||Settings.v.saga==='great'&&K.p<5)return false;
    const now=this.run;if(this.real[k]!=null&&now-this.real[k]<(K.y===0?20:150))return false;
    this.q.push({k,v,p:K.p,at:now,who:o.who||'',x:o.x,y:o.y,t:o.t||0,on:o.on,from:o.from,live:o.live,fin:o.fin,wait:o.wait});this.q.sort((a,b)=>b.p-a.p||a.at-b.at);if(this.q.length>(typeof Warp!=='undefined'&&Warp.on?3:5))this.q.pop();return true},
  drop(k,t){this.q=this.q.filter(e=>!(e.k===k&&(!t||e.t===t)))},
  /* nobody speaks in the menu, during the opening, or while a world is being made */
  still(){return!W||document.hidden||typeof Warp!=='undefined'&&Warp.on||typeof Menu!=='undefined'&&Menu.on||typeof Cinema!=='undefined'&&Cinema.on||$('#load').style.display!=='none'},
  frame(dt){if(this.still()){if(this.cur&&!document.hidden)this.hush(.4);this.rest=Math.max(this.rest,3);return}this.run+=dt;if(this.cur){this.cur.t+=dt;if(this.cur.t>this.cur.d+1.6)this.done();return}if(this.rest>0){this.rest-=dt;return}this.sil=(this.sil||0)+dt;
    if((this.acc+=dt)>2){this.acc=0;this.count()}
    this.q=this.q.filter(e=>this.run-e.at<this.P[e.p].keep&&(!e.live||e.live()));const L=this.q.find(e=>e.live&&e.p>4),e=L||this.q[0];   /* what can be seen now goes before what is only remembered */if(e&&this.sound())this.fetch(e.k);/* not before the world is played: the opening needs the phone for itself */if(!e||this.opening||this.sil<(e.live?Math.min(5,this.P[e.p].gap):this.P[e.p].gap)&&this.last)return;if(typeof SagaView!=='undefined'&&SagaView.wait(e,dt))return;
    /* the recordings are on their way: wait a little for them, not for ever */
    if(this.sound()&&!this.have(e.k)&&!(this.er&&this.er[this.file(e.k)])){this.fetch(e.k);this.wait=(this.wait||0)+dt;if(this.wait<9)return}
    this.q.splice(this.q.indexOf(e),1);this.say(e)},
  /* the numbers of the world */
  count(){if(!Folk.tribes||!Folk.tribes.size)return;const n=Folk.list.length,c=()=>{const t=[...Folk.tribes.values()].sort((a,b)=>b.members.size-a.members.size)[0];return{who:n+' people, '+Folk.tribes.size+(Folk.tribes.size>1?' peoples':' people'),x:t.camp.x,y:t.camp.y}};if(n>=100&&!this.told.souls100)this.cue('souls100',{...c(),who:n+' people live in this world'});else if(n>=300&&!this.told.souls300)this.cue('souls300',{...c(),who:n+' people live in this world'});if(Folk.year()>=100&&!this.told.year100)this.cue('year100',{who:'Year '+Folk.year()})},
  /* ---------- speaking ---------- */
  sound(){return Settings.v.voice>0&&Settings.v.master>0&&!!Sound.c},
  /* five files, so that a phone need not hold all: the lines of the narrator's first days, those of the newer systems (from 'slaver_first' on), and pirates and alliances (from 'pir_first' on), and the dark crew (from 'pir_dark' on); a fifth holds the sirens ('sir_...'), a sixth the medieval east ('est_...', palaces of the east) and the murders by night ('hid_...'). Without a name: all */
  file(k){if(/^sir_/.test(k))return'sounds_32.mp3';if(/^est_|^hid_|^palace_(gold|begun_e)$/.test(k))return'sounds_37.mp3';const K=this.K||(this.K=Object.keys(SAGA));const i=K.indexOf(k);return i>=K.indexOf('pir_dark')?'sounds_26.mp3':i>=K.indexOf('pir_first')?'sounds_23.mp3':i>=K.indexOf('slaver_first')?'sounds_18.mp3':'sounds_11.mp3'},
  have(k){return!!(window.SAGA_AUDIO&&this.got&&this.got[this.file(k)])},
  fetch(k){if(!k)return Promise.all(['wonder','slaver_first','pir_first','pir_dark','sir_song','est_king'].map(k=>this.fetch(k))).then(a=>a.every(x=>x));const f=this.file(k),P=this.fp||(this.fp={});return P[f]||(P[f]=(async()=>{const n=+f.match(/\d+/)[0];try{if(window.dvLoad&&dvLoad.no||location.protocol==='file:')throw 0;const R=await dvRead(n),A=window.SAGA_AUDIO||(window.SAGA_AUDIO={narr:{},a:{}});Object.assign(A.narr,R.narr);Object.assign(A.a,R.a)}catch(e){if(!await dvScript(n)){(this.er||(this.er={}))[f]=1;return false}}(this.got||(this.got={}))[f]=1;return!!window.SAGA_AUDIO})())},
  line(k){const L=SAGA[k.slice(0,k.lastIndexOf('-'))].v[+k.slice(k.lastIndexOf('-')+1)],q=window.SAGA_AUDIO&&SAGA_AUDIO.narr[k];if(q&&q.at.length===L.length)return{d:q.d,at:q.at,tx:L};let t=0;const at=[];for(const s of L){at.push(t);t+=1+s.length*.066}return{d:t,at,tx:L}},
  bus(){const c=Sound.c;if(this.B||!c)return this.B;const B=this.B={};B.lim=c.createDynamicsCompressor();for(const[k,v]of[['threshold',-8],['knee',6],['ratio',10],['attack',.004],['release',.2]])B.lim[k].value=v;B.voice=c.createGain();B.music=c.createGain();B.voice.connect(B.lim);B.music.connect(B.lim);B.lim.connect(Sound.B.master);return B},
  async open(k){const s=window.SAGA_AUDIO&&SAGA_AUDIO.a[k];if(!s)return null;try{return await Sound.c.decodeAudioData(await dvBytes(s))}catch(e){return null}},
  play(b,bus,v,at){const c=Sound.c,s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=v;s.connect(g);g.connect(this.B[bus]);s.start(at);s.onended=()=>{try{g.disconnect()}catch(e){}};return{s,g}},
  async say(e){const key=e.k+'-'+e.v,snd=this.sound()&&this.have(e.k)&&Sound.c.state==='running';this.real[e.k]=this.run;this.wait=0;let vo=null,mu=null;
    if(snd){this.opening=1;const id=this.id=(this.id||0)+1;[vo,mu]=await Promise.all([this.open(key),Settings.v.music>0?this.open(this.mood(e.k)):null]);this.opening=0;if(id!==this.id||this.still())return}
    const L=this.line(key),lead=vo&&mu?1.15:.35,cur=this.cur={e,t:0,d:L.d+lead,N:[],k:key};this.last=e.k;this.sil=0;if(typeof SagaView!=='undefined')SagaView.begin(e,cur.d);
    if(vo){this.bus();const c=Sound.c,t=c.currentTime+.05;if(mu)cur.N.push(this.play(mu,'music',Settings.v.music*1.5,t));cur.N.push(this.play(vo,'voice',(Settings.v.voice==null?.9:Settings.v.voice)*2.2,t+lead));
      /* the rest of the world steps back while it is spoken, and comes again */
      this.duck(.22,cur.d)}
    if(Settings.v.subs||!vo)this.show(e,L,lead)},
  duck(k,d){const c=Sound.c,t=c.currentTime,v=Settings.v;for(const[b,m]of[['music',k],['ambient',.45],['fx',.45]]){const g=Sound.B[b].gain;g.cancelScheduledValues(t);g.setTargetAtTime(v[b]*m,t,.3);g.setTargetAtTime(v[b],t+d+.4,1.1)}this.ducked=1},
  show(e,L,lead){let d=this.d;if(!d){d=this.d=el('div');d.id='saga';d.setAttribute('role','status');d.setAttribute('aria-live','polite');document.body.append(d);d.onclick=()=>{const q=this.cur&&this.cur.e;if(q)SagaView.begin(q,Math.max(6,this.cur.d-this.cur.t),1)}}
    for(const t of this.subT)clearTimeout(t);this.subT=[];d.innerHTML='';d.append(el('b','',SAGA[e.k].n));if(e.who)d.append(el('i','',e.who));const p=el('p');d.append(p);const go=!!SagaView.at(e);d.classList.toggle('go',go);d.title=go?'Go there':'';d.classList.add('on');document.body.classList.add('told');
    L.tx.forEach((s,i)=>this.subT.push(setTimeout(()=>{const q=el('span','',s);p.replaceChildren(q)},(lead+L.at[i])*1000)))},
  hide(){for(const t of this.subT)clearTimeout(t);this.subT=[];if(this.d)this.d.classList.remove('on');document.body.classList.remove('told')},
  done(){if(this.cur&&typeof SagaView!=='undefined')SagaView.told();this.cur=null;this.sil=0;this.ducked=0;this.hide()},
  hush(f=.5){this.id=(this.id||0)+1;this.opening=0;if(this.cur&&Sound.c){const t=Sound.c.currentTime;for(const n of this.cur.N)try{n.g.gain.setTargetAtTime(0,t,f/3);n.s.stop(t+f*1.6)}catch(e){}if(this.ducked){for(const b of['music','ambient','fx']){const g=Sound.B[b].gain;g.cancelScheduledValues(t)}Sound.vol()}}this.done()},
  /* ---------- what is written in the chronicle ---------- */
  rules:[
    [/ became a town\.$/,'town'],[/first permanent camp/,'village'],[/met for the first time|came upon the .+ at /,'meet','contact'],
    [/^The last of the .+ is gone\./,'fall'],[/^A dark age fell on/,'dark_age'],
    [/^Gold was found for the first time/,'gold'],[/first stone wall in the world/,'wall'],[/first trade between two villages in the world/,'trade'],[/raised wolf pups: the first dogs/,'dogs'],
    [/ wrote "[^"]+"\.$/,'book','culture'],[/books were lost for ever\.$/,'library_lost'],[/ made .+\.$/,'relic','craft'],
    [/the first ship to cross open water in the world/,'ship'],[/sailed to an unknown land across the sea/,'land'],[/^The kraken rose/,'kraken'],
    [/They set out for the stone of/,'offering'],[/walked home from the stone alive/,'spared'],[/the two of them ran\. The stone of/,'rescue'],[/laughed until stones fell/,'riddle'],[/It has noticed\.$/,'wrath'],[/others went out to kill /,'hunt'],
    [/and it was not a cloud/,'dragon_seen'],
    [/came into the world\.$/,'legend','divine'],[/^The Night Wolf was slain/,'wolf_slain'],[/killed the White Stag\. /,'stag_slain'],[/^The Night Wolf has found the/,'wolf_haunts'],[/^The blood of the White Stag is paid for/,'curse_lifted'],[/^Out of its own ashes/,'phoenix'],[/, the man-eating /,'maneater'],[/never an ordinary beast again/,'familiar'],[/the creature of the god, is dead/,'familiar_dead'],
    [/stands a black tower|raised a black tower/,'tower'],[/^The black tower of .+ stands empty/,'tower_falls'],[/^The graves at .+ stood open/,'risen'],[/two small wounds/,'vampire'],[/a wolf as large as a man/,'werewolf'],
    [/^The .+ founded a faith: /,e=>Saga.told.faith?'faith2':'faith'],[/one of the great holy places of the world/,'wonder'],[/hallowed the first holy ground in the world/,'holy'],[/^A light rested on /,'chosen'],
    [/^War: the /,e=>Saga.told.war_first?'war':'war_first'],[/^Peace between the /,'peace'],[/bowed to the .+ vassals now|submitted to the .+ without a fight/,'vassal'],[/won their freedom from|became a free people/,'freedom'],[/ became a kingdom\.$/,'kingdom'],
    [/was murdered by |was murdered; /,'murder','politics'],[/^The captives of .+ rose under /,'uprising'],
  ],
  match(e){for(const[r,k,kind]of this.rules)if((!kind||e.k===kind)&&r.test(e.text))return typeof k==='function'?k(e):k;return''},
  hear(e){const k=this.match(e);if(!k||!SAGA[k])return;const t=e.t[0]&&Folk.tribes.get(e.t[0]);let on=null;if(SAGA_AT[k]){let s=null;try{s=SAGA_AT[k](t,e)}catch(x){}if(s&&s.x!=null)on=()=>s.dead||s.gone?null:s}this.cue(k,{on,who:e.text.length<=(/^pir_/.test(k)&&!t?150:88)?e.text:t?'The '+t.name:'',x:e.x,y:e.y,t:t?t.id:0})},
  /* a world from before the narrator: what it already went through is not told as new */
  adopt(){if(Object.keys(this.told).length)return;for(const e of Chronicle.list){const k=this.match(e);if(k&&SAGA[k])this.mark(k,e.at)}
    for(const id in History.firsts)if(SAGA[id])this.mark(id,History.firsts[id].at);for(const e in History.eraFirst)this.mark('era'+e+'_first',History.eraFirst[e].at);
    if(Folk.tribes.size||(Folk.graveyard||[]).length)this.mark('first_tribe',0);if(Sea.cols>0)this.mark('colony',0);const n=Folk.list.length;if(n>=100)this.mark('souls100',0);if(n>=300)this.mark('souls300',0);if(Folk.year()>=100)this.mark('year100',0);if(typeof Titans!=='undefined')for(const T of Titans.live())this.mark(T.k+'_come',T.at)},
};
/* the events of the world: how severe they must be to be spoken of (1..5), and whether there must be someone to see it */
const SAGA_WE={eruption:['eruption',1,0],quake:['quake',3],impact:['impact',1,0],tsunami:['tsunami',1,0],flood:['flood',3],drought:['drought',3],storm:['storm',3],tornado:['tornado',2],winter:['winter',3],fire:['wildfire',3],famine:['famine',2],epidemic:['plague',2],locusts:['locusts',1],solar_eclipse:['eclipse',1],lunar_eclipse:['bloodmoon',1],comet:['comet',1],meteor_shower:['starfall',1],aurora:['aurora',1],collapse_eco:['land_dies',1,0],bumper:['plenty',1],whale:['whale',1],prophet:['prophet',1],schism:['schism',1]};
SAVE_MODS.Saga=[()=>Saga,'q cur rest run acc real subT d B er P rules fp id opening wait last sil ducked quiet scT K got'];
{const A=Chronicle.add;Chronicle.add=function(){const n=this.nid,e=A.apply(this,arguments);if(e&&e.id>=n)try{Saga.hear(e)}catch(x){console.warn(x)}return e}}
{const E=Tech.enter;Tech.enter=function(t,e){const was=t.era,first=!History.eraFirst[e];E.apply(this,arguments);if(t.era!==was&&t.era===e)Saga.cue('era'+e+(first?'_first':''),{who:'The '+t.name+': '+ERAS[e].name,x:t.camp.x,y:t.camp.y,t:t.id})}}
{const R=Titans.raise;Titans.raise=function(k){const T=R.apply(this,arguments);if(T){Saga.cue(k+'_come',{who:T.name,x:T.x,y:T.y});}return T};
 const D=Titans.die;Titans.die=function(T,p){const g=T.gone,h=Object.keys(T.hits).length;D.apply(this,arguments);if(T.gone&&!g){const id=+Object.keys(T.hits).sort((a,b)=>T.hits[b]-T.hits[a])[0],t=Folk.tribes.get(id);Saga.cue(h&&t?T.k+'_slain':'beast_dead',{who:T.name+(h&&t?', killed by '+(p&&p.name&&!p.dead?p.name+' of ':'')+'the '+t.name:''),x:T.x,y:T.y})}};
 const F=Titans.fire;Titans.fire=function(T,x,y){F.apply(this,arguments);const n=Doings.nearest(x,y,()=>true);if(n&&n.d<7)Saga.cue('burning',{who:T.name+' over '+n.t.camp.name,x,y,t:n.t.id})}}
{const C=Appease.tell;Appease.tell=function(t,T,P){C.apply(this,arguments);const k={worship:'worship',gold:'tribute',defy:'defy'}[P.k];if(k)Saga.cue(k,{who:'The '+t.name+' and '+T.name,x:t.camp.x,y:t.camp.y,t:t.id})}}
{const T=WorldAges.turn;WorldAges.turn=function(id){const r=T.apply(this,arguments);if(r!==false&&this.id===id)Saga.cue('age_'+id,{who:WORLD_AGES[id].text});return r}}
{const T=HUD.toast;HUD.toast=function(a,b){if(a==='Died out')Saga.cue('extinct',{who:b});return T.apply(this,arguments)}}
{const U=SaveGame.unpack;SaveGame.unpack=function(){Saga.quiet=1;try{const r=U.apply(this,arguments);Saga.q=[];Saga.adopt();return r}finally{Saga.quiet=0}}}
DV.on('worldReset',()=>Saga.reset());
DV.on('tribeFounded',t=>{const c={who:'The '+t.name,x:t.camp.x,y:t.camp.y,t:t.id};if(!Saga.told.first_tribe){Saga.cue('first_tribe',c);Saga.dawn=W.time}else if(t.parent)Saga.cue('split',c);else if(W.time-(Saga.dawn||0)>YEAR*.5)Saga.cue('tribe',c)});
DV.on('colony',(t,n)=>{Saga.drop('split',n.id);Saga.cue('colony',{who:n.camp.name+', of the '+t.name,x:n.camp.x,y:n.camp.y,t:n.id})});
DV.on('techLearned',(t,id)=>{const F=History.firsts[id];if(SAGA[id]&&F&&F.tid===t.id&&F.at===W.time)Saga.cue(id,{who:'The '+t.name+': '+TECH[id].name.toLowerCase(),x:t.camp.x,y:t.camp.y,t:t.id})});
DV.on('worldEvent',(E,how)=>{if(how!=='start')return;const R=SAGA_WE[E.type];if(!R||E.sev<R[1]||R[2]!==0&&!(Folk.tribes&&Folk.tribes.size))return;const t=Folk.tribes&&Folk.tribes.get(E.peoples[0]);if(E.x!=null&&R[2]!==0&&!E.peoples.length&&/natural|civil/.test(E.cat))return;/* nobody was there */Saga.cue(R[0],{who:E.name+(t&&E.x!=null&&!E.name.includes(t.name)&&!E.name.includes(t.camp.name)?', the '+t.name:''),x:E.x!=null?E.x:t?t.camp.x:null,y:E.y!=null?E.y:t?t.camp.y:null,t:t?t.id:0})});
DV.on('settings',k=>{if(!Saga.cur)return;if(k==='saga'&&Settings.v.saga==='none'||k==='voice'&&!Settings.v.voice)Saga.hush(.3)});
DV.on('frame',dt=>Saga.frame(dt));
{const s=el('style');s.textContent=`
#saga{position:fixed;left:50%;bottom:calc(var(--dock-h,120px) + 34px);transform:translate(-50%,10px);width:min(760px,calc(100vw - 28px));padding:16px 26px 18px;box-sizing:border-box;border:0;background:radial-gradient(closest-side,rgba(6,7,12,.86),rgba(6,7,12,.7) 50%,rgba(6,7,12,.28) 80%,rgba(6,7,12,0));color:#fff6e2;font-family:Georgia,'Times New Roman',serif;text-align:center;z-index:7;opacity:0;pointer-events:none;transition:opacity .9s,transform .9s;display:block}
#saga.on{opacity:1;transform:translate(-50%,0)}#saga.on.go{pointer-events:auto;cursor:pointer}
#saga b{display:block;font-weight:400;font-size:12px;letter-spacing:.32em;text-indent:.32em;text-transform:uppercase;color:#e9c67a;text-shadow:0 1px 3px #000}#saga b:after{content:'';display:block;width:min(240px,50%);height:1px;margin:7px auto 6px;background:linear-gradient(90deg,transparent,#e9c67a,transparent);animation:sgl 1.4s ease-out both}
#saga i{display:block;font-style:normal;font-size:12.5px;line-height:1.35;color:#d9cfb8;text-shadow:0 1px 3px #000;margin-bottom:6px}#saga p{margin:0;min-height:2.7em;font-size:clamp(16px,1.6vw,22px);font-style:italic;line-height:1.35;text-shadow:0 1px 3px #000,0 0 18px rgba(0,0,0,.9)}#saga p span{display:block;animation:sgi .7s ease-out both}
@keyframes sgi{from{opacity:0;filter:blur(5px)}}@keyframes sgl{from{width:0}}body.calm #saga,body.calm #saga *{transition:none;animation:none}body.menu #saga,body.noui #saga.x{visibility:hidden}
@media (max-width:760px){#saga{padding:20px 18px 22px;width:100vw;background:linear-gradient(rgba(6,7,12,0),rgba(6,7,12,.78) 22%,rgba(6,7,12,.78) 78%,rgba(6,7,12,0))}#saga b{font-size:11px;letter-spacing:.24em;text-indent:.24em}#saga i{font-size:12px}}
`;document.head.append(s)}
