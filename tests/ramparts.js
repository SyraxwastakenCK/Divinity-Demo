/* Where walls run (src/sim/ramparts.js): node tests/ramparts.js [seed]
   closed ends, no steep climbs, no wall in the sea, none over houses or through a neighbour's; the gate can be walked through; an old wall is set out anew */
const L=require('./lib.js'),G=require('./street_stage.js'),seeds=(process.argv[2]||'9,4').split(',');let bad=0,n=0;const T=(w,ok,x)=>{n++;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+' '+w+'  '+JSON.stringify(x))};
(async()=>{const o=await L.open({vp:{width:800,height:600}}),p=o.p;for(const seed of seeds){await L.world(p,{size:160,type:'continents',seed,wildlife:false,humans:true,opt:{tribes:3}});await G.GROW(p,{n:60,era:4,dry:0,kinds:G.KINDS.city,fields:5,wall:0});
const r=await p.evaluate(()=>{const t=DT,out={};for(const style of['palisade','stone']){t.fort=null;Fort.plan(t,style);const f=t.fort;if(!f){out[style]=null;continue}const o={n:f.segs.length,open:0,steep:0,sea:0,house:0,gate:0,twr:0,bad:[]};
 for(const s of f.segs){s.prog=1;s.done=1}Fort.cap(t);const R=f.segs.filter(s=>s.pts.length===2),same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.4;
 for(const s of R){for(const q of s.pts)if(!R.some(z=>z!==s&&z.pts.some(w=>same(w,q)))&&!f.segs.some(z=>z.tower&&(z===s||Math.hypot(z.x-q[0],z.y-q[1])<3.2))&&!f.segs.some(z=>/^(end|corner)$/.test(z.piece)&&z.pts.some(w=>same(w,q)))&&!s.gate)o.open++;
  if(Math.abs(Fort.high(...s.pts[0])-Fort.high(...s.pts[1]))/s.len>.5)o.steep++;if(s.pts.concat([[s.x,s.y]]).filter(q=>W.H[Eco.idx({x:q[0],y:q[1]})]<W.sea).length>1)o.sea++;
  for(const b of Settle.of(t))if(b.kind!=='field'&&b.kind!=='bridge'&&!b.pier&&Math.hypot(b.x-s.x,b.y-s.y)<1)o.house++}
 const P=f.segs.filter(s=>s.piece==='post');for(const a of P)for(const b of P)if(a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<2)o.twr++;
 const g=f.gate;o.gate=g&&Folk.ok(g.ox,g.oy)&&Folk.ok(g.ix,g.iy)?1:0;o.v=f.v2;out[style]=o}
 /* an older plan, saved and opened */Fort.square=1;t.fort=null;Fort.plan(t,'stone');Fort.square=0;for(const s of t.fort.segs){s.prog=1;s.done=1}t.fort.done=1;t.fort.gateHp=3;out.old=[t.fort.v2||0,Fort.reset2(t),t.fort.v2,t.fort.done,t.fort.gateHp,t.fort.segs.filter(s=>!s.done&&!s.gap).length];
 out.again=Fort.reset2(t);return out});
for(const k of['palisade','stone']){const q=r[k];T(seed+' '+k+': every end closed by a tower',q&&q.open===0,q);T('no steep piece, none in the sea, none on a house, no tower on a tower',q&&!q.steep&&!q.sea&&!q.house&&!q.twr,q);T('the gate opens on ground both ways',q&&q.gate===1,q&&q.gate)}
T('a wall of the old plan is set out anew, whole, once',r.old[0]===0&&r.old[1]===1&&r.old[2]===1&&r.old[3]===1&&r.old[4]===3&&r.old[5]===0&&r.again===0,[r.old,r.again]);
const m=await p.evaluate(async()=>{const s=SaveGame.pack?await SaveGame.pack():null;if(!s)return null;const a=DT.fort.segs.length,id=DT.id;await SaveGame.unpack(JSON.parse(JSON.stringify(s)));const f=Folk.tribes.get(id).fort;return[a,f&&f.segs.length,f&&f.E&&f.E.length,!!(f&&f.gate)]});T('and is the same after saving and opening',m&&m[0]===m[1]&&m[2]>0&&m[3],m)}
T('no errors',!o.errs.length,o.errs.slice(0,2));console.log((n-bad)+'/'+n);await o.close();process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
