/* ---- src/sim/tech.js ---- */
'use strict';
/* ===== Phase 3.4: historical development and technology =====
   Knowledge   every tribe builds up lore each quarter day: from its working adults, the memory of its elders, its shaman,
               its craftsmen and, once it can write, its scribes. A settled people with food to spare thinks more; a
               starving one has no time to. Writing, a hall of records and books multiply it.
   Discoveries a discovery (TECH below) can only be worked out when the tribe knows what it builds on AND the world gives
               it a reason: clay on the river bank for pottery, ore in the hills for smelting, cattle for the plough, a
               river for the mill, a big enough people for writing. The tribe works on the discovery it needs most (the
               "inquiry", chosen from its troubles: spoiling food, poor harvests, worn tools...). Discoveries made by
               doing (farming, herding, weaving, the bow) grow on their own as long as their reason lasts.
   Spread      knowledge travels: a tribe whose neighbours (within a few days' walk) or parent tribe already know a thing
               learns it two and a half times faster, and the chronicle says from whom. A tribe that splits off takes
               everything its parent knew.
   Eras        Primitive -> Late Primitive (the first village, economy.js) -> Early Medieval (writing, iron, the plough
               or wheel and stone building in a village of 18+) -> Medieval (guilds, mortar, the mill and crop rotation
               in a town of 28+). Each era changes the houses the tribe builds (old huts are torn down and rebuilt), the clothes
               people wear, the trades they follow and the buildings in the village. The Medieval age is the cap.
   History     the world keeps its own record: the first people anywhere to make each discovery, every tribe's eras
               (shown as a timeline in the History window), and the moment each tribe began to write its history down. */

Object.assign(GOODS,{clay:'clay',ore:'ore',metal:'metal',pots:'pots'});
Object.assign(MAT_NAME,{stone:'stone',clay:'clay',ore:'ore',metal:'metal'});
Object.assign(FOLK_STATE,{digClay:'Digging clay',pots:'Firing pots',mine:'Mining ore',smelt:'Smelting ore',forge:'Forging tools',write:'Keeping the records'});
Object.assign(ROLE_NAME,{potter:'Potter',miner:'Miner',smith:'Smith',scribe:'Scribe'});
Object.assign(COMMIT,{digClay:30,pots:18,mine:40,smelt:20,forge:16,write:30});
Object.assign(WORK_STILL,{digClay:1,pots:1,mine:1,smelt:1,forge:1,write:1});

const ERAS=[null,{name:'Primitive age',col:'#9c8a6a'},{name:'Late Primitive age',col:'#c9a35a'},{name:'Early Medieval age',col:'#7fa86a'},{name:'Medieval age',col:'#6a8fc9'}];

/* ---- the buildings that come with knowledge (sprites from the civilization sheets) ---- */
Object.assign(SHELTER,{
  kiln_house:{name:'Potter\'s kiln',cat:'workshop',cap:0,cost:{wood:4,stone:4},work:30,foot:2.1,light:1,lightY:.3,fn:'A domed clay kiln under a roof: pots are fired twice as fast, and its heat is the first step to smelting metal.'},
  cave_mine:{name:'Mine',cat:'workshop',cap:0,cost:{wood:4},work:26,foot:2.4,far:1,fn:'A shaft into the hillside, propped with timber: miners bring out ore three times as fast as picking it from the rocks.'},
  smithy:{name:'Smithy',cat:'workshop',cap:0,cost:{wood:6,stone:4},work:40,foot:2.2,light:1,lightY:.35,fn:'Forge, bellows and anvil: ore is smelted into metal and metal into tools here.'},
  chapter_hall:{name:'Hall of records',cat:'hall',cap:0,cost:{wood:6,stone:6},work:50,foot:2.3,fn:'Where the scribes keep the tribe\'s records and the elders teach: knowledge grows a quarter faster.'},
  village_hall:{name:'Village hall',cat:'hall',cap:0,cost:{wood:10,thatch:4},work:56,foot:2.4,fn:'The village meets, judges and plans here: knowledge grows a tenth faster.'},
  carpentry:{name:'Carpenter\'s workshop',cat:'workshop',cap:0,cost:{wood:8,thatch:2},work:36,foot:2.2,fn:'Saws, chisels and seasoned timber: building goes a fifth faster.'},
  watermill:{name:'Watermill',cat:'mill',cap:0,cost:{wood:10,stone:6},work:60,foot:2.2,river:1,fn:'The river turns the stones: grain gives a fifth more food.'},
  mill_house:{name:'Mill house',cat:'mill',cap:0,cost:{wood:8,stone:4},work:50,foot:2.2,fn:'Animals turn the millstones: grain gives a fifth more food.'},
  bakery:{name:'Bakehouse',cat:'workshop',cap:0,cost:{wood:6,stone:4,thatch:2},work:40,foot:2.1,light:1,lightY:.4,fn:'A shared bread oven: flour gives a tenth more food.'},
  tannery:{name:'Tannery',cat:'workshop',cap:0,cost:{wood:6,stone:4},work:40,foot:2.1,fn:'Pits and racks for tanning: every carcass gives half again as many hides.'},
  stone_guildhall:{name:'Guildhall',cat:'hall',cap:0,cost:{stone:14,wood:6},work:80,foot:2.3,fn:'The craftsmen\'s guild: smiths, potters and carpenters work a quarter faster.'},
  clock_tower:{name:'Clock tower',cat:'hall',cap:0,cost:{stone:16,wood:6,metal:3},work:90,foot:1.5,fn:'A mechanical clock rings the hours: the town works and learns to the bell.'},
  raised_granary:{name:'Raised granary',cat:'storage',cap:0,cost:{wood:8,stone:3},work:36,foot:2.1,fn:'A great granary on stone feet: grain spoils four times slower.'},
  /* Early Medieval houses */
  thatch_house:{name:'Thatched house',cat:'shelter',cap:7,warm:.9,cost:{wood:7,thatch:4},work:50,foot:2.2,era:3,fn:'A timber-framed house under a deep thatch: the home of an Early Medieval family.'},
  thatch_house2:{name:'Thatched farmhouse',cat:'shelter',cap:7,warm:.9,cost:{wood:7,thatch:4},work:50,foot:2.2,era:3,fn:'House and store under one thatched roof.'},
  timber_house2:{name:'Timber house',cat:'shelter',cap:8,warm:.9,cost:{wood:9,thatch:2,stone:2},work:56,foot:2.2,era:3,fn:'Two floors of timber framing on a stone footing.'},
  stone_cottage:{name:'Stone cottage',cat:'shelter',cap:6,warm:1,cost:{stone:7,wood:3,thatch:3},work:56,foot:2.2,era:3,fn:'Thick stone walls and a thatched roof: warm in any winter.'},
  /* Medieval town houses */
  town_house:{name:'Town house',cat:'shelter',cap:8,warm:.95,cost:{wood:7,stone:6},work:64,foot:2.2,era:4,fn:'A tiled town house of timber and stone.'},
  stone_house:{name:'Stone house',cat:'shelter',cap:8,warm:1,cost:{stone:10,wood:4},work:66,foot:2.2,era:4,fn:'A slate-roofed stone house.'},
  tall_house:{name:'Tall house',cat:'shelter',cap:9,warm:.95,cost:{wood:8,stone:7},work:70,foot:2,era:4,fn:'Three floors on a narrow plot: the town is growing upwards.'},
  burgher_house:{name:'Burgher\'s house',cat:'shelter',cap:9,warm:1,cost:{stone:9,wood:7},work:72,foot:2.2,era:4,fn:'The house of a well-off townsman.'},
  gable_house:{name:'Gabled house',cat:'shelter',cap:8,warm:.95,cost:{wood:8,stone:6},work:66,foot:2,era:4,fn:'A steep-gabled town house.'},
  tudor_house:{name:'Half-timbered house',cat:'shelter',cap:8,warm:.95,cost:{wood:9,stone:5},work:66,foot:2.2,era:4,fn:'Jettied floors of oak and plaster.'},
  corner_house:{name:'Corner house',cat:'shelter',cap:8,warm:.95,cost:{wood:8,stone:6},work:66,foot:2.2,era:4,fn:'A house on the corner of two streets.'},
  brick_house:{name:'Brick house',cat:'shelter',cap:8,warm:1,cost:{stone:8,wood:5,clay:4},work:70,foot:2.2,era:4,fn:'Fired brick from the town\'s own kilns.'},
});
const ERA_HOUSES={3:{cold:['stone_cottage','timber_house2','thatch_house'],wet:['thatch_house','timber_house2','thatch_house2'],dry:['stone_cottage','thatch_house2','thatch_house'],any:['thatch_house','thatch_house2','timber_house2','stone_cottage']},
  4:{any:['town_house','stone_house','tall_house','burgher_house','gable_house','tudor_house','corner_house','brick_house']}};

/* ---- the tree of knowledge ----
   needs: what must be known first. cond(t,T): null when the world gives the tribe what it needs, otherwise the reason
   it cannot (shown in the tribe panel). want(t): how badly the tribe needs it (chooses the inquiry). practice: grows by
   doing, without being the tribe's inquiry. cost: lore it takes. */
const TECH={};
const TK=(id,o)=>{TECH[id]=Object.assign({id,needs:[],cost:100,want:()=>1,cond:()=>null},o)};
const lasting=t=>t.camp.kind==='permanent'||t.camp.kind==='village'||t.camp.kind==='cave'||W.time-t.camp.since>YEAR;
const perm=t=>t.camp.kind==='permanent'||t.camp.kind==='village';
const vil=t=>t.camp.kind==='village';
const has=(t,k)=>Settle.of(t).some(b=>b.kind===k&&b.done);
const ownSp=(t,re)=>typeof Herd!=='undefined'?Herd.of(t).filter(a=>re.test(a.spId)).length:0;
const killsN=t=>Object.values(t.stats.kills||{}).reduce((a,b)=>a+b,0);
TK('fire',{name:'Fire',era:1,cost:0,desc:'Warmth, cooking and light.'});
TK('stoneTools',{name:'Stone tools',era:1,cost:0,desc:'Knapped blades and axe heads.'});
TK('bow',{name:'Bow and arrow',era:1,needs:['stoneTools'],cost:70,practice:1,desc:'Hunters strike from twice as far and hit more often.',
  cond:t=>killsN(t)>=12?null:'needs more hunting ('+killsN(t)+' of 12 kills)'});
TK('nets',{name:'Nets and fish traps',era:1,needs:['stoneTools'],cost:60,practice:1,desc:'Fishers catch half again as much.',
  cond:t=>(t.stats.fish||0)>=15?null:'needs fishing ('+Math.round(t.stats.fish||0)+' of 15 fish)'});
TK('herbs',{name:'Herbal medicine',era:1,needs:['fire'],cost:120,desc:'Fevers heal faster and spread less.',want:t=>1+(t.stats.fevers||0)*.1,
  cond:t=>!t.shaman?'needs a shaman':(t.stats.fevers||0)<6?'needs experience of sickness ('+(t.stats.fevers||0)+' of 6 fevers)':null});
TK('pottery',{name:'Pottery',era:1,needs:['fire'],cost:110,desc:'Fired clay pots: food keeps longer.',want:t=>1.4+(t.stats.spoiled||0)*.02,
  cond:t=>!lasting(t)?'needs a lasting camp':!Tech.geo(t).clay?'needs clay near the camp':null});
TK('farming',{name:'Farming',era:1,needs:['stoneTools'],cost:40,practice:1,desc:'Fields of grain sown and harvested.',
  cond:t=>{if(!perm(t))return'needs a permanent camp';if(W.time-(t.settled||W.time)<YEAR*1.5)return'needs a year and a half settled';if((t.res.seed||0)<1.5)return'needs wild grain kept as seed';const f=Farm.site(t);return f&&f.fert>.4?null:'needs fertile land near water'}});
TK('herding',{name:'Herding',era:1,needs:['stoneTools'],cost:40,practice:1,desc:'Animals kept, bred, milked and shorn.',
  cond:t=>{if(!perm(t))return'needs a permanent camp';const s=W.time-(t.settled||W.time);if(s<YEAR*1.2)return'needs a year settled';let wild=0;Eco.near({x:t.camp.x,y:t.camp.y},18+Math.min(24,s/YEAR*1.5),b=>{if(b.cls==='domestic'&&!b.owner&&!b.dead)wild++});
    const hunted=['goat','sheep','cow','horse_spotted','horse_saddled','pig'].reduce((a,k)=>a+(t.stats.kills[k]||0),0);return wild<2?'needs wild goats, sheep, cattle or horses nearby':hunted<1&&s<YEAR*2?'needs to hunt them first':null}});
TK('swine',{name:'Pig keeping',era:1,needs:['herding'],cost:50,practice:1,desc:'Wild boar piglets raised by hand: pigs root in the woods, eat what the camp throws away, breed fast and are killed in autumn.',
  cond:t=>{let boars=0;Eco.near({x:t.camp.x,y:t.camp.y},24,b=>{if(b.spId==='boar'&&!b.dead)boars++});const k=(t.stats.kills||{}).boar||0;
    if(boars<1&&k<2)return'needs wild boar in the woods nearby';if(!Tech.woods(t))return'needs woodland near the camp for the pigs to root in';return k>=1||boars>=2?null:'needs to hunt boar first'}});
TK('weaving',{name:'Weaving',era:1,needs:['herding'],cost:30,practice:1,desc:'Wool spun and woven into warm clothing.',
  cond:t=>(t.res.wool||0)>=Folk.member(t).length*.5||t.culture.wool?null:'needs wool from sheep'});
/* Late Primitive */
TK('masonry',{name:'Dry-stone building',era:2,needs:['stoneTools'],cost:150,desc:'Walls of fitted stone: stone cottages and wells.',want:t=>1.2,
  cond:t=>!vil(t)&&t.era<2?'needs a village':(t.stats.stone||0)<8?'needs experience with stone ('+Math.round(t.stats.stone||0)+' of 8 loads)':null});
TK('smelting',{name:'Copper smelting',era:2,needs:['pottery'],cost:170,desc:'Ore melted in the kiln\'s heat: the first metal tools.',want:t=>1.3+(Econ.eff(t)<1.1?.5:0),
  cond:t=>!has(t,'kiln_house')?'needs a potter\'s kiln':!Tech.geo(t).ore?'needs ore in the hills nearby':null});
TK('bronze',{name:'Bronze working',era:2,needs:['smelting'],cost:200,desc:'Harder bronze tools and spear heads.',
  cond:t=>!has(t,'smithy')?'needs a smithy':(t.stats.metal||0)<6?'needs metal worked ('+Math.round(t.stats.metal||0)+' of 6)':null});
TK('plough',{name:'Ox plough',era:2,needs:['farming','herding'],cost:160,desc:'Fields are ploughed by cattle: a third more grain, fields cleared faster.',want:t=>1.5,
  cond:t=>ownSp(t,/^(cow|horse)/)<1?'needs cattle or a horse to pull it':Settle.of(t).filter(b=>b.kind==='field').length<2?'needs two fields':null});
TK('wheel',{name:'The wheel',era:2,needs:['pottery','stoneTools'],   /* the potter's wheel came first, then the barrow and the cart: no herd is needed for that */
  cost:170,desc:'Carts and barrows: loads carried home are a third bigger.',
  cond:t=>!vil(t)&&t.era<2?'needs a village':(t.res.wood||0)<6&&!t.knows.wheel?'needs a stock of wood':null});
TK('calendar',{name:'Calendar of the seasons',era:2,needs:['farming'],cost:150,desc:'Sowing at the right time: a longer sowing season and a tenth more grain.',
  cond:t=>has(t,'stone_circle_bones')||has(t,'sun_menhir')||has(t,'carved_menhir')||(t.harvests||0)>=6?null:'needs a standing stone to watch the sun, or six harvests'});
TK('writing',{name:'Writing',era:2,needs:['pottery'],cost:240,desc:'Signs for words and numbers: knowledge grows half again as fast and history is written down.',want:t=>1+Folk.member(t).length*.03,
  cond:t=>Folk.member(t).length<15?'needs a people of 15 or more':!Settle.of(t).some(b=>/granary/.test(b.kind)&&b.done)?'needs stores to count (a granary)':null});
TK('ironworking',{name:'Iron working',era:2,needs:['bronze'],cost:260,desc:'Iron tools: the best tools there are, and they last.',
  cond:t=>!has(t,'smithy')?'needs a smithy':!Tech.geo(t).ore?'needs ore nearby':null});
/* Early Medieval */
TK('carpentry',{name:'Carpentry and joinery',era:3,needs:['ironworking'],cost:260,desc:'Sawn and jointed timber: building a fifth faster.'});
TK('milling',{name:'Milling',era:3,needs:['wheel','farming'],cost:280,desc:'Millstones turned by water or animals: a fifth more food from grain.',
  cond:t=>(t.harvests||0)<8?'needs a steady grain harvest ('+(t.harvests||0)+' of 8)':null});
TK('rotation',{name:'Three-field rotation',era:3,needs:['calendar'],cost:300,desc:'Fields rest in turn: the soil recovers three times faster.'});
TK('riding',{name:'Horse riding',era:3,needs:['wheel','herding'],cost:240,desc:'Riders hunt and herd faster.',
  cond:t=>ownSp(t,/^horse/)<1?'needs a tamed horse':null});
TK('tanning',{name:'Tanning',era:3,needs:['bronze'],cost:220,desc:'Every carcass gives half again as many hides.',
  cond:t=>(t.res.hides||0)<4&&killsN(t)<40?'needs hides to work':null});
TK('mortar',{name:'Lime mortar and arches',era:3,needs:['masonry','carpentry'],cost:340,desc:'Tall stone houses and halls.',
  cond:t=>(t.stats.stone||0)<40?'needs more stone work ('+Math.round(t.stats.stone||0)+' of 40 loads)':null});
TK('guilds',{name:'Craft guilds',era:3,needs:['carpentry','writing'],cost:360,desc:'Craftsmen organise: smiths, potters and carpenters work a quarter faster.',
  cond:t=>Folk.member(t).filter(p=>/^(smith|potter|miner|scribe|toolmaker)$/.test(p.role)).length<3?'needs at least three craftsmen':null});
/* Medieval */
TK('heavyplough',{name:'Heavy plough and horse collar',era:4,needs:['plough','rotation','riding'],cost:420,desc:'Deep ploughing of heavy soil: a fifth more grain.'});
TK('books',{name:'Books and schools',era:4,needs:['writing','guilds'],cost:440,desc:'Copied books and teaching: knowledge grows a third faster.'});
TK('clockwork',{name:'Mechanical clock',era:4,needs:['guilds','mortar'],cost:520,desc:'A clock tower rings the hours.',
  cond:t=>(t.stats.metal||0)<30?'needs much metal worked ('+Math.round(t.stats.metal||0)+' of 30)':null});

const Tech={
  has(t,k){return!!(t&&t.knows&&t.knows[k])},
  /* what the land around the camp offers: clay on the banks, ore in the hills, a river for a mill (read once per camp) */
  geo(t){const c=t.camp;if(t.geo&&t.geo.at===c.since&&t.geo.x===c.x)return t.geo;const N=W.N,g={at:c.since,x:c.x,clay:null,ore:0,oreAt:null,river:null,bog:0};let bc=1e9,bm=1e9,br=1e9;
    for(let dy=-22;dy<=22;dy++)for(let dx=-22;dx<=22;dx++){const x=(c.x|0)+dx,y=(c.y|0)+dy;if(x<2||y<2||x>=N-2||y>=N-2)continue;const i=y*N+x,d2=dx*dx+dy*dy;
      if(d2<=144&&W.H[i]>=W.sea&&!Eco.Wet[i]&&Folk.ok(x+.5,y+.5)&&(Eco.Wet[i+1]||Eco.Wet[i-1]||Eco.Wet[i+N]||Eco.Wet[i-N]||W.H[i+1]<W.sea||W.H[i-1]<W.sea||W.H[i+N]<W.sea||W.H[i-N]<W.sea||HAB[Env.hk[i]]==='wetland')&&HAB[Env.hk[i]]!=='snow'&&d2<bc){bc=d2;g.clay=[x+.5,y+.5]}
      if(Eco.Ac[i]>=2&&Eco.Ac[i]<5||W.Vo[i]>.08)g.ore++;if(d2<=196&&HAB[Env.hk[i]]==='wetland')g.bog++;
      if(Eco.Ac[i]<=1&&d2>=16&&W.H[i]>=W.sea&&!Eco.Wet[i]&&!W.Vo[i]&&d2<bm){let r=0;for(let k=-2;k<=2;k++)for(let l=-2;l<=2;l++){const j=i+k*N+l;if(Eco.Ac[j]>=2&&Eco.Ac[j]<5)r++}if(r>=5&&Folk.ok(x+.5,y+.5)&&!Mining.spent(x,y)){bm=d2;g.oreAt=[x+.5,y+.8]}}
      if(d2<=100&&d2>=6&&Eco.Wet[i]&&Hydro.at&&Hydro.at(x+.5,y+.5)>.2){for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+ox*2,yy=y+oy*2,j=yy*N+xx;if(j>0&&j<N*N&&!Eco.Wet[j]&&W.H[j]>=W.sea&&Folk.ok(xx+.5,yy+.5)&&d2<br){br=d2;g.river=[xx+.5,yy+.5]}}}}
    g.ore=g.ore>=6&&g.oreAt?1:0;
    /* no hills: bog iron from the marsh, dug where the clay is (slower) */
    if(!g.ore&&g.bog>=8&&g.clay){g.ore=1;g.bog=1;g.oreAt=g.clay}else g.bog=0;t.geo=g;return g},
  /* woodland round the camp (for pigs) */
  woods(t){const N=W.N,cx=t.camp.x|0,cy=t.camp.y|0;let n=0;for(let dy=-8;dy<=8;dy+=2)for(let dx=-8;dx<=8;dx+=2){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=N||y>=N)continue;{const h=HAB[Env.hk[y*N+x]];if(h==='forest'||h==='taiga')n++}}return n>=4},
  /* lore gained in a quarter day */
  lore(t,ppl){const c=r=>ppl.filter(p=>p.role===r).length,adults=ppl.filter(p=>p.age>=14&&p.age<55).length,days=Econ.days(t,ppl.length);
    let L=.22+adults*.035+c('elder')*.12+(t.shaman?.15:0)+c('scribe')*.4+ppl.filter(p=>/^(toolmaker|smith|potter|miner|farmer|herder)$/.test(p.role)).length*.05;
    L*=(perm(t)?1.35:t.camp.kind==='cave'?1.1:1)*(days>3?1.15:days<1?.6:1);
    if(this.has(t,'writing'))L*=1.5;if(this.has(t,'books'))L*=1.3;if(has(t,'chapter_hall'))L*=1.25;if(has(t,'village_hall'))L*=1.1;if(has(t,'clock_tower'))L*=1.1;
    return L*(Tech.speed||1)},
  /* everything the tribe could work on now; and why the rest is out of reach */
  /* where history ends: with the Medieval age, unless the later ages are open; a people that has passed it goes on */
  cap(t){return laws.later||t&&t.era>4?8:4},
  open(t){const out=[];for(const T of Object.values(TECH)){if(t.knows[T.id]||!T.needs.every(k=>t.knows[k]))continue;if(T.era>Math.max(2,t.era+1)||T.era>this.cap(t))continue;if(!T.cond(t,T))out.push(T)}return out},
  why(t,T){const m=T.needs.filter(k=>!t.knows[k]);if(m.length)return'needs '+m.map(k=>TECH[k].name.toLowerCase()).join(' and ');if(T.era>this.cap(t))return'belongs to an age beyond the Middle Ages (World laws)';if(T.era>Math.max(2,t.era+1))return'belongs to a later age';return T.cond(t,T)},
  /* a neighbour, the parent or a daughter tribe that already knows it */
  teacher(t,id){let best=null,bd=46*46;for(const o of Folk.tribes.values()){if(o===t||!o.knows||!o.knows[id])continue;const d=(o.camp.x-t.camp.x)**2+(o.camp.y-t.camp.y)**2,tie=t.ties&&t.ties[o.id]>=2;   /* trading partners teach as if they lived next door (trade.js) */
    if(o.id===t.parent||o.parent===t.id||tie||d<bd){bd=o.id===t.parent||o.parent===t.id?-1:tie?Math.min(bd,1):d;best=o}}return best},
  tick(t,ppl){
    const K=t.knows,M=t.techMeta||(t.techMeta={});t.era=t.era||1;if(!t.prog)t.prog={};
    for(const k of['fire','stoneTools'])if(!M[k])M[k]={at:t.founded,how:'known'};
    const L=this.lore(t,ppl);t.lore=L;
    const ride=this.has(t,'riding')&&ownSp(t,/^horse/)>=2;for(const p of ppl)p.ride=ride&&(p.role==='hunter'||p.role==='herder')?1:0;   /* riders */
    const open=this.open(t);
    /* the inquiry: what the tribe needs most */
    if(!t.inq||K[t.inq]||!open.some(T=>T.id===t.inq)){const c=open.filter(T=>!T.practice).map(T=>[T,T.want(t)*(this.teacher(t,T.id)?1.6:1)*(1+Math.random()*.25)]).sort((a,b)=>b[1]-a[1])[0];t.inq=c?c[0].id:0}
    /* thought that finds nothing to work on is not lost: the elders' store of ideas (up to a year's worth) speeds up the next inquiry */
    t.bank=t.bank||0;if(!t.inq)t.bank=Math.min(L*4*8,t.bank+L);
    for(const T of open){const teach=this.teacher(t,T.id),focus=T.id===t.inq||T.practice;
      let r=L*(focus?1:.2)*(teach?2.5:1);if(T.id===t.inq&&t.bank>0){const x=Math.min(t.bank,L);t.bank-=x;r+=x}t.prog[T.id]=(t.prog[T.id]||0)+r;
      if(t.prog[T.id]>=T.cost)this.learn(t,T.id,teach)}
    this.era(t,ppl);
  },
  learn(t,id,teach,how){const T=TECH[id];if(t.knows[id])return;t.knows[id]=W.time;(t.techMeta||(t.techMeta={}))[id]={at:W.time,how:how||(teach?'learned':'discovered'),from:teach?teach.name:'',fi:teach&&teach.id||0};delete t.prog[id];if(t.inq===id)t.inq=0;
    if(id==='weaving')t.culture.wool=1;
    const first=History.first(id,t);
    const txt=TECH_TEXT[id]?TECH_TEXT[id](t):'The '+t.name+' learned '+T.name.toLowerCase()+'.';
    if(how==='inherited')return;
    Folk.event(t,(teach?txt.replace(/\.$/,'')+', taught by the '+teach.name+'.':txt)+(first?' No people in the world had done this before.':''),'discovery');
    if(id==='writing'){t.writtenFrom=W.time;Folk.event(t,'From now on the '+t.name+' write their history down. What came before is remembered only by the elders.','culture')}
    DV.emit('techLearned',t,id)},
  /* the ages */
  era(t,ppl){const K=t.knows,n=ppl.length;
    if(t.era===2&&vil(t)&&K.writing&&K.ironworking&&(K.plough||K.wheel)&&K.masonry&&n>=18)this.enter(t,3,'With writing, iron tools, '+(K.plough?'the plough':'the wheel')+' and stone walls, the village of '+t.camp.name+' grew into a place that means to stay.');
    else if(t.era===3&&K.guilds&&K.mortar&&K.milling&&K.rotation&&n>=28&&W.time-(t.eraAt||0)>YEAR*3&&Settle.of(t).filter(b=>b.done&&b.tribe&&b.kind!=='field').length>=12)this.enter(t,4,'Guilds, stone halls, the mill and rotated fields made '+t.camp.name+' a great town.')},
  enter(t,e,why){if(t.era>=e||e>this.cap(t))return;t.era=e;t.eraAt=W.time;(t.eras||(t.eras=[{era:1,at:t.founded}])).push({era:e,at:W.time});
    const first=!History.eraFirst[e];if(first)History.eraFirst[e]={tribe:t.name,at:W.time};
    Folk.event(t,'The '+t.name+' entered the time they call '+Times.era(e)+'. '+why+(first?' They are the first people in the world to do so.':''),'discovery');History.add(t,'The '+t.name+' entered the time they call '+Times.era(e)+'.','era');
    for(const id of t.members){const p=Folk.byId.get(id);if(p)p.sprRole=''}},
  /* buildings knowledge asks for (from Settle.need, after shelter and food) */
  need(t,ppl,mine){if(!perm(t))return null;const K=t.knows,r=t.res,n=ppl.length,ns=t.noSite||{},hv=k=>mine.some(b=>b.kind===k)||ns[k]&&W.time-ns[k]<YEAR*2;
    if(K.pottery&&!hv('kiln_house')&&n>=8)return{kind:'kiln_house',why:'the potters need a kiln to fire their pots'};
    {const m=Sea.need(t,ppl,mine);if(m)return m}   /* the pier and the harbour (sea.js) */
    {const m=Mining.need(t,ppl,mine);if(m)return m}   /* the mine, the gold mine, the smithy and their better successors (mining.js) */
    if(K.writing&&n>=15&&!hv('chapter_hall')&&t.era>=2)return{kind:'chapter_hall',why:'the scribes need a hall for the records'};
    if(t.era>=3&&!hv('village_hall'))return{kind:'village_hall',why:'the village needs a hall to meet in'};
    if(K.milling&&!mine.some(b=>b.kind==='watermill'||b.kind==='mill_house')){const g=this.geo(t);return g.river&&!(ns.watermill&&W.time-ns.watermill<YEAR)?{kind:'watermill',why:'grain must be ground',at:g.river}:{kind:'mill_house',why:'grain must be ground'}}
    if(K.carpentry&&!hv('carpentry'))return{kind:'carpentry',why:'the carpenters need a workshop'};
    /* the old huts make way for the houses of the age */
    if(t.era>=3&&W.time-(t.rebuildAt||0)>DAY*2){const old=mine.slice().sort((a,b)=>(b.hh?b.hh.w:0)-(a.hh?a.hh.w:0)).find(b=>b.done&&!b.natural&&b.kind!=='chief_lodge'&&b.kind!=='priest_house'&&b.kind!=='farmstead'&&SHELTER[b.kind].cat==='shelter'&&(SHELTER[b.kind].era||2)<t.era&&!mine.some(q=>q.replace===b.id)&&!(b.stay&&W.time-b.stay<YEAR*4));   /* stay: the new house would not fit there (roofs.js) */
      if(old){t.rebuildAt=W.time;return{kind:this.house(t,mine),why:'the old '+SHELTER[old.kind].name.toLowerCase()+' is to be rebuilt as a house of the new age',replace:old.id}}}
    if(K.tanning&&!hv('tannery'))return{kind:'tannery',why:'the hides should be tanned'};
    if(t.era>=3&&(r.grain||0)>25&&!hv('raised_granary'))return{kind:'raised_granary',why:'one granary no longer holds the harvest'};
    if(K.milling&&t.era>=3&&!hv('bakery'))return{kind:'bakery',why:'the village wants bread from its flour'};
    if(K.guilds&&!hv('stone_guildhall'))return{kind:'stone_guildhall',why:'the guilds need a hall'};
    if(K.clockwork&&!hv('clock_tower')&&(r.metal||0)>=1)return{kind:'clock_tower',why:'the town wants a clock'};
    return null},
  /* the house of the age, for the climate */
  house(t,mine){const E=ERA_HOUSES[Math.min(8,t.era)];if(!E)return null;const ci=Eco.idx(t.camp),temp=Env.temp(ci,true),h=HAB[Env.hk[ci]],
      L=(temp<.3?E.cold:h==='wetland'?E.wet:h==='desert'||h==='savanna'||temp>.74?E.dry:E.any)||E.any;
    let list=L.filter(k=>this.has(t,'masonry')||!SHELTER[k].cost.stone||SHELTER[k].cost.stone<3);if(!list.length)list=L;
    /* the kind the village has fewest of, so the street is not all one house */
    const cnt=k=>mine.filter(b=>b.kind===k).length,n=mine.length;return list.slice().sort((a,b)=>cnt(a)-cnt(b)||((list.indexOf(a)+n+t.id)%list.length)-((list.indexOf(b)+n+t.id)%list.length))[0]},
  /* ---- the new trades ---- */
  assign(t,ppl,pool,want){const K=t.knows,r=t.res,days=Econ.days(t,ppl.length),n=ppl.length;{const at=ppl.some(p=>/^(smith|potter|miner|scribe)$/.test(p.role));if(days<(at?1.8:3)||(t.supply!=null&&t.supply<(at?.6:.75)&&days<8)){if(days>1.3&&n>=14&&K.smelting&&Mining.lv(t)&&((r.ore||0)>=2||(r.metal||0)>=.5))want.smith=1;return}}   /* in lean times one smith stays at the forge: without tools everything goes slower still */
      /* crafts only when food is secure */
    if(K.pottery&&perm(t)&&n>=14&&(r.pots||0)<n*.6)want.potter=1;
    Mining.assign(t,ppl,want);
    /* the scribe: an elder who knows the old stories, or (in a big village) a younger one */
    if(K.writing&&n>=12){const el=ppl.filter(p=>p.role==='elder'||p.role==='scribe'||p.base==='elder').sort((a,b)=>a.age-b.age)[0];if(el&&el.age<75)el.job='scribe';else if(n>=24)want.scribe=1}},
  /* where a craftsman works: at the door of the workshop, or by the fire when it cannot be reached */
  spot(p,t,b,dx,dy){const c=t.camp;if(b&&(p.blocked||0)<6){const d=Settle.door(b),x=d[0]+dx,y=d[1]+dy;if(Folk.ok(x,y)&&Eco.region(x,y)===Eco.region(p.x,p.y))return[x,y,b.id]}
    if((p.blocked||0)>=6&&Math.random()<.1)p.blocked=0;return[c.x+dx*2-.6,c.y+.8+dy,0]},
  job(p,t){const r=t.res;
    /* no wood for the kiln or the forge: the craftsman fetches it himself */
    if((p.role==='smith'&&(r.ore||0)>=2||p.role==='potter'&&(r.clay||0)>=2)&&(r.wood||0)<1){const tr=Settle.tree(p,t);if(tr){Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tree=tr;return true}}
    switch(p.role){
      case'potter':{const k=Settle.of(t).find(b=>b.kind==='kiln_house'&&b.done);if((r.clay||0)>=2&&r.wood>=.5){const s=this.spot(p,t,k,.3,.2);Folk.set(p,'pots',s[0],s[1]);p.tgt=s[2];return true}
        const g=this.geo(t).clay;if(g){Folk.set(p,'digClay',g[0]+(Math.random()-.5)*.6,g[1]+(Math.random()-.5)*.6);return true}return false}
      case'miner':return Mining.miner(p,t);
      case'smith':return Mining.smith(p,t);
      case'scribe':{const h=Settle.of(t).find(b=>(b.kind==='chapter_hall'||b.kind==='village_hall'||b.kind==='chief_lodge')&&b.done);const d=this.spot(p,t,h,(Math.random()-.5)*.6,.25);
        Folk.set(p,'write',d[0],d[1]);return true}
    }return false},
  work(p,t,dt){if(Sea.work(p,t,dt))return true;if(Mining.work(p,t,dt))return true;const r=t.res,g=typeof Town!=='undefined'?Town.guild(t,p.role)*(1+(typeof Polity!=='undefined'?Polity.mod(t,'craft'):0)):this.has(t,'guilds')?1.25:1;
    switch(p.state){
      case'digClay':if(!Folk.arrived(p,.6))break;if((p.stT%1.2)<dt)p.lunge=.3;if(p.stT>8){p.carry=2;p.carryKind='clay';Folk.done(p)}break;
      case'pots':{if(!Folk.arrived(p,.6))break;if((p.stT%1)<dt)p.lunge=.2;const k=p.tgt&&Settle.byId.get(p.tgt)?2:1;if(p.stT>14/k/g){if((r.clay||0)>=2&&r.wood>=.5){r.clay-=2;r.wood-=.5;r.pots=(r.pots||0)+2;Econ.flow(t,'clay',-2);Econ.flow(t,'wood',-.5);Econ.flow(t,'pots',2);
          if(!t.potsMade){t.potsMade=1;Folk.event(t,p.name+' fired the first clay pots of the '+t.name+'.','economy')}}Folk.done(p)}break}
      case'write':if(!Folk.arrived(p,.6))break;if(p.stT>COMMIT.write)Folk.done(p);break;
      default:return false}
    return true},
  /* the best metal the tribe can work: 1 copper, 2 bronze, 3 iron */
  grade(t){return this.has(t,'ironworking')?3:this.has(t,'bronze')?2:this.has(t,'smelting')?1:0},
  metalName(g){return['stone','copper','bronze','iron'][Math.round(g)]||'stone'},
  /* the effects of knowledge, asked for by the systems they change */
  yield(t){return(this.has(t,'plough')?1.3:1)*(this.has(t,'calendar')?1.1:1)*(this.has(t,'rotation')?1.1:1)*(this.has(t,'heavyplough')?1.2:1)},
  meal(t){const m=Settle.of(t).some(b=>(b.kind==='watermill'||b.kind==='mill_house')&&b.done),k=Settle.of(t).some(b=>b.kind==='bakery'&&b.done);return 3*(m?1.2:1)*(k?1.1:1)},
  keep(t){const r=t.res||{};return(r.pots||0)>=Math.max(1,t.members.size*.3)?.7:1},
  build(t){return(this.has(t,'carpentry')?1.2:1)*(Settle.of(t).some(b=>b.kind==='carpentry'&&b.done)?1.15:1)},
  /* the ages' clothes: the role a person's sprite is chosen for */
  dressRole(role,era,sex){if(era<3)return role;
    const F=sex==='F';   /* only roles with sprites of the age for that sex (content/civ_assets.js): nobody turns into a knight or a monk */
    return{chief:era>=4||F?'noble':'chief',toolmaker:F?'farmer':'blacksmith',smith:F?'farmer':'blacksmith',potter:F?'farmer':'craftsman',scribe:F?'healer':'administrator',
      builder:F?'farmer':era>=4?'mason':'builder',gatherer:F?'gatherer':'farmer',wanderer:'migrant',infant:'child',shaman:'priest'}[role]||role},
};

/* how each discovery is told */
const TECH_TEXT={
  bow:t=>'The hunters of the '+t.name+' learned to string a bow: they now strike from afar.',
  nets:t=>'The '+t.name+' began to knot nets and weave fish traps.',
  herbs:t=>'The healers of the '+t.name+' learned which herbs cool a fever.',
  pottery:t=>'Discovery of pottery: the '+t.name+' shaped clay from the banks near '+t.camp.name+' and fired it in the hearth.',
  farming:t=>'Discovery of farming: the '+t.name+' sowed the wild grain they had gathered, near '+t.camp.name+'.',
  herding:t=>'The '+t.name+' began to keep animals instead of only hunting them.',
  swine:t=>'The '+t.name+' caught boar piglets in the woods and raised them by hand: they began to keep pigs.',
  weaving:t=>'The '+t.name+' began to spin and weave wool into warm clothing.',
  masonry:t=>'The '+t.name+' learned to fit stones into walls that stand without mortar.',
  smelting:t=>'Discovery of metal: green stones from the hills melted in the kiln of the '+t.name+' and ran out as copper.',
  bronze:t=>'The smiths of the '+t.name+' mixed metals into bronze, harder than copper.',
  plough:t=>'The '+t.name+' yoked their cattle to a plough: the fields are turned deeper and faster.',
  wheel:t=>'The '+t.name+' made the first wheel: carts now carry their loads.',
  calendar:t=>'Watching the sun rise over their stones, the '+t.name+' learned to count the days of the year.',
  writing:t=>'Discovery of writing: the '+t.name+' began to mark words and numbers on clay and wood.',
  ironworking:t=>'The '+t.name+' learned to work iron: their tools are the strongest yet.',
  carpentry:t=>'With iron saws and chisels the '+t.name+' learned to joint timber.',
  milling:t=>'The '+t.name+' set millstones turning: grain is ground into flour.',
  rotation:t=>'The '+t.name+' divided their fields into three, letting one rest each year.',
  riding:t=>'The '+t.name+' learned to ride their horses.',
  tanning:t=>'The '+t.name+' learned to tan hides into leather.',
  mortar:t=>'The masons of the '+t.name+' burned lime for mortar and raised the first arches.',
  guilds:t=>'The craftsmen of the '+t.name+' formed guilds.',
  heavyplough:t=>'The '+t.name+' harnessed horses to a heavy plough with a padded collar.',
  books:t=>'The '+t.name+' began to copy books and teach their children letters.',
  clockwork:t=>'The '+t.name+' built a clock that strikes the hours.',
};

/* ===== the world's own history ===== */
const History={
  firsts:{},eraFirst:{},log:[],
  reset(){this.firsts={};this.eraFirst={};this.log=[]},
  first(id,t){if(this.firsts[id])return false;this.firsts[id]={tribe:t.name,tid:t.id,at:W.time};if(TECH[id].cost>0)this.add(t,'The '+t.name+' were the first people in the world to know '+TECH[id].name.toLowerCase()+'.','first');return true},
  add(t,text,kind){this.log.push({at:W.time,when:Folk.when(),tribe:t?t.name:'',text,kind});if(this.log.length>400)this.log.shift()},
  /* every tribe that ever lived: [{t, from, to, eras:[{era,at}]}] */
  lines(){const all=[...Folk.tribes.values(),...(Folk.graveyard||[])];return all.map(t=>({t,from:t.founded,to:t.gone||W.time,eras:t.eras||[{era:1,at:t.founded}]})).sort((a,b)=>a.from-b.from)},
};
DV.on('worldBuilt',()=>History.reset());
DV.on('tribeFounded',t=>{t.eras=[{era:1,at:t.founded}];
  const P=t.parent&&(Folk.tribes.get(t.parent)||(Folk.graveyard||[]).find(q=>q.id===t.parent));
  if(P&&P.knows){for(const k in P.knows)if(!t.knows[k]){t.knows[k]=P.knows[k];(t.techMeta||(t.techMeta={}))[k]={at:W.time,how:'inherited',from:P.name}}
    if(P.era>=2){t.era=P.era;for(let e=2;e<=P.era;e++)t.eras.push({era:e,at:t.founded})}if(P.culture&&P.culture.wool)t.culture.wool=1;if(P.writtenFrom)t.writtenFrom=t.founded}
  if(Folk.tribes.size===1&&!(Folk.graveyard||[]).length)History.add(t,'The '+t.name+' became the first tribe in the world.','first')});
DV.on('historyEvent',(t,e)=>{if(t&&/collapse/.test(e.kind)&&/scattered|last of/.test(e.text))History.add(t,e.text,'collapse');if(t&&e.kind==='split')History.add(t,e.text,'split');if(t&&e.kind==='settlement'&&/village of/.test(e.text))History.add(t,e.text,'era')});

;
