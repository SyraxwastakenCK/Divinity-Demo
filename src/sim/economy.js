/* ---- src/sim/economy.js ---- */
'use strict';
/* ===== Phase 3.3: economy, professions and agriculture =====
   Goods      every tribe keeps a stock of real goods: grain, seed, wood, reeds and grass, hides, stone, tools, wool. Each
              one is produced by work in the world and used up by something (building, tools, food, clothing). A ledger
              counts what came in and went out each day; shortages are noticed and change what people do.
   Professions the tribe's needs decide who does what: hunters, gatherers and fishers feed the camp; builders build;
              woodcutters fell trees for the wood pile; toolmakers fetch stone and knap tools (tools make every job
              faster and wear out); farmers clear, sow, weed and harvest fields; herders tame, graze, milk and shear the
              animals. Professions appear only when the tribe has found what they need (farming, herding, a permanent camp).
   Farming    discovered by a settled tribe that has gathered wild grain and has fertile land near water. Fields are
              cleared on the best soil; grain is sown in spring and grows with the soil, water, warmth and weather (drought
              and frost ruin crops, deer graze unfenced fields); ripe grain is harvested before it rots; part of every
              harvest is kept as seed; soil tires with each harvest and rests when fallow; dung from the pen enriches it.
              Grain keeps far better in a granary than in baskets.
   Herding    the domestic species (goats, sheep, cattle, horses) live wild in the world from the start. A settled tribe
              that hunts them learns to keep them: herders creep up on the young and the tame-tempered, lead them home and
              build a pen. Kept animals breed, graze where the herder takes them by day and sleep in the pen at night;
              they give milk in the warm seasons and wool in spring, and surplus males are slaughtered in autumn. Wolves
              take animals left outside the fence.
   A permanent camp that farms or herds becomes a village: the tribe enters the Late Primitive age, builds wooden houses,
   a granary and a well when water is far, and its farmers and herders wear the clothes of village people. */
const GOODS={grain:'grain',seed:'seed grain',wood:'wood',thatch:'reeds and grass',hides:'hides',stone:'stone',tools:'tools',wool:'wool'};
const STOCK=['hunt','gather','fish'];
/* what grows in a field, and the field sprites (assets/buildings/fe_* empty and fp_* planted, same layout). Old-world
   crops only: no maize, potatoes, tomatoes, sunflowers or pumpkins in a primitive or medieval world. */
const CROPS={wheat:{e:'fe_plain',p:'fp_wheat',name:'emmer wheat',grain:1},barley:{e:'fe_ridged',p:'fp_barley',name:'barley',grain:1},peas:{e:'fe_rope',p:'fp_peas',name:'peas'},
  beans:{e:'fe_trough',p:'fp_beans',name:'beans'},roots:{e:'fe_channel',p:'fp_roots',name:'turnips and roots'},greens:{e:'fe_spiral',p:'fp_spiral',name:'young greens'},
  onions:{e:'fe_irrigated',p:'fp_onion',name:'onions and leeks'},turnips:{e:'fe_wicker_high',p:'fp_turnip',name:'turnips',fenced:1},cabbage:{e:'fe_rail_gate',p:'fp_cabbage',name:'cabbage',fenced:1},
  paddy:{e:'fe_paddy',p:'fp_paddy',name:'wet-field grain',grain:1},terrace:{e:'fe_terrace',p:'fp_terrace',name:'terraced greens and roots'}};
const FENCED_ALT={wheat:'turnips',barley:'turnips',peas:'cabbage',beans:'cabbage',roots:'turnips',greens:'cabbage',onions:'cabbage'};
const WILD_STOCK={goat:.8,sheep:.8,horse_spotted:.45,horse_saddled:.25};   /* wild ancestors of the farm animals (share of their normal density). No wild cattle: cows come with herding (Herd.cattle) */
const MILK={cow:1.2,goat:.5,sheep:.4};
Object.assign(FOLK_STATE,{till:'Clearing a field',sow:'Sowing grain',tendField:'Weeding the field',harvest:'Harvesting',fence:'Fencing the field',quarry:'Gathering stone',craft:'Making stone tools',
  tame:'Taming an animal',lead:'Leading an animal home',herd:'Grazing the herd',drive:'Driving the herd home',milk:'Milking',shear:'Shearing sheep',feed:'Feeding the animals',slaughter:'Slaughtering an animal'});
Object.assign(ROLE_NAME,{farmer:'Farmer',herder:'Herder',woodcutter:'Woodcutter',toolmaker:'Toolmaker',builder:'Builder'});
Object.assign(COMMIT,{till:25,sow:36,tendField:16,harvest:36,fence:15,quarry:40,craft:16,tame:35,lead:40,herd:45,drive:40,milk:8,shear:10,feed:8,slaughter:10});
Object.assign(PREY,{cow:.8,horse_spotted:.55,horse_saddled:.5,pig:.7});
const WORK_STILL={till:1,sow:1,tendField:1,harvest:1,fence:1,quarry:1,craft:1,milk:1,shear:1,feed:1,slaughter:1};
Object.assign(SHELTER,{
  field:{name:'Field',cat:'farm',cap:0,proc:1,work:12,foot:2.4,fn:'Cleared and tilled ground where grain is sown in spring and harvested in late summer.'},
  animal_pen:{name:'Animal pen',cat:'pen',cap:0,animals:10,cost:{wood:5},work:22,foot:2.6,fn:'A fenced pen with a shelter: the herd sleeps here, safe from wolves.'},
  granary:{name:'Granary',cat:'storage',cap:0,cost:{wood:6,thatch:3},work:30,foot:1.7,fn:'A raised store on posts: grain stays dry and out of reach of mice. Grain spoils four times slower.'},
  well:{name:'Well',cat:'well',cap:0,cost:{stone:4,wood:2},work:30,foot:1.4,fn:'A stone-lined well: water at the heart of the village.'},
  log_house:{name:'Log house',cat:'shelter',cap:6,warm:.95,cost:{wood:8,thatch:2},work:44,foot:2.1,fn:'Notched logs under a thatched roof: a warm village house.'},
  timber_house:{name:'Timber house',cat:'shelter',cap:7,warm:.9,cost:{wood:8,thatch:3},work:48,foot:2.2,fn:'A timber frame filled with wattle and daub: a large village house.'},
  cottage:{name:'Cottage',cat:'shelter',cap:6,warm:.85,cost:{wood:6,thatch:3,stone:2},work:46,foot:2.1,fn:'Daubed walls, a thatched roof and a hearth: a village house for a family.'},
});

const Econ={
  /* for how many days there is food: the meals in store and the grain in the granary (a village used to think itself
     starving, and stop building, with hundreds of baskets of grain in the barn) */
  days(t,n){return(t.store+Math.max(0,((t.res&&t.res.grain)||0)-2)*2.6)/Math.max(1,(n||t.members.size)*.67)},
  res(t){const r=t.res||(t.res={});for(const k in GOODS)if(r[k]==null)r[k]=0;return r},
  /* the ledger: what each good gained and lost today, kept for the last four days */
  flow(t,k,v){if(!t||!v)return;const L=t.ledger||(t.ledger={day:Math.floor(W.time/DAY),cur:{},past:[]});const d=Math.floor(W.time/DAY);
    if(d!==L.day){L.past.push(L.cur);if(L.past.length>4)L.past.shift();L.cur={};L.day=d}const e=L.cur[k]||(L.cur[k]=[0,0]);if(v>0)e[0]+=v;else e[1]-=v},
  rate(t,k){const L=t.ledger;if(!L||!L.past.length)return null;let a=0,b=0;for(const p of L.past){const e=p[k];if(e){a+=e[0];b+=e[1]}}return[a/L.past.length,b/L.past.length]},
  knows(t,k){return t.knows&&t.knows[k]},
  workers(t){return Folk.member(t,p=>p.age>=14&&p.age<60).length},
  /* stone tools make work faster; without enough of them work is slower */
  eff(t){if(!t)return 1;const w=Math.max(1,this.workers(t)),g=t.tg||0;return(t.res&&t.res.tools>=w*.5)?1.2+g*.1:t.res&&t.res.tools>=1?1.08+g*.04:1},
  /* new tools join the stock: the stock's grade (0 stone .. 3 iron) is the average of what is in it */
  addTools(t,n,g){const r=this.res(t),old=r.tools;t.tg=((t.tg||0)*old+g*n)/Math.max(.01,old+n);r.tools+=n;this.flow(t,'tools',n)},

  /* ---------- the tribe's economy, every quarter day (after Settle.tick) ---------- */
  tick(t,ppl){
    const r=this.res(t),dt=DAY/4,s=seasonAt();t.knows=t.knows||{fire:1,stoneTools:1};t.era=t.era||1;
    const gran=Settle.of(t).some(b=>(b.kind==='granary'||b.kind==='wicker_granary'||b.kind==='raised_granary')&&b.done);
    /* grain keeps in a granary; in baskets mice and damp take it */
    const lost=r.grain*(gran?.01:.04*Tech.keep(t))*dt/DAY;r.grain-=lost;this.flow(t,'grain',-lost);
    /* when the meal store runs low, grain is ground and cooked */
    const need=ppl.length*.67;if(t.store<need*1.5&&r.grain>.1){const k=Math.min(r.grain,(need*2.2-t.store)/3);r.grain-=k;t.store+=k*Tech.meal(t);this.flow(t,'grain',-k)}
    /* tools wear out with use */
    const w=ppl.filter(p=>p.age>=14&&p.age<60).length,wear=Math.min(r.tools,w*.02*(1-(t.tg||0)*.2)*dt/DAY);if(r.pots>0){const br=Math.min(r.pots,r.pots*.03*dt/DAY);r.pots-=br}   /* metal tools last longer; pots break */r.tools-=wear;this.flow(t,'tools',-wear);
    /* wool becomes clothing: warmer people */
    if(t.knows.weaving&&!t.culture.wool)t.culture.wool=1;
    this.discover(t,ppl);Tech.tick(t,ppl);
    Farm.tick(t,ppl,dt);Herd.tick(t,ppl,dt);if(typeof Trade!=='undefined')Trade.plan(t);if(typeof Town!=='undefined')Town.tick(t,ppl);if(typeof Polity!=='undefined')Polity.tick(t,ppl);if(typeof Fort!=='undefined')Fort.tick(t,ppl);
  },
  discover(t,ppl){
    const K=t.knows;   /* farming, herding and the rest are worked out in tech.js */
    /* the long primitive age ends only when a settled, farming or herding people has lived for years in one place */
    if(t.camp.kind==='permanent'&&(K.farming||K.herding)&&W.time-t.founded>YEAR*7&&(K.farming&&t.harvests>=2||Herd.of(t).length>=4)&&(Settle.of(t).filter(b=>b.done&&SHELTER[b.kind].cat==='shelter'&&!SHELTER[b.kind].natural).length>=3||Settle.of(t).some(b=>b.natural)&&Settle.of(t).filter(b=>b.done&&!b.natural&&b.kind!=='field').length>=5)){   /* a cave band with fields and buildings outside is a village too */
      t.camp.kind='village';Folk.event(t,'The village of '+t.camp.name+' was established.','settlement');this.era2(t)}
  },
  era2(t){Tech.enter(t,2,'Fields, herds and lasting houses made '+t.camp.name+' a village.')},
  /* who does what: the base roles from Folk.roles, then the tribe's needs */
  assign(t,ppl){
    const K=t.knows,r=t.res,s=seasonAt(),perm=t.camp.kind==='permanent'||t.camp.kind==='village';
    const days=Econ.days(t,ppl.length),fields=Settle.of(t).filter(b=>b.kind==='field'),animals=Herd.of(t).length;
    const fwork=fields.filter(f=>!f.done||f.stage==='ripe'||f.stage==='growing'&&f.care<.6||Farm.sowing(t)&&f.stage!=='growing'&&f.stage!=='ripe'&&r.seed>=.4).length;
    const want={farmer:K.farming?Math.min(Math.max(4,Math.round(ppl.length/6)),Math.ceil(fwork*.8)+(fields.length<Farm.want(t,ppl)&&s!==3?1:0)):0,
      herder:K.herding?Math.max(1,Math.min(3,Math.round(animals/7)+(animals<4?1:0))):0,
      woodcutter:perm&&(r.wood<14||t.project)&&ppl.length>=6&&days>(r.wood<3?.6:2)?(days<=2?1:ppl.length>=26&&r.wood<10?Math.min(7,3+Math.floor(Math.max(0,ppl.length-26)/18)):ppl.length>=16&&(r.wood<15||(r.ore||0)>=2&&r.wood<3)?2:1):0,
      toolmaker:(r.tools<this.workers(t)*.7)&&ppl.length>=6&&days>(r.tools<this.workers(t)*.25?.6:2)&&!(Tech.has(t,'smelting')&&((r.ore||0)>=2||(r.metal||0)>=.5)&&Settle.of(t).some(b=>b.kind==='smithy'&&b.done))?Math.min(3,Math.ceil(ppl.length/50)):0};   /* no ore for the smith: blades of stone again */
    t.craftW=(want.toolmaker||(r.ore||0)>=2&&Mining.lv(t))&&r.tools<this.workers(t)*.7?1.6:0;   /* wood the builders leave for the craftsmen */
    Tech.assign(t,ppl,null,want);
    if(days<2)want.herder=Math.min(want.herder,animals?1:days>1?1:0);   /* food first */
    const pool=ppl.filter(p=>(p.base==='gatherer'||p.base==='hunter'||p.base==='fisher')&&!(p.sol&&p.sol.full)).sort((a,b)=>(a.base==='hunter')-(b.base==='hunter')||(a.base==='fisher')-(b.base==='fisher'));
    const sup=t.supply==null?1:t.supply,keep=Math.max(1,Math.ceil(pool.length*(days<2?.5:days<5||sup<.9?.35:.2)));   /* someone always keeps finding food: more of them when less comes in than is eaten */
    want.fisher=typeof Sea!=='undefined'&&Sea.pier(t)?Math.min(5,1+Math.floor(ppl.length/13)):0;   /* the boats need hands (sea.js) */
    const pick={};let free=Math.max(0,pool.length-keep);
    /* the first two farmers, then the crafts and the wood, then the rest of the farmers: a small village still has its smith */
    const order=[['farmer',2],['smith'],['toolmaker'],['fisher',1],['herder'],['woodcutter'],['farmer'],['potter'],['fisher'],['potter'],['miner'],['scribe']];
    for(const[k,cap]of order){pick[k]=pick[k]||[];const lim=cap?Math.min(cap,want[k]||0):(want[k]||0);for(let n=pick[k].length;n<lim&&free>0;n++){const sc=p=>k==='fisher'?(p.skill.fish||0)+(p.sailed||0)*.05:k==='farmer'?p.skill.gather:k==='herder'?(p.skill.herd||0)+p.trait.kind*.3:k==='toolmaker'||k==='smith'||k==='potter'?(p.skill.craft||0)+p.age*.005+(p.role===k?.3:0):k==='scribe'?p.age*.02+p.trait.lead*.3-p.skill.hunt+(p.ltr||0)*2:k==='miner'?p.skill.hunt*.2+p.age*-.005+.5:p.skill.hunt*.3;
      const c=pool.filter(p=>!p.job).sort((a,b)=>sc(b)-sc(a))[0];if(!c)break;c.job=k;pick[k].push(c);free--}}
    for(const p of ppl){let role=p.sol&&p.sol.full&&p.base!=='chief'&&p.base!=='shaman'&&p.base!=='elder'?'soldier':p.job||p.base;if(t.builders&&t.builders.has(p.id)&&(role==='gatherer'||role==='hunter'||role==='fisher'))role='builder';p.job=0;
      if(p.role!==role){if(p.role&&role!=='infant'&&role!=='child'&&p.role!=='infant'&&!(p.role==='builder'||role==='builder'))Folk.note(p,'Now works as '+ROLE_NAME[role].toLowerCase());p.role=role}Folk.dress(p,t)}
  },

  /* ---------- jobs (from Folk.decide) ---------- */
  job(p,t){if(Geology.job(p,t))return true;   /* the ores of the hills (geology.js) */
    /* harvest time: every free hand helps bring in ripe grain */
    if((p.role==='gatherer'||p.role==='builder'||p.role==='woodcutter'||p.role==='toolmaker'||p.role==='hunter'&&!t.hunt)&&p.age>=12){const f=Settle.of(t).find(f=>f.kind==='field'&&f.done&&f.stage==='ripe'&&Folk.list.filter(q=>q.state==='harvest'&&q.tgt===f.id).length<2);if(f){Farm.go(p,f,'harvest');return true}}
    /* seed time: the days are few, so the free hands sow beside the farmers */
    if((p.role==='gatherer'||p.role==='builder'||p.role==='woodcutter'||p.role==='toolmaker')&&p.age>=12&&t.knows&&t.knows.farming&&(t.res.seed||0)>=.8&&Farm.sowing(t)){const F=Settle.of(t).filter(f=>f.kind==='field');const f=F.length&&Farm.toSow(p,F);if(f&&Folk.member(t,q=>q.state==='sow').length<Math.ceil(F.length/2)){Farm.go(p,f,'sow');return true}}
    /* a hand or two for the herders' first pen */
    if(t.penPj&&(p.role==='gatherer'||p.role==='builder'||p.role==='woodcutter')&&p.age>=15&&Math.random()<.3){const b=Settle.byId.get(t.penPj);if(b&&!b.done&&Folk.member(t,q=>q.state==='build'&&q.tgt===b.id).length<3&&Settle.job(p,t,b))return true}
    switch(p.role){
      case'potter':case'miner':case'smith':case'scribe':return Tech.job(p,t);
      case'farmer':return Farm.job(p,t);
      case'herder':return Herd.job(p,t);
      case'woodcutter':{const tr=Settle.tree(p,t);if(tr){Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tree=tr;return true}return false}
      case'toolmaker':{const r=t.res;if(Tech.has(t,'pottery')&&(r.pots||0)<t.members.size*.4&&!Folk.member(t).some(q=>q.role==='potter')&&(r.wood||0)>=1&&Math.random()<(r.tools<this.workers(t)*.25?.15:.5)){p.role='potter';const ok=Tech.job(p,t);p.role='toolmaker';if(ok)return true}   /* the craftsman fires pots too */
        if(t.mil&&(r.tools>=this.workers(t)*.6||t.mil.bare>0&&Math.random()<.4)&&Military.make(p,t))return true;   /* spears and shields for the militia */
        if(r.stone>=1&&r.wood>=.5){Folk.set(p,'craft',t.camp.x-1.1+Math.random()*.4,t.camp.y+.9);return true}
        if(r.stone<1){const q=this.quarry(p,t);if(q){Folk.set(p,'quarry',q[0],q[1]);return true}}
        if(r.wood<.5){const tr=Settle.tree(p,t);if(tr){Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tree=tr;return true}}return false}
    }
    return false},
  /* stone: rocky ground, or river pebbles */
  quarry(p,t){const N=W.N,c=t.camp;let best=null,bd=1e9;
    for(let k=0;k<50;k++){const x=c.x+(Math.random()-.5)*32,y=c.y+(Math.random()-.5)*26,i=(y|0)*N+(x|0);if(i<0||i>=N*N||!Folk.ok(x,y))continue;
      const rock=Eco.Ac[i]>=2||Eco.Ac[i]===1&&Math.random()<.2,bank=Eco.atWater(i)&&W.H[i]>=W.sea;if(!rock&&!bank)continue;const d=(x-c.x)**2+(y-c.y)**2+(rock?0:40);if(d<bd){bd=d;best=[x,y]}}
    return best},
  work(p,t,dt){
    const e=this.eff(t);
    switch(p.state){
      case'quarry':if(!Folk.arrived(p,.6))break;if((p.stT%1.2)<dt)p.lunge=.3;if(p.stT>9/e){p.carry=2;p.carryKind='stone';Folk.done(p)}break;
      case'craft':{if(!Folk.arrived(p,.6))break;if((p.stT%.9)<dt)p.lunge=.28;const r=t.res,ws=Settle.of(t).some(b=>b.kind==='workshop_hut'&&b.done)?1.5:1;p.mineT=(p.mineT||0)+dt;if(p.mineT>12/e/ws*(1.3-(p.skill.craft||0)*.5)){
        p.mineT=0;if(r.stone>=1&&r.wood>=.5){r.stone-=1;r.wood-=.5;this.addTools(t,2.4*(ws>1?1.4:1)*(1+Math.min(3,(t.era||1)-1)*.35),0);this.flow(t,'stone',-1);this.flow(t,'wood',-.5);p.skill.craft=Math.min(1,(p.skill.craft||0)+.03);
          if(!t.toolsMade){t.toolsMade=1;Folk.event(t,p.name+' became the '+t.name+'\'s first toolmaker, knapping blades and axe heads at '+t.camp.name+'.','economy')}}Folk.done(p)}break}
      default:if(Tech.work(p,t,dt))break;if(Farm.work(p,t,dt)===false)Herd.work(p,t,dt);
    }
  },
};

/* ===================== fields and crops ===================== */
const Farm={
  /* the crop suits the ground: wet ground gets a flooded field, hillsides terraces, the rest grain first, then pulses and roots */
  crop(t,s,n){const i=Eco.idx({x:s.x,y:s.y-.8}),h=HAB[Env.hk[i]];if(h==='wetland'&&Env.temp(i,true)>.55)return'paddy';   /* wet-field grain only where it is warm */if(Eco.Ac[i]===1||W.SL&&W.SL[i]>.03)return'terrace';
    const list=['wheat','barley','peas','beans','roots','greens','onions'];return n<2?['wheat','barley'][(t.id+n)%2]:list[(t.id*3+n)%list.length]},
  /* sowing time: spring and the first part of summer */
  sowing(t){return((W.time/YEAR)%1+.125)%1<(t&&Tech.has(t,'calendar')?.5:.4)},   /* a calendar lengthens the sowing season */
  want(t,ppl){return t.knows&&t.knows.farming?Math.min(Tech.has(t,'plough')?18:11,Math.max(1,Math.round(ppl.length/(Tech.has(t,'plough')?3.5:4)))):0},
  fert(x,y){const N=W.N,i=(y|0)*N+(x|0);if(i<0||i>=N*N)return 0;const tp=Env.temp(i,true);if(tp<.22||tp>.86)return 0;
    return cl((typeof Strategic!=='undefined'?Strategic.soil(x,y):0)+Env.Gc[i]*.5+Env.Bc[i]*.12+(Env.Wd[i]<=2?.35:Env.Wd[i]<=4?.2:0)-Math.abs(tp-.55)*.6,0,1)},
  ok(x,y,w,h){const N=W.N;if(W.oases&&W.oases.length){const oz=oasisNear(x,y-h/2);if(oz&&oz.d<oz.o.rs+w*.5+.3)return false}for(let yy=y-h;yy<=y+.01;yy+=.5)for(let xx=x-w/2;xx<=x+w/2+.01;xx+=.5){if(!Folk.ok(xx,yy))return false;const i=(yy|0)*N+(xx|0);if(Eco.Ac[i]>0||Eco.Wet[i]||W.Vo[i]>.05||W.H[i]<W.sea)return false}
    if(Hydro.falls&&Hydro.falls.some(f=>Math.hypot(f.x-x,f.y-y)<3))return false;return true},
  /* the best free ground for a new field near the camp */
  site(t){const c=t.camp,d=SHELTER.field;let best=null,bs=-1;
    const clash=(x,y)=>t.holy&&Math.hypot(x-t.holy.x,y-t.holy.y)<Sanctum.R(t.holy)+1.6||Settle.list.some(b=>{const bd=SHELTER[b.kind];if(b.kind==='field')return Math.abs(b.x-x)<d.foot+.05&&Math.abs(b.y-y)<1.65;   /* strips may lie side by side, a balk between */
      return Math.abs(b.x-x)<(bd.foot+d.foot)*.52+.2&&Math.abs(b.y-y)<1.6});
    if(typeof Layout!=='undefined'){const p=Layout.pick(t,'field',d.foot,(x,y)=>this.ok(x,y,d.foot,1.6)&&!clash(x,y)&&!(typeof Fort!=='undefined'&&Fort.blocks(x,y,d.foot*.5+.6))&&this.fert(x,y-.8)>.25);if(p)return{x:p[0],y:p[1],fert:(this.fert(p[0],p[1])+this.fert(p[0]-.8,p[1]-.8)+this.fert(p[0]+.8,p[1]-.8))/3}}   /* fields in rows towards the best soil */
    for(let k=0;k<50;k++){const a=Math.random()*6.283,r=3.6+Math.random()*(7+Math.min(6,Settle.of(t).length*.12)),x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.8+.8;if(!this.ok(x,y,d.foot,1.6))continue;
      let clash=false;for(const b of Settle.list){const bd=SHELTER[b.kind];if(Math.abs(b.x-x)<(bd.foot+d.foot)*.52+.2&&Math.abs(b.y-y)<(b.kind==='field'?1.9:1.6)){clash=true;break}}if(clash)continue;
      const f=(this.fert(x,y)+this.fert(x-.8,y-.8)+this.fert(x+.8,y-.8))/3,s=f-r*.03;if(s>bs){bs=s;best={x,y,fert:f}}}
    return best},
  tick(t,ppl,dt){
    if(!t.knows.farming)return;const s=seasonAt(),fields=Settle.of(t).filter(b=>b.kind==='field'&&b.done);
    for(const f of fields){const i=Eco.idx(f),tp=Env.temp(i),wx=Env.weatherAt(i);
      f.care=Math.max(0,(f.care||.5)-dt/DAY*.25);
      if(f.stage==='growing'){
        const water=(Env.Wd[i]<=1.5?1:wx.name==='Drought'||wx.name==='Heatwave'?.35:wx.name==='Rain'||wx.name==='Storm'?1.1:.8*(typeof Sky!=='undefined'&&Sky.ready?cl(.55+.45*Sky.vm[Sky.ci[i]],.5,1.1):1))*(wx.zone==='drought'?.5:1);   /* a god's drought parches even the fields by the water */
        const warm=tp<.2?0:tp>.85?.4:1,rate=(.5+f.fert*.7)*water*warm*(.75+f.care*.35)/(1.75*DAY)*(typeof Miracles!=='undefined'?Miracles.growMul(f):1);   /* a harvest blessing, a blight (divine_miracles.js) */
        f.grow=Math.min(1,f.grow+rate*dt);if(water<.5)f.dry=(f.dry||0)+dt;else if(f.dry>0)f.dry=Math.max(0,f.dry-dt*1.5);   /* rain makes good again */
        /* wild grazers eat unfenced crops */
        if(!f.fence){let n=0;Eco.near({x:f.x,y:f.y-.8},1.6,b=>{if(!b.dead&&!b.owner&&!b.sp.hunts&&b.sp.food&&(b.sp.food.grass||b.sp.food.browse)&&b.sp.mass>.25)n+=b.sp.mass});
          if(n>0){f.grow=Math.max(0,f.grow-n*.004*dt/10);f.loss=(f.loss||0)+n*.01;f.wantFence=1;if(W.time-(t.grazedAt||-1e9)>YEAR){t.grazedAt=W.time;Folk.event(t,'Wild animals grazed the young grain in the fields at '+t.camp.name+'.','economy')}}}
        if(f.grow>=1){f.stage='ripe';f.ripeAt=W.time}
        if(s===3&&tp<.25){f.stage='failed';f.grow=0;if(!t.frostAt||W.time-t.frostAt>YEAR*.5){t.frostAt=W.time;Folk.event(t,'Frost killed the unripe grain at '+t.camp.name+'.','famine')}}}
      else if(f.stage==='ripe'&&W.time-f.ripeAt>DAY*3){f.stage='failed';Folk.event(t,'Ripe grain rotted in the field at '+t.camp.name+': nobody harvested it in time.','famine')}
      else if((f.stage==='fallow'||f.stage==='stubble'||f.stage==='failed')&&s===3)f.fert=Math.min(f.base||.8,f.fert+.04*(Tech.has(t,'rotation')?3:1)*dt/DAY);   /* soil rests in winter */
      /* dung from a pen nearby */
      if(Settle.of(t).some(b=>b.kind==='animal_pen'&&b.done&&Math.hypot(b.x-f.x,b.y-f.y)<7))f.fert=Math.min(1,f.fert+.006*dt/DAY);
    }
    /* winter rest: stubble and failed fields become fallow again */
    if(s===3)for(const f of fields)if(f.stage!=='growing'&&f.stage!=='ripe')f.stage='fallow';
  },
  /* what cannot wait: ripe grain, and seed for a bare field while the season lasts */
  now(p,t){if(!t.knows||!t.knows.farming)return false;const F=Settle.of(t).filter(b=>b.kind==='field'&&b.done);
    const f=F.find(f=>f.stage==='ripe'&&Folk.list.filter(q=>q!==p&&q.state==='harvest'&&q.tgt===f.id).length<2);if(f){this.go(p,f,'harvest');return true}
    if(this.sowing(t)&&t.res.seed>=.4){const g=this.toSow(p,F);if(g){this.go(p,g,'sow');return true}}
    /* new ground already begun, where more is eaten than the fields give */
    if(seasonAt()!==3&&F.length<this.want(t,Folk.member(t))&&Econ.days(t,t.members.size)<4){const u=Settle.of(t).find(b=>b.kind==='field'&&!b.done&&b.work>0);if(u&&!this.busy(u,p,'till')){this.go(p,u,'till');return true}}
    return false},
  job(p,t){
    const s=seasonAt(),fields=Settle.of(t).filter(b=>b.kind==='field');
    /* 1. ripe grain first */
    let f=fields.find(f=>f.done&&f.stage==='ripe'&&Folk.list.filter(q=>q!==p&&q.state==='harvest'&&q.tgt===f.id).length<2);if(f){this.go(p,f,'harvest');return true}
    /* 2. sowing in spring and early summer: it cannot wait (clearing new ground used to come first, and most fields lay
       fallow the whole year) */
    if(this.sowing(t)&&t.res.seed>=.4){f=this.toSow(p,fields);if(f){this.go(p,f,'sow');return true}}
    /* 3. weeds that would choke the grain, then new ground: only when the ground they have is under the plough */
    f=fields.find(f=>f.done&&f.stage==='growing'&&(f.care<.35||f.dry>DAY*.35)&&!this.busy(f,p,'tendField'));if(f){this.go(p,f,'tendField');return true}
    f=fields.find(f=>!f.done);if(f&&!(f.work>0)&&W.time-f.since>DAY*5){Settle.remove(f);f=null}   /* nobody can get to it */if(f){this.go(p,f,'till');return true}
    if(fields.length<Farm.want(t,Folk.member(t))&&s!==3&&(s===2||fields.filter(f=>f.stage!=='growing'&&f.stage!=='ripe').length<2)){const site=this.site(t);if(site){const b=Settle.add({kind:'field',x:site.x,y:site.y,tribe:t.id,prog:0,done:0,work:0,got:{},since:W.time,res:[],stage:'fallow',grow:0,fert:site.fert,base:site.fert,crop:this.crop(t,site,fields.length)});
      Settle.clearAround(b,1.9);if(fields.length===0)Folk.event(t,'The first field was cleared at '+t.camp.name+'.','economy');this.go(p,b,'till');return true}}
    /* 4. a fence where grazers came */
    f=fields.find(f=>f.done&&f.wantFence&&!f.fence);if(f&&t.res.wood>=2){this.go(p,f,'fence');return true}
    /* 5. weeding growing grain */
    f=fields.filter(f=>f.done&&f.stage==='growing').sort((a,b)=>a.care-b.care)[0];if(f&&f.care<.75){this.go(p,f,'tendField');return true}
    /* 6. no seed left in sowing time: gather the wild grain again */
    if(this.sowing(t)&&t.res.seed<.4&&fields.some(f=>f.done&&f.stage!=='growing'&&f.stage!=='ripe')){Folk.goGather(p,t,12);return true}
    return false},
  /* the nearest field waiting for seed that nobody is on the way to */
  toSow(p,fields){let b=null,bd=1e9;for(const f of fields)if(f.done&&(f.stage==='fallow'||f.stage==='stubble'||f.stage==='failed')&&!this.busy(f,p,'sow')&&Eco.region(f.x,f.y-.8)===Eco.region(p.x,p.y)){const d=(f.x-p.x)**2+(f.y-p.y)**2;if(d<bd){bd=d;b=f}}return b},
  busy(f,p,st){return Folk.list.some(q=>q!==p&&q.state===st&&q.tgt===f.id)},
  go(p,f,st){if(p.state===st&&p.tgt===f.id&&p.stT<45){p.commit=p.stT+8;return}   /* on the way there, or at it: not begun anew every time they think */
    Folk.set(p,st,f.x+(Math.random()-.5)*SHELTER.field.foot*.75,f.y-.15-Math.random()*1.25);p.tgt=f.id},
  work(p,t,dt){
    const f=Settle.byId.get(p.tgt),e=Econ.eff(t);const st=p.state;
    if(!['till','sow','tendField','harvest','fence'].includes(st))return false;
    if(!f||f.gone){Folk.done(p);return}if(!Folk.arrived(p,.6))return;
    if((p.stT%1.1)<dt)p.lunge=st==='sow'?0:.3;
    if(st==='till'){f.work+=dt*e*(.7+(p.skill.farm||0)*.5)*(Tech.has(t,'plough')?1.6:1);f.prog=Math.min(1,f.work/SHELTER.field.work);if(f.prog>=1){f.done=1;f.built=W.time;Folk.done(p)}}
    else if(st==='sow'&&p.stT>6){if(t.res.seed>=.4&&(f.stage!=='growing')){t.res.seed-=.4;Econ.flow(t,'seed',-.4);f.stage='growing';f.grow=0;f.sown=W.time;f.care=.6;f.dry=0;f.loss=0;
        if(!t.firstSow){t.firstSow=1}}Folk.done(p);p.skill.farm=Math.min(1,(p.skill.farm||0)+.02)}
    else if(st==='tendField'&&p.stT>6){f.care=Math.min(1,f.care+.35);if(f.dry>DAY*.2){f.dry=Math.max(0,f.dry-DAY*.55);if(!t.watered){t.watered=1;Folk.event(t,'In the dry weather the farmers of '+t.camp.name+' carried water to the thirsty fields.','economy')}}Folk.done(p);p.skill.farm=Math.min(1,(p.skill.farm||0)+.01)}
    else if(st==='fence'&&p.stT>7){if(t.res.wood>=2){t.res.wood-=2;Econ.flow(t,'wood',-2);f.fence=1;f.wantFence=0;if(FENCED_ALT[f.crop])f.crop=FENCED_ALT[f.crop]}Folk.done(p)}
    else if(st==='harvest'&&p.stT>8/e){if(f.stage==='ripe'){
        const y=Math.max(2,(9+21*f.fert)*(.6+f.care*.5)*(1-Math.min(.7,f.loss||0))*(f.dry>DAY?.6:1)*e*Tech.yield(t)*(1+Polity.mod(t,'farm'))*(typeof Miracles!=='undefined'?Miracles.yieldMul(t,f):1));if(typeof Miracles!=='undefined'&&Miracles.of(t,'harvest')){const E=Miracles.index().T[t.id].harvest,R=Divine.rec(E.rid);if(R)Disaster.hit(R,'harvest',Math.round(y-y/1.4),t)}f.stage='stubble';for(const q of Folk.list)if(q!==p&&q.state==='harvest'&&q.tgt===f.id)Folk.done(q);f.grow=0;f.fert=Math.max(.15,f.fert-.07);
        const seed=Math.min(y*.18,Math.max(0,Settle.of(t).filter(q=>q.kind==='field').length*.5+.4-t.res.seed));   /* seed for every field next spring */t.res.seed+=seed;Econ.flow(t,'seed',seed);const tw=typeof Sanctum!=='undefined'?Sanctum.tithe(t,y):0;p.carry=y-seed-tw;t.res.thatch+=1.4;Econ.flow(t,'thatch',1.4);   /* the straw of the harvest is roofing; the gods get their share */p.carryKind='grain';p.skill.farm=Math.min(1,(p.skill.farm||0)+.03);
        t.harvests=(t.harvests||0)+1;f.lastYield=y;t.stats.crop=(t.stats.crop||0)+y;if(t.harvests===1)Folk.event(t,'First harvest: '+p.name+' brought in '+Math.round(y)+' baskets of grain at '+t.camp.name+'.','discovery')}
      Folk.done(p)}
  },
};

/* ===================== animals: taming, herding, pens ===================== */
const Herd={
  of(t){return Eco.list?Eco.list.filter(a=>a.owner===t.id&&!a.dead):[]},
  pens(t){return Settle.of(t).filter(b=>b.done&&SHELTER[b.kind].cat==='pen'&&SHELTER[b.kind].animals>0)},
  room(t){return this.pens(t).reduce((a,b)=>a+SHELTER[b.kind].animals,0)},
  /* the pen of the age: a fenced pen, then a barn with a corral, then a stone stable (skins.js draws the desert ones) */
  penKind(t){const e=t.era||1;if(((t.res||{}).wood||0)<9&&!this.pens(t).length)return'animal_pen';   /* where wood is dear a fence must do */
    return e>=4&&Tech.has(t,'masonry')?'stable_stone':e>=3?'barn_corral':'animal_pen'},
  home(t,a){let P=this.pens(t);if(a&&P.length>1){const small=/goat|sheep|pig|chicken|hen/.test(a.spId||''),Q=P.filter(b=>!SHELTER[b.kind].small||small);if(Q.length)P=Q}if(P.length){let b=P[0];if(P.length>1&&a)b=P[a.id%P.length];return[b.x+(((a?a.id:0)*37)%10/10-.5)*1.3,b.y-.55+(((a?a.id:0)*53)%10/10-.5)*.5]}return[t.camp.x+2.3,t.camp.y+1.4]},
  inPen(a){const t=Folk.tribes.get(a.owner);if(!t)return false;for(const b of this.pens(t))if(Math.abs(a.x-b.x)<1.1&&Math.abs(a.y-(b.y-.55))<.7)return true;return false},
  /* wild ancestors live in the world from the start */
  wild(){if(!Eco.list||!cfg.wildlife)return;const N=W.N;
    for(const id in WILD_STOCK){const sp=SPECIES[id];if(!sp)continue;const target=Math.round((Eco.area[id]||0)*sp.dens*WILD_STOCK[id]*(Eco.fit||1));let placed=0,tries=0;
      while(placed<target&&tries++<target*40+40){const x=Math.random()*N,y=Math.random()*N,i=(y|0)*N+(x|0);if(Math.random()>Eco.suit(sp,i))continue;
        const made=Eco.release(id,x,y,Math.max(1,rint(sp.group[0],sp.group[1])));for(const a of made){a.tame=0;a.owner=null}placed+=made.length}}},
  /* steering kept animals (called from Eco.decide); true when handled */
  steer(a,s,hr,wx){
    const t=Folk.tribes.get(a.owner);if(!t){a.owner=null;a.tame=0;return false}
    const i=Eco.idx(a),sp=a.sp;
    if(a.led){const p=Folk.byId.get(a.led);if(p&&(p.state==='lead'||a.apx&&p.apx===a.apx)){Eco.set(a,'follow',p.x+(p.face>0?.7:-.7),p.y+.15,Math.hypot(p.x-a.x,p.y-a.y)>3);return true}a.led=0}
    const out=t.herdOut&&Folk.byId.get(t.herdOut);
    if(out&&(out.state==='herd'||out.state==='drive')){const d=Math.hypot(out.x-a.x,out.y-a.y);
      if(a.thirst>.6&&Eco.atWater(i)){Eco.set(a,'drink');return true}
      if(d>4.5||out.state==='drive'&&d>1.8){if(a.state!=='herd'||a.stT>3)Eco.set(a,'herd',out.x+(Math.random()-.5)*2,out.y+(Math.random()-.5)*1.4,d>7);return true}
      if(a.state==='graze'||a.state==='forage')return true;
      if(Env.foodAt(i,sp.food)>.08){Eco.set(a,'graze');return true}const f=Eco.bestFood(a);if(f.s>.05&&Math.hypot(f.i%W.N+.5-out.x,(f.i/W.N|0)+.5-out.y)<5){Eco.set(a,'forage',f.i%W.N+.5,(f.i/W.N|0)+.5);return true}Eco.set(a,'idle');return true}
    if(a.thirst>.6){if(Eco.atWater(i)){Eco.set(a,'drink');return true}return false}
    if(Eco.canMate(a)&&a.sex==='M')return false;
    const h=this.home(t,a),d=Math.hypot(h[0]-a.x,h[1]-a.y),night=hr<5.5||hr>20.5;
    if((night&&a.hunger<.8)||a.energy<.25){if(d>.9){Eco.set(a,'home',h[0],h[1],d>8);return true}Eco.set(a,'sleep');return true}
    /* by day, hungry animals graze within reach of the pen (tethered or wandering a little) */
    if(a.hunger>.3){if(Env.foodAt(i,sp.food)>.06&&d<6){Eco.set(a,'graze');return true}const f=Eco.bestFood(a);if(f.s>.04&&Math.hypot(f.i%W.N+.5-h[0],(f.i/W.N|0)+.5-h[1])<(a.hunger>.6?11:6)*(sp.tameOnly?.65:1)){Eco.set(a,'forage',f.i%W.N+.5,(f.i/W.N|0)+.5);return true}}
    if(d>.9){Eco.set(a,'home',h[0],h[1],d>8);return true}
    Eco.set(a,'idle');a.think=2;return true},
  tick(t,ppl,dt){
    this.fence(t);this.cattle(t);this.pigs(t);this.horses(t);
    const A=this.of(t);if(!A.length)return;
    t.herdStats=t.herdStats||{born:0};
    /* the first animals: the pen goes on the build list (Settle.need) */
  },
  /* cattle: there are no wild cows in this world. A tribe that has learnt herding and built its first pen brings in a
     few head (aurochs calves caught and raised by hand far off); from then on they live in and around its pens */
  cattle(t){if(t.cattle&&!this.again(t,'cow')||!Tech.has(t,'herding'))return;const P=this.pens(t);if(!P.length)return;t.cattle=1;const b=P[0];let n=0;
    for(let k=0;k<3;k++){for(let q=0;q<20;q++){const c=Eco.spawn('cow',b.x+(Math.random()-.5)*1.6,b.y-.55+(Math.random()-.5)*.8,{age:.8+Math.random()*2,sex:k===0?'M':'F',owner:t.id});if(c){c.owner=t.id;c.tame=1;c.grown=1;n++;break}}}
    if(n)Folk.event(t,'The '+t.name+' brought their first cattle to the pen at '+t.camp.name+': aurochs calves, caught and raised by hand.','economy')},
  /* pigs (Phase 3.4b): once the tribe has learnt pig keeping (tech.js) and has a pen, a boar and two sows raised from
     piglets caught in the woods are brought in; they breed in litters and are slaughtered in autumn like the other stock */
  pigs(t){if(t.pigs&&!this.again(t,'pig')||!Tech.has(t,'swine'))return;const P=this.pens(t);if(!P.length)return;t.pigs=1;const b=P[P.length-1];let n=0;
    for(let k=0;k<3;k++){for(let q=0;q<20;q++){const c=Eco.spawn('pig',b.x+(Math.random()-.5)*1.6,b.y-.55+(Math.random()-.5)*.8,{age:.4+Math.random(),sex:k===0?'M':'F',owner:t.id});if(c){c.owner=t.id;c.tame=1;c.grown=1;n++;break}}}
    if(n)Folk.event(t,'The first pigs grunted in the pen at '+t.camp.name+': a boar and two sows, raised from piglets caught in the woods.','economy')},
  /* the first pen is the herders' own work, beside the village's building: in a growing village a house was always wanted first, and in
     old worlds four peoples in a hundred had a pen */
  fence(t){let b=t.penPj&&Settle.byId.get(t.penPj);if(b&&(b.done||b.gone||b.tribe!==t.id)){b=null;t.penPj=0}if(b&&W.time-Math.max(b.lastWork||0,b.gotT||0,b.started)>DAY*10){for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k];Settle.remove(b);t.penPj=0;return}
    if(b||W.time<(t.penT||0)||t.moving||!Tech.has(t,'herding')||t.camp.kind!=='village'&&t.camp.kind!=='permanent'||t.members.size<14||this.pens(t).length)return;t.penT=W.time+DAY*1.5;const k='animal_pen';if(Settle.of(t).some(q=>SHELTER[q.kind].cat==='pen'&&SHELTER[q.kind].animals>0))return;
    const keep=t.project;b=Settle.start(t,k,'the animals need a pen');if(!b){const xy=Military.site(t,SHELTER[k].foot);if(xy)b=Settle.start(t,k,'the animals need a pen',{kind:k,xy})}t.project=keep;if(b)t.penPj=b.id;else t.penT=W.time+DAY*4},
  /* a herd that died out is begun anew, but not before some years have gone by (in old worlds nobody kept an animal any more) */
  again(t,id){const A=t.stockT||(t.stockT={});if(this.of(t).some(a=>a.spId===id)){A[id]=0;return false}if(!A[id]){A[id]=W.time;return false}if(W.time-A[id]<YEAR*4||t.store<t.members.size*.8)return false;A[id]=0;return true},
  /* horses: a settled people of the third age without any sends for a few. They are bought from a neighbour who breeds them, or a
     party goes out to the nearest wild herd it can walk to and leads some of those very animals home; it eats on the way */
  horses(t){if((t.era||1)<3||!Tech.has(t,'herding')||W.time<(t.horseT||0))return;t.horseT=W.time+YEAR*(.8+Math.random()*.5);const P=this.pens(t);if(!P.length||t.moving||t.store<t.members.size)return;
    const H=a=>/^horse/.test(a.spId),mine=this.of(t).filter(H);if(mine.length>=2||t.members.size<24)return;let from=null,got=[];
    for(const id in t.ties||{}){const o=Folk.tribes.get(+id);if(!o||t.ties[id]<1||War.enemy(t,o))continue;const L=this.of(o).filter(a=>H(a)&&!a.rider&&!Military.soldiers(o).some(p=>p.sol.mount===a.id));if(L.length<6||(t.treasury||0)<24)continue;from=o;got=L.sort((a,b)=>(a.sex==='M')-(b.sex==='M')).slice(0,2);const m=L.find(a=>a.sex==='M');if(m)got.push(m);t.treasury-=24;o.treasury=(o.treasury||0)+24;break}
    if(!from){let b=null,bd=130;for(const a of Eco.list)if(H(a)&&!a.owner&&!a.dead){const d=Math.hypot(a.x-t.camp.x,a.y-t.camp.y);if(d<bd&&Way.joined(t.camp.x,t.camp.y,a.x,a.y)){bd=d;b=a}}if(!b)return;
      const L=Eco.list.filter(a=>a.spId===b.spId&&!a.owner&&!a.dead&&Math.hypot(a.x-b.x,a.y-b.y)<9);if(Eco.list.filter(a=>a.spId===b.spId&&!a.owner&&!a.dead).length<5)return;const F=L.filter(a=>a.sex==='F').slice(0,2),M=L.filter(a=>a.sex==='M').slice(0,1);got=F.concat(M);if(!got.length)return;const cost=4+bd*.12;t.store-=cost;Econ.flow(t,'food',-cost)}
    for(const a of got){if(a.owner&&from)a.led=0;Eco.leave(a);a.owner=t.id;a.tame=1;const h=this.home(t,a);a.x=h[0];a.y=h[1];if(!got.some(m=>m.id===a.mother))a.mother=0;Eco.set(a,'idle')}t.tamed=(t.tamed||0)+got.length;(t.tamedSp||(t.tamedSp={}))[got[0].spId]=1;
    const n=got.length===1?'a horse':got.length+' horses';if(from)Folk.event2(t,from,'The '+t.name+' bought '+n+' from the herds of the '+from.name+'.','economy');else Folk.event(t,'A party of the '+t.name+' came home from the open country leading '+n+'.','economy')},
  job(p,t){
    if(t.herdOut){const o=Folk.byId.get(t.herdOut);if(!o||o.tribe!==t.id||o.state!=='herd'&&o.state!=='drive'&&o.id!==p.id)t.herdOut=0}
    const A=this.of(t),hr=Folk.ctx.hr,s=seasonAt(),pens=this.pens(t),cap=Math.max(6,this.room(t));
    if(t.penPj&&hr>=7&&hr<18){const b=Settle.byId.get(t.penPj);if(b&&!b.done&&Settle.job(p,t,b))return true}
    /* morning milking in the warm seasons */
    if(hr>=6&&hr<10&&s!==3&&t.milkDay!==Math.floor(W.time/DAY)&&A.some(a=>MILK[a.spId]&&a.sex==='F'&&!Eco.juv(a))){const h=this.home(t);Folk.set(p,'milk',h[0]+.6,h[1]+.5);return true}
    /* spring shearing */
    if(s===0&&t.shearYear!==Folk.year()&&A.some(a=>a.spId==='sheep'&&!Eco.juv(a))){const h=this.home(t);Folk.set(p,'shear',h[0]-.6,h[1]+.5);return true}
    /* winter fodder: hay from reeds and grass */
    if(t.res.thatch>=1&&A.some(a=>a.hunger>.6)&&t.feedT!==Math.floor(W.time/(DAY/2))){const h=this.home(t);Folk.set(p,'feed',h[0],h[1]+.6);return true}
    /* autumn: slaughter surplus males when the herd is too big or the tribe is hungry */
    const days=Econ.days(t);
    if((s===2||days<.7)&&A.length>Math.min(cap,4)){const m=A.filter(a=>a.sex==='M'&&!Eco.juv(a)&&!a.rider&&!(/^horse/.test(a.spId)&&A.filter(q=>/^horse/.test(q.spId)).length<9)).sort((a,b)=>a.hp-b.hp)[0];if(m&&(A.length>cap||days<.7||A.filter(a=>a.sex==='M'&&!Eco.juv(a)).length>2)){Folk.set(p,'slaughter',m.x+.5,m.y);p.tgt=m.id;return true}}
    /* by day the herd goes out to graze */
    if(A.length&&hr>=8&&hr<17&&!t.herdOut&&(s!==3||A.reduce((a,b)=>a+b.hunger,0)/A.length>.5)&&A.reduce((a,b)=>a+b.hunger,0)/A.length>.2){const g=this.pasture(t);if(g){t.herdOut=p.id;Folk.set(p,'herd',g[0],g[1]);return true}}
    if(t.herdOut===p.id){if(hr>=17||p.state!=='herd'){const h=this.home(t);Folk.set(p,'drive',h[0],h[1]+.9);return true}return true}
    /* taming: young and calm animals first */
    if(A.length<cap&&s!==3&&hr>=7&&hr<18){let best=null,bs=0;Eco.near({x:t.camp.x,y:t.camp.y},32,b=>{if(b.cls!=='domestic'||b.owner||b.dead)return;const sc=(Eco.juv(b)?2:b.sex==='F'?1.2:.6)/(1+Math.hypot(b.x-p.x,b.y-p.y)*.1);if(sc>bs){bs=sc;best=b}});
      if(best){Folk.set(p,'tame',best.x,best.y);p.tgt=best.id;p.stalk=0;return true}}
    return false},
  pasture(t){const c=t.camp;let best=null,bs=.2;for(let k=0;k<24;k++){const a=Math.random()*6.283,r=4+Math.random()*9,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.8;if(!Folk.ok(x,y))continue;const i=(y|0)*W.N+(x|0);if(Eco.Wet[i])continue;
    let onField=Settle.of(t).some(b=>b.kind==='field'&&Math.abs(b.x-x)<2.2&&Math.abs(b.y-.8-y)<1.6);if(onField)continue;const v=Env.G[i]+Env.B[i]*.4;if(v>bs){bs=v;best=[x,y]}}return best},
  work(p,t,dt){
    const st=p.state;
    switch(st){
      case'tame':{const b=Eco.byId.get(p.tgt);if(!b||b.dead||b.owner){p.stalk=0;Folk.done(p);break}p.tx=b.x;p.ty=b.y;p.stalk=0;
        const d=Math.hypot(b.x-p.x,b.y-p.y);if(p.stT>COMMIT.tame){p.stalk=0;Folk.done(p);break}
        p.run=d>3?1:0;if(d<1.35&&p.cool<=0){p.cool=2;t.tameTries=(t.tameTries||0)+1;const ch=(Eco.juv(b)?.7:b.sex==='F'?.45:.25)*(.7+(p.skill.herd||0)*.6);
          if(Math.random()<ch){Eco.leave(b);b.owner=t.id;if(b.mother){const m=Eco.byId.get(b.mother);if(!m||m.owner!==t.id)b.mother=0}b.tame=1;b.led=p.id;p.stalk=0;p.skill.herd=Math.min(1,(p.skill.herd||0)+.04);const h=this.home(t,b);Folk.set(p,'lead',h[0]+.6,h[1]+.6);
            t.tamed=(t.tamed||0)+1;if(t.tamed===1)Folk.event(t,'First domesticated animal: '+p.name+' led a '+(Eco.juv(b)?'young ':'')+b.sp.name.toLowerCase()+' home to '+t.camp.name+'.','discovery');
            else if(!(t.tamedSp||(t.tamedSp={}))[b.spId])Folk.event(t,'The '+t.name+' tamed their first '+b.sp.name.toLowerCase()+'.','economy');t.tamedSp=t.tamedSp||{};t.tamedSp[b.spId]=1}
          else{Eco.flee(b,{x:p.x,y:p.y,id:-1,state:'',sp:HUMAN,age:99,g:{size:1}});p.skill.herd=Math.min(1,(p.skill.herd||0)+.01)}}
        break}
      case'lead':if(Folk.arrived(p,.8)||p.stT>COMMIT.lead){for(const a of this.of(t))if(a.led===p.id)a.led=0;Folk.done(p)}break;
      case'herd':if(Folk.ctx.hr>=17||p.stT>COMMIT.herd){Folk.done(p)}break;
      case'drive':if(Folk.arrived(p,.9)||p.stT>COMMIT.drive){if(t.herdOut===p.id)t.herdOut=0;Folk.done(p)}break;
      case'milk':if(Folk.arrived(p,.6)&&p.stT>5){let m=0;for(const a of this.of(t))if(MILK[a.spId]&&a.sex==='F'&&!Eco.juv(a)&&a.hunger<.65)m+=MILK[a.spId];t.store+=m;t.inflow=(t.inflow||0)+m;t.stats.milk=(t.stats.milk||0)+m;Econ.flow(t,'milk',m);t.milkDay=Math.floor(W.time/DAY);
        if(m>0&&!t.milked){t.milked=1;Folk.event(t,'The '+t.name+' began to drink the milk of their animals.','economy')}Folk.done(p)}break;
      case'shear':if(Folk.arrived(p,.6)&&p.stT>7){let w=0;for(const a of this.of(t))if(a.spId==='sheep'&&!Eco.juv(a))w+=1;t.res.wool+=w;Econ.flow(t,'wool',w);t.shearYear=Folk.year();Folk.done(p)}break;
      case'feed':if(Folk.arrived(p,.6)&&p.stT>5){const hay=Settle.of(t).some(b=>b.kind==='hay_shelter'&&b.done)?.125:.25;for(const a of this.of(t))if(a.hunger>.4&&t.res.thatch>=hay){t.res.thatch-=hay;Econ.flow(t,'thatch',-hay);a.hunger=Math.max(0,a.hunger-.5)}t.feedT=Math.floor(W.time/(DAY/2));Folk.done(p)}break;
      case'slaughter':{const b=Eco.byId.get(p.tgt);if(!b||b.dead||b.owner!==t.id){Folk.done(p);break}p.tx=b.x+.4;p.ty=b.y;if(Math.hypot(b.x-p.x,b.y-p.y)<.8&&p.stT>2){p.lunge=.35;Eco.die(b,'slaughtered');const cc=Eco.corpses.find(k=>k.of===b.id);if(cc){t.carcass=cc.id;Folk.set(p,'butcher',cc.x+.3,cc.y);p.tgt=cc.id}
          if(!t.slaughtered){t.slaughtered=1;Folk.event(t,'For the first time the '+t.name+' slaughtered one of their own animals for meat.','economy')}else Folk.done(p)}break}
    }
  },
};
function ppl_len(t){return t.members.size}
DV.on('animalBorn',(c,m)=>{if(m&&m.owner){c.owner=m.owner;c.tame=1;const t=Folk.tribes.get(m.owner);if(t&&c.spId==='dog'){c.hum=1;c.breed=m.breed||''}else if(t){t.herdStats=t.herdStats||{born:0};t.herdStats.born++;if(t.herdStats.born===1)Folk.event(t,'The first '+c.sp.name.toLowerCase()+' was born in the herd of the '+t.name+'.','economy')}}});
DV.on('worldBuilt',()=>Herd.wild());
DV.on('animalDied',(a,cause)=>{if(!a.owner||cause==='slaughtered')return;const t=Folk.tribes.get(a.owner);if(!t)return;t.herdLost=(t.herdLost||0)+1;
  if(W.time-(t.herdLossAt||-1e9)>YEAR*.5){t.herdLossAt=W.time;Folk.event(t,'The '+t.name+' lost a '+a.sp.name.toLowerCase()+' from their herd ('+cause+').','economy')}});

;
