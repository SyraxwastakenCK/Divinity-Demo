/* ---- src/sim/lighters.js ---- */
'use strict';
/* ===== The roads: where big ships lie, and the transport ships =====
   A big ship (Lighters.big: four paces of keel and more) does not come to the shore. It lies at anchor in deep water, and
   everyone who goes aboard or ashore is carried by its transport ship: from the pier of the home port, to a foreign port,
   to the beach where an army lands, to the wood where timber is cut.
     s.bo     the transport ships of a ship: where each is (bs: deck, pier, sea, beach), who is in it (L)
     s.rd     what the ship lies there for: g the place on land, w the water beside it; ld: people are being landed (who)
     s.job.un the crew is being brought ashore at home; only when all are there is the voyage over (Sea.arrive)
   Every ship has a place of its own: at the pier, in the roads and off a foreign shore no two pictures cover each other,
   and ships under way keep out of each other's way (apart). Lighters.off=1 gives back the old harbour. */
SHIPS.lighter={id:'lighter',name:'Transport ship',art:'sh_lighter',right:1,use:'boat',len:2.55,crew:[1,2],pass:12,hold:14,spd:2.3,range:20,sea:.6,hp:1,cost:{wood:0},work:1,tech:'shipbuilding',fn:'It carries people and goods between the shore and the big ships, which lie at anchor in deep water.'};
if(!SEA_ART.sh_lighter){SHIPS.lighter.art='sh_skiff';SHIPS.lighter.right=0}
const Lighters={
  off:0,h:0,CAP:12,SHORE:{trade:1,colony:1,ferry:1,raid:1,timber:1,fetch:1},stats:{trips:0,carried:0},
  bigK(k){const K=SHIPS[k];return!this.off&&!!K&&K.len>=4.1},
  big(s){return this.bigK(s.k)},
  /* how far each water cell lies from land */
  deep(x,y){const G=Sea.grid();if(!G.sd){const n=G.n,D=G.sd=new Float32Array(n*n);for(let i=0;i<n*n;i++)D[i]=G.nav[i]?99:0;const f=(i,j,w)=>{if(D[j]+w<D[i])D[i]=D[j]+w};
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;if(!D[i])continue;if(x)f(i,i-1,2);if(y){f(i,i-n,2);if(x)f(i,i-n-1,2.83);if(x<n-1)f(i,i-n+1,2.83)}}
      for(let y=n-1;y>=0;y--)for(let x=n-1;x>=0;x--){const i=y*n+x;if(!D[i])continue;if(x<n-1)f(i,i+1,2);if(y<n-1){f(i,i+n,2);if(x<n-1)f(i,i+n+1,2.83);if(x)f(i,i+n-1,2.83)}}}
    return G.sd[Sea.cell(x,y)]},
  /* ---------- the pictures as the eye sees them: a box on the screen, in cells ---------- */
  box(k,x,y,F){const K=SHIPS[k],A=SEA_ART[K.art],D=CIV_SPRITES[K.art],w=K.len*SHIP_BIG*A.u,u=(x-y)*ISO_C,v=(x+y)*ISO_C/2;return[u-w*.5,v-w*D.h/D.w*F,u+w*.5,v+.25]},
  hit(a,b,m){return a[0]<b[2]+m&&b[0]<a[2]+m&&a[1]<b[3]+m*.5&&b[1]<a[3]+m*.5},
  /* everything that lies or is about to lie near a place. me: does not count itself */
  taken(x,y,r,me,F){const o=[],add=(k,X,Y)=>{if(Math.hypot(X-x,Y-y)<r+8)o.push(this.box(k,X,Y,F))};
    for(const s of Sea.ships){if(s.dead)continue;for(const b of s.bo||[])if(b!==me&&b.hx!=null&&!(s===me&&b.bs==='deck'))add('lighter',b.hx,b.hy);if(s===me)continue;if(s.st==='moored'||s.st==='board'){if(s.mv)add(s.k,s.mv[0],s.mv[1]);else add(s.k,s.x,s.y)}else if(s.hs&&s.job&&s.job.stage==='back')add(s.k,s.hs[0],s.hs[1]);else if(s.rd&&s.rd.at)add(s.k,s.rd.at[0],s.rd.at[1])}
    if(Folk.tribes)for(const t of Folk.tribes.values())if(t.yard)add(t.yard.k,t.yard.x,t.yard.y);
    for(const b of Settle.list)if(b.kind==='pier'&&b.pier&&!b.abandoned&&Math.hypot(b.pier.x-x,b.pier.y-y)<r+12){const q=b.pier,L=PIER_ART[b.skin]||4.5,n=5;for(let k=0;k<=n;k++){const X=q.x+q.dx*L*k/n,Y=q.y+q.dy*L*k/n,u=(X-Y)*ISO_C,v=(X+Y)*ISO_C/2;o.push([u-.35,v-.7,u+.35,v+.8])}}return o},
  free(k,x,y,T,F){const b=this.box(k,x,y,F);for(const o of T)if(this.hit(b,o,.12))return false;return true},
  /* a place in deep water within reach of (X,Y) */
  anchor(k,X,Y,me,o){o=o||{};const R=o.r||23,b0=Sea.water(X,Y,9),b=b0?Sea.body(b0[0],b0[1]):-1;if(!b0)return null;const E=Sea.EDGE()+4,C=[];for(let dy=-R;dy<=R;dy+=1.5)for(let dx=-R;dx<=R;dx+=1.5){const x=X+dx,y=Y+dy,r=Math.hypot(dx,dy);if(r>R||!Sea.open(x,y)||Sea.body(x,y)!==b||Sea.rim(x,y)<E)continue;const d=this.deep(x,y);if(d<2||o.min==null&&r<6)continue;C.push([r+Math.max(0,(o.min==null?10.5:o.min)-r)*3+Math.random()*.6,x,y,d])}
    if(!C.length)return null;C.sort((a,b)=>a[0]-b[0]);for(const[F,D]of[[.95,6],[.95,4.6],[.95,3],[.6,4.6],[.6,3],[.95,2],[.6,2],[.35,2]]){const T=this.taken(X,Y,R,me,F);for(const q of C)if(q[3]>=D&&this.free(k,q[1],q[2],T,F))return[q[1],q[2]]}
    /* no room left: where it covers the least */const T=this.taken(X,Y,R,me,.35);let q=null,m=1e9;for(const c of C){const b=this.box(k,c[1],c[2],.35);let n=0;for(const o of T)if(this.hit(b,o,0))n+=(Math.min(b[2],o[2])-Math.max(b[0],o[0]))*(Math.min(b[3],o[3])-Math.max(b[1],o[1]));if(n<m){m=n;q=c}}return[q[1],q[2]]},
  /* a place by the pier for small ships and transport ships */
  berth(t,k,me){const P=Sea.pier(t);if(!P)return null;const H=Sea.head(P),b0=Sea.water(H[0],H[1],8),b=b0&&Sea.body(b0[0],b0[1]),C=[],R=k==='lighter'?17:20;for(let dy=-R;dy<=R;dy+=.9)for(let dx=-R;dx<=R;dx+=.9){const x=H[0]+dx,y=H[1]+dy;if(!Sea.open(x,y)||Sea.body(x,y)!==b||!Sea.open(x+1.1,y-1.1)||!Sea.open(x-1.1,y+1.1))continue;C.push([Math.hypot(dx,dy)+Math.random()*.4,x,y])}
    C.sort((a,b)=>a[0]-b[0]);for(const F of k==='lighter'?[.95]:[.95,.6,.35]){const T=this.taken(H[0],H[1],R,me,F);for(const q of C)if(this.free(k,q[1],q[2],T,F))return[q[1],q[2]]}return null},
  /* ---------- the transport ships ---------- */
  make(s){const K=Sea.K(s),n=K.crew[1]+K.pass>20?2:1;s.bo=[];for(let i=0;i<n;i++)s.bo.push({id:-(s.id*4+i+1),m:s.id,k:'lighter',tribe:s.tribe,x:s.x,y:s.y,h:0,v:0,face:1,hp:1,fire:0,st:'moored',bs:'deck',L:[],crew:[],pass:[],ph:Math.random()*6});return s.bo},
  boats(s){if(!s.bo||!s.bo.length)this.make(s);for(const b of s.bo)b.tribe=s.tribe;return s.bo},
  /* at home with nobody aboard they lie at the pier */
  home(t,s){for(const b of this.boats(s)){if(b.bs==='pier')continue;const q=this.berth(t,'lighter',b);b.L=[];b.path=null;if(!q){b.bs='deck';b.hx=null;continue}b.hx=q[0];b.hy=q[1];b.bs='pier';b.st='moored';if(b.x===s.x&&b.y===s.y||Math.hypot(b.x-q[0],b.y-q[1])>30){b.x=q[0];b.y=q[1]}}},
  busy(s){return!!s.bo&&s.bo.some(b=>b.bs==='sea'||b.bs==='beach'||b.L.length)},
  /* beside the ship, on the side of the land; the second one on the other side */
  side(s,i,g){const K=Sea.K(s),A=SEA_ART[K.art],w=(K.len*A.u+SHIPS.lighter.len)*SHIP_BIG*.47/ISO_C/1.4142,d=g&&(g[0]-g[1])<(s.x-s.y)?-1:1;for(const m of i%2?[-d,d]:[d,-d]){const x=s.x+m*w*.7071+.2,y=s.y-m*w*.7071+.2;if(Sea.open(x,y))return[x,y]}return[s.x+.4,s.y+.4]},
  /* the water where they lie while people step ashore */
  strand(s,i){const R=s.rd;R.w=R.w||[];if(R.w[i])return R.w[i];const g=R.g,b=Sea.body(s.x,s.y);let best=null,bv=1e9;for(let dy=-7;dy<=7;dy+=.8)for(let dx=-7;dx<=7;dx+=.8){const x=g[0]+dx,y=g[1]+dy;if(!Sea.open(x,y)||Sea.body(x,y)!==b)continue;let v=Math.hypot(dx,dy);for(const q of R.w)if(q&&this.hit(this.box('lighter',x,y,.8),this.box('lighter',q[0],q[1],.8),.1))v+=8;for(const o of Sea.ships)if(o!==s&&o.bo&&!o.dead)for(const c of o.bo)if((c.bs==='beach'||c.bs==='sea'||c.bs==='pier')&&this.hit(this.box('lighter',x,y,.8),this.box('lighter',c.x,c.y,.8),0))v+=5;if(v<bv){bv=v;best=[x,y]}}
    return R.w[i]=best||Sea.water(g[0],g[1],12,b)||[s.x,s.y]},
  /* one step over the water; true when there */
  move(b,x,y,v,dt){const d0=Math.hypot(x-b.x,y-b.y);if(d0<.22){b.v=0;b.path=null;return true}if(!b.path||b.px!==x||b.py!==y){if(b.path&&Math.hypot(b.px-x,b.py-y)<1.5&&d0>3){}else{b.path=Sea.clear(b.x,b.y,x,y,1)?[[x,y]]:Sea.route(b.x,b.y,x,y,1)||[[x,y]];b.pi=0;b.px=x;b.py=y}}
    const P=b.path;let q=P[Math.min(b.pi,P.length-1)];while(b.pi<P.length-1&&Math.hypot(q[0]-b.x,q[1]-b.y)<.7)q=P[++b.pi];if(b.pi>=P.length-1&&Math.hypot(q[0]-b.x,q[1]-b.y)<.22&&d0>.22){b.path=null;return false}
    const dx=q[0]-b.x,dy=q[1]-b.y,d=Math.hypot(dx,dy)||1e-6,h=Math.atan2(dy,dx),vm=v*Math.min(1,.28+d0/2.4);b.h=h;b.v=(b.v||0)+(vm-(b.v||0))*Math.min(1,dt*2.2);const k=Math.min(d,b.v*dt);b.x+=dx/d*k;b.y+=dy/d*k;const u=dx-dy;if(Math.abs(u)>.35*d)b.face=u>0?1:-1;return false},
  put(b,p,s){p.wb=0;if(!p.aboard)Sea.board(p,s);p.bt=b.id;if(!b.L.includes(p.id))b.L.push(p.id);this.stats.carried++},
  /* ---------- what the transport ships of one ship do now ---------- */
  tend(t,s,dt){if(s.st==='sink'||s.st==='kraken'||s.dead)return;const J=s.job;
    if(s.mv&&(s.st==='moored'||s.st==='board')){s.v=s.mvv||0;if(this.move(s,s.mv[0],s.mv[1],.95,dt)){s.mv=null;s.path=null;s.mvv=0}else s.mvv=s.v}
    if(!J){if(s.st==='moored'){if(!s.mv&&!s.lay){/* wherever it came from: its place is in deep water */s.lay=1;const h=Sea.pier(t)&&Sea.head(Sea.pier(t));if(h&&Math.hypot(s.x-h[0],s.y-h[1])<5.5){const q=Sea.slot(t,s.k,s);if(Math.hypot(q[0]-s.x,q[1]-s.y)>1)s.mv=[q[0],q[1]]}}if(!s.bo||s.bo.some(b=>b.bs!=='pier'&&b.hx!==null||b.L.length))this.home(t,s);for(const b of s.bo)if(b.bs==='pier'&&(b.x!==b.hx||b.y!==b.hy)){if(this.move(b,b.hx,b.hy,1.4,dt)){b.x=b.hx;b.y=b.hy}b.st=b.v>.3?'sail':'moored'}}return}
    const B=this.boats(s),P=Sea.people(s),R=s.rd,ld=R&&R.ld,un=J.un,here=s.st==='board'||un;if(!here&&!R)return;
    for(const b of B){b.L=b.L.filter(i=>{const p=Folk.byId.get(i);return p&&!p.dead&&p.ship===s.id&&p.aboard&&p.bt===b.id});b.crew=b.L;b.st=b.bs==='sea'?'sail':'moored'}
    const G=here?Sea.gate(s)||Sea.gateOf(t)||[t.camp.x,t.camp.y]:R.g,on=p=>p.aboard&&!p.bt,off=P.filter(p=>!p.aboard);
    const shore=(b,i)=>{if(here){if(b.hx==null){const q=this.berth(t,'lighter',b)||Sea.haven(t)||[s.x,s.y];b.hx=q[0];b.hy=q[1]}return[b.hx,b.hy]}return this.strand(s,i)},launch=(b,i)=>{const q=this.side(s,i,G);b.x=q[0];b.y=q[1];b.bs='sea';b.path=null;b.v=0},V=SHIPS.lighter.spd;
    /* --- from the ship to the shore --- */
    if(un||ld){const who=un?P.filter(p=>p.aboard):R.who.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.ship===s.id&&p.aboard),W0=new Set(who.map(p=>p.id));let left=who.filter(on);
      if(un&&!who.length){J.un=0;s.rd=null;for(const b of B)b.L=[];if(J.canc)this.C0.call(Sea,t,s);else this.A0.call(Sea,t,s);return}
      if(ld&&!who.length&&(!R.trip||B.some(b=>b.bs==='beach'))){/* all are ashore: now what they came for begins */R.ld=0;J.ldd=1;J.stay=9;for(const i of R.who){const p=Folk.byId.get(i);if(p&&!p.dead&&p.ship===s.id){p.aboard=1;p.bt=0;p.inside=-1;p.commit=1e9}}return}
      B.forEach((b,i)=>{const alone=()=>P.find(p=>on(p)&&!W0.has(p.id)&&p.id!==s.cap)||P.find(p=>on(p)&&!W0.has(p.id));
        if(b.bs==='pier'){if(!left.length)return;b.bs='sea';b.go='ship'}if(b.bs==='deck'){if(!left.length&&!(ld&&R.trip&&i===0))return;launch(b,i);b.go='ship'}if(b.bs==='beach'){if(left.length>this.CAP*(B.some(c=>c!==b&&c.go==='ship')?1:0)&&(b.L.length||left.length>1)){b.bs='sea';b.go='ship'}else return}
        if(b.go==='ship'){const q=this.side(s,i,G);if(!this.move(b,q[0],q[1],V,dt))return;/* alongside: down the ladder */
          if(!b.L.length&&!un){const r=alone();if(r)this.put(b,r,s);if(R.trip){const r2=alone();if(r2&&P.length>3)this.put(b,r2,s)}}while(b.L.length<this.CAP&&left.length){const p=left.shift();this.put(b,p,s)}b.t=(b.t||0)+dt;if(b.t<.9)return;b.t=0;b.go='shore';this.stats.trips++;return}
        const q=shore(b,i);if(!this.move(b,q[0],q[1],V,dt))return;b.t=(b.t||0)+dt;if(b.t<.6)return;b.t=0;
        let L=b.L.map(i=>Folk.byId.get(i)).filter(p=>W0.has(p.id));const more=left.length>0;if(more&&L.length===b.L.length&&L.length>1)L=L.slice(1);/* one rows back for the others */else if(more&&L.length===b.L.length)L=[];
        for(const p of L){p.bt=0;if(un)Sea.ashore(s,[p],G);else{Sea.release(p,G[0]+(Math.random()-.5)*1.4,G[1]+(Math.random()-.5)*1.4);if(!Folk.ok(p.x,p.y)){p.x=p.tx=G[0];p.y=p.ty=G[1]}p.ship=s.id}}const gone=new Set(L.map(p=>p.id));b.L=b.L.filter(i=>!gone.has(i));
        if(more)b.go='ship';else b.bs=un?'pier':'beach'});return}
    /* --- from the shore to the ship --- */
    const wait=off.filter(p=>p.wb===s.id&&!p.war&&Math.hypot(p.x-G[0],p.y-G[1])<2.2),stay=!here&&J.stage==='ashore';if(off.length&&!stay&&!here){/* late ones */R.wt=(R.wt||0)+dt;if(R.wt>DAY*.7&&!this.boatsOut(s))for(const p of off){if(Math.hypot(p.x-G[0],p.y-G[1])<16&&!p.war)Sea.board(p,s);else Sea.release(p)}}
    B.forEach((b,i)=>{if(b.bs==='deck'){if(!off.length||here&&s.st!=='board')return;if(!here&&!wait.length)return;launch(b,i);b.go='shore'}
      if(b.bs==='pier'&&(!off.length&&!b.L.length))return;if(b.bs==='pier'){b.bs='sea';b.go='shore'}
      if(b.go==='ship'){const q=this.side(s,i,G);b.bs='sea';if(!this.move(b,q[0],q[1],V,dt))return;b.t=(b.t||0)+dt;if(b.t<.8)return;b.t=0;this.stats.trips++;const more=wait.length+(here?off.filter(p=>!p.war).length:0)>0,keep=more&&b.L.length>0?b.L.find(i=>i!==s.cap)||b.L[0]:0;for(const id of b.L)if(id!==keep){const p=Folk.byId.get(id);p.bt=0;p.x=s.x;p.y=s.y}b.L=keep?[keep]:[];b.crew=b.L;if(keep)b.go='shore';else{b.bs='deck';b.hx=here?b.hx:null}return}
      const q=shore(b,i);if(!this.move(b,q[0],q[1],V,dt)){if(!off.length)b.go='ship';return}if(!here)b.bs='beach';
      while(b.L.length<this.CAP&&wait.length){this.put(b,wait.shift(),s);b.lt=W.time}const rest=P.some(p=>!p.aboard);
      if(!rest&&(b.L.length||!here)&&!(stay&&J.kind==='fetch'&&W.time-J.at<3)){b.go='ship';b.t=0;return}if(b.L.length>1&&(b.L.length>=this.CAP||W.time-(b.lt||0)>(off.some(p=>!p.aboard&&!p.war&&Math.hypot(p.x-G[0],p.y-G[1])<7)?14:4.5))){b.go='ship';b.t=0}});
    if(!here&&!stay&&!this.busy(s)&&P.every(p=>p.aboard)){s.rd=null}},
  boatsOut(s){return s.bo.some(b=>b.bs==='sea'&&b.L.length)},
  /* it has come to a foreign shore */
  begin(t,s,J){const o=J.to&&Folk.tribes.get(J.to),g=J.g||o&&Sea.gateOf(o)||Sea.beach(J.x,J.y,9)||Sea.beach(s.x,s.y,14);if(!g){J.ldd=1;return}const who=J.kind==='raid'||J.kind==='timber'?s.crew.concat(s.pass):J.kind==='fetch'?[]:s.pass.slice();for(const b of this.boats(s)){b.bs='deck';b.L=[];b.hx=null;b.t=0}if(!J.g&&J.kind!=='trade')J.g=g;s.rd={g,ld:1,who,trip:who.length?0:1,at:[s.x,s.y],t:W.time}},
  /* ---------- ships under way give each other room ----------
     Who has the right of way: a ship that lies still, then a flagship and her squadron, then a big one, then the older one.
     The other steers round it or waits; one that has waited very long goes through, so that no strait is ever shut. */
  apart(dt){const L=[];for(const s of Sea.ships){if(s.dead||s.st==='sink'||s.st==='kraken')continue;const mv=(s.st==='sail'||s.st==='work')&&!(s.rd&&(s.rd.ld||this.busy(s)))&&!(s.job&&s.job.un)&&!s.grp&&!s.bt;L.push([s,mv,mv?(s.job&&s.job.sq?Navy.get(s.job.sq)&&Navy.get(s.job.sq).flag===s.id?1e5:2e5:this.big(s)?1e6:2e6)+s.id:0,null])}
    const T=[],D=[.6,1.15,1.7,2.4],open=(s,x,y)=>Sea.open(x,y)&&Sea.rim(x,y)>Math.min(Sea.EDGE()+1,Sea.rim(s.x,s.y)-.001);
    for(const q of L){const[s,mv,pr]=q;if(!mv){s.ax=null;continue}const X0=s.ax==null?s.x:s.ax,Y0=s.ay==null?s.y:s.ay,far=Math.hypot(s.x-X0,s.y-Y0)>3;s.ax=s.x;s.ay=s.y;if(s.gg>0){s.gg-=dt;continue}if(far)continue;
      T.length=0;for(const o of L)if(o!==q&&o[2]<pr&&o[0].foe!==s.id&&s.foe!==o[0].id&&Math.abs(o[0].x-s.x)+Math.abs(o[0].y-s.y)<17)T.push(o[3]||(o[3]=this.box(o[0].k,o[0].x,o[0].y,.5)));
      const ov=(x,y)=>{const b=this.box(s.k,x,y,.5);let n=0;for(const o of T){const w=Math.min(b[2],o[2])-Math.max(b[0],o[0])+.2,h=Math.min(b[3],o[3])-Math.max(b[1],o[1])+.12;if(w>0&&h>0)n+=Math.min(w,h*2)}return n};
      const n1=T.length?ov(s.x,s.y):0;if(!n1){if(s.gw>0)s.gw-=dt;if(this.big(s)&&this.deep(s.x,s.y)<3.4){/* off the shallows */let bx=0,by=0,bd=this.deep(s.x,s.y);for(let k=0;k<8;k++){const x=s.x+Math.cos(k*.785)*2.4,y=s.y+Math.sin(k*.785)*2.4,d=Sea.open(x,y)?this.deep(x,y):0;if(d>bd){bd=d;bx=x-s.x;by=y-s.y}}const x=s.x+bx/2.4*dt*.45,y=s.y+by/2.4*dt*.45;if((bx||by)&&open(s,x,y)&&(!T.length||!ov(x,y))){s.x=s.ax=x;s.y=s.ay=y}}continue}
      const n0=ov(X0,Y0);if(n1<n0*.995)continue;s.gw=(s.gw||0)+dt;if(s.gw>22){s.gw=0;s.gg=6;continue}
      const st=Math.max(Math.hypot(s.x-X0,s.y-Y0),Sea.K(s).spd*dt*(n0?.8:.55)),a0=s.path&&s.pi<s.path.length?Math.atan2(s.path[s.pi][1]-Y0,s.path[s.pi][0]-X0):s.h;let bx=X0,by=Y0,bn=n0,sd=s.sd||(s.sd=s.id%2?1:-1);if(!n0)bn=1e-6;
      find:for(const d of D)for(const k of[sd,-sd]){const x=X0+Math.cos(a0+d*k)*st,y=Y0+Math.sin(a0+d*k)*st;if(!open(s,x,y))continue;const n=ov(x,y);if(n<bn-1e-4*(n0?1:0)&&(n<=0||n0)){bn=n;bx=x;by=y;s.sd=k;if(!n)break find}}
      if((bx-X0)*Math.cos(a0)+(by-Y0)*Math.sin(a0)>st*.25||n0&&bn<n0)s.gw-=dt*.7;s.x=s.ax=bx;s.y=s.ay=by;if(bx===X0&&by===Y0)s.v*=Math.max(0,1-dt*2);
      /* its place is taken: here is as good */const P=s.path,J=s.job;if(P&&P.length&&s.pi>=P.length-1&&J&&J.stage!=='back'&&!(this.SHORE[J.kind]&&J.stage==='out')){const e=P[P.length-1];if(Math.hypot(e[0]-s.x,e[1]-s.y)<4){P.length=s.pi=1;P[0]=[s.x,s.y]}}}},
  /* a place to sail to where no other ship lies or is bound */
  clear(s,x,y){const T=[];for(const o of Sea.ships){if(o===s||o.dead||o.st!=='sail'&&o.st!=='work')continue;const P=o.path,q=P&&P.length?P[P.length-1]:[o.x,o.y];if(Math.hypot(q[0]-x,q[1]-y)<16)T.push(this.box(o.k,q[0],q[1],.5));if(Math.hypot(o.x-x,o.y-y)<16&&o.v<.3)T.push(this.box(o.k,o.x,o.y,.5))}
    if(!T.length||this.free(s.k,x,y,T,.5))return[x,y];const b=Sea.body(x,y),E=Sea.EDGE()+3,big=this.big(s);for(let r=2;r<11;r+=1.5)for(let k=0;k<10;k++){const a=(k+s.id*.37)*.628,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(Sea.open(X,Y)&&Sea.body(X,Y)===b&&Sea.rim(X,Y)>E&&(!big||this.deep(X,Y)>2.8)&&this.free(s.k,X,Y,T,.5))return[X,Y]}return[x,y]},
  step(dt){for(const s of Sea.ships){if(s.dead||!this.big(s))continue;const t=Folk.tribes.get(s.tribe);if(t)this.tend(t,s,dt)}if(dt>0)this.apart(Math.min(dt,.6))},
  /* ships from a time when all of them lay at the pier find their places */
  fix(){for(const s of Sea.ships)if(!s.an){s.an=1;if(s.dead||s.st!=='moored'&&s.st!=='board')continue;const t=Folk.tribes.get(s.tribe);if(!t||!Sea.pier(t))continue;if(s.st==='board'&&!this.big(s))continue;const q=Sea.slot(t,s.k,s);s.x=q[0];s.y=q[1];Sea.carry(s)}},
};
SAVE_MODS.Lighters=[()=>Lighters,'off h pt CAP SHORE'];
/* ---------- where it meets sea.js and navy.js ---------- */
{const big=s=>s&&Lighters.big(s);
 const S0=Sea.slot;Sea.slot=function(t,k,me){if(Lighters.off||!this.pier(t))return S0.apply(this,arguments);let q=null;if(me&&Lighters.bigK(k)){const H=this.head(this.pier(t));q=Lighters.anchor(k,H[0],H[1],me)}else q=Lighters.berth(t,k,me);if(!q)q=S0.apply(this,arguments);if(me)me.hs=[q[0],q[1]];return q};
 const M0=Sea.make;Sea.make=function(){const s=M0.apply(this,arguments);s.an=1;return s};
 /* a new ship is towed from the slip out to the roads */
 const L0=Sea.launch;Sea.launch=function(t){const s=L0.apply(this,arguments);if(big(s)){const q=this.slot(t,s.k,s);s.mv=[q[0],q[1]]}return s};
 const G0=Sea.gate;Sea.gate=function(s){return big(s)&&s.rd&&s.rd.g?s.rd.g:G0.apply(this,arguments)};
 const H0=Sea.hand;Sea.hand=function(p){const s=this.get(p.ship);if(!big(s)||s.dead||p.aboard||p.war)return H0.apply(this,arguments);if(s.rd&&s.rd.ld){if(p.state!=='idle')Folk.set(p,'idle',p.x,p.y);return true}Lighters.h=1;try{return H0.apply(this,arguments)}finally{Lighters.h=0}};
 const B0=Sea.board;Sea.board=function(p,s){if(Lighters.h&&big(s)){/* they wait on the pier or the beach for the transport ship */p.wb=s.id;if(p.state!=='idle'||p.stT>9)Folk.set(p,'idle',p.x,p.y);return}p.wb=0;p.bt=0;return B0.apply(this,arguments)};
 const R0=Sea.release;Sea.release=function(p){p.wb=0;p.bt=0;return R0.apply(this,arguments)};
 const K0=Sea.keep;Sea.keep=function(id,s){K0.apply(this,arguments);const p=Folk.byId.get(id);if(p&&p.bt&&p.aboard&&p.ship===s.id){const b=s.bo&&s.bo.find(b=>b.id===p.bt);if(b){p.x=p.tx=b.x;p.y=p.ty=b.y}else p.bt=0}};
 const D0=Sea.boarding;Sea.boarding=function(t,s,dt){if(big(s)&&(s.bT=(s.bT||0)+dt)<DAY*1.6){this.carry(s);const w=s.crew.concat(s.pass).some(i=>{const p=Folk.byId.get(i);return p&&p.ship===s.id&&!p.aboard&&p.wb===s.id});if(s.bo&&s.bo.some(b=>b.L.length)){s.t0+=dt*.75;return}if(w&&W.time-s.t0<DAY){s.t0+=dt*.5;return}if(s.mv){s.t0+=dt;return}}const r=D0.apply(this,arguments);if(s.st!=='board'){s.bT=0;if(big(s)&&s.st==='sail'){s.mv=null;for(const b of s.bo||[]){for(const i of b.L){const p=Folk.byId.get(i);if(p)p.bt=0}b.L=[];if(b.bs!=='pier'){b.bs='deck';b.hx=null}}}}return r};
 const O0=Sea.sailOn;Sea.sailOn=function(s,dt){if(!big(s))return O0.apply(this,arguments);const J=s.job;if(s.rd){if(s.rd.ld){s.v=0;return false}if(J&&J.stage==='back'){if(Lighters.busy(s)||this.people(s).some(p=>!p.aboard)){s.v=0;return false}s.rd=null}else if(J&&J.stage==='out'&&J.ldd&&s.path&&s.pi<s.path.length){/* on to another landing */for(const b of s.bo||[]){for(const i of b.L){const p=Folk.byId.get(i);if(p)p.bt=0}b.L=[];b.bs='deck';b.hx=null}s.rd=null;J.ldd=0}}
   const r=O0.apply(this,arguments);if(r&&J&&J.stage==='out'&&Lighters.SHORE[J.kind]&&!J.ldd){const t=Folk.tribes.get(s.tribe);s.v=0;Lighters.begin(t,s,J);return!!J.ldd}return r};
 /* the ship lies off the shore, not before the beach itself */
 const C1=Sea.course;Sea.course=function(s,x,y){if(big(s)){const J=s.job,shore=J&&J.stage==='out'&&Lighters.SHORE[J.kind];if(shore||J&&J.stage!=='back'&&Lighters.deep(x,y)<3.2){const k=Math.round(x)+','+Math.round(y);let a=s.lie&&s.lie[0]===k?s.lie:null;if(!a){const q=Lighters.anchor(s.k,x,y,s,{r:shore?16:9,min:shore?5:0});a=s.lie=[k,q?q[0]:x,q?q[1]:y]}if(C1.call(this,s,a[1],a[2],arguments[3]))return true}}
   if(!Lighters.off&&s.job&&s.job.stage!=='back'&&!s.grp&&!s.foe&&!Lighters.SHORE[s.job.kind]){const q=Lighters.clear(s,x,y);if(q&&(q[0]!==x||q[1]!==y)&&C1.call(this,s,q[0],q[1],arguments[3]))return true}return C1.apply(this,arguments)};
 const E0=Sea.goHome;Sea.goHome=function(t,s){if(big(s)&&s.job){if(s.job.un)return;if(s.rd&&s.rd.ld)s.rd.ld=0}return E0.apply(this,arguments)};
 Lighters.A0=Sea.arrive;Sea.arrive=function(t,s){if(big(s)&&s.job&&this.pier(t)&&this.people(s).some(p=>p.aboard)){s.job.un=1;s.job.stage='back';s.path=null;s.v=0;s.rd=null;for(const b of Lighters.boats(s))if(b.bs!=='pier'){b.bs='deck';b.L=[];b.hx=null;b.t=0}return}s.rd=null;return Lighters.A0.apply(this,arguments)};
 Lighters.C0=Sea.cancel;Sea.cancel=function(t,s){if(big(s)&&s.job&&this.pier(t)&&this.people(s).some(p=>p.aboard)&&!t.moving){for(const p of this.people(s))if(!p.aboard)this.release(p);s.job.un=1;s.job.canc=1;s.job.stage='back';s.st='sail';s.path=null;s.v=0;s.rd=null;return}s.rd=null;return Lighters.C0.apply(this,arguments)};
 const U0=Sea.run;Sea.run=function(t,s,J,dt){if(!Lighters.off&&J.kind==='patrol'&&J.stage==='out'&&s.path&&s.pi>=s.path.length&&J.stay>0&&!s.foe&&!s.grp){/* on its station it lies to and watches for a while before it goes on */J.hv=(J.hv||0)+dt;if(J.hv<13){J.stay+=dt;s.v*=Math.max(0,1-dt);if(J.stay<=J.until)return}J.hv=0}
   if(big(s)){if(J.un){s.v=0;return}if(J.stage==='ashore'&&s.rd&&(Lighters.busy(s)&&s.bo.some(b=>b.L.length)||this.people(s).some(p=>p.wb===s.id&&!p.aboard))&&W.time-J.at<DAY*3){/* the last ones are still being fetched */if(J.leave)J.leave=Math.max(0,J.leave-dt*.85);if(J.lv)J.lv=Math.max(0,J.lv-dt*.85)}}return U0.apply(this,arguments)};
 const N0=Sea.sink;Sea.sink=function(s){if(s.bo&&s.st!=='sink'&&!s.dead){for(const b of s.bo){const L=b.L.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.ship===s.id),g=L.length&&this.beach(b.x,b.y,12);if(g)this.ashore(s,L,g)}s.bo=null;s.rd=null}return N0.apply(this,arguments)};
 const X0=Sea.kraken;Sea.kraken=function(s){if(s.bo){for(const p of this.people(s))p.bt=0;s.bo=null;s.rd=null}return X0.apply(this,arguments)};
 const T0=Sea.step;Sea.step=function(dt){if(Lighters.off)return T0.apply(this,arguments);if(this.ships.some(s=>!s.an))Lighters.fix();T0.apply(this,arguments);Lighters.step(dt)};
 /* a ship that was taken comes with its transport ships on deck */
 const Y0=Navy.take;Navy.take=function(s,o){const r=Y0.apply(this,arguments);if(o&&!o.dead){o.bo=null;o.rd=null}return r};
 /* pictures */
 const V0=SeaArt.collect;SeaArt.collect=function(vis){V0.apply(this,arguments);if(Lighters.off)return;const pc=W.K*cam.z*dpr;for(const s of Sea.ships)if(s.bo&&!s.dead)for(const b of s.bo){if(b.bs==='deck')continue;b.boat=1;b.sx=Iso.sx(b.x,b.y);b.sy=Iso.sy(b.x,b.y);b.dk=b.x+b.y;if(this.see(b,pc))vis.push(b)}};
 SeaArt.CREW.sh_lighter=[[.5801,.77],[.3367,.78],[.6511,.75],[.428,.78],[.7525,.68],[.144,.68]];
 const P0=SeaArt.pick;SeaArt.pick=function(){const b=P0.apply(this,arguments);return b&&b.k==='lighter'?Sea.get(b.m):b}}

;
