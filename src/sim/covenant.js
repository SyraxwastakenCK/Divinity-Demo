/* ---- src/sim/covenant.js ---- */
'use strict';
/* ===== Phase 4.4, deeper: prayers, learned commandments, the Unseen's own people, the seer, schisms, and the word
   that travels between peoples. Built on influence.js (attribution, experiences, perception). =====
   PRAYERS. A people that knows the hidden power prays to it when it is in need (sick, starving, at war, struck by a
   drought, a flood, a hard winter...). The prayer is open for two days, and the panel shows it.
     - Answered by the god: a gift near them while the prayer is open. It weighs double, they know whose hand it was
       (they were waiting for it), the healed become its own, and the bond deepens.
     - Answered by the world: the need ends by itself (the rains come back, the sickness passes). They credit the
       Unseen anyway: a gift it never gave.
     - Unanswered: the need goes on and no answer comes. Silence counts: a god that does not answer comes to be seen
       as distant, and devotion falls.
     - A people that fears the god prays to be spared. If no blow falls while the prayer is open, they believe their
       offerings were heard: the fear eases, and they learn that offerings please it.
   COMMANDMENTS (learned, not given). Each people remembers what it did in the days before each gift and blow it put
   down to the Unseen (going to war, making peace, keeping rites, founding a new village). When the same deed keeps
   coming before blows (or gifts), it becomes a law of their faith, with real effect:
       war angers it      their wish to start wars falls to a third (War.motive)
       war pleases it     they fight more boldly (War.power), and seek war more readily
       peace pleases it   their wish to start wars halves, relations with neighbours warm
       rites please it    they keep its rites twice as often (and give more for them)
       rites anger it     they stop its rites altogether (a people that fears the god learns instead that it
                          did not give enough, and its offerings grow, up to three times)
       founding angers it no band leaves to found a new village (Folk.split) while they hold it
   A law is dropped when the god keeps acting against it. The god can, in effect, teach each people a morality, or a
   superstition, by the patterns of what it does; and the peoples may learn the wrong lesson.
   THE RULER'S FATE. Gifts and blows during one ruler's reign add up: a ruler on whose reign the Unseen smiles is
   blessed (the common folk and the priests rally), one under whom it keeps striking is cursed (they turn away,
   and the factions of statecraft.js may rise against the ruler).
   THE UNSEEN'S OWN. Those it healed, or whose prayers it answered, are its own (p.vow). The more of them, the sooner
   their people sees its hand. When there are enough, one of them becomes its SEER: the seer speaks for the Unseen,
   reads its deeds aloud, learns its commandments from a single sign, leads the prayers, and wins others to it. If
   the Unseen's own grow many while their people keep to other gods, they may leave in a SCHISM, led by the seer,
   to found a people of their own with the Unseen as its chief god.
   THE WORD SPREADS. Daughter peoples carry their mother's view of the god, its places and laws. Traders and refugees
   tell what they have seen: a people that has never met the god may hear of it. And a people the god keeps
   striking comes to resent a neighbour it plainly favours. */
const COV_LAWS={
  war_angers:{text:'The hidden power strikes those who go to war.',deed:'war',kind:'harm'},
  war_pleases:{text:'The hidden power stands with them in war.',deed:'war',kind:'help'},
  peace_pleases:{text:'The hidden power rewards those who make peace.',deed:'peace',kind:'help'},
  peace_angers:{text:'The hidden power despises those who make peace.',deed:'peace',kind:'harm'},
  rite_pleases:{text:'The hidden power rewards those who keep its rites.',deed:'rite',kind:'help'},
  rite_angers:{text:'The rites anger the hidden power; it must be left in silence.',deed:'rite',kind:'harm'},
  expand_angers:{text:'The hidden power strikes those who leave to found new villages.',deed:'expand',kind:'harm'},
  expand_pleases:{text:'The hidden power blesses those who go out to found new villages.',deed:'expand',kind:'help'},
};
const COV_ASK={sickness:'to heal their sick',famine:'for food',war:'for victory over their enemies',rain:'for rain',water:'for the waters to go down',ground:'for the shaking to stop',cold:'for warmth',heat:'for the heat to break',locusts:'to drive off the locusts',fire:'for the fire to go out',mercy:'to be spared'};
const Covenant={
  DEED_SPAN:DAY*1.5,
  P(t){return Influence.of(t)},
  /* ---------- deeds: what a people did lately ---------- */
  deed(t,k){if(!t)return;const L=t.deeds||(t.deeds=[]);L.push({k,at:W.time});while(L.length>24||L.length&&W.time-L[0].at>DAY*4)L.shift()},
  /* what they did in the days BEFORE the god's deed (not what they did in answer to it) */
  recentDeeds(t,before){const b=before!=null?before:W.time;return[...new Set((t.deeds||[]).filter(d=>d.at<b&&b-d.at<=this.DEED_SPAN).map(d=>d.k))]},
  /* ---------- the Unseen's own ---------- */
  devotees(t){return Folk.member(t,p=>!p.dead&&p.vow&&p.age>=12)},
  share(t){const a=Folk.member(t,p=>!p.dead&&p.age>=12).length;return a?this.devotees(t).length/a:0},
  vow(p,why){if(!p||p.dead||p.vow)return false;p.vow=W.time;Folk.note(p,why||'Gave their heart to the hidden power');return true},
  /* how much sooner a people sees the Unseen's hand: its own among them, a prayer it is waiting on */
  bonus(t,R,kind){let b=Math.min(.3,this.share(t)*.6);const P=t.percept;if(P&&P.seer)b+=.08;return b},
  /* ---------- prayers ---------- */
  prayed(t,R){const pr=t.percept&&t.percept.prayer;return!!(pr&&pr.k!=='mercy'&&W.time<=pr.until&&R&&R.x!=null&&Math.hypot(R.x-t.camp.x,R.y-t.camp.y)<=18+(R.r||0))},
  needKind(t){if(typeof Plague!=='undefined'&&Plague.in(t))return'sickness';if(typeof WorldEvents!=='undefined'){if(WorldEvents.live('famine').some(e=>e.peoples[0]===t.id))return'famine';
      const E=WorldEvents.list.filter(e=>e.cat==='natural'&&!e.done&&e.peoples.includes(t.id)).pop();
      if(E)return{drought:'rain',heatwave:'heat',flood:'water',storm:'water',quake:'ground',rumble:'ground',eruption:'ground',winter:'cold',fire:'fire',locusts:'locusts'}[E.type]||null;
      if(WorldEvents.list.some(e=>e.type==='locusts'&&!e.done&&Math.hypot(e.x-t.camp.x,e.y-t.camp.y)<20))return'locusts'}
    if(typeof War!=='undefined'&&War.of(t).length)return'war';
    const ppl=Folk.member(t,p=>!p.dead);if(ppl.length&&ppl.filter(p=>p.hp<.6||p.sick).length>ppl.length*.15)return'sickness';return null},
  pray(t,P,k){const n=Influence.name(t),seer=P.seer&&Folk.byId.get(P.seer);P.prayer={k,ask:COV_ASK[k],at:W.time,until:W.time+DAY*2,by:seer&&!seer.dead?seer.name:''};
    Rites.start(t,'offering',{subj:'praying '+COV_ASK[k],god:n,mode:'vigil',dur:DAY*.1,quiet:1});
    Folk.event(t,(seer&&!seer.dead?'Led by the seer '+seer.name+', the ':'The ')+t.name+' prayed to '+n+' '+COV_ASK[k]+'.','faith');
    if(typeof HUD!=='undefined'&&HUD.toast)HUD.toast('A prayer','The '+t.name+' pray to you '+COV_ASK[k]+'.',{icon:'Divine Powers',cls:'sky'})},
  /* a deed of the god, read by this people as the Unseen's: does it answer their prayer? */
  answer(t,P,e,R){const pr=P.prayer;if(!pr||e.kind!=='help'||W.time>pr.until)return;if(R&&R.x!=null&&Math.hypot(R.x-t.camp.x,R.y-t.camp.y)>18+(R.r||0))return;
    P.prayer=null;P.answered=(P.answered||0)+1;const F=Faith.of(t);F.dev=Math.min(1,F.dev+.1);e.w*=2;e.answered=pr.k;
    /* those it healed become its own */
    let n=0;if(R)for(const k of R.entities||[]){const[ty,id]=k.split(':');if(ty!=='person')continue;const p=Folk.byId.get(+id);if(p&&p.tribe===t.id&&this.vow(p,'Was healed by the hidden power when the people prayed'))n++}
    const s='The '+t.name+' cried that '+Influence.name(t)+' had heard them: their prayer '+pr.ask+' was answered'+(n?', and '+n+' who were saved gave it their hearts':'')+'.';Folk.event(t,s,'faith');if(R)Divine.note(R,s,true);
    if(typeof WorldEvents!=='undefined')WorldEvents.add('miracle_seen',{name:'A prayer answered among the '+t.name,x:t.camp.x,y:t.camp.y,r:5,sev:2,tribes:[t.id],force:1,cool:0,cause:s})},
  prayers(t,P){const pr=P.prayer,k=this.needKind(t),n=Influence.name(t),F=Faith.of(t);
    if(pr){if(W.time<pr.until){
        /* the need is gone before the prayer runs out: the world answered, they credit the god */
        if(pr.k!=='mercy'&&k!==pr.k&&W.time-pr.at>DAY*.25){P.prayer=null;P.answered=(P.answered||0)+1;F.dev=Math.min(1,F.dev+.06);
          Folk.event(t,'The '+t.name+' believed '+n+' had answered their prayer '+pr.ask+', though nothing was seen.','faith');Influence.experience(t,{kind:'help',w:.8,need:pr.k,at:W.time,what:'an answered prayer',x:null,y:null,mis:1},null)}
        return}
      P.prayer=null;
      if(pr.k==='mercy'){/* no blow fell while they prayed: their offerings were heard */const last=P.ex.filter(e=>e.kind==='harm'&&e.at>=pr.at).length;
        if(!last){P.bad*=.85;this.learn(t,P,{kind:'help',w:1.2},['rite']);Folk.event(t,'No blow fell while the '+t.name+' prayed to be spared: they believed their offerings had calmed '+n+'.','faith')}return}
      if(k===pr.k){P.silence=(P.silence||0)+1;F.dev=Math.max(0,F.dev-.04);Folk.event(t,'No answer came to the prayer of the '+t.name+' '+pr.ask+'. Some began to say '+n+' does not hear them.','faith');Influence.relabel(t,P,P.label)}
      return}
    if(!k||P.label==='unknown'||P.known<.25||t.members.size<5||W.time-(P.prayT||-1e9)<DAY*1.5)return;
    const L=P.label,ch=L==='hostile'?.5:L==='distant'?.35:.6;if(Math.random()>ch*(P.seer?1.4:1))return;P.prayT=W.time;
    this.pray(t,P,L==='hostile'&&k!=='sickness'&&k!=='famine'?'mercy':k)},
  /* ---------- commandments: what they learn from the god's patterns ---------- */
  learn(t,P,e,deeds){if(e.kind!=='help'&&e.kind!=='harm')return;const A=P.assoc||(P.assoc={});const seer=P.seer&&Folk.byId.get(P.seer)&&!Folk.byId.get(P.seer).dead;
    for(const k of deeds){const a=A[k]||(A[k]={help:0,harm:0,n:0});a[e.kind]+=e.w;a.n++;
      const need=seer?1.6:2.5,nmin=seer?1:2;
      for(const id of[k+'_pleases',k+'_angers']){const L=COV_LAWS[id];if(!L)continue;const has=(P.laws||[]).find(x=>x.id===id),pro=a[L.kind],con=a[L.kind==='help'?'harm':'help'];
        /* a feared god that strikes after their offerings: not 'the rites anger it' but 'we did not give enough' */
        if(id==='rite_angers'&&P.label==='hostile'&&!has&&a.n>=nmin&&pro>=need&&pro>con*2.5){a.harm=0;a.n=0;const old=P.appease||1;P.appease=Math.min(3,old*1.35);
          Folk.event(t,'The blows went on in spite of their offerings, so the '+t.name+' resolved to give '+Influence.name(t)+' more.','faith');continue}
        if(!has&&a.n>=nmin&&pro>=need&&pro>con*2.5){(P.laws||(P.laws=[])).push({id,at:W.time,when:Folk.when(),by:seer?Folk.byId.get(P.seer).name:''});
          const opp=P.laws.find(x=>x.id===(L.kind==='help'?k+'_angers':k+'_pleases'));if(opp)P.laws=P.laws.filter(x=>x!==opp);
          Folk.event(t,(seer?'The seer '+Folk.byId.get(P.seer).name+' proclaimed a law to the ':'The ')+t.name+(seer?'':' came to believe')+': "'+L.text.replace('The hidden power',Influence.name(t))+'"','faith')}
        else if(has&&con>=pro){P.laws=P.laws.filter(x=>x!==has);Folk.event(t,'The '+t.name+' no longer believe that '+L.text.replace('The hidden power',Influence.name(t)).replace(/\.$/,'')+': it has not been so.','faith')}}}},
  has(t,id){const P=t&&t.percept;return!!(P&&P.laws&&P.laws.some(x=>x.id===id))},
  warMul(t){return this.has(t,'war_angers')?.35:this.has(t,'peace_pleases')?.5:this.has(t,'war_pleases')?1.25:1},
  riteMul(t){return this.has(t,'rite_angers')?0:this.has(t,'rite_pleases')?2:1},
  /* ---------- the ruler's fate ---------- */
  reign(t,P,e){const ch=t.chief;if(!ch)return;const R=P.reign&&P.reign.id===ch?P.reign:(P.reign={id:ch,good:0,bad:0,fate:''});R[e.kind==='help'?'good':'bad']+=e.w;
    const p=Folk.byId.get(ch),T=p&&typeof Polity!=='undefined'?'the '+Polity.title(t,p)+' '+p.name:'their ruler',S=typeof Statecraft!=='undefined'?Statecraft:null;if(!S)return;
    if(R.fate!=='blessed'&&R.good>=2.5&&R.good>R.bad*2){R.fate='blessed';S.mem(t,'commons',8);S.mem(t,'priests',8);Folk.event(t,'The '+t.name+' hold that '+Influence.name(t)+' blesses the reign of '+T+'.','politics')}
    else if(R.fate!=='cursed'&&R.bad>=2.5&&R.bad>R.good*2){R.fate='cursed';S.mem(t,'commons',-12);S.mem(t,'priests',-8);Folk.event(t,'The '+t.name+' say the reign of '+T+' is cursed: '+Influence.name(t)+' has struck them again and again since '+(p&&p.sex==='F'?'she':'he')+' took the seat.','politics')}},
  /* ---------- the seer and the schism ---------- */
  seer(t,P){const cur=P.seer&&Folk.byId.get(P.seer);if(cur&&!cur.dead&&cur.tribe===t.id)return cur;if(P.seer){P.seer=0;Folk.event(t,'The seer of '+Influence.name(t)+' among the '+t.name+' is gone.','faith')}
    const D=this.devotees(t).filter(p=>p.age>=18&&p.age<65&&p.id!==t.chief);if(D.length<3||P.known<.4||P.label==='unknown')return null;const s=D.sort((a,b)=>b.trait.lead-a.trait.lead)[0];P.seer=s.id;P.seerAt=W.time;s.seer=1;
    Folk.note(s,'Began to speak for the hidden power');Folk.event(t,s.name+', one of those '+Influence.name(t)+' had touched, began to speak for it among the '+t.name+': the first seer of the hidden power.','faith');return s},
  /* the seer wins others to the Unseen, or preaches appeasement */
  preach(t,P,s){if(P.label==='benevolent'||P.label==='protective'){const L=Folk.member(t,p=>!p.dead&&!p.vow&&p.age>=14).sort(()=>Math.random()-.5).slice(0,Math.random()<.5?1:2);for(const p of L)this.vow(p,'Was won to the hidden power by the seer '+s.name)}
    else if(P.label==='hostile'&&Math.random()<.5)Influence.rite(t,P,'offering')},
  schism(t,P,s){const D=this.devotees(t),adults=Folk.member(t,p=>!p.dead&&p.age>=12).length,cg=Faith.chief(t);if(!s||D.length<8||D.length<adults*.3||t.members.size<24||cg&&cg.dom==='unseen'||t.moving)return null;
    if(W.time-(t.splitAt||-1e9)<YEAR||W.time-(P.seerAt||W.time)<YEAR*.75||Math.random()>.08)return null;   /* only a seer who has spoken for a long while can lead them away */
    const going=new Set();const add=p=>{if(!p||p.dead||going.has(p.id)||p.id===t.chief)return;going.add(p.id);for(const k of p.kids||[]){const c=Folk.byId.get(k);if(c&&c.age<14&&!c.dead)going.add(c.id)}};
    add(s);for(const p of D){add(p);add(Folk.byId.get(p.partner))}if(going.size<6)return null;
    const site=Folk.newLand(t)||Folk.bestSite(t.camp.x,t.camp.y,12,30,t);if(!site)return null;t.splitAt=W.time;const movers=[...going].map(id=>Folk.byId.get(id)).filter(Boolean);
    const nt=Folk.spawnTribe(site.x,site.y,0,t,movers);if(!nt)return null;nt.store=t.store*movers.length/t.members.size;t.store-=nt.store;nt.chief=s.id;nt.rulers=[{id:s.id,name:s.name,clan:s.clan,from:W.time,to:0}];
    nt.culture=Object.assign({},t.culture);for(const p of movers){Folk.done(p);Folk.dress(p,nt);Folk.note(p,'Left the '+t.name+' with the seer '+s.name+' to follow the hidden power')}
    /* their faith: the Unseen first of all */
    const F=Faith.of(nt);F.mem.unseen={why:'the power that touched them',v:10,at:W.time,when:Folk.when()};F.awe.unseen=Math.max(F.awe.unseen||0,12);const g=Faith.god(nt,'unseen')||Faith.raise(nt,'unseen');g.fav=99;F.dev=Math.min(1,Math.max(F.dev,.6));
    nt.percept=JSON.parse(JSON.stringify(P));nt.percept.seer=s.id;nt.percept.known=Math.max(.7,P.known);P.seer=0;P.known*=.8;
    if(typeof Polity!=='undefined'){(t.feud||(t.feud={}))[nt.id]=W.time;(nt.feud||(nt.feud={}))[t.id]=W.time}
    const txt='The followers of '+Influence.name(t)+' would no longer bow to the old gods of the '+t.name+': the seer '+s.name+' led '+movers.length+' of them away to found the '+nt.name+'.';Folk.event(t,txt,'faith');Folk.event(nt,txt,'faith');
    if(typeof History!=='undefined')History.add(t,txt,'faith');if(typeof WorldEvents!=='undefined')WorldEvents.add('schism',{name:'Schism of the Unseen among the '+t.name,x:t.camp.x,y:t.camp.y,r:8,sev:3,tribes:[t.id,nt.id],force:1,cool:0,instant:1,cause:txt});return nt},
  /* ---------- the word spreads ---------- */
  hear(to,from,how){if(!to||!from||to===from||!from.percept||from.percept.known<.3||from.percept.label==='unknown')return;const P=this.P(to),F=from.percept,key='h'+from.id;P.heard=P.heard||{};
    if(W.time-(P.heard[key]||-1e9)<YEAR*.5)return;P.heard[key]=W.time;const gain=Math.min(.08,F.known*.1);if(P.known<.45)P.known=Math.min(.45,P.known+gain);P.lastHeard={from:from.name,label:F.label,how,at:W.time};
    const L0=P.label;Influence.relabel(to,P,L0);
    Folk.event(to,(how==='trade'?'Traders':how==='refuge'?'Refugees':'Travellers')+' of the '+from.name+' told the '+to.name+' of a hidden power that '+{benevolent:'is kind to them',protective:'saves them in their need',hostile:'strikes them',unpredictable:'gives and strikes as it pleases',distant:'once showed itself to them'}[F.label]+'.','faith')},
  /* a people the god keeps striking resents the neighbour it plainly favours */
  envy(){const T=[...Folk.tribes.values()].filter(t=>t.percept);const fav=T.filter(t=>(t.percept.label==='protective'||t.percept.label==='benevolent')&&t.percept.good>=3);
    for(const a of fav)for(const o of T){if(o===a||Math.hypot(o.camp.x-a.camp.x,o.camp.y-a.camp.y)>70)continue;const P=o.percept;if(P.known<.2)continue;const k='e'+a.id;P.envy=P.envy||{};if(W.time-(P.envy[k]||-1e9)<YEAR)continue;
      if(P.bad>P.good&&P.bad>=1.5){P.envy[k]=W.time;if(typeof Migrate!=='undefined')Migrate.rel(o,a,-12);Folk.event(o,'The '+o.name+' resent the '+a.name+', whom '+Influence.name(o)+' favours while it strikes them.','politics')}
      else if(P.label==='benevolent'||P.label==='protective'){P.envy[k]=W.time;if(typeof Migrate!=='undefined')Migrate.rel(o,a,6);Folk.event(o,'The '+o.name+' feel a kinship with the '+a.name+': the same hidden power has been kind to both.','politics')}}},
  /* ---------- the day ---------- */
  daily(){for(const t of Folk.tribes.values()){const P=t.percept;if(!P)continue;this.prayers(t,P);const s=P.label!=='unknown'?this.seer(t,P):null;if(s){this.preach(t,P,s);this.schism(t,P,s)}}this.envy()},
};
/* ---------- the hooks ---------- */
/* each experience: their prayer, the lesson of their deeds, the ruler's reign */
{const X0=Influence.experience;Influence.experience=function(t,e,R){const P=this.of(t);if(!e.mis)Covenant.answer(t,P,e,R);
  /* those it healed are its own */
  if(e.kind==='help'&&R&&!e.mis){for(const k of R.entities||[]){const[ty,id]=k.split(':');if(ty!=='person')continue;const p=Folk.byId.get(+id);if(p&&p.tribe===t.id&&!p.dead&&Math.random()<.5+.5*(e.answered?1:0))Covenant.vow(p,'Was healed by a light from nowhere, and gave its heart to the power behind it')}}
  const r=X0.apply(this,arguments);if(e.kind!=='sign'){Covenant.learn(t,P,e,Covenant.recentDeeds(t,R&&R.start!=null?R.start:e.at-1));Covenant.reign(t,P,e)}return r}}
/* deeds */
{const D0=War.declare;War.declare=function(a,b){const n0=War.list.length,r=D0.apply(this,arguments);if(War.list.length>n0)Covenant.deed(a,'war');return r}}
{const P0=War.peace;War.peace=function(w,a,b){const r=P0.apply(this,arguments);Covenant.deed(a,'peace');Covenant.deed(b,'peace');return r}}
{const R0=Rites.start;Rites.start=function(t,kind){const r=R0.apply(this,arguments);if(r&&/^(festival|offering|thanks|omen)$/.test(kind))Covenant.deed(t,'rite');return r}}
DV.on('tribeFounded',nt=>{const t=nt.parent&&Folk.tribes.get(nt.parent);if(!t)return;Covenant.deed(t,'expand');
  /* a daughter people carries its mother's view of the god */
  if(t.percept&&!nt.percept){const P=JSON.parse(JSON.stringify(t.percept));P.known*=.8;P.prayer=null;P.seer=0;P.reign=null;P.heard={};P.envy={};nt.percept=P;if(P.label!=='unknown')Folk.event(nt,'The '+nt.name+' carried with them what the '+t.name+' believed of '+Influence.name(t)+'.','faith')}});
/* the laws act */
{const M0=War.motive;War.motive=function(a,b){const m=M0.apply(this,arguments);if(m&&a&&a.percept){const k=Covenant.warMul(a);if(k!==1)m.score=m.score>0?m.score*k:m.score/k}return m}}   /* a taboo makes a war less wanted, whatever the plan's score */
{const W0=War.power;War.power=function(t){const v=W0.apply(this,arguments);return Covenant.has(t,'war_pleases')?v*1.15:v}}
{const S0=Folk.split;Folk.split=function(t,ppl,lead,feud){if(!lead&&!feud&&Covenant.has(t,'expand_angers')&&Math.random()<.85)return;const nt=S0.apply(this,arguments);if(nt&&Covenant.has(t,'expand_pleases')){const F=Faith.of(nt);F.dev=Math.min(1,F.dev+.1)}return nt}}
/* the word travels with traders and refugees */
{const A0=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade,go=T&&T.stage==='go',to=T&&Folk.tribes.get(T.to),from=Folk.tribes.get(p.tribe);const r=A0.apply(this,arguments);try{if(go&&to&&from){Covenant.hear(to,from,'trade');Covenant.hear(from,to,'trade')}}catch(e){}return r}}
{const A0=Migrate.arrive;Migrate.arrive=function(p,t,o){const R=p.refuge,from=R&&Folk.tribes.get(R.from);const r=A0.apply(this,arguments);try{if(from&&o&&o!==from)Covenant.hear(o,from,'refuge')}catch(e){}return r}}
DV.on('simStep',sd=>{Covenant.acc=(Covenant.acc||0)+sd;if(Covenant.acc>=DAY*.25){Covenant.acc=0;if(Folk.tribes)Covenant.daily()}});

;
