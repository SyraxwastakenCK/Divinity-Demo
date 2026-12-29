/* ---- src/sim/infra.js ---- */
'use strict';
/* ===== Phase 6.5: what an army stands on =====
   Soldiers were there (6.1), so were a drill yard, the watch at strategic places and the posts built on them. Here is the rest, and
   nothing of the old is done twice: a watchtower or a fort is a strategic place made by hands (an entry of Strategic.list with made:1),
   so the watch (Military.send, duty), the war's questions (Strategic.between, shield), the campaign against it (Command: take it first,
   then the town) and the drawing of its post are those of every pass and ford.
     Quarters   soldiers' hall, barracks, great hall: beds for those who serve full time and have no family to go home to. Who sleeps
                among comrades keeps better order and condition, and the unit grows together sooner. A people without beds cannot keep a
                large standing army (Military.want).
     Grounds    butts for the archers and a riding yard: their units learn faster there, and without them there are no longbowmen, no
                knights. Heavy foot needs an armoury, an elite company a barracks (Military.canType). Units that exist are never undone.
     Armoury    racks for so many arms: what has no rack rusts. A stone armoury has room for a reserve against the day of the levy, which
                smiths and soldiers lay up when there is metal and wood to spare. It burns, and it is plundered, with what is in it.
     Granary    bread kept for the army (M.depot): filled in good years, drawn on first when an army is given its bread. In a famine, and
                in a town shut in, it is opened to the people.
     Watch      watchtowers on the road the feared neighbour would come by: built by the men who are sent there, manned by turns, they see
                an army from afar and light a beacon: the town arms, calls its friends, can go out and meet it.
     Forts      on the border, by the same road: a garrison with its own bread and water stays for days, harries an enemy who marches past,
                feeds and rests its own army. An enemy who means the town does well to take it first. What nobody mans falls to ruin.
     Roads      from the town to its forts and posts, laid piece by piece by gangs of soldiers, paved when there is stone and the art:
                Way.cost knows them, so armies, relief and supplies (and traders, and the enemy) go faster on them.
   Per people  t.mil.depot {food}, rust, road {s,pts,n,paved,at}, roads [{s,name,len,paved,at}], and p.sol.bed = the building a soldier sleeps in
   Per place   s.made, s.food, s.cond, s.manAt, s.beacon, s.harried, s.front */
Object.assign(STRAT_KINDS,{
  tower:{name:'Watchtower',land:1,made:1,desc:'a tower built to watch the road',col:'#e8c98a',feat:'mountain',shield:.08,sight:16,use:'whoever comes by the road is seen from afar, and the beacon is lit'},
  fort:{name:'Fort',land:1,made:1,desc:'a stronghold on the border',col:'#e0a070',feat:'mountain',shield:.3,sight:12,use:'a garrison with bread of its own: it harries an enemy who marches past, and feeds and rests an army of its own people'},
});
Object.assign(SHELTER,{
  archery_butts:{name:'Archery butts',cat:'military',cap:0,flat:1,cost:{wood:9,thatch:3},work:30,foot:3,fn:'Targets of straw at a measured distance: bowmen learn here twice as fast, and only here does one learn the longbow.'},
  riding_yard:{name:'Riding yard',cat:'military',cap:0,flat:1,cost:{wood:14,thatch:2},work:44,foot:3.2,fn:'A long rail and a figure to ride at: horse and rider learn to charge together.'},
  soldiers_hall:{name:'Soldiers\' hall',cat:'military',cap:0,beds:8,cost:{wood:20,stone:5,thatch:4},work:64,foot:2.5,fn:'Eight beds, one hearth: those who serve full time sleep, eat and wake together.'},
  great_hall:{name:'Garrison hall',cat:'military',cap:0,beds:14,cost:{stone:26,wood:14},work:130,foot:2.6,fn:'A stone hall with fourteen beds for the standing companies.'},
  arsenal:{name:'Armoury',cat:'military',cap:0,racks:70,cost:{stone:20,wood:10},work:100,foot:2.5,fn:'Dry stone walls and long racks: arms do not rust here, and a reserve is laid up for the day of the levy.'},
  army_granary:{name:'Army granary',cat:'military',cap:0,bread:60,cost:{wood:16,stone:8},work:80,foot:2.3,fn:'Bread kept for the army: a host is fed from here first. In a famine it is opened to the people.'},
});
for(const k of['soldiers_hall','great_hall','stone_barracks'])SHELTER[k].warm=.85;SHELTER.stone_barracks.beds=10;SHELTER.stone_barracks.racks=30;SHELTER.armory_yard.racks=26;SHELTER.training_ground.racks=8;
Object.assign(BUILD_PRI,{archery_butts:42,riding_yard:41,soldiers_hall:44,great_hall:42,arsenal:40,army_granary:40});
Object.assign(FOLK_STATE,{raise:'Building for the army'});Object.assign(COMMIT,{raise:16});Object.assign(WORK_STILL,{raise:1});
const INFRA_ART={archery_butts:'archery_range',riding_yard:'tilt_yard',soldiers_hall:'timber_lodge',great_hall:'stone_guildhall',arsenal:'stone_store',army_granary:'timber_warehouse'},INFRA_DRY={soldiers_hall:'dm_fortified_house',great_hall:'dm_walled_courtyard',arsenal:'dm_defensive_granary',army_granary:'d_granary_hut'};
/* what a tower or a fort is, by level: the age and the art it asks, what it costs, man-seconds of work, men on watch, bread it can keep */
const INFRA_WORKS={
  tower:[null,{name:'timber watchtower',era:2,cost:{wood:9},work:70,men:1,bread:3,foot:2,art:'lookout',dry:'g_watch_tower'},{name:'stone watchtower',era:3,tech:'masonry',cost:{stone:12,wood:5},work:120,men:2,bread:6,foot:2.3,art:'tower_beacon2',dry:'g_signal_tower'}],
  fort:[null,{name:'palisade fort',era:3,cost:{wood:24,thatch:4},work:210,men:3,bread:16,foot:3.7,art:'palisade_fort',dry:'g_border_outpost'},{name:'stone fort',era:4,tech:'masonry',cost:{stone:34,wood:12},work:380,men:4,bread:28,foot:4,art:'hill_fort',dry:'g_fort_outpost'}],
};
for(const k of new Set([...Object.values(INFRA_ART),...Object.values(INFRA_DRY),...Object.values(INFRA_WORKS).flat().filter(Boolean).flatMap(w=>[w.art,w.dry]),'beacon_tower','tower_lookout']))if(!SKIN_ART.includes(k))SKIN_ART.push(k);
const Infra={
  HEAD:2e6,ROAD_W:5.5,PAVE_W:8,
  nid:1e6,acc:0,stats:{towers:0,forts:0,roads:0,cells:0,beacons:0,harried:0,cut:0,fed:0,razed:0,ruined:0,rusted:0,looted:0,opened:0,supplied:0},
  reset(){this.nid=1e6;this.acc=0;for(const k in this.stats)this.stats[k]=0},
  /* ---------- in the town ---------- */
  mine(t){return Settle.of(t).filter(b=>b.done&&!b.abandoned&&SHELTER[b.kind]&&SHELTER[b.kind].cat==='military')},
  has(t,k){return Settle.list.some(b=>b.tribe===t.id&&b.done&&!b.abandoned&&b.kind===k)},
  sum(t,k){let n=0;for(const b of Settle.list)if(b.tribe===t.id&&b.done&&!b.abandoned){const v=SHELTER[b.kind]&&SHELTER[b.kind][k];if(v)n+=v}return n},
  beds(t){return this.sum(t,'beds')},
  /* arms that can be kept dry: a few at every hearth, the rest on racks */
  racks(t){return 6+Math.round(t.members.size*.12)+this.sum(t,'racks')},
  stock(t){const S=t.mil&&t.mil.stock||{};let n=0;for(const k in S)if(k!=='arrows')n+=S[k].length;return n},
  most(t){return this.has(t,'arsenal')?80:40},
  bread(t){return this.sum(t,'bread')},
  sites(t){return Strategic.list.filter(s=>s.made&&s.by===t.id)},
  level(s){const o=s.post;return o?INFRA_WORKS[s.k][o.lv]:null},
  up(s){return!!(s.post&&s.post.prog>=1)},
  manned(s){return W.time-(s.manAt==null?-1e9:s.manAt)<DAY*.6},
  men(s){const t=Folk.tribes.get(s.by);return t?Military.atPost(t,s).filter(p=>p.sol.out.at&&!p.war):[]},
  /* where a unit of this kind learns: the butts, the riding yard; how much faster */
  ground(t,u){const c=UNITS[u.type].cls;return c==='ranged'&&this.has(t,'archery_butts')||c==='cavalry'&&this.has(t,'riding_yard')?1.6:1},
  /* what a kind of unit asks of the town before one can be raised */
  allows(t,id){if(t.mil&&t.mil.units.some(u=>u.type===id&&u.S.length))return true;const e=t.era||1;if(e<3)return true;
    if(id==='longbow')return this.has(t,'archery_butts');if(id==='heavycav')return this.has(t,'riding_yard')||this.has(t,'stone_barracks');if(id==='heavy')return this.sum(t,'racks')>=20;if(id==='elite')return this.has(t,'stone_barracks')||this.has(t,'great_hall');return true},
  /* those who serve full time and have nobody at home sleep in the quarters; then those with a family, while there are beds */
  quarter(t){const B=Settle.list.filter(b=>b.tribe===t.id&&b.done&&!b.abandoned&&SHELTER[b.kind]&&SHELTER[b.kind].beds),L=Military.soldiers(t);if(!B.length){for(const p of L)if(p.sol.bed)p.sol.bed=0;return 0}
    const F=L.filter(p=>p.sol.full).sort((a,b)=>(a.sol.bed?0:1)-(b.sol.bed?0:1)||(a.partner?1:0)-(b.partner?1:0)||a.sol.u-b.sol.u),n={};let k=0;for(const b of B)n[b.id]=0;
    for(const p of F){let b=p.sol.bed&&n[p.sol.bed]!=null&&n[p.sol.bed]<SHELTER[Settle.byId.get(p.sol.bed).kind].beds?Settle.byId.get(p.sol.bed):null;if(!b)b=B.find(q=>n[q.id]<SHELTER[q.kind].beds&&L.some(o=>o!==p&&o.sol.u===p.sol.u&&o.sol.bed===q.id))||B.find(q=>n[q.id]<SHELTER[q.kind].beds);p.sol.bed=b?b.id:0;if(b){n[b.id]++;k++;p.home=b.id}}
    for(const p of L)if(!p.sol.full&&p.sol.bed)p.sol.bed=0;return k},
  /* ---------- every half day (after Military.tick) ---------- */
  tick(t){const M=t.mil;if(!M)return;M.bedded=this.quarter(t);
    if(M.bedded){const com={};for(const u of M.units){const L=Military.men(u),b=L.filter(p=>p.sol.bed).length;if(b>=2&&b>=L.length*.6)u.fam=Math.min(1,(u.fam||0)+.006);for(const p of L)if(p.sol.bed){p.sol.dis+=Math.max(0,.62-p.sol.dis)*.02;p.sol.con=Math.min(1,Military.con(p)+.008)}}}
    this.rust(t);this.store(t);
    if(t.moving||t.gone)return;if(!(M.planT>W.time)){M.planT=W.time+DAY*1.5;this.plan(t);this.road(t)}},
  rust(t){const M=t.mil,R=this.racks(t),n=this.stock(t);M.racks=R;
    /* a building with arms in it burned or fell: part of them is gone */
    const own=Settle.list.filter(b=>b.tribe===t.id&&b.done&&!b.abandoned&&SHELTER[b.kind]&&SHELTER[b.kind].racks).map(b=>[b.id,SHELTER[b.kind].racks]),was=M.rackB||[];
    if(was.length&&n){let lost=0,all=0;for(const[id,r]of was){all+=r;if(!own.some(o=>o[0]===id)){const b=Settle.byId.get(id);if(b&&b.abandoned&&(b.burnt||b.hp<=0))lost+=r}}if(lost){const k=this.take(t,lost/Math.max(1,all)*.7,null);if(k>1)Military.note(t,k+' arms were lost with the armoury of the '+t.name+'.')}}M.rackB=own;
    if(n<=R)return;let k=n-R;for(const g of Object.keys(M.stock)){if(g==='arrows')continue;const S=M.stock[g];if(!S.length)continue;S.sort((a,b)=>b-a);const x=Math.min(S.length,Math.ceil(k*S.length/n));for(let i=S.length-x;i<S.length;i++)S[i]-=.02;const l=S.length;M.stock[g]=S.filter(q=>q>.1);this.stats.rusted+=l-M.stock[g].length}},
  /* a share of the stock is taken away (into the stock of o, or lost) */
  take(t,f,o){const S=t.mil&&t.mil.stock;if(!S)return 0;let k=0;for(const g in S){if(!S[g].length)continue;const n=Math.round(S[g].length*f);if(!n)continue;S[g].sort((a,b)=>b-a);const L=S[g].splice(0,n);if(g!=='arrows')k+=n;if(o){const A=Military.of(o).stock;(A[g]||(A[g]=[])).push(...L)}}t._lack=null;return k},
  /* bread for the army: laid up when there is plenty, given to the people when there is none */
  store(t){const M=t.mil,cap=this.bread(t),D=M.depot||(cap?M.depot={food:0}:null);if(!D)return;const n=t.members.size,days=t.store/Math.max(1,n*.67);if(D.food>cap){t.store+=D.food-cap;D.food=cap}
    if(days<.9&&D.food>.5){const x=Math.min(D.food,Math.max(3,n*.3));D.food-=x;t.store+=x;this.stats.opened++;if(!(M.toldOpen>W.time-YEAR)){M.toldOpen=W.time;Folk.event(t,'With empty stores, the army granary of '+t.camp.name+' was opened to everyone.','famine')}}
    else if(days>2.2&&D.food<cap){const x=Math.min(cap-D.food,(t.store-n*1.45)*.12,n*.14);if(x>.2){D.food+=x;t.store-=x}}},
  /* the granary stands behind the store while armies are given their bread: what they draw comes out of it first */
  lend(t,f){const D=t&&t.mil&&t.mil.depot;if(!D||!(D.food>.5)||D.on)return f();const d=D.food;D.on=1;t.store+=d;const s=t.store;try{return f()}finally{const used=Math.max(0,s-t.store),x=Math.min(d,used);D.food=d-x;t.store-=d-x;D.on=0;if(x>.5)this.stats.supplied+=x}},
  /* a reserve of arms, when there is a dry place for it */
  spare(t){const M=t.mil;if(!M||!this.has(t,'arsenal'))return null;const n=M.units.reduce((a,u)=>a+u.S.length,0),want={spear:Math.ceil(n*.35)+2,shield:Math.ceil(n*.25)+1,sword:Math.ceil(n*.2),bow:Math.ceil(n*.15)};if(this.stock(t)>=this.racks(t)*.9)return null;const o={};for(const k in want){const G=GEAR[k];if((t.era||1)<G.era||G.tech&&!Tech.has(t,G.tech))continue;const h=(M.stock[k]||[]).filter(q=>q>=Military.WORN).length;if(h<want[k])o[k]=want[k]-h}return Object.keys(o).length?o:null},
  /* what the town should build for its army next (Military.need) */
  need(t,ppl,mine){const M=t.mil,e=t.era||1,no=k=>t.noSite&&W.time-t.noSite[k]<YEAR||mine.some(b=>b.kind===k);if(!M||e<2||!M.units.length)return null;const U=c=>M.units.filter(u=>UNITS[u.type].cls===c).reduce((a,u)=>a+u.S.length,0),full=Military.soldiers(t).filter(p=>p.sol.full).length,beds=this.beds(t),n=M.units.reduce((a,u)=>a+u.S.length,0);
    if(e>=3&&(full>beds&&full>=3||M.noBeds)&&!no('soldiers_hall'))return{kind:'soldiers_hall',why:'those who serve full time have no beds of their own'};
    if(U('ranged')>=3&&!no('archery_butts'))return{kind:'archery_butts',why:'the bowmen need a place to shoot'};
    if(e>=3&&this.stock(t)>this.racks(t)&&Tech.has(t,'masonry')&&!no('arsenal'))return{kind:'arsenal',why:'there are more arms than dry places to keep them'};
    if(e>=3&&U('cavalry')>=2&&!no('riding_yard'))return{kind:'riding_yard',why:'horse and rider must learn to charge together'};
    if(e>=3&&n>=8&&ppl.length>=24&&Econ.days(t,ppl.length)>1.8&&!no('army_granary'))return{kind:'army_granary',why:'an army marches on its bread'};
    if(e>=4&&full>beds&&beds>=8&&(mine.some(b=>b.kind==='soldiers_hall')||mine.some(b=>b.kind==='stone_barracks'))&&!no('great_hall')&&Tech.has(t,'masonry'))return{kind:'great_hall',why:'the standing companies have outgrown their quarters'};
    if(e>=4&&n>=12&&(t.res.metal||0)>4&&Tech.has(t,'masonry')&&!no('arsenal'))return{kind:'arsenal',why:'a reserve of arms must lie ready for the levy'};return null},
  /* ---------- on the border ---------- */
  /* from where would trouble come? The neighbour the council watches (Command.front), or the one they like least */
  fear(t){const f=t.mil.front&&Folk.tribes.get(t.mil.front.o);if(f&&!f.gone)return f;let b=null,bs=.16;for(const o of Folk.tribes.values()){if(o===t||o.members.size<6||t.allies&&t.allies[o.id]||o.overlord===t.id||t.overlord===o.id)continue;const d=War.dist(t,o);if(d>85)continue;const v=(War.enemy(t,o)?1:0)+(1-d/110)*(.24+Math.max(0,-Statecraft.rel(t,o))/70);if(v>bs){bs=v;b=o}}return b},
  spot(x,y,foot,R,t){let S=null,bs=-1e9;for(let k=0;k<130;k++){const a=k*2.4,r=Math.sqrt(k/130)*R,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;let ok=1,lo=9,hi=-9;for(const[u,v]of[[0,0],[foot*.5,0],[-foot*.5,0],[0,foot*.5],[0,-foot*.5],[foot*.42,foot*.42],[-foot*.42,-foot*.42],[foot*.42,-foot*.42],[-foot*.42,foot*.42]]){const i=((Y+v)|0)*W.N+((X+u)|0);if(!Folk.ok(X+u,Y+v)||Eco.Wet[i]||Eco.Ac[i]>1||W.Vo[i]>.05){ok=0;break}lo=Math.min(lo,W.H[i]);hi=Math.max(hi,W.H[i])}
      if(!ok||Settle.list.some(b=>!b.gone&&Math.hypot(b.x-X,b.y-Y)<(Settle.def(b).foot||1)*.5+foot*.5+.6)||W.oases&&W.oases.length&&(z=>z&&z.d<z.o.rs+foot*.5+.5)(oasisNear(X,Y))||Strategic.list.some(s=>s.post&&Math.hypot(s.post.x-X,s.post.y-Y)<(s.post.foot+foot)*.5+1)||!Way.joined(t.camp.x,t.camp.y,X,Y))continue;const v=lo*W.N/160*3-(hi-lo)*W.N/160*4-r*.12;if(v>bs){bs=v;S=[X,Y]}}return S},
  can(t,k,lv){const P=INFRA_WORKS[k][lv];return!!P&&(t.era||1)>=P.era&&(!P.tech||Tech.has(t,P.tech))},
  /* timber the men cut themselves where they build (it takes longer); stone must be there, at least a good part of it */
  pays(t,P){return!P.cost.stone||(t.res.stone||0)>=P.cost.stone*.45},
  plan(t){const M=t.mil,e=t.era||1,n=t.members.size,L=this.sites(t),S=Military.soldiers(t);if(e<2||t.camp.kind!=='village'&&t.camp.kind!=='permanent'||n<16||S.length<4||!t.res||Econ.days(t,n)<1)return;
    if(L.some(s=>!this.up(s)))return;const gar=M.units.filter(u=>u.corps==='garrison').reduce((a,u)=>a+u.S.length,0),T=L.filter(s=>s.k==='tower'),F=L.filter(s=>s.k==='fort'),o=this.fear(t);
    /* better walls for what stands */
    const old=L.filter(s=>this.can(t,s.k,s.post.lv+1)&&W.time-s.post.at>YEAR*1.5&&this.pays(t,INFRA_WORKS[s.k][s.post.lv+1])).sort((a,b)=>(b.k==='fort')-(a.k==='fort'))[0];if(old&&Math.random()<.5){this.begin(t,old.k,old.post.lv+1,old.x,old.y,old);return}
    if(!o)return;const P=WarCamp.way(t.camp.x,t.camp.y,o.camp.x,o.camp.y);if(P.length<16||!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))return;
    const free=(q,r)=>!Strategic.list.some(s=>STRAT_KINDS[s.k].land&&s.k!=='valley'&&(s.made||s.post&&s.by===t.id)&&Math.hypot(s.x-q[0],s.y-q[1])<r),far=q=>Math.hypot(q[0]-o.camp.x,q[1]-o.camp.y);
    const wantF=e>=3&&(gar>=2||S.length>=9)&&M.threat>.2?Math.min(e>=4?2:1,Math.floor((gar+S.length*.3)/3)):0,wantT=Math.min(e>=3?3:1,Math.floor(S.length/5)+(M.threat>.45?1:0));
    if(F.length<wantF&&this.pays(t,INFRA_WORKS.fort[1])){for(const d of[.45,.38,.52,.32]){const i=Math.min(23,Math.max(10,Math.round(P.length*d))),q=P[Math.min(P.length-1,i)];if(!free(q,9)||far(q)<9)continue;const s=this.spot(q[0],q[1],3.9,6,t);if(s){this.begin(t,'fort',1,s[0],s[1],null,o);return}}}
    if(T.length<wantT&&this.pays(t,INFRA_WORKS.tower[1])){for(const i of[13,18,10,22]){const q=P[Math.min(P.length-1,i)];if(i>P.length*.6||!free(q,8)||far(q)<8)continue;const s=this.spot(q[0],q[1],2.2,6,t);if(s){this.begin(t,'tower',this.can(t,'tower',2)&&this.pays(t,INFRA_WORKS.tower[2])?2:1,s[0],s[1],null,o);return}}}},
  begin(t,k,lv,x,y,old,o){const P=INFRA_WORKS[k][lv];const d=typeof Skins!=='undefined'&&Strategic.dry({x,y}),art=d?P.dry:P.art,w=old&&old.post;
    if(old){old.post=Object.assign({},w,{lv,prog:.02,at:W.time,foot:P.foot,kind:art,was:w.kind,wasF:w.foot});Folk.event(t,'The '+t.name+' began to rebuild '+Strategic.title(old)+' as a '+P.name+'.','building');return old}
    const nm=Tongue.bare(Folk.placeName(t,'mountain')),s={id:this.nid++,k,made:1,x,y,w:4,v:k==='fort'?.9:.6,name:nm,namer:t.name,by:t.id,built:t.id,since:W.time,since0:W.time,toll:0,passed:0,held:[{t:t.id,n:t.name,at:W.time}],front:o?o.id:0,food:0,cond:1,manAt:-1e9,post:{lv,prog:.02,t:t.id,x,y,at:W.time,foot:P.foot,kind:art,was:null,wasF:0,item:1}};
    Fort.clearAt(s.post,P.foot*.72);Strategic.list.push(s);t._posts=null;Military.note(t,'The '+t.name+' sent men to build a '+P.name+' at '+nm+(o?', on the road to the '+o.name:'')+'.');return s},
  /* one second of one pair of hands (Military.work, state 'raise') */
  labour(p,t,s,dt){const v=dt*(.7+(p.skill.build||0)*.5)*Tech.build(t);p.skill.build=Math.min(1,(p.skill.build||0)+dt*.0006);if(s.road){this.lay(t,s,v);return}const o=s.post;if(!o||o.prog>=1)return;const P=INFRA_WORKS[s.k][o.lv];let f=1;for(const g in P.cost)if((t.res[g]||0)<1.5)f*=g==='stone'?.3:.5;const d=Math.min(1-o.prog,v*f/P.work);for(const g in P.cost)if((t.res[g]||0)>=1.5){t.res[g]-=P.cost[g]*d;Econ.flow(t,g,-P.cost[g]*d)}o.prog+=d;if(o.prog>.9999)o.prog=1;if(o.prog>=1)this.finish(t,s)},
  finish(t,s){const o=s.post,P=INFRA_WORKS[s.k][o.lv];o.was=null;o._q=null;o.at=W.time;s.cond=1;s.manAt=W.time;this.stats[s.k==='fort'?'forts':'towers']++;t.mil.planT=0;Folk.event(t,'The '+P.name+' at '+s.name+' was finished. '+(s.k==='fort'?'A garrison moved in, with bread for many days.':'From up there the road can be watched for a day\'s march.'),'war');if(s.k==='fort'&&typeof History!=='undefined'&&!t.mil.toldFort){t.mil.toldFort=1;History.add(t,'The '+t.name+' built their first fort, at '+s.name+'.','war')}},
  /* how the watch is shared out: [{s, n, told}] (Military.tick). Forts and works in hand come first, then the old order */
  watch(t,P,old,most,each,full){const S=Military.soldiers(t).length,M=t.mil,out=[],o=s=>{const q=old.find(q=>q.s===s.id);return q?q.told:0},days=t.store/Math.max(1,t.members.size*.67);let left=most*each+(S>=4&&days>1?Math.floor(S*(M.threat>.5?.3:.22)):0);left=Math.min(left,Math.max(most*each,Math.ceil(S*.4)));
    const A=P.filter(s=>s.made).sort((a,b)=>(this.up(a)?1:0)-(this.up(b)?1:0)||(b.k==='fort')-(a.k==='fort')),B=P.filter(s=>!s.made);
    for(const s of A){if(left<=0)break;const L=INFRA_WORKS[s.k][s.post.lv],n=Math.min(left,this.up(s)?L.men:3);out.push({s:s.id,n,told:o(s)});left-=n}
    /* a gang for the road, on top of the watch */
    if(M.road&&days>1.4&&S>=6&&!War.of(t).length)out.push({s:M.road.id,n:Math.min(3,1+Math.floor(S*.1)),told:1});
    for(const s of B.slice(0,most||0)){if(left<=0&&A.length)break;const n=s.post&&s.post.lv>=3&&full>=3?Math.max(each,Math.min(3,left)):each;out.push({s:s.id,n,told:o(s)});left-=n}return out},
  /* bread brought by those who come to relieve the watch */
  load(t,s,p){if(!s.made&&!(s.post&&s.post.prog>=1&&s.post.lv>=2)||s.road)return 0;const cap=s.made?this.level(s).bread:8,x=Math.min(cap-(s.food||0),(this.paved(t,s)?4.5:2.6)*(p.ride?1.4:1),Math.max(0,t.store-t.members.size*.8)*.1);if(x<.3)return 0;t.store-=x;return x},
  paved(t,s){return(t.mil.roads||[]).some(r=>r.s===s.id)},
  /* places nobody mans fall down; places taken by an enemy from far away are burned */
  keep(){for(const s of Strategic.list.slice()){if(!s.made)continue;const t=Folk.tribes.get(s.by),b=Folk.tribes.get(s.built),at=t?this.men(s).length:0;if(at)s.manAt=W.time;const o=s.post;if(!o)continue;
      if(t&&s.by!==s.built&&W.time-s.since>DAY&&Math.hypot(t.camp.x-s.x,t.camp.y-s.y)>30){this.raze(s,t,b);continue}
      if(t&&at&&(t.res.wood||0)>.15*o.lv&&o.prog>=1){if(s.cond<1){t.res.wood-=.08*o.lv;s.cond=Math.min(1,s.cond+.06)}}else if(W.time-Math.max(s.manAt,o.at)>YEAR*.6)s.cond-=o.prog<1?.02:.008;
      if(s.food>0&&!at)s.food=Math.max(0,s.food-.03);
      if(s.cond<=0){this.stats.ruined++;const q=t||b;if(q&&o.prog>=1)Folk.event(q,'Nobody had kept watch at '+Strategic.title(s)+' for years. It fell to ruin.','war');this.remove(s)}}},
  raze(s,t,b){this.stats.razed++;Folk.event2(t,b||t,'The '+t.name+' burned '+Strategic.title(s)+(b?', which the '+b.name+' had built,':'')+' for it was too far away to hold.','war');this.remove(s,1)},
  remove(s,burn){Strategic.list=Strategic.list.filter(q=>q!==s);if(burn&&typeof Fires!=='undefined'&&Fires.wreck)Fires.wreck(s);for(const t of Folk.tribes.values())if(t.mil){if(t.mil.road&&t.mil.road.s===s.id)t.mil.road=null;if(t.mil.roads)for(const r of t.mil.roads)if(r.s===s.id)r.s=0}},
  /* ---------- roads for the army ---------- */
  head(id){if(!(id>=this.HEAD)||!Folk.tribes)return undefined;const t=Folk.tribes.get(id-this.HEAD),R=t&&t.mil&&t.mil.road;if(!R)return undefined;const q=R.pts[Math.min(R.n,R.pts.length-1)];return Object.assign(R._o||(R._o={}),{id,road:1,k:'road',by:t.id,x:q[0],y:q[1],w:3,v:0,name:'the road to '+R.name})},
  road(t){const M=t.mil,e=t.era||1;if(e<3||M.road||War.of(t).length||Military.soldiers(t).length<6||Econ.days(t)<1.4)return;const L=M.roads||(M.roads=[]),stone=Tech.has(t,'masonry')&&e>=4;
    const C=Strategic.of(t).filter(s=>STRAT_KINDS[s.k].land&&s.k!=='valley'&&s.post&&s.post.prog>=1&&Math.hypot(s.x-t.camp.x,s.y-t.camp.y)>5&&Math.hypot(s.x-t.camp.x,s.y-t.camp.y)<30&&(s.made||s.post.lv>=2)).sort((a,b)=>(b.k==='fort')-(a.k==='fort')||Math.hypot(a.x-t.camp.x,a.y-t.camp.y)-Math.hypot(b.x-t.camp.x,b.y-t.camp.y));
    let s=C.find(s=>!L.some(r=>r.s===s.id&&(r.at0===t.camp.since))),pave=0;if(s&&stone&&(t.res.stone||0)>14)pave=1;if(!s&&stone&&(t.res.stone||0)>18){s=C.find(s=>L.some(r=>r.s===s.id&&!r.paved));pave=1}if(!s)return;
    const P=WarCamp.way(t.camp.x,t.camp.y,s.post.x,s.post.y+.4);if(P.length<4||P.length>60)return;const pts=P.slice(2).map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)]);M.road={id:this.HEAD+t.id,s:s.id,name:Strategic.title(s),pts,n:0,w:0,paved:pave,at:W.time};Military.note(t,'Soldiers of the '+t.name+' began to '+(pave?'pave a road':'cut a road')+' from '+t.camp.name+' to '+Strategic.title(s)+'.')},
  lay(t,s,v){const M=t.mil,R=M.road;if(!R)return;R.w+=v;const c=R.paved?this.PAVE_W:this.ROAD_W;while(R.w>=c&&M.road){if(R.paved){if((t.res.stone||0)<.3){R.paved=0;continue}t.res.stone-=.3;Econ.flow(t,'stone',-.3)}R.w-=c;const a=R.n?R.pts[R.n-1]:[t.camp.x,t.camp.y],b=R.pts[R.n];Roads.stamp([a,b],R.paved);const i=(b[1]|0)*W.N+(b[0]|0),tr=W.veg.cell[i];if(tr)for(const q of tr.slice())Settle.fell(q);this.stats.cells++;R.n++;
      if(R.n>=R.pts.length){const L=M.roads||(M.roads=[]),o=L.find(r=>r.s===R.s);if(o)Object.assign(o,{pts:R.pts,paved:R.paved,at:W.time,at0:t.camp.since,len:R.pts.length});else L.push({s:R.s,pts:R.pts,name:R.name,len:R.pts.length,paved:R.paved,at:W.time,at0:t.camp.since});this.stats.roads++;M.road=null;Way.cache.clear();Folk.event(t,'A '+(R.paved?'paved ':'')+'road now runs from '+t.camp.name+' to '+R.name+': men and bread get there in half the time.','war')}}},
  on(x,y){const R=Trails.RD;if(!R)return false;const M=W.N*Trails.R;return R[((y*Trails.R)|0)*M+((x*Trails.R)|0)]>4},
  /* ---------- the watch and the war (twice a second or so) ---------- */
  beacon(t,s,B){if(s.beacon>W.time)return;s.beacon=W.time+DAY*.45;this.stats.beacons++;s.lit=(s.lit||0)+1;const M=Military.of(t);M.scare=Math.max(M.scare||0,.85);const a=Folk.tribes.get(B.att);if(!(s.toldB>W.time-DAY*2)){s.toldB=W.time;War.ev(t,'The beacon at '+Strategic.title(s)+' was lit: warriors of the '+(a?a.name:'enemy')+' were on the road.')}
    /* the call is passed on from tower to tower, and those who have time to arm themselves do */
    for(const q of this.sites(t))if(q!==s&&this.up(q)&&this.manned(q)&&Math.hypot(q.x-s.x,q.y-s.y)<STRAT_KINDS[q.k].sight+8)q.beacon=Math.max(q.beacon||0,s.beacon-DAY*.05)},
  war(){const S=Strategic.list.filter(s=>s.made&&this.up(s));if(!S.length)return;for(const B of Command.all()){if(B.field||/^(fight|siege|march)$/.test(B.phase))continue;const w=B.w;for(const s of S){const d2=(s.x-B.x)**2+(s.y-B.y)**2;if(d2>400)continue;const t=Folk.tribes.get(s.by);if(!t)continue;const foe=w&&!w.over&&(B.def===t.id&&B.att!==t.id);
        if(foe){if(!this.manned(s))continue;const K=STRAT_KINDS[s.k];if(d2<K.sight*K.sight&&B.phase!=='home')this.beacon(t,s,B);if(d2<56&&!(B.obj.k==='place'&&B.obj.s===s.id))this.harry(B,s,t);continue}
        if(d2<20&&(B.att===t.id||t.allies&&t.allies[B.att]||t.overlord===B.att)&&!(B.fedAt===s.id)){const F=Command.men(B);if(!F.length)continue;const want=(1.7-(B.food||0))*F.length,x=Math.min(s.food||0,Math.max(0,want));if(x>.8){s.food-=x;B.food=(B.food||0)+x/F.length;B.fedAt=s.id;this.stats.fed++;for(const p of F)p.energy=Math.min(1,p.energy+.12);Command.log(B,'took bread and rest at '+Strategic.title(s))}}}}},
  /* an enemy who marches past a garrison pays for it */
  harry(B,s,t){const G=this.men(s).filter(p=>p.hp>.45);if(G.length<2)return;if((B.hrd||(B.hrd={}))[s.id]>W.time)return;const F=Command.men(B);if(!F.length||F.length>G.length*14&&Math.random()<.5){B.hrd[s.id]=W.time+DAY*.25;return}B.hrd[s.id]=W.time+DAY*.4;this.stats.harried++;s.harried=(s.harried||0)+1;
    const str=G.reduce((a,p)=>a+Military.str(p,t),0),n=Math.max(1,Math.round(str*(s.post.lv>1?.55:.4)*(.6+Math.random()*.8)));let dead=0,hurt=0;for(let k=0;k<n;k++){const q=F[Math.floor(Math.random()*F.length)];if(q.dead)continue;q.hp-=.12+Math.random()*.3;q.fought=W.time;if(q.hp<=0){Folk.die(q,'killed on the march past '+Strategic.title(s));B.dead.att++;dead++;if(B.w&&B.w.dead)B.w.dead[Command.side(B.w,Folk.tribes.get(B.att))]=(B.w.dead[Command.side(B.w,Folk.tribes.get(B.att))]||0)+1}else hurt++}
    const cut=Math.min(B.food||0,.12*G.length/Math.max(1,F.length/6));B.food=Math.max(0,(B.food||0)-cut);if(cut>.02)this.stats.cut++;for(const p of G){p.sol.xp=Math.min(1,p.sol.xp+.01);if(Math.random()<.12)p.hp-=.15*Math.random()}
    Command.log(B,'was harried from '+Strategic.title(s)+(dead?', '+dead+' killed':'')+(hurt?', '+hurt+' wounded':''));if(!(s.toldH>W.time-DAY*3)){s.toldH=W.time;const a=Folk.tribes.get(B.att);Folk.event2(t,a||t,'The garrison of '+Strategic.title(s)+' fell on the '+(a?a.name:'enemy')+' as they marched past'+(dead?', and killed '+dead:'')+'.','war')}},
};
/* ---------- where it meets the rest ---------- */
DV.on('worldBuilt',()=>Infra.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;Infra.acc+=sd;if(Infra.acc>=.6){Infra.acc=0;Infra.war()}Infra.kt=(Infra.kt||0)+sd;if(Infra.kt>=DAY/2){Infra.kt=0;Infra.keep()}});
{const T0=Military.tick;Military.tick=function(t){const r=T0.apply(this,arguments);Infra.tick(t);return r};
 const N0=Military.need;Military.need=function(t,ppl,mine){const w=N0.apply(this,arguments);return w&&!(!w.replace&&t.noSite&&W.time-t.noSite[w.kind]<YEAR)?w:Infra.need(t,ppl,mine)||null};
 const C0=Military.canType;Military.canType=function(t,id){return C0.apply(this,arguments)&&Infra.allows(t,id)};
 const E0=Military.makeElite;Military.makeElite=function(t){if(Infra.allows(t,'elite'))return E0.apply(this,arguments)};
 /* no more standing soldiers than there are beds, the few who are billeted in houses, and those at the forts */
 const W0=Military.want;Military.want=function(t,A,days){const r=W0.apply(this,arguments),M=t.mil;if(!(r.full>0)){M.noBeds=0;return r}const room=5+Infra.beds(t)+Infra.sites(t).filter(s=>s.k==='fort'&&Infra.up(s)).length*3,cur=Military.soldiers(t).filter(p=>p.sol.full).length,m=Math.max(cur,room);M.noBeds=r.full>room?1:0;if(r.full>m){r.full=m;r.why=r.why||'there are no beds for more soldiers'}return r};
 const O0=Military.order;Military.order=function(t){const k=O0.apply(this,arguments);if(k)return k;const L=Infra.spare(t),r=t.res||{};if(!L)return k;for(const g of['sword','spear'])if(L[g]&&GEAR[g].metal&&(r.metal||0)>=GEAR[g].metal.metal+1.2&&(r.wood||0)>=(GEAR[g].metal.wood||0)+1)return g;return k};
 const K0=Military.toMake;Military.toMake=function(t){const k=K0.apply(this,arguments);if(k)return k;const L=Infra.spare(t),r=t.res||{};if(!L)return k;for(const g of['spear','shield','bow'])if(L[g]&&GEAR[g].make){let ok=1;for(const m in GEAR[g].make)if((r[m]||0)<GEAR[g].make[m]+4)ok=0;if(ok)return g}return k};
 const X0=Military.pace;Military.pace=function(p){return X0.apply(this,arguments)*(Infra.on(p.x,p.y)?1.12:1)};
 const H0=Settle.homes;Settle.homes=function(t,ppl,mine){const B=ppl.filter(p=>p.sol&&p.sol.bed&&Settle.byId.get(p.sol.bed)&&!Settle.byId.get(p.sol.bed).gone);const r=H0.call(this,t,B.length?ppl.filter(p=>!B.includes(p)):ppl,mine);for(const p of B)p.home=p.sol.bed;return r};
 const S0=Settle.cap;Settle.cap=function(t){return S0.apply(this,arguments)+(t.mil&&t.mil.bedded||0)};
 const P0=Skins.pick;Skins.pick=function(b){const a=INFRA_ART[b.kind];if(a){const t=Folk.tribes.get(b.tribe);return t&&INFRA_DRY[b.kind]&&this.desert(t)?INFRA_DRY[b.kind]:a}return P0.apply(this,arguments)};
 /* bread: the army granary behind the store */
 for(const k of['next','form','ask','force','alarm1'])if(Command[k]){const f=Command[k];Command[k]=k==='next'?function(w,t){return Infra.lend(t,()=>f.apply(this,arguments))}:k==='form'?function(w,t){return Infra.lend(t,()=>f.apply(this,arguments))}:k==='ask'?function(w,v){return Infra.lend(v,()=>f.apply(this,arguments))}:f}
 /* a town that falls loses the arms on its racks and the bread of its army */
 const F0=Siege.fall;Siege.fall=function(B,w,t,d,how){const mild=SIEGE_FALLS[how]&&SIEGE_FALLS[how].mild,k=Infra.take(d,mild?.25:.6,t),D=d.mil&&d.mil.depot,x=D&&D.food>0?D.food*(mild?.3:.8):0;if(x){D.food-=x;B.food=(B.food||0)+Math.min(1.5,x/Math.max(1,B.F.length));}Infra.stats.looted+=k;const r=F0.apply(this,arguments);if(k>=3)Folk.event2(t,d,'The '+t.name+' carried '+k+' arms out of the armoury of '+d.camp.name+'.','war');return r}}
