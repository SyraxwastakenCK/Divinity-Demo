/* ---- src/sim/statecraft.js ---- */
'use strict';
/* ===== Statecraft (Phase 3.7b): the deeper politics =====
   Factions     a people is not of one mind. The elders and clan heads, the priesthood, the merchants and guilds,
                the common folk and the warriors (POLITY_FACTIONS) each have a weight and an opinion of the ruler,
                made of their own interests, the laws (each law's fac), taxes, hunger, the ruler's character and what
                the ruler has lately done for or against them (remembered, fading over a couple of years). The
                people's contentment is the weighted opinion of its factions.
   Faction acts a powerful faction that is unhappy acts: the elders demand a law be struck down, or depose the
                ruler; the priests speak against the seat, or put the people under the gods' anger; the guilds close
                their workshops; the common folk riot, or rise and march away behind a leader; the warriors seize the
                seat. A just or wise ruler gives way, a cruel one crushes them; either is remembered.
   Character    every ruler has a character (POLITY_TRAITS: just, cruel, pious, ambitious, bold, greedy, generous,
                wise) that colours the laws they make, the decrees they issue and how the factions see them, and is
                remembered by an epithet ("the Builder", "the Cruel") earned by the deeds of the reign.
   Council      the ruler appoints a steward, a court priest, a marshal, a chancellor and a master of trade
                (POLITY_OFFICES) from the people best fit; each speaks for a faction and does its work. An ambitious
                officer of an angry faction may plot against the ruler.
   Decrees      now and then the ruler acts: opens the granary in a famine, holds a feast, grants tax relief, raises a
                levy, pardons, endows the temple, proclaims a fair, leads a hunt, pays for public works.
   Regency      when the heir of a dynasty is a child, a regent (the heir's mother, or the best of the elders) rules
                until the heir comes of age at 18, and then hands over the seat, or will not.
   Relations    every two settled peoples have an opinion of each other (trade, faith, tongue, vassalage, feuds,
                and pressure where their borders touch). Friends make a pact; ruling houses marry their children to
                each other to seal an alliance; feuds end in a peace and a blood price; when a house dies out, its
                people may pass by inheritance to an allied house that is kin.
   All of it is data in src/content/politics_content.js. */

const Statecraft={
  /* ---------- helpers ---------- */
  facs(t){const e=t.era||1;return Object.entries(POLITY_FACTIONS).filter(([id,f])=>(f.era||1)<=e)},
  mem(t,f,v){const M=t.facMem||(t.facMem={});M[f]=cl((M[f]||0)+v,-40,40)},
  reign(t,k,v){const R=t.reign||(t.reign={});R[k]=(R[k]||0)+(v||1)},
  ruler(t){return Folk.byId.get(t.chief)},
  traits(t){return(t.rulerTraits||[])},
  tw(t,id){let w=1;for(const k of this.traits(t)){const T=POLITY_TRAITS[k];if(T&&T.w&&T.w[id]!=null)w*=T.w[id]}return w},
  /* a faction's opinion of the ruler, 0..100 */
  op(t,f){const F=POLITY_FACTIONS[f];if(!F)return 50;let v=F.base(t);
    for(const id of(t.laws||[])){const L=POLITY_LAWS[id];if(L&&L.fac&&L.fac[f])v+=L.fac[f]}
    for(const k of this.traits(t))if(F.likes&&F.likes[k])v+=F.likes[k];
    for(const o in(t.council||{})){const O=POLITY_OFFICES[o];if(O&&O.fac===f&&t.council[o])v+=6}
    v+=(t.facMem&&t.facMem[f])||0;return cl(v,0,100)},
  power(t){const out={};let s=0;for(const[id,f]of this.facs(t)){const p=Math.max(0,f.power(t));out[id]=p;s+=p}for(const id in out)out[id]/=s||1;return out},
  content(t){const P=this.power(t);let c=0;for(const id in P)c+=P[id]*this.op(t,id);return c/100},
  /* ---------- every day (from Polity.tick) ---------- */
  tick(t,ppl){const days=Econ.days(t,ppl.length);this.days=days;
    /* memories fade */
    if(t.facMem)for(const f in t.facMem)t.facMem[f]*=.97;
    this.council(t,ppl);this.regency(t);
    /* the people's contentment is the weighted opinion of its factions */
    const c=this.content(t);t.content=t.content==null?c:t.content*.8+c*.2;
    if(t.chief&&t.charFor!==t.chief)this.character(t,this.ruler(t));
    const R=t.reign||(t.reign={});R.years=(W.time-(R.since||W.time))/YEAR;
    /* decrees: at most twice a year */
    if(W.time-(t.decreeT||-1e9)>YEAR/2&&Math.random()<3/YEAR*DAY&&(t.era||1)>=2)this.decree(t);
    /* faction acts: once a year at most */
    if(W.time-(t.facActT||-1e9)>YEAR*.8&&Math.random()<2/YEAR*DAY)this.factionAct(t,ppl);
    /* plots in the council */
    if(Math.random()<.4/YEAR*DAY)this.plot(t);
    if(W.time-(this.relT||-1e9)>DAY/2)this.relations()},
  /* ---------- the ruler's character, set when they take the seat ---------- */
  character(t,p){if(!p){t.rulerTraits=[];return}t.charFor=p.id;const T=Object.entries(POLITY_TRAITS).filter(([k,d])=>d.test(p)).map(x=>x[0]);
    t.rulerTraits=T.sort(()=>Math.random()-.5).slice(0,2);t.reign={since:W.time,ageAt:p.age,trait:t.rulerTraits[0]||'',built:0,laws:0,generous:0,pious:0,crushed:0,conceded:0,greedy:0,peace:0,unrest:0,vassals:0,years:0}},
  /* when a ruler leaves the seat: the epithet the reign earned */
  endReign(t,old){const R=t.reign;if(!R||!old)return null;R.years=(W.time-R.since)/YEAR;R.vassals=Polity.vassals(t).length;
    const e=POLITY_EPITHETS.find(([n,f])=>f(R));const rec=t.rulers.find(r=>r.id===old.id&&!r.epithet);if(e&&rec){rec.epithet=e[0];return e[0]}return null},
  /* ---------- the council ---------- */
  council(t,ppl){const C=t.council||(t.council={}),e=t.era||1;
    for(const[o,O]of Object.entries(POLITY_OFFICES)){if((O.era||1)>e||(O.need&&!O.need(t))){delete C[o];continue}
      const cur=C[o]&&Folk.byId.get(C[o]);if(cur&&!cur.dead&&cur.tribe===t.id&&cur.age<72&&cur.id!==t.chief)continue;   /* the ruler holds no office */
      const c=ppl.filter(p=>p.age>=20&&p.id!==t.chief&&p.hp>.3&&!Object.values(C).includes(p.id)).map(p=>[p,O.pick(p,t)]).filter(x=>x[1]>=0).sort((a,b)=>b[1]-a[1])[0];
      C[o]=c?c[0].id:0;if(c){Folk.note(c[0],'Became '+O.name.toLowerCase()+' to the '+Polity.title(t,this.ruler(t)));if(!cur&&(t.councilNoted||0)<6){t.councilNoted=(t.councilNoted||0)+1;Folk.event(t,c[0].name+' was made '+O.name.toLowerCase()+' of the '+t.name+': '+O.fn+'.','politics')}}}},
  officer(t,o){const id=t.council&&t.council[o];return id?Folk.byId.get(id):null},
  /* the steward and the chancellor at work (Polity.tick reads these) */
  taxMul(t){return(this.officer(t,'steward')?1.25:1)*(t.taxRelief&&W.time<t.taxRelief?.5:1)},
  lawMul(t){return this.officer(t,'chancellor')?2:1},
  /* ---------- decrees ---------- */
  decree(t){const c=Object.entries(POLITY_DECREES).map(([id,d])=>[id,d.when(t,this)*this.tw(t,id)*(.6+Math.random()*.8)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1])[0];if(!c)return;
    const D=POLITY_DECREES[c[0]],ch=this.ruler(t);t.decreeT=W.time;const txt=D.run(t,this);if(!txt)return;(t.decrees||(t.decrees=[])).push({id:c[0],at:W.time,by:ch?ch.name:''});if(t.decrees.length>12)t.decrees.shift();
    Folk.event(t,(ch?'The '+Polity.title(t,ch)+' '+ch.name:'The rulers of the '+t.name)+' '+txt+'.','politics')},
  /* ---------- the factions act ---------- */
  factionAct(t,ppl){const P=this.power(t);let worst=null;for(const id in P){const o=this.op(t,id);if(P[id]>.15&&o<32&&(!worst||o-P[id]*20<worst.s))worst={id,o,s:o-P[id]*20,p:P[id]}}
    if(!worst)return;if(worst.id==='commons'&&typeof Unrest!=='undefined'&&Unrest.takes(t))return;t.facActT=W.time;const ch=this.ruler(t),T=ch?'the '+Polity.title(t,ch)+' '+ch.name:'the rulers',tr=this.traits(t),soft=tr.includes('just')||tr.includes('wise')||tr.includes('generous'),hard=tr.includes('cruel');
    const R=t.reign||(t.reign={});R.unrest=(R.unrest||0)+1;t.unrestAt=W.time;const ev=s=>Folk.event(t,s,'politics');
    /* the law this faction hates most */
    const hated=(t.laws||[]).map(id=>[id,(POLITY_LAWS[id].fac||{})[worst.id]||0]).filter(x=>x[1]<0).sort((a,b)=>a[1]-b[1])[0];
    const give=()=>{if(hated){t.laws=t.laws.filter(x=>x!==hated[0]);this.mem(t,worst.id,12);this.reign(t,'conceded');return' gave way and struck down the '+POLITY_LAWS[hated[0]].name.toLowerCase()+'.'}this.mem(t,worst.id,8);this.reign(t,'conceded');return' gave way and promised to hear them.'};
    const crush=()=>{this.mem(t,worst.id,-10);this.reign(t,'crushed');const v=Folk.member(t,q=>q.age>=20&&q.id!==t.chief&&q.id!==t.shaman).sort(()=>Math.random()-.5)[0];if(v&&W.time-(t.execAt||-1e9)>YEAR*3&&Math.random()<((t.era||1)>=3?.45:.05)*(this.traits(t).includes('cruel')?2:1)*(t.laws&&t.laws.includes('sanctuary')?.4:1)){   /* small bands shame or drive out; it is lords who put people to death */t.execAt=W.time;Folk.die(v,'put to death for defiance');return' had the ringleader, '+v.name+', put to death.'}return' had them driven from the hall.'};
    const verylow=worst.o<16&&worst.p>.25;
    switch(worst.id){
      case'elders':
        if(verylow&&!hard&&Math.random()<.5&&ch){const nb=Folk.member(t,q=>q.age>=25&&q.age<65&&q.id!==t.chief&&q.hp>.5).sort((a,b)=>b.trait.lead-a.trait.lead)[0];
          if(nb){ev('The elders and clan heads of the '+t.name+' would no longer bear '+T+': they set '+nb.name+' of the '+nb.clan+' in the seat.');nb.__how='deposed';Polity.enthrone(t,nb,'deposed');return}}
        ev('The elders and clan heads came before '+T+' with their grievances. '+(ch?ch.name:'The ruler')+(soft||!hard&&Math.random()<.5?give():crush()));return;
      case'priests':
        if(verylow&&t.faith){t.faith.dev=Math.max(0,t.faith.dev-.08);this.mem(t,'commons',-10);ev('The priests of the '+t.name+' declared that the gods had turned from '+T+'; the people were afraid.');
          if(Polity.fit(t)==='theocracy'||(t.faith.dev>.7&&Math.random()<.3)){const sh=Folk.byId.get(t.shaman);if(sh&&sh.age>=20){Polity.setGov(t,'theocracy');sh.__how='seized';Polity.enthrone(t,sh,'the priests');}}return}
        ev('The priests spoke against '+T+' at the holy fire. '+(ch?ch.name:'The ruler')+(soft||!hard?give():crush()));return;
      case'merchants':t.strikeUntil=W.time+DAY*4;ev('The guilds and merchants of '+t.camp.name+' shut their workshops and stalls in protest against '+T+'. '+(ch?ch.name:'The ruler')+(soft||!hard&&Math.random()<.6?give():crush()));return;
      case'commons':{
        const days=Econ.days(t,ppl.length);
        if(verylow&&ppl.length>=24&&Math.random()<.45){const lead=Folk.member(t,q=>q.age>=22&&q.age<50&&q.id!==t.chief&&q.partner).sort((a,b)=>b.trait.lead+b.trait.brave-a.trait.lead-a.trait.brave)[0];
          if(lead){const nt=Folk.split(t,ppl,lead,true);if(nt){(t.feud||(t.feud={}))[nt.id]=W.time;(nt.feud||(nt.feud={}))[t.id]=W.time;ev('The common folk rose against '+T+': '+lead.name+' led '+nt.members.size+' of them away to found the '+nt.name+'. The two peoples are at feud.');
            if(typeof History!=='undefined')History.add(t,'A rising of the common folk split the '+t.name+': '+lead.name+' founded the '+nt.name+'.','politics');return}}}
        const loss=t.store*.15;t.store-=loss;ev('The common folk of '+t.camp.name+' rioted'+(days<1.5?' for bread':(t.taxRate||0)>.1?' against the taxes':'')+' and broke into the stores. '+(ch?ch.name:'The ruler')+(soft||!hard&&Math.random()<.5?give():crush()));return}
      case'warriors':{
        const m=this.officer(t,'marshal')||Folk.member(t,q=>q.age>=20&&q.age<55&&q.id!==t.chief).sort((a,b)=>b.trait.brave-a.trait.brave)[0];
        if(verylow&&m&&m.trait.lead>.5&&Math.random()<.5){ev('The warriors of the '+t.name+' raised '+m.name+' on their shields and drove '+T+' from the seat.');m.__how='coup';Polity.enthrone(t,m,'coup');return}
        ev('The warriors grumbled that '+T+' did not honour them. '+(ch?ch.name:'The ruler')+(soft||Math.random()<.5?give():crush()));return}}},
  /* ---------- plots in the council ---------- */
  plot(t){const ch=this.ruler(t);if(!ch||!t.council)return;
    for(const[o,id]of Object.entries(t.council)){const p=Folk.byId.get(id);if(!p||p.dead||p.tribe!==t.id||p.id===t.chief)continue;const f=POLITY_OFFICES[o].fac;if(this.op(t,f)>30||p.trait.lead<.66||p.trait.kind>.55)continue;
      const T='the '+Polity.title(t,ch)+' '+ch.name;
      if(Math.random()<.45){if(this.traits(t).includes('cruel')||Math.random()<.4){Folk.die(p,'put to death for treason');Folk.event(t,'A plot against '+T+' was found out: the '+POLITY_OFFICES[o].name.toLowerCase()+', '+p.name+', was put to death.','politics');this.reign(t,'crushed')}
        else{t.council[o]=0;Folk.event(t,'A plot against '+T+' was found out: '+p.name+' lost the office of '+POLITY_OFFICES[o].name.toLowerCase()+'.','politics')}return}
      Folk.event(t,T.charAt(0).toUpperCase()+T.slice(1)+' was murdered in the hall. The '+POLITY_OFFICES[o].name.toLowerCase()+', '+p.name+', who had plotted it, took the seat.','politics');
      if(typeof History!=='undefined')History.add(t,'The '+Polity.title(t,ch)+' of the '+t.name+', '+ch.name+', was murdered by '+p.name+'.','politics');
      t.usurpedAt=W.time;p.__how='murder';t.__noChoose=1;Folk.die(ch,'murdered by '+p.name,p);t.__noChoose=0;Polity.enthrone(t,p,'murder',ch);return}},
  /* ---------- regency ---------- */
  /* called by Polity.choose when the only heirs are children: returns the regent */
  regent(t,heir,old){const mom=Folk.byId.get(heir.mother),dad=Folk.byId.get(heir.father);let r=[mom,dad].find(q=>q&&!q.dead&&q.tribe===t.id&&q.age>=20&&q.age<68&&(!old||q.id!==old.id));
    if(!r)r=Folk.member(t,q=>q.age>=30&&q.age<68&&q.hp>.4).sort((a,b)=>b.trait.lead+b.trait.kind*.5-a.trait.lead-a.trait.kind*.5)[0];
    if(!r)return null;t.regency={heir:heir.id,regent:r.id,since:W.time};r.__how='regent';return r},
  regency(t){const G=t.regency;if(!G)return;const h=Folk.byId.get(G.heir),r=Folk.byId.get(G.regent);
    if(!h||h.dead||h.tribe!==t.id){t.regency=null;if(r&&!r.dead)Folk.event(t,'The young heir was gone; '+r.name+' ruled on in their own right.','politics');return}
    if(h.age<18)return;t.regency=null;
    if(r&&!r.dead&&t.chief===r.id&&r.trait.lead>.74&&r.trait.kind<.45&&Math.random()<.4){Folk.event(t,r.name+' would not give up the seat when '+h.name+' came of age, and ruled on as '+Polity.title(t,r)+'.','politics');this.mem(t,'elders',-15);t.usurpedAt=W.time;return}
    h.__how='came of age';Polity.enthrone(t,h,'came of age')},
  /* ---------- relations between peoples ---------- */
  rel(a,b){return(a.rel&&a.rel[b.id])||0},
  relations(){this.relT=W.time;const T=[...Folk.tribes.values()].filter(t=>Polity.settled(t));
    for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j],d=Math.hypot(a.camp.x-b.camp.x,a.camp.y-b.camp.y);if(d>110||!Explore.met(a,b))continue;
      let tg=0;tg+=Math.min(30,(((a.ties||{})[b.id]||0))*3);
      if(a.faith&&b.faith&&a.faith.rid&&a.faith.gods.length&&b.faith.gods.length){if(a.faith.rid===b.faith.rid)tg+=12;else if(Faith.has(a,'closed')||Faith.has(b,'closed')||Faith.has(a,'zeal')||Faith.has(b,'zeal'))tg-=10}   /* one faith draws peoples together; a closed or zealous faith keeps others apart (Phase 4.6: was faith.religion, never set) */
      if(a.lang&&b.lang&&(a.lang.family||a.lang.name)===(b.lang.family||b.lang.name))tg+=6;
      if(a.overlord===b.id||b.overlord===a.id)tg+=20;if(a.allies&&a.allies[b.id])tg+=30;if(Polity.feud(a,b))tg-=60;
      if(a.parent===b.id||b.parent===a.id)tg+=8;
      if(d<Polity.radius(a)+Polity.radius(b))tg-=8;   /* their lands touch */
      tg+=Diplomacy.weigh(a,b)+Ethnos.weigh(a,b);   /* treaties, memories, ways of life */
      const v=this.rel(a,b)*.9+tg*.1;(a.rel||(a.rel={}))[b.id]=v;(b.rel||(b.rel={}))[a.id]=v;
      this.treaty(a,b,v)}},
  treaty(a,b,v){const now=W.time;if(typeof War!=='undefined'&&War.at(a,b))return;   /* no treaties in the middle of a war */
    /* a feud ends: the richer side pays the blood price */
    if(Polity.feud(a,b)&&v>-25&&now-Math.max((a.feud||{})[b.id]||0,(b.feud||{})[a.id]||0)>YEAR){if(a.feud)delete a.feud[b.id];if(b.feud)delete b.feud[a.id];
      const p=(a.treasury||0)>(b.treasury||0)?a:b,q=p===a?b:a,x=Math.min(p.treasury||0,10);p.treasury=(p.treasury||0)-x;q.treasury=(q.treasury||0)+x;this.reign(a,'peace');this.reign(b,'peace');
      Folk.event(a,'The feud between the '+a.name+' and the '+b.name+' was ended: the '+p.name+' paid the blood price, and the two peoples made peace.','politics');Folk.event(b,'The '+b.name+' made peace with the '+a.name+'.','politics');(a.rel[b.id]=b.rel[a.id]=v+15);return}
    if(Polity.feud(a,b)||(a.allies&&a.allies[b.id])||(a.era||1)<2||(b.era||1)<2||v<45)return;
    if(Math.random()>.15)return;
    /* an alliance sealed by a marriage between the ruling houses, or a pact of friendship */
    const ca=this.ruler(a),cb=this.ruler(b),young=(t,c)=>c?Folk.member(t,q=>q.age>=16&&q.age<34&&!q.partner&&q.id!==t.chief&&(q.mother===c.id||q.father===c.id||Folk.kin(q,c))):[];
    let m=null;for(const x of young(a,ca))for(const y of young(b,cb))if(x.sex!==y.sex){m=[x,y];break}
    (a.allies||(a.allies={}))[b.id]=now;(b.allies||(b.allies={}))[a.id]=now;
    if(m){const[x,y]=m,mover=x.sex==='F'?x:y,stay=mover===x?y:x,from=mover===x?a:b,to=mover===x?b:a;Folk.join(mover,to);Folk.done(mover);Folk.dress(mover,to);Folk.pair(mover,stay,true);
      mover.marriedFrom=from.id;Folk.note(mover,'Married '+stay.name+' of the '+to.name+' to seal an alliance');Folk.note(stay,'Married '+mover.name+' of the '+from.name+' to seal an alliance');
      const s='The houses of the '+a.name+' and the '+b.name+' were joined: '+mover.name+' of the '+from.name+' married '+stay.name+' of the '+to.name+', and the two peoples became allies.';
      Folk.event(a,s,'politics');Folk.event(b,s,'politics');if(typeof History!=='undefined')History.add(a,'A royal marriage allied the '+a.name+' and the '+b.name+'.','politics')}
    else{const s='The '+a.name+' and the '+b.name+' swore a pact of friendship.';Folk.event(a,s,'politics');Folk.event(b,s,'politics')}},
  /* when a house dies out: its people may pass to an allied house that is kin (Polity.choose) */
  inherit(t,old){if(!old||!t.allies)return null;for(const id in t.allies){const o=Folk.tribes.get(+id);if(!o||o.overlord)continue;const r=this.ruler(o);if(!r)continue;
      const kin=Folk.member(o,q=>q.marriedFrom===t.id||Folk.kin(q,old)).length>0||Folk.kin(r,old);if(!kin)continue;
      t.overlord=o.id;t.vassalAt=W.time;const s='The ruling house of the '+t.name+' died out with '+old.name+': by the marriage of their houses, the '+t.name+' passed to '+(r?'the '+Polity.title(o,r)+' '+r.name+' of ':'')+'the '+o.name+'.';
      Folk.event(t,s,'politics');Folk.event(o,s,'politics');if(typeof History!=='undefined')History.add(o,'The '+t.name+' passed by inheritance to the '+o.name+'.','politics');return o}return null},
  /* ---------- for the panels ---------- */
  describe(t){const P=this.power(t);return{facs:this.facs(t).map(([id,f])=>({id,name:f.name,power:P[id]||0,op:this.op(t,id)})).sort((a,b)=>b.power-a.power),
    traits:this.traits(t),council:Object.entries(t.council||{}).filter(x=>x[1]).map(([o,id])=>({o,name:POLITY_OFFICES[o].name,p:Folk.byId.get(id)})).filter(x=>x.p),
    decrees:(t.decrees||[]).slice(-4).reverse().map(d=>POLITY_DECREES[d.id].name+' (year '+Folk.year(d.at)+')'),
    regency:t.regency&&{heir:Folk.byId.get(t.regency.heir),regent:Folk.byId.get(t.regency.regent)},
    allies:Object.keys(t.allies||{}).map(id=>Folk.tribes.get(+id)).filter(Boolean),
    rel:Object.entries(t.rel||{}).map(([id,v])=>[Folk.tribes.get(+id),v]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1])}}
};

;
