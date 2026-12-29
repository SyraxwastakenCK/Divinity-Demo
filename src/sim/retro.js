/* ---- src/sim/retro.js ---- */
'use strict';
/* ===== Looking back (Phase 10.10) =====
   Two ways to read what is on record. Neither writes anything into the world: this file has no tick, and nothing in the simulation asks it.
     at(y)     how the world stood in year y, put together from the yearly map (atlas.js), the register of places (sites.js), the annals (annals.js),
               the roads (routes.js, sites.js), the journeys (expedition.js), the lands (lands.js), the books of faiths and ways (legacy.js) and of realms
               (lifecycle.js). Where a year has no map of its own the last one before it is used, and state.gap says how old it is.
     find(o)   the files of the historian by time, people, region, kind, person, war, house, faith, ways of life, weight and word
   One thing is added to the yearly map from now on: each people's faith, ways and lord of that year, so that it need not be guessed later. In older
   maps they come from the books where those know it; else they are unknown, and are shown so. */
const RETRO_DIR=['the north','the north-east','the east','the south-east','the south','the south-west','the west','the north-west','the middle of the world'];
const Retro={
  C:new Map(),mv:null,mk:'',
  reset(){this.C=new Map();this.mv=null;this.mk=''},
  /* ---------- the world of a year ---------- */
  snap(y){const S=Atlas.S;let a=0,b=S.length-1;if(b<0)return null;while(a<b){const m=(a+b+1)>>1;S[m].y<=y?a=m:b=m-1}return S[a]},
  first(){return Atlas.S.length?Atlas.S[0].y:Folk.year()},
  /* who followed what, lived how, stood under whom */
  faith(i,y,s){const c=s&&s.c.find(c=>c[0]===i);if(c&&c.length>5)return c[5]||0;const b=y*YEAR;let r=null,at=-1;for(const f of Object.values(Legacy.F))for(const l of f.L)if((l[1]==='born'||l[1]==='split'||l[1]==='gain')&&l[2]===i&&l[0]<=b&&l[0]>at){at=l[0];r=f.id}return r},
  ways(i,y,s){const c=s&&s.c.find(c=>c[0]===i);if(c&&c.length>5)return c[6]||0;const t=Historian.any(i);return t&&t.cul&&(t.culAt||0)<=y*YEAR?t.cul:null},
  lord(i,y,s){const c=s&&s.c.find(c=>c[0]===i);if(c&&c.length>5)return c[7]||0;const b=y*YEAR;for(const r of Courses.R)for(const m of r.M)if(m[0]===i&&m[1]<b&&(!m[2]||m[2]>=b-YEAR))return r.lord;return 0},
  /* where each people went, read from the homes it had */
  moves(){const k=Sites.L.length+':'+Math.floor(W.time/DAY)+':'+Folk.tribes.size;if(this.mv&&this.mk===k)return this.mv;const T=new Map(),L=[];for(const s of Sites.L)for(const h of s.H){let a=T.get(h[0]);if(!a)T.set(h[0],a=[]);a.push([h[3],h[4]||1e15,s])}for(const[i,A]of T){A.sort((a,b)=>a[0]-b[0]);for(let j=1;j<A.length;j++)if(A[j][2]!==A[j-1][2])L.push({t:i,at:A[j][0],a:A[j-1][2],b:A[j][2],k:'move'});const t=Historian.any(i),P=t&&t.parent&&T.get(t.parent);if(P){const q=P.filter(p=>p[0]<=A[0][0]).pop();if(q&&q[2]!==A[0][2])L.push({t:i,at:A[0][0],a:q[2],b:A[0][2],k:'split'})}}L.sort((a,b)=>a.at-b.at);this.mk=k;return this.mv=L},
  at(y){const s=this.snap(y);if(!s)return null;const key=y+'/'+Folk.year()+'/'+Atlas.S.length,c=this.C.get(key);if(c)return c;const a=(y-1)*YEAR,b=y*YEAR,N=W.N,o={y,s,gap:y-s.y,p:s.p,P:new Map()};
    for(const q of s.c)o.P.set(q[0],{id:q[0],x:q[1]*N,y:q[2]*N,n:q[3],home:q[4],name:(Atlas.T[q[0]]||['a lost people'])[0],col:(Atlas.T[q[0]]||[0,'#8a7a62'])[1],faith:this.faith(q[0],y,s),ways:this.ways(q[0],y,s),lord:this.lord(q[0],y,s)});
    o.sites=[];o.made=[];o.left=[];for(const q of Sites.L){let h=null;for(const x of q.H)if(x[3]<b&&(!x[4]||x[4]>=a))h=x;if(h)o.sites.push({s:q,h,nw:h[3]>=a,end:h[4]&&h[4]<b?h[4]:0});if(q.H.some(x=>x[3]>=a&&x[3]<b))o.made.push(q);if(q.end>=a&&q.end<b)o.left.push(q)}
    o.wars=Annals.wars.filter(w=>w.at<b&&(!w.end||w.end>=a)&&(w.at>=a-YEAR*60||w.end)).map(w=>({w,A:o.P.get(w.a),B:o.P.get(w.b)}));o.fights=Annals.fights.filter(f=>f.at>=a&&f.at<b);
    o.roads=[];for(const r of Routes.L)if(r.at<b&&r.P&&r.P.length>=4)o.roads.push({P:r.P,sea:r.sea,lv:r.lv||1,a:r.a,b:r.b});for(const r of Sites.R)if(r.from<b&&r.to>=a)o.roads.push({P:r.P,sea:r.sea,lv:r.top||1,a:r.a,b:r.b});
    o.moves=this.moves().filter(m=>m.at>=a&&m.at<b);o.trips=(Exped.past||[]).concat(Exped.list||[]).filter(e=>e.t0<b&&(e.end||1e15)>=a&&(e.rt&&e.rt.length>1||e.wk&&e.wk.length>1));o.lands=Lands.list.filter(f=>f.first&&f.first.at<b).map(f=>({f,nw:f.first.at>=a}));
    if(this.C.size>=24)this.C.delete(this.C.keys().next().value);this.C.set(key,o);return o},
  events(y,n){return Historian.list({from:(y-1)*YEAR,to:y*YEAR-1e-6,n:400}).sort((a,b)=>b.h.w-a.h.w).slice(0,n||8)},
  /* ---------- finding ---------- */
  part(x,y){const N=W.N,dx=x-N/2,dy=y-N/2;if(Math.hypot(dx,dy)<N*.17)return 8;const a=Math.atan2(dx+dy,dx-dy);return[2,3,4,5,6,7,0,1][(Math.round(a/(Math.PI/4))+8)%8]},
  place(e){if(e.x!=null)return[e.x,e.y];const s=this.snap(Folk.year(e.at)),c=s&&s.c.find(c=>e.t.includes(c[0]));return c?[c[1]*W.N,c[2]*W.N]:null},
  inland(f,x,y){const B=Explore.B,m=Explore.m(),a=x/B|0,b=y/B|0;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)if(f.C&&f.C.includes((b+v)*m+a+u))return true;return Math.hypot(x-f.x,y-f.y)<B*1.6},
  warOf(id){const w=Annals.war(id),S=new Set(),e=Historian.by('war:'+id);if(e){S.add(e.id);for(const i of e.a.concat(e.b)){const x=Historian.get(i);if(x)S.add(x.id)}for(const x of Historian.chain(e,24))S.add(Historian.get(x.id).id)}if(w)for(const f of Annals.ofWar(w)){const x=Historian.by('fight:'+f.id);if(x)S.add(x.id)}return S},
  find(o){o=o||{};let L=Historian.list({from:o.from?(o.from-1)*YEAR:0,to:o.to?o.to*YEAR-1e-6:0,g:o.g,t:o.t?+o.t:0,min:o.min,q:o.q,n:1e9});
    if(o.reg){const[k,v]=String(o.reg).split(':'),f=k==='l'&&Lands.list.find(f=>f.id===+v);L=L.filter(e=>{const p=this.place(e);return p&&(k==='l'?f&&this.inland(f,p[0],p[1]):this.part(p[0],p[1])===+v)})}
    if(o.fig){const i=+o.fig,f=Figures.L.get(i),D=new Set(f?f.D.map(d=>{const e=d.e&&Historian.get(d.e);return e?e.id:0}):[]);L=L.filter(e=>e.p.includes(i)||D.has(e.id))}
    if(o.war){const S=this.warOf(+o.war);L=L.filter(e=>S.has(e.id))}
    if(o.house){const h=Figures.H.find(h=>h.id===+o.house),R=new Set(h?h.R.map(r=>r[0]):[]);L=h?L.filter(e=>e.p.some(i=>R.has(i))||e.t.includes(h.t)&&e.at>=h.at-DAY&&e.at<=(h.to||W.time)+DAY&&(HIST_TYPES[e.h.ty].g==='rule'||e.h.w>=36)):[]}
    if(o.rid){const f=Legacy.F[o.rid]||Faith.R.get(+o.rid),nm=f&&f.name;L=L.filter(e=>nm&&e.text.includes(nm)||/^(faith|works)$/.test(HIST_TYPES[e.h.ty].g)&&e.h.P.some(q=>{const y=Folk.year(e.at);return this.faith(q[0],y,this.snap(y))===+o.rid}))}
    if(o.cul)L=L.filter(e=>{const y=Folk.year(e.at),s=this.snap(y);return e.h.P.some(q=>this.ways(q[0],y,s)===+o.cul)});
    if(o.sort==='w')L.sort((a,b)=>b.h.w-a.h.w);return o.n?L.slice(0,o.n):L},
};
DV.on('worldReset',()=>Retro.reset());
/* the yearly map keeps what else was true of each people that year */
{const S0=Atlas.snap;Atlas.snap=function(){const n=this.S.length?this.S[this.S.length-1].y:-1;const r=S0.apply(this,arguments),s=this.S[this.S.length-1];if(s&&s.y!==n)for(const c of s.c){const t=Folk.tribes.get(c[0]);if(t&&c.length===5)c.push(t.faith&&t.faith.rid||0,t.cul||0,t.overlord||0)}return r}}
