/* ---- src/sim/nobles.js ---- */
'use strict';
/* ===== The nobles of the desert =====
   A people of the desert that has come into the Early Medieval age has noble houses: the family of its ruler, and as it grows the families that
   trade made rich (one for every fourteen people beyond ten, three at most). Before that age nothing of this exists.
     the family   its head, wife or husband, children, the unmarried grown ones, and the heir with his own family. Whoever marries in is noble too;
                  the younger ones who marry leave the house and live as the others do. When the head dies the house goes on under the one left behind.
     the mansion  every noble house has one, a walk away from the houses of the common people (GAP cells of free ground between them), and later no
                  common house is set beside it. Only the family lives there. They sleep inside, and on warm dry nights on the couch in their own court.
     trade        that is their work. They buy from the stores what the people has too much of, keep it in their storerooms and sell it when it runs
                  short (in a famine they give the grain away); they lead the caravans themselves, with the camel, for a share of what those bring;
                  they receive the caravans of others at the fire. Their coin is real: it goes to and comes from the treasury.
     they do not run, not even from a beast, and they do not dig, build, hunt or carry.
   State: t.nob={n, F:[{id,h (head),s (mate),m:[members],b (house),k:'rule'|'trade',at,c (coin),g:{good:amount},nm (clan),led,deals,got}], pj (the house being built)};
   a person carries p.nb = the id of the family. */
Object.assign(SHELTER,{noble_house:{name:'Noble house',cat:'shelter',cap:10,warm:1,cost:{stone:12,wood:6},work:66,foot:4.5,era:9,noble:1,fn:'The house of a noble family, a little away from the others: storerooms for what they trade in, and a paved court with a couch before the door.'}});
if(typeof MANSIONS!=='undefined')for(const k of MANSIONS)if(!SKIN_ART.includes(k))SKIN_ART.push(k);
SKIN_DEFAULT.noble_house=typeof MANSIONS!=='undefined'&&MANSIONS.length?MANSIONS[0]:'dm_courtyard_compound';
ROLE_NAME.noble='Noble trader';Urban.TRADE.noble=.05;
const Nobles={
  GAP:3,CAP:18,acc:0,NG:{food:1,gold:1},
  reset(){this.acc=0;this.kind=''},
  /* a medieval people of the desert, settled */
  land(t){return!!t&&(t.era||1)>=3&&Skins.desert(t)},
  is(t){return this.land(t)&&(t.camp.kind==='village'||t.camp.kind==='permanent')&&t.members.size>=8},
  fam(p){const t=p&&p.nb&&Folk.tribes.get(p.tribe);return t&&t.nob&&t.nob.F.find(F=>F.id===p.nb)||null},
  house(F){const b=F&&F.b&&Settle.byId.get(F.b);return b&&b.done&&!b.gone&&!b.abandoned?b:null},
  people(F){return F.m.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead)},
  /* ---------- who belongs to it ---------- */
  gather(t,F,used){const ok=p=>p&&!p.dead&&p.tribe===t.id&&!p.thrall&&!p.chain&&!p.slv,at=i=>Folk.byId.get(i),S=[],add=p=>{if(ok(p)&&!used.has(p.id)&&S.length<11){used.add(p.id);S.push(p);return true}return false};
    let h=at(F.h);if(!ok(h)||used.has(F.h)){const L=F.m.map(at).filter(p=>ok(p)&&!used.has(p.id)),dad=F.h,old=h||Folk.past.get(F.h);h=L.sort((a,b)=>(b.age>=16)-(a.age>=16)||(b.id===F.s)-(a.id===F.s)||(b.father===dad||b.mother===dad)-(a.father===dad||a.mother===dad)||b.age-a.age)[0];if(!h)return null;
      F.h=h.id;if(old&&h.age>=14)Folk.note(h,'Became head of the noble house of '+F.nm+' after '+old.name)}
    add(h);const mate=ok(at(h.partner))?at(h.partner):null;if(mate)add(mate);F.s=mate?mate.id:0;
    const kids=[...new Set([h,mate].filter(Boolean).flatMap(p=>p.kids||[]))].map(at).filter(ok).sort((a,b)=>b.age-a.age);let heir=0;
    for(const k of kids){const q=k.age>=16&&at(k.partner);if(ok(q)){if(heir)continue;heir=1;if(add(k)){add(q);for(const i of new Set([...(k.kids||[]),...(q.kids||[])])){const z=at(i);if(z&&z.age<16)add(z)}}}else add(k)}
    /* those who were of the house and have nobody else: brothers, sisters, an old mother */
    for(const i of F.m){const p=at(i);if(ok(p)&&!used.has(p.id)&&!ok(at(p.partner)))add(p)}
    return S},
  want(t){return Math.min(3,Math.floor((t.members.size-10)/14))},
  found(t,p,k,w){const N=t.nob,F={id:N.n=Math.max((N.n||0)+1,t.id*100+1),h:p.id,s:p.partner||0,m:[p.id],b:0,k,at:W.time,c:5+(w||1)*2,g:{},nm:!p.clan||N.F.some(q=>q.nm===p.clan)?p.name:p.clan,led:0,deals:0,got:0};N.F.push(F);return F},
  /* four times a day */
  tick(t){const N=t.nob;if(!this.is(t)){if(N&&(!this.land(t)||t.members.size<6||t.gone))this.drop(t);return}
    const n=N||(t.nob={n:0,F:[],pj:0}),ch=Folk.byId.get(t.chief);
    if(ch&&!ch.dead&&ch.age>=16&&!ch.thrall&&!n.F.some(F=>F.m.includes(ch.id))){const F=this.found(t,ch,'rule',2);if(n.F.length===1&&!n.told){n.told=1;Folk.event(t,'The kin of '+ch.name+', who rules the '+t.name+', began to live apart as a noble house: their work is trade.','settlement')}F.rul=1}
    if(n.F.filter(F=>F.k==='trade').length<this.want(t)&&Math.random()<.2){const c=this.pick(t);if(c){const F=this.found(t,c.p,'trade',c.w);Folk.event(t,'Trade had made the family of '+c.p.name+' rich: the house of '+F.nm+' is counted among the nobles of '+t.camp.name+' now.','economy');Folk.note(c.p,'Founded the noble house of '+F.nm)}}
    /* five houses at most: a new ruler's kin may push out the poorest */
    if(n.F.length>5){const F=n.F.filter(F=>!F.m.includes(t.chief)).sort((a,b)=>this.coin(a)-this.coin(b))[0];if(F){for(const p of this.people(F))this.common(p);this.back(t,F);n.F=n.F.filter(q=>q!==F);Folk.event(t,'The house of '+F.nm+' lost its wealth and its rank: its people live as the others do.','economy')}}
    const used=new Set();n.F.sort((a,b)=>(b.m.includes(t.chief))-(a.m.includes(t.chief))||a.at-b.at);
    for(const F of n.F.slice()){const S=this.gather(t,F,used);if(!S||!S.length){n.F=n.F.filter(q=>q!==F);this.back(t,F);const gone=F.m.map(i=>Folk.byId.get(i)).find(p=>p&&!p.dead&&p.tribe!==t.id);Folk.event(t,'The noble house of '+F.nm+(gone?' left '+t.camp.name+' and is counted among its nobles no more.':' died out.'),gone?'society':'death');continue}F.m=S.map(p=>p.id);F.rul=F.m.includes(t.chief)?1:0;
      for(const p of S)if(p.nb!==F.id){const grown=p.age>=14&&W.time-F.at>DAY&&p.id!==F.h;p.nb=F.id;p.couch=0;p.run=0;if(p.sol&&!p.sol.full&&p.id!==t.chief&&!p.war)Military.discharge(t,p,'Left the ranks: the nobles of '+t.camp.name+' do not serve');if(grown&&(p.kids||p.partner)&&!(p.mother===F.h||p.father===F.h)){Folk.note(p,'Married into the noble house of '+F.nm);Doings.say(t,'nobwed',YEAR*3,p.name+', of common birth, married into the noble house of '+F.nm+'.','life')}}
      const b=this.house(F);if(b)this.hold(F,b);else if(F.b)F.b=0}
    const ids=new Set(n.F.map(F=>F.id));for(const p of Folk.member(t))if(p.nb&&!(ids.has(p.nb)&&used.has(p.id)))this.common(p);
    this.build(t,n)},
  /* the richest of the houses of the others, whose head has a gift for people */
  pick(t){const L=[];for(const b of Settle.of(t)){const h=b.hh,p=h&&b.done&&!Settle.def(b).noble&&Folk.byId.get(h.head);if(!p||p.dead||p.nb||p.tribe!==t.id||p.age<22||p.age>60||p.thrall||p.id===t.shaman||p.sol&&p.sol.full||h.w<1.2)continue;L.push({p,w:h.w,s:h.w+(p.trait.social||0)*1.5+(p.trades||0)*.5})}return L.sort((a,b)=>b.s-a.s)[0]},
  common(p){p.nb=0;p.couch=0;if(p.base==='noble')p.base='gatherer';if(p.role==='noble')p.role='gatherer'},
  /* the goods in the storerooms go back to the people */
  back(t,F){for(const k in F.g)if(F.g[k]>0&&t.res)Trade.add(t,k,F.g[k]);F.g={};t.treasury=(t.treasury||0)+Math.max(0,F.c)*.5;F.c=0},
  drop(t){for(const F of t.nob.F){this.back(t,F);for(const p of this.people(F))if(p.tribe===t.id)this.common(p)}t.nob=null},
  coin(F){return F.c+this.stock(F)*.4},
  /* the standing of the household (urban.js) follows the coin of the family */
  hold(F,b){const h=Folk.byId.get(F.h),w=Math.max(2.6,Math.min(10,2.2+F.c*.16+Object.values(F.g).reduce((a,v)=>a+v,0)*.05));if(!b.hh)b.hh={head:F.h,mate:F.s,w,clan:F.nm,since:W.time,heirs:0};else{if(b.hh.head!==F.h){b.hh.head=F.h;b.hh.clan=F.nm;b.hh.heirs=(b.hh.heirs||0)+1}b.hh.mate=F.s;b.hh.w+=(w-b.hh.w)*.2}if(h)b.nobF=F.id},
  /* ---------- the house ---------- */
  look(t,F){const M=typeof MANSIONS!=='undefined'?MANSIONS:[];if(!M.length)return null;if(F.rul&&M.includes('mansion_e')&&!Settle.of(t).some(b=>b.skin==='mansion_e'))return'mansion_e';const L=M.filter(k=>k!=='mansion_e'),c={};for(const b of Settle.of(t))if(b.skin)c[b.skin]=(c[b.skin]||0)+1;return L.sort((a,b)=>(c[a]||0)-(c[b]||0)||(L.indexOf(a)+t.id)%4-(L.indexOf(b)+t.id)%4)[0]},
  build(t,n){let b=n.pj&&Settle.byId.get(n.pj);if(b&&(b.gone||b.done||b.tribe!==t.id)){if(b.done&&!b.gone){const F=n.F.find(F=>F.id===b.nobF)||n.F.find(F=>!this.house(F));if(F&&!this.house(F))this.moveIn(t,F,b)}n.pj=0;b=null}
    if(b){Settle.turf(b,t);if(W.time-Math.max(b.lastWork||0,b.gotT||0,b.started)>DAY*14){for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k];Settle.remove(b);n.pj=0;n.wait=W.time+YEAR*.5}return}
    const F=n.F.find(F=>!this.house(F));if(!F)return;
    const old=Settle.of(t).find(q=>q.kind==='noble_house'&&q.done&&!q.abandoned&&!n.F.some(G=>G.b===q.id));if(old){this.moveIn(t,F,old);return}
    if(t.moving||W.time<(n.wait||0)||Econ.days(t)<.8||typeof Siege!=='undefined'&&Siege.shut(t))return;
    const skin=this.look(t,F),d=SHELTER.noble_house,big=skin==='mansion_e',foot=big?5.6:d.foot,xy=this.site(t,foot);if(!xy){n.wait=W.time+DAY*6;return}
    const o={xy,skin};if(big)o.bdef=Object.assign({},d,{foot,cost:{stone:16,wood:8},work:90});if(!skin)delete o.skin;const keep=t.project,h=Folk.byId.get(F.h);b=Settle.start(t,'noble_house','the '+(F.rul?'ruling ':'noble ')+'house of '+F.nm+' wants a home of its own, a little away from the others',o);t.project=keep;if(b){b.nobF=F.id;n.pj=b.id;if(h)Folk.note(h,'Had a house built apart from the others')}},
  moveIn(t,F,b){F.b=b.id;b.nobF=F.id;this.hold(F,b);const h=Folk.byId.get(F.h);Folk.event(t,'The noble house of '+F.nm+(h?', led by '+h.name+',':'')+' moved into its mansion outside the houses of '+t.camp.name+'.','settlement');Settle.homes(t,Folk.member(t),Settle.of(t))},
  /* free ground beyond the last common houses: near enough to walk to the market, far enough to be apart; the noble houses keep together */
  dist(a,b){return Math.hypot(a.x-b.x,(a.y-b.y)*1.3)},
  site(t,foot){return this.site1(t,foot,this.GAP)||this.site1(t,foot,1.7)},   /* on tight ground they put up with a neighbour a little nearer */
  site1(t,foot,GAP){const c=t.camp,all=Settle.list.filter(b=>!b.gone&&Math.abs(b.x-c.x)<34&&Math.abs(b.y-c.y)<34),hs=all.filter(b=>b.tribe===t.id&&SHELTER[b.kind].cat==='shelter'&&b.kind!=='noble_house'&&!b.abandoned),nb=all.filter(b=>b.kind==='noble_house'),reg=Eco.region(c.x,c.y);let best=null,bs=-1e9;
    const fields=all.filter(b=>b.kind==='field'),L=hs.map(b=>this.dist(b,c)).sort((a,b)=>a-b),R=Math.max(4,L.length?L[Math.floor((L.length-1)*.75)]:4);
    const Q=[];if(typeof Streets!=='undefined'&&Streets.plan(t))for(const p of Streets.plots(t,'noble_house',foot))Q.push([p[0],p[1],2.6]);   /* by a street, best in the high quarter (streets.js) */
    for(let r=R*.7;r<R+13;r+=.7)for(let k=0;k<30;k++){const a=(k+(r*3%1))/30*6.283;Q.push([c.x+Math.cos(a)*r,c.y+Math.sin(a)*r*.77,0])}
    for(const[x,y,by]of Q){const q={x,y},r=Math.hypot(x-c.x,(y-c.y)/.77);if(this.dist(q,c)<foot*.5+3||!Settle.siteOk0(x,y,foot))continue;if(Eco.region(x,y)!==reg&&Eco.region(x,y+.6)!==reg)continue;
      let near=99,bad=0;for(const b of hs){const g=this.dist(q,b)-(Settle.def(b).foot+foot)*.5;if(g<near)near=g;if(g<GAP){bad=1;break}}if(bad)continue;
      for(const b of all){const f=(b.kind==='field'?2.4:Settle.def(b).foot),g=this.dist(q,b)-(f+foot)*.5;if(g<(b.kind==='noble_house'?1.3:b.kind==='field'?.7:1.7)){bad=1;break}}if(bad)continue;
      if(t.holy&&Sanctum.inside(t.holy,x,y,foot*.5+.5)||(t.graves||[]).some(g=>Math.hypot(g.x-x,g.y-y)<foot*.5+.6)||typeof Fort!=='undefined'&&Fort.blocks(x,y,foot*.45+.8))continue;
      let s=-Math.abs(near-4)*.5-r*.6-Math.random()*.3+by;{const z=typeof Streets!=='undefined'&&Streets.quarter(t,x,y);if(z&&z.role==='high')s+=2.4}if(nb.length)s-=Math.min(...nb.map(b=>this.dist(q,b)))*.35;const f=t.fort&&t.fort.box;if(f){if(x>f[0]&&x<f[2]&&y>f[1]&&y<f[3])s+=1.5;else if(Fort.great(t.fort)&&(x<f[0]&&x>f[0]-foot-3&&y<f[3]+1||y<f[1]&&y>f[1]-foot-3&&x<f[2]+1))continue}/* not hidden behind a high wall */if(y<c.y)s+=.4;
      if(s>bs){bs=s;best=[x,y]}}
    return best},
  /* the court before the door, and places beside one another in it (map points) */
  yard(b,j){const k=b.skin&&CIV_SPRITES[b.skin]?b.skin:b.kind,D=CIV_SPRITES[k],f=Settle.wide(b),[cx,cy]=Settle.centre(b),m=b.mir?-1:1,Y=D&&D.yard||[.7,.93],[dx,dy]=Iso.un((Y[0]-.5)*f*m,D&&D.yard?f/4+(Y[1]-D.ay)*f*D.h/D.w+.16:f*.24);const o=j?(j%2?1:-1)*Math.ceil(j/2)*.95:0;return m>0?[cx+dx+.05*Math.abs(j||0),cy+dy+o]:[cx+dx+o,cy+dy+.05*Math.abs(j||0)]},
  place(p,F,b){const L=F.m.filter(i=>{const q=Folk.byId.get(i);return q&&q.age>=3});const j=Math.max(0,L.indexOf(p.id))%5;for(const k of[j,0,1,2]){const s=this.yard(b,k);if(Folk.ok(s[0],s[1])&&Eco.region(s[0],s[1])===Eco.region(p.x,p.y))return s}return null},
  /* a warm dry night: outside on the couch, every third night or so, husband and wife alike */
  airy(p,F){if(p.age<14||p.preg>.6||p.sick)return false;const d=Math.floor((W.time+DAY*.4)/DAY);return((d*7+F.id*3)%5)<2},
  /* asked first, before everything (Doings.drive) */
  drive(p,t,c){if(!p.nb)return false;if(p.run)p.run=0;if(!t||p.age<14)return false;const F=this.fam(p);if(!F)return false;const b=this.house(F);if(b&&p.home!==b.id&&!p.inside){const o=p.home&&Settle.byId.get(p.home);if(o&&o.res)o.res=o.res.filter(i=>i!==p.id);p.home=b.id;if(b.res&&!b.res.includes(p.id))b.res.push(p.id)}   /* whoever married in or came home late lives there too */if(this.TOIL.test(p.state)&&p.hunger<.5&&!this.turn&&Doings.free(p)){p.carry=p.carry||0;Folk.set(p,'idle')}   /* what they were at before they rose in the world, or out of hunger, is over */
    /* their bed is some way off: they do not lie down on the road for that */if(b&&c.night){if(!p.nbN||W.time-p.nbN>DAY*.5)p.nbN=W.time;if(W.time-p.nbN<15)p.bedT=W.time}
    /* the household keeps jars of water and a full larder: at home they are served, and need not go down to the well or to the fire */
    if(b&&!p.inside&&p.state!=='sleep'&&!p.trade&&!p.war&&!t.moving&&Math.hypot(b.x-p.x,b.y-p.y)<3.6){if(p.thirst>.3)p.thirst=Math.max(.05,p.thirst-.3);if(p.hunger>.42&&t.store>.6){const k=Math.min(p.hunger-.05,.4,t.store*.3);t.store-=k;p.hunger-=k}}
    if(b&&p.thirst>.34&&!p.trade&&Doings.free(p)&&!/^(sleep|drink|nobhome|nobbed)$/.test(p.state)&&!Folk.danger(p)){const d=Settle.door(b);if(Math.hypot(d[0]-p.x,d[1]-p.y)<12&&p.thirst<.6){Folk.set(p,'nobhome',d[0]+.3,d[1]+.3);return true}}
    /* in good time before the night they turn home */
    const far=b?Math.hypot(b.x-p.x,b.y-p.y):0;if(b&&c.hr>=Math.max(14.5,21.2-far*.55)&&c.hr<23&&!c.storm&&Doings.free(p)&&!t.moving&&!t.rite&&p.hunger<.7&&p.thirst<.5&&!(p.carry>0)&&!p.couch&&p.state!=='sleep'&&!Folk.danger(p)){const d=Settle.door(b),g=Math.hypot(d[0]-p.x,d[1]-p.y);if(g>2.5&&g<30){if(p.state!=='nobhome'){Folk.set(p,'nobhome',d[0]+.3,d[1]+.3)}return true}}
    if(p.couch&&p.state!=='sleep'&&p.state!=='nobbed')p.couch=0;if(!b||!c.night||c.storm||!Doings.free(p)||t.moving||t.rite||p.hunger>.7||p.thirst>.6||p.warmth<.45||p.carry>0||Env.temp(Eco.idx(b))<.38||!this.airy(p,F)&&!p.couch||Folk.danger(p)){if(p.couch){p.couch=0;if(p.state==='sleep')Folk.done(p)}return false}
    if(p.state==='sleep'&&p.couch)return true;if(p.state==='nobbed'&&p.stT<9)return true;if(p.state==='sleep'&&p.inside||p.badBed===Math.floor(W.time/DAY)&&!p.couch)return false;
    const s=this.place(p,F,b);if(!s||Math.hypot(s[0]-p.x,s[1]-p.y)>3.4&&!p.couch)return false;if(p.state==='nobbed'){p.badBed=Math.floor(W.time/DAY);p.couch=0;return false}Folk.set(p,'nobbed',s[0],s[1]);p.couch=1;return true},
  /* ---------- trade ---------- */
  worth(t,k){return typeof Market!=='undefined'?Market.val(t,k):TRADE_VAL[k]||1},
  stock(F){let s=0;for(const k in F.g)s+=F.g[k];return s},
  /* one bargain at the stalls: buy what there is too much of, sell what runs short; returns what was done */
  deal(t,F,p){Econ.res(t);let best=null;const free=this.CAP-this.stock(F);
    for(const k in F.g)if(F.g[k]>.15){const s=Trade.short(t,k);if(s<.3)continue;const v=Math.min(F.g[k],s,1.8),pay=v*this.worth(t,k),can=Math.min(1,(t.treasury||0)/Math.max(.01,pay)),dire=k==='grain'&&Econ.days(t)<.9;if(can<.35&&!dire)continue;const q=dire?2:pay*can;if(!best||q>best.q)best={k,v:dire?v:v*can,q,sell:1,pay:dire?0:pay*can,dire}}
    if(!best&&free>.5&&F.c>1)for(const k in TRADE_VAL){if(this.NG[k])continue;const s=Trade.surplus(t,k);if(s<1)continue;if(k==='grain'&&Econ.days(t)<3)continue;const v=Math.min(1.5,s*.3,free,(F.c-.5)/Math.max(.1,this.worth(t,k)*.75)),q=v*(TRADE_VAL[k]||1)/this.worth(t,k);if(v>.2&&(!best||q>best.q))best={k,v,q,pay:v*this.worth(t,k)*.75}}
    if(!best)return null;const{k,v,pay}=best;if(best.sell){F.g[k]-=v;Trade.add(t,k,v);t.treasury=Math.max(0,(t.treasury||0)-pay);F.c+=pay;F.got=(F.got||0)+pay;if(best.dire)Doings.say(t,'nobgrain',YEAR,'With the stores of '+t.camp.name+' empty, '+p.name+' of the house of '+F.nm+' opened the storerooms and gave the grain away.','famine')}else{Trade.add(t,k,-v);F.g[k]=(F.g[k]||0)+v;F.c-=pay;t.treasury=(t.treasury||0)+pay}
    F.deals++;F.last={k,sell:best.sell?1:0,v,at:W.time,p:p.id};return best},
  /* a trader of another people who is close to the fire, and nobody of the house with them yet */
  guest(t){for(const o of Folk.tribes.values()){if(o===t||!o.tradeOut)continue;const q=Folk.byId.get(o.tradeOut);if(q&&!q.dead&&q.trade&&q.trade.to===t.id&&q.trade.stage==='go'&&Math.hypot(q.x-t.camp.x,q.y-t.camp.y)<11)return q}return null},
  stalls(t){const S=Settle.of(t).filter(b=>b.done&&!b.abandoned),L=S.filter(b=>/^(market_stall|bazaar|trading_post)$/.test(b.kind));return L.length?L:S.filter(b=>/^(timber_warehouse|granary|wicker_granary|raised_granary|pack_shelter|inn|inn_court|workshop_hut|smithy|kiln_house)$/.test(b.kind))},
  front(b,p){const d=Settle.door(b),a=((p.id*7)%5-2)*.28;return[d[0]+.35+a,d[1]+.35-a]},
  /* what they do by day (Doings.idea): never the work of hands */
  idea(p,t,c){if(!p.nb||!t||p.age<14)return false;const F=this.fam(p);if(!F)return false;const b=this.house(F),go=(st,x,y)=>{if(!Folk.ok(x,y)||Eco.region(x,y)!==Eco.region(p.x,p.y))return false;Folk.set(p,st,x,y);return true},r=Math.random(),day=c.hr>=6.5&&c.hr<19.5;
    if(day){const q=this.guest(t);if(q&&(!t.nobHost||t.nobHost.q!==q.id||t.nobHost.p===p.id||W.time-t.nobHost.at>DAY*.5)){t.nobHost={q:q.id,p:p.id,at:W.time};const a=(q.id*1.7)%6.283;if(go('nobhost',t.camp.x+Math.cos(a)*1.4+.75,t.camp.y+Math.sin(a)*.9-.1))return true}}
    if(day&&!(c.hr>12&&c.hr<14.5)&&W.time-(p.dealT||0)>DAY*.12&&r<.62){const S=this.stalls(t);if(S.length){const s=S[(p.id+Math.floor(W.time/12))%S.length],f=this.front(s,p);if(go('nobdeal',f[0],f[1])){p.tgt=s.id;return true}}else if(go('nobdeal',t.camp.x+1.5*Math.cos(p.id),t.camp.y+1.1*Math.sin(p.id))){p.tgt=0;return true}}
    if(day&&r>.86){const o=Folk.closest(p,9,q=>q.age>=16&&q.state!=='sleep'&&!q.war&&!q.inside&&!q.moving);if(o&&go('chat',o.x+(o.x<p.x?.7:-.7),o.y)){p.tgt=o.id;return true}}
    if(day&&r>.7){const o=b&&t.nob.F.length>1&&Math.random()<.4?this.house(t.nob.F.find(G=>G!==F&&this.house(G))):null,s=o?this.yard(o,1):Doings.spot(t.camp.x,t.camp.y,2,5.5);if(s&&go('nobwalk',s[0],s[1]))return true}
    if(b){const s=this.place(p,F,b);if(s&&go('nobsit',s[0],s[1]))return true}
    const h=p.home&&Settle.byId.get(p.home),d=h&&h.done?Settle.door(h):[t.camp.x+1.6*Math.cos(p.id),t.camp.y+1.2*Math.sin(p.id)];if(!go('nobsit',d[0]+.4,d[1]+.3))Folk.set(p,'idle');return true},
  /* the noble who will lead this caravan instead of the one chosen */
  leader(t){if(!t.nob)return null;const L=[];for(const F of t.nob.F)for(const p of this.people(F))if(p.age>=17&&p.age<60&&p.hp>.6&&!p.preg&&!p.sick&&p.id!==t.chief&&p.id!==t.shaman&&!p.sol&&!(typeof Royals!=='undefined'&&Royals.is(p))&&Doings.free(p)&&p.hunger<.7&&!p.kids.some(i=>{const k=Folk.byId.get(i);return k&&k.age<3&&p.sex==='F'}))L.push(p);return L.sort((a,b)=>(a.trips||0)-(b.trips||0)||(b.trait.social||0)-(a.trait.social||0))[0]||null},
  /* ---------- for the panels ---------- */
  goods(F){const L=Object.entries(F.g).filter(e=>e[1]>=.5).sort((a,b)=>b[1]-a[1]).slice(0,4);return L.length?L.map(([k,v])=>Math.round(v)+' '+(TRADE_NAME[k]||k)).join(', '):'empty'},
  title(p){const F=this.fam(p);return F?(F.rul&&p.id!==Folk.tribes.get(p.tribe).chief?'of the ruling house of ':'of the noble house of ')+F.nm:''},
};
Doings.add('nobbed',{name:'Lying down in the court',commit:30,work(p,t){if(Folk.arrived(p,.35)){Folk.set(p,'sleep');p.couch=1}else if(p.stT>9){p.couch=0;Folk.done(p)}},why:()=>'The night is warm: the couch in their own court is better than the bed.'});
Doings.add('nobhome',{name:'Going home',commit:12,work(p){if(Folk.arrived(p,.6)||p.stT>34)Folk.done(p)},why:()=>'The house is a little way off, and they do not hurry.'});
Doings.add('nobsit',{name:'Resting at the house',commit:9,sit:1,work(p,t,dt){if(!Folk.arrived(p,.5)){if(p.stT>50)Folk.done(p);return}if(!p.satT||p.satT>p.stT)p.satT=p.stT;if(t&&p.hunger>.3&&t.store>t.members.size*.25){const k=Math.min(p.hunger,dt*.05,t.store);t.store-=k;p.hunger-=k;p.meal=1}else p.meal=0;p.energy=Math.min(1,p.energy+dt*.007);if(p.stT-p.satT>9+p.id%8){p.meal=0;p.satT=0;Folk.done(p)}},why:p=>p.meal?'A meal in the shade of their own house.':'Others carry and dig. They sit and reckon what the next caravan may bring.'});
Doings.add('nobwalk',{name:'Taking a walk',commit:10,work(p){if(Folk.arrived(p,.5)&&p.stT>5||p.stT>45)Folk.done(p)},why:()=>'To see and to be seen.'});
Doings.add('nobdeal',{name:'Dealing at the market',commit:12,work(p,t){if(!Folk.arrived(p,.5)){if(p.stT>50)Folk.done(p);return}if(!p.dealA||p.dealA>p.stT)p.dealA=Math.max(.01,p.stT);const b=p.tgt&&Settle.byId.get(p.tgt);if(b)p.face=(b.x-b.y)<(p.x-p.y)?1:-1;if(p.stT-p.dealA<6)return;p.dealA=0;p.dealT=W.time;const F=Nobles.fam(p);if(F&&t)Nobles.deal(t,F,p);Folk.done(p)},
  why(p,t){const F=Nobles.fam(p);return F?'Trade is the work of the house of '+F.nm+': to buy what there is too much of and to sell it when it is short.':''}});
Doings.add('nobhost',{name:'Receiving a caravan',commit:10,work(p,t){const q=t&&t.nobHost&&Folk.byId.get(t.nobHost.q);if(!q||q.dead||!q.trade||q.trade.to!==t.id||q.trade.stage!=='go'||p.stT>70){Folk.done(p);return}if(Folk.arrived(p,.6))p.face=(q.x-q.y)<(p.x-p.y)?1:-1},why:()=>'A caravan of another people is coming in: a guest is met at the fire, and the first word has the best price.'});
/* the work of hands, which is not theirs; only the starving gather */
Nobles.TOIL=/^(build|chop|reeds|quarry|gather|sticks|dig|digClay|mine|mineGold|delve|till|sow|tendField|harvest|hunt|stalk|fish|haul|herd|milk|butcher|craft|smith|cook|water|douse|fletch|pan|fetchWater|guard|patrol|scout|journey|tame|gleam)$/;
{const D=(p,t,c)=>Nobles.drive(p,t,c);Doings.drive(D);Doings.idea((p,t,c)=>Nobles.idea(p,t,c));
 /* they walk, whatever happens */
 const S=Folk.set;Folk.set=function(p,st,tx,ty,run){if(!p.nb)return S.call(this,p,st,tx,ty,run);
   if(!Nobles.turn&&p.age>=14&&Nobles.TOIL.test(st)&&(p.hunger<.6||st!=='gather'&&st!=='fish'&&st!=='hunt')&&!p.war&&this.ctx){const t=this.tribes.get(p.tribe);if(t&&Doings.free(p)){Nobles.turn=1;try{if(Nobles.idea(p,t,this.lctx(this.idx(p))))return;/* nothing better comes to mind: they stay where they are */st='idle';tx=ty=null}finally{Nobles.turn=0}}}
   return S.call(this,p,st,tx,ty,0)};
 let NL=null,nt=-1,nl=null;const A=Folk.act;Folk.act=function(sd){if(this.list){/* who is noble is looked up twice a second, not at every step */if(nl!==this.list||W.time<nt||W.time-nt>.5){nt=W.time;nl=this.list;NL=nl.filter(p=>p.nb)}for(const p of NL)if(p.run)p.run=0}return A.apply(this,arguments)};
 /* their calling */
 const E=Econ.assign;Econ.assign=function(t,ppl){if(t.nob)for(const p of ppl)if(p.nb&&p.age>=14&&p.age<70&&p.base!=='chief'&&p.base!=='shaman'&&!(p.sol&&p.sol.full))p.base='noble';return E.apply(this,arguments)};
 const R=Tech.dressRole;Tech.dressRole=function(role,era,sex){if(role==='noble')return era>=4||sex==='F'?'noble':'chief';return R.apply(this,arguments)};
 const M=Military.fit;Military.fit=function(p){return!p.nb&&M.apply(this,arguments)};
 const T=Settle.tick;Settle.tick=function(t){const r=T.apply(this,arguments);if(t.nob){for(const F of t.nob.F)for(const i of F.m){if(t.builders)t.builders.delete(i)}if(t.craftCrew&&t.craftCrew.length)t.craftCrew=t.craftCrew.filter(i=>{const p=Folk.byId.get(i);return!p||!p.nb})}return r};
 const W2=Fort.labour;Fort.labour=function(t,ppl){return W2.call(this,t,t.nob?ppl.filter(p=>!p.nb):ppl)};
 /* when all of them live in their mansions, a wall that leaves two of these outside is too narrow */
 const O=Fort.outgrown;Fort.outgrown=function(t){if(O.apply(this,arguments))return true;const f=t.fort,n=t.nob;if(!f||!f.box||!n||n.pj||!f.done||n.F.some(F=>!Nobles.house(F)))return false;const[a,b,c,d]=f.box;return n.F.filter(F=>{const h=Nobles.house(F);return h.x<a||h.x>c||h.y<b||h.y>d}).length>=2};
 /* the noble house is for its family alone, and its beds do not count for the others */
 const H=Settle.homes;Settle.homes=function(t,ppl,mine){if(!t.nob&&!mine.some(b=>b.kind==='noble_house'))return H.apply(this,arguments);const G=[];for(const F of t.nob?t.nob.F:[]){const b=Nobles.house(F);if(b)G.push([F,b])}const own=new Set(G.flatMap(q=>q[0].m));H.call(this,t,ppl.filter(p=>!own.has(p.id)),mine.filter(b=>b.kind!=='noble_house'));for(const b of mine)if(b.kind==='noble_house')b.res=[];
   for(const[F,b]of G){b.res=[];for(const p of Nobles.people(F))if(p.tribe===t.id){p.home=b.id;b.res.push(p.id)}}};
 const C=Settle.cap;Settle.cap=function(t){let c=C.apply(this,arguments);if(t.nob||t.nobEver)for(const b of this.of(t))if(b.kind==='noble_house'&&b.done){t.nobEver=1;c+=(b.res||[]).filter(i=>{const p=Folk.byId.get(i);return p&&p.age>=3}).length-this.def(b).cap}return c};
 const Z=Urban.clear;Urban.clear=function(t,B){return Z.call(this,t,B.filter(b=>b.kind!=='noble_house'))};
 /* nobody sets a common house beside it */
 const K=Settle.siteOk;Settle.siteOk0=K;Settle.siteOk=function(x,y,foot){if(!K.apply(this,arguments))return false;const k=Nobles.kind;if(k&&k!=='noble_house')for(const b of this.list)if(b.kind==='noble_house'&&!b.abandoned&&Math.hypot(b.x-x,(b.y-y)*1.3)<(this.def(b).foot+foot)*.5+(SHELTER[k]&&SHELTER[k].cat==='shelter'||SHELTER[k]&&SHELTER[k].cat==='pen'||k==='midden'?Nobles.GAP:1.6))return false;return true};
 const B=Settle.start;Settle.start=function(t,kind){const o=Nobles.kind;Nobles.kind=kind;try{return B.apply(this,arguments)}finally{Nobles.kind=o}};
 const P=Skins.pick;Skins.pick=function(b){if(b.kind==='noble_house'){if(b.skin&&CIV_SPRITES[b.skin])return b.skin;const t=Folk.tribes.get(b.tribe);return t&&Nobles.look(t,{})||SKIN_DEFAULT.noble_house}return P.apply(this,arguments)};
 /* hands for the house of a noble: some of the common people work on it beside the works of all; the family pays the treasury for them */
 Doings.idea((p,t,c)=>{const b=t&&t.nob&&t.nob.pj&&!p.nb&&!c.night&&!c.storm&&!p.thrall&&!p.chain&&Settle.byId.get(t.nob.pj);if(!b||b.done||p.age<15||p.age>=58||p.hp<.5||p.preg>.5||p.sick||p.hunger>.5||p.thirst>.45||p.carry>0||!/^(gatherer|builder|woodcutter|hunter|miner)$/.test(p.role)||Math.random()>.6||t.members.size>12&&Econ.days(t)<.4)return false;
   if(Folk.member(t,q=>q.nobW===b.id&&/^(build|chop|quarry|reeds)$/.test(q.state)).length>=4||!Settle.job(p,t,b))return false;p.nobW=b.id;const F=t.nob.F.find(F=>F.id===b.nobF);if(F&&F.c>1){F.c-=.05;t.treasury=(t.treasury||0)+.05}return true});
 /* the caravans: a noble leads them, and has a share of what they bring */
 const Q=Trade.plan;Trade.plan=function(t){const was=t.tradeOut,r=Q.apply(this,arguments);if(t.nob&&t.tradeOut&&t.tradeOut!==was){t.tradeNext=W.time+Math.max(0,(t.tradeNext||W.time)-W.time)*.8;const p=Folk.byId.get(t.tradeOut);if(p&&p.trade&&!p.nb){const q=Nobles.leader(t);if(q){const T=p.trade;q.trade=T;q.pk=null;p.trade=null;p.pk=null;t.tradeOut=q.id;Folk.done(p);Folk.done(q);const l=p.life&&p.life[p.life.length-1];if(l&&/: Set out to trade/.test(l))p.life.pop();const o=Folk.tribes.get(T.to);Folk.note(q,'Led a caravan to the '+(o?o.name:'neighbours'));Doings.say(t,'nobcar',YEAR*4,q.name+' '+Nobles.title(q)+' set out with a caravan to '+(o?o.camp.name+' of the '+o.name:'the neighbours')+'.','economy')}}}return r};
 const N=Trade.end;Trade.end=function(p,t){const T=p.trade,F=Nobles.fam(p),v=F&&T&&T.stage==='back'&&T.a2>0?T.a2*(TRADE_VAL[T.k2]||1):0,r=N.apply(this,arguments);if(v){const x=Math.min(6,v*.3);F.c+=x;F.got+=x;F.led++;p.trips=(p.trips||0)+1;p.trades=(p.trades||0)+1;t.treasury=(t.treasury||0)+x*.5}else if(T&&T.a2>0)p.trades=(p.trades||0)+1;return r};
 const V=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade,o=T&&T.stage==='go'&&Folk.tribes.get(T.to),r=V.apply(this,arguments);if(o&&o.nob&&o.nobHost&&o.nobHost.q===p.id){const h=Folk.byId.get(o.nobHost.p),F=h&&Nobles.fam(h);o.nobHost=null;if(F&&Math.hypot(h.x-p.x,h.y-p.y)<4){p.hunger=Math.min(p.hunger,.15);p.thirst=Math.min(p.thirst,.1);F.hosted=(F.hosted||0)+1;if(T.a2>0){const x=Math.min(2,T.a2*(TRADE_VAL[T.k2]||1)*.1);F.c+=x;F.got+=x;o.treasury=(o.treasury||0)+x*.5;(o.ties||(o.ties={}))[t.id]=(o.ties[t.id]||0)+1}Folk.note(p,'Was the guest of '+h.name+' '+Nobles.title(h))}}return r};
 /* a people on the move leaves the houses, not the goods */
 const L=Settle.leave;Settle.leave=function(t){if(t.nob){for(const F of t.nob.F){for(const k in F.g)F.g[k]*=.4;F.b=0}t.nob.pj=0}return L.apply(this,arguments)}}
DV.on('worldReset',()=>Nobles.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Nobles.acc+=sd;if(Nobles.acc<DAY/4)return;Nobles.acc=0;Turns.go('nobles',[...Folk.tribes.values()],DAY/6,t=>Nobles.tick(t));for(const p of Folk.list)if(p.nb&&!Nobles.fam(p))Nobles.common(p)});
;
