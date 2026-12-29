/* ---- src/sim/creed.js ---- */
'use strict';
/* ===== Phase 4.6: Religious Interaction =====
   Built on faith.js (gods, tenets, customs, festivals, faiths), influence.js (how a people reads a deed of the god)
   and covenant.js (prayers, laws, the Unseen's own). Nothing here replaces them: it widens how each people reads
   what happens to it, and lets the faiths act on each other and on the world.

   1. READINGS BY CULTURE. A blow from the god (or from the world) is read through what a people believes:
        the Unseen        a hidden power did it (influence.js)
        their own god     their storm god, their god of the dead... is angry: they bring offerings (it costs food)
        an enemy's gods   the gods of a people they fight sent it: a grudge between the faiths (holy war, below)
        nature            a thing of nature
        a trial           a devout people, or one that loves the Unseen, holds it to be a test of its faith: devotion
                          rises instead of falling, and the blow weighs only a third on how they see the god
        the end of days   a people that believes all is foretold reads it as a sign of the end: they fast
        the ruler         the ruler has lost the favour of the gods: the common folk and the priests turn away
      The same holds for a gift: a people whose chief is of the gods takes a great gift as the gods' favour to its
      ruler. Each people keeps count of how it has read the deeds (the panel shows it).
   2. RELIGIOUS CHANGES CAUSED BY GREAT EVENTS (each with a real effect):
        a great gift      becomes a festival kept every year in that season (Faith.festivals: food, devotion)
        a ruler saved     by the hand of the god: from then on their rulers are anointed before it, and the
                          priests and common folk stand by the seat (Statecraft.op)
        a great plague    they burn their dead and keep the sick apart: the sickness spreads less among them
   3. PILGRIMAGE. A devout people sends a small band of pilgrims to a holy place: one of its own (where the god
      helped it, a healing spring), or a holy place of another people of the same faith. They walk there, pray, and
      walk home; while away they do no work. Coming home they bring devotion; at a spring they are healed; at
      another people's holy place the two peoples grow closer, the hosts receive gifts, and the pilgrims hear what
      the hosts know of the hidden power.
   4. REFORMATION. An organised faith that failed its people in hard times (devotion collapsed) is reformed: if the
      people has come to trust the hidden power, the reformers raise it to chief of the gods; otherwise another of
      their gods. The reformed faith is a new branch: the old co-religionists are now of another faith.
   5. RELIGIOUS CONFLICT.
        relations         peoples of one faith like each other (a fix: this was never counted before), peoples of
                          a closed or zealous faith dislike those of another
        holy war          a grudge between the faiths, a zealous faith, or a holy place both claim adds to the wish
                          to make war; a war fought mainly for the faith is a holy war: the beaten people takes the
                          winners' faith
        persecution       a people that fears the hidden power and has priests turns on the Unseen's own among
                          them: some recant, the rest flee to a people that honours it (and may be turned away)
        contested places  two peoples of different faiths that hold holy ground side by side come to resent each
                          other
   All of it is recorded as world events (religious), and kept in the save with the divine state. */
const CREED_FEAST={harvest:['the Feast of the Great Harvest','feast'],spring:['the Day of the Spring','water'],heal:['the Day of Healing','procession'],heal_area:['the Day of Healing','procession'],
  light:['the Night of Light','lanterns'],renewal:['the Day of Renewal','procession'],regrow:['the Greening Feast','dance'],green:['the Greening Feast','dance'],enrich:['the Feast of the Rich Earth','feast'],
  fertility:['the Feast of Children','dance'],cleanse:['the Day of Cleansing','water'],ward:['the Night of the Veil','vigil'],herds:['the Feast of the Herds','feast'],shield:['the Day of the Hand','procession']};
const CREED_READ={unseen:'the hidden power',god:'their own gods',enemy:'an enemy\'s gods',nature:'nature',trial:'a trial of their faith',doom:'the end of days',ruler:'their ruler\'s lost favour',
  blame:'the hidden power',test:'a trial of their faith',unknown:'they could not say'};
const CREED_TRAD={anointed:{name:'The anointing',text:'Their rulers are raised before the hidden power that once saved one of them; the priests and the common folk stand by the seat.'},
  burn_dead:{name:'The burning of the dead',text:'Since the great sickness they burn their dead and keep the sick apart: sickness spreads less among them.'}};
const Creed={
  of(t){if(!t)return null;return t.creed||(t.creed={reads:{},grudge:{},trad:[],feasts:[],pil:{n:0,last:-1e9,g:0,to:{}},reformT:-1e9,reforms:[],persT:-1e9,pers:0,clash:{},holy:0})},
  tally(t,how){if(!t||!how)return;const C=this.of(t);C.reads[how]=(C.reads[how]||0)+1},
  has(t,id){return!!(t&&t.creed&&t.creed.trad.some(x=>x.id===id))},
  ruler(t){const p=Folk.byId.get(t.chief);return p&&!p.dead?p:null},
  title(t,p){return typeof Polity!=='undefined'?'the '+Polity.title(t,p)+' '+p.name:p.name},
  rid(t){return t&&t.faith&&t.faith.gods.length?t.faith.rid||0:0},
  sameFaith(a,b){const x=this.rid(a);return!!x&&x===this.rid(b)},

  /* ---------- 1: how a people reads a deed, beyond the four readings of influence.js ---------- */
  reread(rd,R,d,t,c){const N=Influence.nature(d),F=Faith.of(t),P=Influence.of(t),ch=this.ruler(t);
    if(N.kind==='harm'){
      const fond=P.label==='benevolent'||P.label==='protective';
      if(rd.to==='unseen'&&fond&&F.dev>=.45&&Math.random()<.45+F.dev*.3)return{to:'trial',by:'unseen',p:rd.p};   /* it loves us: it must be testing us */
      if(rd.to==='unseen')return rd;
      if((Faith.has(t,'fate')||Faith.has(t,'end_days'))&&Math.random()<.5)return{to:'doom',p:rd.p};
      if(c.touched&&ch&&t.content!=null&&(t.content<45||Faith.has(t,'god_chief'))&&Math.random()<(t.content<35?.6:.35))return{to:'ruler',p:rd.p};
      if(F.gods.length&&F.dev>=.6&&(F.org||Faith.has(t,'fasting')||Faith.has(t,'zeal'))&&Math.random()<.45)return{to:'trial',by:'god',p:rd.p}}
    return rd},
  /* what a reading of this module brings about (influence.js 'after' handles the others) */
  after(R,d,t,c,rd){const F=Faith.of(t),P=Influence.of(t),n=Influence.name(t),cg=Faith.chief(t),ch=this.ruler(t);let text='';
    if(rd.to==='trial'){F.dev=Math.min(1,F.dev+.05);
      if(rd.by==='unseen'){const w=Influence.weigh(R,d,t,c,'harm')/3;Influence.experience(t,{kind:'harm',w,at:W.time,rid:R.id,power:d.id,x:R.x,y:R.y,what:R.name},R);text='The '+t.name+' held that '+n+', who had been good to them, was testing their faith; they did not turn from '+(Faith.god(t,'unseen')&&Faith.god(t,'unseen').sex==='F'?'her':'it')+'.'}
      else{if(cg)cg.fav=Math.min(99,(cg.fav||0)+2);text='The '+t.name+' held it to be a trial sent by '+(cg?cg.name:'their gods')+', and prayed the harder.'}}
    else if(rd.to==='doom'){F.dev=Math.min(1,F.dev+.06);t.store*=.97;text='The '+t.name+' read it as a sign of the end of days, and fasted.'}
    else if(rd.to==='ruler'&&ch){const k=Faith.has(t,'god_chief')?2:1;if(typeof Statecraft!=='undefined'){Statecraft.mem(t,'commons',-6*k);Statecraft.mem(t,'priests',-4*k)}
      text='The '+t.name+' said '+this.title(t,ch)+' had lost the favour of the gods, and that was why it fell on them.'}
    c.reading={to:rd.to,god:rd.by==='unseen'?n:cg?cg.name:'',enemy:'',text,label:P.label};
    if(text){Divine.note(R,text,true);Folk.event(t,text,'faith')}},
  /* readings that influence.js already makes, given their full weight */
  follow(R,d,t,c,rd){const N=Influence.nature(d);
    if(rd.to==='god'&&N.kind==='harm'&&c.touched){const g=rd.god;if(g&&W.time-(this.of(t).appT||-1e9)>DAY*.5&&!t.moving){this.of(t).appT=W.time;const sp=Faith.shrineOf(t,g.dom)||Faith.site(t),lost=t.store*.05;t.store-=lost;
        Rites.start(t,'offering',{x:sp[0],y:sp[1],god:g.name,subj:'to appease '+g.name,fire:1,dur:DAY*.12});Divine.note(R,'The '+t.name+' gave food to appease '+g.name+'.',true)}}
    if(rd.to==='enemy'&&rd.enemy){const C=this.of(t);C.grudge[rd.enemy.id]=Math.min(40,(C.grudge[rd.enemy.id]||0)+8+4*Influence.weigh(R,d,t,c,'harm'))}
    if(N.kind==='help'&&(rd.to==='god'||rd.to==='unseen')){const ch=this.ruler(t);if(ch&&Faith.has(t,'god_chief')&&typeof Statecraft!=='undefined'){Statecraft.mem(t,'commons',3);Statecraft.mem(t,'priests',2)}
      if(rd.to==='god'&&c.touched&&Influence.weigh(R,d,t,c,'help')>=2.2)this.commemorate(t,{power:d.id,what:R.name,rid:R.id,god:rd.god},R)}},

  /* ---------- 2: great events change the faith ---------- */
  commemorate(t,e,R){const F=Faith.of(t),C=this.of(t),k=CREED_FEAST[e.power]||['the Day of the Gift','procession'],id='mem'+(e.rid||W.time|0);
    if(F.cust.fests.length>=9||F.cust.fests.some(f=>f.name===k[0])||C.feasts.length>=4)return null;
    const g=e.god||Faith.god(t,'unseen'),f={id,name:k[0],season:seasonAt(),every:'year',time:k[1]==='lanterns'||k[1]==='vigil'?'night':'dusk',mode:k[1],god:g?g.name:Influence.name(t),dom:g?g.dom:'unseen',mem:1,why:(e.what||'the gift').toLowerCase()};
    F.cust.fests.push(f);C.feasts.push({id,name:f.name,season:f.season,mode:f.mode,god:f.god,dom:f.dom,why:f.why,at:W.time,when:Folk.when()});
    const s='The '+t.name+' will keep '+f.name+' every '+SEASON_NAMES[f.season].toLowerCase()+', in memory of '+f.why+'.';Folk.event(t,s,'faith');if(R)Divine.note(R,s,true);
    if(typeof WorldEvents!=='undefined')WE_OBS('holy_day',{name:f.name+' of the '+t.name,x:t.camp.x,y:t.camp.y,r:4,sev:1,tribes:[t.id],instant:1,cause:s});return f},
  /* great enough to be remembered every year: it came when they were in need, or it did much for them */
  great(t,e,R){if(e.need)return true;const L=R&&R.tribes&&R.tribes[t.id];if(!L)return false;let g=0;for(const k of['healed','cured','spared','conceived','born','enriched','harvest','regrown','greened','warded'])g+=(L[k]||0)*(k==='spared'?4:k==='harvest'?.2:1);return g>=Math.max(4,t.members.size*.2)},
  tradition(t,id,why){const C=this.of(t);if(this.has(t,id))return false;C.trad.push({id,why,at:W.time,when:Folk.when()});
    const s=CREED_TRAD[id].text.replace(/^Their /,'The '+t.name+'\'s ').replace(/^Since /,'Since ')+'';Folk.event(t,'A new tradition among the '+t.name+': '+CREED_TRAD[id].name.toLowerCase()+' ('+why+').','faith');
    if(typeof History!=='undefined')History.add(t,'The '+t.name+' began '+CREED_TRAD[id].name.toLowerCase()+': '+why+'.','faith');
    if(typeof WorldEvents!=='undefined')WE_OBS('tradition',{name:CREED_TRAD[id].name+' among the '+t.name,x:t.camp.x,y:t.camp.y,r:4,sev:2,tribes:[t.id],instant:1,cause:why});return true},
  /* a ruler saved from death by the god's hand (divine protection, a healing at death's door) */
  rulerSaved(p,t,R){if(!p||!t||p.id!==t.chief||!t.faith)return;const P=Influence.of(t);
    if(this.tradition(t,'anointed',this.title(t,p)+' was saved from death by '+Influence.name(t))){Faith.feel(t,'unseen',3,'the day it saved '+p.name);const F=Faith.of(t);F.dev=Math.min(1,F.dev+.08);P.known=Math.max(P.known,.4);
      if(R)Divine.note(R,'The '+t.name+' saw their ruler saved by the hidden power: from now on their rulers will be anointed before it.',true)}},
  plagueEnd(O){for(const id of O.tribes){const t=Folk.tribes.get(id);if(!t||!t.faith)continue;const d=O.dead[id]||0,n=t.members.size+d;
      if(d>=5&&d>=n*.15&&!this.has(t,'burn_dead')){const F=Faith.of(t);this.tradition(t,'burn_dead','the '+PLAGUE_KINDS[O.kind].name+' killed '+d+' of them');
        if(F.cust.burial&&F.cust.burial!=='pyre'&&F.cust.burial!=='sea'){F.cust.burial='pyre';Folk.event(t,'The dead of the '+t.name+' are now '+BURIAL.pyre+'.','faith')}}}},

  /* ---------- 3: pilgrimage ---------- */
  /* holy places a people may walk to: its own (influence.js), springs near them, and those of its co-religionists */
  holyPlaces(t){const L=[],P=t.percept;if(P)for(const q of P.places)if(q.kind==='holy')L.push({x:q.x,y:q.y,what:q.what,owner:t.id,unseen:1});
    if(typeof Miracles!=='undefined')for(const s of Miracles.springs)if(Math.hypot(s.x-t.camp.x,s.y-t.camp.y)<40&&!L.some(q=>Math.hypot(q.x-s.x,q.y-s.y)<4))L.push({x:s.x,y:s.y,what:'the healing spring',owner:0,unseen:1,spring:1});
    for(const o of Folk.tribes.values()){if(o===t||!this.sameFaith(t,o)||!o.percept)continue;for(const q of o.percept.places)if(q.kind==='holy')L.push({x:q.x,y:q.y,what:q.what+' (of the '+o.name+')',owner:o.id,unseen:1});
      const tb=Settle.of(o).find(b=>b.done&&SHELTER[b.kind]&&SHELTER[b.kind].cat==='temple');if(tb)L.push({x:tb.x,y:tb.y+1.2,what:'the '+SHELTER[tb.kind].name.toLowerCase()+' of the '+o.name,owner:o.id})}
    return L.filter(q=>{const d=Math.hypot(q.x-t.camp.x,q.y-t.camp.y);return d>4&&d<55&&this.reach(t.camp.x,t.camp.y,q.x,q.y)})},
  /* can one walk there: no sea and no deep water without a bridge on the straight way */
reach(x0,y0,x1,y1){return Way.joined(x0,y0,x1,y1)},   /* joined by land, however winding the way (ways.js) */
  pilgrims(t){return Folk.member(t,p=>!p.dead&&p.pilgrim==='holy')},
  sendPilgrims(t,force){const F=t.faith,C=this.of(t);if(!F||!F.gods.length&&!(t.percept&&t.percept.known>.3)||t.moving||t.members.size<8)return null;
    if(!force&&(F.dev<.35||W.time-C.pil.last<YEAR*(Faith.has(t,'zeal')||Faith.has(t,'ecstatic')?.35:.5)||Math.random()>.25))return null;
    if(this.pilgrims(t).length||typeof War!=='undefined'&&War.of(t).length||typeof Plague!=='undefined'&&(Plague.closed(t)||Plague.in(t)))return null;
    if(Econ.days(t)<2)return null;
    const H=this.holyPlaces(t);if(!H.length)return null;const q=H.sort((a,b)=>(b.spring?20:0)+(b.owner&&b.owner!==t.id?8:0)-Math.hypot(b.x-t.camp.x,b.y-t.camp.y)-((a.spring?20:0)+(a.owner&&a.owner!==t.id?8:0)-Math.hypot(a.x-t.camp.x,a.y-t.camp.y)))[0];
    const ok=p=>!p.dead&&p.age>=16&&p.age<60&&p.hp>.45&&!(p.preg>.3)&&!p.crew&&!p.pilgrim&&!p.trade&&!p.away&&!p.ship&&!p.refuge&&!p.war&&p.id!==t.chief&&!p.mc&&!p.trap&&!/^(infant|child|smith|toolmaker|soldier)$/.test(p.role)&&!(t.builders&&t.builders.has(p.id));
    const L=Folk.member(t,ok).sort((a,b)=>(b.id===t.shaman)-(a.id===t.shaman)||(!!b.vow-!!a.vow)||(b.sick||0)-(a.sick||0)||(b.trait.spirit||0)-(a.trait.spirit||0));
    const n=Math.min(L.length,2+Math.floor(F.dev*4));if(n<2)return null;const g=++C.pil.g,prov=Math.min(t.store*.1,n*.8);t.store-=prov;C.pil.last=W.time;
    for(const p of L.slice(0,n)){p.pilgrim='holy';p.pstage='go';p.pdest={x:q.x,y:q.y,what:q.what,owner:q.owner,unseen:q.unseen||0,spring:q.spring||0,g,t0:W.time,prov:prov/n,water:3};Folk.done(p);Folk.note(p,'Set out on a pilgrimage to '+q.what)}
    const lead=L[0];Folk.event(t,lead.name+' led '+(n-1)+' pilgrim'+(n>2?'s':'')+' of the '+t.name+' to '+q.what+'.','faith');return{g,n,q}},
  step(p,t,c){const D=p.pdest;if(!D||W.time-D.t0>DAY*7){this.home(p,t,1);return false}
    if(p.thirst>.45&&D.water>0){const k=Math.min(D.water,p.thirst-.05);D.water-=k;p.thirst-=k}   /* water skins for the road */
    if(p.thirst>.75)return false;if(p.hunger>.5&&D.prov>0){const k=Math.min(D.prov,p.hunger-.1);D.prov-=k;p.hunger-=k}
    if(c.night&&(p.energy<.35||p.state==='sleep'&&p.energy<.95)){if(p.state!=='sleep')Folk.set(p,'sleep');return true}
    const a=(p.id*2.17)%6.283,tx=p.pstage==='home'?t.camp.x:D.x,ty=p.pstage==='home'?t.camp.y:D.y,dd=Math.hypot(p.x-tx,p.y-ty);
    if(p.pstage!=='pray'){if(!D.pr||D.pr.s!==p.pstage||dd<D.pr.d-1){D.pr={s:p.pstage,d:dd,t:W.time}}else if(W.time-D.pr.t>DAY*1.2){if(p.pstage==='go'){p.pstage='home';D.pr=null;Folk.note(p,'Could not find a way to '+D.what)}else{this.home(p,t,1);return false}}}   /* no way through: turn back; stuck on the way home, they find their own way like anyone out in the land */
    if(p.pstage==='go'&&Math.hypot(p.x-D.x,p.y-D.y)<2.5){p.pstage='pray';p.prayEnd=W.time+DAY*.15}   /* close enough to the holy place (it may stand in water or among stones) */
    if(p.pstage==='go'){Folk.set(p,'pilgrim',D.x+Math.cos(a)*.9,D.y+Math.sin(a)*.6);return true}
    if(p.pstage==='pray'){if(W.time<p.prayEnd){if(p.state!=='pray')Folk.set(p,'pray');return true}this.prayed(p,t);p.pstage='home'}
    if(p.pstage==='home'&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<3){this.home(p,t,0);return false}
    if(p.pstage==='home'){Folk.set(p,'pilgrim',t.camp.x+Math.cos(a)*1.5,t.camp.y+Math.sin(a)*1);return true}
    return false},
  arrive(p,t){const D=p.pdest;if(D&&p.pstage==='go'&&Math.hypot(p.x-D.x,p.y-D.y)>2.5||p.pstage==='home'&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>4){Folk.done(p);return}   /* only a ford or a bend on the way: walk on */
    if(p.pstage==='go'){p.pstage='pray';p.prayEnd=W.time+DAY*.15;Folk.set(p,'pray');return}if(p.pstage==='home')this.home(p,t,0)},
  prayed(p,t){const D=p.pdest;if(!D||D.prayed)return;D.prayed=1;const P=t.percept;
    if(D.unseen&&P&&(P.label==='benevolent'||P.label==='protective')&&!p.vow&&Math.random()<.3&&typeof Covenant!=='undefined')Covenant.vow(p,'Gave their heart to the hidden power at '+D.what);
    Folk.note(p,'Prayed at '+D.what)},
  /* back home (or given up): when the whole band is home, the people feels it */
  home(p,t,gaveUp){const D=p.pdest;p.pilgrim=0;p.pstage='';p.pdest=null;Folk.done(p);if(!D)return;if(D.prov>0)t.store+=D.prov*.5;
    const left=Folk.member(t,q=>!q.dead&&q.pilgrim==='holy'&&q.pdest&&q.pdest.g===D.g);const C=this.of(t),G=C.pil.to[D.g]||(C.pil.to[D.g]={n:0,prayed:0});G.n++;if(D.prayed)G.prayed++;
    if(left.length)return;delete C.pil.to[D.g];if(!G.prayed){Folk.event(t,'The pilgrims of the '+t.name+' came home without reaching '+D.what+'.','faith');return}
    const F=Faith.of(t);F.dev=Math.min(1,F.dev+.03+.01*G.prayed);F.pilgrims=(F.pilgrims||0)+G.prayed;C.pil.n++;if(D.unseen)Faith.feel(t,'unseen',.6+.2*G.prayed,'the pilgrimage to '+D.what);
    const o=D.owner&&D.owner!==t.id?Folk.tribes.get(D.owner):null;let s='The pilgrims of the '+t.name+' came home from '+D.what+'.';
    if(o){if(typeof Migrate!=='undefined'){Migrate.rel(t,o,5);Migrate.rel(o,t,3)}const gift=Math.min(t.store*.03,G.prayed*.6);t.store-=gift;o.store+=gift;
      if(typeof Covenant!=='undefined')Covenant.hear(t,o,'pilgrim');s+=' They had been welcomed by the '+o.name+' and brought gifts to their holy place.'}
    Folk.event(t,s,'faith');if(typeof WorldEvents!=='undefined')WE_OBS('pilgrimage',{name:'Pilgrimage of the '+t.name,x:D.x,y:D.y,r:3,sev:1,tribes:o?[t.id,o.id]:[t.id],instant:1,cause:s})},

  /* ---------- 4: reformation ---------- */
  reform(t,force){const F=t.faith,C=this.of(t);if(!F||!F.gods.length||!F.org&&(t.era||1)<3)return null;if(!force&&(W.time-C.reformT<YEAR*4||F.dev>.25||(F.hard||0)<2&&!(typeof Plague!=='undefined'&&Plague.in(t))||Math.random()>.2))return null;
    const P=t.percept,trust=P&&(P.label==='benevolent'||P.label==='protective')&&P.known>.45,cg=Faith.chief(t);
    let g=null;if(trust){g=Faith.god(t,'unseen');if(!g){F.awe.unseen=Math.max(F.awe.unseen||0,8);g=Faith.raise(t,'unseen')}}
    else g=F.gods.filter(x=>x!==cg&&x.dom!=='hero').sort((a,b)=>(F.awe[b.dom]||0)-(F.awe[a.dom]||0))[0];
    if(!g||g===cg)return null;C.reformT=W.time;const old=F.rid,oldR=Faith.R.get(old);g.fav=Math.max(g.fav||0,(cg?cg.fav||0:0)+12);F.dev=Math.max(F.dev,.55);
    if(trust&&!Faith.has(t,'unseen_maker')&&TENETS.unseen_maker){F.tenets=(F.tenets||[]).filter(x=>TENETS[x].axis!==TENETS.unseen_maker.axis);Faith.adopt(t,'unseen_maker')}
    const ld=Folk.byId.get(P&&P.seer)||Folk.byId.get(t.shaman);Faith.found(t,old);const R=Faith.R.get(F.rid);
    C.reforms.push({at:W.time,when:Folk.when(),from:oldR?oldR.name:'',to:R?R.name:'',god:g.name,unseen:trust?1:0,lead:ld?ld.name:''});
    const s=(ld?ld.name:'Reformers')+' reformed the faith of the '+t.name+': their old gods had failed them, and now '+g.name+(trust?', the hidden power that had helped them,':'')+' is the first of their gods'+(R?' ('+R.name+')':'')+'.';
    Folk.event(t,s,'faith');if(typeof History!=='undefined')History.add(t,s,'faith');if(typeof WorldEvents!=='undefined')WE_OBS('reformation',{name:'Reformation among the '+t.name,x:t.camp.x,y:t.camp.y,r:6,sev:2,tribes:[t.id],instant:1,cause:s});return R},

  /* ---------- 5: conflict ---------- */
  zeal(a,b){if(!a.faith||!b.faith||!a.faith.gods.length||this.sameFaith(a,b))return 0;const C=this.of(a);let z=Math.min(25,(C.grudge[b.id]||0)*.6)+(C.clash[b.id]?10:0);
    if(Faith.has(a,'zeal')&&a.faith.dev>.55)z+=10;if(Faith.has(a,'closed'))z+=4;if(Faith.has(a,'open_arms'))z-=8;return Math.max(0,z)},
  /* a people that fears the hidden power turns on the Unseen's own among it */
  persecute(t,force){if(typeof Covenant==='undefined')return null;const P=t.percept,C=this.of(t),F=t.faith;if(!P||!F)return null;
    const D=Covenant.devotees(t).filter(p=>p.id!==t.chief);const cg=Faith.chief(t);
    if(!D.length||cg&&cg.dom==='unseen'||!(t.shaman||F.org))return null;
    if(!force&&(P.label!=='hostile'||W.time-C.persT<YEAR||Math.random()>.3))return null;
    C.persT=W.time;C.pers++;let rec=0,fled=[];const host=[...Folk.tribes.values()].filter(o=>o!==t&&!o.moving&&o.members.size>=5&&(Faith.god(o,'unseen')||o.percept&&(o.percept.label==='benevolent'||o.percept.label==='protective'))&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<80&&this.reach(t.camp.x,t.camp.y,o.camp.x,o.camp.y)).sort((a,b)=>Math.hypot(a.camp.x-t.camp.x,a.camp.y-t.camp.y)-Math.hypot(b.camp.x-t.camp.x,b.camp.y-t.camp.y))[0];
    const g=typeof Migrate!=='undefined'?Migrate.gid++:0;
    for(const p of D){if(!host||Math.random()<.5){p.vow=0;rec++;Folk.note(p,'Was made to renounce the hidden power')}else{p.refuge={from:t.id,to:host.id,t0:W.time,g,lead:D[0].id,faith:1,prov:Math.min(3,t.store*.015),water:4};t.store-=p.refuge.prov;p.hunger=Math.min(p.hunger,.4);Folk.done(p);p.think=0;fled.push(p)}}
    if(P.seer){const s=Folk.byId.get(P.seer);if(s&&(!s.vow||fled.includes(s)))P.seer=0}
    const s='The '+(F.org?'priests':'shaman')+' of the '+t.name+' turned on the followers of '+Influence.name(t)+': '+(rec?rec+' renounced it':'')+(rec&&fled.length?', ':'')+(fled.length?fled.length+' fled to the '+host.name:'')+'.';
    Folk.event(t,s,'faith');if(host&&fled.length)Folk.event(host,'Followers of the hidden power fled the '+t.name+' and came to '+host.camp.name+'.','faith');
    if(typeof WorldEvents!=='undefined')WE_OBS('persecution',{name:'Persecution among the '+t.name,x:t.camp.x,y:t.camp.y,r:5,sev:2,tribes:host&&fled.length?[t.id,host.id]:[t.id],instant:1,cause:s});return{rec,fled:fled.length,host}},
  /* holy ground claimed by two faiths */
  contested(){const T=[...Folk.tribes.values()].filter(t=>t.percept&&t.percept.places.length&&t.faith&&t.faith.gods.length);
    for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(this.sameFaith(a,b))continue;
      const hit=a.percept.places.some(p=>p.kind==='holy'&&b.percept.places.some(q=>q.kind==='holy'&&Math.hypot(p.x-q.x,p.y-q.y)<6));if(!hit)continue;
      const A=this.of(a),B=this.of(b),first=!A.clash[b.id];A.clash[b.id]=B.clash[a.id]=W.time;if(typeof Migrate!=='undefined'){Migrate.rel(a,b,-10);Migrate.rel(b,a,-10)}
      if(first){const s='The '+a.name+' and the '+b.name+' both hold the same ground holy, each for its own gods: neither will give it up.';Folk.event2(a,b,s,'faith');
        if(typeof WorldEvents!=='undefined')WE_OBS('holy_dispute',{name:'Holy ground disputed by the '+a.name+' and the '+b.name,x:a.camp.x,y:a.camp.y,r:5,sev:2,tribes:[a.id,b.id],instant:1,cause:s})}}},
  /* a holy war won: the beaten people bows to the winners' gods */
  convert(a,b){const A=a.faith,B=Faith.of(b);if(!A||!A.gods.length)return;const old=Faith.R.get(B.rid),R=Faith.R.get(A.rid);B.rid=A.rid;B.gods=A.gods.map(g=>Object.assign({},g,{fav:(g.fav||0)*.5}));B.dev=Math.max(.3,B.dev*.7);
    B.tenets=(A.tenets||[]).slice();if(A.org)B.org=B.org||W.time;const s='Beaten in the holy war, the '+b.name+' were made to forsake '+(old?old.name:'their gods')+' and bow to the gods of the '+a.name+(R?' ('+R.name+')':'')+'.';
    Folk.event2(a,b,s,'faith');if(typeof History!=='undefined')History.add(a,s,'faith')},

  /* ---------- the day ---------- */
  daily(){if(!Folk.tribes)return;for(const t of Folk.tribes.values()){if(!t.faith)continue;this.sendPilgrims(t);this.reform(t);this.persecute(t);
      const C=t.creed;if(C)for(const k in C.grudge){C.grudge[k]*=.985;if(C.grudge[k]<.5||!Folk.tribes.has(+k))delete C.grudge[k]}}
    const y=Folk.year();if(this.yr!==y){this.yr=y;this.contested()}},
  /* ---------- the panel ---------- */
  readLine(t){const C=t.creed;if(!C)return'';const E=Object.entries(C.reads).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);if(!E.length)return'';return E.map(([k,v])=>(CREED_READ[k]||k)+' '+v).join(', ')},
  panel(t){const C=t.creed;if(!C)return'';let h='';const r=this.readLine(t);if(r)h+='<span>What they blame or thank</span><b>'+r+'</b>';
    if(C.trad.length)h+='<span>Traditions</span><b class="gods">'+C.trad.map(x=>'<div><b>'+CREED_TRAD[x.id].name+'</b><span> &middot; '+CREED_TRAD[x.id].text+' ('+x.why+', '+x.when+')</span></div>').join('')+'</b>';
    if(C.feasts.length)h+='<span>Holy days</span><b>'+C.feasts.map(f=>f.name+' <span>(in memory of '+f.why+', since '+f.when+')</span>').join(', ')+'</b>';
    const on=this.pilgrims(t).length;if(C.pil.n||on)h+='<span>Pilgrimages</span><b>'+C.pil.n+' made'+(on?' &middot; '+on+' on the road now':'')+'</b>';
    if(C.reforms.length){const x=C.reforms[C.reforms.length-1];h+='<span>Reformation</span><b>'+(x.lead?x.lead+': ':'')+x.god+' made first of their gods ('+x.when+')</b>'}
    const gr=Object.entries(C.grudge).filter(x=>x[1]>=5).map(([id,v])=>Folk.tribes.get(+id)).filter(Boolean);const cl=Object.keys(C.clash).map(id=>Folk.tribes.get(+id)).filter(Boolean);
    if(gr.length||cl.length||C.pers)h+='<span>Against other faiths</span><b>'+[gr.length?'they blame the gods of the '+gr.map(o=>o.name).join(', '):'',cl.length?'holy ground disputed with the '+cl.map(o=>o.name).join(', '):'',C.pers?'they have persecuted the followers of the hidden power '+C.pers+' time'+(C.pers>1?'s':''):''].filter(Boolean).join('; ')+'</b>';
    return h},
  /* ---------- keeping ---------- */
  save(){const o={};for(const t of Folk.tribes.values())if(t.creed)o[t.id]=t.creed;return JSON.parse(JSON.stringify(o))},
  load(S){if(!S||typeof S!=='object'||!Folk.tribes)return;for(const id in S){const t=Folk.tribes.get(+id);if(!t)continue;const d=this.of({});t.creed=Object.assign(d,S[id]);
      const F=t.faith;if(F)for(const f of t.creed.feasts)if(!F.cust.fests.some(x=>x.id===f.id))F.cust.fests.push({id:f.id,name:f.name,season:f.season,every:'year',time:f.mode==='lanterns'||f.mode==='vigil'?'night':'dusk',mode:f.mode,god:f.god,dom:f.dom,mem:1,why:f.why})}},
};
/* ---------------- hooks ---------------- */
/* 1: readings */
{const R0=Influence.read;Influence.read=function(R,d,t,c){const rd=R0.apply(this,arguments);if(rd.p===1)return rd;   /* an answered prayer is never doubted */return Creed.reread(rd,R,d,t,c)}}
{const A0=Influence.after;Influence.after=function(R,d,t,c,rd){Creed.tally(t,rd.to);if(rd.to==='trial'||rd.to==='doom'||rd.to==='ruler')return Creed.after(R,d,t,c,rd);const r=A0.apply(this,arguments);try{Creed.follow(R,d,t,c,rd)}catch(e){console.error('Creed.follow',e)}return r}}
/* the readings of the world's own events (events.js) count too; an enemy blamed leaves a grudge */
if(typeof WorldEvents!=='undefined'){const I0=WorldEvents.interpret;WorldEvents.interpret=function(E,t){const had=E.interp&&E.interp[t.id];const r=I0.apply(this,arguments);const x=E.interp&&E.interp[t.id];
  if(x&&!had){Creed.tally(t,x.how==='blame'?'unseen':x.how==='test'?'trial':x.how);if(x.blame)Creed.tally(t,'ruler');
    if(x.how==='enemy'){const o=[...Folk.tribes.values()].find(o=>o!==t&&x.text.indexOf('of the '+o.name+' ')>=0);if(o){const C=Creed.of(t);C.grudge[o.id]=Math.min(40,(C.grudge[o.id]||0)+10)}}}return r}}
/* 2: a great gift remembered; a ruler saved; a plague survived */
{const X0=Influence.experience;Influence.experience=function(t,e,R){const r=X0.apply(this,arguments);if(e.kind==='help'&&e.w>=2.2&&e.power&&!e.mis&&Creed.great(t,e,R))Creed.commemorate(t,{power:e.power,what:e.what,rid:e.rid},R);return r}}
{const H0=Disaster.hit;Disaster.hit=function(R,k,n,t){const r=H0.apply(this,arguments);if(k==='spared'&&R&&R.target&&R.target.type==='person'){const p=Folk.byId.get(R.target.id),tt=p&&Folk.tribes.get(p.tribe);if(p&&tt)Creed.rulerSaved(p,tt,R)}return r}}
if(DIVINE_POWERS.heal){const d=DIVINE_POWERS.heal,A0=d.apply;d.apply=function(R,o,T){const p=T&&T.type==='person'?Folk.byId.get(T.id):null,low=p&&!p.dead&&p.hp<.3;const r=A0.apply(this,arguments);if(low&&!p.dead){const t=Folk.tribes.get(p.tribe);if(t)Creed.rulerSaved(p,t,R)}return r}}
{const E0=Plague.end;Plague.end=function(O){const r=E0.apply(this,arguments);try{Creed.plagueEnd(O)}catch(e){console.error('Creed.plagueEnd',e)}return r}}
{const I0=Plague.infect;Plague.infect=function(p,O,from){if(from&&!p.plague){const t=Folk.tribes.get(p.tribe);if(t&&Creed.has(t,'burn_dead')&&Math.random()<.3)return false}return I0.apply(this,arguments)}}
{const O0=Statecraft.op;Statecraft.op=function(t,f){let v=O0.apply(this,arguments);if((f==='priests'||f==='commons')&&Creed.has(t,'anointed'))v=Math.min(100,v+(f==='priests'?10:6));return v}}
/* 3: pilgrims on the road (wonders.js runs the 'pilgrim' and 'pray' states) */
{const S0=Wonders.pilgrimStep;Wonders.pilgrimStep=function(p,t,c){if(p.pilgrim==='holy')return Creed.step(p,t,c);return S0.apply(this,arguments)}}
{const A0=Wonders.arrive;Wonders.arrive=function(p,t){if(p.pilgrim==='holy')return Creed.arrive(p,t);return A0.apply(this,arguments)}}
/* 5: a holy war, and what is won by it */
WAR_GOALS.holy={name:'holy war',won:'made them bow to their gods'};
{const M0=War.motive;War.motive=function(a,b){const m=M0.apply(this,arguments);if(!m||m.goal==='freedom')return m;const z=Creed.zeal(a,b);if(z>0){m.score+=z;m.zeal=z;if(z>=18&&m.goal!=='conquest')m.goal='holy'}return m}}
{const J0=War.judge;War.judge=function(w,a,b){if(w.goal==='holy'&&w.score>=2){this.peace(w,a,b,'won');return true}return J0.apply(this,arguments)}}
{const P0=War.peace;War.peace=function(w,a,b,end){const r=P0.apply(this,arguments);if(w.goal==='holy'&&end==='won')Creed.convert(a,b);return r}}
/* the persecuted carry food and water for the road (they cannot go home to eat) */
{const D0=Migrate.decide;Migrate.decide=function(p,t,c){const R=p.refuge;if(R&&R.faith){if(p.hunger>.45&&R.prov>0){const k=Math.min(R.prov,p.hunger-.1);R.prov-=k;p.hunger-=k}if(p.thirst>.45&&R.water>0){const k=Math.min(R.water,p.thirst-.05);R.water-=k;p.thirst-=k}
    const o=Folk.tribes.get(R.to);if(o&&!R.back&&Math.hypot(p.x-o.camp.x,p.y-o.camp.y)<Math.max(6,(typeof Polity!=='undefined'&&Polity.radius?Polity.radius(o)*.5:6))){Migrate.arrive(p,t,o);return true}}   /* at the edge of their village: they are seen and taken in */
  return D0.apply(this,arguments)}}
/* the persecuted come to a people that honours the hidden power: it takes them in */
{const A0=Migrate.arrive;Migrate.arrive=function(p,t,o){const R=p.refuge;if(R&&R.faith&&!R.back&&o.id!==R.from&&(Faith.god(o,'unseen')||o.percept&&(o.percept.label==='benevolent'||o.percept.label==='protective'))){
    const grp=Folk.list.filter(q=>!q.dead&&q.refuge&&q.refuge.g===R.g);for(const q of grp){Folk.join(q,o);q.refuge=null;q.home=0;Folk.done(q);Folk.note(q,'Was taken in by the '+o.name+', who honour the hidden power')}
    Folk.event2(o,t,'The '+o.name+' took in '+grp.length+' followers of the hidden power who had fled the '+t.name+'.','faith');return}return A0.apply(this,arguments)}}
DV.on('simStep',sd=>{Creed.acc=(Creed.acc||0)+sd;if(Creed.acc>=DAY*.5){Creed.acc=0;Creed.daily()}});
{const S0=Divine.save,L0=Divine.load;Divine.save=function(){const o=S0.apply(this,arguments);o.creed=Creed.save();return o};Divine.load=function(S){const r=L0.apply(this,arguments);Creed.load(S&&S.creed);return r}}

;
