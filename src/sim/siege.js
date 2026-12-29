'use strict';
/* ===== Phase 6.4: siege warfare =====
   Until now a band before a walled town beat on the gate with whatever it had, for a day or so, and far away the wall was one number.
   Now a siege is something that goes on for days, with one record (B.sg) that is the same in sight and out of sight:
     the wall     every stretch of it can take only so much (Fort.tough): sound, cracked, broken through. A breach is a real gap in
                  the ring of fort.js, and stays until it is built up again. Those inside mend by night what stones broke by day.
     engines      ladders, rams, catapults, towers, trebuchets (SIEGE_ENGINES), each only for those who know how, have the stuff and
                  the hands. The timber is cut from the trees that stand there; men build them, drag them and serve them.
     the ring     how much of the town is shut in: by the number of men and by the sea. It decides what still gets in.
     hunger       on both sides: the town eats its store, the besiegers their bread, their carts and the land.
     the leader   looks at it again four times a day: storm it, build something, throw stones, wait for hunger, offer terms, go home.
     the fall     by storm, through a breach or the gate, by hunger, on terms, by treason; each has other consequences.
   In sight every man does it himself; out of sight the same record moves on by numbers of men and hours, and the storm is
   reckoned by battle.js with what is left of the wall. War, WarCamp, Command and Battle call this; bands without a camp, or with
   nobody who could lead a siege, still beat on the gate in the old way (War.siege).
   What is NOT here: who governs a taken town, garrisons, resistance (Phase 6.6). */
const Siege={
  nid:1,list:[],past:[],wrecks:[],shots:[],ov:null,now:null,stats:{sieges:0,built:0,shots:0,hits:0,breaches:0,gates:0,storms:0,repulsed:0,sorties:0,burnt:0,terms:0,refused:0,starved:0,treason:0,lifted:0,taken:0,mended:0},
  reset(){this.nid=1;this.list=[];this.past=[];this.wrecks=[];this.shots=[];this.ov=null;this.now=null;for(const k in this.stats)this.stats[k]=0},
  N:[[0,1],[1,0],[0,-1],[-1,0]],
  /* ---------- the wall ---------- */
  /* what the wall is worth to those behind it, whole (without the way over it) */
  worth(t){const o=this.ov;this.ov=null;const f=Fort.ring(t);let v=f&&Fort.standing(t)?1+(FORT_STYLES[f.style].lvl>=2?.65:.35)*Fort.built(f):1;this.ov=o;if(v>1){if(f.works&&f.works.hoard)v+=.1;if((t.laws||[]).includes('wall_watch'))v+=.12}return v},
  segs(t){const f=Fort.ring(t);return f?f.segs.filter(s=>!s.gap&&!s.gate&&s.pts.length===2):[]},
  hp(t,s){if(s.burnt||!s.done)return 0;return s.hp==null?Fort.tough(Fort.ring(t)):s.hp},
  breach(t){return this.segs(t).find(s=>s.burnt)||null},
  /* the way through a stretch of wall: outside, inside */
  hole(s){const n=this.N[s.side]||[0,1],o=WALL_SETS[s.set]&&WALL_SETS[s.set].great?2.6:2;return{x:s.x,y:s.y,ox:s.x+n[0]*o,oy:s.y+n[1]*o,ix:s.x-n[0]*1.6,iy:s.y-n[1]*1.6,n}},
  /* a stone strikes home */
  hurt(t,s,v){const m=Fort.tough(Fort.ring(t));if(s.burnt||!s.done)return false;const was=s.hp==null?m:s.hp;s.hp=was-v;if(s.hp>0)return false;s.burnt=2;/* broken, not burned */s.prog=0;delete s.hp;Fort.items(t);this.stats.breaches++;return true},
  /* the stretch the stones are thrown at: on the side of the camp, with ground before it, the most hurt first */
  mark(t,c){let b=null,bs=1e9;const reg=Eco.region(c.x,c.y);for(const s of this.segs(t)){if(s.burnt||!s.done||s.nt)continue;const h=this.hole(s);if(!Folk.ok(h.ox,h.oy)||Eco.region(h.ox,h.oy)!==reg)continue;const v=Math.hypot(h.ox-c.x,h.oy-c.y)+(s.tower?3:0)+this.hp(t,s)/Fort.tough(Fort.ring(t))*4;if(v<bs){bs=v;b=s}}return b},
  /* ---------- who can build what ---------- */
  knows(t,k){const E=SIEGE_ENGINES[k];return(t.era||1)>=E.era&&E.tech.every(x=>Tech.has(t,x))},
  /* '' = it can be built here; else why not. trees: is there timber near the camp */
  able(t,k,n,trees){const E=SIEGE_ENGINES[k];if((t.era||1)<E.era||!E.tech.every(x=>Tech.has(t,x)))return'nobody knows how';if(n<E.crew+2)return'there are not hands enough';for(const m in E.make){if(m==='wood'){if(!trees&&(t.res.wood||0)<E.make.wood*1.5)return'there is no timber'}else if((t.res[m]||0)<E.make[m])return'there is no '+m}return''},
  /* how much of a wall is left to the enemy if this people comes with all it can make (the council of war asks, command.js) */
  reach(t,o,wall){if(wall<=1.02||!Fort.standing(o))return wall;const n=Command.force(t,'town').n;let f=1;for(const k in SIEGE_ENGINES)if(!this.able(t,k,n,1))f=Math.min(f,SIEGE_ENGINES[k].bolt?1:SIEGE_ENGINES[k].ease+.08);return 1+(wall-1)*f},
  /* a siege needs a wall that stands, and men enough to call it one */
  can(B,n,d){return n>=4&&!!d&&Fort.standing(d)&&!!Fort.gate(d)&&!(B.w&&B.w.over)},
  /* those who can still fight for the town */
  guard(B,d){const o=[];for(const id of d.members){const p=Folk.byId.get(id);if(!p||p.dead||p.ship)continue;if(p.war?p.war.B===B&&p.war.side==='def'&&p.war.stage!=='flee':War.able(p,d))o.push(p)}
    for(const q of War.battles)if(q.cmd&&q.phase==='wait'&&q.obj.t===d.id&&q.att!==B.att)o.push(...Command.men(q));return o},
  open(B,t,d,c){const f=Fort.ring(d),b=f.box,L=2*(b[2]-b[0]+b[3]-b[1]);let sea=0;for(let i=0;i<24;i++){const a=i/24*6.283,x=(b[0]+b[2])/2+Math.cos(a)*((b[2]-b[0])/2+2.5),y=(b[1]+b[3])/2+Math.sin(a)*((b[3]-b[1])/2+2.5);if(!Battle.land(x,y))sea++}
    const S=B.sg={id:this.nid++,at:W.time,a:t.id,d:d.id,an:t.name,dn:d.name,town:d.camp.name,x:d.camp.x,y:d.camp.y,c:{x:c.x,y:c.y,r:c.r||3,kind:'siege',since:W.time},mode:'ring',why:'',eng:[],need:Math.max(5,Math.round(L*(f.wide?.6:1)/(Fort.great(f)?5.4:4.2)*(1-sea/24*.8))),sea:+(sea/24).toFixed(2),ring:0,n0:B.F.length,dead0:[B.dead.att,B.dead.def],lost:[0,0],kl:[0,0],think:W.time+DAY*.04,log:[],fail:0,odds:0,trees:1,store:d.store,starve:0,night:0,wall:FORT_STYLES[f.style].name,style:f.style};
    B.s0=W.time;B.n0=Math.max(B.n0||0,B.F.length);this.list.push(S);this.stats.sieges++;S.trees=this.tree(B,{id:0,x:c.x,y:c.y},t)?1:0;this.log(S,'laid siege to '+d.camp.name);
    if(typeof Command!=='undefined'&&B.cmd)Command.log(B,'laid siege to '+d.camp.name);
    {const G=Fort.gate(d),m=this.mark(d,S.c),h=m&&this.hole(m);S.gr={gate:G?this.passes(f,S.c,G.ox,G.oy):0,over:h?this.passes(f,S.c,h.ox,h.oy):0}}
    Folk.event2(t,d,'The '+t.name+' closed round '+d.camp.name+' and laid siege to it, '+B.F.length+' strong. The gate was barred and the '+S.wall+' manned.','war');return S},
  /* could something on wheels be brought from the camp to there? */
  passes(f,c,gx,gy){let x=c.x,y=c.y;for(const q of this.route(x,y,gx,gy,f.box,1.6)){const l=Math.hypot(q[0]-x,q[1]-y);for(let i=1;i<l;i++)if(!Battle.land(x+(q[0]-x)*i/l,y+(q[1]-y)*i/l))return 0;x=q[0];y=q[1]}return 1},
  log(S,s){S.log.push([W.time,s]);if(S.log.length>16)S.log.splice(1,1)},
  tree(B,p,t){const tr=Settle.tree(p,{camp:{x:p.x,y:p.y,kind:'siege'},era:t.era,holy:null});return tr&&Math.hypot(tr.x-p.x,tr.y-p.y)<34?tr:null},
  days(S){return(W.time-S.at)/DAY},
  day(){const h=hourAt();return h>=5&&h<19.5},
  /* ---------- hours of a siege, in sight or not. H: how many hands are at each engine ---------- */
  step(B,S,t,d,dt,n,near){const h=dt/DAY,day=this.day();
    S.ring+=(cl(n/S.need)*(1-S.sea*.55)-S.ring)*Math.min(1,h*4);
    /* what comes in past the pickets, and (out of sight) what the town eats while nobody fills its store */
    if(near){d.store+=(1-S.ring)*d.members.size*.2*h}else{const g=d.store-S.store;if(g>0)d.store=S.store+g*(1-S.ring)*.6}S.store=d.store;
    const hungry=d.store<(near?.5:Math.max(.5,d.members.size*.14));if(!near){if(hungry){S.starve+=h;if(!S.famine){S.famine=1;this.log(S,'the last grain in the town was eaten');War.ev(d,'The last grain in '+d.camp.name+' has been eaten, and the '+t.name+' are still before the wall.')}}else if(d.store>d.members.size*.4)S.starve=Math.max(0,S.starve-h*.5)}else S.starve=(B.starve||0)/DAY;
    for(const e of S.eng){const E=SIEGE_ENGINES[e.k];
      if(e.st==='build'){const m=near?e.w:day?Math.min(8,n*.5)/Math.max(1,S.eng.filter(x=>x.st==='build').length):0;
        if(!near&&e.wood<E.make.wood&&day){this.timber(B,S,t,e,dt,m);continue}
        if(m&&e.prog<e.wood/E.make.wood){e.prog=Math.min(1,e.prog+h*m/E.work);if(e.prog>=1)this.ready(B,S,t,d,e)}}
      else if(e.st==='ready'&&E.thr&&S.mode==='throw'&&day){const m=near?e.w:n>=E.crew?E.crew:0;if(m>=E.crew*.5){e.cd=(e.cd==null?E.thr.every:e.cd)-dt*(near?1.3:1)*Math.min(1,m/E.crew);/* in sight the crew loses hours on the way to the engine */let q=0;while(e.cd<=0&&q++<6){e.cd+=E.thr.every*(.9+Math.random()*.2);this.shoot(B,S,t,d,e,E,near)}}}
      else if(e.st==='ready'&&E.bolt&&day)this.bolts(B,S,t,d,e,E,dt,near,n)}
    /* by night the besieged mend what was broken by day */
    if(!day&&S.mode!=='storm'){const f=Fort.ring(d),M=FORT_STYLES[f.style];if((d.res[M.mat]||0)>.5){const L=f.segs.filter(s=>s.hp!=null&&s.done&&!s.burnt),m=this.guard(B,d).length;if(L.length&&m){const s=L.sort((a,b)=>a.hp-b.hp)[0],v=h*Math.min(12,m)*.042;s.hp+=v;d.res[M.mat]=Math.max(0,d.res[M.mat]-v*M.cost*.5);this.stats.mended+=v;if(s.hp>=Fort.tough(f)){delete s.hp;Fort.items(d)}}
        if(f.gateHp>0&&f.gateHp<Fort.gateMax(f)&&(d.res.wood||0)>.3){const v=h*Math.min(8,m)*.06;f.gateHp=Math.min(Fort.gateMax(f),f.gateHp+v);d.res.wood-=Math.min(d.res.wood,v)}}}
    if(!near)this.nightly(B,S,t,d);
    if(W.time>=S.think){S.think=W.time+DAY*.25;this.think(B,S,t,d,n)}},
  /* timber out of sight: real trees are cut */
  timber(B,S,t,e,dt,m){const E=SIEGE_ENGINES[e.k];if(!S.trees){const x=Math.min(E.make.wood-e.wood,t.res.wood||0,dt*.9);if(x<=0){e.st='lost';e.at=W.time;return}t.res.wood-=x;e.wood+=x;return}
    const x=m*dt*.24;e.wood=Math.min(E.make.wood,e.wood+x);S.cut=(S.cut||0)+x;while(S.cut>=11){S.cut-=11;const tr=this.tree(B,{id:0,x:S.c.x,y:S.c.y},t);if(tr)Settle.cut(tr,t);else{S.trees=0;break}}},
  begin(B,S,t,d,k){const E=SIEGE_ENGINES[k];for(const m in E.make)if(m!=='wood'){t.res[m]-=E.make[m];Econ.flow(t,m,-E.make[m])}
    const P=this.site(B,S,d,k);const e={id:this.nid++,k,st:'build',prog:0,wood:0,hp:E.hp,x:P[0],y:P[1],hx:P[0],hy:P[1],a:P[2],w:0,seg:P[3]==null?-1:P[3],at:W.time,shot:-99};S.eng.push(e);this.log(S,'began to build '+E.one);return e},
  /* where an engine is built: a thrower where it will stand, out of bowshot of the wall; the others before the camp */
  site(B,S,d,k){const E=SIEGE_ENGINES[k],f=Fort.ring(d),free=(x,y)=>Folk.ok(x,y)&&!S.eng.some(e=>e.st!=='lost'&&Math.hypot(e.hx-x,e.hy-y)<3.1)&&!(B.wcm&&B.wcm.items&&Math.hypot(B.wcm.x-x,B.wcm.y-y)<B.wcm.r*.8);
    const T=E.thr||E.bolt;if(T){const s=this.mark(d,S.c);if(s){const h=this.hole(s),i=f.segs.indexOf(s);let b=null,bs=1e9;for(const r of[0,-.8,.8])for(const l of[0,3.3,-3.3,6.4,-6.4]){const x=h.x+h.n[0]*(T.range+r)+h.n[1]*l,y=h.y+h.n[1]*(T.range+r)+h.n[0]*l;if(!free(x,y)||Eco.region(x,y)!==Eco.region(S.c.x,S.c.y))continue;const v=Math.abs(l)*.3+Math.abs(r)+Math.hypot(x-S.c.x,y-S.c.y)*.05;if(v<bs){bs=v;b=[x,y,Math.atan2(h.y-y,h.x-x),i]}}if(b)return b}}
    const a=Math.atan2(d.camp.y-S.c.y,d.camp.x-S.c.x),bx=f.box,off=(x,y)=>Math.hypot(Math.max(bx[0]-x,0,x-bx[2]),Math.max(bx[1]-y,0,y-bx[3]));
    /* beside the camp, out of bowshot of the wall if there is room */
    {let b=null,bs=1e9;for(const r of[1.6,2.8,4.2])for(let i=0;i<14;i++){const q=a+(i%2?1:-1)*Math.ceil(i/2)*.45,x=S.c.x+Math.cos(q)*(S.c.r+r),y=S.c.y+Math.sin(q)*(S.c.r+r),o=off(x,y);if(o<4.5||!free(x,y)||Eco.region(x,y)!==Eco.region(S.c.x,S.c.y))continue;const v=Math.abs(o-6.5)+r*.4+Math.abs(q-a)*.3;if(v<bs){bs=v;b=[x,y,Math.atan2(d.camp.y-y,d.camp.x-x)]}}if(b)return b}
    for(const r of[1.6,2.4,.8,3.2])for(const l of[0,2.4,-2.4,4.8,-4.8]){const x=S.c.x+Math.cos(a)*(S.c.r+r)-Math.sin(a)*l,y=S.c.y+Math.sin(a)*(S.c.r+r)+Math.cos(a)*l;if(free(x,y))return[x,y,a]}return[S.c.x+Math.cos(a)*2,S.c.y+Math.sin(a)*2,a]},
  ready(B,S,t,d,e){const E=SIEGE_ENGINES[e.k];e.st='ready';e.prog=1;this.stats.built++;this.log(S,E.one+' stood ready');S.think=Math.min(S.think,W.time+2);const k='told_'+e.k;if(!S[k]){S[k]=1;Folk.event2(t,d,'Before '+d.camp.name+' the '+t.name+' finished '+E.one+(E.thr?', and the first stones were heaped beside it.':'.'),'war')}
    if(!t.engT)t.engT={};if(!t.engT[e.k]){t.engT[e.k]=W.time;if(typeof History!=='undefined')History.add(t,'The '+t.name+' built their first '+E.one.replace(/^an? /,'')+', before '+d.camp.name+'.','war')}},
  /* one stone */
  shoot(B,S,t,d,e,E,near){const f=Fort.ring(d);if(!f)return;let s=f.segs[e.seg];if(!s||s.burnt||!s.done||s.gap){s=this.mark(d,S.c);if(!s){e.seg=-1;return}e.seg=f.segs.indexOf(s)}this.stats.shots++;e.n=(e.n||0)+1;e.shot=W.time;e.a=Math.atan2(s.y-e.y,s.x-e.x);const hit=Math.random()<E.thr.hit*(Env.wxAt(Eco.idx(e))==='storm'?.6:1);
    if(near){if(typeof SiegeArt!=='undefined')SiegeArt.say('throw',e.x,e.y);const o=hit?0:1.6+Math.random()*2.4,a=Math.random()*6.283,T=e.k==='trebuchet'?1.5:1.05;this.shots.push({x0:e.x,y0:e.y,x1:s.x+Math.cos(a)*o,y1:s.y+Math.sin(a)*o,t:-(e.k==='trebuchet'?.55:.3),life:T,h:e.k==='trebuchet'?4.6:2.6,hit,B:S.id,seg:e.seg,dmg:E.thr.dmg*(.8+Math.random()*.4)})}
    else if(hit)this.land(B,S,t,d,s,E.thr.dmg*(.8+Math.random()*.4),0)},
  /* a ballista: near, its crew shoots at those who show themselves on the wall; far, one falls now and then */
  bolts(B,S,t,d,e,E,dt,near,n){const K=E.bolt,m=near?e.w:n>=E.crew+2?E.crew:0;if(m<E.crew*.5)return;e.cd=(e.cd==null?1:e.cd)-dt*Math.min(1,m/E.crew);if(e.cd>0)return;e.cd=K.every*(.85+Math.random()*.3);
    if(!near){if(Math.random()<K.every/DAY*.55){const L=this.guard(B,d).filter(p=>!p.war);const p=L[Math.random()*L.length|0];if(p){Folk.die(p,'struck by the bolt of a ballista on the wall of '+d.camp.name);S.kl[1]++}}return}
    let g=null,bs=1e9;for(const id of B.D){const p=Folk.byId.get(id);if(!p||p.dead||!p.war||!p.war.wl)continue;const l=Math.hypot(p.x-e.x,p.y-e.y);if(l<K.range*1.75&&l<bs){bs=l;g=p}}if(!g){e.cd=.8;return}
    e.a=Math.atan2(g.y-e.y,g.x-e.x);e.shot=W.time;e.n=(e.n||0)+1;const hit=Math.random()<K.hit*(Env.wxAt(Eco.idx(e))==='storm'?.6:1),h=Fort.top(Fort.ring(d))+.5;if(typeof EngineArt!=='undefined')EngineArt.shoot(e,g.x+(hit?0:(Math.random()-.5)*1.6),g.y+(hit?0:(Math.random()-.5)*1.6),h);if(typeof SiegeArt!=='undefined')SiegeArt.say('bolt',e.x,e.y);
    if(hit)this.strike(B,g,K.dmg*(.7+Math.random()*.6),null,'struck by the bolt of a ballista on the wall of '+d.camp.name)},
  land(B,S,t,d,s,v,near){this.stats.hits++;if(near&&typeof FX!=='undefined'&&FX.near(s.x,s.y)){for(let k=0;k<5;k++)FX.dust(s.x+(Math.random()-.5)*.8,s.y+(Math.random()-.5)*.5,this.N[s.side].map(x=>-x));for(let k=0;k<7;k++){const n=this.N[s.side];FX.puff(s.x,s.y,.5+Math.random()*.5,{drop:1,vx:n[0]*(.4+Math.random())+(Math.random()-.5),vy:n[1]*(.4+Math.random())+(Math.random()-.5),vh:.8+Math.random()*1.4,r:.05+Math.random()*.06,grow:0,life:.9,a:1,col:FORT_STYLES[S.style].mat==='wood'?'rgba(98,70,42,':'rgba(150,144,132,'})}if(typeof SiegeArt!=='undefined')SiegeArt.say('land',s.x,s.y)}
    if(this.hurt(d,s,v)){this.log(S,'the wall was broken through');S.think=Math.min(S.think,W.time+1.5);Folk.event2(t,d,'A stretch of the '+S.wall+' of '+d.camp.name+' came down under the stones of the '+t.name+': there is a breach in it.','war')}},
  /* ---------- the leader ---------- */
  /* what stands open to them now, and how much of the wall it leaves the enemy: [[way,f]] */
  ways(B,S,d){const f=Fort.ring(d),W0=[],R=k=>S.eng.some(e=>e.k===k&&(e.st==='ready'||e.st==='at')),wk=f.works||{};if(this.breach(d))W0.push(['breach',SIEGE_WAYS.breach.f]);if(f.gateHp<=0)W0.push(['open',SIEGE_WAYS.open.f]);else{if(R('ram'))W0.push(['ram',SIEGE_WAYS.ram.f+(wk.pitch?.1:0)]);W0.push(['hand',SIEGE_WAYS.hand.f*(FORT_STYLES[f.style].hand>.2||f.gateHp<.5?1:2)])}
    if(R('tower'))W0.push(['tower',SIEGE_WAYS.tower.f+(wk.hoard?.06:0)]);if(R('ladder'))W0.push(['ladder',SIEGE_WAYS.ladder.f+(wk.hoard?.08:0)]);return W0.sort((a,b)=>a[1]-b[1])},
  /* several ways at once divide the defenders */
  ease(L,S){return(S&&S.eng.some(e=>e.k==='ballista'&&e.st==='ready')?SIEGE_ENGINES.ballista.ease:1)*Math.max(.2,L[0][1]-.05*Math.min(3,L.filter(q=>q[0]!=='hand').length-1>0?L.filter(q=>q[0]!=='hand').length-1:0))},
  /* a town that is shut in does not pack its houses and go (people.js, memory.js) */
  shut(t){return this.list.some(s=>s.d===t.id)},
  help(d,B){return War.battles.some(q=>q!==B&&q.cmd&&q.obj.k==='relief'&&q.obj.t===d.id&&q.phase==='road')},
  judge(B,S,t,d,n){const F=B.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B&&p.war.side==='att'&&p.war.stage!=='flee'),L=Folk.byId.get(B.lead),K=L&&!L.dead?Military.cmd(L):{tactics:.2,courage:.5,leadership:.3,discipline:.3},D=this.guard(B,d),dl=Command.chief(d);
    let me=0;for(const p of F)me+=War.str(p,t);me*=Command.led(L)*(B.food>0?1:.82);let his=0;for(const p of D)his+=War.str(p,d);if(S.guess==null)S.guess=1+(Math.random()*2-1)*(.38-.3*K.tactics);his*=1.25*S.guess*Command.led(dl)*(1-.35*cl(S.starve/.9));const w=this.worth(d);return{F,L,K,D,me,his,w,odd:f=>Command.odds(me,his*(1+(w-1)*f))}},
  think(B,S,t,d,n){if(S.mode==='storm')return;const J=this.judge(B,S,t,d,n),K=J.K,W1=this.ways(B,S,d),f0=this.ease(W1,S),od=J.odd(f0),dayN=this.days(S),win=seasonAt()===3;S.odds=+od.toFixed(2);S.way=W1[0][0];
    const hi=cl(.67-.24*K.courage,.4,.62),lo=cl(.36-.2*K.courage+S.fail*.07,.12,.5),help=this.help(d,B),mine=Math.max(0,B.food||0)+(t.store>t.members.size*1.2?1.5:0),theirs=Econ.days(d)/Math.max(.35,S.ring),wn=this.mark(d,S.c),left=8+(this.breach(d)||wn&&this.hp(d,wn)<Fort.tough(Fort.ring(d))*.5&&S.eng.some(e=>e.st==='ready'&&SIEGE_ENGINES[e.k].thr)?(wn&&this.hp(d,wn)<1?4:2.5):0)-dayN;
    /* terms: they are offered while the engines are being built, and again when hunger is in the town */
    if(dayN>.3&&(!S.offerT||W.time-S.offerT>DAY*.7)&&(S.eng.some(e=>e.st==='ready')||S.starve>0||od>.6||theirs<1)){S.offerT=W.time;if(this.terms(B,S,t,d,J,od,help))return}
    if(this.traitor(B,S,t,d))return;
    const say=(m,why)=>{if(S.mode!==m||S.why!==why){S.mode=m;S.why=why;this.log(S,{throw:'threw stones at the wall',build:'set to work on engines',starve:'waited for hunger to do the work',ring:'kept the ring closed'}[m]+' ('+why+')')}};
    if(help&&od>=lo){this.storm(B,S,'help for the town was on the way');return}
    if(od>=hi){this.storm(B,S,/breach|open/.test(S.way)?'the way in lay open':od>.7?'there were few left to hold it':'they believed they could take it');return}
    const work=S.eng.filter(e=>e.st==='build'),thr=S.eng.filter(e=>e.st==='ready'&&SIEGE_ENGINES[e.k].thr),mk=thr.length&&!this.breach(d)&&this.mark(d,S.c),patient=B.food>.12&&left>.5&&J.F.length>=Math.max(4,S.n0*.45);
    if(mk&&patient){say('throw','the wall was giving way');return}
    if(work.length&&patient){say('build',SIEGE_ENGINES[work[0].k].one+' was not finished');return}
    /* what else would help: the engine that brings most, for the days it takes */
    if(patient){let b=null,bv=.05;for(const k in SIEGE_ENGINES){const E=SIEGE_ENGINES[k],have=S.eng.filter(e=>e.k===k&&e.st!=='lost').length;if(have>=(E.thr?2:1)||E.bolt&&!S.eng.some(e=>e.k!=='ballista'&&e.st!=='lost')||E.thr&&this.breach(d)||S.gr&&(E.way==='gate'&&!S.gr.gate||E.way==='over'&&!S.gr.over)||E.way==='gate'&&Fort.ring(d).gateHp<=0||this.able(t,k,J.F.length,S.trees)||(E.thr||E.bolt)&&!this.mark(d,S.c))continue;
        const days=(E.work/Math.max(3,J.F.length*.45)+E.make.wood/Math.max(12,J.F.length*2.6))*1.6+(E.thr?Fort.tough(Fort.ring(d))/(E.thr.dmg*E.thr.hit*DAY*.58/E.thr.every):0);if(days>Math.min(left,mine+1.2))continue;const o2=J.odd(E.bolt?f0*E.ease:Math.min(f0,E.ease-(W1.length>1?.05:0)));if(o2<lo-.02)continue;/* nobody builds what would not be enough */const v=o2-od-days*.025*(1.4-K.tactics)-(win?.03:0);if(v>bv){bv=v;b=k}}
      if(b){const e=this.begin(B,S,t,d,b);say('build',SIEGE_ENGINES[b].one+' would open the town');if(!S.toldB){S.toldB=1;War.ev(d,'From the wall of '+d.camp.name+' they saw the '+t.name+' felling trees and hewing timber.')}return}
      if(S.ring>.45&&theirs<Math.min(left,mine+.8)){say('starve','the town had bread for '+(theirs<1.5?'a day':Math.round(theirs)+' days')+' at most');return}}
    if(od>=lo){this.storm(B,S,B.food<=.12?'the bread was gone':'there was nothing more to wait for');return}
    if(patient&&dayN<.6){say('ring','they looked for the weak place');return}
    if(patient&&S.starve>0){say('starve','there was nothing left to eat in the town');return}
    this.lift(B,S,t,d,B.food<=.12?'their bread was gone':win?'winter was upon them':J.F.length<S.n0*.6?'too many of them were gone':'the town was too strong')},
  /* the town is offered its houses and its lives for its gate */
  terms(B,S,t,d,J,od,help){const ch=Folk.byId.get(d.chief),cou=ch&&!ch.dead?ch.trait.brave:.5,g=B.w.goal,p=cl((od-.42)*.55+cl(S.starve/.9)*.45+(this.breach(d)?.1:0)-(cou-.5)*.35-(help?.3:0)-(g==='holy'?.12:0)-(d.mil&&d.mil.glory||0)*.2-(t.cruel>W.time?.08:0),0,.7);S.offers=(S.offers||0)+1;
    if(Math.random()<p){S.how='terms';this.stats.terms++;this.log(S,'the town accepted terms');this.fallen(B,S,t,d);return true}
    this.stats.refused++;if(S.offers===1){this.log(S,'terms were offered and refused');Folk.event2(t,d,(ch&&!ch.dead?ch.name:'The elders')+' of '+d.camp.name+' heard the terms of the '+t.name+' from the wall and '+(cou>.6?'laughed at them.':'refused them.'),'war')}return false},
  traitor(B,S,t,d){if(this.days(S)<2||this.day())return false;const u=cl((d.reign&&d.reign.unrest)||0)+cl(S.starve)*.25;if(u<.3||Math.random()>u*.022)return false;S.how='treason';this.stats.treason++;this.log(S,'someone inside opened a postern');this.fallen(B,S,t,d);return true},
  storm(B,S,why){if(S.mode==='storm')return;for(const e of S.eng)if(e.st==='go'||e.st==='at')e.st='ready';S.mode='storm';S.why=why;S.st=W.time;S.d0=B.dead.att;S.ways=null;this.stats.storms++;this.log(S,'stormed the wall by '+(SIEGE_WAYS[S.way]||SIEGE_WAYS.hand).name+' ('+why+')')},
  lift(B,S,t,d,why){this.stats.lifted++;this.end(B,S,'lifted',why);Folk.event2(t,d,'After '+this.span(S)+' the '+t.name+' gave up the siege of '+d.camp.name+': '+why+'. The '+S.wall+' had held.','war');if(B.phase==='siege'){B.sgx=1;War.finish(B,false,'withdrew')}else Command.back(B,why,1)},
  span(S){const n=this.days(S);return n<.8?'less than a day':n<1.5?'a day':Math.round(n)+' days'},
  /* the town gave itself up: no blow is struck any more */
  fallen(B,S,t,d){const w=B.w,L=Folk.byId.get(B.lead);w.how=S.how;if(B.phase==='siege'){War.finish(B,true);return}
    this.now=B;try{War.after(w,t,d,true,0,0,L&&!L.dead?L:null,false)}finally{this.now=null}
    Command.spoils(B,t);if(!War.battles.includes(B))return;const F=Command.men(B);if(!F.length){Command.end(B);return}B.wc=0;B.was='town';if(!B.hold){B.obj={k:'home',name:t.camp.name};B.phase='home';B.rt=null}this.hold(B,t,d);Command.dirty(B,t);Command.dirty(B,d);const P=w.plan&&w.plan[Command.side(w,t)];if(P)P.i++},
  /* ---------- the end of a siege ---------- */
  end(B,S,how,why){if(S.end)return;S.end=how;B.sgd=1;S.endAt=W.time;S.lost=[B.dead.att-S.dead0[0]+S.kl[0],B.dead.def-S.dead0[1]+S.kl[1]];if(why)this.log(S,(how==='lifted'?'went home: ':'')+why);this.list=this.list.filter(x=>x!==S);
    for(const e of S.eng)if(e.st!=='lost'&&e.prog>.05)this.wrecks.push({k:e.k,x:e.x,y:e.y,a:e.a,prog:e.prog,at:W.time,burnt:how==='lifted'?W.time+DAY*(.1+Math.random()*.2):0});if(this.wrecks.length>14)this.wrecks.splice(0,this.wrecks.length-14);
    this.past.push({id:S.id,at:S.at,end:W.time,a:S.a,d:S.d,an:S.an,dn:S.dn,town:S.town,x:S.x,y:S.y,wall:S.wall,how,why:why||'',days:+this.days(S).toFixed(1),n0:S.n0,lost:S.lost,eng:S.eng.map(e=>e.k),br:S.log.some(l=>/broken through/.test(l[1]))?1:0,ring:+S.ring.toFixed(2),log:S.log.slice()});if(this.past.length>50)this.past.shift();S.eng=[]},
  /* the town is taken (from War.after) */
  fall(B,w,t,d,how,lead){const S=B.sg,F=SIEGE_FALLS[how],mild=F.mild,soft=mild||how==='treason',left=B.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead).length;this.stats.taken++;if(how==='hunger')this.stats.starved++;const x=(d.treasury||0)*(mild?.2:.45);if(x>0){d.treasury-=x;t.treasury=(t.treasury||0)+x}w.loot+=x;
    let burnt=0,slain=0;if(!mild){d.sackT=W.time;t.cruel=W.time+YEAR*5;const m=1+(/^(revenge|holy)$/.test(w.goal)?1:0)+(S&&this.days(S)>2?1:0),L=Settle.of(d).filter(b=>b.done&&!b.abandoned&&!b.gone&&/shelter|storage|workshop/.test(SHELTER[b.kind].cat)).sort(()=>Math.random()-.5);for(let i=0;i<m&&i<L.length*.2;i++)if(Math.random()<.55){L[i].abandoned=W.time;L[i].burnt=1;burnt++}
      const V=Folk.member(d,p=>!p.war&&p.age>=16&&!p.ship&&Math.hypot(p.x-d.camp.x,p.y-d.camp.y)<16).sort(()=>Math.random()-.5);for(let i=0;i<Math.min(2+m,V.length*.06);i++)if(Math.random()<.35){Folk.die(V[i],'killed in the sack of '+d.camp.name);slain++}}
    d.taken={by:t.id,at:W.time,how,n:(d.taken?d.taken.n||0:0)+1};
    /* a war for rule is decided when the seat of the enemy is in one's hand */
    const big=/^(conquest|freedom|throne|holy)$/.test(w.goal),s=t.id===w.a?1:-1;if(big&&(S||left>=Math.max(4,d.members.size*.12))){if(s>0)w.score=S?Math.max(w.score+1,3):w.score+1;else w.score=Math.min(w.score-1,S?-2:0)}
    if(S){if(!S.end){this.end(B,S,'taken',F.name)}const r=this.past.find(q=>q.id===S.id);if(r){r.how='taken';r.fall=how;r.burnt=burnt;r.slain=slain;r.gold=Math.round(x)}
      const text=F.say.replace('$A',t.name).replace('$T',d.camp.name)+' after a siege of '+this.span(S)+'.'+(burnt+slain?' The town was sacked: '+[burnt?burnt+(burnt===1?' house':' houses')+' burned':'',slain?slain+' of its people killed':''].filter(Boolean).join(', ')+'.':soft&&mild?' Its houses and its people were spared.':'');Folk.event2(t,d,text.charAt(0).toUpperCase()+text.slice(1),'war');if(typeof History!=='undefined'){History.add(t,text.charAt(0).toUpperCase()+text.slice(1),'war');if(d!==t)History.add(d,text.charAt(0).toUpperCase()+text.slice(1),'war')}
      if(mild&&typeof Migrate!=='undefined')Migrate.rel(d,t,6)}
    B.hold=big&&left>=3?1:0},
  /* the winners stay a day in the town they took, on its bread, and wait what the war will bring (governing it is another matter: Phase 6.6) */
  hold(B,t,d){if(!B.hold||!B.cmd||B.w.over)return;const q=War.battles.includes(B)?B:War.battles.find(x=>x.cmd&&x.w===B.w&&x.att===t.id&&x.phase==='home'&&x.born>=W.time-.5);if(!q||!Command.men(q).length)return;q.hold=0;q.obj={k:'hold',t:d.id,x:d.camp.x,y:d.camp.y,name:d.camp.name};q.phase='work';q.at=W.time;q.until=W.time+DAY*(.9+Math.random()*.5);q.rt=null;q.food=Math.max(q.food||0,.4);Command.log(q,'held '+d.camp.name)},
  holding(B,dt,F,L,t){const d=Folk.tribes.get(B.obj.t);if(!d||W.time>B.until||B.w.over){Command.back(B,d?d.camp.name+' had been held long enough':'the town was gone',1);return}
    const near=Command.near(B),n=WarCamp.night();B.x=B.obj.x;B.y=B.obj.y;for(const p of F){if(p.hunger>.4&&d.store>1){const k=p.hunger-.1;d.store-=k;p.hunger-=k;Econ.flow(d,'food',-k)}p.thirst=Math.min(p.thirst,.4);p.warmth=Math.max(p.warmth,.5);const a=p.id*2.4,r=1.6+(p.id%5)*.6,x=B.x+Math.cos(a)*r,y=B.y+Math.sin(a)*r*.8,ok=Folk.ok(x,y);
      if(!near&&Math.hypot(p.x-B.x,p.y-B.y)>4){p.x=ok?x:B.x;p.y=ok?y:B.y}if(n&&p.energy<.9){if(p.state!=='sleep')Folk.set(p,'sleep',p.x,p.y)}else if(p.state!=='muster'||p.stT>26)Folk.set(p,'muster',ok?x:B.x,ok?y:B.y)}},
  /* ---------- out of the god's sight ---------- */
  /* a sortie by night: engines and bread burn, or the raiders are caught */
  nightly(B,S,t,d){if(this.day())return;const k=Math.floor((W.time+DAY*.25)/DAY);if(S.night===k)return;S.night=k;const D=this.guard(B,d),ch=Folk.byId.get(d.chief),cou=ch&&!ch.dead?ch.trait.brave:.5;if(D.length<4||Math.random()>.1+cou*.3+(S.eng.length?.08:0))return;
    this.stats.sorties++;const R=D.sort((a,b)=>b.trait.brave-a.trait.brave).slice(0,Math.min(5,Math.max(2,D.length*.2|0))),F=Command.men(B),L=Folk.byId.get(B.lead),K=L?Military.cmd(L):{discipline:.3},ok=Math.random()<cl(.5+(this.mean(R,d)-this.mean(F,t))*.2-K.discipline*.25-(S.ring-.5)*.2,.15,.75),e=S.eng.filter(e=>e.st!=='lost').sort((a,b)=>b.prog-a.prog)[0];
    const kill=(P,txt,s)=>{if(!P)return 0;Folk.die(P,txt);B.w.dead[(s==='att')===(B.side==='a')?'a':'b']++;S.kl[s==='att'?0:1]++;return 1};let kd=0,ka=0;for(const p of R)if(Math.random()<(ok?.08:.3))kd+=kill(p,'killed in a sortie from '+d.camp.name,'def');for(let i=0;i<R.length;i++)if(Math.random()<(ok?.16:.08))ka+=kill(F[Math.random()*F.length|0],'killed by raiders in the camp before '+d.camp.name,'att');
    if(ok){if(e&&Math.random()<.7){this.burn(S,e);Folk.event2(d,t,'By night '+R[0].name+' and a few others slipped out of '+d.camp.name+' and set '+SIEGE_ENGINES[e.k].one+' of the '+t.name+' on fire.','war')}else{B.food*=.5;Folk.event2(d,t,'By night '+R[0].name+' and a few others slipped out of '+d.camp.name+' and burned the bread of the '+t.name+'.','war')}}else War.ev(t,'The pickets of the '+t.name+' caught raiders from '+d.camp.name+' by night'+(kd?': '+kd+' did not come back.':'.'));this.log(S,ok?'raiders from the town set fires in the camp':'raiders from the town were caught')},
  mean(L,t){return L.length?L.reduce((a,p)=>a+War.str(p,t),0)/L.length:0},
  burn(S,e){e.st='lost';e.at=W.time;this.stats.burnt++;this.wrecks.push({k:e.k,x:e.x,y:e.y,a:e.a,prog:e.prog,at:W.time,burnt:W.time});this.log(S,SIEGE_ENGINES[e.k].one+' burned')},
  /* one step far away. true: the siege has the army; false: nothing here for a siege (Command.camp goes on in the old way) */
  far(B,dt,F,L,t,d){let S=B.sg;if(!S||S.end){if(S&&S.end||!this.can(B,F.length,d))return false;S=this.open(B,t,d,{x:B.x,y:B.y,r:3})}
    if(!Fort.standing(d)||!Fort.gate(d)){S.mode='storm';S.way='open'}
    WarCamp.supply(B,S.c,t,d,F.length);if(S.mode!=='storm')this.step(B,S,t,d,dt,F.length,0);if(S.end||!War.battles.includes(B)||B.phase!=='camp')return true;
    if(S.starve>.9){S.how='hunger';this.log(S,'the town was starved out');this.fallen(B,S,t,d);return true}
    if(S.mode==='storm'){const h=hourAt();if(h<5||h>17)return true;const W1=this.ways(B,S,d),f=this.ease(W1,S);S.way=W1[0][0];this.ov={t:d.id,f:1+(this.worth(d)-1)*f};this.now=B;S.how=null;try{Command.storm(B,F,L,t,d)}finally{this.ov=null;this.now=null}
      if(!S.end){this.stats.repulsed++;this.end(B,S,'repulsed','the storm was thrown back')}else if(B.hold)this.hold(B,t,d)}return true},
};
DV.on('worldReset',()=>Siege.reset());
