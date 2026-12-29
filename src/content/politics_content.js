/* ---- src/content/politics_content.js ---- */
'use strict';
/* ===== Statecraft content (Phase 3.7b): the data the deeper politics run on =====
   Like the faith content, everything here is plain data: add an entry and it takes part.
   FACTIONS  the groups inside a people whose goodwill a ruler needs: power(t) how much they weigh, base(t) their
             opinion of the ruler before laws and deeds, likes: the ruler's character traits they like (+) or hate (-).
             When a powerful faction is unhappy it acts (act(t,F,S) in statecraft.js: demands, strikes, riots, coups).
   Laws      every law in POLITY_LAWS gets a fac map below: how each faction feels about it.
   TRAITS    a ruler's character, read from the person (trait.kind, spirit, lead, brave) when they take the seat.
             w: how much it makes the ruler want a law or a decree.
   OFFICES   the ruler's council: who is picked, and what the office does.
   DECREES   one-off acts of a ruler: open the granary, a feast, tax relief, endow the temple...
             when(t,S): how much the ruler wants to do it now (0: not now); run(t,S): what happens.
   EPITHETS  the name a ruler is remembered by, from what happened in the reign (t.reign counters). */

const POLITY_FACTIONS={
  elders:{name:'The elders and clan heads',era:1,power:t=>1+Math.min(1.5,(t.clans||[]).length*.25),
    base:t=>{const d=t.dynasty?Math.min(15,(W.time-t.dynasty.since)/YEAR*2):0;return 50+d-(t.usurpedAt&&W.time-t.usurpedAt<YEAR*4?20:0)+(t.gov&&t.gov.type==='council'?12:0)-(t.gov&&t.gov.type==='kingdom'?5:0)},likes:{just:8,wise:10,cruel:-12,ambitious:-6}},
  priests:{name:'The priesthood',era:2,power:t=>t.faith?t.faith.dev*1.6+Settle.of(t).filter(b=>b.done&&/temple|sacred/.test(SHELTER[b.kind].cat)).length*.25+(t.shaman?.4:0):0,
    base:t=>40+(t.faith?t.faith.dev*25:0)+(t.gov&&t.gov.type==='theocracy'?20:0),likes:{pious:18,greedy:-6,cruel:-6}},
  merchants:{name:'Merchants and guilds',era:3,power:t=>(typeof Town!=='undefined'?Town.stalls(t).length*.3:0)+Object.keys(t.guilds||{}).length*.5+Math.min(1.5,(t.stats.trades||0)*.06),
    base:t=>48+Math.min(15,(t.stats.trades||0)*.6)-(t.taxRate||0)*90+(t.gov&&t.gov.type==='free_town'?18:0),likes:{greedy:-14,just:6,wise:6}},
  commons:{name:'The common folk',era:1,power:t=>Math.max(.5,t.members.size/12),
    base:t=>{const days=t.store/Math.max(1,t.members.size*.67);return 52-(t.taxRate||0)*200+(days>5?8:days<1.5?-25:0)-(t.taxRelief&&W.time<t.taxRelief?-10:0)},likes:{just:10,cruel:-14,greedy:-12,generous:12}},
  warriors:{name:'Warriors and the levy',era:3,power:t=>((t.laws||[]).includes('levy')?1.5:.4)+(Settle.of(t).some(b=>b.done&&/keep|castle/.test(b.kind))?.6:0),
    base:t=>45+((t.laws||[]).includes('levy')?10:0),likes:{bold:16,cruel:4,pious:-2}},
};
/* how each faction feels about each law */
const LAW_FAC={
  blood_price:{elders:8,commons:6},shared_hunt:{commons:12,elders:-4,warriors:4},elders_judge:{elders:15,commons:4},family_fields:{commons:10,elders:6},
  primogeniture:{elders:-6,commons:2,warriors:-4},tithe:{priests:20,commons:-8,merchants:-6},grain_tax:{commons:-12,merchants:-4,elders:2},corvee:{commons:-14,elders:-2},
  forest_law:{commons:-12,warriors:8,elders:4},market_peace:{merchants:15,commons:4},hospitality:{merchants:8,commons:2,priests:4},guild_charter:{merchants:18,elders:-4},
  town_charter:{merchants:20,commons:8,elders:-10,warriors:-6},sanctuary:{priests:12,commons:6,warriors:-6},totem_taboo:{priests:8,commons:2},levy:{warriors:15,commons:-8},
  sumptuary:{elders:10,merchants:-12,commons:-2},open_roads:{merchants:14,warriors:-4},trial_by_ordeal:{priests:10,commons:-6,elders:4},council_seat:{elders:12,merchants:6,warriors:-4},
};
/* new laws of the deeper politics */
Object.assign(POLITY_LAWS,{
  sumptuary:{name:'Sumptuary law',text:'Only the ruler\'s house and the clan heads may wear dyed cloth and metal.',era:3,gov:['lordship','kingdom','chiefdom'],w:t=>.6,mod:{content:-.01}},
  open_roads:{name:'Open roads',text:'Traders of every people may come and go on the roads unharmed.',era:3,w:t=>(t.stats.trades||0)>=4?1.2:0,mod:{trade:.15}},
  trial_by_ordeal:{name:'Trial by ordeal',text:'Guilt is judged by fire and water: the gods show the innocent.',era:2,w:t=>t.faith&&t.faith.dev>.55?.8:0,mod:{devotion:.01}},
  council_seat:{name:'A seat at council',text:'The clan heads and the guild masters sit in the ruler\'s council and are heard.',era:3,gov:['lordship','kingdom','free_town','chiefdom'],w:t=>.7,mod:{content:.03,dispute:-.08}},
});
for(const id in LAW_FAC)if(POLITY_LAWS[id])POLITY_LAWS[id].fac=LAW_FAC[id];

const POLITY_TRAITS={
  just:{name:'just',test:p=>p.trait.kind>.64,w:{blood_price:2,elders_judge:2,trial_by_ordeal:.3,pardon:2}},
  cruel:{name:'cruel',test:p=>p.trait.kind<.34,w:{forest_law:2,levy:1.6,corvee:1.6,pardon:.2}},
  pious:{name:'pious',test:p=>p.trait.spirit>.68,w:{tithe:2.5,sanctuary:2,trial_by_ordeal:1.6,endow_temple:3}},
  ambitious:{name:'ambitious',test:p=>p.trait.lead>.76,w:{corvee:1.8,levy:1.5,public_works:2}},
  bold:{name:'bold',test:p=>p.trait.brave>.7,w:{levy:1.6,royal_hunt:3}},
  greedy:{name:'greedy',test:p=>((p.id*7919)%100)<14,w:{grain_tax:2,special_levy:3,feast:.3,open_granary:.4}},
  generous:{name:'generous',test:p=>p.trait.kind>.58&&p.trait.spirit>.5,w:{feast:2.5,open_granary:2.5,tax_relief:2}},
  wise:{name:'wise',test:p=>p.trait.lead>.62&&p.age>40,w:{council_seat:2,open_roads:1.5}},
};
const POLITY_OFFICES={
  steward:{name:'Steward',era:2,fac:'elders',pick:(p,t)=>p.trait.lead*.5+(p.skill.build||0)*.3+(p.role==='scribe'?.4:0)+Math.min(.3,p.age/150),fn:'keeps the treasury: taxes bring in a quarter more and less is wasted'},
  priest:{name:'Court priest',era:2,fac:'priests',need:t=>!!t.shaman,pick:(p,t)=>p.id===t.shaman?9:p.role==='shaman'?2:-1,fn:'speaks for the gods at court: the priesthood thinks better of the ruler'},
  marshal:{name:'Marshal',era:3,fac:'warriors',pick:(p,t)=>p.trait.brave*.6+p.skill.hunt*.4+(p.age<55?.2:0),fn:'leads the levy and the guard: the warriors think better of the ruler'},
  chancellor:{name:'Chancellor',era:3,fac:'elders',need:t=>!!(t.knows&&t.knows.writing),pick:(p,t)=>(p.role==='scribe'?1:0)+p.trait.lead*.4+Math.min(.4,p.age/120),fn:'writes the laws down: laws are made twice as often and decrees cost less'},
  trade_master:{name:'Master of trade',era:3,fac:'merchants',need:t=>typeof Town!=='undefined'&&Town.stalls(t).length>0,pick:(p,t)=>(t.guilds&&Object.values(t.guilds).some(g=>g.master===p.id)?1:0)+p.trait.lead*.3+p.trait.kind*.2,fn:'keeps the market and the weights: merchants think better of the ruler, trade reaches further'},
};
const POLITY_DECREES={
  open_granary:{name:'Opened the granary',when:(t,S)=>S.days<1.6&&(t.treasury||0)>8?3:0,run:(t,S)=>{const x=Math.min(t.treasury,t.members.size*.67*3);t.treasury-=x;t.store+=x;S.mem(t,'commons',18);S.reign(t,'generous');return'opened the stores of the treasury to the hungry: '+Math.round(x)+' meals were given out'}},
  feast:{name:'A feast for the people',when:(t,S)=>(t.treasury||0)>30&&S.content(t)<.55?1.4:(t.treasury||0)>80?.5:0,run:(t,S)=>{t.treasury-=25;S.mem(t,'commons',12);S.mem(t,'elders',5);S.reign(t,'generous');return'held a great feast for all the people at '+t.camp.name}},
  tax_relief:{name:'Tax relief',when:(t,S)=>S.op(t,'commons')<32&&(t.taxRate||0)>.08?1.6:0,run:(t,S)=>{t.taxRelief=W.time+YEAR;S.mem(t,'commons',14);S.mem(t,'elders',-3);S.reign(t,'conceded');return'let the people off half their taxes for a year'}},
  special_levy:{name:'A special levy',when:(t,S)=>(t.treasury||0)<6&&(t.era||1)>=3&&(t.store-t.members.size*2.01)*.25>=2?.8:0,run:(t,S)=>{const x=Math.max(0,t.store-t.members.size*.67*3)*.25;t.store-=x;t.treasury=(t.treasury||0)+x;S.mem(t,'commons',-15);S.mem(t,'merchants',-8);S.reign(t,'greedy');return'raised a special levy: '+Math.round(x)+' went to the treasury, and the people grumbled'}},
  pardon:{name:'A pardon',when:(t,S)=>t.unrestAt&&W.time-t.unrestAt<YEAR?1:0,run:(t,S)=>{S.mem(t,'commons',10);S.mem(t,'elders',-4);S.reign(t,'conceded');return'pardoned all who had spoken against the seat'}},
  endow_temple:{name:'Endowed the temple',when:(t,S)=>(t.treasury||0)>20&&t.faith&&S.op(t,'priests')<55?.9:0,run:(t,S)=>{t.treasury-=15;if(t.faith)t.faith.dev=Math.min(1,t.faith.dev+.06);S.mem(t,'priests',16);S.reign(t,'pious');return'gave gold and land to the gods\' house'}},
  fair:{name:'A great fair',when:(t,S)=>typeof Town!=='undefined'&&Town.stalls(t).length>=3&&(t.treasury||0)>15?.8:0,run:(t,S)=>{t.treasury-=10;S.mem(t,'merchants',14);S.mem(t,'commons',5);t.tradeNext=0;return'proclaimed a great fair: traders from all around were promised safe roads'}},
  royal_hunt:{name:'A royal hunt',when:(t,S)=>(t.era||1)>=3&&S.op(t,'warriors')<55?.6:0,run:(t,S)=>{S.mem(t,'warriors',12);S.mem(t,'commons',-3);return'led a great hunt with the warriors through the ruler\'s woods'}},
  public_works:{name:'Public works',when:(t,S)=>(t.treasury||0)>40&&t.project?1:0,run:(t,S)=>{t.treasury-=20;t.worksUntil=W.time+YEAR/2;S.mem(t,'commons',6);S.reign(t,'built');return'paid labourers from the treasury to hurry the building'}},
};
const POLITY_EPITHETS=[
  ['the Great',R=>R.years>=8&&R.vassals>=2],['the Builder',R=>R.built>=6],['the Lawgiver',R=>R.laws>=4],['the Generous',R=>R.generous>=2],
  ['the Pious',R=>R.pious>=2],['the Cruel',R=>R.crushed>=2],['the Wise',R=>R.conceded>=2&&R.years>=5],['the Peacemaker',R=>R.peace>=1],
  ['the Greedy',R=>R.greedy>=2],['the Bold',R=>R.trait==='bold'&&R.years>=4],['the Just',R=>R.trait==='just'&&R.years>=4],['the Unready',R=>R.years<2&&R.unrest>=1],['the Young',R=>R.ageAt<22],['the Old',R=>R.ageAt>60]];

;
