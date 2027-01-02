/* ---- src/sim/royals.js ---- */
'use strict';
/* ===== The king and the queen of the desert =====
   Drawn by the player of this world: the king, the queen, two palaces (content/royal_art.js). A medieval people of the desert whose ruler heads a noble
   house (nobles.js) has a king or a queen: the ruler, and whoever is married to the ruler.
     the palace   the ruling house wants more than a mansion. From SMALL people on it has the sandstone palace built (two courts, a gate with banners), and
                  when the realm has grown to GREAT people and the palace has stood some years, the great palace with the blue domes. Built by hands and
                  from stores like everything else; the crowd of builders is a little larger. It belongs to the seat, not to the family: when another house
                  comes to rule, it moves in and the old one takes the mansion. The mansion left behind goes to a noble family that has none.
     their day    they hold court on their thrones before the palace, are served their meals there from the stores of the people, walk among the houses, and
                  have their share in trade as all nobles have. They never run. At night they sleep in the palace.
     the guards   two stand beside the king and two beside the queen, always: men of the people taken into the royal guard, no longer in the ranks of the
                  army and with no other work. They walk at their sides, stand by the thrones, put themselves before a beast, and go to war only if their
                  king does. While the two sleep, one of each pair watches at the gate and the other sleeps inside; at midnight they change. Whoever falls
                  or grows old is replaced at once. A people of fewer than PAIRS has two guards in all; the queen then keeps by the king.
   State: t.roy={g:{personId:[guard,guard]}, own (palace), wait, at, n}; a guard carries p.rg = whom they guard, p.rgj = 0 or 1 (which side). */
const PALACES={palace_sand:{name:'Palace',foot:11.2,cost:{stone:30,wood:14},work:150},palace_grand:{name:'Great palace',foot:14,cost:{stone:54,wood:24},work:270}};
if(typeof ROYAL_ANIMS!=='undefined')for(const k in PALACES)if(CIV_SPRITES[k]&&!SKIN_ART.includes(k))SKIN_ART.push(k);
ROLE_NAME.rguard='Royal guard';Urban.TRADE.rguard=.03;
const Royals={
  SMALL:18,GREAT:40,PAIRS:16,acc:0,
  on(){return!!CIV_SPRITES.palace_sand},
  /* are there people enough for a guard of the second one too */
  two(t){return t.members.size>=this.PAIRS},
  /* the king and the queen of a people: the ruler first */
  pair(t){const N=t&&t.nob;if(!N||!Nobles.land(t))return[];const c=Folk.byId.get(t.chief);if(!c||c.dead||!c.nb||c.age<16||c.tribe!==t.id)return[];const m=Folk.byId.get(c.partner);return m&&!m.dead&&m.nb===c.nb&&m.tribe===t.id&&m.age>=16&&m.sex!==c.sex?[c,m]:[c]},
  is(p){if(!p||!p.nb||p.dead||p.age<16)return false;const t=Folk.tribes.get(p.tribe);if(!t||!t.nob||!Nobles.land(t))return false;if(p.id===t.chief)return true;const c=Folk.byId.get(t.chief);return!!c&&!c.dead&&c.partner===p.id&&c.nb===p.nb&&c.sex!==p.sex},
  title(p){return p.sex==='F'?'queen':'king'},
  /* ---------- the palace ---------- */
  pal(b){return!!b&&!b.gone&&/^palace_/.test(b.skin||'')},
  palace(t){return t&&Settle.of(t).find(b=>this.pal(b)&&b.done&&!b.abandoned)||null},
  want(t){const n=t.members.size,b=this.palace(t);if(!b)return n>=this.SMALL?'palace_sand':'';return b.skin==='palace_sand'&&CIV_SPRITES.palace_grand&&(t.era||1)>=4&&n>=this.GREAT&&W.time-(b.built||0)>YEAR*4?'palace_grand':''},
  bdef(k){const P=PALACES[k],d=SHELTER.noble_house;return Object.assign({},d,{name:P.name,foot:P.foot,big:1,cost:P.cost,work:P.work,cap:16,fn:'The palace of the ruler: the thrones stand in the court before the gate, the royal family lives inside, and the guard never leaves the door.'})},
  /* asked before the houses of the nobles are seen to (Nobles.build) */
  house(t,N){const R=N.F.find(F=>F.rul);if(!R||!this.on())return;const Y=t.roy||(t.roy={g:{}});let pj=N.pj&&Settle.byId.get(N.pj);
    if(pj&&pj.done&&this.pal(pj)&&pj.tribe===t.id){N.pj=0;const old=Settle.of(t).find(b=>b!==pj&&this.pal(b)&&b.done);this.enter(t,R,pj,old);return}
    if(!pj){const q=Settle.of(t).find(b=>this.pal(b)&&!b.done);if(q){N.pj=q.id;q.nobF=R.id;pj=q}}   /* one was begun under the ruler before */
    const b=this.palace(t);if(b&&R.b!==b.id){this.enter(t,R,b,null);return}
    if(pj&&!pj.done&&!this.pal(pj)&&pj.nobF===R.id&&(pj.prog||0)<.6&&!b&&this.want(t)&&W.time>=(Y.wait||0)&&Econ.days(t)>=1.2&&!t.moving&&[1,.9,.82,.74,.65].some(f=>this.site(t,PALACES.palace_sand.foot*f))){/* the mansion begun for the ruler is given up for a palace */for(const q in pj.got||{})t.res[q]=(t.res[q]||0)+pj.got[q];Settle.remove(pj);N.pj=0;pj=null}
    if(pj||t.moving||W.time<(Y.wait||0)||Econ.days(t)<1.2||typeof Siege!=='undefined'&&Siege.shut(t))return;if(N.F.length>1&&N.F.some(F=>!Nobles.house(F))&&b&&!((N.wait||0)>W.time))return;   /* the other houses first, unless there is no ground for them */
   
    const k=this.want(t);if(!k)return;const d=this.bdef(k);let xy=null,re=0;this.great3=k==='palace_grand';/* one size at a time, the next one at the next asking: looking for all of them at once took half a second */const Fs=k==='palace_grand'?[1,.9,.82,b.bdef&&b.bdef.foot?Math.max(.72,b.bdef.foot/PALACES[k].foot):.78,...(b.bdef&&b.bdef.foot<PALACES[k].foot*.72?[Math.max(.58,b.bdef.foot*1.07/PALACES[k].foot)]:[])/* in a town so full that nothing larger fits: on the ground of the old one, a little beyond its walls */]:[1,.9,.82,.74,.65],si=(Y.sz|0)%Fs.length;{const f=Fs[si];d.foot=+(PALACES[k].foot*f).toFixed(1);xy=this.site(t,d.foot);const Z=!xy&&b&&this.fits(t,b,d.foot);if(Z){xy=[b.x,b.y];xy.Z=Z;re=1}}   /* where the ground is tight it is built a little smaller */
    this.great3=false;Y.sz=0;if(!xy&&si+1<Fs.length){Y.sz=si+1;return}if(!xy){Y.wait=W.time+DAY*(b?24:9);return}
    if(re){for(const q in Settle.def(b).cost)t.res[q]=(t.res[q]||0)+Settle.def(b).cost[q]*.6;R.b=0;Settle.remove(b)}
    const gone=this.clear(t,xy.Z);
    const keep=t.project,h=Folk.byId.get(R.h),n=Settle.start(t,'noble_house',k==='palace_grand'?'the realm has outgrown its palace':'the ruler of '+t.members.size+' people wants a palace',{xy,skin:k,bdef:d});t.project=keep;if(!n){Y.wait=W.time+DAY*8;return}
    n.nobF=R.id;N.pj=n.id;if(h)Folk.note(h,'Had the building of a '+(k==='palace_grand'?'great ':'')+'palace begun');Folk.event(t,(h?h.name:'The ruler')+' of the '+t.name+' ordered a '+(k==='palace_grand'?'great palace with domes':'palace')+' to be built'+(re?' where the old one had stood':'')+'.'+(gone?' '+(gone>1?cap(['','','two','three','four','five','six','seven','eight','nine'][gone]||String(gone))+' buildings':'One building')+' had to make way; the timber was given back to those they belonged to.':''),'settlement')},
  /* by a street in the high quarter if it can be (nobles.js), else on any level ground near the town */
  /* firm ground under the whole of it (the picture stands on a square of the map); up to nearly half may be a slope, which is dug level */
  ground(x,y,foot,o){const h=o?this.half(o):0,[ox,oy]=o?Settle.centre(o):[0,0];const[cx,cy]=Settle.centre({x,y,kind:'noble_house',bdef:{foot}}),k=foot*.354,N=W.N;if(cx-k<3||cy-k<3||cx+k>N-3||cy+k>N-3)return false;let st=0;
    for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const X=cx+a/3*k,Y=cy+b/3*k,i=(Y|0)*N+(X|0);if(o&&Math.max(Math.abs(X-ox),Math.abs(Y-oy))<h+.3)continue;if(!Folk.ok(X,Y)||Eco.Wet[i]||W.H[i]<W.sea||W.Vo[i]>.05||Eco.Ac[i]>2)return false;if(Eco.Ac[i]>1&&++st>22)return false}
    if(W.oases&&W.oases.length){const oz=oasisNear(x,y);if(oz&&oz.d<oz.o.rs+foot*.5+.2)return false}
    return!(Hydro.falls&&Hydro.falls.some(f=>Math.hypot(f.x-x,f.y-y)<k+1.6))},
  /* a building in the way: both stand on squares of the map; behind the palace a little more air, or it hides them */
  close(b,x,y,foot){const a=b.x-x,c=b.y-y,k=((b.kind==='field'?2.4:Settle.wide(b)||1)+foot)*.354+.55;return Math.max(Math.abs(a),Math.abs(c))<k+(a+c<0?.9:0)},
  /* is there room for the thrones, the guards and a way to them before the gate */
  open(x,y,foot,t,k,Z){const c=t.camp,reg=Eco.region(c.x,c.y);for(const m of k?[0]:[0,1]){const b={x,y,mir:m,skin:'palace_sand',kind:'noble_house',bdef:{foot}};for(const[d,u]of[[-2.3,0],[-1.4,0],[0,0],[1.4,0],[2.3,0],[0,-1.4],[-1.4,-1.4],[1.4,-1.4]]){const s=this.court(b,d,u);if(!Folk.ok(s[0],s[1])||Eco.region(s[0],s[1])!==reg||Eco.Hole&&Eco.Hole[(s[1]|0)*W.N+(s[0]|0)]||u<=0&&Settle.list.some(q=>!q.gone&&!(Z&&Z.includes(q))&&Math.abs(q.x-s[0])<4&&Math.abs(q.y-s[1])<4&&!this.pal(q)&&Math.max(Math.abs(q.x-s[0]),Math.abs(q.y-s[1]))<(q.kind==='field'?2.4:Settle.wide(q)||1)*.354+.25))return false}}return true},
  site(t,foot){const n=Nobles.site(t,foot);if(n&&Math.hypot(n[0]-t.camp.x,n[1]-t.camp.y)<foot*.5+9&&this.open(n[0],n[1],foot,t))return n;const k=this.site2(t,foot,0)||this.site2(t,foot,1)||this.site2(t,foot,2);if(k)return k;if((foot<8.6&&!this.palace(t)||this.great3)&&t.members.size>=30){const q=this.site2(t,foot,3);if(q)return q}return(n&&Math.hypot(n[0]-t.camp.x,n[1]-t.camp.y)<foot*.5+13&&this.open(n[0],n[1],foot,t,1)?n:null)},
  site2(t,foot,one){const c=t.camp,reg=Eco.region(c.x,c.y),B=Settle.list.filter(b=>!b.gone&&Math.abs(b.x-c.x)<46&&Math.abs(b.y-c.y)<46);let best=null,bs=-1e9;const own=Settle.of(t).length,max=one>2?Math.max(4,Math.min(t.members.size>=90?12:9,own/3.5)):t.fort&&t.fort.box?6:3;
    for(let r=foot*.5+3,A=one>2?46:30;r<foot*.5+13;r+=one>2?.45:.7)for(let k=0;k<A;k++){const a=(k+(r%1))/A*6.283,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.8;if(Eco.region(x,y)!==reg&&Eco.region(x,y+.6)!==reg||!this.ground(x,y,foot)||typeof Fort!=='undefined'&&Fort.blocks(x,y,one>1?foot*.4+.3:foot*.45+.8)||t.holy&&Sanctum.inside(t.holy,x,y,foot*.5+(one>1?0:.5))||(t.graves||[]).some(g=>Math.hypot(g.x-x,g.y-y)<foot*.5+.6))continue;const Z=B.filter(b=>this.close(b,x,y,foot));if(Z.length&&(one<2||Z.length>max||Z.some(b=>!this.ruin(b)&&(b.tribe!==t.id||!(one>2?this.yields(t,b):this.poor(b)))))||!this.open(x,y,foot,t,one,Z))continue;const s=-r-Math.random()-Z.length*4;if(s>bs){bs=s;best=[x,y];best.Z=Z}}return best},
  /* a town so full that no ground is free anywhere, great enough that its ruler has the word: what can be built again elsewhere makes way too (pens, fields, workshops, the ruler's own mansion);
     never what is holy, the seat of the council, stores, wells, the works of the army and the houses of other nobles */
  ruin(b){return(b.abandoned||!Folk.tribes.has(b.tribe))&&!b.pier&&!b.natural&&!/^(wonder|temple|well)$/.test(SHELTER[b.kind].cat)&&!b.nobF},
  yields(t,b){const c=SHELTER[b.kind].cat,R=t.nob&&t.nob.F.find(F=>F.rul);return this.poor(b)||t.members.size>=90&&/^(storage|hall|guild|mill)$/.test(c)&&!/^(village_hall|library|university|black_tower|clock_tower)$/.test(b.kind)||/^(pen|farm|workshop|market)$/.test(c)&&!b.pier&&!/^(cave_mine|shipyard|power_house|factory)$/.test(b.kind)||c==='military'&&/^(archery_butts|training_ground)$/.test(b.kind)||b.kind==='noble_house'&&!!R&&(R.b===b.id||b.nobF===R.id&&!b.done)},
  /* houses that can make way: those of common people, no works and no holy things */
  poor(b){return SHELTER[b.kind].cat==='shelter'&&!/^(noble_house|chief_lodge|priest_house|farmstead)$/.test(b.kind)&&!b.pier&&!b.natural||/^(midden|drying_rack|hay_shelter|coop)$/.test(b.kind)},
  clear(t,Z){for(const b of Z||[]){if(b.tribe===t.id)for(const q in Settle.def(b).cost||{})t.res[q]=(t.res[q]||0)+Settle.def(b).cost[q]*.7;if(t.project===b.id)t.project=0;if(b.kind==='noble_house'&&t.nob)for(const F of t.nob.F)if(F.b===b.id)F.b=0;Settle.remove(b)}return Z?Z.length:0},
  /* the larger one where the old one stands; the houses that crowd it make way */
  fits(t,o,foot){if(!this.ground(o.x,o.y,foot,o)||typeof Fort!=='undefined'&&Fort.blocks(o.x,o.y,foot*.4))return null;const Z=Settle.list.filter(b=>b!==o&&!b.gone&&this.close(b,o.x,o.y,foot-1.2));return Z.length>(t.members.size>=90?9:6)||Z.some(b=>!this.ruin(b)&&(b.tribe!==t.id||!this.yields(t,b)))?null:Z},
  /* the ruling house moves in; whoever lived there of another house takes the home they leave */
  enter(t,R,b,old){const was=Nobles.house(R),N=t.nob,G=N.F.find(F=>F!==R&&F.b===b.id),h=Folk.byId.get(t.chief)||Folk.byId.get(R.h),first=!b.palT;R.b=b.id;b.nobF=R.id;b.palT=b.palT||W.time;Nobles.hold(R,b);if(G){G.b=was&&was!==b&&!this.pal(was)?was.id:0;if(G.b){was.nobF=G.id;Nobles.hold(G,was)}}
    if(old&&old!==b){for(const q in Settle.def(old).cost)t.res[q]=(t.res[q]||0)+Settle.def(old).cost[q]*.5;Settle.remove(old)}
    Folk.event(t,first?'The '+(b.skin==='palace_grand'?'great palace':'palace')+' of '+t.camp.name+' was finished. '+(h?h.name:'The ruler')+', '+(h?this.title(h):'king')+' of the '+t.name+', moved in'+(old?', and the old one was taken down for its stones':'')+'.':'The house of '+R.nm+' rules now, and moved into the palace of '+t.camp.name+'.','settlement');if(first&&typeof History!=='undefined')History.add(t,'The '+(b.skin==='palace_grand'?'great palace':'palace')+' of '+t.camp.name+' was built.','building');
    if(h)Folk.note(h,first?'Moved into the new palace':'Moved into the palace');Settle.homes(t,Folk.member(t),Settle.of(t))},
  /* the court before the gate: d cells to the right along the wall, u cells back towards it */
  court(b,d,u){const[x,y]=Nobles.yard(b,0),m=b.mir?-1:1;if(this.pal(b))return m>0?[x+d,y-u]:[x-u,y-d];d*=.8;return m>0?[x-u,y-d]:[x+d,y-u]},
  home(p){const F=Nobles.fam(p);return F?Nobles.house(F):null},
  /* where the thrones stand: king and queen side by side */
  throne(p,b){const t=Folk.tribes.get(p.tribe),two=this.pair(t).length>1,d=two?(p.sex==='F'?1.4:-1.4):0;for(const u of[0,.4,-.3]){const s=this.court(b,d,u);if(Folk.ok(s[0],s[1]))return s}return null},
  seated(p){if(!/^(throne|nobsit)$/.test(p.state)||p.moving)return false;const b=this.home(p),s=b&&this.throne(p,b);return!!s&&Math.hypot(s[0]-p.x,s[1]-p.y)<.75},
  /* the ground a palace stands on: nobody walks through its walls, nothing grows on it or hides its court */
  BIG:/^(palace_|yard_)/,
  half(b){return Settle.wide(b)*.354},
  solid(b){return!b.gone&&b.done&&/^palace_/.test(b.skin||'')},
  over(b,x,y,h){const[cx,cy]=Settle.centre(b),a=x-cx,c=y-cy,k=this.half(b);if(Math.max(Math.abs(a),Math.abs(c))<k+(a>c!==!!b.mir||!this.pal(b)?.6:2.6))return true;return h>1.2&&a+c>0&&a+c<2*k+3+h*1.7&&Math.abs(a-c)<2*k+3},
  wipe(b){const V=W.veg,N=W.N,r=this.half(b)+7;if(!V||!V.cell)return;const hit=new Set();for(let y=Math.max(0,(b.y-r)|0);y<=Math.min(N-1,(b.y+r)|0);y++)for(let x=Math.max(0,(b.x-r)|0);x<=Math.min(N-1,(b.x+r)|0);x++){const i=y*N+x;for(const L of[V.cell,V.pcell]){const a=L&&L[i];if(!a)continue;const keep=a.filter(t=>{const D=DV.trees[t.d];if(this.over(b,t.x,t.y,D&&!D.prop?D.h*(t.s||1):0)){t.dead=1;hit.add(V.chunkOf(x,y));return false}return true});if(keep.length<a.length)L[i]=keep.length?keep:null}}for(const ch of hit)if(ch){ch.trees=ch.trees.filter(t=>!t.dead);ch.ver++;ch.sorted=false}},
  /* ---------- the guard ---------- */
  fit(p,t){return p&&!p.dead&&p.tribe===t.id&&p.sex==='M'&&p.age>=17&&p.age<52&&!p.nb&&!p.rg&&!p.thrall&&!p.chain&&!p.slv&&!p.sick&&p.hp>.55&&p.id!==t.chief&&p.id!==t.shaman&&!p.novice&&!p.vamp&&!/^(shaman|priest|smith)$/.test(p.role)&&Doings.free(p)},
  keep(p,t,r){return!!p&&!p.dead&&p.tribe===t.id&&p.rg===r.id&&!p.nb&&p.age<64&&p.hp>.3&&!p.thrall&&!p.chain&&!p.slv&&!p.jail&&!p.risen&&!p.vamp&&!p.trade&&!p.ship&&!p.trip&&!p.pilgrim&&!p.refuge&&!p.crew&&!p.away},
  best(t){const L=Folk.member(t,p=>this.fit(p,t));const v=p=>(p.sol?(p.sol.full?2:.8)+(p.sol.xp||0)*2:0)+(p.trait.brave||.5)*1.2+(p.trait.loyalty||.5)*1.2+(p.age>=20&&p.age<42?.6:0)+(/^(warrior|hunter|guard)$/.test(p.role)?.5:0)-(p.id===(t.council&&t.council.marshal)?9:0)-(p.war?9:0);return L.sort((a,b)=>v(b)-v(a))[0]||null},
  dismiss(p){p.rg=0;p.rgj=0;if(p.base==='rguard')p.base='gatherer';if(p.role==='rguard')p.role='gatherer';if(p.state==='rguard')Folk.done(p);p.sprRole=''},
  watch(t){const R=this.pair(t),Y=t.roy;if(!R.length){if(Y&&Object.keys(Y.g).length){for(const k in Y.g)for(const i of Y.g[k]){const p=Folk.byId.get(i);if(p&&p.rg)this.dismiss(p)}Y.g={}}return}
    const y=Y||(t.roy={g:{}}),two=this.two(t),G={};
    for(const k in y.g)if(!R.some(r=>r.id==k)){/* a new ruler takes over the guard of the old */const n=R.find(r=>!y.g[r.id]&&!G[r.id]&&(two||r===R[0]));for(const i of y.g[k]){const p=Folk.byId.get(i);if(!p||p.rg!=k)continue;if(n){p.rg=n.id;(G[n.id]||(G[n.id]=[])).push(i)}else this.dismiss(p)}}
    R.forEach((r,a)=>{const L=(G[r.id]||y.g[r.id]||[]).filter(i=>this.keep(Folk.byId.get(i),t,r));for(const i of G[r.id]||y.g[r.id]||[])if(!L.includes(i)){const p=Folk.byId.get(i);if(p&&p.rg===r.id)this.dismiss(p)}
      if(a&&!two){for(const i of L)this.dismiss(Folk.byId.get(i));G[r.id]=[];return}
      while(L.length<2){const p=this.best(t);if(!p)break;if(p.sol)Military.discharge(t,p,'Taken into the royal guard');p.rg=r.id;p.base='rguard';p.role='rguard';p.sprRole='';Folk.dress(p,t);if(p.state!=='sleep')Folk.done(p);L.push(p.id);y.n=(y.n||0)+1;Folk.note(p,'Taken into the guard of '+r.name+', '+this.title(r)+' of the '+t.name);if(!y.told){y.told=1;Folk.event(t,'Two guards walk beside the '+this.title(R[0])+' of the '+t.name+' from now on, wherever '+(R[0].sex==='F'?'she':'he')+' goes.','politics')}}
      /* each keeps to a side */L.forEach((i,j)=>{const p=Folk.byId.get(i);p.rgj=j});G[r.id]=L});
    y.g=G;const b=this.home(R[0]);if(b)for(const k in G)for(const i of G[k]){const p=Folk.byId.get(i);if(p&&p.home!==b.id){const o=p.home&&Settle.byId.get(p.home);if(o&&o.res)o.res=o.res.filter(q=>q!==p.id);p.home=b.id;if(b.res&&!b.res.includes(p.id))b.res.push(p.id)}}},
  guards(p){const t=Folk.tribes.get(p.tribe),y=t&&t.roy,L=y&&y.g[p.id]||[];return L.map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead)},
  /* are the two of them out of sight, in a house or on a road where nobody can follow */
  gone(r){return!!(r.ship||r.trade||r.trip||r.refuge||r.jail)},
  /* where a guard belongs just now: [x, y, which way they look, how] */
  post(p,r,t){const j=p.rgj?1:-1,R=this.pair(t),q=r===R[0]||r.sex==='M'&&R.length<2,b=this.home(r),in_=r.inside&&Settle.byId.get(r.inside)||(this.gone(r)?b:null);
    if(in_){/* at the gate, one on each side; the king's men on the left */const D=Settle.door(in_),big=this.pal(in_)?.62:.5,k=r.sex==='F'?1:-1,one=this.asleep(r),d=(one?k:j)*(big+(one||R.length<2?0:k*j>0?.55:0));return[D[0]+d+.3,D[1]-d+.3,d<0?-1:1,'gate']}
    if(this.seated(r)&&b){/* by the thrones: one on each side of each, or, when there are only two, one at each end */const o=R.length>1?(r.sex==='F'?1:-1):0,pairs=this.two(t),at=o*1.4+(o&&!pairs?(j>0?-o*2.35:o*.95):j*.95),s=this.court(b,at,.12);return[s[0],s[1],at<0?1:-1,'court']}
    const u=.1,d=j*.6;return[r.x+d-u,r.y-d-u,r.face,'side']},
  asleep(r){return r.state==='sleep'||!!r.inside&&Folk.ctx&&Folk.ctx.night},
  /* which of the pair sleeps now: before midnight the second, after it the first */
  turn(){const h=hourAt();return h>=18||h<.75?1:0},
  /* faster when behind, never ahead of the one they walk with */
  pace(p){const r=Folk.byId.get(p.rg);if(!r||p.state!=='rguard')return 1;if(!r.moving)return 1.15;return Math.max(.75,Math.min(1.75,1+(Math.hypot(p.tx-p.x,p.ty-p.y)-.5)*.9))},
  aim(p,r,t){const q=this.post(p,r,t);p.rgf=q[2];p.rgm=q[3];let x=q[0],y=q[1];if(r.moving&&q[3]==='side'){/* a step ahead, so that the walk does not stutter */const v=r.xw&&r.xw.length?r.xw[0]:r.path&&r.path.length?r.path[0]:[r.tx,r.ty],a=v[0]-r.x,b=v[1]-r.y,l=Math.hypot(a,b)||1,k=Math.min(.5,l);x+=a/l*k;y+=b/l*k}
    if(!Folk.ok(x,y)){x=r.x-.2;y=r.y-.2;if(!Folk.ok(x,y)){x=r.x;y=r.y}}return[x,y]},
  /* asked before everything else */
  drive(p,t,c){if(!p.rg)return false;const r=Folk.byId.get(p.rg);if(!t||!r||r.dead||r.tribe!==t.id||!this.is(r)){this.dismiss(p);if(t&&t.roy)this.watch(t);return false}
    if(!Doings.free(p))return false;if(p.carry>0)p.carry=0;
    /* bread and water: from the stores when they are at home, from bag and skin on the way */
    const near=Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<9||p.home&&Math.hypot((Settle.byId.get(p.home)||p).x-p.x,(Settle.byId.get(p.home)||p).y-p.y)<6;if(near)p.rgs=2.5;if(p.hunger>.3&&t.store>.4){const k=Math.min(p.hunger-.05,.3,t.store*.3);if(near||p.rgs>k){t.store-=k;p.hunger-=k;if(!near)p.rgs-=k}}if(p.thirst>.3&&(near&&(b=>b&&b.done)(Settle.byId.get(p.home))||p.rgs>.3||Eco.atWater(Folk.idx(p)))){if(!near)p.rgs-=.3;p.thirst=.04}
    if(p.thirst>.6||p.hunger>.8)return false;
    /* a beast, or whoever means harm, near the one they guard */
    const z=Folk.danger(r)||Folk.danger(p);if(z&&Math.hypot(z.x-r.x,z.y-r.y)<5&&p.hp>.3){if(p.state!=='defend'){p.inside=0;Folk.set(p,'defend',z.x,z.y,1);p.tgt=z.id}return true}
    if(p.state==='defend'){if(p.stT<4)return false;Folk.done(p)}
    const b=r.inside&&Settle.byId.get(r.inside)||null;
    if(this.asleep(r)||b&&p.energy<.12){const pr=this.guards(r),mine=p.rgj===this.turn()||pr.length<2&&p.energy<.2;if(b&&mine){if(p.state==='sleep'&&p.inside===b.id)return true;const D=Settle.door(b);if(Math.hypot(D[0]-p.x,D[1]-p.y)<1.6){Folk.set(p,'sleep');p.inside=b.id}else this.go(p,r,t);return true}
      if(!b&&mine&&p.energy<.6&&r.state==='sleep'){if(p.state!=='sleep'&&Math.hypot(p.x-r.x,p.y-r.y)<1.6)Folk.set(p,'sleep');else if(p.state!=='sleep')this.go(p,r,t);return true}}
    if(p.state==='sleep'){p.inside=0;Folk.done(p)}
    this.go(p,r,t);return true},
  go(p,r,t){const q=this.aim(p,r,t),d=Math.hypot(q[0]-p.x,q[1]-p.y);p.inside=0;if(p.state!=='rguard'||d>3.5&&!(p.path&&p.path.length)&&!(p.xw&&p.xw.length)){Folk.set(p,'rguard',q[0],q[1],d>3)}else p.run=d>3?1:0},
  work(p,t,dt){const r=Folk.byId.get(p.rg);if(!t||!r||r.dead){Folk.done(p);return}const far=Math.hypot(r.x-p.x,r.y-p.y);
    /* on their feet all day; standing the watch does not wear them out as work does */p.energy=Math.min(1,p.energy+dt/DAY*(p.moving?.35:.7));p.warmth=Math.max(p.warmth,.5);
    if(!(p.path&&p.path.length&&far>3.5)&&!(p.xw&&p.xw.length)){const q=this.aim(p,r,t);if(Math.hypot(q[0]-p.tx,q[1]-p.ty)>(p.moving||r.moving?.04:.3)){p.tx=cl(q[0],.5,W.N-.5);p.ty=cl(q[1],.5,W.N-.5);if(p.path)p.path=null}}
    if(far<2.4)p.run=0;if(!p.moving&&p.rgf)p.face=p.rgf},
  /* ---------- the day of the king and the queen ---------- */
  /* hungry: they do not go to the fire of the people for a bowl, the meal is served at the throne */
  /* the night belongs to the palace: whatever they were at, they go home for it, and stay in bed till morning */
  bed(p,t,c){if(p.nb&&p.inside&&t&&p.inside===p.home&&this.is(p)){/* indoors they lack nothing the stores have */if(p.thirst>.35)p.thirst=.05;if(p.hunger>.4&&t.store>1){const k=Math.min(p.hunger-.1,t.store*.2);t.store-=k;p.hunger-=k}}
    if(!p.nb||c.hr<17.5&&c.hr>=5.6||!t||t.moving||p.trade||p.war||p.ship||p.trip||p.couch||!this.is(p)||!Doings.free(p)||t.rite&&c.hr>=22&&c.hr<23.6)return false;const b=this.home(p);if(!b)return false;
    if(p.inside===b.id&&p.state==='sleep')return p.hunger<.8;
    const D=Settle.door(b),d=Math.hypot(D[0]-p.x,D[1]-p.y);/* they walk slowly: whoever is far from the palace sets out so early that the gate is reached by the time to sleep */if(c.hr<22&&c.hr>=5.6&&(d<3||c.hr<22-Math.min(4.5,d*.42)))return false;
    if(p.thirst>(d<9?.86:.65)||Folk.danger(p)||c.storm&&d>14)return false;if(d<1.5){Folk.set(p,'sleep');p.inside=b.id;return true}if(d>30||!Folk.ok(D[0]+.3,D[1]+.3)||Eco.region(D[0]+.3,D[1]+.3)!==Eco.region(p.x,p.y))return false;if(p.state!=='nobhome')Folk.set(p,'nobhome',D[0]+.3,D[1]+.3);return true},
  dine(p,t,c){if(!p.nb||p.hunger<.34||!t||!this.is(p)||!Doings.free(p)||c.storm||c.hr<6||c.hr>=21||t.store<Math.max(1,t.members.size*.2)||p.thirst>.6||t.moving)return false;const b=this.home(p);if(!b||p.inside||Math.hypot(b.x-p.x,b.y-p.y)>18||Folk.danger(p))return false;const s=this.throne(p,b);if(!s||Eco.region(s[0],s[1])!==Eco.region(p.x,p.y))return false;if(p.state==='throne')return true;Folk.set(p,'throne',s[0],s[1]);p.satT=0;return true},
  idea(p,t,c){if(!this.is(p))return false;const b=this.home(p),day=c.hr>=6.5&&c.hr<20,go=(st,x,y)=>{if(!Folk.ok(x,y)||Eco.region(x,y)!==Eco.region(p.x,p.y))return false;Folk.set(p,st,x,y);return true},c0=Folk.byId.get(t.chief);
    /* a queen (or king) without guards of her own keeps by the other */
    if(p!==c0&&!this.two(t)&&c0&&!c0.inside&&!this.gone(c0)&&!c0.war&&!this.seated(c0)&&day){if(go('royalwalk',c0.x+.7,c0.y+.5))return true}
    if(!b||!day||c.storm)return false;const r=Math.random(),o=this.pair(t).find(q=>q!==p),s=this.throne(p,b);
    if(s&&(p.hunger>.24&&t.store>1||r<(o&&this.seated(o)?.72:.46))&&go('throne',s[0],s[1]))return true;
    if(r>.7&&W.time-(p.tourT||-99)>DAY*.2){const L=Settle.of(t).filter(q=>q.done&&!q.abandoned&&q!==b&&!q.natural&&Math.hypot(q.x-b.x,q.y-b.y)<24),q=L[Math.floor(Math.random()*L.length)];if(q){const d=Settle.door(q);if(go('royalwalk',d[0]+.8,d[1]+.8)){p.tourT=W.time;p.tgt=q.id;return true}}}
    return false}
};
Doings.add('rguard',{name:'Guarding',commit:0,work(p,t,dt){Royals.work(p,t,dt)},why(p){const r=Folk.byId.get(p.rg);return r?'Never more than two steps from '+r.name+'. '+(p.rgm==='gate'?'The gate is theirs until the other comes.':'That is the whole of their work.'):''}});
Doings.add('throne',{name:'On the throne',commit:14,work(p,t,dt){if(!Folk.arrived(p,.5)){if(p.stT>60)Folk.done(p);return}if(!p.satT||p.satT>p.stT){p.satT=p.stT;p.meal=0}p.face=p.sex==='F'?1:-1;p.energy=Math.min(1,p.energy+dt*.006);p.thirst=Math.max(0,p.thirst-dt*.05);
    if(!p.meal&&p.hunger>.22&&t&&t.store>t.members.size*.2){p.meal=1;p.mealT=p.stT}if(p.meal){const k=Math.min(p.hunger,dt*.06,t?t.store:0);if(t)t.store-=k;p.hunger-=k;if(p.stT-p.mealT>13&&p.hunger<.08||p.stT-p.mealT>30||!k&&p.stT-p.mealT>13)p.meal=0}
    if(!p.meal&&p.stT-p.satT>(p.id%9)+20){p.satT=0;Folk.done(p)}},why:p=>p.meal?'The meal is brought to the throne.':'Whoever wants something of the '+Royals.title(p)+' knows where to find '+Doings.him(p)+'.'});
Doings.add('royalwalk',{name:'Walking through the town',commit:12,work(p){if(Folk.arrived(p,.6)){const b=p.tgt&&Settle.byId.get(p.tgt);if(b)p.face=(b.x-b.y)<(p.x-p.y)?1:-1;if(p.stT>9){p.tgt=0;Folk.done(p)}}else if(p.stT>60)Folk.done(p)},why:()=>'To see with their own eyes how the people live. The guards see everything else.'});
{Doings.drives.unshift((p,t,c)=>Royals.drive(p,t,c)||Royals.bed(p,t,c)||Royals.dine(p,t,c));Doings.ideas.unshift((p,t,c)=>Royals.idea(p,t,c));
 const B=Nobles.build;Nobles.build=function(t,n){Royals.house(t,n);const r=B.apply(this,arguments);Royals.watch(t);return r};
 /* the palace is for the ruler; the other houses do not take it when it stands empty */
 const D=Nobles.drop;Nobles.drop=function(t){const r=D.apply(this,arguments);Royals.watch(t);return r};
 const P=Nobles.place;Nobles.place=function(p,F,b){if(Royals.is(p)){const s=Royals.throne(p,b);if(s&&Eco.region(s[0],s[1])===Eco.region(p.x,p.y))return s}return P.apply(this,arguments)};
 const A=Nobles.airy;Nobles.airy=function(p){return!Royals.is(p)&&A.apply(this,arguments)};
 const L=Nobles.leader;Nobles.leader=function(t){const p=L.apply(this,arguments);return p&&Royals.is(p)?null:p};
 const E=Econ.assign;Econ.assign=function(t,ppl){if(t.roy)for(const p of ppl)if(p.rg)p.base='rguard';return E.apply(this,arguments)};
 const R=Tech.dressRole;Tech.dressRole=function(role,era,sex){return R.call(this,role==='rguard'?'guard':role,era,sex)};
 const M=Military.fit;Military.fit=function(p){return!p.rg&&M.apply(this,arguments)};
 /* the crown does not go down into mines, out with the nets or into the unknown, and neither do its guards */
 const JF=Journey.free;Journey.free=function(p){return!p.rg&&!Royals.is(p)&&JF.apply(this,arguments)};
 const SH=Sea.hands;Sea.hands=function(t,ppl,n,o){return SH.call(this,t,t.roy?ppl.filter(p=>!p.rg&&(o&&o.war||!Royals.is(p))):ppl,n,o)};
 const MP=Mining.party;Mining.party=function(t,ppl){return MP.call(this,t,t.roy?ppl.filter(p=>!p.rg&&!Royals.is(p)):ppl)};
 /* to war only with their king */
 const W1=War.able;War.able=function(p,t){if(p.rg){const r=Folk.byId.get(p.rg);return!!r&&!!r.war&&W1.apply(this,arguments)}return W1.apply(this,arguments)};
 const W2=War.band;War.band=function(att){const F=W2.apply(this,arguments);if(att.roy)for(const p of F.slice())if(att.roy.g[p.id])for(const q of Royals.guards(p))if(!F.includes(q)&&q.hp>.4&&!q.war)F.push(q);return F};
 const T=Settle.tick;Settle.tick=function(t){const r=T.apply(this,arguments);if(t.roy&&t.builders)for(const k in t.roy.g)for(const i of t.roy.g[k])t.builders.delete(i);return r};
 const FL=Fort.labour;Fort.labour=function(t,ppl){return FL.call(this,t,t.roy?ppl.filter(p=>!p.rg):ppl)};
 const H=Settle.homes;Settle.homes=function(t){const G=t.roy?Object.keys(t.roy.g).flatMap(k=>t.roy.g[k]):[];if(!G.length)return H.apply(this,arguments);const a=[...arguments];a[1]=a[1].filter(p=>!p.rg);const r=H.apply(this,a);const R=Royals.pair(t)[0],b=R&&Royals.home(R);for(const i of G){const p=Folk.byId.get(i);if(!p||!p.rg)continue;if(b){p.home=b.id;if(b.res&&!b.res.includes(i))b.res.push(i)}}return r};
 const V=Polity.title;Polity.title=function(t,p){return t&&p&&p.id===t.chief&&t.roy&&Royals.palace(t)&&Royals.is(p)?Royals.title(p):V.apply(this,arguments)};
 /* whoever falls beside the king is replaced before the day is over */
 const K=Folk.die;Folk.die=function(p){const rg=p.rg,roy=p.nb&&Royals.is(p),t=Folk.tribes.get(p.tribe),r=K.apply(this,arguments);if(p.dead&&t&&t.roy&&(rg||roy)&&!t.gone){if(rg){const q=Folk.byId.get(rg);if(q&&!q.dead&&/killed|wound|torn|battle|mauled/i.test(String(arguments[1]||'')))Folk.note(q,p.name+' of the guard fell')}t.roy.soon=1}return r};
 /* more hands for a palace than for the house of a noble */
 Doings.idea((p,t,c)=>{const b=t&&t.nob&&t.nob.pj&&!p.nb&&!p.rg&&!c.night&&!c.storm&&!p.thrall&&!p.chain&&Settle.byId.get(t.nob.pj);if(!b||b.done||!Royals.pal(b)||p.age<15||p.age>=58||p.hp<.5||p.preg>.5||p.sick||p.hunger>.5||p.thirst>.45||p.carry>0||p.sol&&p.sol.full||/^(shaman|priest|smith|healer|rguard|wanderer)$/.test(p.role)||Math.random()>(/^(gatherer|builder|woodcutter|hunter|miner)$/.test(p.role)?.7:.3)||Econ.days(t)<.6)return false;   /* the whole town lends a hand, those with a trade of their own less often */
   if(Folk.member(t,q=>q.nobW===b.id&&/^(build|chop|quarry|reeds)$/.test(q.state)).length>=Math.min(14,3+t.members.size/6)||!Settle.job(p,t,b))return false;p.nobW=b.id;return true});
 const HO=Mining.holes;Mining.holes=function(force){const N=W.N,L=Settle.list.filter(b=>Royals.solid(b));let key=N;for(const b of L)key=(key*31+b.id)|0;const was=Eco.Hole;HO.call(this,force||key!==Royals.hk);if(Eco.Hole===was&&key===Royals.hk)return;Royals.hk=key;const H=Eco.Hole;for(const b of L){const[cx,cy]=Settle.centre(b),k=Royals.half(b)-.35;for(let y=Math.max(0,(cy-k)|0);y<=Math.min(N-1,(cy+k)|0);y++)for(let x=Math.max(0,(cx-k)|0);x<=Math.min(N-1,(cx+k)|0);x++)if(Math.abs(x+.5-cx)<k&&Math.abs(y+.5-cy)<k)H[y*N+x]=1}};
 const BL=Settle.blocks;Settle.blocks=function(x,y,h){if(BL.apply(this,arguments))return true;for(const b of this.list)if(b.skin&&Royals.BIG.test(b.skin)&&Math.abs(b.x-x)<16&&Math.abs(b.y-y)<16&&Royals.over(b,x,y,h))return true;return false};
 const FI=Settle.finish;Settle.finish=function(b){const r=FI.apply(this,arguments);if(b.skin&&Royals.BIG.test(b.skin)){Royals.wipe(b);Mining.holes()}return r};
 const X=Settle.leave;Settle.leave=function(t){if(t.roy)t.roy.wait=0;return X.apply(this,arguments)}}
DV.on('worldReset',()=>{Royals.acc=0});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;/* the guards are up as soon as those they guard are */for(const t of Folk.tribes.values())if(t.roy)for(const k in t.roy.g){const r=Folk.byId.get(+k);if(r&&!r.inside&&r.state!=='sleep')for(const i of t.roy.g[k]){const p=Folk.byId.get(i);if(p&&p.state==='sleep'&&p.inside&&p.rg===r.id){p.inside=0;Folk.done(p);p.think=0}}}Royals.acc+=sd;const all=Royals.acc>=DAY/10;if(all)Royals.acc=0;for(const t of Folk.tribes.values())if(t.roy&&(all||t.roy.soon)){t.roy.soon=0;Royals.watch(t)}if(all)for(const p of Folk.list)if(p.rg){const t=Folk.tribes.get(p.tribe),L=t&&t.roy&&t.roy.g[p.rg];if(!L||!L.includes(p.id))Royals.dismiss(p)}});
;
