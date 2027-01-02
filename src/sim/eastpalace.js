/* ---- src/sim/eastpalace.js ---- */
'use strict';
/* ===== The palaces and the houses of the nobles in the east =====
   The palace    a ruler of the east (EastWar.land) with SMALL people round them orders the small palace; from the High Middle Ages on, with GREAT people and after four years, the great one in its
                 place. The ground, the thrones before the gate, the guard at the door and the wall nobody walks through are those of the palaces of the desert (royals.js: every skin palace_*).
                 The ruler, the one they are married to, their children who have no family of their own, and the guard live in it; whoever rules next moves in, and the kin of the old one out.
   The mansions  a household with a title (mobility.js: t.mob.N) that is not poor has a mansion built, each people a different one of the five first. The family pays the treasury for it and moves in
                 with its household; when the line ends the next titled house without one takes it over.
   State: t.ec={pj (site), wait, nwait, sz, H:{household id: building id}}. Everything else is read from the buildings. */
Object.assign(PALACES,{palace_han:{name:'Palace',foot:11.4,cost:{stone:26,wood:22},work:155},palace_han_great:{name:'Great palace',foot:14.4,cost:{stone:50,wood:36},work:280}});
for(const k of['palace_han','palace_han_great'])if(CIV_SPRITES[k]&&!SKIN_ART.includes(k))SKIN_ART.push(k);
for(const k of MANORS)if(!SKIN_ART.includes(k))SKIN_ART.push(k);
const EastCourt={
  FOOT:5,acc:0,stats:{pal:0,great:0,man:0},
  on(){return!EastWar.off&&!!CIV_SPRITES.palace_han},
  land(t){return this.on()&&!t.nob&&EastWar.land(t)},
  st(t){return t.ec||(t.ec={pj:0,wait:0,nwait:0,sz:0,H:{}})},
  tick(t){if(t.gone||!this.land(t)||!t.camp||!(t.camp.kind==='village'||t.camp.kind==='permanent'))return;const E=this.st(t);let b=E.pj&&Settle.byId.get(E.pj);
    if(E.pj&&(!b||b.gone||b.tribe!==t.id)){E.pj=0;b=null}
    if(b&&b.done){E.pj=0;if(Royals.pal(b))this.enter(t,b);else this.move(t,E,b)}
    else if(b){Settle.turf(b,t);if(W.time-Math.max(b.lastWork||0,b.gotT||0,b.started)>DAY*14){for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k];Settle.remove(b);E.pj=0;E[Royals.pal(b)?'wait':'nwait']=W.time+YEAR*.5}return}
    /* whoever has a house keeps it as long as the title lasts */
    const N=this.houses(t),ids=new Set(N.map(x=>x.id));for(const k in E.H){const h=Settle.byId.get(E.H[k]);if(!ids.has(+k)||!h||h.gone||h.tribe!==t.id||h.abandoned)delete E.H[k]}
    const used=new Set(Object.values(E.H)),free=Settle.of(t).filter(q=>q.kind==='noble_house'&&q.done&&!q.abandoned&&!Royals.pal(q)&&!used.has(q.id));
    if(free.length)for(const x of N)if(!E.H[x.id]&&free.length){const h=free.shift();E.H[x.id]=h.id;this.settle(t,x,h,1)}
    if(t.moving||Econ.days(t)<1.2||typeof Siege!=='undefined'&&Siege.shut(t))return;if(W.time>=(E.wait||0)&&this.palace(t,E))return;if(W.time>=(E.nwait||0)&&!E.pj)this.mansion(t,E,N)},
  /* ---------- the palace ---------- */
  want(t){const n=t.members.size,b=Royals.palace(t);if(!Royals.pair(t).length)return'';if(!b)return n>=Royals.SMALL?'palace_han':'';return b.skin==='palace_han'&&CIV_SPRITES.palace_han_great&&(t.era||1)>=4&&n>=Royals.GREAT&&W.time-(b.built||0)>YEAR*4?'palace_han_great':''},
  /* one size at a time, as in royals.js */
  palace(t,E){const k=this.want(t);if(!k)return 0;const P=PALACES[k],great=k==='palace_han_great',b=Royals.palace(t),d=Royals.bdef(k),F=great?[1,.9,.82,Math.max(.72,b&&b.bdef&&b.bdef.foot?b.bdef.foot/P.foot:.78),...(b&&b.bdef&&b.bdef.foot<P.foot*.72?[Math.max(.58,b.bdef.foot*1.07/P.foot)]:[])]:[1,.9,.82,.74,.65],i=(E.sz|0)%F.length;let re=0,xy=null;
    d.foot=+(P.foot*F[i]).toFixed(1);Royals.great3=great;try{xy=Royals.site(t,d.foot);const Z=!xy&&b&&Royals.fits(t,b,d.foot);if(Z){xy=[b.x,b.y];xy.Z=Z;re=1}}finally{Royals.great3=false}
    E.sz=0;if(!xy){if(i+1<F.length)E.sz=i+1;else E.wait=W.time+DAY*(b?24:9);return E.sz?1:0}
    if(re){for(const q in Settle.def(b).cost)t.res[q]=(t.res[q]||0)+Settle.def(b).cost[q]*.6;Settle.remove(b)}
    const gone=Royals.clear(t,xy.Z),keep=t.project,h=Folk.byId.get(t.chief),n=Settle.start(t,'noble_house',great?'the realm has outgrown its palace':'the ruler of '+t.members.size+' people wants a palace',{xy,skin:k,bdef:d});t.project=keep;if(!n){E.wait=W.time+DAY*8;return 1}
    E.pj=n.id;if(h)Folk.note(h,'Had the building of a '+(great?'great ':'')+'palace begun');Folk.event(t,(h?h.name:'The ruler')+' of the '+t.name+' ordered a '+(great?'great palace with golden roofs':'palace')+' to be built'+(re?' where the old one had stood':'')+'.'+(gone?' '+(gone>1?cap(['','','two','three','four','five','six','seven','eight','nine'][gone]||String(gone))+' buildings':'One building')+' had to make way; the timber was given back to those they belonged to.':''),'settlement');return 1},
  enter(t,b){const h=Folk.byId.get(t.chief),great=b.skin==='palace_han_great',old=Settle.of(t).find(q=>q!==b&&Royals.pal(q)&&q.done);b.palT=W.time;this.stats[great?'great':'pal']++;
    if(old){for(const q in Settle.def(old).cost)t.res[q]=(t.res[q]||0)+Settle.def(old).cost[q]*.5;Settle.remove(old)}
    Folk.event(t,'The '+(great?'great palace':'palace')+' of '+t.camp.name+' was finished. '+(h?h.name:'The ruler')+', '+(h?Royals.title(h):'king')+' of the '+t.name+', moved in'+(old?', and the old one was taken down for its stones':'')+'.','settlement');if(typeof History!=='undefined')History.add(t,'The '+(great?'great palace':'palace')+' of '+t.camp.name+' was built.','building');if(h){Folk.note(h,'Moved into the new palace');this.carry(h,b)}Settle.homes(t,Folk.member(t),Settle.of(t))},
  /* who lives in the palace: the two who rule, their children without a family of their own, an old father or mother */
  royals(t){const R=Royals.pair(t),L=R.slice(),c=R[0];if(!c)return[];const add=p=>{if(p&&!p.dead&&p.tribe===t.id&&!p.thrall&&!p.slv&&!p.chain&&!p.rg&&!p.nin&&!L.includes(p)&&L.length<11)L.push(p)};for(const r of R)for(const i of r.kids||[]){const k=Folk.byId.get(i);if(k&&(k.age<16||!Folk.byId.get(k.partner)||Folk.byId.get(k.partner).dead))add(k)}for(const i of[c.mother,c.father]){const q=Folk.byId.get(i);if(q&&q.age>50&&q.id!==t.shaman)add(q)}return L},
  /* ---------- the houses with a title ---------- */
  houses(t){const M=t.mob&&t.mob.N;return M?M.filter(x=>!x.till&&x.hd!==t.chief&&!x.mis):[]},
  house(t,x){const E=t.ec,b=E&&E.H[x.id]&&Settle.byId.get(E.H[x.id]);return b&&b.done&&!b.gone&&!b.abandoned?b:null},
  of(t,b){const E=t&&t.ec;if(!E||!E.H)return null;return this.houses(t).find(x=>E.H[x.id]===b.id)||!b.done&&this.houses(t).find(x=>x.id===b.ecf)||null},
  fam(t,x){const h=Folk.byId.get(x.hd),L=[],add=p=>{if(p&&!p.dead&&p.tribe===t.id&&!p.thrall&&!p.slv&&!p.chain&&!p.rg&&p.id!==t.chief&&p.id!==t.shaman&&!p.novice&&!L.includes(p)&&L.length<10)L.push(p)};if(!h)return L;add(h);add(Folk.byId.get(h.partner));for(const i of x.kids||[]){const k=Folk.byId.get(i);if(k&&(k.age<16||!(k.partner&&Folk.byId.get(k.partner))||k.hid===x.id)){add(k);if(k.age>=16&&k.partner)add(Folk.byId.get(k.partner))}}for(const p of L.slice(2))for(const i of p.kids||[]){const k=Folk.byId.get(i);if(k&&k.age<14)add(k)}return L},
  look(t){const c={};for(const b of Settle.of(t))if(b.skin)c[b.skin]=(c[b.skin]||0)+1;return MANORS.slice().sort((a,b)=>(c[a]||0)-(c[b]||0)||(MANORS.indexOf(a)+t.id)%5-(MANORS.indexOf(b)+t.id)%5)[0]},
  mansion(t,E,N){if(!MANORS.length||t.members.size<20)return;const x=N.find(x=>!this.house(t,x)&&(x.w==null||x.w>=1.3));if(!x)return;const h=Folk.byId.get(x.hd);if(!h||h.dead)return;const P=Royals.palace(t),top=P?Math.max(3.4,Math.min(this.FOOT,Settle.def(P).foot*.46)):this.FOOT;/* never as large as the palace */let xy=null,foot=top;for(const f of[1,.88]){foot=+(top*f).toFixed(1);xy=Nobles.site(t,foot);if(xy)break}if(!xy){E.nwait=W.time+DAY*10;return}
    const d=Object.assign({},SHELTER.noble_house,{name:'Mansion',foot,cost:{stone:12,wood:12},work:80,fn:'The walled house of a family with a title: a gate, a court behind it, and the hall where the head of the family receives.'}),keep=t.project,b=Settle.start(t,'noble_house','the '+x.nm+' wants a home that is worthy of its title',{xy,skin:this.look(t),bdef:d});t.project=keep;if(!b){E.nwait=W.time+DAY*6;return}
    b.ecf=x.id;E.pj=b.id;const H=Society.hh(h);if(H&&H.w>1.5){const v=Math.min(1,H.w*.2);H.w-=v;t.treasury=(t.treasury||0)+v*2}Folk.note(h,'Had a mansion built for the family')},
  move(t,E,b){const N=this.houses(t),x=N.find(x=>x.id===b.ecf&&!this.house(t,x))||N.find(x=>!this.house(t,x));if(!x)return;E.H[x.id]=b.id;this.stats.man++;this.settle(t,x,b,0)},
  settle(t,x,b,was){const h=Folk.byId.get(x.hd);if(h)this.carry(h,b);Folk.event(t,'The '+x.nm+(h?', led by '+h.name+',':'')+(was?' took over the empty mansion at ':' moved into its new mansion at ')+t.camp.name+'.','settlement');Settle.homes(t,Folk.member(t),Settle.of(t))},
  /* the household goes along: what they own, their land, their title */
  carry(p,b){const o=p.home&&p.home!==b.id&&Settle.byId.get(p.home);if(o&&o.hh&&o.hh.head===p.id){b.hh=o.hh;o.hh=null}},
  /* ---------- hands for the work ---------- */
  hand(p,t,c){const E=t&&t.ec;if(!E||!E.pj||c.night||c.storm||p.rg||p.thrall||p.chain||p.age<15||p.age>=58||p.hp<.5||p.preg>.5||p.sick||p.hunger>.5||p.thirst>.45||p.carry>0||p.rank8||p.sol&&p.sol.full||p.id===t.chief||/^(shaman|priest|smith|healer|rguard|wanderer)$/.test(p.role))return false;const b=Settle.byId.get(E.pj);if(!b||b.done||Econ.days(t)<.6)return false;const pal=Royals.pal(b);
    if(Math.random()>(/^(gatherer|builder|woodcutter|hunter|miner)$/.test(p.role)?.65:pal?.3:.12)||Folk.member(t,q=>q.nobW===b.id&&/^(build|chop|quarry|reeds)$/.test(q.state)).length>=(pal?Math.min(14,3+t.members.size/6):4)||!Settle.job(p,t,b))return false;p.nobW=b.id;return true},
  /* for the panel of a people */
  site(t){const b=t.ec&&t.ec.pj&&Settle.byId.get(t.ec.pj);return b&&!b.done&&!b.gone?b:null}
};
if(EastCourt.on()){
 Doings.idea((p,t,c)=>EastCourt.hand(p,t,c));
 /* the houses are for those they were built for; the others have theirs as before */
 const H=Settle.homes;Settle.homes=function(t,ppl,mine){if(!t||t.nob||!t.ec||!mine.some(b=>b.kind==='noble_house'&&b.done))return H.apply(this,arguments);const G=[],own=new Set(),pal=Royals.palace(t),put=(b,L)=>{const Q=L.filter(p=>!own.has(p.id)&&ppl.includes(p));for(const p of Q)own.add(p.id);G.push([b,Q])};
   if(pal)put(pal,EastCourt.royals(t));for(const x of EastCourt.houses(t)){const b=EastCourt.house(t,x);if(b)put(b,EastCourt.fam(t,x))}
   const a=[...arguments];a[1]=ppl.filter(p=>!own.has(p.id));const r=H.apply(this,a);for(const[b,L]of G){for(const p of L){p.home=b.id;if(!b.res.includes(p.id))b.res.push(p.id)}}return r};
 const HM=Royals.home;Royals.home=function(p){const t=p&&Folk.tribes.get(p.tribe);if(t&&t.ec&&!t.nob&&(p.rg||Royals.is(p))){const b=Royals.palace(t);if(b)return b}return HM.apply(this,arguments)};
}
DV.on('worldReset',()=>{EastCourt.acc=0;EastCourt.stats={pal:0,great:0,man:0}});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G||!EastCourt.on())return;EastCourt.acc+=sd;if(EastCourt.acc<DAY/4)return;EastCourt.acc=0;Turns.go('eastcourt',[...Folk.tribes.values()],DAY/6,t=>EastCourt.tick(t))});
;
