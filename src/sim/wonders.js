/* ---- src/sim/wonders.js ---- */
'use strict';
/* ===== Phase 3.5: the holy places of the desert peoples, the great sanctuaries, pilgrimage, the fallen star =====
   Small shrines (one picture per god's domain, at most two of a kind in a tribe): see Faith.need.
   The great sanctuaries (GRAND) are wonders: each can stand only once in the whole world. A desert people raises one
   only when its own history calls for it, and only the one that fits its faith:
     Grand Sun Sanctuary          the sun is the chief of their gods and they lived through two great droughts
     Temple of the Ancestral Skull a hero-ancestor and a god of death or of the beasts, many graves, and a great beast slain
     Circle of Celestial Obelisks  the sky, the moon or the storm rules their gods and they have watched it for years
     Starfall Sanctuary           a star fell from the sky and their shaman was the first to reach it and claim it
     Sanctum of the Oasis         a water goddess among their greatest gods and an oasis no one else holds
     Grand Offering Shrine        a people of the earth, the herd or the fire that has made offerings in hard times
   It is raised far from the camp (on the highest ground a long walk away, at the fallen star, at the oasis, at the
   tribe's first camp), by work crews who go out for days with food and water, sleep in tents at the site and come back,
   for years: the sanctuary rises slowly out of its scaffold.
   Pilgrimage: when a tribe's faith has a great sanctuary, its shaman must go there once a moon (two days) to worship. A
   shaman who has never made the pilgrimage cannot heal. */
const MONTH=DAY*2;   /* a moon: the pilgrims' month */
const DESERT_SHRINE={sun:'sun_altar',moon:'eclipse_altar',sky:'sandstorm_monolith',storm:'sandstorm_monolith',earth:'rock_cairn_shrine',water:'sacred_spring_shrine',fire:'ritual_fire_shrine',
  beast:'bone_arch_altar',death:'ossuary_pit',winter:'rock_cairn_shrine',mountain:'rock_cairn_shrine',forest:'spirit_tree_shrine',herd:'bone_arch_altar',craft:'ritual_fire_shrine',hero:'sacred_totem_shrine',unseen:'mirage_well'};
Object.assign(SHELTER,{
  sacred_totem_shrine:{name:'Ancestor totem shrine',cat:'culture',cap:0,cost:{wood:4,stone:3},work:26,foot:2,ring:[3.5,5.5],fn:'A pole of carved ancestor faces crowned with skulls, in a ring of standing stones.'},
  sun_altar:{name:'Sun altar',cat:'culture',cap:0,cost:{stone:6},work:30,foot:2,ring:[3.5,5.5],fn:'A sandstone altar carved with suns, where gifts are laid for the sun god.'},
  bone_arch_altar:{name:'Bone arch',cat:'culture',cap:0,cost:{stone:3,wood:1},work:22,foot:2,ring:[3.5,5.5],fn:'An arch of great tusks and ribs over a stone table: the altar of the spirits of the beasts.'},
  rock_cairn_shrine:{name:'Rock cairn shrine',cat:'culture',cap:0,cost:{stone:6},work:26,foot:1.9,ring:[3.5,5.5],fn:'A carved rock on a cairn, hung with skulls and teeth.'},
  ritual_fire_shrine:{name:'Fire shrine',cat:'culture',cap:0,cost:{stone:4,wood:3},work:22,foot:2,light:1,ring:[3.5,5.5],fn:'A ring of painted posts round a fire that is never let die.'},
  sacred_spring_shrine:{name:'Sacred spring',cat:'culture',cap:0,cost:{stone:6},work:28,foot:2,ring:[3.5,5.5],fn:'Water running into a stone basin under skulls: the shrine of the water goddess.'},
  spirit_tree_shrine:{name:'Spirit tree',cat:'culture',cap:0,cost:{wood:1,hides:1},work:14,foot:2,ring:[3.5,5.5],fn:'A dead tree of the desert hung with dream nets and gifts.'},
  eclipse_altar:{name:'Eclipse altar',cat:'culture',cap:0,cost:{stone:8},work:34,foot:2.1,light:1,ring:[3.5,5.5],fn:'A stone disc with the dark moon over the sun: here the moon is honoured.'},
  sandstorm_monolith:{name:'Storm stone',cat:'culture',cap:0,cost:{stone:6},work:28,foot:1.9,ring:[3.5,5.5],fn:'A great stone carved with the winds, where the storm is asked to pass.'},
  ossuary_pit:{name:'Bone pit',cat:'culture',cap:0,cost:{stone:5,wood:2},work:26,foot:2.1,light:1,ring:[3.5,5.5],fn:'A walled pit of bones round a fire: the house of the keeper of the dead.'},
  mirage_well:{name:'Mirage well',cat:'culture',cap:0,cost:{stone:6},work:28,foot:2,ring:[3.5,5.5],fn:'A dark well under a stone gate: they say the hidden power looks out of its water.'},
  desert_pyramid:{name:'Stepped pyramid',cat:'culture',cap:0,cost:{stone:24,wood:4},work:160,foot:2.6,light:1,ring:[4.5,7],fn:'A stepped pyramid with a fire on top: the house of the chief of their gods.'},
  grand_sun_sanctuary:{name:'Grand Sun Sanctuary',cat:'wonder',cap:0,cost:{stone:90,wood:20},work:3200,foot:6,light:1,fn:'A terraced sanctuary of the sun, raised over many years far from any camp. Pilgrims come here once a moon.'},
  ancestral_skull_temple:{name:'Temple of the Ancestral Skull',cat:'wonder',cap:0,cost:{stone:80,wood:25,hides:10},work:3400,foot:6,light:1,fn:'The skull and bones of a giant beast raised over a temple of the ancestors.'},
  obelisk_circle:{name:'Circle of Celestial Obelisks',cat:'wonder',cap:0,cost:{stone:100},work:3000,foot:6,light:1,fn:'A ring of carved obelisks round a fire: the sky is watched and worshipped here.'},
  starfall_sanctuary:{name:'Starfall Sanctuary',cat:'wonder',cap:0,cost:{stone:85,wood:15},work:3000,foot:6,light:1,fn:'Built round the star that fell from the sky, which still glows in its iron ring.'},
  oasis_sanctum:{name:'Sanctum of the Oasis',cat:'wonder',cap:0,cost:{stone:90,wood:20},work:3200,foot:6,fn:'Arcades and waterfalls round the holy water of the oasis.'},
  grand_offering_shrine:{name:'Grand Offering Shrine',cat:'wonder',cap:0,cost:{stone:70,wood:20},work:2800,foot:5.6,light:1,fn:'A great stepped altar where the gifts of the whole people are burned.'}});
const GRAND={
  grand_sun_sanctuary:{doms:['sun'],site:'high',why:'the sun that burned them through the great droughts',
    ok:(t,F,top)=>top.includes('sun')&&(F.droughts||0)>=2},
  ancestral_skull_temple:{doms:['hero','death','beast'],site:'rock',why:'their ancestors and the great beast they slew',
    ok:(t,F,top)=>F.gods.some(g=>g.dom==='hero')&&F.gods.some(g=>g.dom==='death'||g.dom==='beast')&&(t.graves||[]).length>=10&&Object.keys(t.stats.kills||{}).some(k=>SPECIES[k]&&SPECIES[k].mass>=6.5)},
  obelisk_circle:{doms:['sky','moon','storm'],site:'high',why:'the sky they have watched for so long',
    ok:(t,F,top)=>top.some(d=>d==='sky'||d==='moon'||d==='storm')&&((F.count&&F.count.festival||0)>=6||F.sawStar)},
  starfall_sanctuary:{doms:['sky','unseen','moon','storm'],site:'star',why:'the star that fell to them from the sky',
    ok:(t,F)=>Wonders.star&&Wonders.star.owner===t.id&&!Wonders.star.used&&F.gods.length>=2},
  oasis_sanctum:{doms:['water'],site:'oasis',why:'the holy water of the oasis',
    ok:(t,F,top)=>top.includes('water')&&!!Wonders.oasisFor(t)},
  grand_offering_shrine:{doms:['earth','herd','fire','sun'],site:'home',why:'the gifts that saved them in hard times',
    ok:(t,F,top)=>(F.count&&F.count.offering||0)>=3&&['earth','herd','fire'].some(d=>top.includes(d))}};

const Wonders={
  star:null,fall:null,acc:0,acc2:0,
  reset(){this.star=null;this.fall=null;this.acc=0;this.acc2=0},
  desert(t){const i=Eco.idx(t.camp),h=HAB[Env.hk[i]];return Veg.DD&&Veg.DD[i]<=9||h==='desert'},
  shrineKind(t,dom){return this.desert(t)?DESERT_SHRINE[dom]:DOMAINS[dom].shrine},
  exists(kind){return Settle.list.some(b=>b.kind===kind)},
  /* ---------- choosing and starting a great sanctuary ---------- */
  plan(t){const F=t.faith;if(!F||!F.gods.length||t.wonder||t.moving||t.era<2||!this.desert(t))return;const ppl=t.members.size;
    if(ppl<16||W.time-t.founded<YEAR*4||t.store<ppl*1.5)return;
    const top=F.gods.slice().sort((a,b)=>(b.fav||0)-(a.fav||0)).slice(0,2).map(g=>g.dom);let best=null,bs=0;
    for(const[k,G]of Object.entries(GRAND)){if(this.exists(k)||!G.ok(t,F,top))continue;const s=Math.max(...G.doms.map(d=>{const g=F.gods.find(g=>g.dom===d);return g?(g.fav||0)+1:0}),.5);if(s>bs){bs=s;best=k}}
    if(!best)return;const site=this.site(t,GRAND[best].site);if(!site)return;
    const b=Settle.add({kind:best,x:site[0],y:site[1],tribe:t.id,prog:0,done:0,since:W.time,res:[],got:{},wonder:1});if(Settle.clearAround)Settle.clearAround(b,4.2);
    const g=F.gods.find(g=>GRAND[best].doms.includes(g.dom))||Faith.chief(t);b.god=g?g.name:'';b.rid=F.rid;b.started=W.time;t.wonder=b.id;
    const ang=Math.atan2(site[1]-t.camp.y,site[0]-t.camp.x);t.siteItems=[{kind:'hide_tent',x:site[0]-Math.cos(ang)*4.8+.9,y:site[1]-Math.sin(ang)*4.8,foot:1.15,item:1,t:t.id},{kind:'hide_tent',x:site[0]-Math.cos(ang)*4.8-.9,y:site[1]-Math.sin(ang)*4.8+.4,foot:1.15,item:1,t:t.id,flip:1},{kind:'prop_cookfire',x:site[0]-Math.cos(ang)*4.4,y:site[1]-Math.sin(ang)*4.4+.9,foot:.8,item:1,t:t.id}];
    if(best==='starfall_sanctuary')this.star.used=1;
    const d=Math.round(Math.hypot(site[0]-t.camp.x,site[1]-t.camp.y));
    Folk.event(t,'The '+t.name+' resolved to raise the '+SHELTER[best].name+(b.god?' for '+b.god:'')+', for '+GRAND[best].why+'. It is to stand '+d+' steps from their camp; it will take them many years.','faith');
    History.add(t,'The '+t.name+' began the '+SHELTER[best].name+'.','faith')},
  /* far from the camp: high ground, rock, the fallen star, an oasis, or the place of their first camp */
  site(t,how){const c=t.camp,rg=Eco.region(c.x,c.y),N=W.N;
    const clear=(x,y)=>{if(x<6||y<6||x>N-6||y>N-6)return false;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){if(!Folk.ok(x+dx,y+dy)||Eco.Wet[Eco.idx({x:x+dx,y:y+dy})])return false}
      for(const b of Settle.list)if(Math.hypot(b.x-x,b.y-y)<6)return false;for(const o of Folk.tribes.values())if(Math.hypot(o.camp.x-x,o.camp.y-y)<12)return false;return Eco.region(x,y)===rg};
    if(how==='star'){const s=this.star;for(let k=0;k<30;k++){const x=s.x+(Math.random()-.5)*k*.3,y=s.y+(Math.random()-.5)*k*.3;if(clear(x,y))return[x,y]}return null}
    if(how==='oasis'){const o=this.oasisFor(t);if(!o)return null;for(let k=0;k<60;k++){const a=Math.random()*6.283,r=o.rg+1.5+Math.random()*2,x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;if(clear(x,y))return[x,y]}return null}
    if(how==='home'&&t.firstCamp&&Math.hypot(t.firstCamp.x-c.x,t.firstCamp.y-c.y)>=16&&clear(t.firstCamp.x,t.firstCamp.y))return[t.firstCamp.x,t.firstCamp.y];
    let best=null,bs=-1e9;for(let k=0;k<500;k++){const a=Math.random()*6.283,r=18+Math.random()*14,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;if(!clear(x,y))continue;const i=Eco.idx({x,y});
      const s=(how==='rock'?(Eco.Ac?Eco.Ac[i]:0)*.05:0)+W.H[i]*3+(Veg.DD&&Veg.DD[i]<=3?.15:0);if(s>bs){bs=s;best=[x,y]}}return best},
  oasisFor(t){if(!W.oases)return null;for(const o of W.oases){const d=Math.hypot(o.x-t.camp.x,o.y-t.camp.y);if(d<12||d>45)continue;if([...Folk.tribes.values()].some(q=>q!==t&&Math.hypot(q.camp.x-o.x,q.camp.y-o.y)<12))continue;if(this.exists('oasis_sanctum'))return null;return o}return null},
  /* ---------- the work crews ---------- */
  crewTick(t,b,dt){const d=SHELTER[b.kind],ppl=t.members.size;
    if((this.acc2||0)<.01){const crew=Folk.member(t,p=>p.crew===b.id).length,want=t.store>ppl*1.2&&!t.moving?Math.min(6,Math.max(2,Math.floor(ppl*.18))):0;
      if(crew<want){const c=Folk.member(t,p=>!p.crew&&!p.ship&&p.role!=='fisher'&&!p.pilgrim&&p.age>=16&&p.age<50&&p.hp>.7&&p.hunger<.5&&p.id!==t.chief&&p.id!==t.shaman&&!(p.preg>.3)&&!p.mc&&!p.trap&&p.energy>.5&&!/^(infant|soldier|smith|toolmaker|potter|miner|scribe|herder)$/.test(p.role)).sort((a,b)=>((b.role==='builder')-(a.role==='builder'))||((b.skill.build||0)-(a.skill.build||0)))[0];
        if(c){c.crew=b.id;c.crewEnd=W.time+DAY*(2.5+Math.random()*1.5);Folk.note(c,'Went out to work on the '+d.name);Folk.done(c)}}}},
  /* each person of a crew or on a pilgrimage lives from what they carried */
  supply(p,t){if(p.hunger>.45&&t.store>.5){const k=Math.min(.5,p.hunger);t.store-=k;p.hunger-=k}if(p.thirst>.4)p.thirst=.12;if(p.warmth<.5)p.warmth=.6},
  /* called from Folk.decide: a crew member's day (work) and night (sleep in the tents at the site) */
  decide(p,t,c){if(p.pilgrim)return this.pilgrimStep(p,t,c);const b=Settle.byId.get(p.crew);
    if(!b||b.done||b.tribe!==t.id||W.time>p.crewEnd||t.store<t.members.size*.4||t.moving){p.crew=0;return false}
    const a=(p.id*2.399)%6.283,r=SHELTER[b.kind].foot*.55+.5,sx=b.x+Math.cos(a)*r,sy=b.y+Math.sin(a)*r*.75,near=Math.hypot(p.x-b.x,p.y-b.y)<7;
    if(c.night&&near){const ti=t.siteItems&&t.siteItems[p.id%2];if(ti){if(Math.hypot(p.x-ti.x,p.y-ti.y)>1.2&&p.state!=='sleep'&&!(p.state==='idle'&&p.stT>4)){Folk.set(p,'idle',ti.x+.3,ti.y+.4);return true}}if(p.state!=='sleep')Folk.set(p,'sleep');return true}
    if(p.energy<.06||p.state==='sleep'&&p.energy<.7){if(p.state!=='sleep')Folk.set(p,'sleep');return true}   /* they used to work on for days without sleep when the beds of the site could not be reached */
    Folk.set(p,'wonder',sx,sy);return true},
  work(p,t,dt){const b=Settle.byId.get(p.crew);if(!b||b.done){p.crew=0;Folk.done(p);return}if(!Folk.arrived(p,.6))return;
    const d=SHELTER[b.kind];let rate=dt*(1.2+(p.skill.build||0)*.8),mat=true;const u=rate/d.work;
    for(const k in d.cost){const need=d.cost[k]*u;if((t.res[k]||0)>=need){t.res[k]-=need;b.got[k]=(b.got[k]||0)+need}else mat=false}
    if(!mat)rate*=.5;   /* without stone brought from camp they cut it on the spot: slower */
    b.prog=Math.min(1,b.prog+rate/d.work);p.face=(b.x-b.y)<(p.x-p.y)?1:-1;if(((W.time+p.id*.37)%1.4)<dt)p.lunge=.3;
    if(b.prog>=1)this.finish(b,t)},
  finish(b,t){b.done=1;b.prog=1;b.finished=W.time;t.wonder=0;t.siteItems=null;const F=t.faith,yrs=Math.max(1,Math.round((W.time-b.started)/YEAR));
    for(const id of t.members){const p=Folk.byId.get(id);if(p&&p.crew===b.id){p.crew=0;Folk.done(p)}}
    if(F){F.dev=Math.min(1,F.dev+.3);const g=F.gods.find(g=>g.name===b.god);if(g)g.fav+=30}
    Folk.event(t,'After '+(yrs===1?'a year':yrs+' years')+' of work the '+SHELTER[b.kind].name+' stands finished'+(b.god?', the holy place of '+b.god:'')+'. From now on their shamans go there on pilgrimage every moon.','faith');
    History.add(t,'The '+t.name+' finished the '+SHELTER[b.kind].name+', one of the great holy places of the world.','faith')},
  /* ---------- pilgrimage ---------- */
  holyFor(t){const F=t&&t.faith;if(!F)return[];return Settle.list.filter(b=>b.wonder&&b.done&&(b.tribe===t.id||F.rid&&b.rid===F.rid))},
  canHeal(p,t){if(!t||!t.faith)return true;return!this.holyFor(t).length||(p.hajj||0)>0},
  /* a shaman's moon: go to the great sanctuary (or, after a star has fallen, to claim it) */
  goPilgrim(p,t,c){if(c.night||p.hp<.5||p.pilgrim||t.moving)return false;
    const S=this.star;if(S&&!S.owner&&t.faith&&t.faith.gods.length&&Math.hypot(S.x-t.camp.x,S.y-t.camp.y)<50&&!Folk.member(t,q=>q.pilgrim==='star').length){p.pilgrim='star';p.pstage='go';Folk.event(t,p.name+' the shaman set out to find the star that fell from the sky.','faith');return this.pilgrimStep(p,t,c)}
    if(W.time-(p.hajjAt||-1e9)<MONTH)return false;const H=this.holyFor(t).filter(b=>Math.hypot(b.x-t.camp.x,b.y-t.camp.y)<70).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(!H)return false;
    p.pilgrim=H.id;p.pstage='go';if(!p.hajj)Folk.event(t,p.name+' the shaman set out on the first pilgrimage to the '+SHELTER[H.kind].name+'.','faith');return this.pilgrimStep(p,t,c)},
  pilgrimStep(p,t,c){const star=p.pilgrim==='star',b=star?null:Settle.byId.get(p.pilgrim),S=this.star;
    if(star?!S||S.owner&&S.owner!==t.id&&p.pstage==='go':!b||!b.done){p.pilgrim=0;return false}
    const X=star?S.x:b.x,Y=star?S.y+.8:b.y+SHELTER[b.kind].foot*.45+.4;
    if(p.pstage==='go'){Folk.set(p,'pilgrim',X+(Math.random()-.5)*.6,Y);return true}
    if(p.pstage==='pray'){if(W.time<p.prayEnd){if(p.state!=='pray')Folk.set(p,'pray');return true}this.prayed(p,t);return false}
    p.pilgrim=0;return false},
  arrive(p,t){if(p.pstage!=='go')return;if(p.pilgrim==='star'){const S=this.star;if(S&&!S.owner){S.owner=t.id;S.tribe=t.name;Faith.feel(t,'sky',6,'the star that fell from the sky and which '+p.name+' claimed for them');Faith.feel(t,'unseen',3);
        Folk.event(t,p.name+' the shaman reached the fallen star first and claimed it for the '+t.name+': the place is holy to them now.','faith');History.add(t,'The '+t.name+' claimed the star that fell from the sky.','faith')}
      p.pilgrim=0;Folk.done(p);return}
    p.pstage='pray';p.prayEnd=W.time+DAY*.2;Folk.set(p,'pray')},
  prayed(p,t){const b=Settle.byId.get(p.pilgrim);p.hajj=(p.hajj||0)+1;p.hajjAt=W.time;p.pilgrim=0;p.pstage='';if(t.faith){t.faith.dev=Math.min(1,t.faith.dev+.04);t.faith.pilgrims=(t.faith.pilgrims||0)+1}
    Folk.note(p,'Made the pilgrimage to the '+(b?SHELTER[b.kind].name:'holy place')+' ('+p.hajj+')');if(p.hajj===1)Folk.event(t,p.name+' the shaman came back from the '+(b?SHELTER[b.kind].name:'holy place')+': now '+(p.sex==='F'?'she':'he')+' may heal.','faith');Folk.done(p)},
  /* ---------- the fallen star ---------- */
  sky(){if(this.star&&!this.star.used||!Folk.tribes||!Folk.tribes.size)return;if(Math.random()>DAY/(YEAR*3))return;
    const T=[...Folk.tribes.values()],t=T.find(t=>this.desert(t))||T[Math.floor(Math.random()*T.length)];let spot=null;
    for(let k=0;k<200&&!spot;k++){const a=Math.random()*6.283,r=14+Math.random()*24,x=t.camp.x+Math.cos(a)*r,y=t.camp.y+Math.sin(a)*r;if(x>6&&y>6&&x<W.N-6&&y<W.N-6&&Folk.ok(x,y)&&!Eco.Wet[Eco.idx({x,y})])spot=[x,y]}
    if(!spot)return;this.star={x:spot[0],y:spot[1],at:W.time,owner:0};this.fall={x:spot[0],y:spot[1],t0:vt};
    for(const o of T){const d=Math.hypot(o.camp.x-spot[0],o.camp.y-spot[1]);if(d>55)continue;Faith.feel(o,'sky',4,'a star fell from the sky beyond '+o.camp.name);Faith.feel(o,'unseen',2);Faith.of(o).sawStar=1;
      Folk.event(o,'A star fell from the night sky and struck the earth '+(d<25?'near':'far from')+' '+o.camp.name+'. The '+o.name+' saw it burn.','faith')}
    History.add(null,'A star fell from the sky.','faith')},
  tick(dt){if(!Folk.tribes)return;this.acc+=dt;this.acc2=(this.acc2+dt)%(DAY*.1);
    for(const t of Folk.tribes.values()){const b=t.wonder&&Settle.byId.get(t.wonder);if(t.wonder&&(!b||b.tribe!==t.id)){t.wonder=0;t.siteItems=null}else if(b&&!b.done)this.crewTick(t,b,dt);
      if(!t.firstCamp)t.firstCamp={x:t.camp.x,y:t.camp.y}}
    for(const p of Folk.list)if((p.crew||p.pilgrim)&&!p.dead){const t=Folk.tribes.get(p.tribe);if(t)this.supply(p,t)}
    if(this.acc>DAY*.5)for(const t of Folk.tribes.values()){const F=t.faith;if(!F)continue;if(Env.wxAt(Eco.idx(t.camp))!=='drought'){F.dryDays=0;F.inDrought=0;continue}F.dryDays=(F.dryDays||0)+.5;if(F.dryDays>=4&&!F.inDrought){F.inDrought=1;F.droughts=(F.droughts||0)+1}}
    if(this.acc>DAY*.5){this.acc=0;this.sky();for(const t of Folk.tribes.values())if(Math.random()<.15)this.plan(t)}},
  /* ---------- drawing: the fallen star, its fall ---------- */
  /* the fall, drawn frame by frame (tools/siteart.py): the burning stone comes down out of the sky, strikes, a cloud of
     fire and smoke rises and settles into a smoking crater; then the star itself lies in it */
  FALL:1.3,HIT:4.6,
  drawFall(pc){const F=this.fall;if(!F)return;const e=vt-F.t0;if(e>this.FALL+this.HIT){this.fall=null;return}if(!Iso.on(F.x,F.y,pc*8))return;
    const x=Iso.sx(F.x,F.y),y=Iso.sy(F.x,F.y);ctx.setTransform(1,0,0,1,0,0);
    if(e<this.FALL){const u=e/this.FALL,k=Math.min(5,Math.floor(u*6)),q=u*u,sx=x-cv.width*.5*(1-q),sy=y-cv.height*.7*(1-q),w=pc*(1.4+2.2*u);if(typeof EA!=='undefined'){EA.starfall(x-cv.width*.5,y-cv.height*.7,x,y-pc*.1,u,pc);return}
      BuildArt.spr(ctx,'meteor_fall_'+k,sx-w*.12,sy+w*(k===5?.15:.05),w,0);return}
    if(typeof EA!=='undefined'){EA.strike(x,y,e-this.FALL,this.HIT,F.s||2.1,pc,(F.x*7+F.y*13|0)%97);return}
    const v=(e-this.FALL)/this.HIT,k=Math.min(5,Math.floor(v*6)),w=pc*5.2;ctx.globalAlpha=k===5?Math.min(1,(1-v)*6):1;BuildArt.spr(ctx,'meteor_hit_'+k,x,y+pc*.6,w,0);ctx.globalAlpha=1},
  draw(pc){this.drawFall(pc);const S=this.star;if(!S||!Iso.on(S.x,S.y,pc*4))return;if(this.fall&&vt-this.fall.t0<this.FALL+this.HIT*.85)return;if(Settle.list.some(b=>b.kind==='starfall_sanctuary'&&b.done))return;const x=Iso.sx(S.x,S.y),y=Iso.sy(S.x,S.y),s=pc;ctx.setTransform(1,0,0,1,0,0);
    const age=(W.time-S.at)/DAY,g=ctx.createRadialGradient(x,y,0,x,y,s*1.6);g.addColorStop(0,'rgba(30,24,22,.75)');g.addColorStop(.7,'rgba(60,46,36,.35)');g.addColorStop(1,'rgba(60,46,36,0)');ctx.save();ctx.setTransform(1,0,0,.5,0,y*.5);ctx.fillStyle=g;ctx.fillRect(x-s*1.6,y-s*1.6,s*3.2,s*3.2);ctx.restore();
    if(typeof EA!=='undefined')EA.stone(ctx,x,y-s*.15,s*.36,5,0,[74,70,86]);else{ctx.fillStyle='#2c2a33';ctx.beginPath();ctx.moveTo(x-s*.32,y);ctx.lineTo(x-s*.22,y-s*.3);ctx.lineTo(x+s*.05,y-s*.38);ctx.lineTo(x+s*.3,y-s*.18);ctx.lineTo(x+s*.34,y+s*.02);ctx.closePath();ctx.fill()}
    ctx.strokeStyle='rgba(140,190,255,'+(.6+.3*Math.sin(vt*2))+')';ctx.lineWidth=Math.max(1,s*.025);ctx.beginPath();ctx.moveTo(x-s*.18,y-s*.22);ctx.lineTo(x,y-s*.12);ctx.lineTo(x+s*.12,y-s*.28);ctx.moveTo(x,y-s*.12);ctx.lineTo(x+s*.05,y-s*.02);ctx.stroke();
    if(age<3&&Math.random()<.2)FX.puff(S.x+(Math.random()-.5)*.4,S.y,.3,{tone:'soot',vh:.5,r:.2,grow:3,life:3,a:.4,wind:1})},
  glow(pc){const S=this.star;if(S&&Iso.on(S.x,S.y,pc*4)&&!Settle.list.some(b=>b.kind==='starfall_sanctuary'&&b.done)){const x=Iso.sx(S.x,S.y),y=Iso.sy(S.x,S.y)-pc*.2,R=pc*(1.1+.15*Math.sin(vt*2));ctx.globalAlpha=.5+(Light.dark||0)*.5;ctx.drawImage(Light.glowSprite('#8ab8ff'),x-R,y-R,R*2,R*2);ctx.globalAlpha=1}
    const F=this.fall;if(!F)return;const e=vt-F.t0-this.FALL;if(e<0||e>1.6)return;const x=Iso.sx(F.x,F.y),y=Iso.sy(F.x,F.y);
    /* the flash of the strike and the glow of the burning crater */
    const f=Math.max(0,1-e/1.6);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=f;const R=pc*(3+e*4);ctx.drawImage(Light.glowSprite('#ffe8c0'),x-R,y-R*.6,R*2,R*1.2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(e<.08&&!F.sparks){F.sparks=1;for(let k=0;k<14;k++){const a=Math.random()*6.283,sp=1+Math.random()*2.5;FX.hot(F.x,F.y,.2,{vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6,vh:2+Math.random()*3,g:8,life:1.2,r:.05,col:'#ffd27a'})}}}
};
DV.on('simStep',sd=>{if(W&&Folk.tribes)Wonders.tick(sd)});
DV.on('worldBuilt',()=>Wonders.reset());

;
