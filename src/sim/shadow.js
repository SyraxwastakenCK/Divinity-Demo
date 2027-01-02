/* ---- src/sim/shadow.js ---- */
'use strict';
/* ===== The craft of the ninja: not being seen, and getting in =====
   What eastwar.js began (a few who go by night for whoever pays) is carried on here; switched off (Shadow.off) everything is as it was there.
   Being seen     no longer one throw of the dice: whoever is awake near by looks, and doubt grows (J.sus, 0..1) with their eyes, the distance, the way they face, the moon, lamps and fires, and the pace of the one
                  who creeps; rain, trees, a roof, water, other clothes and the learned craft (p.nin.cr, 0..1) take from it. At half the one in black stands still, or throws a pebble so that the guard looks elsewhere;
                  when nobody looks the doubt fades. At one there is the cry in the night. Dogs bark, unless there is a piece of dried fish for them. Is the night over before they are in, they wait for the next.
   Other clothes  by day, near a town, nobody wears black: a pedlar, a monk, a sailor, a carrier (J.dis). In them they look at the house by day first (J.sc): where the guards stand, which board creaks.
   Getting in     over the wall and the roof (J.rf) into houses, mansions and palaces; through the water to a ship in the harbour (J.sw); aboard among the cargo of a ship that sails (J.stage 'aboard');
                  beside a caravan as one of its carriers (J.stage 'join').
   Ways to kill   J.way: blade, poison (in the kitchen at night; the cup is drunk in the morning, when they are long gone: Shadow.cups), dart (from the dark, into the open), fall (at the foot of the stairs; nobody
                  speaks of murder). What becomes of it is decided by the scheme (Intrigue.strike), as before.
   New jobs       k: steal (the chest of a ruler), spy (a night under the roof: how strong they are, and what they plan), ship (fire or a bored plank at the moorings), stow (the cargo of a merchantman),
                  van (the packs of a caravan). Loot and knowledge are real: they leave one people and come to the other when the one who carries them comes home.
   And after      a people that was robbed or woken is watchful (t.wary), more eyes see more; a palace that was entered gets a floor that sings under every foot (b.nf).
   Stored: p.nin.cr, what stands in the job, t.wary, b.nf, Shadow.cups and the stats. */
const Shadow={off:0,acc:0,L:[],deaf:new Map(),look:new Map(),cups:[],stats:{steal:0,spy:0,ship:0,stow:0,van:0,poison:0,dart:0,fall:0,hold:0,peb:0,scout:0,climb:0,swim:0,aboard:0,found:0,floor:0,sung:0},
  CLOTHES:{town:['a pedlar','a begging monk','a seller of tea','a gardener'],sea:['a sailor','a fisher'],road:['a carrier','a pilgrim']},
  reset(){this.acc=0;this.L=[];this.deaf=new Map();this.look=new Map();this.cups=[];for(const k in this.stats)this.stats[k]=0},
  rank(p){const c=p.nin.cr||0;return c<.18?'still learning':c<.42?'a sure foot':c<.7?'never seen by anyone who told of it':'a name that is only whispered'},
  learn(p,v){const N=p.nin;N.cr=Math.min(1,(N.cr||0)+v*(1-(N.cr||0)*.6))},
  /* how well they hide, 0..1 */
  skill(p){return Math.min(1,.12+(p.trait.tact||.5)*.38+(p.nin.cr||0)*.5)},
  moon(){return typeof Atmos!=='undefined'?Atmos.moon():.5},
  /* how much light falls on a place: 1 full day */
  light(x,y){const h=hourAt(),n=h<5||h>20.5?1:h<6.5?(6.5-h)/1.5:h>19?(h-19)/1.5:0,i=(y|0)*W.N+(x|0),w=Env.weatherAt(i);let v=1-n+n*(.34+.3*this.moon());v*=w===WEATHER.storm?.5:w===WEATHER.rain?.68:w===WEATHER.snow?.8:1;if(n>.4)for(const t of Folk.tribes.values())if(!t.gone&&Math.abs(t.camp.x-x)<5&&Math.abs(t.camp.y-y)<5)v+=.22*n;return v},
  cover(x,y){const V=W.veg;if(!V||!V.cell)return 1;const c=V.cell.get?V.cell.get((y|0)*W.N+(x|0)):V.cell[(y|0)*W.N+(x|0)];return c&&(c.length||c>0)?.7:1},
  /* who looks, and how much of it comes to them: [the sum, the nearest who looks] */
  eyes(p,J,half){const o=Folk.tribes.get(J.to);if(!o)return[0,null];const R=6.5,lt=J.lt!=null&&W.time-J.ltT<2?J.lt:(J.ltT=W.time,J.lt=this.light(p.x,p.y)*(J.rf?J.rf.hid?.1:.5:J.sw?.45:this.cover(p.x,p.y))),sk=this.skill(p);let s=0,near=null,nd=99;
    Folk.near(p,R,q=>{if(q===p||q.dead||q.tribe!==J.to||q.age<10||q.state==='sleep'||q.inside||q.aboard||q.hp<.3||q.id===J.q&&J.stage==='act')return;const z=this.deaf.get(q.id);if(z>W.time)return;const d=Math.hypot(q.x-p.x,q.y-p.y),e=EastWar.eye(q)*(o.wary>W.time?1.5:1),u=(p.x-p.y)-(q.x-q.y),look=Math.abs(u)<.5?1:Math.sign(u)===(q.face||1)?1.25:.5;s+=e*look*Math.pow(1-d/R,1.3);if(d<nd){nd=d;near=q}});
    const pace=p.moving?p.run?1.25:1:.3;return[s*lt*pace*(1.3-1.08*sk)*(J.dis?.22:1)*(J.sc===2?.78:1)*6.5,near,nd]},
  /* somebody awake with a bark */
  dog(p,J){if(J.dog||J.dis)return;let a=null;Eco.near(p,4.5,b=>{if(!a&&b.spId==='dog'&&b.owner===J.to&&!b.dead)a=b});if(!a)return;J.dog=1;if(Math.random()<.45+this.skill(p)*.5){a.face=(p.x-p.y)>(a.x-a.y)?1:-1;return}J.dog=2;J.sus=Math.min(1,(J.sus||0)+.4)},
  /* ---------- which way it is to be done ---------- */
  house(q){const b=q.home&&Settle.byId.get(q.home);return b&&b.done&&!b.gone&&!b.abandoned?b:null},
  grand(b){return!!b&&(Royals.pal(b)||b.kind==='noble_house'||/tower|keep|hall|storey|tall/.test(b.kind))},
  way(p,J){const q=Folk.byId.get(J.q),s=Intrigue.list.find(x=>x.id===J.s);if(!q)return'blade';const b=this.house(q),c=p.nin.cr||0,o=[['blade',1.1],['poison',b?.35+c*.6+(Royals.is(q)?.35:0):0],['dart',.35+c*.3],['fall',this.grand(b)&&c>.3&&s&&s.why!=='seat'?c*.9:0]];return(Doings.weigh(o.filter(x=>x[1]>0),x=>x[1])||['blade'])[0]},
  /* a job of the new kinds for t against o, or nothing: then it is a death or a fire, as before */
  pick(t,o,war){if(Math.random()<.42)return null;const O=[],b=Royals.palace(o)||this.house(Folk.byId.get(o.chief)||{});if(b&&(o.treasury||0)>2.5)O.push([{k:'steal',b:b.id},.9+Math.min(1.2,(o.treasury||0)*.06)]);
    const X=typeof Exped!=='undefined'?Exped.X(t).intel[o.id]:null;if(b&&!(X&&W.time-X.at<YEAR*1.5))O.push([{k:'spy',b:b.id},war?.6:1]);
    const S=Sea.of(o).filter(s=>!s.dead&&/^(moored|board)$/.test(s.st)&&!(s.fire>0)&&s.hp>.4&&this.reach(s));if(S.length){const w=S.filter(s=>Sea.K(s).use==='war'),m=S.filter(s=>Sea.K(s).use!=='war'&&Sea.K(s).hold>=9),f=Doings.pick(w.length&&(war||Math.random()<.5)?w:S);if(war||Math.random()<.5)O.push([{k:'ship',sh:f.id,a:Math.random()<.6?'fire':'bore'},war?1.3:.55]);if(m.length&&o.knows.sailing)O.push([{k:'stow',sh:Doings.pick(m).id},.8])}
    const L=this.leader(o);if(L)O.push([{k:'van',q:L.id},.7]);if(!O.length)return null;return Object.assign({},Doings.weigh(O,x=>x[1])[0])},
  leader(o){const L=o.tradeOut&&Folk.byId.get(o.tradeOut);return L&&!L.dead&&L.trade&&L.tribe===o.id&&!L.ship&&!L.trade.pact?L:null},
  /* where one goes into the water for a ship */
  reach(s){const g=Sea.gate(s);return g&&Folk.ok(g[0],g[1])&&Math.hypot(g[0]-s.x,g[1]-s.y)<16?g:null},
  /* a dark place on the shore from which a ship can be swum to: water all the way, and as few eyes as can be; else the end of the pier */
  shore(J,s){if(J.wx&&J.ws===s.id&&Math.hypot(J.sx-s.x,J.sy-s.y)<1.5&&(J.stage!=='lurk'||W.time-J.wt<DAY*.2))return[J.wx,J.wy];J.ws=s.id;J.sx=s.x;J.sy=s.y;J.wt=W.time;const wet=(x,y)=>{const i=(y|0)*W.N+(x|0);return x>1&&y>1&&x<W.N-1&&y<W.N-1&&W.H[i]<W.sea},o=Folk.tribes.get(s.tribe),h=hourAt(),Q=[];
    for(let k=0;k<28;k++){const a=k/28*6.283,ca=Math.cos(a),sa=Math.sin(a);let n=0;for(let d=1;d<15;d+=.5){const x=s.x+ca*d,y=s.y+sa*d;if(wet(x,y)){n++;continue}if(n>1&&d-n*.5<2.1&&Folk.ok(x+ca*.3,y+sa*.3))Q.push([x+ca*.3,y+sa*.3,d]);if(n||d>2)break}}
    let b=null,bs=-1e9;for(const q of Q){let e=0;Folk.near({x:q[0],y:q[1]},6,z=>{if(z.tribe===s.tribe&&!z.inside&&z.state!=='sleep'&&!z.aboard)e+=EastWar.eye(z)});const v=-e*.9-q[2]*.12+(o?Math.min(14,Math.hypot(q[0]-o.camp.x,q[1]-o.camp.y))*.16:0);if(v>bs){bs=v;b=q}}
    const g=b||this.reach(s);if(g){J.wx=g[0];J.wy=g[1]}else J.wx=0;return g},
  /* where the work waits just now; the place the older marks do not know */
  mark(J){if(J.k==='steal'||J.k==='spy'){const b=Settle.byId.get(J.b);return b&&b.done&&!b.gone&&!b.abandoned?Settle.door(b).concat(b):null}
    if(J.k==='ship'||J.k==='stow'){const s=Sea.get(J.sh);if(!s||s.dead||s.st==='sink'||s.st==='kraken'||s.tribe!==J.to)return null;const g=this.reach(s)&&this.shore(J,s);return g?[g[0],g[1],null,null,s]:J.hx?[J.hx,J.hy,null,null,null]:null}
    if(J.k==='van'){const o=Folk.tribes.get(J.to),L=o&&this.leader(o);if(!L)return null;J.q=L.id;return[L.x,L.y,null,L]}
    const q=Folk.byId.get(J.q);if(!q||q.dead)return null;if(q.ship){const s=Sea.get(q.ship),h=s&&!s.dead&&this.reach(s)&&this.shore(J,s);if(!s)return null;/* at sea: they wait by the harbour */const t=Folk.tribes.get(q.tribe),P=t&&Sea.pier(t);return h&&/^(moored|board)$/.test(s.st)?[h[0],h[1],null,q,s]:P?[P.pier.x,P.pier.y,null,q,null]:J.hx?[J.hx,J.hy,null,q,null]:null}
    if((q.trade||q.escort)&&Math.hypot(q.x-(Folk.tribes.get(q.tribe)||{camp:q}).camp.x,q.y-(Folk.tribes.get(q.tribe)||{camp:q}).camp.y)>9)return[q.x,q.y,null,q];return 0},
  /* ---------- a moment of thought (EastWar.work): true, false: handled; undefined: on as before ---------- */
  turn(p,t,c,J,X,go,o){const T=W.time,d=Math.hypot(X[0]-p.x,X[1]-p.y),q=X[3],s=X[4],road=J.k==='van'||J.k==='kill'&&q&&(q.trade||q.escort)&&!X[2];
    if(!J.ini){J.ini=1;J.eye=1;if(J.k==='kill')J.way=this.way(p,J)}
    if(J.rf||J.sw)return true;/* over the roof, or in the water: step() leads them */
    if(road&&J.stage!=='act'&&J.stage!=='lurk'||J.stage==='join')return this.van(p,t,c,J,X,go,o);
    if(J.stage==='join'&&!road)J.stage='lurk';
    if(J.stage==='lurk'){/* a look at the house by day, in other clothes */
      if(!J.sc&&c.hr>7&&c.hr<18.5&&!J.seen&&Math.random()<.5){J.sc=1;J.scT=T}
      if(J.sc===1){this.dress(J,s?'sea':'town');if(d<3.6||T-J.scT>DAY*.4){J.sc=2;this.stats.scout++;this.learn(p,.01);return go(J.hx,J.hy,0)}return go(X[0],X[1],0)}
      if(Math.hypot(J.hx-p.x,J.hy-p.y)>2)return go(J.hx,J.hy,0);
      /* a ship that makes ready: now or never, whatever the hour */
      if(s&&(J.k==='stow'||J.k==='kill')&&s.st==='board'){this.dress(J,'sea');J.stage='in';J.at=J.ia=T;return true}
      if(J.k==='kill'&&q&&q.ship&&!s||J.k!=='kill'&&J.sh&&!s){if(T-J.at>DAY*4)J.stage='back';return EastWar.wait(p)}
      /* an evening in the open is a gift to the blowpipe */
      if(J.k==='kill'&&J.way==='dart'&&q&&!q.inside&&q.state!=='sleep'&&(c.hr>19.5||c.hr<4)){J.stage='in';J.ia=T;J.dis=0;return true}
      if(c.hr>=22.6||c.hr<3.6)J.dis=0;return}
    if(J.stage==='in'){if(J.ia==null)J.ia=T;
      /* the cry */if((J.sus||0)>=1&&!J.al)return this.cry(p,J,X);
      /* the night is over */if(!J.dis&&!s&&c.hr>(d<5?6:5.2)&&c.hr<19&&d>2&&!J.seen){J.stage='lurk';J.n=(J.n||0)+1;J.ia=null;J.sus=0;if(J.n>3)J.stage='back';return go(J.hx,J.hy,1)}
      /* too many heads are turned this way: back into the dark before anybody cries out, and once more later */if((J.sus||0)>.74&&!J.al&&!J.dis&&d>2){if(!J.sl){J.sl=1;if(Math.random()<.45+this.skill(p)*.5){J.sl=0;J.stage='lurk';J.at=Math.max(J.at,T-DAY*2.5);J.n=(J.n||0)+.5;J.ia=null;J.gw=null;J.hd=0;J.sus=.35;this.stats.slip=(this.stats.slip||0)+1;if(J.n>3)J.stage='back';return go(J.hx,J.hy,1)}}}else J.sl=0;
      /* every night that came to nothing makes them bolder */const nv=(J.n||0)*.13;if((J.sus||0)>.5+nv&&!J.al){if(!J.hd){J.hd=1;this.stats.hold++;if(Math.random()<.35+(p.nin.cr||0)*.5)this.pebble(p,J)}J.ia+=.3;return EastWar.wait(p)}if(J.hd&&(J.sus||0)>.3+nv&&!J.al){J.ia+=.3;return EastWar.wait(p)}J.hd=0;
      if(J.k==='kill'&&J.way==='dart'&&q&&!q.inside&&d<4.6&&d>1.3){p.face=(q.x-q.y)<(p.x-p.y)?1:-1;J.stage='act';J.at=T-1.4;Folk.set(p,'lurkn',p.x,p.y);return true}
      if(s){if(d<1.3){this.water(p,J,s);return true}return go(X[0],X[1],J.dis?0:1)}
      /* from roof to roof, if there is a way */if(X[2]&&J.k!=='burn'&&!J.dis){if(J.gw==null)J.gw=this.gate(p,X[2]);if(J.gw){const b=Settle.byId.get(J.gw[0]);if(!b||!this.prof(b))J.gw=0;else{const g=Settle.door(b),e=Math.hypot(g[0]-p.x,g[1]-p.y);if(e<1.7||e<3.2&&!p.moving&&p.stT>.8){const w=J.gw;J.gw=0;if(this.mount(p,J,w,{end:'in',rest:.45}))return true}else return go(g[0],g[1],1)}}}
      if(X[2]&&J.k!=='burn'&&(d<1.5||d<3&&!p.moving&&p.stT>.8)){this.climb(p,J,X[2]);return true}}},
  dress(J,k){if(!J.dis){const L=this.CLOTHES[k];J.dis=L[Math.floor(Math.random()*L.length)]}},
  pebble(p,J){const n=this.eyes(p,J)[1];if(!n)return;this.stats.peb++;this.deaf.set(n.id,W.time+5+Math.random()*3);n.face=(p.x-p.y)>(n.x-n.y)?-1:1;if(typeof FX!=='undefined'&&FX.near(n.x,n.y)){const s=n.face>0?1:-1;FX.puff(n.x+s*1.5,n.y-s*1.5,.05,{r:.07,grow:1.6,life:.7,a:.4,tone:'dust',vh:.3})}},
  cry(p,J,X){J.al=1;const L=EastWar.watchers(p,J.to);if(!L.length){J.sus=.6;J.al=0;return true}this.look.set(L[0].id,['!',W.time+2.5]);const o=Folk.tribes.get(J.to);if(o)o.wary=W.time+DAY*10;EastWar.alarm(p,J,L);if(p.trait.brave<.62||L.length>2||Math.random()<.5)EastWar.flee(p,J,L[0]);return true},
  /* ---------- over the roofs ----------
     ROOFS (content/roofs.js) has the upper edge of every roof. A way is a list of stretches, J.rf = {L:[..], i, t}:
       {m:'up'|'leap'|'down', a:[x,y,h], b:[x,y,h], T}   from the ground, over a gap, to the ground          {m:'run'|'creep', h: house, u0, u1, T}   along the ridge
       {m:'still', h, u, T, hid}                         on their haunches; hid: on the far side, with no more than the eyes over the ridge
     Whenever somebody below looks up, they drop behind the ridge until the head has turned away again (R.dk). */
  PR:new Map(),REACH:3.9,
  /* the roof of a house: h(u) how high above its middle, in cells, at u cells from its middle; P: the stretches that can be walked */
  prof(b){if(!b||!b.done||b.gone||b.item||b.abandoned||typeof ROOFS==='undefined')return null;const k=Skins.of(b),s=ROOFS[k];if(!s)return null;const w=Settle.wide(b),key=k+(b.mir?'m':'')+w.toFixed(2);let R=this.PR.get(key);if(R!==undefined)return R;const D=CIV_SPRITES[k],H=w*D.h/D.w,n=s.length/2-1,V=[];for(let i=0;i<=n;i++)V.push(parseInt(s.substr((b.mir?n-i:i)*2,2),36)/1000*H-w/4);
    const du=w/n,P=[];let a=-1;for(let i=0;i<=n+1;i++){const ok=i<=n&&V[i]>.95&&(a<0||Math.abs(V[i]-V[i-1])/du<1.75);if(ok){if(a<0)a=i;continue}if(a>=0){/* an ornament of the ridge is stepped over */const z=P[P.length-1];if(z&&(a-z[1])*du<.5&&Math.abs(V[a]-V[z[1]])<.5)z[1]=i-1;else P.push([a,i-1])}a=i<=n&&V[i]>.95?i:-1}
    for(let i=P.length-1;i>=0;i--){const z=P[i];if((z[1]-z[0])*du<.85)P.splice(i,1);else P[i]=[(z[0]/n-.5)*w+.32,(z[1]/n-.5)*w-.32]}
    R=P.length&&w>2.2?{w,n,V,P}:null;if(this.PR.size>400)this.PR.clear();this.PR.set(key,R);return R},
  h(R,u){const q=Math.max(0,Math.min(.9999,u/R.w+.5))*R.n,i=q|0,f=q-i;return R.V[i]*(1-f)+R.V[i+1]*f},
  /* the same in the world: what is under it on the ground, and the height */
  at(b,u){const C=Settle.centre(b),D=Iso.un(u,.06);return[C[0]+D[0],C[1]+D[1],this.h(this.prof(b),u)]},
  spots(b){const R=this.prof(b),O=[];for(const[a,c]of R.P){const n=Math.max(1,Math.round((c-a)/.45));for(let i=0;i<=n;i++){const u=a+(c-a)*i/n,q=this.at(b,u);q.push(u);O.push(q)}}return O},
  /* the best leap from the one roof to the other: [u there, u here] */
  link(a,b){const A=this.spots(a),B=this.spots(b);let v=99,r=null;for(const p of A)for(const q of B){const d=Math.hypot(p[0]-q[0],p[1]-q[1]),dh=q[2]-p[2];if(d>this.REACH||dh>1.35||dh<-3)continue;const c=d+Math.abs(dh)*.45;if(c<v){v=c;r=[p[3],q[3]]}}return r},
  /* every roof that can be reached from b without touching the ground: id -> the house before it */
  web(b,r){const F=new Map([[b.id,[0,0]]]),Q=[b],N=[];for(const z of Settle.list)if(z!==b&&Math.hypot(z.x-b.x,z.y-b.y)<r&&this.prof(z))N.push(z);while(Q.length&&F.size<40){const a=Q.shift(),k=F.get(a.id)[1];if(k>7)continue;for(const z of N){if(F.has(z.id)||Math.hypot(z.x-a.x,z.y-a.y)>(Settle.wide(a)+Settle.wide(z))*.5+this.REACH)continue;if(this.link(a,z)&&this.link(z,a)){F.set(z.id,[a.id,k+1]);Q.push(z)}}}return F},
  trace(F,id){const L=[];for(let k=0;k<12&&id;k++){L.push(id);id=F.get(id)[0]}return L},
  /* towards a house: the first roof, and over which ones. The ground is only for the way to it */
  gate(p,b){if(!this.prof(b))return 0;const F=this.web(b,17),d0=Math.hypot(p.x-b.x,p.y-b.y);let g=null,v=d0+1.5;for(const[id,[,k]]of F){if(!k||k>4)continue;const z=Settle.byId.get(id),d=Math.hypot(p.x-z.x,p.y-z.y)+k*.9;if(d<v){v=d;g=id}}return g?this.trace(F,g):0},
  /* the way itself. ids: the houses; o: {from, end: 'in' a house, 'out', 'roam', rest: how often they stay and look} */
  lay(p,ids,o){const L=[],H=ids.map(i=>Settle.byId.get(i)),sk=this.skill(p),v=1.9+sk*.9;if(H.some(b=>!this.prof(b)))return null;
    const still=(b,u,T,hid)=>L.push({m:'still',h:b.id,u,T,hid:hid?1:0}),leap=(a,c,m)=>{const d=Math.hypot(a[0]-c[0],a[1]-c[1]);L.push({m:m||'leap',a:a.slice(0,3),b:c.slice(0,3),T:.34+d*.13+Math.max(0,a[2]-c[2])*.06})};
    const over=(b,u0,u1,slow)=>{const R=this.prof(b),s=u1>u0?1:-1,X=R.P.map(z=>s>0?z:[z[1],z[0]]);if(s<0)X.reverse();const go=(a,c)=>{if(Math.abs(c-a)>.04)L.push({m:slow?'creep':'run',h:b.id,u0:a,u1:c,T:Math.abs(c-a)*(1+Math.abs(this.h(R,c)-this.h(R,a))/Math.abs(c-a)*.5)/(slow?.95:v)})};let u=u0;
      for(let i=0;i<X.length;i++){if((X[i][1]-u)*s<-.01||(X[i][0]-u1)*s>.01)continue;if((X[i][0]-u)*s>.01){still(b,u,.16);const a=this.at(b,u),c=this.at(b,X[i][0]);leap(a,c);L[L.length-1].h=b.id;still(b,X[i][0],.2);u=X[i][0]}const e=(X[i][1]-u1)*s<0?X[i][1]:u1;go(u,e);u=e}return u};
    /* up where the wall is lowest and nearest */const b0=H[0],S=this.spots(b0);let s0=null,sv=1e9;for(const q of S){const d=Math.hypot(q[0]-p.x,q[1]-p.y)+q[2]*.6;if(d<sv){sv=d;s0=q}}L.push({m:'up',a:[p.x,p.y,0],b:s0.slice(0,3),h:b0.id,T:.45+s0[2]*.24});still(b0,s0[3],.35);let u=s0[3];
    for(let i=0;i<H.length;i++){const b=H[i],nx=H[i+1],R=this.prof(b),K=nx&&this.link(b,nx);if(nx&&!K)return null;if(K){const mid=u+(K[0]-u)*.5,rest=o.rest&&Math.random()<o.rest&&Math.abs(K[0]-u)>1.2&&R.P.some(z=>mid>z[0]&&mid<z[1]);if(rest){u=over(b,u,mid);still(b,u,o.end==='in'?.7+Math.random()*.7:1.5+Math.random()*2,o.end!=='roam'||Math.random()<.4)}u=over(b,u,K[0]);still(b,u,.22);leap(this.at(b,u),this.at(nx,K[1]));L[L.length-1].far=1;still(nx,K[1],.26);u=K[1];continue}
      /* the last roof: to its highest point, a while behind the ridge, and down */
      if(o.end==='in'){let t=u,hi=-1;for(const q of this.spots(b))if(q[2]-Math.abs(q[3])*.12>hi){hi=q[2]-Math.abs(q[3])*.12;t=q[3]}u=over(b,u,t,Math.abs(t-u)<1.4);still(b,u,.9+Math.random()*.6,1);const d=Settle.door(b),a=this.at(b,u);L.push({m:'down',a,b:[d[0],d[1],0],T:.3+a[2]*.1})}
      else{const a=b.id===ids[0]&&ids.length<2?-Math.sign(u||1):Math.sign((o.to?(o.to[0]-o.to[1])-(b.x-b.y):u)||1),E=R.P.map(z=>a>0?z[1]:z[0]),t=a>0?Math.max(...E):Math.min(...E);u=over(b,u,t);still(b,u,o.end==='roam'?2+Math.random()*2.5:.3,o.end!=='roam');const q=this.at(b,u);let g=null;for(let r=.5;r<3.5&&!g;r+=.4)for(const z of[0,.5,-.5,1,-1]){const D=Iso.un(a*r,z*r*.5+.2),x=q[0]+D[0],y=q[1]+D[1];if(Folk.ok(x,y)){g=[x,y,0];break}}if(!g){const d=Settle.door(b);g=[d[0],d[1],0]}L.push({m:'down',a:q,b:g,T:.34+q[2]*.1})}}
    /* a night is short (DAY): whoever has work to do does not linger */const sum=L.reduce((a,z)=>a+z.T,0);if(o.end!=='roam'&&sum>6.5){const f=Math.max(.68,6.5/sum);for(const z of L)z.T*=f}
    return{L,i:0,t:W.time,w:W.time,end:o.end,to:ids[ids.length-1]}},
  /* they are off */
  mount(p,J,ids,o){const R=this.lay(p,ids,o);if(!R)return false;J.rf=R;J.dis='';p.inside=0;p.moving=1;p.trick=null;p.path=null;this.stats.climb++;this.stats.leap=(this.stats.leap||0)+R.L.filter(s=>s.far).length;return true},
  climb(p,J,b){J.stage='in';if(this.mount(p,J,[b.id],{end:'in'}))return;/* no roof to walk on (a tent, a tower): in by the smoke hole */const d=Settle.door(b);p.x=p.tx=d[0];p.y=p.ty=d[1];p.moving=0;J.stage='act';J.at=W.time;EastWar.trick(p,'flip');Folk.set(p,'lurkn',p.x,p.y);p.inside=b.id},
  /* a step on the roofs: where they are, how high (R.h), what the body does (R.m, R.k: how far through it) */
  roof(p,J){const R=J.rf,T=W.time,dt=Math.max(0,Math.min(1,T-(R.w||T)));R.w=T;let s=R.L[R.i];if(!s){this.off_(p,J,R);return}
    const on=/^(run|creep|still)$/.test(s.m),b=s.h&&Settle.byId.get(s.h);if(s.h&&!this.prof(b)){/* the house is gone from under them */J.rf=null;p.moving=0;const g=Sea.beach&&!Folk.ok(p.x,p.y)?Sea.beach(p.x,p.y,8):null;if(g){p.x=p.tx=g[0];p.y=p.ty=g[1]}EastWar.trick(p,'roll');if(R.end!=='roam'&&J.stage!=='out')J.stage='lurk';return}
    /* an eye from below */if(on&&R.end!=='roam'){const hot=(J.sus||0)>.3&&!J.al;if(!R.dk&&hot&&T>(R.nd||0)){R.dk=T;this.stats.duck=(this.stats.duck||0)+1}else if(R.dk&&((J.sus||0)<.14||T-R.dk>3.5)){R.dk=0;R.nd=T+1.5}}else R.dk=0;
    if(R.dk)R.t+=dt;while(s&&T-R.t>=s.T){R.t+=s.T;R.i++;s=R.L[R.i]}if(!s){this.off_(p,J,R);return}
    const k=Math.min(1,(T-R.t)/s.T);let q;if(s.a){const A=s.a,B=s.b,e=s.m==='up'?k*k*(3-2*k):k,d=Math.hypot(A[0]-B[0],A[1]-B[1]),arc=s.m==='up'?0:s.m==='down'?.25:.22+d*.17;q=[A[0]+(B[0]-A[0])*e,A[1]+(B[1]-A[1])*e,A[2]+(B[2]-A[2])*(s.m==='down'?k*k:e)+arc*4*k*(1-k)];const z=(B[0]-B[1])-(A[0]-A[1]);if(Math.abs(z)>.05)p.face=z>0?-1:1;R.s=0;R.d=d}
    else{const z=Settle.byId.get(s.h),P=this.prof(z);if(!P){R.w=T;return}const u=s.u!=null?s.u:s.u0+(s.u1-s.u0)*k;q=this.at(z,u);if(s.u1!=null&&Math.abs(s.u1-s.u0)>.05)p.face=s.u1>s.u0?-1:1;R.s=(this.h(P,u+.22)-this.h(P,u-.22))/.44;R.u=u}
    R.h=Math.max(0,q[2]);R.m=R.dk?'still':s.m;R.k=k;R.b=s.h||0;R.hid=R.dk||s.hid?1:0;p.x=p.tx=q[0];p.y=p.ty=q[1];p.stT=0;if(p.state!=='shadow')p.state='shadow';p.inside=0;p.wade=0;p.path=null;p.xw=null;p.moving=R.m==='still'?0:1;p.run=R.m==='creep'||R.m==='still'?0:1},
  off_(p,J,R){J.rf=null;p.moving=0;p.run=0;if(R.end==='in'){const b=Settle.byId.get(R.to);if(!b||b.gone){J.stage='back';return}const d=Settle.door(b);p.x=p.tx=d[0];p.y=p.ty=d[1];J.stage='act';J.at=W.time;Folk.set(p,'lurkn',p.x,p.y);p.inside=b.id;return}
    if(!Folk.ok(p.x,p.y)){const g=Folk.tribes.get(p.tribe);for(let r=.5;r<5;r+=.5)for(let a=0;a<8;a++){const x=p.x+Math.cos(a*.785)*r,y=p.y+Math.sin(a*.785)*r;if(Folk.ok(x,y)){p.x=p.tx=x;p.y=p.ty=y;r=9;break}}}EastWar.trick(p,'roll');if(R.end==='roam')J.stage='back'},
  /* away after the deed: from roof to roof as far as they go */
  away(p,J){const h=hourAt();if(h>8.4&&h<19||p.dead||p.ship||p.aboard)return;let b=null,bd=3.2;for(const z of Settle.round(p.x,p.y)){const d=Math.hypot(Settle.door(z)[0]-p.x,Settle.door(z)[1]-p.y);if(d<bd&&this.prof(z)){bd=d;b=z}}if(!b)return;const F=this.web(b,17);let g=b.id,v=1e9;for(const[id,[,k]]of F){if(k>4)continue;const z=Settle.byId.get(id),d=Math.hypot(z.x-J.ox,z.y-J.oy)+k*.3;if(d<v){v=d;g=id}}this.mount(p,J,this.trace(F,g).reverse(),{end:'out',to:[J.ox,J.oy],rest:.12})},
  /* for the sake of it: a night over the roofs of their own town. The first roof and the way, or nothing */
  stroll(p,t){const B=Settle.list.filter(z=>z.tribe===t.id&&Math.hypot(z.x-t.camp.x,z.y-t.camp.y)<16&&this.prof(z));if(B.length<4)return null;let best=null;for(let k=0;k<9&&!(best&&best.n>3);k++){const b=Doings.pick(B),F=this.web(b,18);let g=0,m=1;for(const[id,[,n]]of F)if(n>m||n===m&&n>1&&Math.random()<.4){m=n;g=id}if(g&&(!best||m>best.n))best={n:m,ids:this.trace(F,g)}}return best},
  /* ---------- through the water ---------- */
  water(p,J,s,home){const g=(J.ws===s.id&&J.wx?[J.wx,J.wy]:0)||this.reach(s)||Sea.beach(s.x,s.y,12);if(!g){J.stage='back';return}const a=home?[s.x,s.y]:[p.x,p.y],b=home?g:[s.x,s.y],L=Math.hypot(a[0]-b[0],a[1]-b[1]);J.sw={s:s.id,a,b,t:W.time,T:Math.max(.9,L/2.1),h:home?1:0};p.inside=0;p.moving=1;this.stats.swim+=home?0:1;if(typeof FX!=='undefined'&&FX.near(p.x,p.y))FX.splash(p.x,p.y,.5)},
  swim(p,J){const S=J.sw,s0=S.h?null:Sea.get(S.s);/* a hand on the rudder of a ship that has just cast off */if(s0&&!s0.dead&&Math.hypot(s0.x-S.b[0],s0.y-S.b[1])<3.2)S.c=[s0.x,s0.y];const near=s0&&S.c&&Math.hypot(s0.x-S.c[0],s0.y-S.c[1])<.4,k=Math.min(1,(W.time-S.t)/S.T),x=S.a[0]+(S.b[0]-S.a[0])*k,y=S.a[1]+(S.b[1]-S.a[1])*k;if(Math.abs((S.b[0]-S.a[0])-(S.b[1]-S.a[1]))>.05)p.face=(S.b[0]-S.b[1])<(S.a[0]-S.a[1])?1:-1;p.x=p.tx=x;p.y=p.ty=y;p.swim=W.time+2;p.moving=1;p.run=0;p.stT=0;p.state='shadow';p.path=null;p.xw=null;const i=Folk.idx(p);p.wade=W.H[i]<W.sea&&!(Eco.PR&&Eco.PR[i])?1:0;
    if(k<1)return;J.sw=null;p.swim=0;p.wade=0;p.moving=0;const s=Sea.get(S.s);if(S.h){J.stage='out';J.at=W.time;EastWar.flee(p,J,s||p);return}if(!s||s.dead||s.st==='sink'||!/^(moored|board)$/.test(s.st)&&!(near&&s.st==='sail'&&J.k!=='ship')){const g=Sea.beach(p.x,p.y,12);if(g){p.x=p.tx=g[0];p.y=p.ty=g[1]}J.stage='lurk';J.at=W.time;return}
    if(J.k==='ship'){this.harm(p,J,s);this.water(p,J,s,1);return}this.aboard(p,J,s)},
  /* fire, or a hole under the water */
  harm(p,J,s){const o=Folk.tribes.get(s.tribe);J.done=1;this.stats.ship++;this.learn(p,.1);if(o)o.wary=W.time+DAY*8;const at=o?o.camp.name:'the harbour';
    if(J.a==='fire'){s.fire=Math.max(s.fire||0,.92);s.hp=Math.min(s.hp,.62);Folk.event(o,'The '+s.name+' began to burn at its moorings at '+at+' in the middle of the night. No lamp had been left aboard.','war')}
    else{s.hp-=.55;const sunk=s.hp<=.12;Folk.event(o,'Water stood in the hold of the '+s.name+' at '+at+' in the morning. Somebody had bored through the planks from below.','war');if(sunk)Sea.sink(s,'lost at its moorings')}
    Folk.note(p,(J.a==='fire'?'Set fire to the ':'Bored through the planks of the ')+s.name);const e=Folk.tribes.get(J.by);if(o&&e&&e!==o&&Math.random()<(J.seen?.5:.14)){Migrate.rel(o,e,-24);Migrate.rel(e,o,-5);Folk.event2(o,e,'At '+at+' they say it was the '+e.name+' who wanted the '+s.name+' gone.','politics')}},
  /* ---------- among the cargo ---------- */
  aboard(p,J,s){J.stage='aboard';J.sh=s.id;J.ab=W.time;J.sld=0;J.dis='';p.ship=s.id;p.aboard=1;this.keep(p,s);this.stats.aboard++;Folk.note(p,'Hid among the cargo of the '+s.name);if(typeof ShadowSay!=='undefined')ShadowSay('aboard',p,J,s)},
  keep(p,s){p.x=p.tx=s.x;p.y=p.ty=s.y;p.inside=-1;if(p.state!=='aboard'){p.state='aboard';p.stT=0}p.commit=1e9;p.moving=0;p.path=null;p.xw=null;p.thirst=Math.min(p.thirst,.35);if(p.warmth<.6)p.warmth=.6;if(p.energy<.45)p.energy=.45;if(p.hunger>.5){const J=p.nin.job;if(s.prov>.05){const k=Math.min(s.prov,p.hunger-.1);s.prov-=k;p.hunger-=k}else if(J&&J.bag>0){const k=Math.min(J.bag,p.hunger-.1);J.bag-=k;p.hunger-=k}}},
  land(p,J,s,at){const g=at||s&&this.reach(s)||Sea.beach(p.x,p.y,10)||Sea.beach(p.x,p.y,24);Sea.release(p,g?g[0]:p.x,g?g[1]:p.y);if(!g){Folk.die(p,'lost at sea');return}J.stage='out';J.at=W.time;EastWar.flee(p,J,s||p)},
  sail(p,J,dt){const s=Sea.get(J.sh);if(!s||s.dead||s.st==='sink'||s.st==='kraken'){/* the ship goes down: a good swimmer may live */if(Math.random()<.55||!s&&Sea.beach(p.x,p.y,6)){this.land(p,J,null);if(!p.dead)p.hp=Math.max(.2,p.hp-.3)}else{p.aboard=0;p.ship=0;p.inside=0;Folk.die(p,'drowned')}return}
    this.keep(p,s);const o=Folk.tribes.get(s.tribe),T=W.time;if(!o){this.land(p,J,s);return}
    if(s.st==='moored'||s.st==='board'){if(J.sld){/* home again, and the harbour full of people with their eyes on the sacks */if(J.loot&&!J.told){J.told=1;Folk.event(o,'When the '+s.name+' was unloaded at '+o.camp.name+', there was straw in sacks that had been full.','justice')}this.land(p,J,s);return}if(T-J.ab>DAY*3.5)this.land(p,J,s);return}
    J.sld=1;const h=hourAt(),night=h>22||h<4.5,q=J.k==='kill'&&Folk.byId.get(J.q);
    /* somebody heard the sacks breathe */const crew=Sea.people(s).length;if(Math.random()<dt/DAY*(.1+Math.min(.16,crew*.018))*(1.35-this.skill(p))*(J.done?1.7:1)){this.found(p,J,s,o);return}
    if(night&&q&&!q.dead&&q.ship===s.id&&!J.done&&T-J.ab>6&&Math.random()<dt*.35){this.strike(p,J,q,crew>4?1:0);return}
    if(J.k==='stow'&&!J.loot&&s.job&&s.job.stage==='back'){let bk='',bv=0;for(const k in s.load){const v=s.load[k]*(TRADE_VAL[k]||1);if(k!=='food'&&v>bv){bv=v;bk=k}}if(bk&&bv>.4){const v=s.load[bk]*(.3+this.skill(p)*.3);s.load[bk]-=v;J.loot={k:bk,v};J.done=1;this.stats.stow++;this.learn(p,.08)}}},
  found(p,J,s,o){this.stats.found++;J.seen=1;o.wary=W.time+DAY*10;const g=Sea.beach(p.x,p.y,16),jump=g&&Math.random()<.35+this.skill(p)*.45;Folk.event(o,'Among the cargo of the '+s.name+' the crew found somebody in black.'+(jump?' They went over the side before a hand could be laid on them.':' They did not see land again.'),'sea');if(jump){this.land(p,J,null,g);p.hp=Math.max(.25,p.hp-.2);J.stage='back'}else{const c=Sea.people(s)[0];p.aboard=0;p.ship=0;p.inside=0;Folk.die(p,'killed aboard the '+s.name,c)}},
  /* ---------- beside the camels ---------- */
  van(p,t,c,J,X,go,o){p.energy=Math.max(p.energy,.3);const q=X[3],T=W.time,V=q&&(q.trade?q:Folk.byId.get(q.escort)),d=Math.hypot(X[0]-p.x,X[1]-p.y);if(!V||!V.trade){if(J.k==='van')J.stage='back';else{J.stage='lurk';J.at=T}return true}
    if(J.stage!=='join'){if(d>7)return go(X[0],X[1],d>14?1:0);J.stage='join';J.jn=T;J.sus=0;this.dress(J,'road');Folk.note(p,'Walked with the caravan of the '+(o?o.name:'others')+' as '+J.dis);if(typeof ShadowSay!=='undefined')ShadowSay('join',p,J,V)}
    if(J.hunger!==0&&p.hunger>.5&&V.trade.prov>.3){const k=Math.min(V.trade.prov,p.hunger-.15);V.trade.prov-=k;p.hunger-=k}
    if((J.sus||0)>=1&&!J.al){J.dis='';return this.cry(p,J,X)}
    const G=Routes.guards(V),asleep=V.state==='sleep',home=Folk.tribes.get(V.tribe),far=Math.min(home?Math.hypot(V.x-home.camp.x,V.y-home.camp.y):9,(e=>e?Math.hypot(V.x-e.camp.x,V.y-e.camp.y):9)(Folk.tribes.get(V.trade.to)));
    const now=asleep&&T-J.jn>4||T-J.jn>DAY*.5&&(c.hr>20||c.hr<5)||T-J.jn>DAY*1.1||far<5&&T-J.jn>DAY*.3;
    if(now&&d<2.2){J.dis='';const L=G.filter(g=>g.state!=='sleep').length;if(J.k==='kill'){this.strike(p,J,q,asleep?0:L+1);if(!p.dead)EastWar.flee(p,J,q);return true}this.rob(p,J,V,o,asleep,L);return true}
    /* beside the last animal */const s=p.id%2?1:-1,x=V.x-(V.face||1)*1.1,y=V.y+s*1.2;if(asleep){if(Math.hypot(V.x-p.x,V.y-p.y)>1.9)return go(V.x+s,V.y+.6,0);if(p.state!=='lurkn')Folk.set(p,'lurkn',p.x,p.y);return true}return go(Folk.ok(x,y)?x:V.x,Folk.ok(x,y)?y:V.y,d>5?1:0)},
  rob(p,J,V,o,asleep,L){const R=V.trade,go=R.stage==='go',k=go||!(R.a2>0)?R.k1:R.k2,a=go?R.a1:R.a2>0?R.a2:R.ret||0,risk=(asleep?.07:.24)+L*.13-(p.nin.cr||0)*.12;if(!(a>.05)){J.stage='back';return}
    if(Math.random()<risk){J.al=1;J.seen=1;EastWar.stats.seen++;for(const g of Routes.guards(V).concat(V)){if(g.stand||g.hp<.4)continue;g.stand=p.id;g.standT=W.time;Folk.done(g);g.commit=0}Folk.event(o,'One of the carriers of the caravan of the '+o.name+' was caught at night with a hand in the packs.','justice');EastWar.flee(p,J,V);return}
    const v=a*(.55+this.skill(p)*.3);if(go)R.a1-=v;else if(R.a2>0)R.a2-=v;else R.ret-=v;J.loot={k,v};J.done=1;this.stats.van++;this.learn(p,.1);const r=R.rd&&Routes.byId(R.rd);if(r)r.rob+=.6;Psyche.feel(V,'fear',.3);Psyche.remember(V,'Found straw where the goods had been',-.3);Folk.note(p,'Filled the packs of a caravan with straw');
    Folk.event(o,'The caravan of the '+o.name+' opened its packs in the morning and found straw in them. One of the carriers was gone.','economy');o.wary=W.time+DAY*6;EastWar.flee(p,J,V);if(go&&R.a1<.4)Routes.back(V,R)},
  /* ---------- the deed ---------- */
  /* G: how many stand in the way. True if it was done */
  strike(p,J,q,G){const s=Intrigue.list.find(x=>x.id===J.s&&!x.over),by=s&&Folk.byId.get(s.by);if(!s||!by){J.done=J.done||0;J.stage='back';return false}const t=Folk.tribes.get(s.t),o=Folk.tribes.get(J.to),T=by.trait,k=T.tact,h=s.help,w=J.way||'blade',cr=p.nin.cr||0;s.how=w==='poison'?'poison':w==='dart'?'dart':'ninja';
    T.tact=Math.max(.35,1.05+(p.trait.tact-.5)*.4+cr*.45+(J.sc===2?.15:0)-G*.35-(J.seen?.35:0)-(J.sus||0)*.2);s.help=h.concat([p.id,p.id]);s.ninDone=1;EastWar.direct=1;try{Intrigue.strike(s,t||Folk.tribes.get(p.tribe),by,q)}finally{T.tact=k;s.help=h;EastWar.direct=0}
    J.done=1;if(q.dead){EastWar.stats.kills++;p.kills=(p.kills||0)+1;this.learn(p,.14);if(o)o.wary=W.time+DAY*12}else{EastWar.stats.fails++;this.learn(p,.04)}return!!q.dead},
  /* inside the house: what is done there. True: it was handled here */
  act(p,t,o,J,X){const b=X[2],e=Folk.tribes.get(J.by);
    if(J.k!=='burn'&&b&&b.nf&&!J.sung){J.sung=1;if(Math.random()<.62*(1.15-this.skill(p))){/* the floor sang */this.stats.sung++;const L=EastWar.watchers(p,J.to,8);p.inside=0;if(o)o.wary=W.time+DAY*10;EastWar.alarm(p,J,L);Folk.event(o,'In the palace of '+o.camp.name+' the floor sang in the night, and the guards were awake at once.','justice');EastWar.flee(p,J,L[0]||b);return true}}
    if(J.k==='steal'&&o){p.inside=0;const v=Math.min(o.treasury||0,(o.treasury||0)*(.22+this.skill(p)*.28));if(v<.3){EastWar.flee(p,J,b);return true}o.treasury-=v;J.loot={k:'coin',v};J.done=1;this.stats.steal++;this.learn(p,.12);o.wary=W.time+DAY*12;b.nfw=W.time;const c=Folk.byId.get(o.chief);if(c)Psyche.feel(c,'anger',.5);Folk.note(p,'Carried silver out of the house of a ruler');Folk.event(o,'The seals on the treasure chamber of '+o.camp.name+' were unbroken in the morning, and a great part of the silver was gone.','justice');EastWar.flee(p,J,b);return true}
    if(J.k==='spy'&&o){p.inside=0;J.done=1;this.stats.spy++;this.learn(p,.08);J.tel={o:o.id,pw:+War.power(o).toFixed(1),n:o.members.size,sol:Folk.member(o,q=>q.sol).length,wall:!!(o.fort&&o.fort.done),at:W.time};J.plot=Intrigue.list.filter(s=>!s.over&&s.t===o.id&&s.o===J.by).map(s=>s.id);Folk.note(p,'Lay a night under the roof of the ruler of the '+o.name);EastWar.flee(p,J,b);return true}
    if(J.k!=='kill')return false;const q=X[3];if(!q)return false;const n=EastWar.watchers(p,J.to,3.5).filter(g=>g.rg||g.sol).length,s=Intrigue.list.find(x=>x.id===J.s&&!x.over);p.inside=0;if(!s){EastWar.flee(p,J,p);return true}
    if(J.way==='poison'&&b){/* the kitchen; they are gone when the cup is drunk */this.cups.push({p:p.id,q:q.id,s:s.id,at:W.time+DAY*(.25+Math.random()*.35),tc:p.trait.tact,cr:p.nin.cr||0,sc:J.sc===2?1:0,to:J.to,seen:J.seen?1:0});J.done=1;this.stats.poison++;s.nin=0;s.ninDone=1;s.prog=-9;EastWar.flee(p,J,b);return true}
    if(J.way==='fall'&&b&&!J.seen){const ok=Math.random()<.42+(p.nin.cr||0)*.4-n*.1;if(ok){const qt=Folk.tribes.get(q.tribe);this.stats.fall++;EastWar.stats.kills++;Intrigue.stats.murders++;p.kills=(p.kills||0)+1;J.done=1;this.learn(p,.16);q.murder={by:s.by,known:false};Intrigue.end(s,'done');Folk.die(q,'fell down the stairs in the night',p);if(qt)Folk.event(qt,q.name+' was found one morning at the foot of the stairs. At '+qt.camp.name+' they say it was a fall.','life');EastWar.flee(p,J,b);return true}J.way='blade'}
    if(J.way==='dart'&&!b){PeopleArt.spear(p.x,p.y,q.x,q.y,1,1);p.atk='throw';p.atkT=W.time;p.face=(q.x-q.y)<(p.x-p.y)?1:-1;this.stats.dart++;const ok=this.strike(p,J,q,Math.max(0,n-1)*.5);if(ok&&o)Doings.say(o,'nindart',YEAR*3,'A dart no longer than a finger was found at '+o.camp.name+'. Nobody had heard more than a breath.','justice');if(!ok&&!q.dead)EastWar.alarm(p,J,EastWar.watchers(p,J.to,7));EastWar.flee(p,J,q);return true}
    if(J.way==='dart'||J.way==='poison'||J.way==='fall')J.way='blade';const ok=this.strike(p,J,q,n);Folk.note(p,'Was in the house of '+q.name+' by night');if(ok){if(o)Doings.say(o,'ninkill',YEAR*3,'Not a door was broken and not a dog had barked. At '+o.camp.name+' they say it was no common murderer.','justice');if(b)b.nfw=W.time}else{q.inside=0;EastWar.alarm(p,J,EastWar.watchers(p,J.to,8))}EastWar.flee(p,J,q);return true},
  /* the cup that was made ready in the night */
  drink(){for(let i=this.cups.length-1;i>=0;i--){const C=this.cups[i];if(W.time<C.at)continue;this.cups.splice(i,1);const q=Folk.byId.get(C.q),p=Folk.byId.get(C.p),s=Intrigue.list.find(x=>x.id===C.s&&!x.over);if(!s)continue;if(!q||q.dead){Intrigue.end(s,'the victim died before it');continue}const by=Folk.byId.get(s.by);if(!by||by.dead){Intrigue.end(s,'the schemer is gone');continue}
      const T=by.trait,k=T.tact,h=s.help,o=Folk.tribes.get(C.to);s.how='poison';s.ninDone=1;s.prog=1;T.tact=1.1+(C.tc-.5)*.4+C.cr*.4+C.sc*.15-C.seen*.3-(o&&o.wary>W.time?.25:0);s.help=h.concat([C.p,C.p]);EastWar.direct=1;try{Intrigue.strike(s,Folk.tribes.get(s.t),by,q)}finally{T.tact=k;s.help=h;EastWar.direct=0}if(q.dead){EastWar.stats.kills++;if(p&&!p.dead&&p.nin){p.kills=(p.kills||0)+1;this.learn(p,.12)}}else EastWar.stats.fails++}},
  /* ---------- home with it ---------- */
  deliver(p,J){const e=Folk.tribes.get(J.by);if(!e||e.gone)return;if(J.loot&&J.loot.v>0){const{k,v}=J.loot;if(k==='coin')e.treasury=(e.treasury||0)+v;else Trade.add(e,k,v);J.loot=null;Doings.say(e,'ninloot',YEAR*3,'In the night something was laid down before the house of the ruler at '+e.camp.name+'. In the morning nobody asked where it came from.','economy')}
    if(J.tel){const o=Folk.tribes.get(J.tel.o);if(typeof Exped!=='undefined')Exped.X(e).intel[J.tel.o]=J.tel;let n=0;for(const i of J.plot||[]){const s=Intrigue.list.find(x=>x.id===i&&!x.over);if(s){Intrigue.end(s,'found out');Intrigue.stats.foiled++;n++;if(o)Migrate.rel(e,o,-14)}}if(o)Folk.event(e,'Somebody had lain a night under the roof of the ruler of the '+o.name+'. At '+e.camp.name+' they know now how many swords stand there'+(n?', and whose name had been spoken':'')+'.','politics');J.tel=null}},
  /* a floor that sings */
  floors(){for(const t of Folk.tribes.values()){if(t.gone||!t.roy&&!t.chief)continue;const b=Royals.palace(t);if(!b||b.nf||!b.nfw||W.time-b.nfw<DAY*3||(t.treasury||0)<1.2)continue;t.treasury-=1;b.nf=W.time;this.stats.floor++;const c=Folk.byId.get(t.chief);Folk.event(t,'In the palace of '+t.camp.name+' they laid a floor that sings under every foot. Nobody will come to '+(c?c.name:'the ruler')+' unheard again.','building')}},
  /* ---------- in time ---------- */
  tick(dt){this.L.length=0;for(const p of Folk.list)if(p.nin&&!p.dead&&p.nin.job)this.L.push(p);if(this.cups.length)this.drink();if(this.deaf.size>40)this.deaf.clear();
    for(const p of this.L){const J=p.nin.job,o=Folk.tribes.get(J.to);if(J.stage==='aboard'){this.sail(p,J,dt);continue}if(!o)continue;
      /* by day nobody near a town wears black */if(!J.dis&&!J.seen&&/^(go|lurk|back)$/.test(J.stage)){const h=hourAt();if(h>6&&h<19.5&&Math.hypot(o.camp.x-p.x,o.camp.y-p.y)<16)this.dress(J,'town')}else if(J.dis&&J.stage==='in'&&!J.sh&&J.k!=='van'){const h=hourAt();if(h>20||h<5)J.dis=''}
      if(J.stage==='in'||J.stage==='join'||J.sc===1){const e=this.eyes(p,J);this.dog(p,J);J.sus=Math.max(0,Math.min(1,(J.sus||0)+e[0]*dt*(J.stage==='join'?.16:1)-dt*(e[0]<.05?.16:.05)*(J.hd?2/* whoever does not stir is soon forgotten */:1)));if(e[1]&&J.sus>.3&&!J.al)this.look.set(e[1].id,['?',W.time+1.2])}else if(J.sus>0&&!/^(act|out)$/.test(J.stage))J.sus=Math.max(0,J.sus-dt*.1)}},
  step(sd){for(const p of this.L){if(p.dead||!p.nin)continue;const J=p.nin.job;if(!J)continue;if(p.jail||p.war){J.rf=null;J.sw=null;continue}if(J.rf)this.roof(p,J);else if(J.sw)this.swim(p,J);else if(J.stage==='aboard'&&p.aboard){const s=Sea.get(J.sh);if(s){p.x=p.tx=s.x;p.y=p.ty=s.y}}}this.acc+=sd;if(this.acc<.5)return;const a=this.acc;this.acc=0;this.tick(Math.min(a,2));this.day=(this.day||0)+a;if(this.day>DAY){this.day=0;this.floors()}},
  /* in plain words, for the panel */
  now(p,J){const o=Folk.tribes.get(J.to),at=o?' at '+o.camp.name:'',s=J.sh&&Sea.get(J.sh);if(J.rf)return J.rf.hid?'flat behind the ridge of a roof'+at:/leap|down/.test(J.rf.m)?'between two roofs'+at:'on the roofs'+at;if(J.sw)return'in the water, without a ripple';if(J.stage==='aboard')return'hidden among the cargo of the '+(s?s.name:'ship');if(J.stage==='join')return'walks with a caravan as '+(J.dis||'a carrier');if(J.sc===1)return'looks at the house by day, as '+(J.dis||'a pedlar');
    if(J.stage==='act')return'inside, and not a board has creaked';return J.k==='steal'?'paid to open a treasure chamber'+at:J.k==='spy'?'paid to listen under a roof'+at:J.k==='ship'?'paid for a ship'+at:J.k==='stow'?'paid for the cargo of a ship'+at:J.k==='van'?'paid for the packs of a caravan':''},
  why(p,J){if(J.rf&&J.k==='roam')return'Goes over the roofs of the town, for the sake of going.';if(J.stage==='back'||J.stage==='out'||J.k==='roam')return'';if(J.hd&&J.stage==='in')return'Somebody has looked up. Not a breath now.';if(J.stage==='lurk'&&J.sc!==1)return'';const s=this.now(p,J);return s?s[0].toUpperCase()+s.slice(1)+'.':''},
  WAYS:{blade:'a blade in the night',poison:'something in the cup',dart:'a dart out of the dark',fall:'a fall on the stairs'},
};
SAVE_MODS.Shadow=[()=>Shadow,'off acc L deaf look day CLOTHES WAYS PR REACH'];
{const E=EastWar,S=Shadow,on=p=>!S.off&&p.nin&&p.nin.job;
 const M=E.mark;E.mark=function(J){if(S.off||J.k==='burn'||J.k==='roam')return M.apply(this,arguments);const r=S.mark(J);return r===0?M.apply(this,arguments):r};
 const A=E.act;E.act=function(p,t,o,J,X){if(!S.off&&X&&S.act(p,t,o,J,X))return;if(!S.off&&J.k!=='burn'&&J.k!=='kill'){J.stage='back';return}return A.apply(this,arguments)};
 const K=E.masked;E.masked=function(p){return K.apply(this,arguments)&&!(on(p)&&p.nin.job.dis)};
 const D=E.end;E.end=function(p){const J=p.nin&&p.nin.job;if(J&&!S.off){if(!p.dead&&J.stage==='back'){try{S.deliver(p,J)}catch(e){console.error('Shadow.deliver',e)}if(J.done)S.learn(p,.03)}J.rf=null;J.sw=null}return D.apply(this,arguments)};
 const Y=E.why;E.why=function(p){const J=p.nin&&p.nin.job;return J&&!S.off&&S.why(p,J)||Y.apply(this,arguments)};
 const F=E.flee;E.flee=function(p,J){const in_=J.stage==='act';J.rf=null;J.sw=null;J.dis='';const r=F.apply(this,arguments);if(in_&&!S.off&&J.k!=='burn')S.away(p,J);return r};
 /* on the roofs nothing else is thought of; a blade from below does not reach them */
 const K2=E.work;E.work=function(p,t,c){const J=p.nin&&p.nin.job;if(J&&!S.off){if(J.rf&&!p.war&&!p.jail&&!p.ship){p.stand=0;p.warmth=Math.max(p.warmth,.45);return true}if(J.rr&&J.stage==='stay'&&!p.war){const g=J.rr;J.rr=0;if(S.mount(p,J,g,{end:'roam',rest:.6}))return true}}return K2.apply(this,arguments)};
 const L2=E.loiter;E.loiter=function(p,t,c){const r=L2.apply(this,arguments),J=p.nin.job;if(r&&J&&J.k==='roam'&&J.stage==='go'&&!S.off&&(c.hr>18||c.hr<5)&&!c.storm&&Math.random()<.6){const g=S.stroll(p,t);if(g){const d=Settle.door(Settle.byId.get(g.ids[0]));J.x=d[0];J.y=d[1];J.rr=g.ids;Folk.set(p,'shadow',d[0],d[1],0)}}return r};
 const O2=Outlaws.strike;Outlaws.strike=function(p,q){const J=q.nin&&q.nin.job;if(J&&J.rf&&J.rf.h>.7){p.cool=.9;return false}return O2.apply(this,arguments)};
 /* what is stolen falls with them */
 const L=E.fell;E.fell=function(p,J){const o=Folk.tribes.get(J.to);if(J.loot&&o&&!o.gone&&Math.hypot(p.x-o.camp.x,p.y-o.camp.y)<30){const{k,v}=J.loot;if(k==='coin')o.treasury=(o.treasury||0)+v;else Trade.add(o,k,v);J.loot=null}return L.apply(this,arguments)};
 const KW=DOINGS.kata.work;DOINGS.kata.work=function(p,t,dt){if(p.nin&&!S.off&&(p.nin.cr||0)<.5)p.nin.cr=(p.nin.cr||0)+dt*.0009;return KW.apply(this,arguments)}}
DV.on('worldReset',()=>Shadow.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G&&!Shadow.off&&!EastWar.off)Shadow.step(sd)});
;
