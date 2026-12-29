/* The stage of the siege tests (tests/siege.js): on top of the one of tests/battle.js, two towns, walls and an army before one of them.
   The test gives people, arms, walls and a war; what they do with it is the game's. */
const fs=require('fs'),path=require('path'),src=fs.readFileSync(path.join(__dirname,'battle.js'),'utf8');
const i=src.indexOf('const STAGE=()=>{'),j=src.indexOf('(async()=>{const[,,part');
exports.STAGE=new Function(src.slice(i,j)+';return STAGE')();
exports.TOWNS=()=>{const T=[...Folk.tribes.values()];window.HostA=T[0];window.HostB=T[1];for(const t of T){t.camp.kind='permanent';t.moving=0;t.store=900}
 Object.assign(X,{
  era(t,e){t.era=e;for(const k in TECH)if(TECH[k].era<=e&&!t.knows[k])t.knows[k]=W.time;for(const k of['wood','stone','hides','pots'])t.res[k]=60;t.res.metal=20},
  folk(t,n){for(let i=0;i<n;i++){const p=Folk.spawn(t,i%2?'M':'F',18+i%30,{});p.hp=1;p.hunger=.1;p.thirst=.1;p.energy=.9}},
  wall(t,style,works){t.fort=null;Fort.plan(t,style);const f=t.fort;for(const s of f.segs){s.done=1;s.prog=1;Fort.clearAt(s,1.4)}f.works=works||{};f.gateHp=Fort.gateMax(f);f.done=1;f.at=W.time;f.oldSegs=null;f.prev=null;Fort.items(t);return f},
  /* the army stands before the town, on the side of the gate */
  before(w,F,o){o=o||{};const C=HostB.camp,G=Fort.gate(HostB)||{x:C.x+6,y:C.y},a=o.a==null?Math.atan2(G.y-C.y,G.x-C.x):o.a;let P=null;for(let r=o.r||15;r<30&&!P;r++)for(const q of[0,.4,-.4,.8,-.8,1.4,-1.4,3]){const x=C.x+Math.cos(a+q)*r,y=C.y+Math.sin(a+q)*r;if(Folk.ok(x,y)&&Eco.region(x,y)===Eco.region(C.x,C.y)){P=[x,y];break}}const B=X.army(w,HostA,HostB,{k:'town',t:HostB.id,name:C.name},F,P[0],P[1]);w.battle=B;w.battles++;B.sure=1;return B},
  /* a siege in the god's sight, with its camp standing and engines given ready: [kind,...] */
  siege(B,F,eng){B.phase='camp';const S=Siege.open(B,HostA,HostB,{x:B.x,y:B.y,r:3});for(const k of eng||[]){const e=Siege.begin(B,S,HostA,HostB,k);e.st='ready';e.prog=1;e.wood=SIEGE_ENGINES[k].make.wood}X.look(HostB.camp.x,HostB.camp.y,16);Eco.camBox();Siege.show(B,F,F[0],HostA,HostB);return S},
  away(){const C=HostB.camp;X.look(C.x<W.N/2?W.N-6:6,C.y<W.N/2?W.N-6:6,60);Eco.camBox()},
  noon(){while(hourAt()<8||hourAt()>9)W.time+=.4},
  run:async(days,until,step)=>{const T0=W.time;while(W.time<T0+days*DAY){await Warp.run(step||.004);if(until&&until())return true}return !until}});};
