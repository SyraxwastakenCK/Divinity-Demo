/* ---- src/sim/geoknow.js ---- */
'use strict';
/* ===== Phase 9.1: what each people knows of the world =====
   Explore.map said of every block of six cells only whether a people has ever seen it. Here the same blocks (nothing of the land itself is
   stored a second time) also carry how well they are known, and when someone was last there:
     0 unknown    nobody has ever told of it
     1 rumoured   a guest, a trader or a newcomer spoke of it; nobody of this people has been there
     2 sighted    seen from afar, or from a map that a friend showed
     3 explored   walked by their own feet
     4 surveyed   measured and drawn by those who can (cartography.js)
     5 settled    people live there, as far as this people knows        } not stored: worked out from what it
     6 abandoned  people used to live there                             } believes about places (t.gst, t.gab)
   t.gk    Uint16Array: level in the lowest three bits, above them the year (+1) in which it was last seen
   t.gst   what it believes about the settlements of others: {id:{x,y,n,p(eople),at,r(umour)}}. It is as old as the last look: a village
           that has moved on or died is still on the map until someone goes there and finds the fires cold
   t.gab   places where people used to live [{x,y,n,o,at}]
   How it grows: the land round the camp, the roads of traders, soldiers and herders, ships, explorers (Explore.see); word of mouth where
   people meet (Explore.meet: trade, envoys, newcomers); maps shown by friends (embassies). Daughter peoples take a copy along.
   What it does: nobody settles gladly in land that nobody knows (Folk.siteScore); all of Phase 9 stands on it. */
const GEO_LV=['Unknown','Rumoured','Sighted','Explored','Surveyed','Settled','Abandoned'];
const GeoKnow={
  off:0,acc:0,k:0,
  reset(){this.acc=0;this.k=0},
  y(){return Math.max(1,Math.min(8191,Math.floor(W.time/YEAR)+1))},
  i(x,y){const B=Explore.B;return(y/B|0)*Explore.m()+(x/B|0)},
  xy(i){const m=Explore.m(),B=Explore.B;return[(i%m+.5)*B,((i/m|0)+.5)*B]},
  of(t){const M=Explore.of(t);let G=t.gk;if(G instanceof Uint16Array&&G.length===M.length)return G;
    G=t.gk=new Uint16Array(M.length);const y=this.y(),c=t.camp;for(let i=0;i<M.length;i++)if(M[i]){const[X,Y]=this.xy(i);G[i]=(Math.hypot(X-c.x,Y-c.y)<26?3:2)|y<<3}
    const S=this.S(t);for(const id in t.contact||{}){const o=Folk.tribes.get(+id);if(o&&o!==t&&!S[id])S[id]=this.note(o)}return G},
  S(t){if(!t.gst||typeof t.gst!=='object'||Array.isArray(t.gst))t.gst={};return t.gst},
  A(t){if(!Array.isArray(t.gab))t.gab=[];return t.gab},
  note(o,r){const e={x:+o.camp.x.toFixed(1),y:+o.camp.y.toFixed(1),n:o.camp.name,p:o.members.size,at:W.time};if(r)e.r=1;return e},
  lv(t,i){return this.of(t)[i]&7},
  at(t,x,y){if(x<0||y<0||x>=W.N||y>=W.N)return 0;return this.of(t)[this.i(x,y)]&7},
  /* how many years ago someone was there; Infinity: never */
  age(t,i){const v=this.of(t)[i]>>3;return v?this.y()-v:1/0},
  mark(t,i,l){const G=t.gk,v=G[i],a=v&7,y=l>=2||!(v>>3)?this.y():v>>3;G[i]=Math.max(a,l)|y<<3;if(l>=2&&!t.map[i]){t.map[i]=1;t.seen=(t.seen||0)+1}return l>a},
  look(t,x,y,r,lv){const G=t.gk,B=Explore.B,m=Explore.m(),R=Math.max(0,Math.ceil(r/B)),cx=x/B|0,cy=y/B|0,Y=this.y()<<3,hi=lv||3;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const a=cx+i,b=cy+j;if(a<0||b<0||a>=m||b>=m)continue;const d=Math.hypot(i,j)*B;if(d>r+B*.4)continue;const k=b*m+a,l=d<=r*.62?hi:2,o=G[k]&7;G[k]=(o>l?o:l)|Y}},
  /* ---------- by word of mouth ---------- */
  /* t hears from o about n blocks of land and about a people it has never met */
  hear(t,o,n){if(this.off||!t||!o||t===o)return 0;const G=this.of(t),H=this.of(o),m=Explore.m();let c=0;for(let q=0;q<24&&c<n;q++){const s=Math.floor(Math.random()*H.length);if((H[s]&7)<3||(G[s]&7))continue;/* they tell of one region, not of dots all over the world */
      const L=[s],S=new Set(L);while(L.length&&c<n){const i=L.shift();if((H[i]&7)>=2&&!(G[i]&7)){this.mark(t,i,1);c++}const x=i%m;for(const j of[x?i-1:-1,x<m-1?i+1:-1,i-m,i+m])if(j>=0&&j<H.length&&!S.has(j)&&(H[j]&7)>=2&&S.size<n*4){S.add(j);L.push(j)}}}
    const A=this.S(t),B=this.S(o),K=Object.keys(B).filter(id=>+id!==t.id&&Folk.tribes.has(+id)&&(!A[id]||A[id].at<B[id].at-YEAR));if(K.length){const id=K[Math.floor(Math.random()*K.length)],e=B[id],was=A[id];A[id]={x:e.x,y:e.y,n:e.n,p:e.p,at:e.at,r:was&&!was.r?undefined:1};if(A[id].r===undefined)delete A[id].r;else{const i=this.i(e.x,e.y);if(!(G[i]&7))this.mark(t,i,1);if(!was)this.word(t,o,Folk.tribes.get(+id))}}
    t.gkh=(t.gkh||0)+c;return c},
  word(t,o,q){if(!q||Explore.met(t,q)||W.time-(t.gkW||-1e9)<YEAR*.7)return;t.gkW=W.time;Folk.event(t,'Those who came from the '+o.name+' told of a people called the '+q.name+', whom nobody at '+t.camp.name+' has ever seen.','exploration')},
  /* ---------- the settlements of others, as they were when last seen ---------- */
  places(t){const G=this.of(t),S=this.S(t),A=this.A(t),y=this.y(),now=(X,Y)=>{const v=G[this.i(X,Y)];return(v&7)>=2&&v>>3===y};
    for(const o of Folk.tribes.values()){if(o===t||!o.members.size)continue;const e=S[o.id];if(now(o.camp.x,o.camp.y)){if(e&&Math.hypot(e.x-o.camp.x,e.y-o.camp.y)>8)this.gone(t,e,o.name);S[o.id]=this.note(o)}}
    for(const id in S){const e=S[id],o=Folk.tribes.get(+id);if(!e||typeof e!=='object'||!Number.isFinite(e.x+e.y+e.at)){delete S[id];continue}if(now(e.x,e.y)&&(!o||Math.hypot(e.x-o.camp.x,e.y-o.camp.y)>8)){this.gone(t,e,o?o.name:'');if(!o)delete S[id];else S[id]=Object.assign(this.note(o,1),{lost:1,x:e.x,y:e.y})}}
    /* their own old camps */
    const h=t.gkc,c=t.camp;if(!h||Math.hypot(h[0]-c.x,h[1]-c.y)>8){if(h)this.gone(t,{x:h[0],y:h[1],n:h[2]},t.name);t.gkc=[+c.x.toFixed(1),+c.y.toFixed(1),c.name]}else h[2]=c.name},
  gone(t,e,o){const A=this.A(t);if(A.some(q=>Math.hypot(q.x-e.x,q.y-e.y)<6))return;A.push({x:e.x,y:e.y,n:e.n,o,at:W.time});if(A.length>24)A.shift()},
  /* ---------- the whole picture, for maps and decisions: one state per block, made once a day ---------- */
  grid(t){const d=Math.floor(W.time/DAY*2),c=this.C&&this.C.get(t.id);if(c&&c.d===d&&c.n===t.gk)return c.g;const G=this.of(t),g=new Uint8Array(G.length),B=Explore.B,m=Explore.m();for(let i=0;i<g.length;i++)g[i]=G[i]&7;
    const put=(x,y,r,s,f)=>{const R=Math.ceil(r/B),cx=x/B|0,cy=y/B|0;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const a=cx+i,b=cy+j;if(a<0||b<0||a>=m||b>=m||Math.hypot(i,j)*B>r+1)continue;const k=b*m+a;if(f(g[k]))g[k]=s}};
    for(const q of this.A(t))put(q.x,q.y,5,6,v=>v>=1&&v<5);const S=this.S(t);for(const id in S)if(!S[id].lost)put(S[id].x,S[id].y,5+Math.sqrt(S[id].p||0),5,v=>v>=1);put(t.camp.x,t.camp.y,Math.max(7,Polity.radius(t)||0),5,v=>v>=2);
    (this.C||(this.C=new Map())).set(t.id,{d,g,n:G});if(this.C.size>Folk.tribes.size+8)this.C.clear();return g},
  count(t){const g=this.grid(t),n=[0,0,0,0,0,0,0];for(let i=0;i<g.length;i++)n[g[i]]++;const G=t.gk,y=this.y();let old=0,k=0;for(let i=0;i<G.length;i++)if((G[i]&7)>=2){k++;if(y-(G[i]>>3)>20)old++}return{n,all:g.length,known:k/g.length,old:k?old/k:0}},
  /* ---------- every day ---------- */
  day(t){if(this.off)return;const G=this.of(t),M=t.map,y=this.y()<<3;/* whatever else wrote into the old map (embassies, older code) */for(let i=0;i<M.length;i++)if(M[i]&&(G[i]&7)<2)G[i]=2|y;this.places(t)},
  daily(){for(const t of Folk.tribes.values())this.day(t)},
  mend(){if(!Folk.tribes)return;this.C=null;for(const t of Folk.tribes.values()){if(!(t.gk instanceof Uint16Array)||t.gk.length!==Explore.m()**2)t.gk=undefined;this.S(t);t.gab=this.A(t).filter(q=>q&&Number.isFinite(q.x+q.y));if(!Array.isArray(t.gkc))t.gkc=undefined;const S=t.gst;for(const id in S)if(!S[id]||typeof S[id]!=='object'||!Number.isFinite(S[id].x+S[id].y+S[id].at))delete S[id];this.of(t)}},
};
{const S0=Explore.see;Explore.see=function(t,x,y,r,lv){const n=S0.call(this,t,x,y,r);if(!GeoKnow.off&&t.gk&&t.map&&t.gk.length===t.map.length)GeoKnow.look(t,x,y,r,lv);return n};
 /* where people of two peoples meet they talk */
 const M0=Explore.meet;Explore.meet=function(a,b,p){const r=M0.apply(this,arguments);if(!GeoKnow.off&&a&&b&&a!==b&&a.map&&b.map){if(p){GeoKnow.hear(a,b,5);GeoKnow.hear(b,a,4)}const A=GeoKnow.S(a),B=GeoKnow.S(b);if(p||!A[b.id])A[b.id]=GeoKnow.note(b);if(p||!B[a.id])B[a.id]=GeoKnow.note(a)}return r};
 /* newcomers know the land they came from */
 const J0=Journey.settled;Journey.settled=function(p,t,T){const o=T&&Folk.tribes.get(T.to),r=J0.apply(this,arguments);if(!GeoKnow.off&&o&&p.tribe===o.id&&o!==t)GeoKnow.hear(o,t,12);return r};
 const F0=Folk.siteScore;Folk.siteScore=function(x,y,t){const v=F0.apply(this,arguments);if(GeoKnow.off||!t||!t.gk||v<-20)return v;const l=t.gk[GeoKnow.i(x,y)]&7;return v+(l>=4?.3:l===3?.1:l===2?0:l===1?-.4:-1)}}
DV.on('worldReset',()=>GeoKnow.reset());
DV.on('tribeFounded',t=>{if(GeoKnow.off)return;const P=t.parent&&Folk.tribes.get(t.parent);if(P&&P.gk&&t.map&&P.gk.length===t.map.length){t.gk=P.gk.slice();t.gst=JSON.parse(JSON.stringify(GeoKnow.S(P)));t.gab=JSON.parse(JSON.stringify(GeoKnow.A(P)));delete t.gst[t.id];GeoKnow.S(t)[P.id]=GeoKnow.note(P);GeoKnow.S(P)[t.id]=GeoKnow.note(t)}else GeoKnow.of(t)});
DV.on('simStep',sd=>{if(GeoKnow.off||!W||!Folk.tribes||!Env.G)return;GeoKnow.acc+=sd;if(GeoKnow.acc>=DAY){GeoKnow.acc=0;GeoKnow.daily()}});
{const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),m=()=>{try{GeoKnow.mend()}catch(e){console.warn('GeoKnow.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}}

;
