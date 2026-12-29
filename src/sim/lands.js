/* ---- src/sim/lands.js ---- */
'use strict';
/* ===== Phase 9.4: the shape of the world, and who knows it =====
   The land has ranges, woods, deserts, marshes, lakes, rivers, islands and coasts; the strategic places (strategic.js) are passes, fords,
   valleys, bays, oases and river mouths. They are read off the land as it is, on the blocks peoples know the world by (geoknow.js), and
   nothing is invented: Lands.list is one list for the whole world. Which of them a people knows is its own:
     t.lnd   {feature: {n name in its own tongue, at, by, q share known 0..1, m mapped}}
   A small place is discovered when someone stands there; a large one when enough of it has been seen; it is mapped when most of it has been
   walked. The first to discover it names it for the history of the world (f.first).
   What a discovery does (gain): the pass and the ford open a shorter road to traders, who before went round land nobody knew (Routes);
   the valley, the oasis and the river mouth are remembered when a daughter village looks for a place; the harbour lets ships put in and
   sail further; ore hills call for a claim; all of it is learning (Tech) and a name for those who found it. */
const LAND_KINDS={
  range:{name:'Mountains',of:n=>'the '+n+' Mountains',feat:'mountain',what:'a range of mountains',col:'#8d7f70',big:1},
  forest:{name:'Forest',of:n=>'the '+n+' Forest',feat:'forest',what:'a great forest',col:'#4c7a46',big:1},
  desert:{name:'Desert',of:n=>'the '+n+' Desert',feat:'stone',what:'a wide desert',col:'#d8b46a',big:1},
  marsh:{name:'Marsh',of:n=>'the '+n+' Marsh',feat:'water',what:'a marshland',col:'#5f8a78',big:1},
  lake:{name:'Lake',of:n=>'Lake '+n,feat:'lake',what:'a lake',col:'#5fa0cc',big:1},
  river:{name:'River',of:n=>'the River '+n,feat:'river',what:'a river',col:'#5b98d0',big:1},
  coast:{name:'Coast',of:n=>'the '+n+' Coast',feat:'sea',what:'a stretch of coast',col:'#7fb7c9',big:1},
  isle:{name:'Island',of:n=>'the Isle of '+n,feat:'sea',what:'an island',col:'#a9cf8f',big:1},
  fire:{name:'Fire mountain',of:n=>'Mount '+n,feat:'mountain',what:'a mountain of fire',col:'#d06a4a'},
  lode:{name:'Ore hills',of:n=>'the '+n+' Hills',feat:'hill',what:'hills full of ore',col:'#c79a5a'},
  pass:{name:'Pass',of:n=>n+' Pass',feat:'mountain',what:'a pass through the mountains',col:'#d9a35c',s:1},
  narrows:{name:'Narrows',of:n=>'the '+n+' Narrows',feat:'mountain',what:'a narrow way between the heights and the water',col:'#d98a5c',s:1},
  isthmus:{name:'Neck',of:n=>'the '+n+' Neck',feat:'sea',what:'a neck of land between two countries',col:'#e2d06a',s:1},
  strait:{name:'Strait',of:n=>'the '+n+' Strait',feat:'sea',what:'a strait between two seas',col:'#6fd0e6',s:1},
  valley:{name:'Valley',of:n=>n+' Valley',feat:'river',what:'a valley closed in by mountains',col:'#8fd06a',s:1},
  bay:{name:'Harbour',of:n=>n+' Bay',feat:'sea',what:'a harbour made by nature',col:'#a9c8f0',s:1},
  ford:{name:'Ford',of:n=>n+' Ford',feat:'river',what:'a ford over a deep river',col:'#9fd8d0',s:1},
  hill:{name:'Heights',of:n=>n+' Heights',feat:'hill',what:'heights that look over the whole land',col:'#e8c98a',s:1},
  oasis:{name:'Oasis',of:n=>n+' Oasis',feat:'lake',what:'a green place in the desert',col:'#7fe0a0',s:1},
  mouth:{name:'River mouth',of:n=>n+' Mouth',feat:'river',what:'the mouth of a river',col:'#8fc6e8',s:1},
};
const Lands={
  off:0,list:[],nid:1,at:-1e9,acc:0,k:0,sg:'',
  reset(){this.list=[];this.nid=1;this.at=-1e9;this.acc=0;this.k=0;this.sg='';this.M=null},
  get(id){if(!this.M||this.M.n!==this.list.length||this.M.L!==this.list)this.M={n:this.list.length,L:this.list,m:new Map(this.list.map(f=>[f.id,f]))};return this.M.m.get(+id)},
  /* ---------- reading the land ---------- */
  scan(){if(!W||!Eco.Ac||!Env.hk)return;const F=Exped.facts(),m=F.m,B=Explore.B,n=m*m,out=[],seen=new Uint8Array(n),add=(k,C,o)=>{let x=0,y=0;for(const i of C){x+=i%m+.5;y+=(i/m|0)+.5}x=x/C.length*B;y=y/C.length*B;/* the point of it that lies in it */let b=C[0],d=1e9;for(const i of C){const q=((i%m+.5)*B-x)**2+(((i/m|0)+.5)*B-y)**2;if(q<d){d=q;b=i}}out.push(Object.assign({k,x:+((b%m+.5)*B).toFixed(1),y:+(((b/m|0)+.5)*B).toFixed(1),n:C.length,C},o||{}))};
    const grow=(f,min,k,max)=>{seen.fill(0);const G=[];for(let s=0;s<n;s++){if(seen[s]||!f(s))continue;const C=[s];seen[s]=1;for(let h=0;h<C.length;h++){const i=C[h],x=i%m;for(const j of[x?i-1:-1,x<m-1?i+1:-1,i-m,i+m])if(j>=0&&j<n&&!seen[j]&&f(j)){seen[j]=1;C.push(j)}}if(C.length>=min)G.push(C)}G.sort((a,b)=>b.length-a.length);
      /* a forest over half the world is not one forest: large ones are cut into countries */
      const R=[];for(const C of G){if(C.length<=70){R.push(C);continue}const P={};for(const i of C){const q=((i%m)/9|0)+','+((i/m|0)/9|0);(P[q]||(P[q]=[])).push(i)}for(const q in P)if(P[q].length>=min)R.push(P[q])}R.sort((a,b)=>b.length-a.length).slice(0,max).forEach(C=>add(k,C))};
    const H=k=>HAB.indexOf(k),fo=H('forest'),ta=H('taiga'),de=H('desert'),we=H('wetland');grow(i=>F.rock[i]>.42&&F.sea[i]<.6,4,'range',14);grow(i=>(F.hab[i]===fo||F.hab[i]===ta)&&F.rock[i]<.5&&F.sea[i]<.5,8,'forest',14);grow(i=>F.hab[i]===de&&F.sea[i]<.5,8,'desert',8);grow(i=>F.hab[i]===we&&F.sea[i]<.6,3,'marsh',8);
    /* waters and lands of the navigators' grid (2 x 2 cells) */
    const G=Sea.grid(),q=G.n,rim=new Set(),bl={},ll={};for(let g=0;g<q*q;g++){const x=g%q,y=g/q|0,b=(y*2/B|0)*m+(x*2/B|0),w=G.nav[g],T=w?bl:ll,id=G.body[g];if(w&&(!x||!y||x===q-1||y===q-1))rim.add(id);(T[id]||(T[id]=new Set())).add(b)}
    for(const id in bl)if(!rim.has(+id)&&G.size[id]>=10&&G.size[id]<q*q*.06)add('lake',[...bl[id]]);
    const big=Object.keys(ll).sort((a,b)=>G.lsize[b]-G.lsize[a]);for(const id of big.slice(0,40)){const z=G.lsize[id];if(z<24)continue;if(z<Math.max(420,q*q*.012)){if(out.filter(f=>f.k==='isle').length<22)add('isle',[...ll[id]],{l:+id})}
      else{/* the coasts of a great land, by the quarter of the sky they look to */const L=[...ll[id]].filter(i=>F.sea[i]>.12&&F.sea[i]<.93);if(L.length<8)continue;let cx=0,cy=0;for(const i of ll[id]){cx+=i%m;cy+=i/m|0}cx/=ll[id].size;cy/=ll[id].size;const S={};for(const i of L){const a=Math.floor((Math.atan2((i/m|0)-cy,i%m-cx)/6.2832+1)*8)%8;(S[a]||(S[a]=[])).push(i)}for(const a in S)if(S[a].length>=5)add('coast',S[a],{l:+id})}}
    /* rivers, from the spring to where they end */
    const RV=[];for(const c of Hydro.chains){let l=0,w=0;for(let k=1;k<c.length;k++)l+=Math.hypot(c[k].x-c[k-1].x,c[k].y-c[k-1].y);for(const p of c)if(p.w>w)w=p.w;if(l>22&&w>.8)RV.push([l*(.6+w),c])}RV.sort((a,b)=>b[0]-a[0]);for(const[,c]of RV.slice(0,26)){const C=new Set();for(const p of c)if(p.x>=0&&p.y>=0&&p.x<W.N&&p.y<W.N)C.add((p.y/B|0)*m+(p.x/B|0));if(C.size>=3)add('river',[...C])}
    for(const v of W.vol||[])add('fire',[GeoKnow.i(cl(v[0],0,W.N-1),cl(v[1],0,W.N-1))]);
    {const V=Geology.list.filter(o=>o.full>0&&o.k!=='salt'),D=new Set();for(const o of V){if(D.has(o))continue;const N=V.filter(q=>!D.has(q)&&Math.hypot(q.x-o.x,q.y-o.y)<15);if(N.length<3)continue;N.forEach(q=>D.add(q));add('lode',[...new Set(N.map(q=>GeoKnow.i(q.x,q.y)))],{v:N.map(q=>q.id)});if(out.filter(f=>f.k==='lode').length>=9)break}}
    for(const s of Strategic.list)if(!s.made&&LAND_KINDS[s.k])add(s.k,[GeoKnow.i(cl(s.x,0,W.N-1),cl(s.y,0,W.N-1))],{s:s.id,x:+s.x.toFixed(1),y:+s.y.toFixed(1)});
    /* what was there before keeps its number, its names and its history */
    const old=this.list,used=new Set();for(const f of out){let b=null,bd=f.s?8:1e9;for(const o of old){if(o.k!==f.k||used.has(o.id))continue;const d=Math.hypot(o.x-f.x,o.y-f.y);if(f.s&&o.s===f.s){b=o;break}if(d<bd&&d<8+Math.sqrt(f.n)*5&&(f.n<4||o.n<f.n*2.2&&o.n>f.n*.45)){bd=d;b=o}}if(b){used.add(b.id);f.id=b.id;if(b.first)f.first=b.first}else f.id=0}
    for(const f of out)if(!f.id)f.id=this.nid++;this.list=out;this.at=W.time;this.sg=this.sig();this.M=null},
  sig(){return Strategic.list.length+'.'+(W.vol||[]).length+'.'+Explore.m()+'.'+(Strategic.at|0)},
  /* ---------- what a people knows of it ---------- */
  of(t){if(!t.lnd||typeof t.lnd!=='object'||Array.isArray(t.lnd))t.lnd=undefined;return t.lnd},
  title(f,n){return LAND_KINDS[f.k].of(Tongue.bare(n||(f.first&&f.first.n)||'nameless'))},
  call(t,f){const d=t.lnd&&t.lnd[f.id];return this.title(f,d&&d.n)},
  known(t,k){const L=[];for(const id in t.lnd||{}){const f=this.get(id);if(f&&(!k||f.k===k))L.push(f)}return L},
  check(t,by,e){const G=GeoKnow.of(t),quiet=!this.of(t),D=t.lnd||(t.lnd={}),got=[];if(quiet)by=null;
    for(const f of this.list){const d=D[f.id];if(d&&d.m&&f.C.length<3)continue;let a=0,b=0,c=0;for(const i of f.C){const l=G[i]&7;if(l>=2)a++;if(l>=3)b++;if(l>=4)c++}const n=f.C.length,q=a/n,K=LAND_KINDS[f.k];if(!d){if(!(K.big?(a>=2||n<2&&a)&&(q>=.3||a>=9)&&(b||f.k==='isle'||f.k==='coast'||f.k==='range'||f.k==='lake'):K.s&&f.k!=='bay'&&f.k!=='strait'&&f.k!=='hill'?b:a))continue;this.found(t,f,by,e,quiet,q);got.push(f)}else d.q=+q.toFixed(2);const z=D[f.id];if(!z.m&&(b/n>=.62||c/n>=.35)){z.m=1;if(d&&K.big&&!quiet)this.mapped(t,f,by,e)}}
    t.lndS=t.seen;return got},
  found(t,f,by,e,quiet,q){const s=f.s&&Strategic.get(f.s),D=t.lnd,P=t.parent&&Folk.tribes.get(t.parent),in_=P&&P.lnd&&P.lnd[f.id],n=in_?in_.n:s&&s.name&&s.by===t.id?s.name:this.word(t,f);D[f.id]={n,at:W.time,by:by?by.name:'',q:+q.toFixed(2)};
    const first=!f.first;if(first)f.first={t:t.id,tn:t.name,by:by?by.name:'',at:W.time,n};if(quiet||W.time-t.founded<YEAR*1.5)return;this.gain(t,f,by,e,first)},
  /* a name in their own tongue: after what it is, or what one met there */
  word(t,f){const A={range:['mountain','stone','snow','sky','bear','wolf','cold','storm'],forest:['forest','tree','deer','bird','wolf','boar','green'],desert:['stone','sun','gold','bone','warm','death'],marsh:['water','rain','bird','fish','night'],lake:['lake','water','moon','fish','sky'],river:['river','water','swift','swift','deer','snow'],coast:['sea','bird','sun','stone','dawn','storm'],isle:['sea','bird','star','dawn','tree'],lode:['hill','stone','fire','red']}[f.k]||[LAND_KINDS[f.k].feat];return Folk.placeName(t,A[Math.floor(Math.random()*A.length)])},
  gain(t,f,by,e,first){const K=LAND_KINDS[f.k],nm=this.call(t,f),who=by?by.name:'People of '+t.camp.name,dir=Exped.dir(f.x-t.camp.x,f.y-t.camp.y);if(t.prog&&t.inq)t.prog[t.inq]=(t.prog[t.inq]||0)+(first?5:2);if(by)Psyche.fame(by,first?.09:.04,'finding '+nm);if(e)Exped.find(e,'land',f.id,K.what+' in the '+dir+', which they named '+nm,f.x,f.y);
    let more='';if(f.k==='pass'||f.k==='ford'||f.k==='narrows'||f.k==='isthmus'){let c=0;if(typeof Routes!=='undefined')for(const r of Routes.of(t))if(!r.sea){r.hk='';r.pt=-1e9;c++}t.ways9=(t.ways9||0)+1;more=c?' Traders may have a shorter road now.':' Whoever holds it holds the road.'}
    else if(f.k==='valley'||f.k==='oasis'||f.k==='mouth'){const s=Folk.ok(f.x,f.y)?Folk.siteScore(f.x,f.y,t):-9;if(s>.6&&Math.hypot(f.x-t.camp.x,f.y-t.camp.y)>18&&!(t.prospect&&t.prospect.s>s)){t.prospect={x:f.x,y:f.y,s:+s.toFixed(2),at:W.time,by:who,f:f.id};more=' There is water and good soil: people could live there.'}}
    else if(f.k==='bay'){t.expT=Math.min(t.expT==null?W.time:t.expT,W.time-YEAR*1.2);more=t.knows.boats?' Ships can lie there in any weather.':''}
    else if(f.k==='lode'){for(const id of f.v||[]){const o=Geology.get(id);if(o&&!o.found[t.id]&&t.knows.smelting&&Math.random()<.5)o.found[t.id]=W.time}more=' The stones there are heavy and coloured.'}
    const text=(e?who+' of the '+t.name:who)+' found '+K.what+' in the '+dir+' and named it '+nm+'.'+more;Exped.chron(t,'found',e,text,{f:f.id,first:first?1:0,x:f.x,y:f.y});
    if(first||e&&!K.big)Folk.event(t,text,'exploration');if(first&&/^(isle|pass|fire|range|desert|oasis)$/.test(f.k))History.add(t,'The '+t.name+' were the first to see '+nm+(K.big?', '+K.what:'')+'.','exploration');DV.emit('landFound',t,f,by,first)},
  mapped(t,f,by,e){if(W.time-t.founded<YEAR*1.5)return;const nm=this.call(t,f),one=!f.mp;f.mp=f.mp||{t:t.id,at:W.time};const s=nm.charAt(0).toUpperCase()+nm.slice(1)+(LAND_KINDS[f.k].name==='Mountains'?' were':' was')+' mapped by '+(by?by.name+' of the '+t.name:'the '+t.name)+'.';Exped.chron(t,'mapped',e,s,{f:f.id,x:f.x,y:f.y});if(one||f.n>14)Folk.event(t,s,'exploration')},
  /* ---------- time ---------- */
  tick(){if(!this.list.length||this.sg!==this.sig()||W.time-this.at>YEAR*6)this.scan();const T=[...Folk.tribes.values()],n=T.length;if(!n)return;const c=Math.max(1,Math.ceil(n/4));for(let q=0;q<c;q++){const t=T[this.k++%n];if(t.lnd&&t.lndS===t.seen&&(this.k/n|0)%4)continue;this.check(t)}},
  mend(){if(!Array.isArray(this.list))this.list=[];this.list=this.list.filter(f=>f&&LAND_KINDS[f.k]&&Number.isFinite(f.x+f.y+f.id));this.nid=Math.max(+this.nid||1,1,...this.list.map(f=>f.id+1));this.M=null;this.scan();for(const t of Folk.tribes.values()){const D=this.of(t);if(!D)continue;for(const id in D)if(!D[id]||typeof D[id]!=='object'||typeof D[id].n!=='string'||!this.get(id)&&W.time-this.at<1&&!Number.isFinite(+id))delete D[id]}},
};
SAVE_MODS.Lands=[()=>Lands,'off acc k M'];
/* the cells of the features are read off the land again after loading: they need not lie in the save */
{const P=SaveGame.pack;SaveGame.pack=function(){const L=Lands.list;Lands.list=L.map(f=>{const o=Object.assign({},f);delete o.C;return o});try{return P.apply(this,arguments)}finally{Lands.list=L}};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),m=()=>{try{Lands.mend()}catch(e){console.warn('Lands.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}
 /* expeditions come home: what they saw is looked through at once, with their names on it */
 const H=Exped.home;Exped.home=function(p,t,e){if(!Lands.off&&!t.lnd&&Lands.list.length)Lands.check(t);const G0=e.tell,r=H.apply(this,arguments);return r};
 const M=GeoKnow.places;GeoKnow.places=function(t){const r=M.apply(this,arguments);return r};
 /* a trader does not lead a caravan through land nobody at home knows, if there is another way */
 const R=Routes.plan;Routes.plan=function(r,a,b,X){if(GeoKnow.off||Lands.off||r.sea)return R.apply(this,arguments);const C=Way.cost,L=Way.clear,K=Way.cache,A=GeoKnow.of(a),Q=GeoKnow.of(b),N=W.N,m=Explore.m(),B=Explore.B,un=i=>{const k=((i/N|0)/B|0)*m+((i%N)/B|0);return(A[k]&7)<2&&(Q[k]&7)<2};try{Way.cache=new Map();Way.cost=function(i){const c=C.call(this,i);return c&&un(i)?c+1.6:c};Way.clear=function(x0,y0,x1,y1){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/3);for(let k=1;k<n;k++)if(un(((y0+(y1-y0)*k/n)|0)*N+((x0+(x1-x0)*k/n)|0)))return false;return L.call(this,x0,y0,x1,y1)};return R.apply(this,arguments)}finally{Way.cost=C;Way.clear=L;Way.cache=K}}}
DV.on('worldReset',()=>Lands.reset());
DV.on('tribeFounded',t=>{if(Lands.off)return;const P=t.parent&&Folk.tribes.get(t.parent);if(P&&P.lnd){t.lnd=JSON.parse(JSON.stringify(P.lnd));t.lndS=t.seen}});
DV.on('simStep',sd=>{if(Lands.off||!W||!Folk.tribes||!Env.G||!Eco.Ac)return;Lands.acc+=sd;if(Lands.acc>=DAY/2){Lands.acc=0;Lands.tick()}});

;
