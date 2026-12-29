/* ---- src/sim/savegame.js ---- */
'use strict';
/* ===== Saving the whole world =====
   A save holds the world as it is: the land (heights, moisture, warmth, lava, sea level), every tree and plant, and the
   complete state of the simulation - animals, people, families, tribes, buildings, fields, faiths, realms, wars, roads,
   plagues, disasters, the sky, the god's deeds, the memory of the world.
   How: the state of the modules is a web of objects that point at each other (a person at their tribe, a tribe at its
   members, an event at its peoples). It is written as one table of objects in which every pointer is a number, so
   shared and circular pointers come back exactly as they were. Definitions (species, building kinds, techs, powers...)
   are not copied: they are written by name and point at the game's own definitions on loading, so a save stays small
   and gains from later improvements of them. Pictures and caches are left out and made again.
   The table is compressed (gzip) and kept in the browser's own database (IndexedDB), in named saves and one automatic
   save; it can also be written to a file and read back on another machine. */
const SAVE_V=1;
/* definitions a state object may point at */
const SAVE_DEFS={MARKS:()=>MARKS,RELIC_KINDS:()=>RELIC_KINDS,LETTERS:()=>LETTERS,CRIMES:()=>CRIMES,TITANS:()=>TITANS,WORLD_AGES:()=>WORLD_AGES,EDICTS:()=>EDICTS,INCIDENTS:()=>INCIDENTS,SPECIES:()=>SPECIES,SHELTER:()=>SHELTER,WEATHER:()=>WEATHER,TECH:()=>TECH,DISASTER_ZONES:()=>DISASTER_ZONES,DIVINE_POWERS:()=>DIVINE_POWERS,WORLD_EVENTS:()=>WORLD_EVENTS,PLAGUE_KINDS:()=>PLAGUE_KINDS,TENETS:()=>TENETS,
  FESTIVALS:()=>FESTIVALS,DOMAINS:()=>DOMAINS,CROPS:()=>CROPS,POLITY_LAWS:()=>POLITY_LAWS,POLITY_GOVS:()=>POLITY_GOVS,POLITY_TRAITS:()=>POLITY_TRAITS,POLITY_DECREES:()=>POLITY_DECREES,POLITY_OFFICES:()=>POLITY_OFFICES,POLITY_SEATS:()=>POLITY_SEATS,WAR_GOALS:()=>WAR_GOALS,OMENS:()=>OMENS,
  COV_LAWS:()=>COV_LAWS,COV_ASK:()=>COV_ASK,CREED_TRAD:()=>CREED_TRAD,PERCEPTS:()=>PERCEPTS,GRAND:()=>GRAND,ERAS:()=>ERAS,CIV_SPRITES:()=>CIV_SPRITES,CIV_ANIMS:()=>CIV_ANIMS,ANIMAL_SPRITES:()=>ANIMAL_SPRITES,ANIMAL_ANIMS:()=>ANIMAL_ANIMS,FORT_STYLES:()=>FORT_STYLES,WALL_SETS:()=>WALL_SETS,HUMAN:()=>HUMAN,HUMAN_SRC:()=>HUMAN_SRC,TREES:()=>DV.trees,TOWN_GUILDS:()=>TOWN_GUILDS};
/* what is state in each module (everything that is not a function), less caches, pictures and settings of the view */
const SAVE_MODS={
  Env:[()=>Env,'wx wjob hk Wd Gc Bc Fc Ic Rc G B F I R'],Eco:[()=>Eco,'HWF HWq HWo cells ctx box lod hc hkI hkN MX MT _g _st _pa _sn _ok Reg regDirty Ac Wet Deep Hole sel follow blood gw WF wq wjob wfree wown HWo2 ep eL actN _wq tv fine mg MS FS fn PR'],Social:[()=>Social,''],Birds:[()=>Birds,''],
  Folk:[()=>Folk,'cells ctx sel follow selTribe bodies STILL gw PARTS part turn'],Settle:[()=>Settle,'sel ofK'],Faith:[()=>Faith,''],Omens:[()=>Omens,'on'],Wonders:[()=>Wonders,'fall'],History:[()=>History,''],
  Polity:[()=>Polity,'show own cv sc mapT pj im'],Statecraft:[()=>Statecraft,''],War:[()=>War,'memo op opL opN opT opE'],Fort:[()=>Fort,'walled wlT'],Plague:[()=>Plague,''],Roads:[()=>Roads,''],Migrate:[()=>Migrate,''],
  Disaster:[()=>Disaster,'zmask bolts shake'],Divine:[()=>Divine,'hooks max VERSION'],WorldEvents:[()=>WorldEvents,'PR EV SE'],Influence:[()=>Influence,'HL'],Covenant:[()=>Covenant,'DEED_SPAN'],Miracles:[()=>Miracles,'idx idxT idxN'],Creed:[()=>Creed,''],Urban:[()=>Urban,''],Sanctum:[()=>Sanctum,'only'],Mining:[()=>Mining,'WIDE'],Strategic:[()=>Strategic,'dirty big run slow'],Military:[()=>Military,'sel DUTY'],Sea:[()=>Sea,'G dirty rich prk sel deckL DIR NAMES KT'],Encounters:[()=>Encounters,''],Forest:[()=>Forest,''],Snow:[()=>Snow,'px T tv tT ver cap prints mean G'],Sky:[()=>Sky,'q2 c2 ci'],WorldMemory:[()=>WorldMemory,'VERSION'],
  Cosmos:[()=>Cosmos,'given E'],Geology:[()=>Geology,''],Market:[()=>Market,''],Psyche:[()=>Psyche,''],Journey:[()=>Journey,''],Diplomacy:[()=>Diplomacy,'KIND'],Ethnos:[()=>Ethnos,''],Census:[()=>Census,'MAX'],Realms:[()=>Realms,'elder'],Campaign:[()=>Campaign,''],WarCamp:[()=>WarCamp,'LIT'],Command:[()=>Command,'sel count ask1'],Battle:[()=>Battle,''],Siege:[()=>Siege,'ov now acc shots N'],Infra:[()=>Infra,'acc HEAD ROAD_W PAVE_W'],Ages:[()=>Ages,''],Chronicle:[()=>Chronicle,'MAX'],Providence:[()=>Providence,''],
  Minds:[()=>Minds,''],Relics:[()=>Relics,''],Letters:[()=>Letters,''],Leisure:[()=>Leisure,'balls'],Intrigue:[()=>Intrigue,''],Outlaws:[()=>Outlaws,''],Captives:[()=>Captives,'RISE'],Nightkin:[()=>Nightkin,'CAP'],Titans:[()=>Titans,''],Appease:[()=>Appease,''],Familiar:[()=>Familiar,''],Tempests:[()=>Tempests,'waves bows'],WorldAges:[()=>WorldAges,''],Storyteller:[()=>Storyteller,''],Edicts:[()=>Edicts,''],Services:[()=>Services,'SIDES'],Avatar:[()=>Avatar,'tr ACTS'],Watch:[()=>Watch,''],Atlas:[()=>Atlas,'G max'],Speciate:[()=>Speciate,'YEARS MAX']};
/* properties that are drawing state or caches wherever they stand */
const SAVE_SKIP=new Set(['_bad','offX','offN','sx','sy','dk','_an','_f','_q','_lin','_linT','_linP','net','netKey','netPic','bakes','shade','oc','ov','prv','pu','pv','path','eye','prL','xw','wayTo','geo','wk','_lack','_post','_it','_ix','_lt','stOpen','stOpenK']);
const Codec={
  defs(){const M=new Map();for(const k in SAVE_DEFS){let o;try{o=SAVE_DEFS[k]()}catch(e){continue}if(!o)continue;const walk=(v,p,d)=>{if(!v||typeof v!=='object'||M.has(v)||d>4||v instanceof HTMLElement||ArrayBuffer.isView(v)||v instanceof Map||v instanceof Set)return;M.set(v,p);for(const q of Object.keys(v)){const w=v[q];if(w&&typeof w==='object')walk(w,p.concat(q),d+1)}};walk(o,[k],0)}return M},
  b64(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},
  un64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u},
  /* a table: each object is [kind, ...]; values: plain numbers, strings, booleans, null; {r} pointer, {d} definition, {n} odd numbers */
  encode(roots){const D=this.defs(),ids=new Map(),T=[],Q=[],shapes=new Map(),SH=[],odd=new Set();
    const V=v=>{if(v===null||typeof v==='string'||typeof v==='boolean')return v;if(typeof v==='number')return Number.isFinite(v)?v:{n:v!==v?'nan':v>0?'inf':'-inf'};if(typeof v==='function'||typeof v==='symbol')return null;if(v===undefined)return{n:'u'};
      const d=D.get(v);if(d)return{d:d};if(v instanceof HTMLElement||v instanceof ImageData||(typeof Path2D!=='undefined'&&v instanceof Path2D)||v instanceof RegExp||v instanceof WeakMap)return null;let id=ids.get(v);if(id==null){id=T.length;ids.set(v,id);T.push(0);Q.push(v)}return{r:id}};
    const out={};for(const k in roots)out[k]=V(roots[k]);
    for(let h=0;h<Q.length;h++){const v=Q[h],id=ids.get(v);let e;
      if(Array.isArray(v)){e=[1];for(let i=0;i<v.length;i++)e.push(V(v[i]))}
      else if(v instanceof Map){e=[2];for(const[a,b]of v)e.push(V(a),V(b))}else if(v instanceof Set){e=[3];for(const a of v)e.push(V(a))}
      else if(ArrayBuffer.isView(v))e=[4,v.constructor.name,this.b64(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))];
      else{const K=[];for(const k of Object.keys(v))if(!SAVE_SKIP.has(k)){if(typeof v[k]==='function')odd.add(k);else if(v[k]!==undefined)K.push(k)}   /* what is not known is not written */
        const sk=K.join('\u0001');let s=shapes.get(sk);if(s==null){s=SH.length;shapes.set(sk,s);SH.push(K)}e=[0,s];for(const k of K)e.push(V(v[k]))}
      T[id]=e}
    return{roots:out,T,SH,odd:[...odd]}},
  /* animals and people come back in the shape they are born in (ecosystem.js Beast, people.js Person) */
  blank(K){return K.includes('spId')&&K.includes('stamina')?new Beast():K.includes('warmth')&&K.includes('trait')?new Person():K.includes('camp')&&K.includes('members')&&K.includes('store')?new Tribe():K.includes('prog')&&K.includes('got')&&K.includes('since')&&K.includes('tribe')?new Edifice():{}},
  decode(P){const D={},T=P.T,O=new Array(T.length);const def=p=>{let o=D[p[0]];if(o===undefined){try{o=SAVE_DEFS[p[0]]()}catch(e){o=null}D[p[0]]=o}for(let i=1;i<p.length&&o;i++)o=o[p[i]];return o===undefined?null:o};
    const X={Float32Array,Float64Array,Uint8Array,Uint16Array,Uint32Array,Int32Array,Int16Array,Int8Array,Uint8ClampedArray};
    for(let i=0;i<T.length;i++){const e=T[i];O[i]=e[0]===1?[]:e[0]===2?new Map():e[0]===3?new Set():e[0]===4?(()=>{const u=this.un64(e[2]);return new X[e[1]](u.buffer)})():this.blank(P.SH[e[1]])}
    const V=v=>v===null||typeof v!=='object'?v:v.r!=null?O[v.r]:v.d?def(v.d):v.n==='u'?undefined:v.n==='nan'?NaN:v.n==='inf'?Infinity:-Infinity;
    for(let i=0;i<T.length;i++){const e=T[i],o=O[i];if(e[0]===0){const K=P.SH[e[1]];for(let k=0;k<K.length;k++)o[K[k]]=V(e[k+2])}else if(e[0]===1)for(let k=1;k<e.length;k++)o.push(V(e[k]));else if(e[0]===2)for(let k=1;k<e.length;k+=2)o.set(V(e[k]),V(e[k+1]));else if(e[0]===3)for(let k=1;k<e.length;k++)o.add(V(e[k]))}
    /* a language keeps its own dice, which cannot be written down: it gets new ones */
    for(const o of O)if(o.lex&&o.used instanceof Set&&o.C)o.r=langRng((o.seed>>>0)+o.used.size*7919);
    const out={};for(const k in P.roots)out[k]=V(P.roots[k]);return out},
};
const SaveGame={
  busy:false,autoAt:0,opening:0,
  /* ---------- the world as one object ---------- */
  pack(){const N=W.N,n=N*N,b=a=>Codec.b64(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)),q=(a,m)=>{const u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=Math.max(0,Math.min(255,Math.round(a[i]/m*255)));return b(u)};
    const mods={};for(const k in SAVE_MODS){const[f,no]=SAVE_MODS[k],M=f(),skip=new Set(no.split(' ')),o={};for(const p of Object.keys(M)){if(skip.has(p)||typeof M[p]==='function')continue;o[p]=M[p]}mods[k]=o}
    /* trees and plants, column by column */
    const L=[];for(const c of W.veg.chunks)for(const t of c.trees)if(!t.dead)L.push(t);const known=new Set(['x','y','d','w','s','st','r','cs','sn','f','v','ph','u','dead','prop','sx','sy','dk','prv','pu','pv','ov','oc']),col=(k,p)=>L.map(t=>{const v=t[k];return v==null?0:typeof v==='number'?+v.toFixed(p):v});
    const ty=[...new Set(L.map(t=>t.d))],ex=[];L.forEach((t,i)=>{let e=null;for(const k of Object.keys(t))if(!known.has(k)&&typeof t[k]!=='function'&&!(t[k]&&typeof t[k]==='object'))(e||(e={}))[k]=t[k];if(e)ex.push([i,e])});
    const trees={ty:ty.map(d=>DV.trees[d].id),d:L.map(t=>ty.indexOf(t.d)),x:col('x',3),y:col('y',3),w:col('w',2),s:col('s',3),st:col('st',0),r:col('r',4),f:col('f',0),v:col('v',0),ph:col('ph',2),u:col('u',3),p:L.map(t=>t.prop?1:0),ex};
    /* the paths worn by feet: only where there are any */
    const sp=A=>{const o=[];let l=0;for(let i=0;i<A.length;i++)if(A[i]>.4){o.push(i-l,+A[i].toFixed(1));l=i}return o};
    const peo=Folk.list.filter(p=>!p.dead).length,cfg=this.cfgOf();
    return{v:SAVE_V,game:'divinity',at:Date.now(),cfg:{size:cfg.size,type:cfg.type,seed:cfg.seed,wildlife:cfg.wildlife,gen:cfg.gen||1,opt:cfg.opt||null,humans:!!cfg.humans},info:{name:Cosmos.name,era:Math.max(1,...[...Folk.tribes.values()].map(t=>t.era||1)),type:cfg.type,year:Folk.year(),when:Folk.when(),people:peo,tribes:Folk.tribes.size,animals:Eco.list.filter(a=>!a.dead).length,seed:cfg.seed,size:N},
      made:[...Providence.made,...Object.keys(LEGENDS).filter(k=>SPECIES['myth_'+k]).map(k=>{const L=LEGENDS[k];return{id:'myth_'+k,name:L.name,base:L.base,size:L.size,speed:1.15,fierce:k==='night_wolf'?1.8:k==='old_bear'?1:.2,tint:L.tint,cold:1,heat:1,myth:1}}),...(SPECIES.werewolf?[{id:'werewolf',name:'Great wolf',base:'wolf',size:1.45,speed:1.2,fierce:2.4,tint:{m:'#8a7f8c'},cold:1,heat:1,myth:1}]:[])],laws:Object.assign({},laws),cam:[cam.x,cam.y,cam.z],w:{time:W.time,sea:W.sea,so:W.so,H:b(W.H),M:b(W.M),T:b(W.T),Vo:b(W.Vo),vol:W.vol.map(v=>Array.from(v)),oases:W.oases,OM:W.OM?b(W.OM):null,R:b(W.R),rivers:Hydro.chains.map(P=>P.map(q=>[+q.x.toFixed(3),+q.y.toFixed(3),+q.w.toFixed(3),+q.h.toFixed(5)])),falls:Hydro.falls},
      env:{G:q(Env.G,1.6),B:q(Env.B,1.6),F:q(Env.F,1.6),I:q(Env.I,1.6),R:q(Env.R,1.6)},trees,trails:{T:Trails.packT(),RD:sp(Trails.RD),RP:sp(Trails.RP)},sim:Codec.encode(mods)}},
  /* what this world was made with (not what is chosen for the next one) */
  cfgOf(){return Object.assign({},cfg,W.cfg||{},{size:W.N})},
  /* saves in which the size of another world was written down: the land itself says how large it is */
  mend(S){const n=S&&S.w&&S.cfg&&typeof S.w.H==='string'?Codec.un64(S.w.H).length/4:0,N=Math.round(Math.sqrt(n));if(N>31&&N*N===n&&N!==S.cfg.size){S.cfg.size=N;if(S.info)S.info.size=N}return S},
  /* ---------- and back ---------- */
  unpack(S){this.mend(S);if(!S||S.game!=='divinity'||!S.sim)throw new Error('This is not a Divinity world.');if(S.v>SAVE_V)throw new Error('This world was saved by a newer version of the game.');
    Object.assign(cfg,{gen:1,opt:null},S.cfg);   /* worlds saved before V95 keep the land they were made with */const f32=s=>new Float32Array(Codec.un64(s).buffer),w=S.w;
    W=Gen.make({...cfg});Hydro.build(false);if(cfg.gen>=2)Land.rivers();Gen.oases();Hydro.build(true);Gen.checkOases();const N=W.N,n=N*N;
    const H=f32(w.H);W.H.set(H);W.M.set(f32(w.M));W.T.set(f32(w.T));W.Vo.set(f32(w.Vo));W.sea=w.sea;W.so=w.so;W.time=w.time;W.vol=w.vol;W.oases=w.oases||[];if(w.OM&&W.OM)W.OM.set(Codec.un64(w.OM));
    Hydro.lay(w.rivers.map(P=>P.map(q=>({x:q[0],y:q[1],w:q[2],h:q[3]}))),w.falls,false);W.R.set(Codec.un64(w.R));setup();
    /* the woods as they stood */
    Veg.init();Veg.desertDist();Veg.classify(0,0,N-1,N-1);const T=S.trees,ty=T.ty.map(id=>DV.trees.findIndex(d=>d.id===id)),L=[];for(let i=0;i<T.x.length;i++){const d=ty[T.d[i]];if(d<0){L.push(null);continue}const t={x:T.x[i],y:T.y[i],d,w:T.w[i],s:T.s[i],st:T.st[i],r:T.r[i],cs:Math.cos(T.r[i]),sn:Math.sin(T.r[i]),f:T.f[i]||1,v:T.v[i],ph:T.ph[i],u:T.u[i],dead:0};if(T.p[i])t.prop=1;L.push(t);
      const c=(t.y|0)*N+(t.x|0),A=t.prop?Veg.pcell:Veg.cell;(A[c]||(A[c]=[])).push(t);const ch=Veg.chunkOf(Math.min(N-1,t.x|0),Math.min(N-1,t.y|0));ch.trees.push(t);ch.sorted=false}
    for(const[i,e]of T.ex)if(L[i])Object.assign(L[i],e);for(const c of Veg.chunks)Veg.sorted(c);W.veg=Veg;Trees.prebake();
    Env.init();W.time=w.time;Eco.reset();DV.emit('worldReset',W);LifeUI.close();Folk.reset();if(S.made)for(const D of S.made)Providence.register(D);this.opening=1;try{Settle.reset()}finally{this.opening=0}PeopleUI.close();DV.emit('worldBuilt',W);
    for(const k in S.laws)if(k in laws)laws[k]=S.laws[k];
    const un=(A,s)=>{const u=Codec.un64(s);for(let i=0;i<n;i++)A[i]=u[i]/255*1.6};for(const k of['G','B','F','I','R'])un(Env[k],S.env[k]);
    const R=Codec.decode(S.sim);if(!R.Cosmos)Cosmos.L.knowledge=1;   /* a world saved before the natural laws keeps the pace it had */
    for(const k in SAVE_MODS){const M=SAVE_MODS[k][0](),o=R[k];if(!o)continue;for(const p in o)if(typeof M[p]!=='function')M[p]=o[p]}
    Chronicle.adopt();Annals.adopt();
    const us=(A,a)=>{A.fill(0);let l=0;for(let i=0;i<a.length;i+=2){l+=a[i];A[l]=a[i+1]}};Trails.unpackT(S.trails.T);us(Trails.RD,S.trails.RD);us(Trails.RP,S.trails.RP);Trails.full=1;
    /* what is worked out again */
    if(Env._fix&&W.time>=Env.wxUntil)Env._fix='';Sky.classify();Eco.regDirty=1;W.brv=(W.brv||0)+1;Env.waterField();if(typeof Polity!=='undefined')Polity.mapT=0;if(Disaster.zones.length)Disaster.mask();Disaster.ver++;Way.reset();
    for(const a of Eco.list){a.think=Math.min(a.think||0,1)}for(const p of Folk.list){p.path=null;p.xw=null}
    hov=sel=null;dr=null;cam.x=cam.tx=S.cam[0];cam.y=cam.ty=S.cam[1];cam.z=cam.tz=S.cam[2];$('#sdl').textContent='Seed '+cfg.seed+', '+W.N+' x '+W.N;$('#inf').textContent='Tap or hover the world to inspect it.';panel()},
  /* ---------- packing ---------- */
  async squeeze(o){/* everywhere, not only on phones: one text of 58 MB pushed through at once held the picture for 1.6 s, piece by piece 0.6 */if(typeof CompressionStream!=='undefined'&&!this.whole)return this.squeezeLean(o);const s=JSON.stringify(o);if(typeof CompressionStream==='undefined')return new Blob([s]);return new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob()},
  /* the same file, written piece by piece: a large world as one text is over 60 MB, and a phone has better use for them */
  *pieces(v,d){if(Array.isArray(v)&&v.length>400&&d<4){let s='[';for(let i=0;i<v.length;i++){const q=JSON.stringify(v[i]);if(d===2)v[i]=null;/* written: this copy is let go as it goes */s+=(i?',':'')+(q===undefined?'null':q);if(s.length>4e5){yield s;s=''}}yield s+']';return}
    if(v&&typeof v==='object'&&!Array.isArray(v)&&!v.toJSON&&d<3){yield'{';let f=1;for(const k in v){if(!Object.prototype.hasOwnProperty.call(v,k)||v[k]===undefined||typeof v[k]==='function')continue;yield(f?'':',')+JSON.stringify(k)+':';f=0;yield*this.pieces(v[k],d+1)}yield'}';return}
    const s=JSON.stringify(v);yield s===undefined?'null':s},
  async squeezeLean(o){const cs=new CompressionStream('gzip'),/* read by hand: a Response takes the packed pieces one for each picture of the game, over a minute for a large world on a slow machine */out=(async()=>{const R=cs.readable.getReader(),A=[];for(;;){const{done,value}=await R.read();if(done)return new Blob(A);A.push(value)}})(),w=cs.writable.getWriter(),E=new TextEncoder();out.catch(()=>{});let s='',t=performance.now();for(const p of this.pieces(o,0)){s+=p;if(s.length>4e5){await w.write(E.encode(s));s='';/* the game goes on meanwhile: a picture after every 30 ms of work */if(performance.now()-t>30){await new Promise(r=>setTimeout(r,0));t=performance.now()}}}await w.write(E.encode(s));await w.close();return out},
  /* letters beyond the first 256 are written as \\u....: one such letter would make the whole text of 40 MB twice as large in memory */
  async unzip(blob){const w=s=>/[^\x00-\xff]/.test(s)?s.replace(/[^\x00-\xff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')):s,R=blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader(),D=new TextDecoder(),A=[];for(;;){const{done,value}=await R.read();if(done)break;A.push(w(D.decode(value,{stream:true})))}A.push(w(D.decode()));return A.join('')},
  async open(blob){const h=new Uint8Array(await blob.slice(0,2).arrayBuffer());const s=h[0]===0x1f&&h[1]===0x8b?await this.unzip(blob):await blob.text();const o=JSON.parse(s);return o&&o.packed?this.open(new Blob([Codec.un64(o.packed)])):o},
  /* a small picture of the view for the list */
  thumb(){try{const c=el('canvas');c.width=192;c.height=120;const g=c.getContext('2d'),S=W.S,k=186/(S*Math.SQRT2);g.fillStyle='#071c30';g.fillRect(0,0,192,120);g.translate(96,60);g.scale(k,k*.6);g.rotate(Math.PI/4);g.drawImage(W.WC,-S/2,-S/2,S,S);g.drawImage(W.LC,-S/2,-S/2,S,S);
    g.setTransform(1,0,0,1,0,0);for(const t of Folk.tribes.values()){if(!t.camp)continue;const x=(t.camp.x/W.N-.5)*S,y=(t.camp.y/W.N-.5)*S,X=96+(x-y)*Math.SQRT1_2*k,Y=60+(x+y)*Math.SQRT1_2*k*.6;g.fillStyle='#1a120a';g.beginPath();g.arc(X,Y,2.6,0,7);g.fill();g.fillStyle=t.color||'#fff';g.beginPath();g.arc(X,Y,1.8,0,7);g.fill()}
    return c.toDataURL('image/jpeg',.8)}catch(e){return''}},
  /* ---------- the shelf (IndexedDB) ---------- */
  /* An iPhone loses the line to its database when the game rests in the background, and never mends it by itself: every later save and load failed until the page was opened anew.
     So a line that is closed is forgotten, and what was asked is asked again on a new one. */
  db(){return this._db||(this._db=new Promise((ok,no)=>{let r;const T=setTimeout(()=>no(new Error('the shelf does not answer')),9000);try{r=indexedDB.open('divinity',1)}catch(e){clearTimeout(T);return no(e)}r.onupgradeneeded=()=>{r.result.createObjectStore('worlds',{keyPath:'id'});r.result.createObjectStore('data')};
    r.onsuccess=()=>{clearTimeout(T);const d=r.result;d.onclose=d.onversionchange=()=>{this._db=null;try{d.close()}catch(e){}};ok(d)};r.onerror=()=>{clearTimeout(T);no(r.error||new Error('the shelf cannot be opened'))}}).catch(e=>{this._db=null;throw e}))},
  async tx1(stores,mode,fn){const d=await this.db();return new Promise((ok,no)=>{const t=d.transaction(stores,mode);let out,why=null;/* some browsers name the fault only on the request, not on the whole */const bad=()=>no(t.error||why||new Error('the browser did not keep it'));const r=fn(t);if(r){r.onsuccess=()=>out=r.result;r.onerror=()=>why=r.error}t.oncomplete=()=>ok(out);t.onerror=e=>{why=why||e&&e.target&&e.target.error;bad()};t.onabort=bad})},
  async tx(stores,mode,fn){for(let k=0;;k++)try{return await this.tx1(stores,mode,fn)}catch(e){if(k>2||e&&/Quota|DataClone/.test(e.name))throw e;const d=this._db;this._db=null;if(d)d.then(q=>q.close()).catch(()=>{});await new Promise(r=>setTimeout(r,120*(k+1)*(k+1)))}},
  /* ---------- the bytes of a world ----------
     Kept as plain bytes. They used to be kept as a file (Blob): an iPhone refuses those where its shelf is a guarded one ("Error preparing Blob/File data"), and now and then cannot find one again after another
     was laid in its place, until the browser is started anew. Old ones are still read, in every way there is, and laid down again as bytes. */
  async bytes(v){if(!v)return null;if(v instanceof ArrayBuffer)return new Uint8Array(v);if(ArrayBuffer.isView(v))return new Uint8Array(v.buffer,v.byteOffset,v.byteLength);let e1;
    for(const f of[()=>v.arrayBuffer(),()=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsArrayBuffer(v)}),()=>new Response(v).arrayBuffer(),async()=>{const A=[];for(let i=0;i<v.size;i+=1<<20)A.push(new Uint8Array(await v.slice(i,i+(1<<20)).arrayBuffer()));return new Blob(A).arrayBuffer()}])try{const b=await f();if(b&&b.byteLength===v.size)return new Uint8Array(b)}catch(e){e1=e1||e}throw e1||new Error('the file of this world cannot be read')},
  raw(id){return this.tx(['data'],'readonly',t=>t.objectStore('data').get(id))},
  /* asked for up to three times, each time on a new line: what cannot be found on one may be found on the next */
  async fetch(id){let e1;for(let k=0;k<3;k++){try{const v=await this.raw(id);return v==null?null:await this.bytes(v)}catch(e){e1=e;const d=this._db;this._db=null;if(d)await d.then(q=>q.close()).catch(()=>{});await new Promise(r=>setTimeout(r,150+k*300))}}throw e1},
  /* worlds still lying there as files are laid down again as bytes, one after another, while nothing else goes on */
  async renew(){if(this.renewing)return;this.renewing=1;let n=0;try{for(const id of await this.tx(['data'],'readonly',t=>t.objectStore('data').getAllKeys())||[]){if(this.busy)break;const v=await this.raw(id);if(!(v instanceof Blob))continue;let b;try{b=await this.bytes(v)}catch(e){continue}if(this.busy)break;
      /* only if it is still the same one */await this.tx(['data'],'readwrite',t=>{const S=t.objectStore('data'),q=S.get(id);q.onsuccess=()=>{const w=q.result;if(w instanceof Blob&&w.size===b.length)S.put(b,id)}});n++;await new Promise(r=>setTimeout(r,300))}}catch(e){console.warn('renew',e)}finally{this.renewing=0}return n},
  async list(){try{return(await this.tx(['worlds'],'readonly',t=>t.objectStore('worlds').getAll())||[]).sort((a,b)=>b.at-a.at)}catch(e){this.why=e;return null}},
  /* what lies on the shelf without a card, and the copies behind the saves */
  async spare(L){try{const K=await this.tx(['data'],'readonly',t=>t.objectStore('data').getAllKeys())||[],H=new Map((L||await this.list()||[]).map(m=>[m.id,m]));return K.filter(k=>!H.has(k)).map(k=>({id:k,of:/~$/.test(k)?H.get(k.slice(0,-1))||null:null}))}catch(e){return[]}},
  /* saves that could not be read: they are never written over by the game itself */
  hurt(id){let H=[];try{H=JSON.parse(localStorage.getItem('divinity.hurt')||'[]')}catch(e){}if(id&&!H.includes(id)){H.push(id);try{localStorage.setItem('divinity.hurt',JSON.stringify(H.slice(-12)))}catch(e){}}return H},
  mended(id){const H=this.hurt().filter(k=>k!==id);try{localStorage.setItem('divinity.hurt',JSON.stringify(H))}catch(e){}},
  cur:null,
  /* the great moments, kept with the card of the world: they can be read without opening it */
  tale(){const ev=Chronicle.list.filter(e=>e.imp>=3).slice(-90).reverse().map(e=>[Folk.year(e.at),e.k,e.text]);return{ev,pop:Census.col(Census.world,CENSUS_WORLD,'pop').filter((r,i,L)=>i%Math.ceil(L.length/80)===0||i===L.length-1)}},
  /* is this a whole world? Looked at before anything of the present one is touched */
  check(S){if(!S||typeof S!=='object'||S.game!=='divinity')throw new Error('This is not a Divinity world.');if(S.v>SAVE_V)throw new Error('This world was saved by a newer version of the game.');if(!S.sim||!Array.isArray(S.sim.T)||!Array.isArray(S.sim.SH)||!S.cfg||!S.w||!S.env||!S.trees)throw new Error('This save is damaged: a part of it is missing.');this.mend(S);const n=S.cfg.size*S.cfg.size;for(const k of['H','M','T','Vo'])if(Codec.un64(S.w[k]).length!==n*4)throw new Error('This save is damaged: its land is incomplete.');for(const e of S.sim.T)if(!Array.isArray(e))throw new Error('This save is damaged: its peoples are incomplete.');return S},
  async save(name,id){if(!W||!Folk.cells||this.busy||typeof Menu!=='undefined'&&Menu.on&&!Menu.play)return null;this.busy=true;try{Lean.rest(true);const t0=performance.now(),o=this.pack(),blob=await this.squeeze(o);const m={id:id||'w'+Date.now(),name:name||'World of '+cfg.seed,at:o.at,info:o.info,size:blob.size,thumb:this.thumb(),auto:/^auto/.test(id||'')?1:0,tale:this.tale(),v:SAVE_V};if(!m.auto)this.cur=m.id;
      const by=await this.bytes(blob);/* the save it replaces is kept until the next time, in case the new one is ever damaged */const prev=id&&!m.auto&&await this.fetch(id).catch(()=>null);
      const lay=()=>this.tx(['worlds','data'],'readwrite',t=>{t.objectStore('data').put(by,m.id);if(prev)t.objectStore('data').put(prev,m.id+'~');return t.objectStore('worlds').put(m)});
      try{await lay()}catch(e){/* no room: the copy behind it is given up before the save is */if(!prev||e.name!=='QuotaExceededError')throw e;await this.tx(['worlds','data'],'readwrite',t=>{t.objectStore('data').put(by,m.id);return t.objectStore('worlds').put(m)})}
      /* looked at again: a save is only a save when it can be read back */const back=await this.fetch(m.id);if(!back||back.length!==by.length||back[by.length>>1]!==by[by.length>>1])throw new Error('the browser did not keep it');this.mended(m.id);this.lost=0;
      try{if(!this.asked&&navigator.storage&&navigator.storage.persist){this.asked=1;navigator.storage.persist().catch(()=>{})}}catch(e){}
      m.ms=Math.round(performance.now()-t0);return m}finally{this.busy=false}},
  /* one lying copy, read and looked through */
  async read(id){const b=await this.fetch(id);if(!b)throw new Error('That world is no longer there.');return this.check(await this.open(new Blob([b])))},
  async load(id){const said=t=>setTimeout(()=>typeof SaveUI!=='undefined'&&SaveUI.note(t,1),600);let e1;for(const k of/~$/.test(id)?[id]:[id,id+'~']){try{await this.enter(null,()=>this.read(k))}catch(e){console.warn('load',k,e);e1=e1||e;if(k===id)this.hurt(id);continue}if(k===id)this.mended(id);else if(!/~$/.test(id))said('The last save was damaged. This is the one before it.');e1=null;break}if(e1)throw e1;
    this.cur=/^auto|~$/.test(id)||this.hurt().includes(id)?null:id;const M=(await this.list()||[]).find(m=>m.id===id);if(M&&typeof SaveUI!=='undefined')SaveUI.name=M.auto?'':M.name},
  /* go on: the newest save, and if it cannot be opened the one before it, and so on */
  async last(){const L=await this.list()||[];let e1;for(const m of L){try{await this.load(m.id);if(e1)setTimeout(()=>typeof SaveUI!=='undefined'&&SaveUI.note('The newest save could not be opened. This is the one from '+(m.info&&m.info.when||m.name)+'. The other is kept.',1),900);return m}catch(e){e1=e1||e}}throw e1||new Error('That world is no longer there.')},
  /* a save as it lies there, given out as a file: it need not be opened for it */
  async give(id){const b=await this.fetch(id);if(!b)throw new Error('That world is no longer there.');return this.hand(new Blob([JSON.stringify({game:'divinity',v:SAVE_V,packed:Codec.b64(b)})]),'divinity_'+String(id).replace(/[^\w-]/g,'')+'.json')},
  async remove(id){await this.tx(['worlds','data'],'readwrite',t=>{t.objectStore('worlds').delete(id);t.objectStore('data').delete(id);t.objectStore('data').delete(id+'~')})},
  async enter(blob,ready){/* ready: the world itself, or what fetches it */const l=$('#load'),sp=speed;l.style.display='flex';const old=l.textContent;l.textContent='Returning to the world';speed=0;/* what is not needed is let go before the world comes in */Lean.rest(true);await new Promise(r=>setTimeout(r,60));try{let o=typeof ready==='function'?await ready():ready||this.check(await this.open(blob));this.torn=1;this.unpack(o);this.torn=0;o=null;if(LEAN)for(let i=0;i<4;i++){await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));if(!Lean.q.length&&!Lean.run)break;await Lean.settle(5000)}}finally{l.textContent=old;l.style.display='none';speed=Math.min(sp||1,5);spd()}},
  /* a world as a file: the packed world in a small JSON envelope (plain .json, so that every system lets it be kept) */
  async envelope(){const b=new Uint8Array(await(await this.squeeze(this.pack())).arrayBuffer());return new Blob([JSON.stringify({game:'divinity',v:SAVE_V,packed:Codec.b64(b)})])},
  async file(){const b=await this.envelope(),name='divinity_'+(String(cfg.seed).replace(/[^\w-]/g,'')||'world')+'_year'+Folk.year()+'.json';return this.hand(b,name)},
  async hand(b,name){
    /* the game as an app on a phone: the sheet of the phone itself (keep in Files, send) */if(!(window.claude&&claude.use)&&LEAN&&navigator.canShare)try{const f=new File([b],name,{type:'application/json'});if(navigator.canShare({files:[f]})){await navigator.share({files:[f]});return name}}catch(e){if(e&&e.name==='AbortError')return''}
    /* inside claude.ai files are handed over by the host; elsewhere it is an ordinary download */
    if(window.claude&&claude.use){const D=await claude.use('downloads');if(!D)throw new Error('files cannot be saved in this view');try{await D.save({filename:name,data:b})}catch(e){if(e&&e.code==='declined')return'';throw new Error(e&&e.code==='host_unavailable'?'this app cannot save files; open the game in a browser':e&&e.message||'the file was not saved')}return name}
    const a=el('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2e4);return name},
  /* every five minutes of play the world is put away by itself, when nothing hurried is going on */
  tick(dt){if(!speed||document.hidden)return;if(typeof Menu!=='undefined'&&Menu.on)return;this.autoAt+=dt;const every=typeof Settings!=='undefined'?Settings.v.autosave*60:300;if(!every||this.autoAt<every||this.busy||Folk.list.length<1&&Eco.list.length<1)return;this.autoAt=0;if(laws.autosave===0)return;const go=()=>this.list().then(L=>{const n=typeof Settings!=='undefined'?+Settings.v.slots||1:1,H=this.hurt(),ids=Array.from({length:n+H.length},(_,i)=>i?'auto'+(i+1):'auto').filter(k=>!H.includes(k)).slice(0,n),at=id=>{const m=(L||[]).find(q=>q.id===id);return m?m.at:0};ids.sort((a,b)=>at(a)-at(b));return this.save((typeof Cosmos!=='undefined'?Cosmos.name:'World')+', by itself',ids[0])}).then(m=>{if(m&&typeof SaveUI!=='undefined')SaveUI.note('World saved')}).catch(e=>{/* never in silence */console.warn('autosave',e);this.lost=(this.lost||0)+1;if(typeof SaveUI!=='undefined')SaveUI.note(e&&e.name==='QuotaExceededError'?'There is no room left in this browser. Delete an old world or save to a file.':'This browser did not keep the world. Use "Save to a file" so that it is not lost.',1)});typeof requestIdleCallback!=='undefined'?requestIdleCallback(go,{timeout:4000}):setTimeout(go,50)},
};
DV.on('frame',dt=>SaveGame.tick(dt));
/* back from the background: the old line may be dead */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!SaveGame.busy&&SaveGame._db){const d=SaveGame._db;SaveGame._db=null;d.then(q=>q.close()).catch(()=>{})}});

;
