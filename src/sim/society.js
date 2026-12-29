/* ---- src/sim/society.js ---- */
'use strict';
/* ===== Phase 8.1: the order of society =====
   A people is not a number of heads. Who is heard, who owns the fields, who eats when little is left, who pays and who is paid:
   that is its order, and it is not the same everywhere.
     Orders      SOC_ORDER: a band of kin, a tribe of clans, the herding clans, the lord's estates, the temple's order, the free
                 town, the warriors' rule, the noble houses of the desert. An order is not chosen by age alone: it follows from who rules
                 (polity.js), how the people live (herds or fields, trade, the desert), and what they hold dear (ethnos.js).
                 The same trade has a different standing in each, and some groups do not exist at all in some of them.
     Groups      SOC_CLASS: who belongs where follows from what a person really does and owns: the seat, an office, the altar,
                 the pen, arms, trade journeys made, a craft, fields of one's own, or nothing but two hands. Nobody is put in
                 a group by a table of shares. p.cl is the person's group.
     Land        a field belongs to someone (b.ld: the household) once a people holds fields by family, or lives under lords.
                 A household with nothing sells its field to one that has more than it needs; that is how landowners and
                 tenants come about. Whoever owns a field takes part of its harvest, whoever only works it keeps the rest.
     Income      what a household earns comes from what really happened: the harvest, the price of bread and tools, the goods
                 traded, the treasury that pays officials, scribes and soldiers (and is emptied by it), the gifts to the altar.
                 It becomes the wealth of the household (Urban.households, b.hh.w), and wealth is spent again.
     Rank        when stores run low the high eat first, where the order is of that kind; the bands and clans share.
     Wants       every group needs other things (SOC_WANT, all read from the world). What it lacks for long becomes a
                 grievance (t.soc.G), and that is what its spokesmen bring before the ruler (Statecraft.op).
     Influence   standing, number and wealth of a group: how much its voice counts among the factions (Statecraft.power).
   State: t.soc={o order, at, C:{group:{n,w wealth,l living,i income,v influence}}, G:{group:{g grievance,why,at}}, H:{household: last known}, L history}
   Everything is counted once a day, people after people; nothing here runs every frame. */
const SOC_CLASS={
  ruler:{name:'Ruling house',one:'Of the ruling house',col:'#d9a92f',fac:'elders',does:'rules, judges, receives',lives:'from the treasury',owes:'bread in hunger, judgement in quarrels, a sword in war',may:'make laws and give offices',want:['treasury','peace','quiet']},
  noble:{name:'Nobles',one:'Noble',col:'#a8423c',fac:'elders',does:'hold land and honours',lives:'from the fields others till for them, and from their houses\' trade',owes:'counsel and arms',may:'take offices, marry into ruling houses',want:['council','lowtax','order','land']},
  land:{name:'Landowners',one:'Landowner',col:'#8a6a2a',fac:'elders',does:'own more fields than they can till',lives:'from their share of the harvest',owes:'taxes in grain',may:'buy more land, rise among the first families',want:['harvest','lowtax','peace','order']},
  elder:{name:'Elders and clan heads',one:'Among the elders',col:'#8f8574',fac:'elders',does:'speak for their clans',lives:'from what their families bring',owes:'judgement and memory',may:'choose or bind the chief',want:['heard','bread','order']},
  official:{name:'Officials',one:'In office',col:'#5a7fa8',fac:'elders',does:'keep the treasury, the seals and the peace',lives:'from the treasury',owes:'the ruler\'s business',may:'rise in the ruler\'s favour, and now and then help themselves',want:['pay','quiet','bread']},
  cleric:{name:'Those of the altar',one:'Of the altar',col:'#e8dcb8',fac:'priests',does:'keep the rites, heal, bury',lives:'from gifts and the tithe',owes:'prayer for all',may:'speak to rulers as no one else may',want:['faith','bread','peace']},
  scholar:{name:'Scholars and scribes',one:'Of the pen',col:'#7a5aa8',fac:'priests',does:'write, reckon, teach',lives:'from the treasury and from those who need letters',owes:'records and advice',may:'take offices',want:['pay','books','peace']},
  merchant:{name:'Merchants',one:'Merchant',col:'#d07a2c',fac:'merchants',does:'carry goods from where they are cheap to where they are dear',lives:'from the difference',owes:'dues at gates and markets',may:'grow richer than nobles',want:['roads','market','lowtax','peace']},
  soldier:{name:'Soldiers',one:'Under arms',col:'#7a8494',fac:'warriors',does:'guard, march, fight',lives:'from the treasury and from booty',owes:'obedience',may:'win a name, and sometimes land',want:['pay','bread','honour']},
  craft:{name:'Craftspeople',one:'Of a craft',col:'#b8693a',fac:'merchants',does:'work metal, clay, wood and stone',lives:'from what their work is worth in the market',owes:'taxes, and good work',may:'become master of a guild',want:['stuff','market','lowtax','bread']},
  farmer:{name:'Free farmers',one:'Free farmer',col:'#6f9a4a',fac:'commons',does:'till their own fields, keep their own animals',lives:'from their own harvest',owes:'taxes, and arms when called',may:'buy a second field',want:['harvest','lowtax','peace','roof']},
  peasant:{name:'Peasants',one:'Tenant peasant',col:'#9aa04a',fac:'commons',does:'till fields that belong to others',lives:'from what is left after the owner\'s share',owes:'rent, taxes and days of work for the lord',may:'save for a field of their own',want:['bread','share','roof','lowtax']},
  labour:{name:'Labourers',one:'Of the labouring people',col:'#8c7a6a',fac:'commons',does:'fell, dig, carry, build, gather',lives:'from day to day, by what a day\'s work buys',owes:'whatever hands can do',may:'learn a craft, find a field',want:['wage','bread','roof','quiet']},
  kin:{name:'Kinfolk',one:'One of the kin',col:'#7f9a72',fac:'commons',does:'hunt, gather and keep the fire together',lives:'from what is shared at the fire',owes:'their share to all',may:'become whatever they are good at',want:['bread','peace','sharing']},
  dependent:{name:'Dependants',one:'Dependant',col:'#77706a',fac:'commons',does:'work for richer kin',lives:'from the goodwill of others',owes:'service',may:'be given a field or animals',want:['bread','sharing','roof']},
  unfree:{name:'The unfree',one:'Unfree',col:'#4f4a48',fac:'',does:'work for others',lives:'from what they are given',owes:'everything',may:'be bought free, freed, or flee',want:['freedom','bread']},
};
/* st: the standing of a group (0..100); as: who counts as whom where a group does not exist; feed: how far rank comes before need at the store (0 all alike);
   rent: the owner's share of a tenant's harvest; free: those who pay no tax */
const SOC_ORDER={
  kin:{name:'A band of kin',text:'Everyone is somebody\'s cousin. The old are listened to, one of them speaks first, and nobody owns more than they can carry.',
    st:{ruler:62,elder:58,cleric:56,kin:50,unfree:8},as:{noble:'elder',official:'elder',scholar:'cleric',land:'kin',merchant:'kin',soldier:'kin',craft:'kin',farmer:'kin',peasant:'kin',labour:'kin',dependent:'kin'},feed:0,rent:0,free:[],w:{ruler:'The chief\'s fire'}},
  clans:{name:'A tribe of clans',text:'The clans stand side by side, their heads sit in council, and who has much gives much. Those who have nothing work for their richer kin.',
    st:{ruler:78,elder:70,cleric:66,soldier:58,craft:54,farmer:50,kin:46,dependent:26,unfree:8},as:{noble:'elder',official:'elder',scholar:'cleric',land:'elder',merchant:'kin',peasant:'dependent',labour:'kin'},feed:.12,rent:.1,free:[],w:{ruler:'The chief\'s house',farmer:'Free tillers and herders',craft:'Smiths and makers',soldier:'Warriors'}},
  herders:{name:'The herding clans',text:'Wealth walks on four legs. The families with the great herds lead, the others watch their animals for a share of the young.',
    st:{ruler:80,land:72,elder:66,cleric:60,soldier:66,craft:42,farmer:52,merchant:50,kin:44,dependent:28,unfree:8},as:{noble:'land',official:'elder',scholar:'cleric',peasant:'dependent',labour:'kin'},feed:.15,rent:.12,free:[],w:{ruler:'The first herd-owner\'s house',land:'Owners of great herds',farmer:'Free herders',dependent:'Herdsmen of other people\'s animals',soldier:'Riders'}},
  manor:{name:'Lords and estates',text:'The land belongs to the lord and his great families, and most of those who till it do not own it. Birth counts for more than wealth.',
    st:{ruler:98,noble:88,cleric:78,official:70,land:66,scholar:56,soldier:54,merchant:48,craft:42,farmer:36,peasant:20,labour:16,unfree:4},as:{elder:'land',kin:'labour',dependent:'labour'},feed:.55,rent:.36,free:['ruler','noble','cleric']},
  temple:{name:'The order of the temple',text:'The gods own the land, and their servants administer it. Those of the altar come first, and the storehouse of the temple feeds the poor.',
    st:{ruler:98,cleric:90,official:74,scholar:74,noble:62,land:54,soldier:48,craft:46,merchant:42,farmer:42,peasant:28,labour:22,unfree:6},as:{elder:'cleric',kin:'labour',dependent:'labour'},feed:.25,rent:.28,free:['ruler','cleric','scholar']},
  burgher:{name:'A town of citizens',text:'No lord sits here. Whoever has a house, a workshop or ships has a voice, and the richest have the loudest.',
    st:{ruler:80,merchant:80,land:70,official:66,craft:62,scholar:64,cleric:60,noble:56,soldier:42,farmer:42,peasant:26,labour:24,unfree:5},as:{elder:'land',kin:'labour',dependent:'labour'},feed:.3,rent:.25,free:[],w:{ruler:'The first citizen\'s house',land:'Patricians',craft:'Guild masters and craftspeople',labour:'Day labourers'}},
  warriors:{name:'The rule of arms',text:'The sword decided who sits on the seat, and it decides much else. Soldiers are fed first, and everybody else works for them.',
    st:{ruler:98,soldier:82,noble:78,official:66,cleric:58,land:58,craft:50,scholar:42,merchant:40,farmer:36,peasant:20,labour:18,unfree:4},as:{elder:'land',kin:'labour',dependent:'labour'},feed:.5,rent:.33,free:['ruler','noble','soldier'],w:{noble:'Warrior houses'}},
  houses:{name:'The great houses',text:'A few houses with white walls hold the wells, the date groves and the caravans. They trade, and never carry anything themselves.',
    st:{ruler:98,noble:90,cleric:72,merchant:66,official:68,soldier:58,scholar:60,land:58,craft:46,farmer:36,peasant:22,labour:18,unfree:4},as:{elder:'land',kin:'labour',dependent:'labour'},feed:.45,rent:.34,free:['ruler','noble'],w:{noble:'The great houses',merchant:'Caravan traders',farmer:'Free gardeners of the oasis',peasant:'Tenants of the oasis'}},
};
const SOC_GOV={band:'kin',chiefdom:'clans',council:'clans',confederation:'clans',lordship:'manor',kingdom:'manor',empire:'manor',constitutional:'manor',theocracy:'temple',free_town:'burgher',republic:'burgher',oligarchy:'burgher',merchant_republic:'burgher',democracy:'burgher',military:'warriors'};
/* what a culture holds dear lifts those who do it */
const SOC_VALUE={martial:'soldier',mercantile:'merchant',pious:'cleric',learned:'scholar',traditional:'elder'};
const SOC_CRAFT={smith:1,potter:1,toolmaker:1,miner:.6};
/* the wants: [how far it is met 0..1, said when it is not] */
const SOC_WANT={
  bread:(t,X)=>[cl(1.15-(X.hung||0)*1.5)*.7+cl(X.days/3)*.3,'there is not enough to eat'],
  harvest:(t,X)=>[cl(X.harv*.9),'the harvests are poor'],
  lowtax:(t,X)=>[X.exempt?1:cl(1-(t.taxRate||0)*4.6*(t.taxRelief&&W.time<t.taxRelief?.5:1)),'the taxes are heavy'],
  peace:(t,X)=>[X.war?.15:t.raidT&&W.time-t.raidT<YEAR?.45:1,'there is war'],
  order:(t,X)=>[cl(1-(t.crime||0)*.5-(t.unrestAt&&W.time-t.unrestAt<YEAR*.7?.35:0)),'there is no order'],
  quiet:(t,X)=>[cl((t.content==null?.6:t.content)*1.5),'the ruler is not loved'],
  treasury:(t,X)=>[cl((t.treasury||0)/Math.max(6,X.n*.45)),'the treasury is empty'],
  council:(t,X)=>[(t.laws||[]).includes('council_seat')||X.off>=2?1:.4,'no one asks their counsel'],
  land:(t,X)=>[X.fields?cl(X.own/X.fields*2.2):.6,'their land has shrunk'],
  heard:(t,X)=>[(t.laws||[]).some(l=>l==='elders_judge'||l==='council_seat')||t.gov&&t.gov.type==='council'?1:.5,'the elders are not heard'],
  pay:(t,X)=>[X.pay,'they are not paid'],
  faith:(t,X)=>[cl((t.faith?t.faith.dev||0:0)*1.35+((t.laws||[]).includes('tithe')?.15:0)),'the gods are neglected'],
  books:(t,X)=>[t.knows.books||X.lib?1:t.knows.writing?.65:.4,'there are no books'],
  roads:(t,X)=>[X.road,'the roads are not safe'],
  market:(t,X)=>[cl(X.stalls*.35+(t.stats.trades||0)*.04+((t.laws||[]).includes('market_peace')?.2:0)),'there is no proper market'],
  honour:(t,X)=>[cl(.45+Ethnos.v(t,'martial')*.6+(X.war?.2:0)),'nobody honours them'],
  stuff:(t,X)=>[cl(.35+Math.min(1,((t.res.metal||0)+(t.res.wood||0)*.12+(t.res.stone||0)*.1)/Math.max(2,X.n*.12))*.65),'there is nothing to work with'],
  roof:(t,X)=>[X.roof==null?.7:X.roof,'they have no decent roof'],
  share:(t,X)=>[cl(1.25-Society.rent(t,X.O)*2.1-((t.laws||[]).includes('corvee')?.25:0)),'the owners take too much'],
  wage:(t,X)=>[cl(X.wage*.85),'a day\'s work buys too little'],
  sharing:(t,X)=>[cl(1.1-Math.max(0,X.gini-.18)*1.7+((t.laws||[]).includes('shared_hunt')?.15:0)),'some have much and give little'],
  freedom:()=>[0,'they are not free'],
};
const Society={
  off:0,acc:0,nid:1,stats:{orders:0,sold:0,rent:0,paid:0,waited:0},
  reset(){this.acc=0;this.nid=1;this.stats={orders:0,sold:0,rent:0,paid:0,waited:0}},
  of(t){return t.soc||(t.soc={o:'',at:W.time,C:{},G:{},H:{},L:[],X:null})},
  order(t){return SOC_ORDER[t&&t.soc&&t.soc.o]||SOC_ORDER.kin},
  name(t,c){const O=this.order(t);return O.w&&O.w[c]||SOC_CLASS[c].name},
  settled(t){return t.camp.kind==='village'||t.camp.kind==='permanent'},
  /* ---------- which order ---------- */
  fit(t){const g=t.gov?t.gov.type:'band';let o=SOC_GOV[g]||'kin';if(o==='kin'||!this.settled(t)&&(t.era||1)<3)return'kin';if((t.era||1)<2)return'kin';
    if(typeof Nobles!=='undefined'&&!Nobles.off&&Nobles.is(t)&&(o==='manor'||o==='warriors'))return'houses';
    if(o==='clans'){const f=Settle.of(t).filter(b=>b.kind==='field').length,h=Herd.of(t).length;if(h>=8&&h>f*3.2)return'herders'}
    return o},
  /* standing: the order's, bent by what the culture holds dear and by how strong the faith is */
  st(t,c){const O=this.order(t);let v=O.st[c];if(v==null)return 30;for(const k in SOC_VALUE)if(SOC_VALUE[k]===c)v+=(Ethnos.v(t,k)-.5)*22;if(c==='cleric'&&t.faith)v+=((t.faith.dev||0)-.5)*10;return cl(v,2,100)},
  /* ---------- who belongs where ---------- */
  hh(p){const b=p.home&&Settle.byId.get(p.home);return b&&b.hh||null},
  raw(p,t,h){if(p.thrall)return'unfree';if(p.id===t.chief||h&&h.head===t.chief&&(p.partner===t.chief||p.mother===t.chief||p.father===t.chief))return'ruler';if(p.nb)return'noble';if(p.rank8==='noble')return'noble';
    if(p.id===t.shaman||p.role==='shaman'||p.role==='priest'||p.novice)return'cleric';
    if(t.council)for(const k in t.council)if(t.council[k]===p.id)return'official';
    if(p.role==='scribe')return'scholar';if(p.rg||p.sol&&p.sol.full)return'soldier';
    if((p.trades||0)>=2&&W.time-(p.tradeAt||0)<YEAR*7)return'merchant';
    const land=h?h.land||0:0;if(h&&h.head===p.id&&land>=2+(h.n>7?1:0))return'land';
    if(p.role==='elder'&&(t.era||1)<3&&(p.fame>.1||this.head(t,p)))return'elder';
    if(SOC_CRAFT[p.role])return'craft';
    if(p.role==='farmer'||p.role==='herder')return land>0||!t.landed?'farmer':'peasant';
    if(land>0)return'farmer';if(h&&h.till&&t.landed)return'peasant';
    if((t.era||1)<3)return h&&h.w<.45&&h.n>1?'dependent':'kin';
    return'labour'},
  /* the oldest of a clan speaks for it */
  head(t,p){const H=t.soc&&t.soc.heads;return!!(H&&H[p.clan]===p.id)},
  cls(p,t,h){const O=this.order(t);return this.norm(O,this.raw(p,t,h))},
  norm(O,c){if(O.st[c]==null)c=O.as[c]||'kin';if(O.st[c]==null)c=O.st.labour!=null?'labour':'kin';return c},
  /* ---------- land ----------
     who holds a field: a household by its id (hh.id). Before families hold fields they are everybody's. */
  held(t){return this.settled(t)&&((t.era||1)>=3||(t.laws||[]).includes('family_fields'))},
  land(t,HH){const F=Settle.of(t).filter(b=>b.kind==='field'&&b.done&&!b.gone),O=this.order(t),on=this.held(t);for(const h of HH.values())h.land=0;if(!on){t.landed=0;for(const f of F)if(f.ld)f.ld=0;return F}
    const first=!t.landed;t.landed=1;const free=[];for(const f of F){const h=f.ld&&HH.get(f.ld);if(h)h.land++;else{f.ld=0;free.push(f)}}
    if(!free.length||!HH.size)return F;const L=[...HH.values()].filter(h=>h.can);if(!L.length)return F;
    /* under lords the first fields go to the seat and the great; elsewhere to those who till */
    const top=/^(manor|houses|warriors)$/.test(this.of(t).o),want=(h,f)=>{const c=h.cl;let v=c==='farmer'||h.till?(top?1.6:3)-h.land*1.6:.4-h.land;if(top)v+=(c==='ruler'?2.6:c==='noble'?2.1:c==='land'?.9:0)-(c==='peasant'||c==='labour'?1.6:0)+h.w*.12;else if(O===SOC_ORDER.temple)v+=(c==='cleric'?2.4:0);else v+=h.w*.06;const b=h.b;return v-(b?Math.hypot(b.x-f.x,b.y-f.y)*.03:0)};
    for(const f of free){let b=null,s=-1e9;for(const h of L){const v=want(h,f)+(first?0:Math.random()*.5);if(v>s){s=v;b=h}}if(b){f.ld=b.id;b.land++}}
    return F},
  /* a household in need sells to one that has more than enough */
  market(t,F,HH){if(!t.landed||F.length<2||Math.random()>.4)return;const S=[...HH.values()].filter(h=>h.land>0&&h.w<.35&&(h.poor=(h.poor||0)+1)>6);for(const h of HH.values())if(h.w>=.35)h.poor=0;if(!S.length)return;
    const s=S[Math.random()*S.length|0],B=[...HH.values()].filter(h=>h!==s&&h.can&&h.w>3.2&&h.cl!=='unfree').sort((a,b)=>(b.w-b.land*.5)-(a.w-a.land*.5))[0];if(!B)return;const f=F.find(f=>f.ld===s.id);if(!f)return;
    f.ld=B.id;s.land--;B.land++;B.w-=1.3;s.w+=1.3;s.poor=0;this.stats.sold++;const p=Folk.byId.get(s.head),q=Folk.byId.get(B.head);if(!p||!q)return;Folk.note(p,'Sold a field to '+q.name+' to feed the house');Folk.note(q,'Bought the field of '+p.name);
    if(!s.land)Doings.say(t,'landsold',YEAR*3,'In need, '+p.name+' of '+t.camp.name+' sold the last field of the family to '+q.name+', and works it now for a share of the grain.','economy')},
  /* the harvest of one field: the owner's part, the tiller's part (from Farm.work) */
  harvest(t,f,p,y){if(this.off||!t.soc)return;const O=this.order(t),wk=this.hh(p),own=f.ld?this.house(t,f.ld):null,v=y*.022;t.soc.yl=(t.soc.yl||0)*.9+y*.1;if(!own){if(wk)wk.w=Math.min(10,wk.w+v*.35);return}
    if(own===wk){own.w=Math.min(10,own.w+v);return}const r=this.rent(t,O)||.2;own.w=Math.min(10,own.w+v*r*1.3);if(wk)wk.w=Math.min(10,wk.w+v*(1-r)*.45);this.stats.rent++},
  /* the owners' part of the grain (mobility.js: a ruler may set a limit to it) */
  rent(t,O){return(O||this.order(t)).rent||0},
  house(t,id){for(const b of Settle.of(t))if(b.hh&&b.hh.id===id)return b.hh;return null},
  /* ---------- a household keeps its name when it moves: what it had goes along (from Urban.households) ---------- */
  moved(t,h,p){const S=this.of(t);if(this.off)return;const o=p.hid&&S.H[p.hid],oh=o&&Folk.byId.get(o.head);if(o&&(o.head===p.id||!oh||oh.dead||oh.home===p.home)&&!this.house(t,p.hid)){h.w=o.w;h.id=p.hid;h.heirs=o.heirs||0;h.since=o.since||h.since;delete S.H[p.hid];return}
    /* a young couple: something from the parents' house to begin with */
    for(const q of[p,Folk.byId.get(p.partner)]){if(!q)continue;for(const k of[q.father,q.mother]){const a=k&&Folk.byId.get(k),ah=a&&a.tribe===t.id&&this.hh(a);if(ah&&ah!==h&&ah.w>1){const g=ah.w*.14;ah.w-=g;h.w+=g;break}}}},
  /* ---------- what a household earns in a quarter of a day (from Urban.households) ---------- */
  gain(t,h,G,R){const S=this.of(t),X=S.X;if(this.off||!X||!X.i)return null;let v=0;for(const p of G){const c=SOC_CLASS[p.cl]?p.cl:'kin',i=X.i[c]||0,s=.65+Math.max(p.skill.craft||0,p.skill.farm||0,p.skill.hunt||0)*.6;v+=i*(c==='ruler'||c==='noble'||c==='land'?h.head===p.id?1:.15:s)*(p.sick>.2||p.jail?.4:1)}
    const O=this.order(t),c=h.cl,tax=O.free.includes(c)?0:(t.taxRate||0)*(t.taxRelief&&W.time<t.taxRelief?.5:1);v*=1-tax*(h.land||c==='craft'||c==='merchant'?1.6:1);return v-.009*R.length-.013*h.w-(X.days<1?.05*(1-O.feed+O.feed*(1-this.st(t,c)/100)*2):0)},
  /* ---------- the store: who eats first ----------
     In a hierarchy the first families are served first while the store is low; no one stands by while someone is dying. */
  eats(p,t){if(this.off||!t||!t.soc||p.age<12||p.hp<.5)return true;const O=this.order(t);if(!(O.feed>0))return true;const n=t.members.size*.67,d=t.store/Math.max(1,n);if(d>1.1)return true;const s=(SOC_CLASS[p.cl]?this.st(t,p.cl):40)/100,need=O.feed*(1-s)*.55*((t.laws||[]).includes('shared_hunt')?.4:1);if(d>=need)return true;this.stats.waited++;return false},
  /* ---------- once a day, one people ---------- */
  day(t){const S=this.of(t),ppl=Folk.member(t),n=ppl.length;if(!n)return;const B=Settle.of(t),M=t.mkt||{},o=this.fit(t);
    if(o!==S.o)this.turn(t,S,o);const O=this.order(t);
    /* clan heads */
    if((t.era||1)<3||O.st.elder!=null){const H=S.heads={},A={};for(const p of ppl)if(p.age>=40&&!(A[p.clan]>=p.age)){A[p.clan]=p.age;H[p.clan]=p.id}}else S.heads=null;
    /* households */
    const HH=new Map();for(const b of B){const h=b.hh;if(!h||!b.done)continue;if(!h.id||HH.has(h.id))h.id=this.nid++;h.b=null;HH.set(h.id,h);const p=Folk.byId.get(h.head);h.can=p&&!p.dead&&!p.thrall?1:0;h.till=0}/* whose fields: before anyone is counted */
    const X=S.X={n,O,days:Econ.days(t,n),war:War.of(t).length>0,gini:t.urb?t.urb.gini||0:0,stalls:0,lib:0,off:0,fields:0,own:0,harv:1,wage:1,road:1,pay:1,i:null};
    for(const b of B){if(!b.done)continue;if(b.kind==='market_stall')X.stalls++;else if(b.kind==='library'||b.kind==='scriptorium')X.lib=1}
    /* the head's place is the household's: worked out with last day's land, then the land, then everyone */
    for(const b of B){const h=b.hh;if(!h||!b.done||!HH.has(h.id))continue;for(const id of b.res||[]){const p=Folk.byId.get(id);if(p&&p.role==='farmer')h.till=1;if(p)p.hid=h.id}const p=Folk.byId.get(h.head);h.cl=p?this.cls(p,t,h):'kin'}
    const at=new Map();for(const b of B)if(b.hh)at.set(b.hh,b);for(const h of HH.values())h.b=at.get(h);const F=this.land(t,HH);this.market(t,F,HH);for(const h of HH.values())delete h.b;
    const C={};let hung=0,adults=0;
    for(const p of ppl){const h=this.hh(p);if(p.age<14)continue;adults++;let c=this.cls(p,t,h);/* a grown child or a wife without a trade of her own counts with the house, as far as the house is something */
      if(h&&h.cl&&h.head!==p.id&&/^(labour|kin|peasant|dependent|farmer)$/.test(c)&&O.st[h.cl]!=null&&!/^(official|soldier|scholar|cleric|elder)$/.test(h.cl)&&(p.id===h.mate||p.mother===h.head||p.father===h.head)&&this.st(t,h.cl)>this.st(t,c))c=h.cl;
      if(p.cl!==c)this.became(p,t,c)}
    for(const p of ppl){if(p.age<14){const h=this.hh(p),m=Folk.byId.get(p.mother);const c=p.thrall?'unfree':h&&h.cl||m&&m.cl||'kin';p.cl=this.norm(O,c)}
      const c=C[p.cl]||(C[p.cl]={n:0,a:0,w:0,f:0,h:0,r:0,j:0,wn:0}),h=this.hh(p);c.n++;if(p.age>=14)c.a++;c.f+=p.hunger>.55?Math.min(1,(p.hunger-.55)*2.6):0;c.h+=p.hp*(p.sick>.1?.6:1);c.j+=p.fun==null?.5:p.fun;const b=p.home&&Settle.byId.get(p.home);
      c.r+=b?cl(.45+(SHELTER[b.kind].warm||.3)*.5-(b.dmg||0)*.8-Math.max(0,(b.res?b.res.length:0)/(Settle.def(b).cap||4)-1)*.4):p.trip||p.war||p.ship||p.trade?.6:.12;if(h){c.w+=h.w;c.wn++}hung+=p.hunger>.7?1:0}
    X.hung=hung/n;X.fields=F.length;for(const f of F){const h=f.ld&&HH.get(f.ld);if(h&&/^(noble|ruler|land)$/.test(h.cl))X.own++}for(const k in t.council||{})if(t.council[k])X.off++;
    /* what each group's work is worth today */
    this.worth(t,S,X,C,M,adults);
    /* living, influence, grievances */
    let sum=0;const G=S.G;for(const k in C){const c=C[k],w=c.wn?c.w/c.wn:.6;c.w=+w.toFixed(2);const l=cl((1-c.f/c.n)*.34+c.r/c.n*.2+c.h/c.n*.2+Math.min(1,w/4.5)*.18+c.j/c.n*.08);c.l=+l.toFixed(3);c.i=+((X.i[k]||0)*100).toFixed(1);c.v=Math.pow(c.a||.5,.75)*Math.pow(this.st(t,k)/50,1.7)*(.7+Math.min(1.6,w*.16));if(k==='unfree')c.v*=.1;sum+=c.v;X.roof=c.r/c.n;X.exempt=O.free.includes(k);X.pay=k==='soldier'?(t.mil&&t.mil.pay!=null?cl(t.mil.pay):.8):X.due?X.paid:1;
      let worst=null,s=0,W0=0;const L=SOC_CLASS[k].want;L.forEach((q,i)=>{const[v,why]=SOC_WANT[q](t,X),wt=1-i*.16;s+=v*wt;W0+=wt;if(!worst||v<worst[0])worst=[v,why,q]});const miss=cl((1-s/W0)*.75+(1-worst[0])*.35+(l<.45?(.45-l)*.9:0)-(l>.72?.08:0)),g=G[k]||(G[k]={g:miss*.6,why:'',at:W.time});g.g+=(miss-g.g)*(miss>g.g?.045:.035);g.g=+g.g.toFixed(4);g.why=worst[0]<.62?worst[1]:'';g.k=worst[0]<.62?worst[2]:'';if(g.g<.45)g.at=W.time;delete c.f;delete c.h;delete c.r;delete c.j;delete c.wn}
    for(const k in C){C[k].v=+(C[k].v/(sum||1)).toFixed(3)}for(const k in G)if(!C[k])delete G[k];S.C=C;X.O=null;
    /* households without a house for now */
    for(const h of HH.values()){S.H[h.id]={head:h.head,w:+h.w.toFixed(2),heirs:h.heirs||0,since:h.since,at:W.time}}for(const k in S.H)if(W.time-S.H[k].at>YEAR*1.5)delete S.H[k];
    this.voice(t,S)},
  /* what a day of each group's work is worth, from what really happened (per grown person and quarter of a day) */
  worth(t,S,X,C,M,adults){const n=X.n,P=M.p||{},wage=X.wage=cl(M.real==null?.9:M.real,.2,1.8),harv=X.harv=X.fields?cl((S.yl||(X.days>3?18:11))/19,.25,1.6):cl(X.days/3,.3,1.2),avg=(a,b,c)=>((P[a]||1)+(P[b]||1)+(P[c]||1))/3,goods=cl(avg('tools','cloth','luxury')*.55+Math.min(.5,X.stalls*.12)+(M.made?.1:0)+(t.knows.guilds?.12:0),.4,1.7);
    let tr=0;for(const k in M.ex||{})for(const o in M.ex[k])tr+=M.ex[k][o]*(TRADE_VAL[k]||1);tr=cl(tr/Math.max(12,n*1.1),.15,1.7);X.trade=tr;
    let rd=0,rn=0;if(typeof Routes!=='undefined'&&!Routes.off)for(const r of Routes.L)if(r.a===t.id||r.b===t.id){rn++;rd+=r.st==='cut'?0:r.st==='unsafe'?.35:1-(r.risk||0)*.6}X.road=rn?rd/rn:(t.stats.trades||0)>1?.75:.6;
    /* those the treasury keeps: officials and scholars, as far as it reaches (soldiers: military.js) */
    const pay=c=>(C[c]?C[c].a:0),due=(pay('official')*.16+pay('scholar')*.12)*((t.era||1)>=3?1:0),x=Math.min(due,(t.treasury||0)*.25);X.due=due;if(due>0){t.treasury-=x;this.stats.paid+=x;Econ.flow(t,'coin',0)}const pk=due>0?x/due:.7;S.pk=S.pk==null?pk:S.pk*.8+pk*.2;X.paid=S.pk;
    const mp=t.mil&&t.mil.pay!=null?cl(t.mil.pay):.7,dev=t.faith?t.faith.dev||0:0,tit=(t.laws||[]).includes('tithe'),food=cl(X.days/2.5,.2,1.3);
    X.i={ruler:.09+Math.min(.12,(t.treasury||0)/Math.max(10,n)*.05),noble:.075+Math.min(.05,(t.treasury||0)/Math.max(10,n)*.02),land:.045*harv,elder:.032*food,official:.02+.055*S.pk,cleric:.02+.05*dev*(tit?1.35:1),scholar:.018+.045*S.pk+(X.stalls?.008:0),merchant:.03+.075*tr*(.5+X.road*.5),soldier:.014+.036*mp+(X.war?.006:0),craft:.052*goods,farmer:.031*harv+.007,peasant:.021*harv+.006,labour:.03*wage,kin:.026*food,dependent:.013*food,unfree:0};
    if(S.o==='herders'){const h=Herd.of(t).length/Math.max(1,n);X.i.land=.05+Math.min(.06,h*.05);X.i.farmer=.018+Math.min(.03,h*.03)}},
  /* ---------- changes ---------- */
  turn(t,S,o){const was=S.o;S.o=o;S.at=W.time;if(!was)return;this.stats.orders++;const a=SOC_ORDER[was],b=SOC_ORDER[o];S.L.push({k:o,from:was,at:W.time,by:t.gov?t.gov.type:''});if(S.L.length>12)S.L.shift();
    if(t.members.size<12)return;const T={clans:'The days when everyone at '+t.camp.name+' was simply kin are over: the clans sit in council now, and some have more to say than others.',herders:'Among the '+t.name+' it is animals that count now. The families with the great herds lead.',manor:'The '+t.name+' have become a people of lords and of those who work for them.',temple:'At '+t.camp.name+' those of the altar now come first in everything.',burgher:'No lord sits over '+t.camp.name+' any more. Those with a house and a trade call themselves citizens.',warriors:'At '+t.camp.name+' those who carry arms now come before those who carry anything else.',houses:'A few great houses with white walls now stand above everyone else at '+t.camp.name+'.',kin:'The '+t.name+' live again as their forebears did, a band of kin with one fire.'};
    Folk.event(t,T[o],'society');if(typeof History!=='undefined'&&/manor|burgher|temple|warriors|houses/.test(o))History.add(t,T[o],'society')},
  became(p,t,c){const was=p.cl;p.cl=c;if(!was||p.age<16||!SOC_CLASS[was])return;const a=this.st(t,was),b=this.st(t,c);p.clT=W.time;if(Math.abs(a-b)<14||W.time-(p.clN||-1e9)<YEAR)return;p.clN=W.time;Folk.note(p,(b>a?'Rose: ':'Came down: ')+'now counted among '+this.name(t,c).toLowerCase().replace(/^the (?=unfree|great)/,'the '))},
  /* from the third age on people are dressed by their standing where there are such clothes (the desert and those under arms have their own) */
  dress(p,t,era){if(this.off||era<3||p.age<16||p.thrall||p.id===t.chief)return'';const c=p.cl,F=p.sex==='F';return c==='merchant'?'merchant':c==='noble'||c==='ruler'||c==='land'&&era>=4?'noble':F?'':c==='official'?'administrator':c==='scholar'&&era>=4?'scholar':''},
  /* a group that has lacked something for long says so */
  voice(t,S){if(t.members.size<16||W.time-(S.vT||-1e9)<YEAR*4)return;let b=null;for(const k in S.G){const g=S.G[k];if(g.g>.52&&W.time-g.at>YEAR*1.5&&g.why&&k!=='unfree'&&k!=='ruler'&&(!b||g.g*(S.C[k].v+.1)>b.s))b={k,g,s:g.g*(S.C[k].v+.1)}}if(!b)return;S.vT=W.time;const nm=this.name(t,b.k);Folk.event(t,(nm.startsWith('The ')?nm:'The '+nm.toLowerCase())+' of '+t.camp.name+' complain: '+b.g.why+'.','society')},
  /* the voice of the groups among the factions, and what they bring forward */
  facOf:{ruler:'elders',noble:'elders',land:'elders',elder:'elders',official:'elders',cleric:'priests',scholar:'priests',merchant:'merchants',craft:'merchants',soldier:'warriors'},
  share(t){const S=t.soc,o={};if(!S||!S.C)return null;let s=0;for(const k in S.C){if(k==='ruler'||k==='unfree')continue;const f=this.facOf[k]||'commons';o[f]=(o[f]||0)+S.C[k].v;s+=S.C[k].v}if(!s)return null;for(const f in o)o[f]/=s;return o},
  mood(t,f){const S=t.soc;if(!S||!S.G)return 0;let s=0,w=0;for(const k in S.G){if(k==='ruler'||k==='unfree'||!S.C[k]||(this.facOf[k]||'commons')!==f)continue;const v=S.C[k].v+.02;s+=(S.G[k].g-.36)*v;w+=v}return w?s/w:0},
  /* ---------- the clock ---------- */
  tick(sd){if(this.off)return;this.acc+=sd;if(this.acc>=DAY){this.acc=0;Turns.go('society',[...Folk.tribes.values()],DAY*.7,t=>this.day(t))}},
  /* an older world, or one that was tampered with */
  mend(){const num=v=>typeof v==='number'&&isFinite(v);if(!num(this.acc))this.acc=0;if(!this.stats||typeof this.stats!=='object')this.stats={};for(const k of['orders','sold','rent','paid','waited'])if(!num(this.stats[k]))this.stats[k]=0;let m=0;const seen=new Set();
    for(const b of Settle.list){const h=b.hh;if(h){if(typeof h!=='object'){b.hh=null;continue}if(!num(h.w))h.w=.8;h.w=cl(h.w,0,10);if(h.id!=null&&(!num(h.id)||seen.has(h.id)))h.id=0;if(h.id){seen.add(h.id);m=Math.max(m,h.id)}if(h.cl&&!SOC_CLASS[h.cl])h.cl='';delete h.b}if(b.ld!=null&&!num(b.ld))b.ld=0;if(b.ld)m=Math.max(m,b.ld)}
    for(const p of Folk.list){if(p.cl&&!SOC_CLASS[p.cl])p.cl='';if(p.hid!=null&&!num(p.hid))p.hid=0;if(p.hid)m=Math.max(m,p.hid)}
    for(const t of Folk.tribes.values()){const S=t.soc;if(!S)continue;if(typeof S!=='object'||S.o&&!SOC_ORDER[S.o]){t.soc=null;continue}for(const k of['C','G','H'])if(!S[k]||typeof S[k]!=='object')S[k]={};if(!Array.isArray(S.L))S.L=[];S.X=null;if(!num(S.at))S.at=W.time;for(const k in S.C)if(!SOC_CLASS[k]||!S.C[k]||!num(S.C[k].n))delete S.C[k];for(const k in S.G)if(!SOC_CLASS[k]||!S.G[k]||!num(S.G[k].g))delete S.G[k];for(const k in S.H){const h=S.H[k];if(!h||!num(h.w))delete S.H[k];else m=Math.max(m,+k)}for(const k of['yl','pk','vT'])if(S[k]!=null&&!num(S[k]))delete S[k]}
    this.nid=Math.max(num(this.nid)?this.nid:1,m+1)},
};
DV.on('worldReset',()=>Society.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G)Society.tick(sd)});
SAVE_MODS.Society=[()=>Society,'off facOf'];
{const U=SaveGame.unpack;SaveGame.unpack=function(S){const r=U.apply(this,arguments);try{if(!S||!S.laws||S.laws.later==null)laws.later=[...Folk.tribes.values()].some(t=>(t.era||1)>4)?1:0;Society.mend()}catch(e){console.warn('Society',e)}return r}}
/* who has traded before is sent again, and lives from it */
{const E=Trade.end;Trade.end=function(p,t){const T=p.trade,v=T&&T.stage==='back'&&T.a2>0?T.a2*(TRADE_VAL[T.k2]||1):0,r=E.apply(this,arguments);if(v&&!Society.off){p.tradeAt=W.time;const h=Society.hh(p);if(h&&!p.nb)h.w=Math.min(10,h.w+Math.min(.5,v*.03))}return r}}
/* the harvest is shared between who owns the field and who works it */
{const F=Farm.work;Farm.work=function(p,t){const f=p.state==='harvest'?Settle.byId.get(p.tgt):null,ripe=f&&f.stage==='ripe',r=F.apply(this,arguments);if(ripe&&f.stage==='stubble')Society.harvest(t,f,p,f.lastYield||0);return r}}
/* the groups speak through the factions */
{const O=Statecraft.op;Statecraft.op=function(t,f){const v=O.apply(this,arguments);return Society.off||!t.soc?v:cl(v-cl(Society.mood(t,f)*34,-9,14),0,100)};
 const P=Statecraft.power;Statecraft.power=function(t){const r=P.apply(this,arguments),s=Society.off?null:Society.share(t);if(!s)return r;for(const f in r)r[f]=r[f]*.6+(s[f]||0)*.4;let a=0;for(const f in r)a+=r[f];for(const f in r)r[f]/=a||1;return r}}

;
