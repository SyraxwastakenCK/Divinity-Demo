/* every later art, age, building and government is pushed through: node tests/ages.js */
const L=require('./lib');(async()=>{const o=await L.open(),p=o.p;let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log((v?'PASS ':'FAIL ')+n+(x!=null?' '+JSON.stringify(x):''))};
try{await L.world(p,{size:192,type:'continents',seed:'77',wildlife:true,humans:true});
 await L.years(p,1);
 const r=await p.evaluate(async()=>{const R={};const T=[...Folk.tribes.values()].sort((a,b)=>b.members.size-a.members.size),t=T[0];
  /* the arts can be reached one after another, and none needs one that does not exist */
  const all=Object.values(TECH);R.dangling=all.flatMap(x=>x.needs.filter(n=>!TECH[n]).map(n=>x.id+'>'+n));const K=new Set(['fire','stoneTools']);let g=1;while(g){g=0;for(const x of all)if(!K.has(x.id)&&x.needs.every(n=>K.has(n))){K.add(x.id);g=1}}R.unreach=all.filter(x=>!K.has(x.id)).map(x=>x.id);
  R.condErr=[];for(const x of all)try{x.cond(t,x);x.want(t,x)}catch(e){R.condErr.push(x.id+': '+e.message)}
  R.noText=all.filter(x=>x.cost>0&&!TECH_TEXT[x.id]).map(x=>x.id);
  /* a people given everything */
  t.camp.kind='village';for(let i=0;i<40;i++)Folk.spawn(t,i%2?'M':'F',18+i%25,{});for(const x of all)if(!t.knows[x.id])Tech.learn(t,x.id,null);t.res.wood=400;t.res.stone=400;t.res.metal=90;t.res.coal=60;t.res.clay=60;t.res.grain=300;t.store=800;t.treasury=200;
  R.per=[];for(let e=2;e<=8;e++){Tech.enter(t,e,'Test.');R.per.push(Ages.period(t))}R.tid=t.id;R.govs={};for(const k in POLITY_GOVS){try{Polity.setGov(t,k);R.govs[k]=Polity.title(t,Folk.byId.get(t.chief))}catch(e){R.govs[k]='ERR '+e.message}}Polity.setGov(t,'democracy');return R});
 ok('no dangling needs',!r.dangling.length,r.dangling);ok('every art can be reached',!r.unreach.length,r.unreach);ok('conditions run',!r.condErr.length,r.condErr);ok('every art has its words',!r.noText.length,r.noText);ok('periods',r.per.every((v,i)=>v<=10&&(!i||v>=r.per[i-1]))&&r.per[6]===10,r.per)   /* history ends with the Middle Ages (the player's wish) */;ok('governments',Object.values(r.govs).every(x=>x&&!/ERR/.test(x)),r.govs);
 await p.evaluate(id=>{const t=Folk.tribes.get(id);window.__top=setInterval(()=>{const r=t.res;r.wood=400;r.stone=400;r.metal=90;r.coal=60;r.clay=60;t.store=Math.max(t.store,600)},50)},r.tid);
 await L.years(p,5);
 const s=await p.evaluate(id=>{const t=Folk.tribes.get(id);clearInterval(window.__top);return{b:[...new Set(Settle.of(t).filter(b=>b.done).map(b=>b.kind))],n:t.members.size,gov:t.gov.type,lore:t.lore,ev:t.camp.kind+' '+Folk.log.filter(e=>e.t===t.id||String(e.text).includes(t.name)).slice(-14).map(e=>e.text.slice(0,90)).join(' / '),sick:Urban.sick(t),per:t.periods}},r.tid);
 const want=['wash_house','university','printing_house','bank_house','observatory','factory','station','hospital','school_house','power_house'];
 const seq=await p.evaluate(id=>{const t=Folk.tribes.get(id),mine=Settle.of(t).slice(),out=/* what stands or is being built already has been asked for */mine.map(b=>b.kind);for(let k=0;k<60;k++){t.rebuildAt=W.time;t.craftT=1e9;t.noSite={};const n=Tech.need(t,Folk.member(t),mine);if(!n)break;out.push(n.kind);mine.push({kind:n.kind,done:1,x:t.camp.x,y:t.camp.y,tribe:id})}return out},r.tid);
 ok('the new ages ask for their buildings',want.every(k=>seq.includes(k)),seq);ok('houses of the new ages stand',/town_house|stone_house|tall_house|burgher_house|gable_house|tudor_house|merchant_house|courtyard_house/.test(s.b.join())&&!/apartment|terrace_row/.test(s.b.join()),{b:s.b,n:s.n,ev:s.ev});
 await p.evaluate(id=>{const t=Folk.tribes.get(id),x=t.camp.x,y=t.camp.y;let i=0;const K=['factory','station','hospital','school_house','power_house','terrace_row','apartment','university','mansion','turret_house'];for(const k of K)if(!Settle.of(t).some(b=>b.kind===k)){try{const a=i++*.62;const b=Settle.add?0:0}catch(e){}}cam.x=cam.tx=x*W.K;cam.y=cam.ty=y*W.K;cam.z=cam.tz=5;W.time+=DAY*.3},r.tid);await p.waitForTimeout(2500);await p.screenshot({path:'/tmp/claude-0/s/365600678939/scratchpad/ages.png'});
 ok('no errors',!o.errs.length,[...new Set(o.errs)].slice(0,5))}finally{await o.close()}process.exit(bad?1:0)})();
