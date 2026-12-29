/* ---- src/sim/polity.js ---- */
'use strict';
/* ===== Phase 3.7: politics and territory =====
   Government  every tribe is ruled in the way of its age and its customs (POLITY_GOVS): a band under its chief; a
               chiefdom (the chief's family rules) or a council of elders (the headman is chosen); in the Early Medieval
               age a lordship, a council, or temple rule where the faith is strong and the shaman leads; in the Medieval
               age a kingdom (a lord with vassals or a great people), a free town ruled by its council and mayor (a town
               of traders and guilds), or a lordship. The government changes with the age and is recorded.
   Rulers      the rulers keep their titles (chief, headman, lord, king, mayor, high priest). Elected rulers serve a term
               and stand again. In a hereditary government the ruling family is a dynasty ("House of ..."): the heir
               succeeds, but a strong rival may press a claim: the elders uphold the heir, the rival seizes the seat and
               founds a new house, or leads his followers away to found a rival people (a feud: they will not trade).
   Laws        a ruler makes laws (POLITY_LAWS, data like the faith's teachings): blood price, shared hunt, tithe, grain
               tax, market peace, guild charters, forest law, labour for the lord... Each law has effects (taxes,
               contentment, trade, building, hunting, devotion) and fits only some governments; a new government
               repeals the laws it does not keep.
   Taxes       from the Early Medieval age a share of the surplus food goes to the ruler's treasury, and vassals pay
               tribute. The treasury pays for public works (building goes faster), the seat of the ruler (manor, keep,
               castle, town hall) and the court. Heavy taxes, hunger and disputes make people discontent; a discontented
               people is open to claimants and breaks apart more easily.
   Territory   every settled people holds the land round its town or village, further as it grows, ages and builds;
               where two claims meet the border runs between them. Daughter villages founded by a lordship or kingdom
               stay under its rule as vassals; small neighbours that trade with a strong realm may swear fealty to it;
               a vassal may declare itself free when its lord is weak. The borders are drawn on the map (key B).
   Adding a government, a law or a seat: POLITY_GOVS, POLITY_LAWS and POLITY_SEATS below. */

const POLITY_GOVS={
  band:{name:'Band',title:'chief',era:1},
  chiefdom:{name:'Chiefdom',title:'chief',era:2,hereditary:1,seat:['council_lodge']},
  council:{name:'Council of elders',title:'headman',ftitle:'headwoman',era:2,elective:1,term:2,seat:['council_lodge']},
  lordship:{name:'Lordship',title:'lord',ftitle:'lady',era:3,hereditary:1,seat:['manor_house','fortified_manor']},
  theocracy:{name:'Temple rule',title:'high priest',ftitle:'high priestess',era:3,seat:['temple_court']},
  kingdom:{name:'Kingdom',title:'king',ftitle:'queen',era:4,hereditary:1,seat:['keep_square','castle_walled','castle_royal']},
  free_town:{name:'Free town',title:'mayor',era:4,elective:1,term:2,seat:['clock_hall']},
};
/* the seats of rulers: each one replaces the last as the realm grows (Polity.need) */
const POLITY_SEATS=['council_lodge','temple_court','manor_house','fortified_manor','keep_square','castle_walled','castle_royal','clock_hall'];
Object.assign(SHELTER,{
  manor_house:{name:'Manor house',cat:'seat',cap:6,warm:1,cost:{stone:10,wood:8},work:80,foot:2.4,fn:'The house and hall of the lord: justice is done and taxes are counted here.'},
  fortified_manor:{name:'Fortified manor',cat:'seat',cap:8,warm:1,cost:{stone:16,wood:8},work:110,foot:2.6,fn:'The lord\'s house behind a wall and a gate tower.'},
  keep_square:{name:'Keep',cat:'seat',cap:8,warm:1,cost:{stone:20,wood:8},work:140,foot:2.6,fn:'A square stone tower: the seat of the king and the last refuge of the town.'},
  castle_walled:{name:'Castle',cat:'seat',cap:12,warm:1,cost:{stone:30,wood:10},work:200,foot:3.4,fn:'A keep inside a curtain wall with towers: the seat of a kingdom.'},
  castle_royal:{name:'Royal castle',cat:'seat',cap:16,warm:1,cost:{stone:42,wood:14,metal:2},work:280,foot:4,fn:'The great castle of a king with vassals: halls, chapel, towers and a court.'},
  clock_hall:{name:'Town hall',cat:'seat',cap:0,cost:{stone:14,wood:8},work:100,foot:2.4,fn:'The council of the free town meets under its clock; the mayor keeps the town\'s charter here.'},
});
/* laws: w(t,P) how much the ruler wants it now (0: not now), gov: the governments that keep it, mod: its effects */
const POLITY_LAWS={
  blood_price:{name:'Blood price',text:'A killing is paid for in goods to the dead person\'s family, not with another killing.',era:1,w:(t,P)=>1,mod:{content:.04}},
  shared_hunt:{name:'The shared hunt',text:'Meat from every hunt is shared among all the families.',era:1,gov:['band','chiefdom','council'],w:t=>(t.stats.meat||0)>40?1.2:0,mod:{content:.05}},
  elders_judge:{name:'The elders judge',text:'Quarrels go before the elders, and their word ends them.',era:2,gov:['chiefdom','council','lordship','free_town'],w:t=>1,mod:{content:.04,dispute:-.1}},
  family_fields:{name:'Family fields',text:'Every family keeps the strips it tilled, and its children after it.',era:2,w:t=>t.knows&&t.knows.farming?1.3:0,mod:{content:.03,farm:.05}},
  primogeniture:{name:'The eldest inherits',text:'The ruler\'s eldest child succeeds, and no other may claim the seat.',era:2,gov:['chiefdom','lordship','kingdom'],w:t=>1.1,mod:{dispute:-.2}},
  tithe:{name:'Tithe',text:'A tenth of the harvest goes to the gods\' house.',era:3,w:t=>t.faith&&t.faith.dev>.5&&Settle.of(t).some(b=>SHELTER[b.kind].cat==='temple'&&b.done)?1.4:0,mod:{tax:.05,devotion:.02,content:-.02}},
  grain_tax:{name:'Grain tax',text:'A share of every harvest goes to the ruler\'s store.',era:3,gov:['lordship','kingdom','theocracy','free_town'],w:t=>1.5,mod:{tax:.1,content:-.05}},
  corvee:{name:'Labour for the lord',text:'Every family gives days of work to the ruler\'s building.',era:3,gov:['lordship','kingdom'],w:t=>.9,mod:{build:.2,content:-.06}},
  forest_law:{name:'Forest law',text:'The woods are the ruler\'s: no one hunts there without leave.',era:3,gov:['lordship','kingdom'],w:t=>Tech.woods&&Tech.woods(t)?.7:0,mod:{hunt:-.15,content:-.05,tax:.02}},
  market_peace:{name:'Market peace',text:'No one may draw a weapon or settle a feud on a market day.',era:3,w:t=>typeof Town!=='undefined'&&Town.stalls(t).length?1.4:0,mod:{trade:.15,content:.03}},
  hospitality:{name:'Guest right',text:'A stranger who comes in peace is fed and sheltered for three nights.',era:2,w:t=>(t.stats.trades||0)>=2?1.1:0,mod:{trade:.1,content:.02}},
  guild_charter:{name:'Guild charters',text:'Each guild sets its own prices and trains its own apprentices.',era:4,w:t=>t.guilds&&Object.keys(t.guilds).length>=2?1.5:0,mod:{craft:.1,content:.03}},
  town_charter:{name:'Town charter',text:'The townsfolk are free: they choose their council and owe no lord.',era:4,gov:['free_town'],w:t=>2,mod:{trade:.15,content:.06,tax:.04}},
  sanctuary:{name:'Sanctuary',text:'Whoever takes refuge in a holy place may not be harmed.',era:3,w:t=>t.faith&&t.faith.dev>.6?.9:0,mod:{content:.03,devotion:.01}},
  totem_taboo:{name:'The totem\'s peace',text:'No one may hunt or eat the totem animal.',era:1,w:t=>t.culture&&t.culture.totem&&SPECIES[t.culture.totem]?1:0,mod:{content:.02,devotion:.01}},
  levy:{name:'The levy',text:'Every household sends a man to the ruler\'s muster when called.',era:3,gov:['lordship','kingdom'],w:t=>t.members.size>=30?1:0,mod:{content:-.03,guard:1}},
};
Object.assign(FOLK_STATE,{});

const Polity={
  show:true,
  gov(t){return POLITY_GOVS[(t.gov&&t.gov.type)||'band']||POLITY_GOVS.band},
  settled(t){return!!t&&(t.camp.kind==='permanent'||t.camp.kind==='village')},
  title(t,p){const G=this.gov(t);return(p&&p.sex==='F'&&G.ftitle)||G.title},
  /* sum of a law effect */
  mod(t,k){let v=0;for(const id of(t.laws||[])){const L=POLITY_LAWS[id];if(L&&L.mod&&L.mod[k])v+=L.mod[k]}return v},
  has(t,id){return(t.laws||[]).includes(id)},
  /* the government that fits the people now */
  fit(t){const e=t.era||1,her=t.culture&&t.culture.hereditary,F=t.faith,town=typeof Town!=='undefined'&&Town.is(t);
    if(e<2)return'band';if(e<3)return her?'chiefdom':'council';
    const sh=Folk.byId.get(t.shaman),temple=Settle.of(t).some(b=>SHELTER[b.kind].cat==='temple'&&b.done);
    if(F&&F.dev>.8&&temple&&sh&&sh.trait.lead>.55)return'theocracy';
    if(e<4)return her?'lordship':'council';
    if(town&&(t.stats.trades||0)>=8&&t.guilds&&Object.keys(t.guilds).length>=2&&(!her||Math.random()<.35))return'free_town';
    return her&&(this.vassals(t).length||t.members.size>=50)?'kingdom':her?'lordship':town?'free_town':'lordship'},
  setGov(t,type,quiet){const old=t.gov&&t.gov.type;if(old===type)return;const G=POLITY_GOVS[type];t.gov={type,since:W.time};(t.govs||(t.govs=[])).push({type,at:W.time});
    /* the laws the new government does not keep are repealed */
    const gone=(t.laws||[]).filter(id=>POLITY_LAWS[id].gov&&!POLITY_LAWS[id].gov.includes(type));t.laws=(t.laws||[]).filter(id=>!gone.includes(id));
    const ch=Folk.byId.get(t.chief);if(quiet||!old)return;
    Folk.event(t,'The '+t.name+' became a '+G.name.toLowerCase()+(ch?', and '+ch.name+' its '+this.title(t,ch)+({kingdom:' – crowned before the people',free_town:' under the town\'s first charter',theocracy:', the voice of the gods'}[type]||''):'')+'.'+(gone.length?' The old order\'s '+(gone.length>1?'laws':'law')+' – '+gone.map(id=>POLITY_LAWS[id].name.toLowerCase()).join(', ')+' – '+(gone.length>1?'were':'was')+' set aside.':''),'politics');
    if(typeof History!=='undefined')History.add(t,'The '+t.name+' became a '+G.name.toLowerCase()+'.','politics');
    if(G.hereditary&&ch&&!t.dynasty)this.found(t,ch,true)},
  /* dynasties */
  found(t,p,quiet){const name='House of '+(p.name.split(' ')[0]);if(t.dynasty&&t.dynasty.name===name)return;if(t.dynasty)t.dynasty.to=W.time;
    t.dynasty={name,founder:p.name,since:W.time,clan:p.clan};(t.dynasties||(t.dynasties=[])).push(t.dynasty);
    if(!quiet)Folk.event(t,p.name+' founded the '+name+', which now rules the '+t.name+'.','politics')},
  /* succession (called from Folk.chooseChief): returns the person to rule, or null for the old way */
  choose(t,cands,old){const G=this.gov(t),sc=p=>p.trait.lead*1.4+p.skill.hunt*.25+(p.skill.build||0)*.15+Math.min(1,(p.age-18)/20)*.5-(p.age>58?.4:0);
    if(G.elective){const b=cands.slice().sort((a,b)=>sc(b)-sc(a))[0];if(b){t.elected=W.time;b.__how=old&&b.id===old.id?'re-elected':'elected'}return b}
    if(t.gov&&t.gov.type==='theocracy'){const s=Folk.byId.get(t.shaman);if(s&&cands.includes(s))return s}
    if(!G.hereditary||!old)return null;
    const kin=cands.filter(p=>p.father===old.id||p.mother===old.id||Folk.kin(p,old)).sort((a,b)=>this.has(t,'primogeniture')?b.age-a.age:sc(b)-sc(a)),heir=kin[0];
    const rival=cands.filter(p=>!kin.includes(p)).sort((a,b)=>sc(b)-sc(a))[0];
    if(!heir&&typeof Statecraft!=='undefined'){
      /* a child heir: a regent rules until the heir is of age */
      if(t.regency){const h=Folk.byId.get(t.regency.heir);if(h&&!h.dead&&h.age<18){const r=Statecraft.regent(t,h,old);if(r)return r}}
      const child=Folk.member(t,q=>q.age>=3&&q.age<20&&(q.father===old.id||q.mother===old.id||Folk.kin(q,old))).sort((a,b)=>b.age-a.age)[0];
      if(child){const r=Statecraft.regent(t,child,old);if(r)return r}
      /* no heir at all: the people may pass to an allied house that is kin */
      if(Statecraft.inherit(t,old)){const g=cands.slice().sort((a,b)=>sc(b)-sc(a))[0];if(g){g.__how='governor';return g}}}
    if(!heir){if(rival){rival.__how='new house';return rival}return null}
    const n=t.members.size,content=t.content==null?.6:t.content;
    if(rival&&rival.trait.lead>.68&&sc(rival)>sc(heir)+.2&&(t.era||1)>=2&&n>=12&&Math.random()<Math.max(.05,.55*(1-content)+.15+this.mod(t,'dispute'))){
      const r=Math.random();
      if(r<(content<.45?.5:.25)){rival.__how='usurped';rival.__heir=heir.id;return rival}
      if(r<.6&&n>=20){heir.__how='heir';heir.__split=rival.id;return heir}
      heir.__how='upheld';heir.__rival=rival.id;return heir}
    heir.__how='heir';return heir},
  /* after the choice: titles, dynasties, disputes (Folk.chooseChief) */
  crowned(t,p,old,quiet){const how=p.__how;delete p.__how;const G=this.gov(t),T=this.title(t,p),house=t.dynasty;
    if(G.hereditary&&(!t.dynasty||how==='usurped'||how==='new house'))this.found(t,p,true);
    let txt=null;
    if(how==='elected')txt=p.name+' of the '+p.clan+' was chosen '+T+' of the '+t.name+' by the '+(t.gov.type==='free_town'?'town council':'elders')+'.';
    else if(how==='re-elected')txt=p.name+' was chosen '+T+' again.';
    else if(how==='usurped'){const h=Folk.byId.get(p.__heir);txt=p.name+' of the '+p.clan+' pressed a claim against '+(h?h.name:'the heir')+' and seized the seat: '+(house?'the '+house.name+' fell, and ':'')+'the '+t.dynasty.name+' rules the '+t.name+' now.';t.disputes=(t.disputes||0)+1;t.content=Math.max(0,(t.content||.6)-.1);delete p.__heir}
    else if(how==='upheld'){const r=Folk.byId.get(p.__rival);txt=(r?r.name+' claimed the seat, but ':'')+'the elders upheld '+p.name+', heir of the '+(t.dynasty?t.dynasty.name:'ruling family')+', as '+T+'.';t.disputes=(t.disputes||0)+1;delete p.__rival}
    else if(how==='heir'&&p.__split){const r=Folk.byId.get(p.__split);delete p.__split;txt=p.name+' succeeded as '+T+' of the '+(t.dynasty?t.dynasty.name:'ruling family')+'.';
      if(r){const ppl=Folk.member(t),nt=Folk.split(t,ppl,r,true);if(nt){(t.feud||(t.feud={}))[nt.id]=W.time;(nt.feud||(nt.feud={}))[t.id]=W.time;t.disputes=(t.disputes||0)+1;
        Folk.event(t,r.name+' would not bow to '+p.name+' and led '+nt.members.size+' followers away to found the '+nt.name+'. The two peoples are at feud.','politics');if(typeof History!=='undefined')History.add(t,'A quarrel over the succession split the '+t.name+': '+r.name+' founded the rival '+nt.name+'.','politics')}}}
    else if(how==='regent'){const h=t.regency&&Folk.byId.get(t.regency.heir);txt=p.name+' took the seat as regent for '+(h?'the young '+h.name+', '+Math.floor(h.age)+' years old,':'the young heir')+' until the heir comes of age.'}
    else if(how==='came of age'){const R=t.rulers[t.rulers.length-2];txt=p.name+' came of age and took the seat of the '+(t.dynasty?t.dynasty.name:'ruling family')+(R?' from the regent '+R.name:'')+'.'}
    else if(how==='governor'){const o=Folk.tribes.get(t.overlord);txt=p.name+' was set over the '+t.name+' to govern them for the '+(o?o.name:'new overlords')+'.'}
    else if(how==='deposed'||how==='coup'||how==='murder'||how==='seized'){if(G.hereditary)this.found(t,p,true);t.usurpedAt=W.time;txt=null}
    else if(how==='new house')txt=p.name+' of the '+p.clan+' became '+T+': the old ruling family had no heir, and the '+t.dynasty.name+' began.';
    else if(how==='heir'&&G.hereditary)txt=p.name+(old&&(p.father===old.id||p.mother===old.id)?', child of '+old.name+',':'')+' succeeded as '+T+' of the '+t.name+(t.dynasty?' ('+t.dynasty.name+')':'')+'.';
    if(txt&&!quiet)Folk.event(t,txt,'politics');return txt},
  /* a ruler takes the seat outside the ordinary succession: regency handed over, deposition, coup, murder */
  enthrone(t,p,why,oldIn){const old=oldIn||Folk.byId.get(t.chief);if(old&&old.id===p.id){delete p.__how;return}
    const ep=typeof Statecraft!=='undefined'?Statecraft.endReign(t,old):null;if(t.council)for(const o in t.council)if(t.council[o]===p.id)t.council[o]=0;
    if(t.rulers.length&&!t.rulers[t.rulers.length-1].to)t.rulers[t.rulers.length-1].to=W.time;t.chief=p.id;
    t.rulers.push({id:p.id,name:p.name,clan:p.clan,from:W.time,to:0,m:p.mother,f:p.father,title:this.title(t,p),how:why});
    const txt=this.crowned(t,p,old,true);if(txt)Folk.event(t,txt,'politics');if(t.dynasty)t.rulers[t.rulers.length-1].house=t.dynasty.name;
    if(ep&&old)Folk.event(t,old.name+' will be remembered as '+old.name+' '+ep+'.','leader');
    Folk.note(p,'Became '+this.title(t,p)+' of the '+t.name);if(typeof Statecraft!=='undefined')Statecraft.character(t,p)},
  vassals(t){const out=[];for(const o of Folk.tribes.values())if(o.overlord===t.id)out.push(o);return out},
  feud(a,b){return!!(a.feud&&a.feud[b.id]||b.feud&&b.feud[a.id])},
  /* a daughter village of a realm stays under it (Folk.split) */
  onSplit(t,nt){if((t.era||1)>=3&&this.settled(t)&&!(t.feud&&t.feud[nt.id])){nt.overlord=t.id;nt.vassalAt=W.time;Folk.event(t,'The '+nt.name+' remain under the rule of the '+t.name+' and will pay them tribute.','politics')}},
  /* the land held: further as the people grows, ages and builds */
  radius(t){if(!this.settled(t))return 0;const n=t.members.size;return 5+Math.sqrt(n)*1.5+((t.era||1)-1)*2+(typeof Town!=='undefined'&&Town.is(t)?3:0)+(Settle.of(t).some(b=>SHELTER[b.kind].cat==='seat'&&b.done)?2:0)},
  /* build speed: the treasury pays for public works, the labour law adds hands (settlement.js) */
  build(t){return 1+Math.max(0,Math.min(.3,(t.treasury||0)/80))+this.mod(t,'build')+(t.worksUntil&&W.time<t.worksUntil?.25:0)},
  /* what the government asks to be built: the ruler's seat (called from Settle.need) */
  need(t,ppl,mine){const G=this.gov(t);if(!this.settled(t))return null;
    /* a treasury and archive, once there is writing and something to keep in it */
    if((t.era||1)>=3&&t.knows&&t.knows.writing&&(t.treasury||0)>40&&!mine.some(b=>b.kind==='treasury'))return{kind:'treasury',why:'the tribute and the tallies need a strong house'};
    if(!G.seat)return null;const seats=mine.filter(b=>POLITY_SEATS.includes(b.kind)),tr=t.treasury||0;
    const want=G.seat[t.gov.type==='kingdom'?Math.min(G.seat.length-1,(ppl.length>=70&&this.vassals(t).length>=2?2:ppl.length>=50?1:0)):Math.min(G.seat.length-1,(t.era||1)>=4?1:0)];
    const cur=seats.find(b=>G.seat.includes(b.kind));if(cur&&(cur.kind===want||G.seat.indexOf(cur.kind)>=G.seat.indexOf(want)))return null;
    if(seats.some(b=>!b.done))return null;const cost=SHELTER[want].cost,c=Object.values(cost).reduce((a,b)=>a+b,0);if((t.era||1)>=3&&tr<c*.6)return null;   /* the first halls are raised by the people, later seats are paid for */
    const ch=Folk.byId.get(t.chief);
    return{kind:want,why:(ch?'the '+this.title(t,ch)+' '+ch.name:'the ruler')+' wants a seat worthy of the '+G.name.toLowerCase(),replace:cur?cur.id:0}},
  /* every quarter day (from Econ.tick); the real work once a day */
  tick(t,ppl){if(W.time-(t.polT||0)<DAY)return;t.polT=W.time;
    if(!t.gov)this.setGov(t,this.fit(t),true);
    const f=this.fit(t);if(f!==t.gov.type&&(W.time-t.gov.since>YEAR||(t.era||1)>POLITY_GOVS[t.gov.type].era))this.setGov(t,f);
    const G=this.gov(t);if(G.hereditary&&!t.dynasty){const ch=Folk.byId.get(t.chief);if(ch)this.found(t,ch,true)}
    /* elections at the end of a term */
    if(G.elective&&t.chief&&W.time-(t.elected||t.gov.since)>G.term*YEAR){t.elected=W.time;Folk.chooseChief(t,false,true)}
    /* laws: now and then the ruler makes one */
    const L=t.laws||(t.laws=[]),max=2+(t.era||1)+(typeof Institutions!=='undefined'&&!Institutions.off?4:0);
    const SC=typeof Statecraft!=='undefined'?Statecraft:null;
    if(L.length<max&&Math.random()<2/YEAR*DAY*(SC?SC.lawMul(t):1)){const c=Object.entries(POLITY_LAWS).filter(([id,l])=>!L.includes(id)&&(l.era||1)<=(t.era||1)&&(!l.gov||l.gov.includes(t.gov.type))).map(([id,l])=>[id,l.w(t,this)*(SC?SC.tw(t,id):1)*(typeof Institutions!=='undefined'&&!Institutions.off?Institutions.lean(t,id):1)*(.6+Math.random()*.8)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1])[0];
      if(c){L.push(c[0]);if(SC)SC.reign(t,'laws');const ch=Folk.byId.get(t.chief),l=POLITY_LAWS[c[0]];Folk.event(t,(ch?'The '+this.title(t,ch)+' '+ch.name:'The '+t.name)+' made a law – '+l.name.toLowerCase()+': '+l.text.charAt(0).toLowerCase()+l.text.slice(1),'politics')}}
    /* taxes and tribute */
    const days=Econ.days(t,ppl.length),rate=(t.era||1)>=3?.04+this.mod(t,'tax'):this.mod(t,'tax');t.taxRate=rate;
    if((t.treasury||0)<0)t.treasury=0;
    /* the ruler's share of what the people have beyond five days' food: from the store, and in grain. (Until V94 the days counted the
       grain but the share was reckoned from the store alone: a village rich in grain had a tax below nothing, a treasury sinking for
       ever, and with it works that went backwards.) */
    if(rate>0&&days>5){const x=Math.min(10,days-5)*ppl.length*.67*rate*.5*(SC?SC.taxMul(t):1),a=Math.min(x,Math.max(0,t.store-ppl.length*.67*2)),g=Math.min((x-a)/3,(t.res.grain||0)*.1);t.store-=a;if(g>0)t.res.grain-=g;t.treasury=(t.treasury||0)+a+Math.max(0,g)*3}
    if(t.overlord){const o=Folk.tribes.get(t.overlord);if(!o){t.overlord=0}else{const x=(t.treasury||0)*.15+Math.max(0,t.store-ppl.length*.67*6)*.03;t.treasury=Math.max(0,(t.treasury||0)-(t.treasury||0)*.15);t.store-=Math.max(0,t.store-ppl.length*.67*6)*.03;o.treasury=(o.treasury||0)+x;t.tribute=(t.tribute||0)+x}}
    t.treasury=(t.treasury||0)*(Settle.of(t).some(b=>b.kind==='treasury'&&b.done)?.995:SC&&SC.officer(t,'steward')?.99:.985);   /* the court, the guards and the works */
    if(this.mod(t,'devotion')&&t.faith)t.faith.dev=Math.min(1,t.faith.dev+this.mod(t,'devotion')*.1);
    /* contentment */
    const c=.62+this.mod(t,'content')-rate*1.4+(days>4?.08:days<1.5?-.22:0)+(t.faith?t.faith.dev*.08:0)-Math.min(.2,(t.disputes||0)*.03)+(t.overlord?-.05:0);
    if(SC)SC.tick(t,ppl);else t.content=(t.content==null?c:t.content*.85+c*.15);t.content=cl(t.content,0,1);
    if(t.content<.3&&W.time-(t.unrestAt||-1e9)>YEAR){t.unrestAt=W.time;const ch=Folk.byId.get(t.chief);Folk.event(t,'The people of '+t.camp.name+' grumbled against '+(ch?'their '+this.title(t,ch)+' '+ch.name:'their rulers')+(rate>.1?': the taxes are too heavy':days<1.5?': there is not enough to eat':'')+'.','politics')}
    /* a vassal breaks free when its lord is weak */
    if(t.overlord){const o=Folk.tribes.get(t.overlord);if(o&&(o.content<.35||t.members.size>o.members.size*.8)&&Math.random()<.25/YEAR*DAY){t.overlord=0;Folk.event(t,'The '+t.name+' refused their tribute and declared themselves free of the '+o.name+'.','politics');Folk.event(o,'The '+t.name+' broke away from the rule of the '+o.name+'.','politics')}}
    /* a small neighbour that trades with a strong realm swears fealty */
    if((G.hereditary||t.gov.type==='free_town')&&(t.era||1)>=3&&t.content>.5&&!t.overlord&&Math.random()<.3/YEAR*DAY){const R=this.radius(t)*1.8;
      for(const o of Folk.tribes.values()){if(o===t||o.overlord||!this.settled(o)||this.vassals(o).length||this.feud(t,o))continue;if(o.members.size>t.members.size*.5)continue;if(!(t.ties&&t.ties[o.id]>=2))continue;
        if(Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)>R)continue;o.overlord=t.id;o.vassalAt=W.time;const ch=Folk.byId.get(t.chief);
        Folk.event(t,'The '+o.name+' swore fealty to '+(ch?'the '+this.title(t,ch)+' '+ch.name:'the '+t.name)+' and became their vassals.','politics');Folk.event(o,'The '+o.name+' swore fealty to the '+t.name+'.','politics');break}}
    if(W.time-(this.mapT||-1e9)>DAY)this.map()},
  /* ---------- the borders ---------- */
  own:null,cv:null,mapT:-1e9,
  map(){if(!W||!Folk.tribes)return;this.mapT=W.time;const N=W.N;if(!this.own||this.own.length!==N*N){this.own=new Int32Array(N*N);this.sc=new Float32Array(N*N)}
    const O=this.own,S=this.sc;O.fill(0);S.fill(-1e9);
    for(const t of Folk.tribes.values()){const r=this.radius(t);if(!r)continue;const cx=t.camp.x,cy=t.camp.y,R=Math.ceil(r);
      for(let y=Math.max(0,(cy|0)-R);y<=Math.min(N-1,(cy|0)+R);y++)for(let x=Math.max(0,(cx|0)-R);x<=Math.min(N-1,(cx|0)+R);x++){const i=y*N+x;if(W.H[i]<W.sea)continue;const d=Math.hypot(x+.5-cx,y+.5-cy),s=r-d;if(s>0&&s>S[i]){S[i]=s;O[i]=t.id}}}
    let area={};for(let i=0;i<N*N;i++)if(O[i])area[O[i]]=(area[O[i]]||0)+1;for(const t of Folk.tribes.values())t.land=area[t.id]||0;
    this.paint()},
  /* the border canvas: three pixels to a cell, a thin line on every side where the land changes hands (brighter where
     one realm meets another than between a lord and his own vassal), and a faint wash of the people's colour inside */
  paint(){if(!Slices.live()||!this.cv||this.cv.N!==W.N){this.pj=null;Slices.all(this.paintRun())}else this.pj={W,g:this.paintRun()}},   /* while the game is watched a few squares in a picture */
  *paintRun(){const N=W.N,O=this.own,R=3,C=64,E=C*R,col={};if(!this.cv||this.cv.N!==N){if(this.cv)this.cv.shut();this.cv=new Sparse(N,R,E)}const cv=this.cv,im=this.im||(this.im=new ImageData(E,E)),P=im.data;
    const rgb=c=>{if(col[c])return col[c];const h=c.replace('#','');return col[c]=[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
    const realm=o=>{const u=Folk.tribes.get(o);return u?(u.overlord||u.id):0};let bx=0,by=0;
    const put=(x,y,c,a)=>{const k=((y-by)*E+x-bx)*4;if(P[k+3]>=a)return;P[k]=c[0];P[k+1]=c[1];P[k+2]=c[2];P[k+3]=a};
    for(let cy=0;cy<cv.n;cy++)for(let cx=0;cx<cv.n;cx++){const y0=cy*C,x0=cx*C,y1=Math.min(N-1,y0+C),x1=Math.min(N-1,x0+C);let any=0;for(let y=y0;y<y1&&!any;y++)for(let i=y*N+x0,e=y*N+x1;i<e;i++)if(O[i]){any=1;break}
     if(!any){cv.drop(cy*cv.n+cx);continue}yield;P.fill(0);bx=x0*R;by=y0*R;
     for(let y=Math.max(1,y0);y<y1;y++)for(let x=Math.max(1,x0);x<x1;x++){const i=y*N+x,o=O[i];if(!o)continue;const t=Folk.tribes.get(o);if(!t)continue;const c=rgb(t.color),rm=realm(o);
      for(let sy=0;sy<R;sy++)for(let sx=0;sx<R;sx++)put(x*R+sx,y*R+sy,c,22);
      for(const[n,dx,dy]of[[O[i-1],-1,0],[O[i+1],1,0],[O[i-N],0,-1],[O[i+N],0,1]]){if(n===o)continue;const a=n&&realm(n)===rm?120:235;
        for(let s=0;s<R;s++){const px=dx<0?x*R:dx>0?x*R+R-1:x*R+s,py=dy<0?y*R:dy>0?y*R+R-1:y*R+s;put(px,py,c,a)}}}
     cv.put(im,bx,by)}},
  draw(pc){if(!this.show||!this.cv||!W)return;wt();ctx.save();ctx.globalAlpha=pc>14?Math.max(.3,14/pc):1;ctx.imageSmoothingEnabled=true;this.cv.draw(ctx,W.K,Iso.view(1));ctx.restore();ctx.setTransform(1,0,0,1,0,0)},
  /* for the panels */
  describe(t){const G=this.gov(t),ch=Folk.byId.get(t.chief);return{gov:G.name,ruler:ch?(this.title(t,ch).replace(/^./,c=>c.toUpperCase())+' '+ch.name):'none',house:t.dynasty?t.dynasty.name:'',laws:(t.laws||[]).map(id=>POLITY_LAWS[id]),
    tax:t.taxRate||0,treasury:t.treasury||0,content:t.content==null?.6:t.content,overlord:t.overlord&&Folk.tribes.get(t.overlord),vassals:this.vassals(t),land:t.land||0,feud:Object.keys(t.feud||{}).map(id=>Folk.tribes.get(+id)).filter(Boolean)}}
};

;
DV.on('frame',()=>{const J=Polity.pj;if(J&&(J.W!==W||Slices.go(J.g,2)))Polity.pj=null});
