/* Fire on the road and where no wood is (src/sim/embers.js). node tests/embers.js [seed] */
const L=require('./lib.js');const seed=+process.argv[2]||21;let bad=0,n=0;const T=(name,ok,x)=>{n++;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+' '+name+(x!==undefined?'  '+JSON.stringify(x).slice(0,420):''))};
(async()=>{const o=await L.open({dpr:1,vp:{width:520,height:340}}),p=o.p;p.setDefaultTimeout(0);let r;
 await L.world(p,{size:112,type:'pangaea',seed,wildlife:false,humans:true,opt:{tribes:2}});
 r=await p.evaluate(()=>{speed=0;const t=window.t=[...Folk.tribes.values()].sort((a,b)=>b.members.size-a.members.size)[0],o={},c={storm:0};let P=null;for(let q=0;q<900&&!P;q++){const a=q*2.4,R=9+Math.sqrt(q)*.4,x=t.camp.x+Math.cos(a)*R,y=t.camp.y+Math.sin(a)*R;if(Folk.ok(x,y))P=[x,y]}
  const m=window.m=Folk.spawn(t,'M',30,{});const at=(q,A,w)=>{q.x=A[0];q.y=A[1];q.warmth=w;q.emb=0;q.trade=q.escort=null};window.P=P;window.at=at;
  at(m,P,.45);o.mild=Embers.lit(m,t,c);at(m,P,.25);o.cold=Embers.lit(m,t,c);m.warmth=.4;o.stays=Embers.lit(m,t,c);at(m,P,.25);o.storm=Embers.lit(m,t,{storm:1});at(m,[t.camp.x+1,t.camp.y],.25);o.home=Embers.lit(m,t,c);
  at(m,P,.45);m.trade={};o.trader=Embers.lit(m,t,c);o.traderStorm=Embers.lit(m,t,{storm:1});m.trade=null;
  const k=Folk.spawn(t,'F',6,{});at(k,P,.2);{const f=Folk.count;Folk.count=()=>1;o.child=Embers.lit(k,t,c);Folk.count=f}m.x+=20;for(const q of Folk.member(t))if(q!==k&&Math.hypot(q.x-k.x,q.y-k.y)<4)q.x=t.camp.x;k.emb=0;o.alone=Embers.lit(k,t,c);at(m,P,.25);Embers.off=1;o.off=Embers.lit(m,t,c);Embers.off=0;return o});
 T('one who is near freezing far from home makes a small fire and stays by it; no one does while it is mild, at home, or in a snowstorm',!r.mild&&r.cold&&r.stays&&!r.storm&&!r.home,r);
 T('traders make a fire on the way',r.trader,r.trader);T('a child sits by the fire of a grown person, alone it lights none',r.child&&!r.alone,[r.child,r.alone]);T('switched off all is as before',r.off===false,r.off);
 r=await p.evaluate(()=>{const o={},V=W.veg,c=t.camp;const F=CampLife.fuel(t);for(const ch of V.chunks)for(const q of ch.trees.slice())if(!DV.trees[q.d].prop&&Math.hypot(q.x-c.x,q.y-c.y)<60)Settle.fell(q);if(V.lie)V.lie=[];const s=CampLife.sticks(t);o.found=!!s;o.turf=!!t.turf;o.near=s?Math.hypot(s[0]-c.x,s[1]-c.y)<12:0;o.dry=s?!Eco.Wet[(s[1]|0)*W.N+(s[0]|0)]:0;
  m.carryKind='sticks';m.carry=1;t.fuel=.5;const a=CampLife.fuel(t);CampLife.deliver(m,t);o.half=+(t.fuel-a).toFixed(2);t.turf=0;m.carryKind='sticks';t.fuel=.5;CampLife.deliver(m,t);o.wood=+(t.fuel-.5).toFixed(2);return o});
 T('without wood dung and turf are burned, and give less than wood',r.found&&(!r.turf||r.near&&r.dry&&r.half<=.41)&&r.wood>=.5,r);
 r=await p.evaluate(async()=>{m.emb=1;t.turf=5;const id=m.id,tid=t.id,d=JSON.parse(JSON.stringify(await SaveGame.pack()));SaveGame.unpack(d);const q=Folk.P?Folk.get?Folk.get(id):null:null,u=Folk.tribes.get(tid);return{u:u.turf,n:u.members.size}});
 T('saved and opened',r.u===5&&r.n>0,r);
 console.log(bad?bad+' of '+n+' failed':'all '+n+' passed',o.errs);await o.close();process.exit(bad||o.errs.length?1:0)})();
