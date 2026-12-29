/* ---- src/sim/ages.js ---- */
'use strict';
/* ===== The later ages, and the fourteen periods =====
   The tree of knowledge (tech.js) went as far as the mechanical clock. Here it goes on: the learning of the old high
   cultures (irrigation, mathematics, law, coin, philosophy, medicine, engineering), the universities and presses of a
   new birth of learning, the science and ships of an early modern age, the coal and steam of an industrial one, and the
   first steps of a modern one. Nothing comes by itself: each discovery wants what it rests on (needs), what the land and
   the people must have (cond: ore, coal, coin, scholars, towns), and enough thought.
   Period        what an onlooker would call a people's way of life, read from what they know and do: fourteen of them, from
                 hunters and gatherers to modern. Peoples walk through them at their own pace, some never leave the first.
   Decline       a people that has lost half its number, or whose town is given up, can lose what only a few knew: the
                 newest arts first, those written down last. An age can end, and it can come again.
   Adding an art: TK(id, {...}), its words in TECH_TEXT, its effect in the wrappers at the end of this file. */
ERAS.push({name:'Renaissance age',col:'#b07ac0'},{name:'Early Modern age',col:'#5fb0a8'},{name:'Industrial age',col:'#b0705a'},{name:'Modern age',col:'#8fb8d8'});
const PERIODS=[null,'Hunter-gatherers','Early sedentary','Neolithic','Bronze Age','Iron Age','Classical','Late Antiquity','Early Medieval','High Medieval','Late Medieval','Renaissance','Early Modern','Industrial','Modern'];
const PERIOD_TEXT=[null,'They live by hunting and gathering and move with the game.','They stay in one place, and still live from the wild.','They sow, herd and store: villages grow.','They work copper and bronze.','Iron tools, bigger fields, stronger lords.',
  'Law, coin, number and thought: a high culture.','An old high culture under strain: its faith and its lords outlast its cities.','Villages of the plough under lords and priests.','Mills, guilds and stone towns.','Books, clocks and heavy ploughs; the towns outgrow their lords.','A new birth of learning: presses, banks, universities.','Science, world trade and centralised states.','Coal, steam and factories.','Electric light, medicine that heals, schools for all.'];
const scholars=t=>Folk.member(t).filter(p=>p.role==='scribe'||p.role==='shaman'||p.age>=40&&(p.trait.curiosity||0)>.62).length;
const oreAccess=(t,k)=>(t.res[k]||0)>=1||Geology.list.some(o=>o.k===k&&o.left>0&&o.found[t.id]&&Math.hypot(o.x-t.camp.x,o.y-t.camp.y)<30);
/* the learning of the old high cultures */
TK('irrigation',{name:'Irrigation',era:2,needs:['farming','stoneTools'],cost:170,desc:'Channels lead the river to the fields: more grain, most of all where rain is scarce.',want:t=>1.2+(Env.Wd&&W.M[Eco.idx(t.camp)]<.4?1:0),
  cond:t=>Settle.of(t).filter(b=>b.kind==='field').length<2?'needs two fields':!(Tech.geo(t).river||Tech.geo(t).clay)?'needs a river near the fields':null});
TK('mathematics',{name:'Mathematics',era:2,needs:['writing'],cost:300,desc:'Numbers and measures: better building, better tallies, faster thought.',want:t=>1.3,cond:t=>t.members.size<20?'needs a people of 20 or more':null});
TK('lawcode',{name:'A written code of law',era:2,needs:['writing'],cost:260,desc:'The same law for everyone, cut in stone: fewer feuds, less theft, longer-lived governments.',want:t=>1+(t.crime||0)*.05,cond:t=>t.members.size<22?'needs a people of 22 or more':null});
TK('coinage',{name:'Coinage',era:2,needs:['smelting','writing'],cost:260,desc:'Struck silver and gold: trade in money, wages, savings, and debts.',want:t=>1+Math.min(1,(t.stats.trades||0)*.06),
  cond:t=>(t.stats.trades||0)<4?'needs trade with its neighbours ('+(t.stats.trades||0)+' of 4 journeys)':!(oreAccess(t,'silver')||(t.res.gold||0)>=1||t.goldUse&&t.goldUse.coin)?'needs silver or gold':null});
TK('philosophy',{name:'Philosophy',era:2,needs:['writing','lawcode'],cost:380,desc:'To ask why: thought itself becomes a craft.',want:t=>.8+Ethnos.v(t,'learned'),cond:t=>t.members.size<28?'needs a people of 28 or more':scholars(t)<2?'needs two people of learning':null});
TK('astronomy',{name:'Astronomy',era:2,needs:['calendar','mathematics'],cost:320,desc:'The paths of the stars: explorers and ships find their way far from home.',cond:t=>null});
TK('medicine',{name:'Medicine',era:3,needs:['herbs','writing'],cost:380,desc:'Physicians who write down what heals: fewer children die, wounds close cleaner.',want:t=>1.2+(t.stats.fevers||0)*.01,cond:t=>!t.shaman&&scholars(t)<1?'needs a healer':null});
TK('engineering',{name:'Engineering',era:3,needs:['mathematics','masonry'],cost:420,desc:'Aqueducts, cranes and paved roads: clean water and works no village could raise before.',cond:t=>(t.stats.stone||0)<50?'needs more stone work ('+Math.round(t.stats.stone||0)+' of 50 loads)':null});
/* the ages after the medieval */
TK('university',{name:'Universities',era:4,needs:['books','philosophy'],cost:640,desc:'Masters and students under one roof: knowledge grows a third faster.',want:t=>1.5,cond:t=>t.members.size<40?'needs a town of 40 or more':scholars(t)<3?'needs three people of learning':null});
TK('banking',{name:'Banking',era:4,needs:['coinage','books'],cost:600,desc:'Letters of credit and loans: money travels without being carried, and rulers borrow.',cond:t=>!t.mkt||t.mkt.coin<10?'needs coin in the markets':(t.stats.trades||0)<12?'needs busy trade ('+(t.stats.trades||0)+' of 12 journeys)':null});
TK('gunpowder',{name:'Gunpowder',era:4,needs:['ironworking','mathematics','mortar'],cost:700,desc:'Fire and thunder in iron tubes: armies hit harder and old walls fall sooner.',want:t=>.8+War.of(t).length+Ethnos.v(t,'martial')*.6,cond:t=>(t.stats.metal||0)<40?'needs much metal worked ('+Math.round(t.stats.metal||0)+' of 40)':null});
TK('printing',{name:'The printing press',era:5,needs:['books','clockwork'],cost:900,desc:'Books by the hundred: knowledge grows half again as fast, and new thoughts cross borders.',want:t=>1.8,cond:t=>(t.res.metal||0)<1?'needs metal for the type':null});
TK('optics',{name:'Lenses and optics',era:5,needs:['astronomy','university'],cost:800,desc:'Spectacles, telescopes and the first microscopes.',cond:t=>null});
TK('anatomy',{name:'Anatomy',era:5,needs:['medicine','university'],cost:820,desc:'How the body is made: surgeons who know where to cut.',cond:t=>null});
TK('caravel',{name:'Ocean navigation',era:5,needs:['shipbuilding','astronomy'],cost:850,desc:'Ships and charts for the open ocean.',cond:t=>null});
TK('science',{name:'The scientific method',era:5,needs:['optics','printing'],cost:1200,desc:'Measure, try, doubt: discovery becomes a habit.',want:t=>1.8,cond:t=>scholars(t)<4?'needs four people of learning':null});
TK('agronomy',{name:'Agronomy',era:6,needs:['rotation','science'],cost:1300,desc:'Bred seed, clover and careful accounts: a quarter more grain.',want:t=>1.4,cond:t=>null});
TK('blastfurnace',{name:'Blast furnaces',era:6,needs:['ironworking','science'],cost:1300,desc:'Iron by the ton, smelted with coal.',cond:t=>!oreAccess(t,'coal')?'needs coal':null});
TK('jointstock',{name:'Trading companies',era:6,needs:['banking','printing'],cost:1250,desc:'Many small purses fit out one great venture: trade reaches across the world.',cond:t=>(t.stats.trades||0)<25?'needs great trade ('+(t.stats.trades||0)+' of 25 journeys)':null});
TK('rights',{name:'The rights of citizens',era:6,needs:['philosophy','printing','lawcode'],cost:1300,desc:'Rulers answer to those they rule: parliaments and republics.',want:t=>.8+(1-(t.content==null?.6:t.content)),cond:t=>null});
TK('vaccination',{name:'Vaccination',era:6,needs:['anatomy','science'],cost:1500,desc:'The great pox and its sisters lose their terror.',want:t=>1.4+(t.plagueMem?.6:0),cond:t=>null});
TK('steam',{name:'The steam engine',era:6,needs:['blastfurnace','science'],cost:2000,desc:'Coal does the work of a hundred hands.',want:t=>1.8,cond:t=>!oreAccess(t,'coal')?'needs coal':null});
TK('factories',{name:'Factories',era:7,needs:['steam','guilds'],cost:2400,desc:'Machines under one roof: cloth and tools threefold, and smoke over the town.',want:t=>1.6,cond:t=>(t.res.coal||0)<2?'needs a stock of coal':null});
TK('railways',{name:'Railways',era:7,needs:['steam','engineering'],cost:2600,desc:'Iron roads: goods and people cross a country in a day.',cond:t=>(t.res.metal||0)<4?'needs iron for the rails':null});
TK('sanitation',{name:'Sewers and clean water',era:7,needs:['engineering','vaccination'],cost:2300,desc:'Pipes under the streets: towns stop killing their people.',want:t=>1+(t.urb?t.urb.filth:0),cond:t=>null});
TK('telegraph',{name:'The telegraph',era:7,needs:['railways','optics'],cost:2600,desc:'Words along a wire: news from the far border the same hour.',cond:t=>null});
TK('schooling',{name:'Schools for all',era:7,needs:['printing','rights'],cost:2400,desc:'Every child learns to read.',want:t=>1.3,cond:t=>null});
TK('electricity',{name:'Electricity',era:7,needs:['telegraph','factories'],cost:3600,desc:'Light without fire, power without smoke in the house.',want:t=>1.6,cond:t=>(t.res.copper||0)<1&&!oreAccess(t,'copper')?'needs copper for the wires':null});
TK('antibiotics',{name:'Antibiotics',era:8,needs:['sanitation','electricity'],cost:4200,desc:'Fevers that killed for ten thousand years are cured in a week.',want:t=>1.6,cond:t=>null});
TK('fertiliser',{name:'Artificial fertiliser',era:8,needs:['agronomy','electricity'],cost:4200,desc:'Bread out of the air: half again as much grain.',cond:t=>null});
TK('engines',{name:'Engines and motors',era:8,needs:['electricity','railways'],cost:4600,desc:'Tractors in the fields and motors on the road.',cond:t=>null});
Object.assign(TECH_TEXT,{
  irrigation:t=>'The '+t.name+' dug channels from the river to their fields: they need not wait for rain.',mathematics:t=>'The scribes of the '+t.name+' learned to reckon with numbers, areas and weights.',lawcode:t=>'The laws of the '+t.name+' were written down, the same for everyone, and set up at '+t.camp.name+'.',
  coinage:t=>'The '+t.name+' struck their first coins.',philosophy:t=>'At '+t.camp.name+' people began to ask what the world is made of, and what a good life is.',astronomy:t=>'The star-watchers of the '+t.name+' learned to foretell the paths of the wandering stars.',
  medicine:t=>'The physicians of the '+t.name+' began to write down which cures worked and which did not.',engineering:t=>'The builders of the '+t.name+' led clean water over arches into '+t.camp.name+'.',
  university:t=>'Masters and students at '+t.camp.name+' banded together: the '+t.name+' have a university.',banking:t=>'The first bankers of the '+t.name+' set up their benches in the market.',gunpowder:t=>'The '+t.name+' learned to make a black powder that burns like thunder.',
  printing:t=>'A press with letters of metal began to print books at '+t.camp.name+'.',optics:t=>'The glass grinders of the '+t.name+' turned their lenses to the stars, and to a drop of water.',anatomy:t=>'The physicians of the '+t.name+' looked inside the body and drew what they saw.',caravel:t=>'The '+t.name+' learned to sail out of sight of land for weeks, and to come home.',
  science:t=>'The scholars of the '+t.name+' agreed to believe nothing that could not be shown twice.',agronomy:t=>'The farmers of the '+t.name+' began to choose their seed and write down their yields.',blastfurnace:t=>'The '+t.name+' poured iron like water from a furnace as tall as a house.',jointstock:t=>'The merchants of the '+t.name+' founded a trading company, owned by many.',rights:t=>'Pamphlets passed from hand to hand among the '+t.name+': rulers, they said, must answer to the ruled.',
  vaccination:t=>'A physician of the '+t.name+' learned to keep the pox away with a scratch on the arm.',steam:t=>'An engine that lives on coal and water began to turn at '+t.camp.name+'.',factories:t=>'The first factory whistle blew at '+t.camp.name+'.',railways:t=>'The '+t.name+' laid the first iron road.',sanitation:t=>'Sewers were dug under '+t.camp.name+', and the fevers grew fewer.',telegraph:t=>'The '+t.name+' sent the first words along a wire.',schooling:t=>'Every child of the '+t.name+' now goes to school.',
  electricity:t=>'Electric light burned over the streets of '+t.camp.name+'.',antibiotics:t=>'A mould in a dish: the '+t.name+' found a cure for the old fevers.',fertiliser:t=>'The '+t.name+' learned to make food for the fields out of air.',engines:t=>'The first motor carts rattled through '+t.camp.name+'.'});
/* the buildings of the new ages (pictures from the civilization sheets; the industrial ones are drawn in content/industry_art.js) */
Object.assign(SHELTER,{
  university:{name:'University',cat:'hall',cap:0,cost:{stone:20,wood:8},work:130,foot:2.3,fn:'Masters and students from many lands: knowledge grows a third faster.'},
  printing_house:{name:'Printing house',cat:'workshop',cap:0,cost:{wood:8,stone:6,metal:1},work:80,foot:2.2,fn:'The press never rests: every idea in it travels.'},
  bank_house:{name:'Bank',cat:'hall',cap:0,cost:{stone:12,wood:6},work:80,foot:2.1,fn:'The treasury earns interest, and loans go out to other realms.'},
  observatory:{name:'Observatory',cat:'hall',cap:0,cost:{stone:12,wood:6},work:80,foot:1.7,fn:'Lenses turned to the sky.'},
  wash_house:{name:'Bath house',cat:'workshop',cap:0,cost:{wood:6,stone:5},work:50,foot:2.1,fn:'Clean water and hot baths: sickness spreads more slowly.'},
  factory:{name:'Factory',cat:'workshop',cap:0,cost:{stone:18,wood:6,metal:3},work:140,foot:3,fn:'Steam-driven machines: cloth and tools threefold.'},
  station:{name:'Railway station',cat:'hall',cap:0,cost:{stone:14,wood:6,metal:4},work:120,foot:2.8,fn:'Trains leave for every friendly town: trade goes further and faster.'},
  hospital:{name:'Hospital',cat:'hall',cap:0,cost:{stone:16,wood:6},work:110,foot:2.6,fn:'The sick are nursed by people who know how.'},
  school_house:{name:'School',cat:'hall',cap:0,cost:{stone:10,wood:6},work:70,foot:2.2,fn:'Every child learns to read.'},
  power_house:{name:'Power station',cat:'workshop',cap:0,cost:{stone:18,metal:6},work:140,foot:2.8,light:1,lightY:.5,fn:'Coal turned into light for the whole town.'},
  mansion:{name:'Mansion',cat:'shelter',cap:10,warm:1,cost:{stone:10,wood:9},work:84,foot:2.4,era:5,fn:'The many-gabled house of a wealthy family.'},
  turret_house:{name:'Turreted house',cat:'shelter',cap:9,warm:1,cost:{stone:8,wood:9},work:76,foot:2.1,era:5,fn:'A town house with a corner turret.'},
  garden_house:{name:'Garden house',cat:'shelter',cap:8,warm:1,cost:{stone:7,wood:8},work:70,foot:2.1,era:5,fn:'Tiled roof, glass in the windows and herbs at the door.'},
  balcony_house:{name:'Balcony house',cat:'shelter',cap:9,warm:1,cost:{stone:7,wood:9},work:74,foot:2.2,era:5,fn:'A merchant\'s house with a carved balcony.'},
  stair_house:{name:'Stair house',cat:'shelter',cap:9,warm:.95,cost:{stone:6,wood:9},work:70,foot:2.2,era:5,fn:'Two families, one above the other.'},
  terrace_row:{name:'Brick terrace',cat:'shelter',cap:14,warm:1,cost:{stone:9,wood:6,clay:4},work:80,foot:2.7,era:7,fn:'Narrow brick houses wall to wall for the workers of the town.'},
  apartment:{name:'Apartment house',cat:'shelter',cap:20,warm:1,cost:{stone:14,wood:6,metal:2},work:110,foot:2.5,era:8,fn:'Six floors with light and running water on every one.'},
});
ERA_HOUSES[5]=ERA_HOUSES[6]={any:['garden_house','turret_house','balcony_house','stair_house','mansion']};ERA_HOUSES[7]={any:['terrace_row','garden_house','terrace_row','mansion']};ERA_HOUSES[8]={any:['apartment','terrace_row','garden_house','apartment']};
Object.assign(SKIN_DEFAULT,{university:'cathedral_castle',printing_house:'balcony_house',bank_house:'turret_house',observatory:'tower_crane',wash_house:'laundry'});for(const k of['mansion','turret_house','garden_house','balcony_house','stair_house','cathedral_castle','tower_crane','laundry'])if(!SKIN_ART.includes(k))SKIN_ART.push(k);

const Ages={
  /* ---------- the period a people lives in ---------- */
  period(t){const K=t.knows,e=t.era||1;if(e>=8)return 14;if(e===7)return 13;if(e===6)return 12;if(e===5)return 11;
    if(e===4)return K.books&&(K.clockwork||K.gunpowder||K.university)?10:9;if(e===3)return K.guilds&&K.milling?9:8;
    const high=K.writing&&K.ironworking&&[K.lawcode,K.mathematics,K.coinage,K.philosophy].filter(Boolean).length>=2;
    if(high){const peak=t.peak||t.members.size;return t.faith&&(t.faith.org||t.faith.dev>.75)&&(t.members.size<peak*.72||(W.time-(t.classAt||W.time))>YEAR*30)?7:6}
    if(K.ironworking)return 5;if(K.smelting)return 4;if((K.farming||K.herding)&&perm(t))return 3;return perm(t)?2:1},
  daily(){for(const t of Folk.tribes.values()){const p=this.period(t);if(t.splitAt!==t.splitSeen){t.splitSeen=t.splitAt;t.peak=t.members.size}t.peak=Math.max(t.members.size,(t.peak||0)*.998);   /* a part that moved away is no collapse: nobody died */if(p===6&&!t.classAt)t.classAt=W.time;
      if(p===t.period)continue;const o=t.period||0;if(o&&W.time-(t.periodAt||0)<YEAR*1.5)continue;t.period=p;t.periodAt=W.time;(t.periods||(t.periods=[])).push({p,at:W.time});if(!o||o===p)continue;
      if(p<o)Folk.event(t,'The great days of the '+t.name+' are over: they live as '+(p<=3?'their forefathers did':'people did in '+Times.period(p))+' again.','decline');else Folk.event(t,'A new time began for the '+t.name+': '+Times.period(p)+'. '+PERIOD_TEXT[p],'era')}},
  /* ---------- decline (once a year, from Census) ---------- */
  year(t){const n=t.members.size,peak=t.peak||n,K=t.knows;if((t.era||1)<2||n>=peak*.55||peak<20)return;
    const own=Folk.member(t),written=(K.writing?1:0)+(K.books?1:0)+(K.printing?2:0),carriers=own.filter(p=>/^(scribe|smith|potter|toolmaker|elder|shaman)$/.test(p.role)).length;
    if(Math.random()>.3/(1+written*.8+carriers*.25))return;
    const L=Object.keys(K).filter(k=>TECH[k]&&TECH[k].era>=2&&TECH[k].cost>=150&&!Object.keys(K).some(q=>TECH[q]&&TECH[q].needs.includes(k))).sort((a,b)=>TECH[b].era-TECH[a].era||TECH[b].cost-TECH[a].cost);
    const id=L[Math.floor(Math.random()*Math.min(3,L.length))];if(!id||id==='writing'&&written>1)return;delete K[id];if(t.techMeta)delete t.techMeta[id];t.prog&&(t.prog[id]=TECH[id].cost*.35);t.inq=0;(t.forgot||(t.forgot=[])).push({id,at:W.time});
    Folk.event(t,'With so few left, the '+t.name+' lost the art of '+TECH[id].name.toLowerCase()+': the last who knew it had taught no one.','decline');History.add(t,'The '+t.name+' lost the knowledge of '+TECH[id].name.toLowerCase()+'.','collapse');
    if((t.era||1)>=3&&n<peak*.4&&t.forgot.filter(x=>W.time-x.at<YEAR*20).length>=2){t.era--;t.eraAt=W.time;t.eras.push({era:t.era,at:W.time});for(const p of own)p.sprRole='';Folk.event(t,'A dark age fell on the '+t.name+'.','decline');History.add(t,'A dark age fell on the '+t.name+'.','collapse')}},
  acc:0,
  /* ---------- a handful of people cannot keep a village: they go to live with the nearest of their kin ---------- */
  remnant(t){const n=t.members.size;if(n>6||n<1||W.time-t.founded<YEAR*2||t.moving||t.overlord||War.of(t).length||Math.random()>.06)return;const ppl=Folk.member(t);if(ppl.some(p=>p.war||p.ship||p.aboard||p.crew||p.trade||p.trip||p.pilgrim||p.away))return;
    let to=null,b=-1e9;for(const o of Folk.tribes.values()){if(o===t||o.moving||o.members.size<8||War.at(t,o)||typeof Plague!=='undefined'&&(Plague.in(o)||Plague.closed(o)))continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>55||!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))continue;const v=Statecraft.rel(t,o)+(o.cul===t.cul?30:0)+(o.parent===t.id||t.parent===o.id?25:0)-d;if(Statecraft.rel(t,o)>-15&&v>b){b=v;to=o}}
    if(!to)return;const at=t.camp.name;for(const p of ppl){Folk.join(p,to);p.home=0;p.fromT=t.id;if(p.role!=='infant'&&p.role!=='child')p.role='forager';Folk.done(p);Folk.dress(p,to);Folk.note(p,'Went with the last of the '+t.name+' to live among the '+to.name)}
    const know=Object.keys(t.knows).filter(k=>!to.knows[k]&&TECH[k]&&TECH[k].needs.every(q=>to.knows[q])).sort((x,y)=>TECH[y].cost-TECH[x].cost).slice(0,2);for(const k of know)Tech.learn(to,k,null);to.store+=t.store*.7;for(const k in t.res)if(to.res&&t.res[k]>0)to.res[k]=(to.res[k]||0)+t.res[k]*.5;
    const s='The last '+n+' of the '+t.name+' left '+at+' and went to live among the '+to.name+(know.length?', and taught them '+know.map(k=>TECH[k].name.toLowerCase()).join(' and '):'')+'.';Folk.event2(t,to,s,'migration');History.add(to,s,'migration');Settle.leave(t);t.gone=W.time;Settle.orphan(t);Folk.tribes.delete(t.id);(Folk.graveyard=Folk.graveyard||[]).push(t)},
};
DV.on('worldReset',()=>{Ages.acc=0});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Ages.acc+=sd;if(Ages.acc>=DAY){Ages.acc=0;Ages.daily();for(const t of[...Folk.tribes.values()])Ages.remnant(t)}});
/* ---------- the arts at work ---------- */
{const H=(t,k)=>Tech.has(t,k);const STOOD=new WeakMap(),   /* asked for every person at every step: what stands in the village is looked up anew every two seconds */
   built=(t,k)=>{let c=STOOD.get(t);if(!c||W.time-c.at>2||W.time<c.at){c={at:W.time,K:new Set()};for(const b of Settle.list)if(b.tribe===t.id&&b.done)c.K.add(b.kind);STOOD.set(t,c)}return c.K.has(k)};
 const Y=Tech.yield;Tech.yield=function(t){return Y.call(this,t)*(H(t,'irrigation')?(W.M[Eco.idx(t.camp)]<.42?1.3:1.12):1)*(H(t,'agronomy')?1.25:1)*(H(t,'fertiliser')?1.5:1)*(H(t,'engines')?1.2:1)};
 const B=Tech.build;Tech.build=function(t){return B.call(this,t)*(H(t,'mathematics')?1.08:1)*(H(t,'engineering')?1.2:1)*(H(t,'steam')?1.3:1)*(H(t,'engines')?1.3:1)};
 const L=Tech.lore;Tech.lore=function(t,ppl){let v=L.call(this,t,ppl);if(H(t,'mathematics'))v*=1.1;if(H(t,'philosophy'))v*=1.15;if(H(t,'university'))v*=built(t,'university')?1.35:1.1;if(H(t,'printing'))v*=built(t,'printing_house')?1.5:1.2;if(H(t,'science'))v*=1.35;if(H(t,'schooling'))v*=built(t,'school_house')?1.35:1.15;if(H(t,'telegraph'))v*=1.15;if(H(t,'electricity'))v*=1.2;return v};
 const E=Econ.eff;Econ.eff=function(t){return E.call(this,t)*(H(t,'steam')?1.15:1)*(H(t,'factories')&&built(t,'factory')?1.3:1)*(H(t,'electricity')?1.15:1)*(H(t,'engines')?1.2:1)};
 const C=Culture.healing;Culture.healing=function(t){return C.call(this,t)*(H(t,'medicine')?1.3:1)*(H(t,'anatomy')?1.2:1)*(built(t,'hospital')?1.3:1)*(H(t,'antibiotics')?2:1)};
 const S=Urban.sick;Urban.sick=function(t){return S.call(this,t)*(H(t,'engineering')?.85:1)*(built(t,'wash_house')?.85:1)*(H(t,'vaccination')?.6:1)*(H(t,'sanitation')?.55:1)*(H(t,'antibiotics')?.5:1)};
 const M=Urban.limit;Urban.limit=function(t,ppl){const e=t.era||1;let near=0;for(const o of Folk.tribes.values())if(o!==t&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<45)near++;return Math.round(M.call(this,t,ppl)*(e>=5?1+(e-4)*.18:1)*(1+Math.min(4,near)*.2))};   /* where the land around is taken, people stay together and the village grows into a town */
 const G=Mining.might;Mining.might=function(t){return G.call(this,t)*(H(t,'gunpowder')?1.3:1)*(H(t,'blastfurnace')?1.12:1)*(H(t,'factories')?1.2:1)};
 const T=Town.boost;Town.boost=function(t){const b=T.call(this,t);const r=H(t,'railways')&&built(t,'station');return{range:b.range*(H(t,'jointstock')?1.35:1)*(r?1.5:1)*(H(t,'engines')?1.2:1),every:b.every*(H(t,'jointstock')?.85:1)*(r?.7:1),load:b.load*(H(t,'banking')?1.15:1)*(H(t,'jointstock')?1.3:1)*(r?1.8:1)}};
 /* what the new ages ask to be built */
 const N=Tech.need;Tech.need=function(t,ppl,mine){const n=N.call(this,t,ppl,mine);if(n)return n;if(!perm(t))return null;const K=t.knows,ns=t.noSite||{},hv=k=>mine.some(b=>b.kind===k)||ns[k]&&W.time-ns[k]<YEAR*2,P=ppl.length;
   if(K.engineering&&P>=30&&!hv('wash_house'))return{kind:'wash_house',why:'clean water should be put to use'};if(K.university&&!hv('university'))return{kind:'university',why:'the masters and students need a house'};if(K.banking&&!hv('bank_house'))return{kind:'bank_house',why:'the bankers want strong walls'};
   if(K.printing&&!hv('printing_house'))return{kind:'printing_house',why:'the press needs a house'};if(K.optics&&!hv('observatory'))return{kind:'observatory',why:'the star-watchers want a tower'};if(K.factories&&!hv('factory'))return{kind:'factory',why:'the machines need a hall'};if(K.railways&&!hv('station'))return{kind:'station',why:'the trains must stop somewhere'};
   if((K.vaccination||K.sanitation)&&!hv('hospital'))return{kind:'hospital',why:'the sick should be nursed'};if(K.schooling&&!hv('school_house'))return{kind:'school_house',why:'the children need a school'};if(K.electricity&&!hv('power_house'))return{kind:'power_house',why:'the town wants light'};return null};
 /* the ages themselves: a higher bar for the first of them, and four more */
 const R=Tech.era;Tech.era=function(t,ppl){const K=t.knows,n=ppl.length;if(t.era===2&&!((K.mathematics||K.lawcode)&&(K.irrigation||K.calendar||K.coinage)))return;R.call(this,t,ppl);const ok=W.time-(t.eraAt||0)>YEAR*4;if(!ok)return;
   if(t.era===4&&K.university&&K.banking&&(K.gunpowder||K.astronomy)&&n>=36)this.enter(t,5,'The university, the banks and a hunger for old books and new thoughts made '+t.camp.name+' a city that reads.');
   else if(t.era===5&&K.printing&&K.science&&(K.caravel||K.anatomy)&&n>=40)this.enter(t,6,'Print, science and far trade carried the '+t.name+' over the edge of the old maps.');
   else if(t.era===6&&K.steam&&K.agronomy&&K.blastfurnace&&n>=44)this.enter(t,7,'Coal, iron and steam: the hammers of '+t.camp.name+' no longer rest.');
   else if(t.era===7&&K.electricity&&K.sanitation&&K.schooling&&n>=48)this.enter(t,8,'Electric light, clean water and schools for all: the '+t.name+' live by a light that needs no fire.')}}
/* fewer children and mothers lost with every advance in healing (Folk.needs) */
Ages.mort=function(t,yr){if(!t)return 1;const K=t.knows;let m=1;if(K.medicine)m*=.85;if(K.anatomy)m*=.92;if(K.vaccination)m*=yr<15?.6:.88;if(K.sanitation)m*=.75;if(K.antibiotics)m*=.6;return m};

;
