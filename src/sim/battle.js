'use strict';
/* ===== Phase 6.3: the battle itself =====
   A fight between two war bands was everyone running at the nearest enemy (War.fighter), or one throw of the dice far away
   (War.reckon). Now both are the same battle, fought by bodies of men:
     bodies     the units of both sides (military.js), and the villagers who came along, stand as blocks: middle, wings, bowmen,
                riders, a reserve. A block has a way to stand (BATTLE_FORMS), a place and a front, order (coh), spirit (mor), breath
                (en), arrows (ar).
     leaders    each side's leader chooses a plan (BATTLE_PLANS) from what they have, the ground and the sky, as far as their gifts and
                their age know how; during the fight they turn blocks, send the reserve, close a ring against riders, leave the field.
     ground     woods, marsh, fords, slopes, narrow places (BATTLE_GROUND); a side that waits looks for the better ground.
     sky        rain, storm, snow, heat, fog, night (BATTLE_SKIES).
     the press  who stands in front fights; a block that is held in front and struck from the side or behind loses faster and loses
                heart; riders who charge break loose men and break on spears.
     spirit     sinks with losses, blows from behind, a fallen leader, friends who run; a block without heart runs, and may be
                rallied once by a leader who is near. Those who run are hunted.
   In sight of the god every person stands in their place and strikes real blows (War.fighter, Military.blow); out of sight the
   same battle runs with the blocks alone and the losses are given to real people at the end. Nothing here is a second war:
   War, WarCamp and Command call it, and if it cannot be used (old bands, sieges at a gate) the old way still works.
   Adding a way to stand, a plan, a sky or a ground: one line in content/battle_data.js. */
const Battle={
  nid:1,past:[],stats:{near:0,far:0,routs:0,rallies:0,retreats:0,flanks:0,charges:0,rings:0,reserves:0,leaders:0,taken:0,hurt:0},
  reset(){this.nid=1;this.past=[];for(const k in this.stats)this.stats[k]=0},
  gauss(){return(Math.random()+Math.random()+Math.random()+Math.random()-2)*1.73},
  /* ---------- the field ---------- */
  cell(x,y){return cl(y|0,0,W.N-1)*W.N+cl(x|0,0,W.N-1)},
  /* the ground at a place; town: among the houses of the defenders */
  ground(x,y,town){const i=this.cell(x,y),h=HAB[Env.hk[i]];if(Eco.Wet[i]&&!Eco.BR[i])return'water';if(town&&Math.hypot(x-town[0],y-town[1])<5.5)return'street';if(h==='wetland')return'marsh';if(h==='forest'||h==='taiga')return'wood';if(Eco.Ac[i]>=1)return'rough';if(h==='desert'||h==='beach')return'sand';return'open'},
  sky(x,y){const i=this.cell(x,y),z=Disaster.zones.length?Disaster.zoneAt(i):null;let k=z&&BATTLE_SKIES[z.kind]?z.kind:Env.wxAt(i);if(!BATTLE_SKIES[k])k='clear';const h=hourAt();return(k==='clear'||k==='cloudy')&&(h>=21||h<5)?'night':k},
  /* how many steps of open ground lie to each side of a place, across the line of the enemy (up to 9) */
  room(x,y,ax,ay){const o=[0,0];for(const s of[0,1]){const k=s?-1:1;for(let r=1;r<=9;r++){if(!this.land(x-ay*k*r,y+ax*k*r))break;o[s]=r}}return o},
  /* where a body of men can stand and pass: dry land or a shallow ford, no cliff; houses and trees part a body, they do not stop it */
  land(x,y){if(x<1||y<1||x>=W.N-1||y>=W.N-1)return false;const i=this.cell(x,y);return W.H[i]>=W.sea&&(!Eco.Deep||!Eco.Deep[i]||!!Eco.BR[i])&&!(W.Vo[i]>=.5)&&!(Eco.Ac&&Eco.Ac[i]>=3)},
  shore(x,y,tx,ty){if(this.land(x,y))return[x,y];let b=null,bd=1e9;for(let r=1;r<=9;r++){for(let k=0;k<8*r;k++){const a=k/(8*r)*6.283,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(this.land(X,Y)){const d=r+Math.hypot(X-tx,Y-ty)*.2;if(d<bd){bd=d;b=[X,Y]}}}if(b)return b}return[x,y]},
  height(x,y){return W.H[this.cell(x,y)]*W.N/160},
  /* a better place to wait for the enemy, near by: higher, with closed flanks, no mud */
  better(x,y,ax,ay,r){let b=[x,y],bs=-9;for(let u=-r;u<=1;u++)for(let v=-r;v<=r;v++){const X=x+ax*u-ay*v,Y=y+ay*u+ax*v;if(!this.land(X,Y))continue;const g=this.ground(X,Y),R=this.room(X,Y,ax,ay),s=cl((this.height(X,Y)-this.height(X+ax*4,Y+ay*4))*3,-.6,.6)-(g==='marsh'||g==='water'?.7:0)+(Math.min(R[0],R[1])<4?.16:0)-Math.hypot(u,v)*.05;if(s>bs){bs=s;b=[X,Y]}}return b},
  /* ---------- the order of battle ---------- */
  /* o: {kind:'field'|'town'|'breach'|'pass', near, w, A:{t,F,lead,mul}, D:{...}, x,y (between them), ax,ay (from D towards A), town} */
  open(o){const bt={id:this.nid++,kind:o.kind,near:o.near?1:0,at:W.time,t:0,x:o.x,y:o.y,ax:o.ax,ay:o.ay,wx:this.sky(o.x,o.y),gr:this.ground(o.x,o.y,o.town),room:this.room(o.x,o.y,o.ax,o.ay),town:o.town||null,where:o.where||'',blocks:[],turns:[],phase:'array',over:null,nb:1,w:{a:o.A.t.id,b:o.D.t.id}};
    for(const k of['A','D']){const S=bt[k]=this.host(bt,k,o[k]);this.blocks(bt,S,o[k].F)}
    for(const S of[bt.A,bt.D]){this.choose(bt,S);this.array(bt,S)}this.stats[bt.near?'near':'far']++;return bt},
  host(bt,k,o){const L=o.lead&&!o.lead.dead?o.lead:o.F.slice().sort((a,b)=>Military.cmdScore(b)-Military.cmdScore(a))[0],K=L?Military.cmd(L):{tactics:.15,leadership:.3,courage:.5,discipline:.3},home=k==='D'&&bt.kind!=='field'?1:0;
    return{k,t:o.t.id,name:o.t.name,lead:L?L.id:0,ln:L?L.name:'',lt:1,tac:K.tactics,led:K.leadership,cou:K.courage,era:o.t.era||1,mul:(o.mul||1)*(home&&bt.kind==='town'?1.16:1)/* who defends the own houses: so that a town is as hard to take as a leader thinks (tests/battle.js g) */,luck:Math.exp(this.gauss()*.22),home,n0:o.F.length,dead:0,hurt:0,ran:0,plan:'',why:'',think:.4,help:0}},
  arms(P){const n=P.length||1,h=k=>P.filter(p=>p.sol&&p.sol.gear[k]!=null).length/n;return{shield:h('shield'),spear:h('spear'),bow:P.filter(p=>this.bow(p)).length/n,horse:h('horse'),mail:h('mail')+h('plate')*1.5}},
  bow(p){const s=Military.shoots(p);if(s!=null)return s;const t=Folk.tribes.get(p.tribe);return!!(t&&t.knows&&t.knows.bow&&p.skill.hunt>.35)},
  blocks(bt,S,F){const G=new Map();for(const p of F){const t=Folk.tribes.get(p.tribe),u=p.sol&&t&&t.mil?Military.unit(t,p.sol.u):null,U=u&&UNITS[u.type],c=U?U.cls==='special'?this.bow(p)&&u.type==='scout'?'ranged':'infantry':U.cls==='cavalry'&&!p.sol.gear.horse?'infantry':U.cls==='ranged'&&!this.bow(p)?'infantry':U.cls:this.bow(p)?'ranged':'infantry',k=u?p.tribe+':'+u.id+':'+c:c+':'+p.tribe;if(!G.has(k))G.set(k,{u,t,cls:c,L:[]});G.get(k).L.push(p)}
    let L=[...G.values()].sort((a,b)=>b.L.length-a.L.length);
    /* two or three men are no body of their own: they fall in with others of their kind */
    for(const g of L.slice().reverse())if(g.L.length<3&&L.length>1){const to=L.filter(x=>x!==g&&x.cls===g.cls)[0]||(g.cls==='cavalry'?null:L.filter(x=>x!==g&&x.cls!=='cavalry')[0]);if(to){to.L.push(...g.L);L=L.filter(x=>x!==g)}}
    /* many of one kind stand as two bodies, so that a leader who knows how has wings and a reserve */
    for(const g of L.slice())if(g.L.length>=(S.tac>.38&&S.era>1?10:18)&&L.length<7){const h=g.L.length>>1,x={u:g.u,t:g.t,cls:g.cls,L:g.L.splice(h)};L.push(x)}
    for(const g of L)this.block(bt,S,g)},
  block(bt,S,g){const P=g.L,u=g.u,n=P.length,av=f=>P.reduce((a,p)=>a+f(p),0)/n,U=u&&UNITS[u.type],arm=this.arms(P),dis=av(p=>p.sol?p.sol.dis:.25),fam=u?u.fam||0:0,form=g.cls==='ranged'?'loose':U?BATTLE_FORMS[U.form]?U.form:'line':'mob';
    const hun=av(p=>p.hunger),en=av(p=>p.energy==null?1:p.energy),mor=cl(.42+av(p=>(p.sol?p.sol.mor:.5)-.5)*.3+av(p=>p.trait.brave-.5)*.25+dis*.14+S.led*.14+(S.home?.1:0)-Math.max(0,hun-.6)*.4-(en<.3?.08:0)+((BATTLE_SKIES[bt.wx]||{}).mor||0),.3,.95);
    const b={id:bt.nb++,s:S.k,u:u?u.id:0,ut:u?u.type:'',ot:g.t?g.t.id:S.t,cls:g.cls,arm,ids:P.map(p=>p.id),n0:n,n,S:0,role:'center',form,fam,dis,mor,base:mor,coh:.5,en,ar:g.cls==='ranged'||arm.bow>.5?14:0,x:av(p=>p.x),y:av(p=>p.y),fx:S.k==='A'?-bt.ax:bt.ax,fy:S.k==='A'?-bt.ay:bt.ay,st:'stand',ord:'hold',gx:0,gy:0,hx:0,hy:0,tg:0,foe:[],flk:0,chg:-9,run:0,went:0,rallied:0,pool:0,chT:0,spd:(U?U.spd||1:1)*(g.cls==='cavalry'?1:1)};
    b.S=this.sum(P);b.s0=b.S;this.fit(bt,b,form);
    for(const p of P){if(p.war)p.war.bk=b.id}
    if(!bt.near)b.v=P.map(p=>[p.id,cl(p.hp),War.str(p,Folk.tribes.get(p.tribe)),Military.nerve(p)]);
    if(P.some(p=>p.id===S.lead))S.lb=b.id;bt.blocks.push(b);return b},
  sum(P){let s=0;for(const p of P)s+=War.str(p,Folk.tribes.get(p.tribe));return s},
  name(bt,b){const U=b.ut&&UNITS[b.ut],t=Folk.tribes.get(b.ot);return(b.cls==='cavalry'?'riders':U?((U.names&&t&&U.names[t.era||1])||U.name).toLowerCase():b.cls==='ranged'?'bowmen':'villagers')},
  of(bt,k){return bt.blocks.filter(b=>b.s===k&&b.n>0&&b.st!=='rout'&&b.st!=='gone')},
  foes(bt,b){return this.of(bt,b.s==='A'?'D':'A')},
  get(bt,id){return bt.blocks.find(b=>b.id===id)||null},
  gnd(bt,b){return BATTLE_GROUND[this.ground(b.x,b.y,bt.town)]},
  /* width and depth of a block as it stands */
  size(b){const f=BATTLE_FORMS[b.form],w=b.files||1;return[Math.max(.6,(w-1)*f.gap+.6),Math.max(.6,(Math.ceil(b.n/w)-1)*f.deep+.6)]},
  fit(bt,b,k){const f=BATTLE_FORMS[k];b.form=k;const nar=bt.room&&bt.kind!=='town'?Math.max(2,Math.floor((bt.room[0]+bt.room[1]+1)/f.gap)):99;b.files=k==='ring'?Math.max(3,Math.ceil(Math.sqrt(b.n))):Math.min(nar,Math.max(Math.min(f.min,b.n),Math.min(9,Math.round(b.n*f.files))))},
  /* can this body stand so? */
  can(b,S,k){const f=BATTLE_FORMS[k];if(b.fam<f.fam||f.need&&b.arm[f.need]<.6)return false;if(k==='mob'||k==='loose')return true;if(S.era<2||!b.ut)return false;return k==='ring'||k==='deep'?S.era>=3||b.fam>.7:k==='wedge'?b.cls==='cavalry':b.cls!=='ranged'},
  stand(bt,b,S,k){if(b.form===k||!this.can(b,S,k)||b.chT>0)return false;this.fit(bt,b,k);b.chT=2.2-b.fam;b.coh*=.6+.35*b.fam;return true},
  tell(bt,s){bt.turns.push([+bt.t.toFixed(0),s]);if(bt.turns.length>14)bt.turns.splice(6,1)},
  /* ---------- what the leader means to do ---------- */
  power(bt,k){let s=0;for(const b of this.of(bt,k))s+=b.S*(.6+.5*b.mor);return s*Math.sqrt(bt[k].mul)},
  choose(bt,S){const M=this.of(bt,S.k),E=this.foes(bt,{s:S.k}),n=M.reduce((a,b)=>a+b.n,0),en=E.reduce((a,b)=>a+b.n,0),sh=L=>L.reduce((a,b)=>a+(b.cls==='ranged'?b.n:0),0),cav=M.filter(b=>b.cls==='cavalry').reduce((a,b)=>a+b.n,0),ecav=E.filter(b=>b.cls==='cavalry').reduce((a,b)=>a+b.n,0),sky=BATTLE_SKIES[bt.wx],me=this.power(bt,S.k),his=this.power(bt,S.k==='A'?'D':'A')*(1+(Math.random()*2-1)*.35*(1-S.tac)),side=S.k==='A'?1:-1;
    const up=cl((this.height(bt.x+bt.ax*side*4,bt.y+bt.ay*side*4)-this.height(bt.x-bt.ax*side*4,bt.y-bt.ay*side*4))*2,-.4,.4),open=Math.max(...bt.room)>=5,O=[],add=(k,u,why)=>O.push([k,u+(Math.random()-.5)*.25*(1-S.tac),why]);
    if(S.era<=1||S.tac<.3)add('rush',.5+S.cou*.3+(me>his?.1:-.1),S.era<=1?'that is how it was always done':S.ln+' knows no other way');else add('rush',.12+S.cou*.3+(bt.wx==='fog'?.2:0),'courage wins battles');
    add('hold',.3+(S.home?.24:0)+(S.k==='D'&&bt.kind==='field'?.04:0)+up*.7+(his>me?.16:-.12)-(sh(E)/Math.max(1,en)-sh(M)/Math.max(1,n))*.5*(sky.shot||1)+(ecav>cav?.08:0),up>.12?'they stand on the higher ground':S.home?'they have their houses at their back':'the enemy is the stronger, and must come to them');
    if(S.era>=2){add('push',.4+(me>his?.14:-.04)+S.cou*.1,'they are the stronger in the press');
      if(sh(M)>=3&&bt.gr!=='wood')add('shoot',.26+(sh(M)/n-sh(E)/Math.max(1,en))*.6+sh(M)/n*.35*(sky.shot||1)-(1-(sky.shot||1))*.5-(S.k==='D'?0:.05),'their bows reach further than the enemy\'s spears');
      if(S.tac>.34&&open&&M.length>1&&(cav>1||n>en*1.35))add('envelop',.3+S.tac*.4+Math.min(.2,cav/n)+(n>en*1.35?.12:0)-(bt.gr==='wood'?.15:0),cav>1?'their riders can reach the enemy\'s flank':'they are many enough to reach round')}
    if(bt.kind==='breach'){O.length=0;add(S.k==='A'?'rush':'hold',1,S.k==='A'?'the gate is open':'the gate is broken')}
    O.sort((a,b)=>b[1]-a[1]);S.plan=O[0][0];S.why=O[0][2]},
  /* places in the line. Without a leader who knows better, everyone stands in one heap */
  array(bt,S){const M=this.of(bt,S.k),side=S.k==='A'?1:-1,fx=-bt.ax*side,fy=-bt.ay*side,simple=S.era<=1||S.tac<.25||bt.kind==='breach',gap=bt.kind==='breach'?1.2:bt.kind==='town'&&S.k==='D'?2.2:4.1;
    let X=bt.x-fx*gap,Y=bt.y-fy*gap;if(!simple&&S.plan==='hold'&&bt.kind!=='town'){const q=this.better(X,Y,fx,fy,2);X=q[0];Y=q[1]}{const q=this.shore(X,Y,bt.x,bt.y);X=q[0];Y=q[1]}S.x=X;S.y=Y;
    const foot=M.filter(b=>b.cls==='infantry').sort((a,b)=>b.S-a.S),bow=M.filter(b=>b.cls==='ranged'),cav=M.filter(b=>b.cls==='cavalry').sort((a,b)=>b.S-a.S);
    if(!foot.length)foot.push(...(bow.length?bow.splice(0,1):cav.splice(0,1)));foot.forEach(b=>b.role='center');
    if(!simple&&foot.length>1){const L=foot.slice();if(S.tac>.42&&L.length>=3||S.tac>.55&&L.length>=2&&S.plan!=='envelop'){const r=L.splice(L.length>3?1:L.length-1,1)[0];r.role='reserve'}if(L[1])L[1].role='right';if(L[2])L[2].role='left';for(const b of L.slice(3))b.role=S.tac>.4?'reserve':'center'}
    bow.forEach(b=>b.role='bows');cav.forEach((b,i)=>b.role=simple?'center':'horse');
    /* side by side: the middle, then right and left of it, the riders outside, bowmen before or behind, the reserve at the back */
    const row={c:0,r:0,l:0},put=(b,lat,dep)=>{let x=X-fy*lat-fx*dep,y=Y+fx*lat-fy*dep;for(let k=0;k<9&&!this.land(x,y);k++){x+=(X-x)*.25;y+=(Y-y)*.25}b.hx=b.gx=x;b.hy=b.gy=y};
    const C=M.filter(b=>b.role==='center');let half=0;C.forEach((b,i)=>{const w=this.size(b)[0];if(!i){put(b,0,0);half=w/2}else if(simple)put(b,(i%2?1:-1)*(half+w/2+.3),i>1?1.4:.2);else put(b,0,1.5*i)});row.r=row.l=half;
    for(const[k,s]of[['right',1],['left',-1]])for(const b of M.filter(b=>b.role===k)){const w=this.size(b)[0];const q=s>0?'r':'l';put(b,s*(row[q]+w/2+.5),.1);row[q]+=w+.5}
    cav.forEach((b,i)=>{if(simple)return;const s=i%2?(bt.room[0]>=bt.room[1]?-1:1):bt.room[0]>=bt.room[1]?1:-1,q=s>0?'r':'l',w=this.size(b)[0];put(b,s*(row[q]+w/2+1),.8);row[q]+=w+1});
    bow.forEach((b,i)=>{const w=this.size(b)[0];put(b,bow.length>1?(i%2?1:-1)*(w/2+.2):0,S.plan==='hold'||S.plan==='shoot'||S.plan==='push'||S.plan==='envelop'?-1:1.6)});
    M.filter(b=>b.role==='reserve').forEach((b,i)=>put(b,(i%2?2:0),2.6+i*.4));
    for(const b of M){b.fx=fx;b.fy=fy;const e=this.foes(bt,b),shot=e.reduce((a,x)=>a+(x.cls==='ranged'?x.n:0),0)/Math.max(1,e.reduce((a,x)=>a+x.n,0)),ride=e.some(x=>x.cls==='cavalry');
      if(!simple&&b.cls==='infantry'){if(S.plan==='push'&&b.role==='center'&&shot<.3&&this.can(b,S,'deep')&&S.tac>.45)this.fit(bt,b,'deep');else if((shot>.25||S.plan==='hold')&&this.can(b,S,'shieldwall'))this.fit(bt,b,'shieldwall');else if(b.form==='mob'&&this.can(b,S,'line'))this.fit(bt,b,'line')}
      b.coh=this.best(bt,b,S);if(!bt.near){b.x=b.gx;b.y=b.gy}}},
  best(bt,b,S){const f=BATTLE_FORMS[b.form],g=this.gnd(bt,b).coh;return cl((.4+.6*b.fam)*(b.form==='mob'?.6:1)*(g+(1-g)*f.keep*.7)*((BATTLE_SKIES[bt.wx]||{}).coh||1)*(.8+.25*S.tac*S.lt+.1*b.dis),.1,1)},
  /* ---------- one moment of the battle ---------- */
  step(bt,dt){bt.t+=dt;bt.ct=(bt.ct||0)-dt;if(bt.ct<=0){bt.ct=bt.near?.5:0;this.meet(bt);if((bt.sT=(bt.sT||0)-1)<0){bt.sT=16;bt.wx=this.sky(bt.x,bt.y)}}
    for(const S of[bt.A,bt.D]){S.think-=dt;if(S.think<=0){S.think=(1.1+(1-S.tac)*1.4)*(bt.wx==='fog'||bt.wx==='night'||bt.wx==='sand'?1.6:1);this.think(bt,S)}}
    for(const b of bt.blocks){if(b.n<=0||b.st==='gone')continue;b.chT=Math.max(0,b.chT-dt);this.move(bt,b,dt);if(b.st!=='rout')this.strike(bt,b,dt);this.spirit(bt,b,dt)}
    this.ends(bt)},
  /* who touches whom, and from where */
  meet(bt){const A=this.of(bt,'A'),D=this.of(bt,'D');for(const b of A)b.foe=[];for(const b of D)b.foe=[];
    const gap=(b,e)=>{const dx=e.x-b.x,dy=e.y-b.y,s=this.size(b),z=this.size(e),par=Math.abs(b.fx*e.fx+b.fy*e.fy),ew=z[0]*par+z[1]*(1-par),ed=z[1]*par+z[0]*(1-par),l=Math.abs(-dx*b.fy+dy*b.fx),f=Math.abs(dx*b.fx+dy*b.fy);return Math.hypot(Math.max(0,l-s[0]/2-ew/2),Math.max(0,f-s[1]/2-ed/2))};
    for(const b of A)for(const e of D){const g=gap(b,e);if(g<1.15){b.foe.push(e.id);e.foe.push(b.id)}}
    for(const b of A.concat(D)){b.flk=0;if(b.foe.length>1&&b.form!=='ring'){const m=this.get(bt,b.tg)&&b.foe.includes(b.tg)?b.tg:b.foe[0];b.tg=m;for(const id of b.foe){if(id===m)continue;const e=this.get(bt,id),c=this.cos(b,e);b.flk=Math.max(b.flk,c<-.5?2:c<.4?1:0)}if(b.flk&&!b.fl0){b.fl0=1;this.stats.flanks++;const e=this.get(bt,b.foe.find(i=>i!==m)),S=bt[b.s],T=bt[e.s];this.tell(bt,'The '+this.name(bt,e)+' of the '+T.name+' fell on the '+this.name(bt,b)+' of the '+S.name+(b.flk>1?' from behind.':' from the side.'))}}else if(b.foe.length)b.tg=b.foe[0]}
    /* whoever comes in at a run charges, in the moment they touch */for(const b of A.concat(D))if(b.foe.length&&b.went>=1.6){this.clash(bt,b);b.went=0}
    bt.contact=A.some(b=>b.foe.length);if(bt.contact)bt.last=bt.t;if(bt.contact&&bt.phase!=='fight'&&bt.phase!=='chase'){bt.phase='fight';bt.met=bt.t}},
  cos(b,e){const dx=e.x-b.x,dy=e.y-b.y,d=Math.hypot(dx,dy)||1;return(dx*b.fx+dy*b.fy)/d},
  dist(b,e){return Math.hypot(b.x-e.x,b.y-e.y)},
  /* what a blow of a on b is worth, beyond the arms and skill of the men (1 = as two equal crowds in the open) */
  edge(bt,a,b,shot){const S=bt[a.s],T=bt[b.s],f=BATTLE_FORMS[a.form],g=BATTLE_FORMS[b.form],sky=BATTLE_SKIES[bt.wx],G=this.gnd(bt,b),up=(v,c)=>v>1?1+(v-1)*c:v;let m=S.luck/T.luck;
    if(shot)return m*g.shot*(sky.shot||1)*G.shot*(1-.32*b.arm.shield);
    m*=up(f.att,.3+.7*a.coh)/up(g.def,.3+.7*b.coh);m*=(.8+.3*a.coh)/(.9+.15*b.coh);m*=.72+.4*a.mor;if(a.cls==='ranged')m*=.72;
    const c=this.cos(b,a),pin=b.foe.length>1&&b.tg!==a.id||b.st==='rout'||b.st==='back';if(pin&&c<.4&&b.form!=='ring')m*=g.flank*(c<-.5?1.25:1);
    if(a.chg>bt.t)m*=1+(a.cls==='cavalry'?1.15:.26)*f.rush*a.coh*(a.cls==='cavalry'?g.cav*(1-.5*b.arm.spear*b.coh):1);
    if(a.cls==='cavalry')m*=(b.cls==='ranged'||b.form==='loose'||b.form==='mob'?1.2:1.08)*(.72+.28*G.charge)/* a horse is worth little among trees, in a bog or a lane */;if(b.cls==='cavalry'&&a.arm.spear>.5)m*=1+.22*a.coh*(a.form==='ring'?1.5:1);
    return m},
  /* far away only: the blows are counted, not struck */
  strike(bt,b,dt){const T=b.tg&&this.get(bt,b.tg);if(b.ar>0&&!b.foe.length){const e=this.aim(bt,b);if(e){b.shoot=1;if(!bt.near){const m=this.edge(bt,b,e,1)*Math.sqrt(bt[b.s].mul/bt[e.s].mul);e.pool+=dt*.04*b.n*(b.S/b.n)/(.35+.65*e.S/e.n)*m;this.bleed(bt,e,b)}b.ar-=dt/2.1;e.shotAt=bt.t}else b.shoot=0}else b.shoot=0;
    if(bt.near||!b.foe.length||!T||!T.n||T.st==='rout')return;
    const s=this.size(b),front=Math.min(b.n,b.files*(1+.4*b.arm.spear)+(b.n-b.files)*(b.form==='mob'?.4:.24)),h=cl((this.height(b.x,b.y)-this.height(T.x,T.y))*1.6,-.1,.1),tired=(.55+.7*cl(b.en))/1.1;
    const m=this.edge(bt,b,T,0)*Math.sqrt(bt[b.s].mul/bt[T.s].mul)*(1+h*1.6)*Math.min(1,tired);T.pool+=dt*.062*front*Math.pow((b.S/b.n)/(T.S/T.n),.8)*m;this.bleed(bt,T,b)},
  bleed(bt,e,b){while(e.pool>.3&&e.v&&e.v.length){e.pool-=.3;let i=Math.random()*e.v.length|0;if(e.v[i][0]===bt[e.s].lead&&Math.random()>bt[e.s].cou*.8)i=Math.random()*e.v.length|0;const v=e.v[i];v[1]-=.16+Math.random()*.28;if(v[1]<=0||v[1]<v[3]){e.v.splice(i,1);const dead=Math.random()<(v[1]<=0?.72:.2);(bt.out||(bt.out=[])).push([v[0],dead?1:0,e.s]);bt[e.s][dead?'dead':'hurt']++;e.n--;e.S-=v[2];this.loss(bt,e,v[0],!dead)}}},
  /* one of them is down, or out of it */
  loss(bt,b,id,alive){b.n=Math.max(0,b.n);b.mor-=.95/b.n0*(1.12-.5*b.dis);const S=bt[b.s];if(id&&id===S.lead&&S.lt){S.lt=0;this.stats.leaders++;this.tell(bt,S.ln+', who led the '+S.name+(alive?', was carried from the field.':', fell.'));for(const q of this.of(bt,b.s))q.mor-=.2*(1.15-q.dis);/* the next in rank */S.tac*=.7;S.led*=.6}},
  /* the enemy a body of bowmen can reach */
  aim(bt,b){const r=Math.min(5.4,(BATTLE_SKIES[bt.wx].see||9))+this.size(b)[1]*.3;let g=null,gs=9;for(const e of this.foes(bt,b)){const d=this.dist(b,e)-this.size(e)[1]*.3;if(d>r)continue;const s=d*.25+(e.foe.length?1.2:0)+BATTLE_FORMS[e.form].shot*-1;if(s<gs){gs=s;g=e}}return g},
  /* ---------- marching on the field ---------- */
  move(bt,b,dt){const S=bt[b.s],f=BATTLE_FORMS[b.form],G=this.gnd(bt,b),sky=BATTLE_SKIES[bt.wx];const eng=b.foe.length>0&&b.st!=='rout'&&b.st!=='back';
    const T=b.tg&&this.get(bt,b.tg),dx=b.gx-b.x,dy=b.gy-b.y,d=Math.hypot(dx,dy);
    /* the front turns: towards the enemy who holds them, or the way they go; slowly for those in close order */
    let wx=S.k==='A'?-bt.ax:bt.ax,wy=S.k==='A'?-bt.ay:bt.ay;if(T&&T.n&&(eng||this.dist(b,T)<5)){wx=T.x-b.x;wy=T.y-b.y}else if(b.ord!=='hold'&&d>1.5){wx=dx;wy=dy}if(b.st==='rout'||b.st==='back'&&!eng){wx=dx;wy=dy}
    const wl=Math.hypot(wx,wy)||1,a0=Math.atan2(b.fy,b.fx);let da=Math.atan2(wy/wl,wx/wl)-a0;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;const tr=(b.form==='mob'||b.form==='loose'?2.6:1)*(b.foe.length>1?.12:1)*(b.cls==='cavalry'?1.5:1)*dt,a=a0+cl(da,-tr,tr);b.fx=Math.cos(a);b.fy=Math.sin(a);
    const top=this.best(bt,b,S)*(b.run&&b.cls!=='cavalry'?.7:1)*(b.st==='waver'?.6:1)*(eng?.86:1);b.coh+=(top-b.coh)*Math.min(1,dt*(top>b.coh?.16+.2*b.fam:.5));
    const heavy=1+b.arm.mail*.35;let tire=.011;
    if(eng&&b.ord!=='back'){tire=.024;if(b.cls!=='cavalry'||b.chg>bt.t||b.ord!=='wheel'){b.en=Math.max(.03,b.en-dt*tire*heavy*(sky.tire||1)*G.tire);b.went=0;return}}
    if(d>.12){let v=.95*f.spd*b.spd*G.spd*(b.run||b.st==='rout'||b.st==='back'?1.35:1)*(b.en<.2?.75:1)*(b.cls==='cavalry'?1.3:1)*Math.sqrt((WEATHER[bt.wx]||{}).move||1);if(bt.near)v*=cl(1.5-(b.lag||0)*.55,.08,1);const q=Math.min(d,v*dt);let nx=b.x,ny=b.y;/* round what cannot be crossed, keeping to the side once taken */const a1=Math.atan2(dy,dx),s=b.sd||((b.id&1)?1:-1);for(const k of[0,.6*s,1.1*s,1.6*s,-.6*s,-1.1*s,-1.6*s,2.2*s,-2.2*s]){const X=b.x+Math.cos(a1+k)*Math.max(q,.05),Y=b.y+Math.sin(a1+k)*Math.max(q,.05);if(this.land(X+Math.cos(a1+k)*.4,Y+Math.sin(a1+k)*.4)){nx=X;ny=Y;if(k)b.sd=k>0?1:-1;break}}b.x=nx;b.y=ny;tire=b.run?.03:.017;b.went=b.run?b.went+q:0}else b.went=0;
    b.en=Math.max(.03,b.en-dt*tire*heavy*(sky.tire||1)*G.tire)},
  /* ---------- the leader during the fight ---------- */
  go(bt,b,x,y,run,ord){for(let k=0;k<6&&!this.land(x,y);k++){x+=(b.x-x)*.25;y+=(b.y-y)*.25}b.gx=x;b.gy=y;b.run=run?1:0;b.ord=ord||'go'},
  /* close with an enemy; near him, at a run */
  close(bt,b,e){const S=bt[b.s],d=this.dist(b,e),chg=d<(b.cls==='cavalry'?5.5:3.2)&&(b.cls==='cavalry'||S.plan==='rush'||S.cou>.45)&&b.en>.12;b.tg=e.id;this.go(bt,b,e.x,e.y,chg,'go')},
  clash(bt,b){/* the moment of contact: a charge */for(const id of b.foe){const e=this.get(bt,id);if(!e||b.went<1.6||b.chg>bt.t-6)continue;const g=this.gnd(bt,e).charge*(BATTLE_SKIES[bt.wx].charge||1);if(g<.2)continue;b.chg=bt.t+3*g;this.stats.charges++;const f=BATTLE_FORMS[e.form],k=(b.cls==='cavalry'?.2:.05)*g*BATTLE_FORMS[b.form].rush*(.4+.6*b.coh);
      if(b.cls==='cavalry'){const stop=e.arm.spear*e.coh*(f.cav<.9?1:.45);if(stop>.5&&this.cos(e,b)>.4||e.form==='ring'){b.mor-=.16*stop;b.chg=bt.t;e.mor+=.03;this.tell(bt,'The riders of the '+bt[b.s].name+' broke on the spears of the '+bt[e.s].name+'.')}else{e.mor-=k*f.cav*(this.cos(e,b)<.4?1.5:1);this.tell(bt,'The riders of the '+bt[b.s].name+' charged the '+this.name(bt,e)+' of the '+bt[e.s].name+'.')}}else e.mor-=k}},
  think(bt,S){if(bt.over)return;const M=this.of(bt,S.k),E=this.foes(bt,{s:S.k});if(!M.length||!E.length)return;const side=S.k==='A'?1:-1,fx=-bt.ax*side,fy=-bt.ay*side,near=b=>E.reduce((a,e)=>!a||this.dist(b,e)<this.dist(b,a)?e:a,null),O=bt[S.k==='A'?'D':'A'],see=BATTLE_SKIES[bt.wx].see||12;
    /* is the day lost? Then out of it, while there is order enough to do it */
    if(S.plan!=='retreat'){const me=this.power(bt,S.k),his=this.power(bt,O.k),gone=1-M.reduce((a,b)=>a+b.S,0)/Math.max(.01,bt.blocks.filter(b=>b.s===S.k).reduce((a,b)=>a+b.s0,0));
      if(bt.contact&&!S.home&&S.tac>.28&&S.lt&&bt.t>(bt.met||0)+3&&O.plan!=='retreat'&&gone>.16+S.cou*.22&&me<his*(.62-.3*S.cou)){S.plan='retreat';S.why=S.ln+' saw that the day was lost';S.wd=bt.t;this.stats.retreats++;this.tell(bt,S.ln+' ordered the '+S.name+' to fall back.');
        const R=M.slice().sort((a,b)=>(b.cls==='cavalry')-(a.cls==='cavalry')||b.dis*b.S-a.dis*a.S)[0];if(M.length>1)R.role='rear'}}
    if(S.plan==='retreat'){for(const b of M){const e=near(b);if(b.role==='rear'&&bt.t-S.wd<7){if(this.dist(b,e)<4)this.close(bt,b,e);else this.go(bt,b,b.x,b.y,0,'hold');continue}b.st='back';b.foe=b.foe;this.go(bt,b,b.x-fx*9,b.y-fy*9,1,'back')}return}
    /* two who both wait: the one who came for the fight goes first, when patience ends */
    if(!bt.contact&&bt.t>13+(1-S.cou)*9&&S.k==='A'&&(S.plan==='hold'||S.plan==='shoot'&&!M.some(b=>b.ar>1))){S.plan='push';S.why='the enemy would not come'}
    if(!bt.contact&&bt.t>42&&S.k==='D'&&!S.home&&S.plan==='hold'){S.plan='push';S.why='the enemy would not come'}
    /* the first shock is over and both stand apart: again, or home */
    if(bt.met&&bt.t>bt.last+5&&!S.home&&S.plan!=='retreat'){const me=this.power(bt,S.k),his=this.power(bt,O.k);if(S.k==='A'||O.home){if(me<his*(.95-.3*S.cou)){S.plan='retreat';S.why='the first attack had failed';S.wd=bt.t;this.stats.retreats++;this.tell(bt,'The '+S.name+' had not the strength for another attack and fell back.');return}if(bt.t>bt.last+7&&S.plan!=='rush'){S.plan='push';for(const b of M){if(b.role==='bows'&&b.ar<=0||b.role==='reserve')b.role='center'}}}}
    const late=bt.t>8||bt.near&&M.every(b=>b.lag!=null&&b.lag<1.1&&Math.hypot(b.x-b.gx,b.y-b.gy)<1)||!bt.near&&bt.t>2;if(!late&&!bt.contact)return;if(bt.phase==='array')bt.phase='advance';
    const goes=/^(rush|push|envelop)$/.test(S.plan)||S.plan==='shoot'&&(bt.contact||!M.some(b=>b.ar>1)&&O.plan==='hold'),line=M.filter(b=>/^(center|right|left)$/.test(b.role));
    /* how far the line has come: nobody runs ahead of the others */
    const ahead=b=>(b.x-S.x)*fx+(b.y-S.y)*fy,slow=line.length?Math.min(...line.filter(b=>!b.foe.length).map(ahead),99):0;
    for(const b of M){const e=near(b),d=this.dist(b,e);
      /* riders coming: a ring of spears, if they know how */
      if(b.cls==='infantry'&&b.chT<=0){const r=E.find(x=>x.cls==='cavalry'&&this.dist(x,b)<6.5&&(x.tg===b.id||x.ord==='flank'));if(r&&!b.foe.length&&b.form!=='ring'&&S.tac>.3&&b.arm.spear>.6&&this.stand(bt,b,S,'ring')){this.stats.rings++;this.tell(bt,'The '+this.name(bt,b)+' of the '+S.name+' closed into a ring against the riders.')}else if(b.form==='ring'&&!r&&!b.foe.some(i=>(this.get(bt,i)||{}).cls==='cavalry'))this.stand(bt,b,S,this.can(b,S,'shieldwall')&&S.plan==='hold'?'shieldwall':'line')||(b.form==='ring'&&this.fit(bt,b,'mob'))}
      if(b.st==='waver'){const s=this.size(b)[1];this.go(bt,b,b.x-fx*(1+s*.2),b.y-fy*(1+s*.2),0,'hold');if(b.foe.length)b.tg=b.foe[0];continue}
      if(b.role==='bows'){this.bows(bt,S,b,e,d,fx,fy,M,goes);continue}
      if(b.role==='horse'){this.horse(bt,S,b,E,fx,fy);continue}
      if(b.role==='reserve'){const h=M.filter(q=>q!==b&&q.foe.length&&(q.mor<.42||q.flk||q.st==='waver')).sort((x,y)=>x.mor-y.mor)[0];const f=h&&this.get(bt,h.flk?h.foe.find(i=>i!==h.tg)||h.tg:h.tg);if(f){if(b.role==='reserve'){b.role='center';this.stats.reserves++;this.tell(bt,(S.lt?S.ln+' sent':'The '+S.name+' sent')+' the reserve to the '+this.name(bt,h)+'.')}this.close(bt,b,f)}
        else if(bt.contact&&bt.t>(bt.met||0)+(S.plan==='push'?4:6)&&S.plan!=='hold'){b.role='center';this.close(bt,b,e)}else{const c=line[0]||b;this.go(bt,b,c.x-c.fx*2.8,c.y-c.fy*2.8,0,'hold')}if(b.foe.length)b.role='center';continue}
      if(b.foe.length){b.ord='go';continue}
      if(!goes||S.plan==='envelop'&&b.role==='center'&&!bt.contact&&!(bt.t>16)){/* stand; but whoever is near and busy is helped, and whoever comes close is met */
        const h=M.find(q=>q!==b&&q.foe.length&&this.dist(q,b)<5),x=h&&this.get(bt,h.tg);if(x&&(S.plan!=='hold'||S.tac>.35||h.mor<.45))this.close(bt,b,x);else if(d<2.6)this.close(bt,b,e);else this.go(bt,b,b.hx,b.hy,0,'hold');continue}
      if(S.plan==='envelop'&&b.role!=='center'&&S.tac>.34){this.round(bt,b,e,b.role==='right'?1:-1,fx,fy);continue}
      if(S.plan==='rush'||d<3.4||ahead(b)<slow+1.1)this.close(bt,b,e);else this.go(bt,b,b.x,b.y,0,'hold')}},
  /* round the end of the enemy's line, then into his side */
  round(bt,b,e,s,fx,fy){const w=this.size(e)[0]/2+this.size(b)[0]/2+1.3,side=(b.x-e.x)*-fy+(b.y-e.y)*fx,dep=(e.x-b.x)*fx+(e.y-b.y)*fy;if(!s)s=side>=0?1:-1;const R=bt.room[s>0?0:1];if(R<4||bt.t>45){this.close(bt,b,e);return}
    if(dep<1.1||e.foe.length&&Math.abs(side)>w*.75&&dep<2.6){b.ord='flank';this.close(bt,b,e);b.ord='flank';return}
    const x=e.x-fy*s*w+fx*.6,y=e.y+fx*s*w+fy*.6;if(!this.land(x,y)){this.close(bt,b,e);return}b.tg=0;this.go(bt,b,x,y,0,'flank')},
  bows(bt,S,b,e,d,fx,fy,M,goes){const c=M.find(q=>/^(center|right|left)$/.test(q.role)),sz=this.size(e)[1]*.3,r=Math.min(4.7,(BATTLE_SKIES[bt.wx].see||9)*.9);
    if(b.ar<=0){/* nothing left to shoot */if(b.role==='bows'&&(S.plan!=='hold'||bt.met&&bt.t>bt.last+6)&&bt.met&&b.mor>.36){b.role='center';this.close(bt,b,e)}else if(c)this.go(bt,b,c.x-c.fx*1.8,c.y-c.fy*1.8,0,'hold');return}
    if(b.foe.length){if(b.mor>.3&&S.tac>.3&&c&&!c.foe.includes(b.foe[0])&&this.dist(b,c)<5&&e.cls!=='cavalry'&&!b.fell){b.fell=1;b.foe=[];this.go(bt,b,c.x-c.fx*2.4,c.y-c.fy*2.4,1,'back1');b.ord='hold'}return}
    if(d<2.7&&c&&!b.fell){b.fell=1;this.go(bt,b,c.x-c.fx*2,c.y-c.fy*2,1,'hold');return}
    if(b.fell){if(!bt.contact&&bt.t>(bt.last||0)+4&&d>3)b.fell=0;if(c&&this.dist(b,c)>3.2)this.go(bt,b,c.x-c.fx*2,c.y-c.fy*2,0,'hold');else{b.ord='hold';b.gx=b.x;b.gy=b.y}return}
    if(d-sz<=r){b.tg=e.id;b.gx=b.x;b.gy=b.y;b.run=0;b.ord='hold'}else if(S.plan==='hold'||S.plan==='envelop'&&!goes)this.go(bt,b,b.hx,b.hy,0,'hold');else{const k=(d-sz-r+.2)/d;b.tg=e.id;this.go(bt,b,b.x+(e.x-b.x)*k,b.y+(e.y-b.y)*k,0,'go')}},
  /* riders: against the enemy's riders, his bowmen, a body that wavers or is held; not against a wall of spears, unless they are fools */
  horse(bt,S,b,E,fx,fy){if(b.foe.length){const e=this.get(bt,b.tg);/* stuck in a body that stands: out, and again */if(e&&b.chg<bt.t&&b.chg>0&&bt.t-b.chg>5&&e.mor>.45&&b.en>.25&&S.tac>.4&&b.foe.length===1&&!b.whl){b.whl=1;b.foe=[];const l=(b.id&1)?1:-1;this.go(bt,b,b.x-fx*3.4-fy*l*2,b.y-fy*3.4+fx*l*2,1,'wheel');b.whlT=bt.t+4}return}
    if(b.whlT>bt.t)return;b.whl=0;const fool=S.cou>.8&&S.tac<.45;let g=null,gs=-9;for(const e of E){const d=this.dist(b,e),held=e.foe.length?.5:0,wall=e.arm.spear*(e.form==='ring'?1.4:.7)*(e.coh>.4?1:.5)*(held?.35:1),s=(e.cls==='cavalry'?.55:e.cls==='ranged'?.7:.2)+held+(e.st==='waver'?.5:0)-(fool?0:wall)-d*.05;if(s>gs){gs=s;g=e}}
    if(!g)return;const busy=E.some(e=>e.foe.length);if(S.plan==='hold'&&!busy&&gs<.5&&this.dist(b,g)>4){this.go(bt,b,b.hx,b.hy,0,'hold');return}
    if(gs<.1&&!busy&&bt.t<30){this.go(bt,b,b.hx,b.hy,0,'hold');return}
    if(g.cls==='infantry'&&S.tac>.3&&!fool)this.round(bt,b,g,0,fx,fy);else this.close(bt,b,g)},
  /* ---------- heart ---------- */
  spirit(bt,b,dt){const S=bt[b.s];if(b.n<=0){b.st='gone';return}
    if(b.st==='rout'){b.rt+=dt;const L=!bt.near||S.lt,chased=this.foes(bt,b).some(e=>this.dist(e,b)<2.6);
      if(!b.rallied&&S.lt&&b.rt>2.5&&!chased&&b.n>=3&&b.n>b.n0*.4&&this.of(bt,b.s).length&&S.plan!=='retreat'&&Math.random()<dt*.3*(S.led+.3)*(.5+b.dis)){b.rallied=1;b.st='stand';b.mor=.42;b.role='reserve';b.foe=[];this.stats.rallies++;this.tell(bt,S.ln+' rallied the '+this.name(bt,b)+' of the '+S.name+'.');return}
      if(b.rt>7||!this.of(bt,b.s).length){b.st='gone';this.scatter(bt,b)}return}
    let m=0;if(b.foe.length){const F=b.foe.map(i=>this.get(bt,i)).filter(e=>e&&e.n);let his=0;for(const e of F)his+=e.S*Math.sqrt(bt[e.s].mul)/Math.max(1,e.foe.length)*(BATTLE_FORMS[e.form].push||1);const r=his/Math.max(.05,b.S*Math.sqrt(S.mul));m-=cl((r-1)*.011,-.012,.04);if(b.flk)m-=b.flk>1?.055:.03}
    else m+=cl((b.base-b.mor)*.05,-.01,.02);
    if(bt.t-(b.shotAt||-9)<2&&!b.shoot&&!b.foe.length)m-=.006*BATTLE_FORMS[b.form].shot;if(b.en<.15)m-=.006;const l=S.lt&&S.lb&&this.get(bt,S.lb);if(l&&(l===b||this.dist(l,b)<4.5))m+=.007*S.led;b.mor=cl(b.mor+m*dt,0,1);
    const lim=.2+.1*(1-b.dis);if(b.mor<lim){this.break(bt,b);return}if(b.mor<lim+.12&&b.foe.length){if(b.st!=='waver'&&b.st!=='back')b.st='waver'}else if(b.st==='waver'&&(b.mor>lim+.17||!b.foe.length&&bt.t-(b.shotAt||-9)>3&&b.mor>lim+.05))b.st='stand'},
  break(bt,b){const S=bt[b.s],O=bt[b.s==='A'?'D':'A'],k=b.s==='A'?1:-1;b.st='rout';b.rt=0;b.foe=[];b.tg=0;b.run=1;b.ord='rout';this.go(bt,b,b.x+bt.ax*k*11,b.y+bt.ay*k*11,1,'rout');this.stats.routs++;this.tell(bt,'The '+this.name(bt,b)+' of the '+S.name+' broke and ran.');
    for(const q of bt.blocks)if(q.n>0&&q.st!=='rout'&&q.st!=='gone'){if(q.s===b.s){if(this.dist(q,b)<9)q.mor-=.13*(1.15-q.dis)*Math.min(1,b.n0/Math.max(3,q.n0))}else q.mor=Math.min(1,q.mor+.05)}
    for(const q of bt.blocks)q.foe=q.foe.filter(i=>i!==b.id)},
  scatter(bt,b){bt[b.s].ran+=b.n;if(bt.near)for(const id of b.ids){const p=Folk.byId.get(id);if(p&&!p.dead&&p.war&&p.war.bk===b.id)p.war.stage='flee'}},
  ends(bt){if(bt.over)return;const a=this.of(bt,'A'),d=this.of(bt,'D');const run=k=>bt.blocks.some(b=>b.s===k&&b.st==='rout'&&b.n>0);
    if(bt.phase==='chase'){if((bt.chT-=0)<bt.t)this.close_(bt,bt.won,'rout');return}
    for(const[k,M,E]of[['A',a,d],['D',d,a]]){const S=bt[k],o=k==='A'?'D':'A';
      if(!M.length){if(!E.length){this.close_(bt,'D','rout');return}/* the hunt */for(const b of bt.blocks)if(b.s===k&&b.st==='rout'){b.st='gone';this.scatter(bt,b)}bt.won=o;if(bt.near&&S.ran>0){bt.phase='chase';bt.chT=bt.t+(E.some(b=>b.cls==='cavalry')?6:3.5);for(const b of E){b.foe=[];b.ord=b.cls==='infantry'&&b.form!=='mob'?'hold':'chase';b.gx=b.x;b.gy=b.y}}else this.close_(bt,o,'rout');return}
      if(S.plan==='retreat'){const far=!M.some(b=>b.foe.length)&&Math.min(...M.map(b=>Math.min(...E.map(e=>this.dist(b,e)))))>6.5;if(far||bt.t-S.wd>15){this.close_(bt,o,'retreat');return}}}
    if(bt.t>95){const A=this.power(bt,'A'),D=this.power(bt,'D');this.tell(bt,'Both were too tired to go on, and they parted.');this.close_(bt,A>D*1.1?'A':'D','parted')}},
  /* ---------- the end ---------- */
  close_(bt,win,how){bt.over={win,how};bt.dur=bt.t;bt.phase='over'},
  /* what is remembered of it */
  record(bt){if(bt.rec)return bt.rec;const s=S=>({t:S.t,name:S.name,n:S.n0,dead:S.dead,hurt:S.hurt,ran:S.ran,taken:S.taken||0,plan:S.plan0||S.plan,end:S.plan,why:S.why0||S.why,lead:S.ln,lid:S.lead,fell:S.lt?0:1,arr:bt.blocks.filter(b=>b.s===S.k).map(b=>[b.ut?this.name(bt,b):b.cls==='ranged'?'bowmen':'villagers',b.n0,b.form,b.role])}),R={id:bt.id,at:bt.at,kind:bt.kind,where:bt.where,x:+bt.x.toFixed(1),y:+bt.y.toFixed(1),wx:bt.wx,gr:bt.gr,near:bt.near,dur:+bt.t.toFixed(0),win:bt.over.win,how:bt.over.how,A:s(bt.A),D:s(bt.D),turns:bt.turns.slice()};
    bt.rec=R;this.past.push(R);if(this.past.length>60)this.past.shift();return R},
  /* the turn of the day in one sentence, for the news */
  story(bt){const T=bt.turns.map(t=>t[1]),k=T.filter(s=>/from behind|from the side|broke on the spears|rallied|fell\.$|carried from|ring/.test(s));const sky=BATTLE_SKIES[bt.wx].why;return(k[0]||'')+(sky&&Math.random()<.6?(k[0]?' ':'')+sky[0].toUpperCase()+sky.slice(1)+'.':'')},
  /* wounds that do not heal in a day; the winners bind theirs on the field, those left behind bleed on */
  wounds(L,won){for(const p of L){if(!p||p.dead||p.hp>.62)continue;this.stats.hurt++;if(Math.random()<.55)p.limp=Math.max(p.limp||0,W.time+DAY*(.6+Math.random()*1.8));if(won)p.bleed=Math.min(p.bleed||0,.02)}},
  /* those who could not run are taken, if the winners keep people; else they lose their arms and go home */
  prisoners(bt,win,lose,L){const C=L.filter(p=>p&&!p.dead&&!p.trip&&!p.ship&&p.tribe===lose.id&&p.id!==lose.chief&&p.hp<.5).slice(0,Math.ceil(L.length*.2));let n=0;for(const p of C){if(Math.random()>.5)continue;if(Captives.allowed(win)&&n<3&&Way.joined(p.x,p.y,win.camp.x,win.camp.y)){p.war=null;p.run=0;if(p.sol)Military.unmount(p);Folk.done(p);p.state='idle';Journey.start(p,lose,'settle',win.camp.x,win.camp.y,{to:win.id,fam:[p.id],captive:1,max:YEAR});p.capt=win.id;Captives.stats.taken++;this.stats.taken++;n++;Folk.note(p,'Was taken on the battlefield by the '+win.name)}
      else if(p.sol){for(const k of['sword','mail','shield','spear','plate'])if(p.sol.gear[k]!=null){const M=Military.of(win);(M.stock[k]||(M.stock[k]=[])).push(p.sol.gear[k]*.95);delete p.sol.gear[k];Folk.note(p,'Laid down arms before the '+win.name+' and was let go');break}}}
    bt[bt.over.win==='A'?'D':'A'].taken=n;if(n)Folk.event2(win,lose,'The '+win.name+' led '+n+(n===1?' prisoner':' prisoners')+' from the field.','war');return n},
  /* ---------- out of the god's sight ---------- */
  /* the whole battle at once. A, D: {t,F,lead,mul}; returns {win,dead:[[person,side]],bt} */
  afar(o){const mid=o.at||[o.D.t.camp.x,o.D.t.camp.y];let ax=o.from?o.from[0]-mid[0]:1,ay=o.from?o.from[1]-mid[1]:0,l=Math.hypot(ax,ay);if(l<.5){ax=1;ay=0;l=1}ax/=l;ay/=l;
    let x=mid[0]+(o.kind==='town'?ax*4:0),y=mid[1]+(o.kind==='town'?ay*4:0);{const q=this.shore(x,y,mid[0],mid[1]);x=q[0];y=q[1]}
    const bt=this.open({kind:o.kind,near:0,w:o.w,A:o.A,D:o.D,x,y,ax,ay,town:o.kind==='town'?[o.D.t.camp.x,o.D.t.camp.y]:null,where:o.where});bt.A.plan0=bt.A.plan;bt.A.why0=bt.A.why;bt.D.plan0=bt.D.plan;bt.D.why0=bt.D.why;
    for(let i=0;i<420&&!bt.over;i++)this.step(bt,.5);if(!bt.over)this.close_(bt,'D','parted');
    const won=bt.over.win,lost=won==='A'?'D':'A',W1=bt[won],L1=bt[lost];
    /* those who run are hunted: worst by riders in the open, least in woods, fog and night */
    const h=this.of(bt,won),cav=h.filter(b=>b.cls==='cavalry').reduce((a,b)=>a+b.n,0),R=bt.blocks.filter(b=>b.s===lost&&b.st!=='stand').flatMap(b=>b.v),cover=bt.gr==='wood'?.5:BATTLE_SKIES[bt.wx].see?.6:1,pk=(bt.over.how==='retreat'?.02:bt.over.how==='rout'?.055:0)*cover+(bt.over.how==='rout'?Math.min(.14,cav/Math.max(3,R.length)*.16)*cover:0);
    if(won==='A'||bt.kind==='field'||cav)for(const v of R)if(Math.random()<pk){(bt.out||(bt.out=[])).push([v[0],1,lost]);L1.dead++}
    const dead=[],hurt=[];for(const[id,d,s]of bt.out||[]){const p=Folk.byId.get(id);if(!p||p.dead)continue;if(d)dead.push([p,s]);else{p.hp=Math.min(p.hp,.28+Math.random()*.28);hurt.push(p)}}
    for(const b of bt.blocks)for(const v of b.v){const p=Folk.byId.get(v[0]);if(p&&!p.dead){p.hp=Math.min(p.hp,Math.max(.3,v[1]));p.energy=Math.min(p.energy,Math.max(.08,b.en));p.war&&(p.war.bk=0)}}
    this.wounds(hurt.filter(p=>p.tribe===W1.t),1);this.wounds(hurt.filter(p=>p.tribe!==W1.t),0);bt.hurtL=null;this.record(bt);return{win:won==='A',how:bt.over.how,dead,hurt,bt}},
  /* the attack on a town, for War.reckon. sa, sd: what the two sides are worth with walls, passes, bread and far friends */
  reckoned(w,att,def,F,D,sa,sd,lead){const B=w.battle&&w.battle.cmd?w.battle:null,q=this.afar({kind:'town',w,from:[att.camp.x,att.camp.y],where:'at '+def.camp.name,A:{t:att,F,lead,mul:sa/Math.max(.01,this.sum(F)*(w.led||1))},D:{t:def,F:D,lead:(L=>L&&D.includes(L)?L:null)(Folk.byId.get(def.mil&&def.mil.lead)),mul:sd/Math.max(.01,this.sum(D)*1.25)/* the quarter a side at home was worth in the throw of the dice is fought out now: their heart, their ground, their houses */}});q.after=()=>this.tale(q.bt,att,def);return q},
  tale(bt,a,d){const s=this.story(bt);if(s){War.ev(a,s);War.ev(d,s)}},
  told(bt,A,own,win,F,D){if(bt.near&&!bt.rec){if(!bt.over)this.close_(bt,win?'A':'D','parted');this.finish(A)}},
  taken(bt,own,a,win,F,D){this.tale(bt,a,own);if(bt.over.how==='rout')this.prisoners(bt,win?a:own,win?own:a,win?D:F)},
  /* ---------- in the god's sight ---------- */
  /* two bands in the fight of war.js become a battle */
  begin(B){const att=Folk.tribes.get(B.att),def=Folk.tribes.get(B.field?B.field.by:B.def),g=ids=>[...ids].map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B&&p.war.stage!=='flee'),F=g(B.F).filter(p=>p.war.side==='att'),D=g(B.D).filter(p=>p.war.side==='def');if(!att||!def||F.length<2||D.length<2||F.length+D.length<6){B.nobt=1;return}
    const m=L=>[L.reduce((a,p)=>a+p.x,0)/L.length,L.reduce((a,p)=>a+p.y,0)/L.length],a=m(F),kind=B.field?(B.field.b2||B.field.D.length>5?'field':'pass'):B.breach?'breach':'town',C=def.camp;let d=kind==='field'||kind==='pass'?m(D):[C.x,C.y],ax=a[0]-d[0],ay=a[1]-d[1],l=Math.hypot(ax,ay);if(l<.6){ax=1;ay=0;l=1}ax/=l;ay/=l;
    let x,y;if(kind==='breach'){const G=B.open||def.fort&&Fort.gate(def);x=G?G.ix:a[0]-ax;y=G?G.iy:a[1]-ay;if(G){ax=G.ox-G.ix;ay=G.oy-G.iy;const q=Math.hypot(ax,ay)||1;ax/=q;ay/=q}}else if(kind==='town'){const r=Math.min(4.6,l*.5);x=C.x+ax*r;y=C.y+ay*r}else{x=(a[0]+d[0])/2;y=(a[1]+d[1])/2}
    if(!Folk.ok(x,y)){x=a[0];y=a[1]}
    const bL=Folk.byId.get(B.lead),keep=B.keep,dl=keep&&Folk.byId.get(keep.lead)||Folk.byId.get(def.mil&&def.mil.lead);
    B.bt=this.open({kind,near:1,w:B.w,A:{t:att,F,lead:bL},D:{t:def,F:D,lead:dl&&D.includes(dl)?dl:null},x,y,ax,ay,town:kind==='town'||kind==='breach'?[C.x,C.y]:null,where:B.where||(kind==='town'||kind==='breach'?'at '+C.name:'')});const bt=B.bt;bt.d0=[B.dead.att,B.dead.def];if(!B.field)B.start=W.time;/* the patience of a war band is counted from the battle on, not from the day they left home */bt.A.plan0=bt.A.plan;bt.A.why0=bt.A.why;bt.D.plan0=bt.D.plan;bt.D.why0=bt.D.why;
    for(const p of F.concat(D)){Folk.done(p);if(p.sol&&p.sol.gear.horse&&kind!=='breach')Military.mount(p)}if(B.cmd&&B.log)Command.log(B,'drew up for battle, to '+BATTLE_PLANS[bt.A.plan].name)},
  /* the men of each block as they are now: who fell, who left, where they stand; newcomers form a body of their own */
  count(B,bt){const seen=new Set();for(const b of bt.blocks){if(b.st==='gone')continue;const L=[],d=[];for(const id of b.ids){const p=Folk.byId.get(id);if(p&&!p.dead&&p.war&&p.war.B===B&&p.war.bk===b.id&&(p.war.stage!=='flee')){L.push(p);seen.add(id)}else d.push([id,p&&!p.dead])}
      for(const[id,alive]of d){bt[b.s][alive?'hurt':'dead']++;b.n--;this.loss(bt,b,id,alive)}
      if(d.length){(b.out||(b.out=[])).push(...d.map(q=>q[0]));b.ids=L.map(p=>p.id);if(b.files>b.n)b.files=Math.max(1,b.n)}b.n=L.length;if(!b.n){b.st='gone';continue}b.S=this.sum(L);
      const C=this.slots(b);let ox=0,oy=0,lag=0,en=0,used=0;L.forEach((p,i)=>{const q=C[i];p.war.sx=q[0];p.war.sy=q[1];ox+=p.x-q[0];oy+=p.y-q[1];lag+=Math.hypot(p.x-q[0],p.y-q[1]);en+=p.energy});b.lag=lag/b.n;b.en=en/b.n;if(b.foe.length||b.lag>3){const k=b.foe.length?.3:.12;b.x+=ox/b.n*k;b.y+=oy/b.n*k;if(!this.land(b.x,b.y)){b.x-=ox/b.n*k;b.y-=oy/b.n*k}}}
    for(const[S,ids,sd]of[[bt.A,B.F,'att'],[bt.D,B.D,'def']]){const N=[];for(const id of ids){const p=Folk.byId.get(id);if(p&&!p.dead&&p.war&&p.war.B===B&&p.war.side===sd&&p.war.stage!=='flee'&&!seen.has(id)&&!(p.war.bk&&this.get(bt,p.war.bk)&&this.get(bt,p.war.bk).st!=='gone'))N.push(p)}
      if(N.length>=2||N.length&&bt.t>3){const n0=bt.blocks.length;this.blocks(bt,S,N);S.n0+=N.length;S.help+=N.length;for(const b of bt.blocks.slice(n0)){b.hx=b.gx=b.x;b.hy=b.gy=b.y;b.coh=.3}if(N.length>=3)this.tell(bt,N.length+' more came to the help of the '+S.name+'.')}}},
  slots(b){const f=BATTLE_FORMS[b.form],o=[],n=b.n;if(b.form==='ring'){const r=Math.max(.5,n*.48/6.283);for(let i=0;i<n;i++){const a=i/n*6.283;o.push([b.x+Math.cos(a)*r,b.y+Math.sin(a)*r])}return o}
    const w=Math.max(1,b.files),rows=Math.ceil(n/w),loose=b.form==='mob'||b.form==='loose'?.34:.05+.16*(1-b.coh);if(b.form==='wedge'){let i=0;for(let r=0;i<n;r++){const k=Math.min(n-i,r+1+(r>0?1:0));for(let c=0;c<k;c++,i++){const l=(c-(k-1)/2)*f.gap,d=(r-rows/3)*f.deep;o.push([b.x-b.fy*l-b.fx*d,b.y+b.fx*l-b.fy*d])}}return o}
    for(let i=0;i<n;i++){const r=i/w|0,k=r===rows-1?n-r*w:w,h=((b.ids[i]*7919)%97)/97-.5,h2=((b.ids[i]*104729)%89)/89-.5,l=((i%w)-(k-1)/2)*f.gap+h*loose*1.6,d=(r-(rows-1)/2)*f.deep+h2*loose*1.6;o.push([b.x-b.fy*l-b.fx*d,b.y+b.fx*l-b.fy*d])}return o},
  /* one person in the battle: keeps their place, strikes whoever is in reach */
  soldier(base,p,B,own,enemy,dt){const bt=B.bt,w=p.war,b=w.bk&&this.get(bt,w.bk);if(!b||b.st==='gone')return base([]);
    if(p.hp<Military.nerve(p))return base([]);p.hunger=Math.min(p.hunger,.6);p.thirst=Math.min(p.thirst,.6);
    const T0=W.time;if(b.st==='rout'||b.st==='back'&&!b.foe.length){const x=b.gx+((p.id*13)%7-3)*.4,y=b.gy+((p.id*29)%7-3)*.4;this.walk(p,Folk.ok(x,y)?x:b.gx,Folk.ok(x,y)?y:b.gy,1);w.tg=0;return}
    const chase=b.ord==='chase',ride=b.cls==='cavalry',shot=b.ar>0&&b.shoot&&!b.foe.length&&this.bow(p);w.dry=b.ar<=0||b.foe.length&&!chase?1:0;
    const r=chase?8:shot?5.4:b.foe.length?ride?3.2:2.5:1.5;let g=w.tg&&w.gT>T0&&Folk.byId.get(w.tg);
    if(!g||g.dead||!g.war||Math.hypot(g.x-p.x,g.y-p.y)>r){g=null;let bd=r*r;const I=chase?bt.blocks.filter(e=>e.s!==b.s).map(e=>e.id):shot?[b.tg]:b.foe.length?b.foe:bt.blocks.filter(e=>e.s!==b.s&&e.st!=='gone').map(e=>e.id);for(const id of I){const e=this.get(bt,id);if(!e)continue;const L=chase||e.st!=='gone'?e.ids:[];for(const i of L){const q=Folk.byId.get(i);if(!q||q.dead||!q.war||q.war.B!==B)continue;const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bd){bd=d;g=q}}}w.gT=T0+.8+Math.random()*.5}
    if(g&&(shot||chase||b.form!=='ring'||Math.hypot(g.x-p.x,g.y-p.y)<1.4)&&!(b.ord==='wheel')){w.tg=g.id;const m=w.stage;base([g]);return}
    w.tg=0;/* a man at the back of a body that fights closes up to the front */
    let x=w.sx,y=w.sy;if(x==null)return;if(b.foe.length&&b.form!=='ring'){const e=this.get(bt,b.tg);if(e){const d=Math.hypot(e.x-p.x,e.y-p.y)||1;if(d>1.6&&Math.hypot(p.x-x,p.y-y)<1.8){x+=(e.x-p.x)/d*.8;y+=(e.y-p.y)/d*.8}}}
    if(!Folk.ok(x,y)){x=b.x;y=b.y}const d=Math.hypot(x-p.x,y-p.y);if(d<.32){p.tx=p.x;p.ty=p.y;p.run=0;if(p.state!=='fight')Folk.set(p,'fight',p.x,p.y);if((p.id+(T0|0))%3===0)p.face=b.fx-b.fy<0?1:-1;return}
    this.walk(p,x,y,b.run||d>1.8&&b.chT<=0?1:0)},
  walk(p,x,y,run){const d=Math.hypot(p.tx-x,p.ty-y);if(p.state!=='fight'||d>4||p.blk>1&&d>.4)Folk.set(p,'fight',x,y,run);else if(d>.25){p.tx=x;p.ty=y;p.path=null;p.xw=null}p.run=run},
  /* a blow in this battle: the odds and the force of it (Military.blow asks) */
  blow(p,q,shot,r){const B=p.war&&p.war.B,bt=B&&B.bt;if(!bt||!q.war||q.war.B!==B)return r;const a=this.get(bt,p.war.bk),b=this.get(bt,q.war.bk);if(!a||!b)return r;if(q.war.stage==='flee'||b.st==='rout'){r[0]+=.2;r[1]*=1.15;return r}const m=cl(this.edge(bt,a,b,shot),.35,2.6);r[0]+=(m-1)*.16;r[1]*=Math.sqrt(m);return r},
  /* a battle in sight, dt seconds later. true: it was dealt with here */
  run(B,dt){const bt=B.bt;if(bt.over)return false;bt.cn=(bt.cn||0)-dt;if(bt.cn<=0){bt.cn=.5;this.count(B,bt)}
    /* breath: running and standing cost everyone something already (people.js); heat, mud, mail and the press come on top */
    const E0=bt.blocks.map(b=>b.en);this.step(bt,dt);bt.blocks.forEach((b,i)=>{const d=E0[i]-b.en;if(d>0&&d<.2)for(const id of b.ids){const p=Folk.byId.get(id);if(p&&!p.dead)p.energy=Math.max(.04,p.energy-d*.4)}});
    B.x=bt.x;B.y=bt.y;
    if(bt.phase==='chase'){for(const id of[...B.F,...B.D]){const p=Folk.byId.get(id);if(!p||p.dead||!p.war||p.war.B!==B)continue;const own=Folk.tribes.get(p.tribe),en=Folk.tribes.get(p.war.side==='att'?B.def:B.att);if(own&&en)War.fighter(p,B,[],own,en,dt)}return true}return false},
  /* it is over: wounds, what is remembered, and the way out for a side that left in good order */
  finish(B){const bt=B.bt;if(!bt||!bt.over||bt.rec)return;
    for(const k of['A','D']){const S=bt[k];/* the books of the war know everyone who died, those too who were cut down as they ran */const I=[...new Set(bt.blocks.filter(b=>b.s===k).flatMap(b=>b.ids.concat(b.out||[])))],L=I.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead),q=k==='A'?'att':'def',d0=bt.d0?bt.d0[k==='A'?0:1]:0;/* and those who bled to death on the field */B.dead[q]=Math.max(B.dead[q],d0+I.length-L.length);S.dead=B.dead[q]-d0;S.hurt=L.filter(p=>p.hp<=.62).length;this.wounds(L.filter(p=>p.hp<=.62),bt.over.win===k)}this.record(bt)},
};
DV.on('worldReset',()=>Battle.reset());
/* ---------- where it meets the war ---------- */
{const F0=War.fight;War.fight=function(B,dt){
   if(B.phase==='fight'&&B.rally&&!B.nobt){if(!B.bt)Battle.begin(B);
     if(B.bt&&!B.bt.over&&Battle.run(B,dt))return;
     if(B.bt&&B.bt.over){Battle.finish(B);
       /* the attackers left a town in good order */
       if(!B.field&&!B.left&&B.bt.over.win==='D'){B.left=1;const n=B.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B&&p.war.stage!=='flee').length;if(n){this.finish(B,false,'withdrew');return}}}}
   else if(B.phase==='siege')B.breach=1;
   return F0.call(this,B,dt)};
 /* a battle that ends in the old way (all of one side gone, the town given up) is remembered too */
 const E0=War.finish;War.finish=function(B,win){const bt=B.bt;if(bt&&!bt.rec){if(!bt.over)Battle.close_(bt,win?'A':'D','parted');Battle.finish(B)}return E0.apply(this,arguments)};
 const G0=War.fighter;War.fighter=function(p,B,foes,own,enemy,dt){if(!B.bt||B.bt.rec||p.war.stage==='flee')return G0.apply(this,arguments);return Battle.soldier(L=>G0.call(this,p,B,L,own,enemy,dt),p,B,own,enemy,dt)};
 const K0=Military.blow;Military.blow=function(p,q,shot){return Battle.blow(p,q,shot,K0.apply(this,arguments))};
 const S0=Military.shoots;Military.shoots=function(p){return p.war&&p.war.dry?false:S0.apply(this,arguments)};
}
