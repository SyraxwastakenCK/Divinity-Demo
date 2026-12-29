/* ---- src/sim/faith.js ---- */
'use strict';
/* ===== Phase 3.5: beliefs, gods, religions, customs and ceremonies =====
   Nothing is handed out. A tribe's faith grows from what happens to it:
   - awe        every tribe keeps a tally of what it lives through, by domain (sun, storm, river, the beasts, death...):
                the land it camps on, storms and droughts, a volcano on the horizon, how its people die, what it hunts,
                herds and sows, the first harvest, the smith's fire. The strongest memory of each domain is kept (the
                storm that killed a child, the winter that took three) and becomes the story of how a god came to be.
   - spirits    at first the tribe only senses spirits in the things that matter to it most (animism).
   - gods       with a shaman to speak for them, a spirit whose awe grows great enough is given a name in the tribe's own
                language and becomes a god (up to seven); the greatest is the chief of their gods. A long-ruling chief
                may be remembered after death as a hero-ancestor and honoured beside the gods.
   - the unseen when the land changes with no cause they can see (the player's hand: mountains raised, seas moved) they
                come to fear a nameless power behind the world. They do not know who it is.
   - religions  the first god makes a religion with a name (Faith.R). Daughter tribes take it with them, their gods'
                names drifting with their language; a daughter whose gods grow too different, or that has been apart a
                long time, founds a new branch. Neighbours borrow each other's gods, and an organised faith (with writing,
                priests and temples, from the Early Medieval age) can win over a neighbour whose faith is weak.
   - customs    how the dead are laid to rest (graves, mounds, the pyre, the river, high platforms, the cave), rites of
                passage (naming, coming of age, marriage, a new chief), festivals of the gods by season, a totem the
                hunters spare, offerings after a disaster and rain dances in a drought.
   - places     each god gets its own shrine (stone circle, sacred pool, antler cairn, fire throne...), a festival ground,
                an ancestor dolmen; later a shrine, a chapel, a church and a bell tower.
   Ceremonies are real gatherings (Rites): the tribe comes together in a ring around the leader, dances round the fire
   at festivals, follows the dead to the grave. Graves stay on the map with the names of the dead. */
const DOMAINS={
  sun:     {w:'sun',     sex:'M',title:'sun god',            sym:'sun',   col:'#e8b84a',fest:[1,'midsummer'],      shrine:'standing_stones'},
  moon:    {w:'moon',    sex:'F',title:'moon goddess',       sym:'moon',  col:'#c8d0e8',fest:[3,'the long night'], shrine:'rope_obelisk'},
  sky:     {w:'sky',     sex:'M',title:'sky father',         sym:'eye',   col:'#6aa0d8',fest:[0,'the first thunder'],shrine:'rope_obelisk'},
  storm:   {w:'storm',   sex:'M',title:'storm god',          sym:'bolt',  col:'#7a8cc0',fest:[0,'the rain feast'], shrine:'rope_obelisk'},
  earth:   {w:'earth',   sex:'F',title:'earth mother',       sym:'spiral',col:'#a07a40',fest:[2,'harvest'],        shrine:'skull_post_offerings'},
  water:   {w:'river',   sex:'F',title:'water goddess',      sym:'waves', col:'#4a8ab0',fest:[0,'the spring flood'],shrine:'sacred_pool'},
  fire:    {w:'fire',    sex:'M',title:'fire god',           sym:'flame', col:'#d0502a',fest:[2,'the great fire'], shrine:'stone_throne_fire'},
  beast:   {w:'deer',    sex:'M',title:'lord of the beasts', sym:'antler',col:'#8a5a3a',fest:[2,'the hunt feast'], shrine:'antler_cairn'},
  death:   {w:'death',   sex:'F',title:'keeper of the dead', sym:'skull', col:'#6a5a70',fest:[2,'the night of the dead'],shrine:'skull_altar'},
  winter:  {w:'snow',    sex:'F',title:'winter spirit',      sym:'flake', col:'#b8d8f0',fest:[3,'midwinter'],      shrine:'totem_circle'},
  mountain:{w:'mountain',sex:'M',title:'mountain god',       sym:'peak',  col:'#8a8a90',fest:[1,'the climb'],      shrine:'rope_obelisk'},
  forest:  {w:'forest',  sex:'F',title:'forest spirit',      sym:'tree',  col:'#4a7a3a',fest:[0,'the green days'], shrine:'mask_pole'},
  herd:    {w:'bison',   sex:'F',title:'herd mother',        sym:'horns', col:'#a08050',fest:[0,'the calving'],    shrine:'skull_post_offerings'},
  craft:   {w:'stone',   sex:'M',title:'smith god',          sym:'hammer',col:'#9a6a4a',fest:[3,'the forge night'],shrine:'stone_throne_fire'},
  hero:    {w:'old',     sex:'M',title:'hero-ancestor',      sym:'hand',  col:'#c9a35a',fest:[2,'the ancestors\' day'],shrine:'totem_circle'},
  unseen:  {w:'spirit',  sex:'',title:'the Unseen',          sym:'eye',   col:'#b090d0',fest:null,                 shrine:'mask_altar'}};
const DOM_LABEL={sun:'the sun',moon:'the moon',sky:'the sky',storm:'storms',earth:'the earth',water:'the waters',fire:'fire',beast:'the beasts',death:'death',winter:'winter',mountain:'the mountains',forest:'the forest',herd:'the herds',craft:'the forge',unseen:'a hidden power',hero:'the ancestors'};
const BURIAL={grave:'buried in the earth',mound:'buried under mounds by the burial mound',pyre:'burned on a pyre',river:'given to the river',sea:'given to the sea',sky:'laid out on high platforms for the birds',cave:'laid to rest deep in the cave'};
const RITE_NAME={omen:'vigil for an omen',funeral:'funeral',naming:'naming',coming:'coming of age',wedding:'wedding',chief:'raising of a chief',festival:'festival',rain:'rain dance',offering:'offering',thanks:'thanksgiving'};
/* sacred buildings of Phase 3.5 (sprites in assets/buildings) */
Object.assign(SHELTER,{
  standing_stones:{name:'Sun stones',cat:'culture',cap:0,cost:{stone:6},work:30,foot:1.9,light:1,ring:[3.5,5.5],fn:'Standing stones that catch the sun: the shrine of the sun god.'},
  rope_obelisk:{name:'Sky stone',cat:'culture',cap:0,cost:{stone:4,hides:.5},work:22,foot:1.5,ring:[3.5,5.5],fn:'A painted stone bound with rope and antlers, where the sky is honoured.'},
  skull_post_offerings:{name:'Offering post',cat:'culture',cap:0,cost:{wood:2},work:10,foot:1.4,ring:[3,5],fn:'A post with the skull of the herd\'s bull: the first fruits and grain are laid here.'},
  sacred_pool:{name:'Sacred pool',cat:'culture',cap:0,cost:{stone:5},work:26,foot:2,light:1,ring:[3.5,5.5],fn:'A stone basin of holy water between standing stones: the shrine of the water goddess.'},
  stone_throne_fire:{name:'Fire throne',cat:'culture',cap:0,cost:{stone:5,wood:3},work:28,foot:2,light:1,ring:[3.5,5.5],fn:'An empty stone throne before an eternal fire, for the god of fire.'},
  antler_cairn:{name:'Antler cairn',cat:'culture',cap:0,cost:{stone:3,wood:1},work:16,foot:1.6,ring:[3,5],fn:'A cairn crowned with antlers, where the hunters give back to the lord of the beasts.'},
  skull_altar:{name:'Bone altar',cat:'culture',cap:0,cost:{stone:4},work:20,foot:1.8,ring:[3.5,5.5],fn:'A stone table of skulls and bones: the altar of the keeper of the dead.'},
  totem_circle:{name:'Ancestor poles',cat:'culture',cap:0,cost:{wood:5},work:24,foot:2,ring:[3.5,5.5],fn:'Carved poles of the ancestors in a ring, hung with cloth.'},
  mask_pole:{name:'Spirit mask',cat:'culture',cap:0,cost:{wood:2},work:12,foot:1.3,ring:[3,5],fn:'A carved face on a living tree: the forest spirit watches here.'},
  mask_altar:{name:'Mask altar',cat:'culture',cap:0,cost:{wood:3,hides:1},work:16,foot:1.9,ring:[3.5,5.5],fn:'Masks and offerings for a power no one has seen.'},
  dolmen_offering:{name:'Ancestor dolmen',cat:'culture',cap:0,cost:{stone:8},work:36,foot:2,ring:[6,8.5],fn:'A great stone table over the bones of the first ancestors.'},
  drum_circle:{name:'Festival ground',cat:'culture',cap:0,cost:{wood:3,hides:2},work:18,foot:2.1,light:1,ring:[3.5,5.5],fn:'Drums and benches round a fire: the tribe dances here at its festivals.'},
  cave_temple:{name:'Cave temple',cat:'culture',cap:0,cost:{stone:8},work:40,foot:2.2,ring:[3.5,5.5],fn:'A temple front carved into the rock.'},
  shrine:{name:'Shrine',cat:'temple',cap:0,cost:{stone:8,wood:3},work:50,foot:1.8,era:3,light:1,ring:[3,5],fn:'A small stone shrine with candles: a priest keeps it.'},
  chapel:{name:'Temple',cat:'temple',cap:0,cost:{stone:14,wood:6},work:90,foot:2.4,era:3,ring:[3.5,6],fn:'A stone temple with a bell: the faithful gather here on holy days.'},
  parish_church:{name:'Great temple',cat:'temple',cap:0,cost:{stone:22,wood:10},work:140,foot:2.8,era:4,ring:[4,7],fn:'The great temple of the town, with its school of priests.'},
  bell_tower:{name:'Bell tower',cat:'temple',cap:0,cost:{stone:12,wood:4},work:80,foot:1.3,era:4,ring:[3.5,6],fn:'Its bell calls the faithful and marks the hours.'}});

const Faith={
  R:new Map(),nid:1,acc:0,
  reset(){this.R=new Map();this.nid=1;this.acc=0},
  /* ---------- the faith of a tribe ---------- */
  of(t){if(!t.faith)t.faith={awe:{},mem:{},gods:[],rid:0,dev:.15,cust:{rites:[],fests:[],taboo:null,burial:null},tenets:[],spirits:[],born:W.time,lastGod:0,lastFest:{}};return t.faith},
  feel(t,dom,v,why,o){if(!t||!DOMAINS[dom])return;const F=this.of(t);F.awe[dom]=(F.awe[dom]||0)+v;
    if(why){const m=F.mem[dom];if(!m||v>=m.v*.8||W.time-m.at>YEAR*4)F.mem[dom]={why,v,at:W.time,when:Folk.when()}}
    const g=F.gods.find(g=>g.dom===dom);if(g)g.fav=Math.min(99,(g.fav||0)+v*.5)},
  has(t,id){return!!(t&&t.faith&&t.faith.tenets&&t.faith.tenets.includes(id))},
  /* what the tribe's teachings change (TENETS[].mod): a product of their factors, 1 when none speaks of it */
  mod(t,k){const T=t&&t.faith&&t.faith.tenets;if(!T||!T.length)return k==='spareYoung'?0:1;let v=k==='spareYoung'?0:1;for(const id of T){const m=TENETS[id]&&TENETS[id].mod;if(m&&m[k]!=null)v=k==='spareYoung'?Math.max(v,m[k]):v*m[k]}return v},
  /* a vision (the shaman) or a sermon (a prophet): a new teaching, born of what the tribe has lived through */
  reveal(t,who,how){const F=this.of(t);if(!who)return;F.tenets=F.tenets||[];const held=new Set(F.tenets.map(id=>TENETS[id].axis));
    const C=Object.entries(TENETS).filter(([id,T])=>!F.tenets.includes(id)&&!(F.refused||[]).includes(id)).map(([id,T])=>[id,T,T.w(t,F)*(held.has(T.axis)?(how==='prophet'?.5:0):1)]).filter(x=>x[2]>0);
    if(!C.length)return;let r=Math.random()*C.reduce((a,x)=>a+x[2],0),pick=C[0];for(const x of C){r-=x[2];if(r<=0){pick=x;break}}const[id,T]=pick,old=F.tenets.find(o=>TENETS[o].axis===T.axis);
    const told=(how==='vision'?who.name+' the shaman had a vision':who.name+' began to preach')+': '+T.text.charAt(0).toLowerCase()+T.text.slice(1,-1);
    if(old){/* heresy: against what the faith already holds */
      if(t.members.size>=20&&Math.random()<.45){F.heresy={id,at:W.time,who:who.name,old};Folk.event(t,told+'. The '+t.name+' were divided: many held to "'+TENETS[old].name.toLowerCase()+'".','faith');const ppl=Folk.member(t);Folk.split(t,ppl);return}
      if(Math.random()<.3){F.tenets=F.tenets.filter(x=>x!==old);this.adopt(t,id);Folk.event(t,told+'. The old teaching ('+TENETS[old].name.toLowerCase()+') gave way: the '+t.name+' believe it now.','faith');return}
      (F.refused||(F.refused=[])).push(id);F.dissent=(F.dissent||0)+1;Folk.event(t,told+', against the faith of the elders. '+who.name+' was not heard.','faith');return}
    if(Math.random()<(how==='vision'?.8:.5)){this.adopt(t,id);Folk.event(t,told+'. The '+t.name+' believe it now: "'+T.name+'".','faith')}
    else{(F.refused||(F.refused=[])).push(id);F.dissent=(F.dissent||0)+1;Folk.event(t,told+', but the '+t.name+' would not believe it.','faith')}},
  adopt(t,id){const F=this.of(t),T=TENETS[id];F.tenets=F.tenets||[];if(F.tenets.includes(id))return;F.tenets.push(id);if(T.on)T.on(t,F);
    if(T.burial&&F.cust.burial&&F.cust.burial!==T.burial&&!(t.camp.kind==='cave'&&F.cust.burial==='cave')){F.cust.burial=T.burial;Folk.event(t,'Because of this, the dead of the '+t.name+' are now '+BURIAL[T.burial]+'.','faith')}
    const R=this.R.get(F.rid);if(R&&R.tid===t.id)R.tenets=F.tenets.slice();this.customs(t)},
  /* religious events (FAITH_EVENTS): checked twice a day, with their chance per year */
  events(t){const F=this.of(t),cd=F.evT||(F.evT={});for(const[id,E]of Object.entries(FAITH_EVENTS)){if(cd[id]&&W.time-cd[id]<(E.cool||1)*YEAR*DAY)continue;const c=E.chance(t,F);if(c>0&&Math.random()<c/16){cd[id]=W.time;E.run(t,F)}}},
  god(t,dom){return t&&t.faith&&t.faith.gods.find(g=>g.dom===dom)},
  chief(t){const F=t&&t.faith;if(!F||!F.gods.length)return null;return F.gods.slice().sort((a,b)=>(b.fav||0)-(a.fav||0))[0]},
  word(t,dom){const D=DOMAINS[dom];if(dom==='beast'&&t.culture&&t.culture.totem&&LEX_CONCEPTS.includes(t.culture.totem))return t.culture.totem;if(dom==='water')return t.camp.feature==='sea'?'sea':'river';if(dom==='herd'){const a=typeof Herd!=='undefined'&&Herd.of(t)[0];return a&&LEX_CONCEPTS.includes(a.sp.kind)?a.sp.kind:'bison'}return D.w},
  name(t,dom,seed){const L=t.lang,w=Lang.lex(L,this.word(t,dom)),g=Lang.lex(L,'god'),k=(t.id*7+seed*13+dom.length)%4;
    const n=k===0?Lang.join(w,g.slice(0,2)):k===1?Lang.join(g.slice(0,2),w):k===2?Lang.join(w,(DOMAINS[dom].sex==='F'?L.f:L.m)):Lang.join(Lang.lex(L,'great').slice(0,3),w);return cap(n.slice(0,9).replace(/[^aeiouy]{3,}$/,m=>m.slice(0,1)))},
  /* a spirit becomes a god */
  raise(t,dom){const F=this.of(t),D=DOMAINS[dom],m=F.mem[dom],sex=D.sex||'';const n=this.name(t,dom,F.gods.length);
    const g={dom,name:n,sex,title:D.title,at:W.time,when:Folk.when(),why:m?m.why:'',fav:F.awe[dom]*.5,sym:D.sym,col:D.col};F.gods.push(g);F.lastGod=W.time;F.dev=Math.min(1,F.dev+.08);
    const first=F.gods.length===1;if(first)this.found(t);
    Folk.event(t,(first?'The '+t.name+' gave a name to the power they feared most: ':'The '+t.name+' began to worship ')+n+', '+(dom==='unseen'?'a power with no face, behind the things no one can explain':(sex==='F'?'goddess':'god')+' of '+DOM_LABEL[dom])+(m?' ('+m.why+')':'')+'.','faith');
    this.customs(t);return g},
  /* the long-ruling chief remembered as a hero */
  hero(t,p,years){const F=this.of(t);if(F.gods.some(g=>g.dom==='hero')||F.gods.length>=7)return;const g={dom:'hero',name:p.name,sex:p.sex,title:p.sex==='F'?'the first mother':'the first father',at:W.time,when:Folk.when(),why:'who led the tribe for '+years+' years',fav:20,sym:'hand',col:DOMAINS.hero.col};
    F.gods.push(g);Folk.event(t,'The '+t.name+' honour their late chief '+p.name+' as '+g.title+', a hero-ancestor who watches over the tribe.','faith')},
  /* how likely a people that left its elders grows a faith of its own, for half a day: a few in a hundred years where both live near and in peace, sooner where
     they have nothing to do with each other. (It used to be a matter of three years: every people had a faith of its own, and none ever outlived its founders) */
  apart(t,R){const L=[...Folk.tribes.values()].filter(o=>o!==t&&o.members.size&&o.faith&&o.faith.rid===R.id);let k=1;if(!L.length)k=1.4;else{const o=L.sort((a,b)=>Math.hypot(a.camp.x-t.camp.x,a.camp.y-t.camp.y)-Math.hypot(b.camp.x-t.camp.x,b.camp.y-t.camp.y))[0],d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>70)k*=1.6;else if(d<35)k*=.7;const r=(t.rel||{})[o.id]||0;if(r<-35)k*=1.8;if(R.org)k*=.5}return .018*k*DAY*.5/YEAR},
  /* a religion is born with the first god */
  found(t,parent){const F=this.of(t),L=t.lang,g=this.chief(t)||F.gods[0];if(!g)return;const id=this.nid++;
    let nm=cap(Lang.join(Lang.lex(L,'pray'),L.plural).slice(0,9))+' '+g.name;if([...this.R.values()].some(R=>R.name===nm)&&t.camp&&t.camp.name)nm+=' of '+t.camp.name;   /* two faiths of one god: known by the place where the second began */
    const R={id,tenets:(F.tenets||[]).slice(),name:nm,meaning:'the worship of '+g.name,at:W.time,when:Folk.when(),tribe:t.name,tid:t.id,parent:parent||0,col:g.col,sym:g.sym,god:g.name,dom:g.dom};this.R.set(id,R);F.rid=id;
    if(parent){const P=this.R.get(parent);Folk.event(t,'The faith of the '+t.name+' has grown apart from '+(P?P.name:'their elders\' faith')+': '+nm+' ('+R.meaning+') was born.','faith')}
    History.add(t,'The '+t.name+' founded a faith: '+nm+' ('+R.meaning+').','faith')},
  /* a daughter tribe takes its faith along; the gods' names drift with its language */
  inherit(t,p){if(!p||!p.faith)return;const P=p.faith,F=this.of(t),sc=w=>{let s=w.toLowerCase();for(const[a,b]of(t.lang.changes?t.lang.shifts.slice(-t.lang.changes.length):[]))s=s.replace(a,b);return cap(s)};
    F.awe={};for(const k in P.awe)F.awe[k]=P.awe[k]*.6;F.mem=Object.assign({},P.mem);F.gods=P.gods.map(g=>Object.assign({},g,{name:g.dom==='hero'?g.name:sc(g.name),fav:(g.fav||0)*.7}));F.rid=P.rid;F.dev=P.dev*.9;F.from=p.id;
    F.cust=JSON.parse(JSON.stringify(P.cust));F.split=W.time;F.tenets=(P.tenets||[]).slice();F.refused=[];
    /* a split over a teaching: the new tribe holds it, and its faith becomes a branch of its own */
    const H=P.heresy;if(H&&W.time-H.at<DAY*.5){F.tenets=F.tenets.filter(x=>TENETS[x].axis!==TENETS[H.id].axis);F.tenets.push(H.id);if(TENETS[H.id].on)TENETS[H.id].on(t,F);P.heresy=null;
      Folk.event(t,'The '+t.name+' left their kin over the teaching of '+H.who+': "'+TENETS[H.id].name+'".','faith');if(F.gods.length)this.found(t,P.rid)}},

  /* ---------- what the tribe lives through ---------- */
  daily(t){const F=this.of(t),c=t.camp,i=Eco.idx(c),h=HAB[Env.hk[i]],ft=c.feature,wx=Env.wxAt(i),d=1.5;   /* d: the weight of half a day of living somewhere */
    /* old awe fades slowly: what happened lately weighs most */
    for(const k in F.awe)if(k!=='unseen')F.awe[k]*=.993;
    this.feel(t,'sun',.04*d);this.feel(t,'moon',.035*d);this.feel(t,'earth',.025*d);
    if(ft==='forest'||h==='forest'||h==='taiga')this.feel(t,'forest',.11*d,'the deep forest round their camp');if(ft==='mountain'||h==='mountain')this.feel(t,'mountain',.13*d,'the mountains that tower over them');
    if(ft==='sea'||ft==='lake')this.feel(t,'water',.1*d,'the great water beside their camp');if(ft==='river')this.feel(t,'water',.08*d,'the river they live by gives them water and fish');
    if(h==='desert'||Veg.DD&&Veg.DD[i]<6)this.feel(t,'sun',.26*d,'the sun burns the land they wander');else if(h==='grass'||h==='steppe'||h==='savanna')this.feel(t,'sky',.08*d,'the open sky over the plains');
    if(h==='snow'||h==='tundra'||Env.temp(i,true)<.3)this.feel(t,'winter',.13*d,'the long winters of the north');
    if(wx==='storm')this.feel(t,'storm',.8*d,'storms broke over '+c.name);if(wx==='drought')this.feel(t,'sun',.45*d,'the great drought dried the land');if(wx==='heatwave')this.feel(t,'sun',.3*d);
    if(W.vol)for(const v of W.vol){if((v[3]||'active')!=='active')continue;const dd=Math.hypot(v[0]-c.x,v[1]-c.y);if(dd<60){this.feel(t,'fire',(dd<30?.6:.2)*d,'the burning mountain smokes on the horizon');
      if(dd<40&&Math.random()<.08)this.feel(t,'fire',2.5,'the mountain spat fire and ash in '+Folk.when().toLowerCase())}}
    if(typeof Herd!=='undefined'){const n=Herd.of(t).length;if(n)this.feel(t,'herd',.12*d*Math.min(1,n/10))}
    if(Settle.of(t).some(b=>b.kind==='field'&&b.done))this.feel(t,'earth',.18*d);
    const S=t.stats,o=F.seen||(F.seen={fish:0,big:0});const big=Object.entries(S.kills||{}).reduce((a,[k,v])=>a+(SPECIES[k]&&SPECIES[k].mass>=3?v:0),0);
    if(S.fish>o.fish+5){this.feel(t,'water',.3);o.fish=S.fish}if(big>o.big){this.feel(t,'beast',(big-o.big)*.6,'the great hunts fed them');o.big=big}
    if(Tech.has(t,'smelting'))this.feel(t,'craft',.2*d);
    if(F.rain&&W.time-F.rain.at<DAY*3&&(wx==='rain'||wx==='storm')){this.feel(t,'storm',2,'the rain came after they danced for it');F.dev=Math.min(1,F.dev+.06);Folk.event(t,'The rain came: the '+t.name+' believe '+((this.god(t,'storm')||this.god(t,'sky')||this.chief(t)||{}).name||'the spirits')+' heard their dance.','faith');F.rain=null}
    /* devotion: the shaman and the rites keep it alive; without them it fades */
    const sham=Folk.byId.get(t.shaman);F.dev=cl(F.dev+(sham?.004:-.004)+(F.gods.length?.002:0)-.002*this.mod(t,'devDecay'));
    if(F.gods.length)this.events(t);
    /* spirits: what they feel most */
    F.spirits=Object.keys(F.awe).filter(k=>F.awe[k]>=3&&k!=='hero').sort((a,b)=>F.awe[b]-F.awe[a]).slice(0,5);
    /* a god is named when there is someone to speak for it */
    const age=W.time-t.founded,can=(sham||t.era>=2)&&age>YEAR*.6&&F.gods.length<7&&W.time-F.lastGod>YEAR*.4;
    if(can){const need=8+F.gods.length*5;const dom=Object.keys(F.awe).filter(k=>k!=='hero'&&!F.gods.some(g=>g.dom===k)&&F.awe[k]>=(k==='unseen'?8:need)).sort((a,b)=>F.awe[b]-F.awe[a])[0];if(dom)this.raise(t,dom)}
    if(F.cust.rites.includes('coming')&&!t.rite)for(const id of t.members){const p=Folk.byId.get(id);if(p&&p.age>=14&&p.age<14.7&&!p.adult){p.adult=1;Rites.start(t,'coming',{subj:p.name,dur:DAY*.1,small:1});Folk.note(p,'Became an adult before the gods of the '+t.name);break}}
    this.customs(t);this.organise(t);
    /* branching off: a daughter long apart whose chief god is no longer the faith's */
    if(F.rid&&F.split&&W.time-F.split>YEAR*5){const R=this.R.get(F.rid),cg=this.chief(t);if(R&&R.tid!==t.id&&cg&&(cg.dom!==R.dom||W.time-F.split>YEAR*12)&&Math.random()<this.apart(t,R)){this.found(t,F.rid);F.split=0}}
    /* a disaster: an offering */
    if(F.gods.length&&t.store>8&&(F.hard||0)>=3&&!t.rite&&W.time-(F.offered||-1e9)>YEAR*.5){F.hard=0;F.offered=W.time;this.offering(t)}},
  /* the land changed by itself: the player's hand, though they cannot know it */
  land(x0,y0,x1,y1){if(!Folk.tribes)return;const whole=x0===0&&y0===0&&x1>=W.N-1;
    for(const t of Folk.tribes.values()){const c=t.camp,dx=Math.max(x0-c.x,0,c.x-x1),dy=Math.max(y0-c.y,0,c.y-y1),d=Math.hypot(dx,dy);if(!whole&&d>22)continue;const F=this.of(t);if(W.time-(F.lastLand||-1e9)<DAY*.3)continue;F.lastLand=W.time;
      this.feel(t,'unseen',whole?.8:d<8?2:1.1,whole?'the waters rose and fell over the whole world':'the land rose and sank near '+c.name+' with no hand they could see');this.feel(t,'mountain',.4);this.feel(t,'earth',.3)}},
  died(p,t,cause){if(!t)return;const F=this.of(t),c=cause||'';
    if(c==='old age'){this.feel(t,'death',.25);F.oldDead=(F.oldDead||0)+1}
    else if(c==='cold'){this.feel(t,'winter',2,'the cold took '+p.name+' in '+Folk.when().toLowerCase());F.hard=(F.hard||0)+1}
    else if(/killed by a |gored|mauled|predat/.test(c)){this.feel(t,'beast',1.6,c.replace('killed by a','a')+' killed '+p.name);F.hard=(F.hard||0)+1}
    else if(/drown/.test(c))this.feel(t,'water',2,'the water took '+p.name);
    else if(/starv|hunger/.test(c)){this.feel(t,'earth',1.4,'the hunger of '+Folk.when().toLowerCase());this.feel(t,'sun',.6);F.hard=(F.hard||0)+1}
    else if(/thirst/.test(c)){this.feel(t,'water',1.2,p.name+' died of thirst');this.feel(t,'sun',1)}
    else if(/ill|fever|sick|plague|wound|infect/.test(c)){this.feel(t,'death',1.5,'the sickness that killed '+p.name);F.hard=(F.hard||0)+1}
    else if(/birth/.test(c))this.feel(t,'moon',1.2,p.name+' died giving birth');
    if(p.age<14)this.feel(t,'death',.8);
    /* the chief who ruled long is remembered */
    if(p.id===t.chief||t.rulers.some(r=>r.id===p.id&&!r.to)){const r=t.rulers.find(r=>r.id===p.id),yrs=r?Math.round((W.time-r.from)/YEAR):0;if(yrs>=8&&F.gods.length)this.hero(t,p,yrs)}
    Rites.funeral(p,t,c)},
  born(c,m){const t=Folk.tribes.get(c.tribe);if(!t)return;this.feel(t,'earth',.25);this.feel(t,'moon',.2);const F=this.of(t);
    if(F.cust.rites.includes('naming')&&!t.rite&&Math.random()<.6)Rites.start(t,'naming',{subj:c.name,dur:DAY*.08,small:1})},
  learned(t,id){const m={farming:['earth',3,'the first grain they sowed came up from the earth'],herding:['herd',3,'the first beasts they tamed'],smelting:['craft',3,'the first metal flowed from the fire'],fire:['fire',1],writing:['sky',1]}[id];if(m)this.feel(t,m[0],m[1],m[2])},

  /* ---------- customs ---------- */
  customs(t){const F=this.of(t),C=F.cust,c=t.camp,cg=this.chief(t),perm=c.kind==='permanent'||c.kind==='village'||c.kind==='cave',age=W.time-t.founded;
    if(!C.burial&&(perm&&age>YEAR*.5||(F.oldDead||0)+t.stats.died>=3)){
      const fire=F.awe.fire>8||cg&&cg.dom==='fire',water=(F.awe.water||0)>8&&(c.feature==='river'||c.feature==='sea'||c.feature==='lake'),high=c.feature==='mountain'||(Veg.DD&&Veg.DD[Eco.idx(c)]<4);
      C.burial=c.kind==='cave'?'cave':fire?'pyre':water?(c.feature==='sea'?'sea':'river'):high&&(t.res.wood||0)<4?'sky':Settle.of(t).some(b=>b.kind==='burial_mound')?'mound':'grave';
      Folk.event(t,'The '+t.name+' now have a custom for their dead: they are '+BURIAL[C.burial]+'.','faith')}
    if(C.burial==='grave'&&Settle.of(t).some(b=>b.kind==='burial_mound'&&b.done))C.burial='mound';
    const add=(k,txt)=>{if(!C.rites.includes(k)){C.rites.push(k);if(txt)Folk.event(t,txt,'faith')}};
    if(C.burial)add('funeral');
    if(t.shaman&&age>YEAR*.4)add('naming','A newborn of the '+t.name+' is now given its name before the fire by the shaman.');
    if(F.gods.length>=1)add('coming','The young of the '+t.name+' now become adults in a rite at fourteen.');
    if(F.gods.length>=2||t.era>=2)add('wedding','The '+t.name+' now marry before their gods.');
    if(F.gods.length>=3||t.era>=2)add('chief','A new chief of the '+t.name+' is now raised in a rite before the whole tribe.');
    /* festivals (FESTIVALS, src/content/faith_content.js): those their gods and teachings call for */
    for(const[id,f]of Object.entries(FESTIVALS)){if(C.fests.length>=9||C.fests.some(x=>x.id===id))continue;const g=f.dom?this.god(t,f.dom):null;
      if(f.dom&&!g||f.tenet&&!this.has(t,f.tenet)||f.cond&&!f.cond(t,F))continue;
      C.fests.push({id,name:f.name,season:f.season,every:f.every||'year',time:f.time||'dusk',mode:f.mode||'dance',god:g?g.name:(this.chief(t)||{}).name||'',dom:f.dom||null});
      if(!f.quiet)Folk.event(t,'The '+t.name+' began to keep '+f.name+(f.season!=null?' in '+SEASON_NAMES[f.season].toLowerCase():' every moon')+(g?', the festival of '+g.name:'')+'.','faith')}
    /* a totem the hunters spare */
    if(!C.taboo&&t.culture.totem&&SPECIES[t.culture.totem]&&F.dev>.35&&(F.gods.length||t.shaman)){C.taboo=t.culture.totem;Folk.event(t,'The '+SPECIES[C.taboo].name.toLowerCase()+' is sacred to the '+t.name+': their hunters no longer kill it.','faith')}},
  /* may this tribe's hunters kill this animal? */
  spares(t,b){const C=t&&t.faith&&t.faith.cust;return!!(C&&C.taboo&&(b.spId===C.taboo||b.spId.includes(C.taboo)))},
  /* the hours of a festival: dawn, day, dusk, night */
  hourOk(time,hr){return time==='dawn'?hr>=5.5&&hr<8:time==='day'?hr>=10&&hr<16:time==='night'?hr>=21||hr<1:hr>=18.5&&hr<21},
  festivals(t){const F=this.of(t),s=seasonAt(),hr=hourAt();if(t.rite||t.moving)return;
    for(const f of F.cust.fests){const D=FESTIVALS[f.id]||{};if(!this.hourOk(f.time,hr))continue;
      if(f.every==='moon'){if(W.time-(F.lastFest[f.id]||-1e9)<MONTH*.9)continue}else{if(f.season!==s)continue;if(F.lastFest[f.id]===Folk.year())continue}
      if(Math.random()>.3)continue;F.lastFest[f.id]=f.every==='moon'?W.time:Folk.year();
      const g=F.gods.find(g=>g.name===f.god)||(f.dom&&this.god(t,f.dom));const sp=f.mode==='water'?(Rites.shore(t)||this.site(t)):this.site(t);
      Rites.start(t,'festival',{x:sp[0],y:sp[1],subj:f.name,god:g&&g.name,mode:f.mode,dur:DAY*(D.dur||.2),text:D.text?D.text(t,g?g.name:''):null,quiet:D.quiet});
      if(t.store>t.members.size)t.store-=t.members.size*.3*(f.mode==='feast'?this.mod(t,'feast'):1);F.dev=Math.min(1,F.dev+.05);if(g)g.fav+=3;if(D.effect)D.effect(t,F,g&&g.name);return}
    /* in a drought, a rain dance */
    if(Env.wxAt(Eco.idx(t.camp))==='drought'&&F.gods.length&&(!F.rain||W.time-F.rain.at>DAY*4)&&Math.random()<.15){F.rain={at:W.time};const sp=this.site(t);Rites.start(t,'rain',{x:sp[0],y:sp[1],god:(this.god(t,'storm')||this.god(t,'sky')||this.chief(t)).name,dance:1,dur:DAY*.18})}},
  offering(t){const g=this.chief(t),sp=this.shrineOf(t,g&&g.dom)||this.site(t);t.store*=.9;Rites.start(t,'offering',{x:sp[0],y:sp[1],god:g&&g.name,fire:1,dur:DAY*.12});
    Folk.event(t,'After hard times the '+t.name+' gave food'+(typeof Herd!=='undefined'&&Herd.of(t).length>6?' and a beast of the herd':'')+' to '+(g?g.name:'the spirits')+', so the gods would turn their anger away.','faith')},
  site(t){const b=Settle.of(t).find(b=>b.done&&/^(drum_circle|ritual_fire_circle|ritual_circle_drums|stone_circle_bones)$/.test(b.kind))||Settle.of(t).find(b=>b.done&&SHELTER[b.kind].cat==='temple');if(b)return[b.x+(b.kind==='chapel'||b.kind==='parish_church'?0:.2),b.y+(SHELTER[b.kind].cat==='temple'?1.6:.6)];return[t.camp.x+.4,t.camp.y+.2]},
  shrineOf(t,dom){if(!dom)return null;const k=DOMAINS[dom].shrine,b=Settle.of(t).find(b=>b.done&&b.kind===k);return b?[b.x,b.y+.9]:null},
  /* an organised faith: priests, holy writings, temples (Early Medieval and later) */
  organise(t){const F=this.of(t);if(F.org||t.era<3||!F.gods.length||!Tech.has(t,'writing'))return;F.org=W.time;const R=this.R.get(F.rid);
    if(R&&!R.org){R.org=W.time;R.book=Tongue.tr(t.lang)?Tongue.book(t.lang):cap(Lang.join(Lang.lex(t.lang,'holy'),Lang.lex(t.lang,'speech')).slice(0,10))}
    Folk.event(t,'The '+t.name+' wrote down the sayings of their gods'+(R&&R.book?' in the '+R.book+' (the holy words)':'')+': their shamans are now priests, and their faith has a temple and holy days.','faith')},
  /* what a faith asks to be built (called from Culture.need) */
  need(t,ppl,mine){const F=t.faith;if(!F)return null;const perm=t.camp.kind==='permanent'||t.camp.kind==='village'||t.camp.kind==='cave',held=W.time-t.camp.since,r=t.res||{},has=k=>mine.some(b=>b.kind===k);
    if(!perm&&held<YEAR*.8)return null;
    if(F.org&&t.era>=3){
      if(ppl.length>=12&&!mine.some(b=>SHELTER[b.kind].cat==='temple'))return{kind:ppl.length>=24?'chapel':'shrine',why:'the faithful need a temple'};
      if(t.era>=4&&ppl.length>=30&&!has('parish_church'))return{kind:'parish_church',why:'the town wants a great temple'};
      if(t.era>=4&&has('parish_church')&&!has('bell_tower'))return{kind:'bell_tower',why:'a bell to call the faithful'};
      if(ppl.length>=24&&has('shrine')&&!has('chapel'))return{kind:'chapel',why:'the shrine has grown too small'}}
    if((F.oldDead||0)+(t.buried||0)>=6&&t.era>=2&&(r.stone||0)>=4&&!has('dolmen_offering')&&W.time-t.founded>YEAR*3)return{kind:'dolmen_offering',why:'the first ancestors need a resting place of stone'};
    if(t.camp.kind==='cave'&&t.era>=2&&F.gods.length>=2&&!has('cave_temple'))return{kind:'cave_temple',why:'the gods should have a house in the rock'};
    const desert=Wonders.desert(t),cnt=k=>mine.filter(b=>b.kind===k).length,gs=F.gods.slice().sort((a,b)=>(b.fav||0)-(a.fav||0));
    if(desert&&t.era>=2&&F.gods.length>=3&&!has('desert_pyramid')&&(gs[0].fav||0)>=12)return{kind:'desert_pyramid',why:'a house for '+gs[0].name+', the chief of their gods'};
    /* one shrine for each god (a kind shared by two gods is raised twice), never more than two of a kind */
    const want={};for(const g of gs){const k=Wonders.shrineKind(t,g.dom);if(!k)continue;if(k==='sacred_pool'&&!(t.camp.feature==='river'||t.camp.feature==='lake'||t.camp.feature==='sea'))continue;
      want[k]=(want[k]||0)+1;if(cnt(k)>=Math.min(2,want[k]))continue;if((g.fav||0)<4&&W.time-g.at<YEAR)continue;
      return{kind:k,why:'a shrine for '+g.name+', '+(g.dom==='unseen'?'the power with no face':(g.sex==='F'?'goddess':'god')+' of '+DOM_LABEL[g.dom])}}
    if(F.cust.fests.length>=2&&ppl.length>=10&&!has('drum_circle'))return{kind:'drum_circle',why:'the festivals need a dancing ground'};
    /* the chief god, loved above all, gets a second shrine (two at most) */
    const cg=gs[0],k2=cg&&Wonders.shrineKind(t,cg.dom);if(k2&&cnt(k2)===1&&(cg.fav||0)>=30&&ppl.length>=20&&k2!=='sacred_pool')return{kind:k2,why:'a second shrine for '+cg.name+', the greatest of their gods'};
    return null},
  /* yearly: faiths spread between neighbours */
  yearly(){const T=[...Folk.tribes.values()].filter(t=>t.faith);
    for(const a of T)for(const b of T){if(a===b||!a.faith.gods.length)continue;const d=Math.hypot(a.camp.x-b.camp.x,a.camp.y-b.camp.y);if(d>40)continue;const A=a.faith,B=this.of(b);
      if(A.rid===B.rid)continue;
      /* an organised faith wins over a weak neighbour */
      if(A.org&&!B.org&&A.dev>B.dev+.25&&a.members.size>b.members.size*.8&&Math.random()<.25*this.mod(a,'convert')*(this.has(b,'closed')?.2:1)){const R=this.R.get(A.rid),old=this.R.get(B.rid);B.rid=A.rid;B.gods=A.gods.map(g=>Object.assign({},g,{fav:(g.fav||0)*.5}));B.dev=Math.max(B.dev,.4);B.org=W.time;B.cust.fests=JSON.parse(JSON.stringify(A.cust.fests));
        Folk.event(b,'Priests of the '+a.name+' came to the '+b.name+(old?' and they left '+old.name:'')+' for '+(R?R.name:'their faith')+'.','faith');Folk.event(a,'The '+b.name+' took up the faith of the '+a.name+'.','faith');continue}
      /* borrowing a god */
      if(B.gods.length&&B.gods.length<7&&Math.random()<.12*this.mod(b,'borrow')){const g=A.gods.find(g=>g.dom!=='hero'&&!B.gods.some(h=>h.dom===g.dom));if(g){B.gods.push(Object.assign({},g,{fav:4,at:W.time,when:Folk.when(),why:'borrowed from the '+a.name,borrowed:a.name}));B.borrowed=(B.borrowed||0)+1;
        Folk.event(b,'The '+b.name+' began to honour '+g.name+', '+(g.sex==='F'?'goddess':'god')+' of '+DOM_LABEL[g.dom]+' of the '+a.name+'.','faith')}}}},
  tick(dt){if(!Folk.tribes)return;this.acc+=dt;this.acc2=(this.acc2||0)+dt;
    if(this.acc2>=DAY/24){this.acc2=0;for(const t of Folk.tribes.values())if(t.faith)this.festivals(t)}   /* festivals at dusk: checked every hour */
    if(this.acc<DAY*.5)return;this.acc=0;Turns.go('faith',[...Folk.tribes.values()],DAY/4,t=>this.daily(t));Omens.tick();
    const y=Folk.year();if(this.yr!==y){this.yr=y;this.yearly();this.speech()}},
  /* languages keep changing: a new sound change now and then, words borrowed from neighbours (language families grow apart) */
  speech(){const T=[...Folk.tribes.values()];
    for(const t of T){const L=t.lang;if(W.time-t.founded<YEAR*2)continue;
      if(Math.random()<.14){const words=Object.values(L.lex),have=new Set((L.shifts||[]).map(x=>x[2])),live=Lang.shiftsOf(L).filter(([a,b,n])=>!have.has(n)&&words.filter(w=>{a.lastIndex=0;return a.test(w)}).length>=4);
        if(live.length){const sh=live[Math.floor(Math.random()*live.length)];for(const c in L.lex){sh[0].lastIndex=0;L.lex[c]=L.lex[c].replace(sh[0],sh[1])||L.lex[c]}L.shifts=(L.shifts||[]).concat([sh]);L.changes=(L.changes||[]).concat([sh[2]]);L.drift=(L.drift||0)+1;
          Folk.event(t,'The speech of the '+t.name+' is changing: the young say it differently ('+sh[2]+').','culture')}}
      const nb=T.filter(o=>o!==t&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<32);
      if(nb.length&&Math.random()<.18){const o=nb[Math.floor(Math.random()*nb.length)],c=['god','feast','gift','salt','gold','spear','bison','boar','holy','grave'][Math.floor(Math.random()*10)];
        if(o.lang.lex[c]&&o.lang.lex[c]!==L.lex[c]&&(o.lang.family||o.lang.name)!==(L.family||L.name)&&!(L.loans||[]).some(x=>x.c===c)){L.lex[c]=o.lang.lex[c];(L.loans||(L.loans=[])).push({c,from:o.lang.name,w:o.lang.lex[c]});
          Folk.event(t,'The '+t.name+' took the word "'+o.lang.lex[c]+'" ('+c+') from the '+o.lang.name+' speech of the '+o.name+'.','culture')}}}},
  /* ---------- pictures: the sign of a god (SVG, for the panels) ---------- */
  svg(sym,col,s){s=s||16;const P={sun:'<circle cx="8" cy="8" r="3.2"/><path d="M8 1v2.4M8 12.6V15M1 8h2.4M12.6 8H15M3 3l1.7 1.7M11.3 11.3L13 13M13 3l-1.7 1.7M4.7 11.3L3 13" stroke-width="1.4"/>',
      moon:'<path d="M10.5 2a6 6 0 1 0 3.5 10A5 5 0 0 1 10.5 2z"/>',eye:'<path d="M1 8q7-7 14 0q-7 7-14 0z" fill="none" stroke-width="1.4"/><circle cx="8" cy="8" r="2.2"/>',
      bolt:'<path d="M9.5 1L3.5 9h4l-1.5 6 6.5-8.5H8.3z"/>',spiral:'<path d="M8 8m-1 0a1 1 0 1 1 2 0a2.2 2.2 0 1 1-4.4 0a3.4 3.4 0 1 1 6.8 0a4.6 4.6 0 1 1-9.2 0" fill="none" stroke-width="1.4"/>',
      waves:'<path d="M1 5q2-2 3.5 0t3.5 0 3.5 0 3.5 0M1 9q2-2 3.5 0t3.5 0 3.5 0 3.5 0M1 13q2-2 3.5 0t3.5 0 3.5 0 3.5 0" fill="none" stroke-width="1.4"/>',
      flame:'<path d="M8 1c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1.5.6 2.5 1.6 2.8C7 6 7.4 3.5 8 1z"/>',antler:'<path d="M8 15V8M8 8L4 4M4 4L2 5M4 4V1.5M6 6L4.5 7M8 8l4-4M12 4l2 1M12 4V1.5M10 6l1.5 1" fill="none" stroke-width="1.4"/>',
      skull:'<path d="M8 1.5a5.5 5.5 0 0 0-3.5 9.8V14h7v-2.7A5.5 5.5 0 0 0 8 1.5z"/><circle cx="6" cy="7.5" r="1.2" fill="#1a1612"/><circle cx="10" cy="7.5" r="1.2" fill="#1a1612"/>',
      flake:'<path d="M8 1v14M2 4.5l12 7M2 11.5l12-7M6.5 2.5L8 4l1.5-1.5M6.5 13.5L8 12l1.5 1.5" fill="none" stroke-width="1.3"/>',peak:'<path d="M1 14L6 4l2.5 4L11 5l4 9z"/><path d="M6 4l1.4 2.8L6 6.2 4.8 6.6z" fill="#fff"/>',
      tree:'<path d="M8 1L3 8h3l-3.5 4.5h11L10 8h3z"/><rect x="7.2" y="12" width="1.6" height="3"/>',horns:'<path d="M2 3q0 6 6 6t6-6q-2 4-6 4T2 3z"/><circle cx="8" cy="11.5" r="2.5"/>',
      hammer:'<path d="M3 3h7v3.5H3z"/><path d="M8 6.5L13.5 14" fill="none" stroke-width="2"/>',hand:'<path d="M5 15V7L3.6 4.6a1 1 0 0 1 1.7-1L6.5 5.5V2a1 1 0 0 1 2 0v3.5V1.5a1 1 0 0 1 2 0V6V3a1 1 0 0 1 2 0v7a5 5 0 0 1-5 5z"/>'};
    return'<svg class="sym" width="'+s+'" height="'+s+'" viewBox="0 0 16 16" fill="'+col+'" stroke="'+col+'">'+(P[sym]||P.eye)+'</svg>'}
};

/* ===== Ceremonies: real gatherings =====
   t.rite = {kind, x, y, t0, until, lead, subj, god, dance, fire}: the tribe's people near the camp come and stand in a
   ring round the place (or dance round it), the leader (shaman, priest, chief) in the middle. Funerals follow the dead
   to the grave, the pyre or the water. Graves (t.graves) stay on the map: a heap of stones, a mound with a post, an
   upright slab; burned bones under a ring of stones; a platform on the heights. */
const Rites={
  start(t,kind,o){if(t.rite&&W.time<t.rite.until)return null;o=o||{};const lead=Folk.byId.get(t.shaman)||Folk.byId.get(t.chief);
    const mode=o.mode||(o.dance?'dance':o.fire?'bonfire':'ring');
    const R={kind,mode,x:o.x!=null?o.x:t.camp.x+.4,y:o.y!=null?o.y:t.camp.y+.2,t0:W.time,until:W.time+(o.dur||DAY*.15),lead:lead?lead.id:0,subj:o.subj||'',god:o.god||'',
      dance:mode==='dance'||mode==='masks'||mode==='lanterns',fire:!!o.fire||mode==='bonfire',sit:mode==='vigil'||mode==='feast',small:!!o.small,grave:o.grave||null,n:0,k:0};
    /* a procession walks from the camp to the holy place (a shrine, the graves) and back */
    if(mode==='procession'){const sh=Settle.of(t).filter(b=>b.done&&(SHELTER[b.kind].cat==='culture'||SHELTER[b.kind].cat==='temple'||b.wonder)).sort((a,b)=>Math.hypot(b.x-t.camp.x,b.y-t.camp.y)-Math.hypot(a.x-t.camp.x,a.y-t.camp.y))[0],g=(t.graves||[])[0];
      const to=sh&&Math.hypot(sh.x-t.camp.x,sh.y-t.camp.y)<20?[sh.x,sh.y+SHELTER[sh.kind].foot*.5]:g?[g.x,g.y+.4]:Layout.P(t.camp,Layout.orient(t).sacred,6);R.path=[[t.camp.x+.4,t.camp.y+.6],to];R.x=to[0];R.y=to[1]}
    t.rite=R;const F=Faith.of(t);F.count=F.count||{};F.count[kind]=(F.count[kind]||0)+1;
    if(F.count[kind]===1&&!o.quiet)Folk.event(t,'The first '+RITE_NAME[kind]+' of the '+t.name+(o.subj?' ('+o.subj+')':'')+(o.god?', before '+o.god:'')+'.','faith');
    else if(kind==='festival'&&!o.quiet&&F.count[kind]<=16)Folk.event(t,o.text||'The '+t.name+' kept '+o.subj+(o.god?', the festival of '+o.god:'')+', '+({dance:'dancing round the fire',bonfire:'round a great fire',procession:'walking in procession',vigil:'in a silent vigil',feast:'with a feast',water:'at the water',games:'with races and games',lanterns:'carrying lights',masks:'dancing in masks',ring:'standing in a ring'}[mode]||'together')+'.','faith');
    return R},
  /* someone of the tribe joins the rite (called from Folk.decide) */
  join(p,t,c){const R=t.rite;if(!R)return false;if(W.time>R.until){this.end(t);return false}
    if(p.age<3||p.hp<.3||p.state==='rite')return p.state==='rite';if(p.energy<.12&&p.id!==R.lead)return false;   /* the worn-out sleep through it */const far=R.path?Math.hypot(p.x-R.path[0][0],p.y-R.path[0][1]):Math.hypot(p.x-R.x,p.y-R.y);if(R.small&&far>8)return false;if(far>22)return false;
    if(/^(hunt|butcher|haul|defend|flee|carried|migrate|wonder|pilgrim|pray|sow|harvest)$/.test(p.state))return false;   /* seed and harvest do not wait, even for the gods */
    const lead=p.id===R.lead,n=Math.max(6,t.members.size),r=lead?.35:1.2+Math.min(2,n*.05),a=((p.id*2.399)%6.283);p.riteA=a;p.riteR=r;p.riteK=R.k++;
    if(R.path){Folk.set(p,'rite',R.path[0][0]+(Math.random()-.5),R.path[0][1]+(Math.random()-.5)*.6);R.n++;return true}
    Folk.set(p,'rite',R.x+Math.cos(a)*r,R.y+Math.sin(a)*r*.75);R.n++;return true},
  /* each tick of a person in the rite: how they keep it (dance, procession, games...) */
  tick(p,t,dt){const R=t&&t.rite;if(!R||W.time>R.until){if(R&&R.mode==='lanterns'&&typeof FX!=='undefined'&&Math.random()<.5)FX.hot(p.x,p.y,.9,{vh:.6,g:-.15,life:6,r:.05,col:'#ffc46a',streak:0});Folk.done(p);return}
    const u=(W.time-R.t0)/(R.until-R.t0),lead=p.id===R.lead;
    if(R.path){/* the procession: the leader first, the others in a line behind; there and back again */
      const q=cl(u*2.2-(lead?0:.06+p.riteK*.035)),back=q>1.1,f=back?cl(2.1-q):cl(q),A=R.path[0],B=R.path[1],side=(p.riteK%2?1:-1)*.35;
      p.tx=A[0]+(B[0]-A[0])*f+side*.5;p.ty=A[1]+(B[1]-A[1])*f+side*.2;p.run=0;return}
    if(R.mode==='games'&&!lead){if(Folk.arrived(p,.5)||Math.random()<dt*.3){const a=Math.random()*6.283,r=1+Math.random()*2.6;p.tx=R.x+Math.cos(a)*r;p.ty=R.y+Math.sin(a)*r*.75;p.run=1}return}
    if(R.mode==='water'&&Folk.arrived(p,.5)&&Math.random()<dt*.6&&typeof FX!=='undefined')FX.splash(p.x,p.y,.7);
    if(R.dance&&!lead&&Folk.arrived(p,.6)){p.riteA+=dt*(R.mode==='lanterns'?.12:R.mode==='masks'?.45:.32);p.tx=R.x+Math.cos(p.riteA)*p.riteR;p.ty=R.y+Math.sin(p.riteA)*p.riteR*.75;p.run=0}
    else if(Folk.arrived(p,.3)){const dx=R.x-p.x,dy=R.y-p.y;p.face=dx-dy<0?1:-1}},
  end(t){const R=t.rite;t.rite=null;if(!R)return;if(R.grave)this.lay(t,R.grave)},
  /* a death in the tribe: the funeral by the tribe's custom */
  funeral(p,t,cause){const F=Faith.of(t),C=F.cust,b=C.burial;if(!b||p.age<1&&!C.rites.includes('naming'))return;
    const notable=p.id===t.chief||p.id===t.shaman||t.rulers.some(r=>r.id===p.id);let x=p.x,y=p.y,kind=b,g=null;
    if(b==='grave'||b==='mound'){const s=this.plot(t,0,p.clan);if(!s)return;x=s[0];y=s[1];g={x,y,name:p.name,pid:p.id,mo:p.mother,fa:p.father,clan:p.clan,at:W.time,when:Folk.when(),kind:t.era>=3?'slab':b==='mound'||notable?'mound':t.era>=2?'post':'cairn',sym:(Faith.chief(t)||{}).sym,col:(Faith.chief(t)||{}).col,big:notable}}
    else if(b==='pyre'){const s=this.plot(t,1);if(!s)return;x=s[0];y=s[1];g={x,y,name:p.name,pid:p.id,mo:p.mother,fa:p.father,clan:p.clan,at:W.time,when:Folk.when(),kind:'ash',pyre:W.time}}
    else if(b==='river'||b==='sea'){const w=this.shore(t);if(w){x=w[0];y=w[1]}}
    else if(b==='sky'){const s=this.plot(t,2);if(!s)return;x=s[0];y=s[1];g={x,y,name:p.name,pid:p.id,mo:p.mother,fa:p.father,clan:p.clan,at:W.time,when:Folk.when(),kind:'platform'}}
    else{x=t.camp.x;y=t.camp.y}
    const R=this.start(t,'funeral',{x:x+.1,y:y+.5,subj:p.name,fire:b==='pyre',dur:notable?DAY*.25:DAY*.12,grave:g,quiet:!notable&&F.count&&F.count.funeral>0});
    if(!R&&g)this.lay(t,g);   /* another rite is going on: the dead are laid to rest quietly */
    if(R&&g&&g.kind==='ash')g.burning=1;
    if(notable)Folk.event(t,p.name+' was '+(BURIAL[b]||'laid to rest')+', and the whole tribe mourned.','faith')},
  lay(t,g){const L=t.graves||(t.graves=[]);g.grave=1;g.item=1;g.t=t.id;g.foot=g.big?.9:.6;g.burning=0;L.push(g);if(L.length>70)L.shift();t.buried=(t.buried||0)+1},
  /* a place in the burial ground: rows beyond the sacred side of the camp */
  plot(t,mode,clan){const c=t.camp,L=Layout.orient(t),n=(t.graves||[]).length,base=(mode===2?9.5:mode===1?7:7.6)+(t.holy?1.6:0),ki=clan?Math.max(0,t.clans.findIndex(k=>k.name===clan)):0,kin=clan&&t.graves?t.graves.filter(g=>g.clan===clan).length:0;
    for(let k=0;k<60;k++){const j=(clan?kin:n)+k,w=clan?4:9,row=Math.floor(j/w),col=j%w,a=L.sacred+(t.holy?.9:0)+(clan?(ki%2?1:-1)*Math.ceil(ki/2)*.62:0)+(((col%2)?1:-1)*Math.ceil(col/2))*.13,   /* each clan has its own rows */r=base+row*.75;const[x,y]=Layout.P(c,a,r);
      if(!Folk.ok(x,y)||Eco.Wet[Eco.idx({x,y})]||t.holy&&Sanctum.inside(t.holy,x,y,.4))continue;let bad=false;for(const b of Settle.list)if(Math.hypot(b.x-x,(b.y-y)*1.4)<SHELTER[b.kind].foot*.55+.4){bad=true;break}if(bad)continue;
      for(const q of t.graves||[])if(Math.hypot(q.x-x,q.y-y)<.5){bad=true;break}if(!bad)return[x,y]}return null},
  shore(t){const c=t.camp;let best=null,bd=1e9;for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){const x=c.x+dx,y=c.y+dy,d=dx*dx+dy*dy;if(d>=bd||!Folk.ok(x,y))continue;if(Eco.atWater(Eco.idx({x,y}))){bd=d;best=[x,y]}}return best},
  /* ---------- drawing ---------- */
  drawGrave(g,q,pc){const x=q.sx,y=q.sy,s=pc*(q.big?1.25:1);if(s<4)return;g.setTransform(1,0,0,1,0,0);const old=cl((W.time-q.at)/(YEAR*8));
    const shade=(c,a)=>c;g.globalAlpha=1-old*.35;
    if(q.kind==='cairn'||q.kind==='ash'){if(q.kind==='ash'){g.fillStyle='rgba(40,34,30,.7)';g.beginPath();g.ellipse(x,y,s*.3,s*.12,0,0,6.283);g.fill()}
      const st=[[-.16,0],[.16,0],[0,.05],[-.08,-.08],[.09,-.08],[0,-.16]];for(const[a,b]of q.kind==='ash'?st.slice(0,3).concat([[-.26,.03],[.26,.03],[0,.1]]):st){g.fillStyle=(a*7+b*13)%2>0?'#8e8a82':'#a7a197';g.beginPath();g.ellipse(x+a*s,y+b*s,s*.1,s*.07,0,0,6.283);g.fill();g.strokeStyle='rgba(40,36,30,.5)';g.lineWidth=Math.max(.5,s*.012);g.stroke()}}
    else if(q.kind==='mound'||q.kind==='post'){g.fillStyle='#6d5a3e';g.beginPath();g.ellipse(x,y,s*.3,s*.13,0,Math.PI,0);g.fill();const gr=g.createLinearGradient(0,y-s*.13,0,y);gr.addColorStop(0,'#7f9a52');gr.addColorStop(1,'#5f7a3c');g.fillStyle=old>.1?gr:'#7a6244';g.beginPath();g.ellipse(x,y,s*.3,s*.13,0,Math.PI,0);g.fill();
      g.strokeStyle='#5a3e24';g.lineWidth=Math.max(1,s*.05);g.beginPath();g.moveTo(x+s*.02,y-s*.08);g.lineTo(x+s*.02,y-s*.46);g.stroke();   /* a grave post with a carved head, feathers or a ribbon hanging from it */
      g.fillStyle='#6a4a2c';g.beginPath();g.ellipse(x+s*.02,y-s*.48,s*.05,s*.06,0,0,6.283);g.fill();g.strokeStyle=q.col||'#c9b48a';g.lineWidth=Math.max(.6,s*.02);g.beginPath();g.moveTo(x+s*.05,y-s*.42);g.quadraticCurveTo(x+s*.1+Math.sin(vt*1.5+q.x)*s*.02,y-s*.34,x+s*.08,y-s*.26);g.stroke();
      if(q.kind==='mound'){for(const o of[-.18,-.05,.12,.22]){g.fillStyle='#9a958a';g.beginPath();g.ellipse(x+o*s,y-s*.01,s*.05,s*.03,0,0,6.283);g.fill()}}}
    else if(q.kind==='slab'){g.fillStyle='#9a958c';g.beginPath();g.moveTo(x-s*.12,y);g.lineTo(x-s*.12,y-s*.3);g.quadraticCurveTo(x,y-s*.42,x+s*.12,y-s*.3);g.lineTo(x+s*.12,y);g.closePath();g.fill();g.strokeStyle='rgba(50,46,40,.6)';g.lineWidth=Math.max(.6,s*.015);g.stroke();
      g.fillStyle='#7b766d';g.fillRect(x-s*.17,y-s*.02,s*.34,s*.05);if(q.col){g.strokeStyle='rgba(70,60,50,.8)';g.beginPath();g.arc(x,y-s*.24,s*.05,0,6.283);g.stroke()}}
    else if(q.kind==='platform'){g.strokeStyle='#5e4630';g.lineWidth=Math.max(1,s*.04);g.beginPath();for(const a of[-.22,.22])for(const b of[-.04,.06]){g.moveTo(x+a*s,y+b*s);g.lineTo(x+a*s*.9,y-s*.4+b*s)}g.stroke();g.fillStyle='#8a6a48';g.fillRect(x-s*.26,y-s*.44,s*.52,s*.07);g.fillStyle='#d8cfc0';g.fillRect(x-s*.16,y-s*.48,s*.3,s*.05)}
    g.globalAlpha=1},
  drawFires(pc){if(!Folk.tribes)return;for(const t of Folk.tribes.values()){const R=t.rite;if(!R||!R.fire||W.time>R.until)continue;if(!Iso.on(R.x,R.y,pc*3))continue;const x=Iso.sx(R.x,R.y),y=Iso.sy(R.x,R.y);
    const f={t,sx:x,sy:y,x:R.x,y:R.y,rite:1};const dt=Math.min(.1,Math.max(0,vt-(R._lt||vt)));R._lt=vt;FX.fire(R.x,R.y,1.6,dt,false);
    /* the pyre or the festival fire: logs and tall flames */
    ctx.setTransform(1,0,0,1,0,0);const s=pc*1.4,fl=.9+.1*Math.sin(vt*9);ctx.strokeStyle='#4a321e';ctx.lineWidth=Math.max(1.5,pc*.09);ctx.lineCap='round';ctx.beginPath();for(let k=0;k<5;k++){const a=k*1.25;ctx.moveTo(x+Math.cos(a)*s*.3,y+Math.sin(a)*s*.12);ctx.lineTo(x-Math.cos(a)*s*.3,y-Math.sin(a)*s*.12-s*.05)}ctx.stroke();
    if(typeof Flame!=='undefined'&&Flame.hearth(ctx,x,y,s*1.15*fl,t.id+7)){Flame.put(ctx,'wide',x-s*.14,y-s*.02,s*.62,t.id*5+1);Flame.put(ctx,'wide',x+s*.15,y+s*.02,s*.55,t.id*5+2);continue}   /* flame_art.js */
    ctx.save();ctx.globalCompositeOperation='lighter';for(let k=0;k<6;k++){const o=(k-2.5)*s*.07,h=s*(.5+.25*Math.sin(vt*(5+k)+k*2))*fl,gr=ctx.createLinearGradient(0,y,0,y-h);gr.addColorStop(0,'rgba(255,150,40,.85)');gr.addColorStop(1,'rgba(255,60,10,0)');ctx.fillStyle=gr;
      ctx.beginPath();ctx.moveTo(x+o-s*.08,y);ctx.quadraticCurveTo(x+o+Math.sin(vt*7+k)*s*.06,y-h*.6,x+o+Math.sin(vt*5+k)*s*.08,y-h);ctx.quadraticCurveTo(x+o+s*.06,y-h*.5,x+o+s*.08,y);ctx.fill()}ctx.restore()}},
  glow(pc){if(!Folk.tribes)return;for(const t of Folk.tribes.values()){const R=t.rite;if(!R||W.time>R.until)continue;
    /* lights carried at a lantern festival, candles at a vigil */
    if(R.mode==='lanterns'||R.mode==='vigil')for(const id of t.members){const p=Folk.byId.get(id);if(!p||p.state!=='rite')continue;const x=Iso.sx(p.x,p.y),y=Iso.sy(p.x,p.y)-pc*(R.mode==='vigil'?.15:.75),Rr=pc*(R.mode==='vigil'?.35:.55)*(1+.1*Math.sin(vt*7+p.id));ctx.drawImage(Light.glowSprite(R.mode==='vigil'?'#ffd28a':'#ffbf60'),x-Rr,y-Rr,Rr*2,Rr*2)}
    if(!R.fire)continue;const x=Iso.sx(R.x,R.y),y=Iso.sy(R.x,R.y)-pc*.4,Rr=pc*(3+.3*Math.sin(vt*8));ctx.drawImage(Light.glowSprite('#ff9a3c'),x-Rr,y-Rr,Rr*2,Rr*2)}}
};
/* ===== Omens: signs in the sky that the whole world sees (OMENS, src/content/faith_content.js) ===== */
const Omens={
  on:null,
  tick(){if(!Folk.tribes||!Folk.tribes.size)return;if(this.on&&W.time>this.on.until)this.on=null;if(this.on)return;
    for(const[id,O]of Object.entries(OMENS)){if(Math.random()<O.chance/16){this.on={id,t0:W.time,until:W.time+DAY*(O.dur||.2)};O.run();return}}},
  /* the sky over the land: the light dims for an eclipse, a long-haired star at night, the red moon */
  draw(){const O=this.on;if(!O||W.time>O.until)return;const X=ctx,Wd=cv.width,Hd=cv.height,u=(W.time-O.t0)/(O.until-O.t0),env=Math.min(1,5*Math.min(cl(u),1-cl(u)));X.setTransform(1,0,0,1,0,0);
    if(O.id==='eclipse'){X.fillStyle='rgba(8,10,24,'+(.55*env)+')';X.fillRect(0,0,Wd,Hd);EA.sun(Wd*.82,Hd*.16,Math.min(Wd,Hd)*.05,u,env)}
    else if(O.id==='comet'){const d=Light.dark||0;if(d<.2)return;EA.comet(d*env,Wd*.25,Hd*.2,Wd*.24)}
    else if(O.id==='blood_moon'){const d=Light.dark||0;X.fillStyle='rgba(120,10,10,'+(.3*d*env)+')';X.fillRect(0,0,Wd,Hd);EA.moon(Wd*.8,Hd*.15,Math.min(Wd,Hd)*.05,d*env)}},
};
DV.on('worldBuilt',()=>{Omens.on=null});
DV.on('simStep',sd=>{if(W&&Folk.tribes)Faith.tick(sd)});
DV.on('worldBuilt',()=>Faith.reset());
DV.on('tribeFounded',t=>{const P=t.parent&&Folk.tribes.get(t.parent);if(P)Faith.inherit(t,P)});
DV.on('personBorn',(c,m)=>Faith.born(c,m));
DV.on('techLearned',(t,id)=>Faith.learned(t,id));
DV.on('terrainChanged',(x0,y0,x1,y1)=>Faith.land(x0,y0,x1,y1));

;
