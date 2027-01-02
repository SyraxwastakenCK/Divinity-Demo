/* ---- src/ui/saga_more.js ---- */
'use strict';
/* ===== What the newer systems bring to the narrator =====
   Slave masters, kings and palaces, the sea, the great wars, sieges and conquest. Most of it comes through the sentences of the
   chronicle (Saga.rules); what must be seen while it happens (a battle, a flight, a boat on its first water) comes from where it
   happens, and brings with it whom the view shall follow:
     on    a function that says where it is now {x,y}; the view goes with it (src/ui/saga_view.js)
     from  where the look begins (the camp of the besiegers, the line of the attackers)
     live  it can be seen now; when it is over before it was told, it is let go
     fin   it is over: until then the view may stay a little longer
   SAGA_AT: for moments that come through the chronicle, what is to be looked at: (people, entry) => somebody or something. */
const near2=(L,x,y)=>{let b=null,d=1e9;for(const o of L){const q=Math.hypot(o.x-x,o.y-y);if(q<d){d=q;b=o}}return b};
const SAGA_FIND={
  who(t,e,n=0){for(const id of e.p||[]){const p=Folk.byId.get(id);if(p&&!p.dead&&(!t||p.tribe===t.id||n))return p}return null},
  ship(t,e){return Sea.ships.find(s=>!s.dead&&(!t||s.tribe===t.id)&&e.text.includes('The '+s.name+' '))||Sea.ships.find(s=>!s.dead&&(!t||s.tribe===t.id)&&e.text.includes(' '+s.name))||null},
  kind(t,k){const L=t?Settle.of(t).filter(b=>k.test(b.kind+' '+(b.skin||''))):[];return L.sort((a,b)=>(b.built||0)-(a.built||0)||b.id-a.id)[0]||null},
  slaver(t,e){const S=Slavers.list.find(S=>e.text.includes(S.name));return S?Slavers.man(S):null},
  siege(t,e){return Siege.list.find(S=>t&&(S.a===t.id||S.d===t.id))||null},
  /* a building is looked at in its middle, not at its foot */
  mid(b){if(!b)return null;const[x,y]=Settle.centre(b);return{x,y}},
};
const SAGA_AT={
  no_sale:SAGA_FIND.slaver,for_bread:SAGA_FIND.slaver,bought_back:SAGA_FIND.slaver,hounds:SAGA_FIND.slaver,came_home:SAGA_FIND.who,
  nobles:(t,e)=>SAGA_FIND.mid(SAGA_FIND.kind(t,/noble_house/))||SAGA_FIND.who(t,e),caravan:SAGA_FIND.who,royal_guard:t=>Royals.pair(t)[0],
  palace_begun:t=>SAGA_FIND.mid(t.nob&&Settle.byId.get(t.nob.pj)),palace_begun_e:t=>SAGA_FIND.mid(EastCourt.site(t)),palace_gold:t=>SAGA_FIND.mid(Royals.palace(t)),palace:t=>SAGA_FIND.mid(Royals.palace(t)),palace_grand:t=>SAGA_FIND.mid(Royals.palace(t)),
  royal_wedding:(t,e)=>{for(const p of Folk.list)if(p.marriedFrom&&!p.dead&&e.text.includes(p.name))return p;return null},
  keel:t=>t.yard&&t.yard.x!=null?t.yard:null,voyage_first:SAGA_FIND.ship,voyage_home:SAGA_FIND.ship,wreck:SAGA_FIND.ship,pirates:(t,e)=>near2(Sea.ships.filter(s=>s.tribe===t.id&&s.st!=='moored'),t.camp.x,t.camp.y),
  lighthouse:t=>SAGA_FIND.mid(SAGA_FIND.kind(t,/lighthouse|light/)),shipyard:t=>SAGA_FIND.mid(SAGA_FIND.kind(t,/shipyard/)),naval_yard:t=>SAGA_FIND.mid(SAGA_FIND.kind(t,/naval_yard/)),
  ship:SAGA_FIND.ship,land:SAGA_FIND.ship,kraken:()=>Sea.ships.find(s=>s.st==='kraken')||null,blockade:(t,e)=>{const o=Folk.tribes.get(e.t[1]);return near2(Sea.ships.filter(s=>s.tribe===t.id&&Sea.K(s).use==='war'&&s.st!=='moored'),o?o.camp.x:t.camp.x,o?o.camp.y:t.camp.y)},
  landing:(t,e)=>{const o=Folk.tribes.get(e.t[1])||t;return near2(Folk.list.filter(p=>p.tribe===t.id&&p.war&&!p.dead),o.camp.x,o.camp.y)},
  march:SAGA_FIND.who,war_camp:t=>{const B=War.battles.find(B=>B.att===t.id&&B.wc&&B.wc.x!=null);return B?B.wc:null},hero:SAGA_FIND.who,raid:SAGA_FIND.who,town_rises:(t,e)=>SAGA_FIND.who(t,e,1),
  siege_engine:(t,e)=>{const S=SAGA_FIND.siege(t,e);return S&&S.eng.filter(q=>q.st!=='lost').sort((a,b)=>b.prog-a.prog)[0]||S},
  breach:(t,e)=>{const S=SAGA_FIND.siege(t,e),d=S&&Folk.tribes.get(S.d),g=d&&Siege.breach(d);return g||S},
  fort:(t,e)=>Strategic.list.find(s=>e.text.includes(s.name)&&s.by===t.id)||null,outlaws:(t,e)=>Outlaws.list.slice().sort((a,b)=>b.id-a.id).find(b=>b.x!=null)||null,
  wonder:t=>SAGA_FIND.mid(SAGA_FIND.kind(t,/wonder|great_temple|pyramid|cathedral/)),holy:t=>t.holy||null,farming:t=>Settle.of(t).find(b=>b.kind==='field')||null,town:null,tower:()=>null,
};
for(const k in TITANS)for(const s of['_come','_slain'])SAGA_AT[k+s]=()=>Titans.live().filter(T=>T.k===k).pop()||null;
for(const k of['burning','worship','tribute','defy','dragon_seen','riddle'])if(k==='dragon_seen')SAGA_AT[k]=()=>Titans.live().find(T=>T.k==='dragon')||null;

/* ---------- through the chronicle ---------- */
Saga.rules.push(
  [/No one there would buy\.$/,'no_sale'],[/the slave master, for bread\.$/,'for_bread'],[/^The people of .+ bought .+ back from /,'bought_back'],[/run down by his hounds\.$/,'hounds'],[/, the slave master, is dead/,'slaver_dead'],[/, who had been carried off, came home to /,'came_home'],
  [/began to live apart as a noble house|is counted among the nobles of /,'nobles'],[/ set out with a caravan to /,'caravan'],[/^Two guards walk beside the /,'royal_guard'],[/ ordered a (great palace with (domes|golden roofs)|palace) to be built/,e=>{const t=e.t&&Folk.tribes.get(e.t[0]);return t&&EastCourt.site(t)?'palace_begun_e':'palace_begun'}],
  [/^The great palace of .+ was finished\./,e=>{const t=e.t&&Folk.tribes.get(e.t[0]),b=t&&Royals.palace(t);return b&&b.skin==='palace_han_great'?'palace_gold':'palace_grand'}],[/^The palace of .+ was finished\./,'palace'],[/, and the two peoples became allies\.$/,'royal_wedding'],[/^Civil war among the /,'civil_war'],
  [/^The keel of .+ was laid on the shore of /,'keel','sea'],[/ to see what lies beyond the known waters\.$/,'voyage_first'],[/ new waters on its chart/,'voyage_home'],[/^The first trade over the sea in the world/,'sea_trade'],[/ burned for the first time, and the ships at sea saw it\.$/,'lighthouse'],
  [/^The .+ was .+\. \d+ drowned/,'wreck'],[/^Ships of the .+ No sail goes out, and none comes in\.$/,'blockade'],[/ waded ashore at /,'landing'],[/^Pirates rowed out from the shore/,'pirates'],
  [/ led \d+ warriors of the .+ against /,e=>+(e.text.match(/ led (\d+) warriors/)||[0,0])[1]>=10?'march':''],[/^The camp before .+ stands: /,'war_camp'],[/^They began to call .+ battles won/,'hero'],[/^Those who came after called it /,'great_war'],
  [/^Before .+ the .+ finished (a|an) /,'siege_engine'],[/: there is a breach in it\.$/,'breach'],[/ came over the land of the .+: they /,'raid'],[/ people began to meet at night at the house of /,'resistance'],[/ rose against the .+ under .+ with whatever they had to hand/,'town_rises'],
  [/^The rising of .+ drove out the /,'town_free'],[/^The rising of .+ was put down\./,'rising_crushed'],[/ became one with the realm of the /,'annexed'],[/ built their first fort, at /,'fort'],[/ broke a sworn treaty; their word/,'oath_broken'],
  [/, is in the woods with \d+ outlaws\.$/,'outlaws'],[/ had grown into a city: /,'city'],[/ had heard them: their prayer .+ was answered/,'prayer_heard'],[/^No answer came to the prayer of the /,'prayer_silent']);

/* ---------- from where it happens ---------- */
/* the slave masters */
{const C=Slavers.come;Slavers.come=function(){const S=C.apply(this,arguments);if(S)Saga.cue(Saga.told.slaver_first?'slaver':'slaver_first',{who:S.name+', the slave master',on:()=>Slavers.man(S)});return S};
 const T=Slavers.take;Slavers.take=function(S,q,how){const t=Folk.tribes.get(q.tribe),nm=q.name,r=T.apply(this,arguments);if(how==='taken')Saga.cue('taken',{who:nm+(t?' of the '+t.name:', who had no people'),on:()=>Slavers.man(S),t:t?t.id:0});return r};
 const D=Slavers.deal;Slavers.deal=function(S,p,t,L){const n=this.stats.sold,r=D.apply(this,arguments);if(this.stats.sold>n)Saga.cue(Saga.told.sold_first?'sold':'sold_first',{who:S.name+' at '+t.camp.name+', among the '+t.name,on:()=>Slavers.man(S),t:t.id});return r};
 const H=Slavers.clash;Slavers.clash=function(S,p,L,near){const n=this.stats.saved,q=L[0],t=S.hunt&&Folk.tribes.get(S.hunt.t),r=H.apply(this,arguments);if(this.stats.saved>n)Saga.cue('chain_opened',{who:(t?'The '+t.name:near[0].name)+' and '+(this.stats.saved-n)+' who were on the chain',on:()=>q&&!q.dead?q:near[0],t:t?t.id:0});return r};
 const B=Slavers.bolt;Slavers.bolt=function(S){const r=B.apply(this,arguments);if(r&&S.esc){const E=S.esc,q=()=>E.L.map(i=>Folk.byId.get(i)).find(p=>p&&!p.dead&&(!p.chain||p.chain.run))||this.man(S);Saga.cue(E.all?'chain_revolt':'runaway',{who:'The chain of '+S.name,on:q,live:()=>S.esc===E,fin:()=>S.esc!==E})}return r}}
/* rulers. A death in the high seat, and who sits there next */
Saga.crown=t=>!!t&&(!!t.roy||/^(kingdom|empire|duchy|military|theocracy)$/.test((t.gov||{}).type||'')||(t.era||1)>=3)&&t.members.size>=24;
{const D=Folk.die;Folk.die=function(p,cause){const t=p&&!p.dead&&p.tribe&&Folk.tribes.get(p.tribe),was=t&&t.chief===p.id&&Saga.crown(t),nm=p&&p.name,x=p&&p.x,y=p&&p.y;const r=D.apply(this,arguments);
   if(was&&p.dead&&Folk.tribes.has(t.id)){Saga.cue('king_dead',{who:nm+' of the '+t.name,x,y,t:t.id});const n=Folk.byId.get(t.chief);if(n&&!n.dead)Saga.cue('crown_passes',{who:n.name+' of the '+t.name,on:()=>n.dead?null:n,x:n.x,y:n.y,t:t.id})}return r}}
/* the sea */
DV.on('shipLaunched',(t,s)=>{const o={who:'The '+s.name+' of the '+t.name,on:()=>s.dead?null:s,x:s.x,y:s.y,t:t.id};if(!Saga.told.boat_first)Saga.cue('boat_first',o);if(Sea.K(s).use==='war')Saga.cue('warship',o)});
{const F=Settle.finish;Settle.finish=function(b){const r=F.apply(this,arguments);if(b&&(b.kind==='shipyard'||b.kind==='naval_yard')&&!b.gone){const t=Folk.tribes.get(b.tribe),m=SAGA_FIND.mid(b);if(t)Saga.cue(b.kind,{who:t.camp.name+' of the '+t.name,x:m.x,y:m.y,t:t.id})}return r};
 const O=Navy.open;Navy.open=function(){const B=O.apply(this,arguments);if(B)Saga.cue('sea_battle',{who:'The '+B.A.name+' and the '+B.D.name+', '+B.name,on:()=>B,live:()=>!B.over,fin:()=>!!B.over});return B};
 DV.on('seaBattle',R=>{if(R.win&&R.A.sunk+R.D.sunk+R.A.taken+R.D.taken>0){const X=R[R.win];Saga.cue('sea_won',{who:'The '+X.name+' under '+X.an+', '+R.name,x:R.x,y:R.y,t:X.t})}})}
/* battles: how many must meet before it is called great (what this world has seen counts) */
Saga.great=n=>n>=24||n>=Math.max(12,(Saga.bigB||0)*.6);
Saga.fight=function(B,n){if(B.sagaB||!this.great(n))return;const a=Folk.tribes.get(B.att),d=Folk.tribes.get(B.field?B.field.by:B.def);if(!a||!d)return;B.sagaB=1;this.bigB=Math.max(this.bigB||0,n);
  const bt=()=>B.bt,mid=()=>{const b=bt();if(b){const L=b.blocks.filter(q=>q.n>0&&q.st!=='gone');if(L.length){let x=0,y=0,m=0;for(const q of L){x+=q.x*q.n;y+=q.y*q.n;m+=q.n}return{x:x/m,y:y/m}}return b}const F=B.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead);if(F.length)return{x:F.reduce((s,p)=>s+p.x,0)/F.length,y:F.reduce((s,p)=>s+p.y,0)/F.length};return B.x!=null?B:null};
  this.cue('battle_great',{who:'The '+a.name+' against the '+d.name,on:mid,from:()=>{const b=bt(),q=b&&b.blocks.find(q=>q.s==='A'&&q.n>0);return q||null},live:()=>War.battles.includes(B)&&!(B.bt&&B.bt.over),wait:()=>War.battles.includes(B)&&!B.bt&&/^(road|camp|march)$/.test(B.phase),fin:()=>!War.battles.includes(B)||!!(B.bt&&B.bt.over),t:a.id})};
{const G=Battle.begin;Battle.begin=function(B){const r=G.apply(this,arguments);if(B.bt)Saga.fight(B,B.bt.A.n0+B.bt.D.n0);return r};
 const R0=Battle.record;Battle.record=function(bt){const was=bt.rec,R=R0.apply(this,arguments);if(was||!R)return R;const n=R.A.n+R.D.n,dead=R.A.dead+R.D.dead,L=R.win==='A'?R.D:R.A,X=R.win==='A'?R.A:R.D;
   if(Saga.great(n)&&dead>=2||dead>=6){Saga.bigB=Math.max(Saga.bigB||0,n);const o={x:R.x,y:R.y,t:X.t};if(L.fell&&L.lead&&Saga.fresh('captain_fell'))Saga.cue('captain_fell',{...o,who:L.lead+' of the '+L.name});else Saga.cue('battle_won',{...o,who:'The '+X.name+' held the field against the '+L.name+'. '+dead+' fell'})}return R};
 /* sieges */
 const O=Siege.open;Siege.open=function(B,t,d,c){const S=O.apply(this,arguments);if(S)Saga.cue('siege',{who:'The '+t.name+' before '+d.camp.name,x:S.x,y:S.y,from:()=>S.c,fin:()=>true,t:t.id});return S};
 const T=Siege.storm;Siege.storm=function(B,S){const was=S.mode,r=T.apply(this,arguments);if(was!=='storm'&&S.mode==='storm')Saga.cue('storm_wall',{who:'The '+S.an+' at the wall of '+S.town,x:S.x,y:S.y,on:()=>{const F=B.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead);return F.length?near2(F,S.x,S.y):null},from:()=>S.c,live:()=>!S.end&&S.mode==='storm',fin:()=>!!S.end||S.mode!=='storm'});return r};
 const L0=Siege.lift;Siege.lift=function(B,S,t,d){const r=L0.apply(this,arguments);if(d&&Folk.tribes.has(d.id))Saga.cue('siege_lifted',{who:d.camp.name+' of the '+d.name,x:d.camp.x,y:d.camp.y,t:d.id});return r};
 const A=Siege.fall;Siege.fall=function(B,w,t,d,how){const S=B.sg,n=d.members.size,x=d.camp.x,y=d.camp.y,nm=d.camp.name,g=Fort.ring(d)?Fort.gate(d):null,r=A.apply(this,arguments);if(S||n>=20)Saga.cue(how==='hunger'?'starved_out':'town_falls',{who:nm+', taken by the '+t.name,x,y,from:()=>g?{x:g.ox,y:g.oy}:null,t:d.id});return r}}
/* A battle out of sight is reckoned in one moment (War.near, Command.near). So that a great one can be seen, the view must be there
   before the first blow: a host about to go at a town waits a few hours for it (once), and where two hosts come near each other
   on the road the time is slowed until the view has come. */
Saga.sees=function(){return!this.still()&&speed>0&&typeof SagaView!=='undefined'&&(Settings.v.saga!=='none')&&SagaView.wants({k:'battle_great',p:5,x:1,y:1})&&SagaView.idle>1.2};
{const S0=Command.storm;Command.storm=function(B,F,L,t,d){if(!B.sagaB&&!this.near(B)&&!War.near(t)&&!War.near(d)&&!Siege.can(B,F.length,d)&&Saga.sees()){const n=F.length+Math.min(F.length*2,Folk.member(d,p=>War.able(p,d)).length);Saga.fight(B,n);if(B.sagaB&&SagaView.slow()){B.until=W.time+DAY*.25;return}}return S0.apply(this,arguments)};
 const T0=Command.tick;Command.tick=function(){const r=T0.apply(this,arguments);if(W.time-(Saga.scT||0)<.8&&W.time>=(Saga.scT||0))return r;Saga.scT=W.time;for(const B of War.battles){if(B.phase!=='road'||B.sagaB||B.obj.k!=='meet'&&B.obj.k!=='relief')continue;const X=B.obj.k==='meet'?this.get(B.obj.b):this.besieger(B.obj.t);if(!X||X.x==null||X.sagaB||X.phase==='fight'||Math.hypot(X.x-B.x,X.y-B.y)>15||!Saga.sees())continue;Saga.fight(X,this.men(B).length+this.men(X).length);if(X.sagaB){B.sagaB=1;SagaView.slow()}}return r}}

/* ---------- a world from before these lines: what it already has seen is not told as the first of its kind ---------- */
Saga.adopt2=function(){if(this.adv>=2)return;this.adv=2;const T=[...Folk.tribes.values()],H=History.log.map(e=>e.text).concat(Chronicle.list.map(e=>e.text)),has=r=>H.some(s=>r.test(s)),B=k=>Settle.list.some(b=>b.done&&k.test(b.kind+' '+(b.skin||''))),is=(k,v)=>{if(v&&!this.told[k])this.mark(k,Math.min(W.time,0))};
  is('slaver_first',Slavers.stats.came>0||Slavers.list.length);is('sold_first',Slavers.first||Slavers.stats.sold>0);is('nobles',T.some(t=>t.nob&&t.nob.F.length));is('caravan',has(/ set out with a caravan to /));is('royal_guard',T.some(t=>t.roy&&t.roy.told));
  is('boat_first',Sea.ships.length||T.some(t=>t.shipsBuilt));is('keel',Sea.ships.length||T.some(t=>t.shipsBuilt));is('voyage_first',has(/beyond the known waters|sailed to an unknown land/));is('sea_trade',has(/first trade over the sea/));is('shipyard',B(/shipyard/));is('warship',Sea.ships.some(s=>Sea.K(s).use==='war')||has(/first warship in the world/));
  is('fort',has(/built their first fort/));is('city',T.some(t=>t.urb&&(t.urb.top||0)>=6)||has(/grown into a city/));for(const R of Battle.past)this.bigB=Math.max(this.bigB||0,R.A.n+R.D.n)};
{const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);Saga.adopt2();return r};const P=SaveGame.pack;SaveGame.pack=function(){Saga.adv=2;return P.apply(this,arguments)}}
