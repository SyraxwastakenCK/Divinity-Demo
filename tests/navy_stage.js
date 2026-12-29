/* The stage of tests/navy.js: two peoples with harbours on one sea. The test gives the places, people, ships and a war; what they do with them is the game's. */
/* far: 1 no road between them, 0 a road, 2 a road much longer than the water */
exports.HARBOURS=(far)=>{const T=[...Folk.tribes.values()],A=T[0],B=T[1],keep=[A.camp.x,A.camp.y];window.HostA=A;window.HostB=B;for(const t of T){t.camp.kind='permanent';t.moving=0;t.store=900;t.pierS=null;t.shoreS=null}
 /* coasts where a pier can stand */
 const S=[];const N=W.N;for(let y=16;y<N-16;y+=5)for(let x=16;x<N-16;x+=5){if(!Folk.ok(x+.5,y+.5)||W.H[y*N+x]<W.sea)continue;A.camp.x=x+.5;A.camp.y=y+.5;A.pierS=null;const p=Sea.site(A);if(!p)continue;const w=Sea.water(p.x+p.dx*6,p.y+p.dy*6,5);if(!w)continue;S.push({x:x+.5,y:y+.5,b:Sea.body(w[0],w[1]),w,l:Eco.region(x+.5,y+.5),r:Folk.siteScore?Folk.siteScore(x+.5,y+.5):0})}
 let best=null,bs=-1e9;for(const a of S)for(const b of S){if(a===b||a.b!==b.b)continue;const d=Math.hypot(a.w[0]-b.w[0],a.w[1]-b.w[1]);if(d<(far===2?24:34)||d>78)continue;const j=Way.joined(a.x,a.y,b.x,b.y);if((far===1)===j)continue;if(far===2){const R=WarCamp.way(a.x,a.y,b.x,b.y);if(!R||R.length<d*1.7+26)continue}const v=-Math.abs(d-46)+Math.min(8,a.r)+Math.min(8,b.r);if(v>bs){const P=Sea.route(a.w[0],a.w[1],b.w[0],b.w[1],false,true);let l=0,q=a.w;for(const c of P||[]){l+=Math.hypot(c[0]-q[0],c[1]-q[1]);q=c}if(!P||l>d*1.8)continue;bs=v;best=[a,b,l]}}
 if(!best){A.camp.x=keep[0];A.camp.y=keep[1];return null}
 T.forEach((t,i)=>{const c=best[i];t.camp.x=c.x;t.camp.y=c.y;t.pierS=null;t.shoreS=null;for(const b of Settle.of(t).slice())Settle.remove(b);t.yard=null;for(const s of Sea.of(t))s.dead=1;for(const p of Folk.member(t)){p.x=p.tx=c.x+Math.random()*3-1.5;p.y=p.ty=c.y+Math.random()*3-1.5;p.path=null;p.home=0;if(!Folk.ok(p.x,p.y)){p.x=p.tx=c.x;p.y=p.ty=c.y}}});
 window.X={
  era(t,e){t.era=e;for(const k in TECH)if(TECH[k].era<=e&&!t.knows[k])t.knows[k]=W.time;for(const k of['wood','stone','hides','pots','thatch','wool'])t.res[k]=60;t.res.metal=20;t.treasury=120},
  folk(t,n){for(let i=0;i<n;i++){const p=Folk.spawn(t,i%3?'M':'F',18+i%26,{});p.hp=1;p.hunger=.1;p.thirst=.1;p.energy=.9;p.x=p.tx=t.camp.x+Math.random()*3-1.5;p.y=p.ty=t.camp.y+Math.random()*3-1.5;if(!Folk.ok(p.x,p.y)){p.x=p.tx=t.camp.x;p.y=p.ty=t.camp.y}}},
  pier(t,lv){const w=Sea.need(t,Folk.member(t),[]);if(!w)return null;const b=Settle.add({kind:'pier',x:w.xy[0],y:w.xy[1],tribe:t.id,prog:1,done:1,work:0,got:{},since:W.time,res:[],bdef:Object.assign({},PIERS[lv||3],{foot:w.bdef.foot}),lv:lv||3,skin:w.skin,pier:w.pier,mir:w.mir});b.done=W.time||1;Sea.decks(1);return b},
  build(t,kind){const q=Navy.site(t,SHELTER[kind].foot);if(!q)return null;const b=Settle.add({kind,x:q[0],y:q[1],tribe:t.id,prog:1,done:W.time||1,work:0,got:{},since:W.time,res:[]});return b},
  /* a building put down wherever there is room */
  roofs1(t,kind){const q=Military.site(t,SHELTER[kind].foot);return q&&Settle.add({kind,x:q[0],y:q[1],tribe:t.id,prog:1,done:W.time||1,work:0,got:{},since:W.time,res:[]})},
  /* roofs over their heads, or nobody has time for anything else */
  roofs(t,kind){let n=0;while(Folk.member(t).length>Settle.of(t).filter(b=>b.done).reduce((a,b)=>a+(Settle.def(b).cap||0),0)&&n++<30){const q=Military.site(t,SHELTER[kind].foot);if(!q)break;Settle.add({kind,x:q[0],y:q[1],tribe:t.id,prog:1,done:W.time||1,work:0,got:{},since:W.time,res:[]})}return n},
  ship(t,k,o){const h=Sea.slot(t,k),s=Sea.make(t,k,h[0],h[1]);if(typeof Lighters!=='undefined'&&Lighters.big(s)){const q=Sea.slot(t,k,s);s.x=q[0];s.y=q[1]}return Object.assign(s,{am:1},o||{})},
  feed(){for(const t of[HostA,HostB]){t.store=Math.max(t.store,t.members.size*5);t.moving=0;for(const p of Folk.member(t)){p.hunger=Math.min(p.hunger,.4);p.thirst=Math.min(p.thirst,.4);if(p.energy<.5)p.energy=.7}}},
  start(e,na,nb,lv){for(const t of[HostA,HostB])X.era(t,e);X.folk(HostA,na);X.folk(HostB,nb);X.pier(HostA,lv);X.pier(HostB,lv);Explore.meet(HostA,HostB);for(const[a,b]of[[HostA,HostB],[HostB,HostA]]){(a.rel||(a.rel={}))[b.id]=-70;(a.met||(a.met={}))[b.id]=W.time}X.feed()},
  war(goal){return War.declare(HostA,HostB,goal||'raid',{ratio:1})},
  marines(t,n){Military.of(t);const k=Military.recruit(t,99,'fleet',n);for(const p of Navy.marines(t)){p.sol.dr=.7;p.sol.gear.sword=.8;p.sol.gear.shield=.8}return k},
  noon(h){while(hourAt()<(h||8)||hourAt()>(h||8)+1)W.time+=.4},
  look(x,y,z){cam.tx=cam.x=x*W.K;cam.ty=cam.y=y*W.K;cam.tz=cam.z=(z||26)/W.K},
  /* no storms, unless the test asks for one */
  calm(){if(!X._w){X._w=Env.weatherAt;Env.weatherAt=function(){const w=X._w.apply(this,arguments);return w.shelter?Object.assign({},w,{shelter:0}):w}}},
  go:async(days,until,step)=>{const T0=W.time;while(W.time<T0+days*DAY){await Warp.run(step||.01);X.feed();if(until&&until())return+((W.time-T0)/DAY).toFixed(2)||.01}return until?0:days}};
 return{d:Math.round(best[2]),n:S.length,A:[A.camp.x,A.camp.y],B:[B.camp.x,B.camp.y]}};
