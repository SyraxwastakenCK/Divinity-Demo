/* What the narrator says of the holy beasts (src/ui/saga_holy.js): node tests/saga_holy.js [seed]
   Each through the functions of the game itself, with the place the view would go to. */
const L=require('./lib.js');let bad=0;const T=(n,ok,x)=>{console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x).slice(0,600):''));if(!ok)bad++};
(async()=>{const o=await L.open({vp:{width:700,height:460}}),p=o.p;p.setDefaultTimeout(0);try{await L.world(p,{size:160,type:'continents',seed:process.argv[2]||'71',wildlife:true,humans:true,opt:{tribes:2}});
 const r=await p.evaluate(async()=>{speed=0;Settings.v.saga='all';const o={};let GOT=[];const C=Saga.cue;Saga.cue=function(k,q){const r=C.call(this,k,q);let at=null;try{at=SagaView.at(Object.assign({},q))}catch(e){at='ERR '+e.message}GOT.push([k,Array.isArray(at)?at.map(v=>+v.toFixed(1)):at,q.who,r]);return r};
  const near=(n,x,y,d)=>{const g=o[n]&&o[n][1];return !!g&&(x==null||Math.hypot(g[0]-x,g[1]-y)<(d||4))};
  const hear=async(k,f)=>{GOT=[];let x=null;try{x=await f()}catch(e){o[k+' ERR']=String(e.stack).slice(0,300)}const g=GOT.find(g=>g[0]===k);o[k]=g||['-',null,GOT.map(g=>g[0]).join(' ')];if(x)o[k].push(near(k,x[0],x[1],x[2])?'there':'NOT THERE '+x);Saga.q=[]};
  const t=[...Folk.tribes.values()].sort((a,b)=>b.members.size-a.members.size)[0];for(let i=0;i<16;i++)Folk.spawn(t,i%2?'M':'F',18+Math.random()*20,{});
  const spot=(a,b)=>{for(let k=0;k<60;k++){const s=Doings.spot(t.camp.x,t.camp.y,a+k*.1,b+k*.2);if(s)return s}return[t.camp.x+6,t.camp.y]},leg=k=>{const M=Holy.leg(k);return M&&Eco.byId.get(M.id)},hour=h=>{const x=((h-6+24)%24)/24*DAY;W.time+=(x-W.time%DAY+DAY)%DAY};
  Divine.witness=()=>{};
  const power=(k)=>{const s=spot(5,8),P=DIVINE_POWERS['legend_'+k];Divine.energy=200;P.apply({id:1,cost:0,immediate:[],secondary:[],touched:{},people:[],tribes:[]},{intensity:1},{x:s[0],y:s[1]});const a=leg(k);return a?[a.x,a.y,2]:null};
  const walk=(k,d=8)=>{for(let i=0;i<200&&Providence.leg.some(M=>M.k===k&&!M.gone);i++)for(const M of Providence.leg)if(M.k===k)Providence.tickLegend(M,2.1)};
  const grid=()=>{for(const c of Folk.cells)c.length=0;for(const p of Folk.list)Folk.cells[Math.min(Folk.gw-1,p.y/Folk.GS|0)*Folk.gw+Math.min(Folk.gw-1,p.x/Folk.GS|0)].push(p)};
  /* the stag */
  await hear('stag_come',()=>power('white_stag'));await hear('stag_met',()=>{const a=leg('white_stag'),q=Folk.member(t)[0];q.x=a.x+1;q.y=a.y;grid();for(let i=0;i<3;i++)Providence.tickLegend(Holy.leg('white_stag'),2.1);return[a.x,a.y]});
  await hear('stag_spared',()=>{const f=Faith.of(t),d=f.dev;f.dev=1;const m=Math.random;Math.random=()=>.99;t.stagWill=null;try{Holy.dares(Folk.member(t)[0],t)}finally{Math.random=m;f.dev=d}});
  await hear('stag_hunted',()=>{const m=Math.random;Math.random=()=>.001;t.stagWill=null;try{Holy.dares(Folk.member(t)[0],t)}finally{Math.random=m}});
  let sx,sy;await hear('stag_slain',()=>{const a=leg('white_stag'),q=Folk.member(t,q=>q.age>18)[0];sx=a.x;sy=a.y;q.x=a.x+1;q.y=a.y;a.hurtP=q.id;a.hurtT=t.id;a.hurtAt=W.time;window.KIL=q;Eco.die(a,'killed by humans');return[sx,sy]});
  /* the wolf, in its own time */
  const K=Holy.of(t);await hear('wolf_haunts',()=>{K.next=0;K.need=9;Holy.haunt();const a=leg('night_wolf');Holy.howl(a,Holy.leg('night_wolf'),{t,C:K});return[a.x,a.y]});
  const M=()=>Holy.leg('night_wolf'),vic=()=>Folk.member(t,q=>q.age>18&&q!==KIL&&q.id!==t.chief&&!q.dead)[0];
  await hear('wolf_takes',()=>{for(let i=0;i<9&&!GOT.some(g=>g[0]==='wolf_takes');i++)Holy.hit(leg('night_wolf'),M(),vic(),2);return[t.camp.x,t.camp.y,30]});
  await hear('wolf_killer',()=>{const a=leg('night_wolf');for(let i=0;i<9&&!KIL.dead;i++)Holy.hit(a,M(),KIL,2);return[a.x,a.y]});
  await hear('wolf_driven',()=>{hour(23);const a=leg('night_wolf'),L=Folk.member(t,q=>q.age>18&&!q.dead).slice(0,5);const s=spot(3,5);a.x=s[0];a.y=s[1];for(const q of L){q.role='hunter';q.inside=0;q.hp=1;q.x=a.x+1;q.y=a.y+.5}grid();a.hp=.3;Holy.set(M(),'prowl');Holy.live(a,M(),.05,WEATHER.clear);return[a.x,a.y]});
  await hear('atonement',()=>{K.nights=2;K.atone=0;K.at=W.time-YEAR;K.atT=0;K.until=W.time+YEAR;t.moving=0;let k=0;while(!K.atone&&k++<3000){t.rite=null;t.store=t.members.size*3;K.until=W.time+YEAR;K.need=99;K.taken=1;Holy.weigh(K,t)}return t.rite&&t.rite.x!=null?[t.rite.x,t.rite.y,8]:null});
  await hear('curse_lifted',()=>{if(!K.over)Holy.lift(K,'blood')});
  const drop=()=>{for(const M of Providence.leg)M.gone=M.gone||W.time};drop();Holy.curses.forEach(C=>C.over=C.over||1);
  await hear('wolf_prowls',()=>{const s=spot(8,12),a=Providence.raise('night_wolf',s[0],s[1]);const N=M();N.w={st:'prowl',at:W.time};t.said=null;if(t.once)t.once={};Holy.howl(a,N,{t,C:null});return[a.x,a.y]});
  await hear('wolf_slain',()=>{const a=leg('night_wolf'),q=Folk.member(t,q=>q.age>18&&!q.dead)[0],N=M();a.hurtP=q.id;a.hurtAt=W.time;const x=a.x,y=a.y;Eco.die(a,'killed by humans');Providence.tickLegend(N,1);return[x,y]});
  /* the stag dies without a hunter */
  await hear('stag_gone',()=>{Eco.list=Eco.list.filter(a=>!a.dead);let s,a;for(let i=0;i<30&&!a;i++){s=spot(5+i*.4,9+i*.4);a=Providence.raise('white_stag',s[0],s[1])}Eco.corpses=Eco.corpses.filter(c=>!c.holy);Eco.die(a,'lightning');return[s[0],s[1]]});
  /* the eagle */
  Saga.told={};Saga.real={};await hear('eagle_come',()=>power('ember_eagle'));
  await hear('eagle_met',()=>{const a=leg('ember_eagle'),q=Folk.member(t)[0];q.x=a.x+1;q.y=a.y;grid();for(let i=0;i<3;i++)Providence.tickLegend(Holy.leg('ember_eagle'),2.1);return[a.x,a.y]});
  const E=Holy.leg('ember_eagle');await hear('eagle_fell',()=>{const a=leg('ember_eagle');Eco.die(a,'killed by humans');Providence.tickLegend(E,1);return[a.x,a.y]});
  await hear('phoenix',()=>{for(let i=0;i<20&&!GOT.some(g=>g[0]==='phoenix');i++){W.time+=DAY*.5;Eco.list=Eco.list.filter(a=>!a.dead);Providence.tickLegend(E,1)}o.eg=[E.id,E.wait,E.back,E.lives,E.gone,W.time,!!SPECIES.myth_ember_eagle];return[E.x,E.y]});
  await hear('eagle_gone',()=>{E.lives=4;const a=Eco.byId.get(E.id);if(a)Eco.die(a,'killed by humans');Providence.tickLegend(E,1);return[E.x,E.y]});
  /* the bear */
  await hear('bear_come',()=>power('old_bear'));const B=Holy.leg('old_bear');await hear('bear_met',()=>{const a=leg('old_bear'),q=Folk.member(t)[0];q.x=a.x+1;q.y=a.y;grid();for(let i=0;i<3;i++)Providence.tickLegend(B,2.1);return[a.x,a.y]});
  await hear('bear_gone',()=>{const a=leg('old_bear');Eco.die(a,'killed by humans');Providence.tickLegend(B,1);return[B.x,B.y]});
  /* a people's own holy animal; the creature of the god */
  await hear('beast_sacred',()=>{t.culture.totem='deer';const F=Faith.of(t);F.dev=.9;F.cust=F.cust||{fests:[],rites:{}};F.cust.taboo=null;t.shaman=t.shaman||Folk.member(t)[0].id;(Faith.customs||Faith.custom||(()=>{})).call(Faith,t)});
  await hear('familiar_rises',()=>{const a=Eco.list.find(a=>!a.dead&&!a.sp.fly&&!a.owner&&!a.myth);Familiar.choose(a);Eco.die(a,'killed by humans');return[a.x,a.y]});
  o.miss=Object.keys(SAGA).filter(k=>/^(stag|wolf|eagle|bear)_|atonement|beast_sacred|familiar_rises|phoenix/.test(k)&&!o[k]);return o});
 for(const k in r)if(k==='eg')console.log(k,JSON.stringify(r[k]));else if(k==='miss')T('every moment is tried',r.miss.every(k=>k==='wolf_mist'||k==='wolf_wrath'/* tests/myth.js */),r.miss);else if(/ ERR$/.test(k))T(k,false,r[k]);else T(k,r[k][0]===k&&r[k][3]&&!(r[k][4]&&r[k][4]!=='there'),r[k]);
 const m=await p.evaluate(()=>({mist:Saga.match({k:'dark',text:'The gate of Xx was shut, and in the night the Night Wolf stood between the houses all the same.'}),un:Object.keys(SAGA).slice(Object.keys(SAGA).indexOf('stag_come')).filter(k=>Saga.mood(k)==='s_mystic')}));T('the shut gate',m.mist==='wolf_mist',m);
 T('no errors',!o.errs.length,o.errs.slice(0,4))}catch(e){T('ran',false,String(e.stack).slice(0,600))}finally{await o.close()}process.exit(bad?1:0)})()
