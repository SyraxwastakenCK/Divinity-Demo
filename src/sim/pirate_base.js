/* ---- src/sim/pirate_base.js ---- */
'use strict';
/* ===== The bases of the pirates, and the man who goes over =====
   A base is a fortress on the shore beside the camp of a crew: P.b {x, y: its middle, k: which of the three pictures (pb3, the horned rock, belongs to
   the dark crew)}. It is really there: nobody walks through it, no ship sails over it, nothing grows and nobody builds on it.
     Behind its walls   those who are attacked at home take less (shelter).
     Its guns           fire at warships that come for the crew and at rivals who come to storm it, as long as two of them are at home to serve them.
     Left behind        when a crew is no more its fortress stands empty (Pirates.forts) for some years; a new crew moves in before it looks for another shore.
   In the open sea    a base can stand on nothing but water (b.sea). Its courts, stairs and landing stages (PIRATE_DECKS) are then ground to walk on, like the
                      deck of a pier; the crew lives on them, and nobody reaches it but by ship.
   Where there is no room for one the camp has tents, as before.
   The dark crew and the strong man (Pirates.meet): the first time they come near another crew and its strong man is there, he leaves his own people and
   goes over. From then on he sails, eats and fights with them, and the two crews are enemies. */
const PirBase={
  W:15,H:15/Math.SQRT2/2,YEARS:12,hk:0,
  all(){const L=[];for(const P of Pirates.list)if(P.b)L.push(P.b);for(const f of Pirates.forts||[])L.push(f.b);return L},
  cheb(b,x,y){return Math.max(Math.abs(x-b.x),Math.abs(y-b.y))},
  near(x,y,m){for(const b of this.all())if(this.cheb(b,x,y)<this.H+m)return b;return null},
  /* on it, or behind its walls */
  over2(x,y,m){for(const b of this.all())if(this.cheb(b,x,y)<this.H+m||this.hides(b.x,b.y,x,y,m)&&x+y-b.x-b.y>-24)return b;return null},
  /* would it hide this place? its walls and towers stand up to the north of its ground */
  hides(cx,cy,x,y,m){const a=x-cx,b=y-cy,u=Math.abs(a-b),v=a+b;return v<0&&v>-30&&u<2*this.H+m},
  /* ---------- in the open sea ---------- */
  /* a point of the picture (1500 wide) as a place in the world, and back */
  at(b,q){const M=PIRATE_BASES[b.k],k=this.W/1500,X=(q[0]-1500*M.ax)*k,Y=(q[1]-1500*M.h/M.w*M.ay)*k;return[b.x+this.H+X*Math.SQRT1_2+Y*Math.SQRT2,b.y+this.H-X*Math.SQRT1_2+Y*Math.SQRT2]},
  to(b,x,y){const M=PIRATE_BASES[b.k],k=1500/this.W,a=x-b.x-this.H,c=y-b.y-this.H;return[1500*M.ax+(a-c)*Math.SQRT1_2*k,1500*M.h/M.w*M.ay+(a+c)*Math.SQRT1_2/2*k]},
  /* the nearest point of its decks: [x, y, distance, 1 if behind walls], all in the picture */
  deck(k,x,y){const D=PIRATE_DECKS[k];let bx=x,by=y,bd=1e9,h=0;const seg=(a,b,f)=>{const ux=b[0]-a[0],uy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*ux+(y-a[1])*uy)/(ux*ux+uy*uy||1))),X=a[0]+ux*t,Y=a[1]+uy*t,d=Math.hypot(X-x,Y-y);if(d<bd){bd=d;bx=X;by=Y;h=f}};
    for(const A of D.A){let c=false;for(let i=0,j=A.length-1;i<A.length;j=i++){const a=A[i],b=A[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}if(c)return[x,y,0,0];for(let i=0,j=A.length-1;i<A.length;j=i++)seg(A[i],A[j],0)}for(const L of D.L)for(let i=1;i<L.length;i++)seg(L[i-1],L[i],0);for(const L of D.H)for(let i=1;i<L.length;i++)seg(L[i-1],L[i],1);return[bx,by,bd,h]},
  cells(b){const key=b.k+b.x+'_'+b.y;if(this._c&&this._c[key])return this._c[key];const S=new Set(),N=W.N,D=PIRATE_DECKS[b.k],put=(x,y)=>{const q=this.at(b,[x,y]);S.add((q[1]|0)*N+(q[0]|0))};
    for(const A of D.A){const X=A.map(q=>q[0]),Y=A.map(q=>q[1]),C={};for(let y=Math.min(...Y);y<=Math.max(...Y);y+=6)for(let x=Math.min(...X);x<=Math.max(...X);x+=8)if(!this.deck(b.k,x,y)[2]){const q=this.at(b,[x,y]),i=(q[1]|0)*N+(q[0]|0);C[i]=(C[i]||0)+1}for(const i in C)if(C[i]>20)S.add(+i);const m=[X.reduce((a,c)=>a+c)/X.length,Y.reduce((a,c)=>a+c)/Y.length];put(...m)}
    for(const L of D.L.concat(D.H))for(let i=1;i<L.length;i++){const a=L[i-1],c=L[i],n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/4);for(let j=0;j<=n;j++)put(a[0]+(c[0]-a[0])*j/n,a[1]+(c[1]-a[1])*j/n)}
    for(const q of[D.fire,D.land,D.pen,...D.post])put(...q);
    /* only what hangs together */const f=this.at(b,D.fire),q=[(f[1]|0)*N+(f[0]|0)],K=new Set(q);while(q.length){const i=q.pop();for(let e_=0,j;e_<4&&(j=e_===0?i-1:e_===1?i+1:e_===2?i-N:i+N,true);e_++)if(S.has(j)&&!K.has(j)){K.add(j);q.push(j)}}return(this._c||(this._c={}))[key]=[...K]},
  /* room for one on the open sea, near a place or anywhere: water on every side, wide enough for ships to go round it */
  room(x,y){x=Math.round(x);y=Math.round(y);const E=Sea.EDGE()+this.H+5,R=this.H+6;if(Sea.rim(x,y)<E)return false;const b=Sea.body(x,y),G=Sea.grid();if(b<0||G.size[b]<Math.max(300,G.n*G.n*.02))return false;for(let v=-R;v<=R;v+=1.6)for(let u=-R;u<=R;u+=1.6)if(Sea.body(x+u,y+v)!==b)return false;return!this.all().some(o=>Math.max(Math.abs(o.x-x),Math.abs(o.y-y))<this.H*2+6)&&!Settle.list.some(q=>!q.gone&&Math.abs(q.x-x)<this.H+5&&Math.abs(q.y-y)<this.H+5)},
  onSea(x,y,dark,k){const used=Pirates.list.map(P=>P.b&&P.b.k),b={x:Math.round(x),y:Math.round(y),k:k||(dark?'pb3':used.includes('pb1')&&!used.includes('pb2')?'pb2':used.includes('pb2')&&!used.includes('pb1')?'pb1':Math.random()<.5?'pb1':'pb2'),sea:1};const D=PIRATE_DECKS[b.k],f=this.at(b,D.fire),g=this.at(b,D.land),w0=this.at(b,D.ship),w=[(w0[0]>>1)*2+1,(w0[1]>>1)*2+1];return Sea.open(w[0],w[1])?{x:f[0],y:f[1],g,w,b}:null},
  /* near a place of the choice of a god */
  seaAt(x,y,dark){let B=null,bd=1e9;for(let v=-6;v<=6;v+=1)for(let u=-6;u<=6;u+=1){const d=u*u+v*v;if(d<bd&&this.room(x+u,y+v)){bd=d;B=[x+u,y+v]}}return B?this.onSea(B[0],B[1],dark):null},
  seaSite(dark){const gp=Pirates.gap||1,N=W.N,T=[...Folk.tribes.values()].filter(t=>t.camp),O=dark?Pirates.list.filter(P=>!P.dark).map(P=>Sea.body(P.w[0],P.w[1])):[];let B=null,bs=-1e9;for(let k=0;k<150;k++){const x=Math.random()*N,y=Math.random()*N;if(!Sea.open(x,y))continue;let near=1e9,o=1e9;for(const t of T)near=Math.min(near,Math.hypot(t.camp.x-x,t.camp.y-y));if(near<26*gp)continue;for(const P of Pirates.list)o=Math.min(o,Math.hypot(P.x-x,P.y-y));if(o<38*gp)continue;const v=-Math.abs(near-50)*.12+Math.min(o,90)*.03+Math.random()*3+(O.includes(Sea.body(x,y))?7:0);if(v>bs&&this.room(x,y)){bs=v;B=[x,y]}}return B?this.onSea(B[0],B[1],dark):null},
  /* nobody is left behind on a rock in the sea: whoever is there and belongs to no crew is taken to the nearest shore by a passing boat */
  fetch(b){if(!b||!b.sea)return;const C=new Set(this.cells(b));for(const p of Folk.list){if(p.dead||p.ship||p.pir||p.chain||p.slv||!C.has(Folk.idx(p)))continue;const g=this.coast(b);if(!g)return;p.x=p.tx=g[0];p.y=p.ty=g[1];p.path=null;Folk.done(p);Folk.note(p,'Was taken off a fort in the sea by a passing boat')}},
  coast(b){for(const r of[14,26,44,80]){const g=Sea.beach(b.x,b.y,r);if(g)return g}return null},
  /* ---------- where it can stand ---------- */
  fit(s,dark){const N=W.N,H=this.H,n=Math.ceil(H),B=[];if(!Eco.Ac||N<60)return null;const L=Settle.list.filter(b=>!b.gone&&Math.abs(b.x-s.x)<34&&Math.abs(b.y-s.y)<34),O=this.all(),d=(c,q)=>Math.max(Math.abs(q[0]-c[0]),Math.abs(q[1]-c[1])),wet=(x,y)=>{const i=(y|0)*N+(x|0);return W.H[i]<W.sea},C=[s.x,s.y];
    for(let dy=-18;dy<=18;dy+=1.5)for(let dx=-18;dx<=18;dx+=1.5){const c=[s.x+dx,s.y+dy],[x,y]=c;if(x<H+5||y<H+5||x>N-H-5||y>N-H-5)continue;if(d(c,C)<H+3.1||d(c,s.g)<H+1.3||d(c,s.w)<H+3.4||this.hides(x,y,s.x,s.y,2.5)||this.hides(x,y,s.g[0],s.g[1],.6)||this.hides(x,y,s.w[0],s.w[1],2.5))continue;
      let ok=1;for(let k=1;k<8&&ok;k++){const u=k/8;if(d(c,[s.x+(s.g[0]-s.x)*u,s.y+(s.g[1]-s.y)*u])<H+.7)ok=0}if(!ok||L.some(b=>d(c,[b.x,b.y])<H+2.5+((Settle.def(b)||{}).foot||2)*.5)||O.some(b=>d(c,[b.x,b.y])<H*2+4))continue;
      if(W.oases&&W.oases.length){const o=oasisNear(x,y);if(o&&o.d<o.o.rs+H*1.4)continue}
      let w=0,t=0,bad=0,lo=9,hi=-9;for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){const X=x+a*H/n,Y=y+b*H/n,i=(Y|0)*N+(X|0);t++;if(wet(X,Y)){w++;continue}if(Eco.Wet[i])bad+=2;if(Eco.Ac[i]>1||W.Vo[i]>.05)bad++;if(typeof Relief!=='undefined'){const l=Relief.lift(X,Y);if(l<lo)lo=l;if(l>hi)hi=l}}if(bad>t*.12||hi-lo>1.3)continue;
      let f=0;for(let k=-n;k<=n;k++){if(wet(x+H+.8,y+k*H/n))f++;if(wet(x+k*H/n,y+H+.8))f++}f/=4*n+2;const q=w/t;B.push([(dark?4:3)*Math.min(q,.7)+(dark?3:2)*f-(q>.95?1.5:0)-d(c,C)*.1,{x,y,q,f}])}
    B.sort((a,b)=>b[0]-a[0]);for(const[v,c]of B.slice(0,24))if(this.whole(c.x,c.y)){const used=Pirates.list.map(P=>P.b&&P.b.k),k=dark?'pb3':c.q<.25&&c.f<.4?'pb2':used.includes('pb1')&&!used.includes('pb2')?'pb2':used.includes('pb2')&&!used.includes('pb1')?'pb1':Math.random()<.5?'pb1':'pb2';return{x:c.x,y:c.y,k,s:v}}return null},
  /* nothing may be cut in two by it: neither the land for those who walk nor the water for ships */
  whole(cx,cy){const parts=(x0,y0,w,h,free,out)=>{const F=new Uint8Array(w*h),lab=(m)=>{const T=new Int16Array(w*h).fill(-1);let id=0;for(let i=0;i<w*h;i++){if(!(F[i]&m)||T[i]>=0)continue;const q=[i];T[i]=id;while(q.length){const j=q.pop(),x=j%w;for(const k of[x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(k>=0&&k<w*h&&T[k]<0&&F[k]&m){T[k]=id;q.push(k)}}id++}return T};
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(free(x0+x,y0+y))F[y*w+x]=out(x0+x,y0+y)?3:1;const A=lab(1),B=lab(2),M={};for(let i=0;i<w*h;i++)if(B[i]>=0){const a=A[i];if(M[a]==null)M[a]=B[i];else if(M[a]!==B[i])return false}return true};
    const R=Math.ceil(this.H+9),N=W.N,x0=Math.max(1,(cx-R)|0),y0=Math.max(1,(cy-R)|0),x1=Math.min(N-1,(cx+R)|0),y1=Math.min(N-1,(cy+R)|0),k=this.H-.35;
    if(!parts(x0,y0,x1-x0,y1-y0,(x,y)=>Folk.ok(x+.5,y+.5),(x,y)=>Math.abs(x+.5-cx)>=k||Math.abs(y+.5-cy)>=k))return false;
    const G=Sea.grid(),g=v=>v>>1;return parts(g(x0),g(y0),g(x1)-g(x0),g(y1)-g(y0),(x,y)=>G.nav[y*G.n+x]===1,(x,y)=>Math.abs(x*2+1-cx)>=this.H||Math.abs(y*2+1-cy)>=this.H)},
  /* ---------- it stands ---------- */
  take(P){if(!P.b){P.b=0;return}const b=P.b;Pirates.forts=(Pirates.forts||[]).filter(f=>f.b.x!==b.x||f.b.y!==b.y);if(b.sea){this.fresh();return}this.clear(b);this.fresh();const bad=(x,y)=>this.cheb(b,x,y)<this.H-.1;
    for(const p of Folk.list)if(!p.dead&&!p.ship&&bad(p.x,p.y)){p.x=p.tx=P.g[0];p.y=p.ty=P.g[1];p.path=null;p.inside=0}
    for(const a of Eco.list)if(!a.dead&&bad(a.x,a.y)&&!(a.z>.5)){const q=Doings.spot(b.x,b.y,this.H+.6,this.H+6);if(q){a.x=q[0];a.y=q[1];a.tx=q[0];a.ty=q[1];a.path=null}}},
  fresh(){Sea.dirty=1;Sea.decks(true);Mining.holes();Eco.regDirty=1;W.brv=(W.brv||0)+1},
  clear(b){const V=W.veg,N=W.N,r=this.H+3;if(!V||!V.cell)return;const hit=new Set();for(let y=Math.max(0,(b.y-r)|0);y<=Math.min(N-1,(b.y+r)|0);y++)for(let x=Math.max(0,(b.x-r)|0);x<=Math.min(N-1,(b.x+r)|0);x++){const i=y*N+x;for(const L of[V.cell,V.pcell]){const a=L&&L[i];if(!a)continue;const keep=a.filter(t=>{const D=DV.trees[t.d];if(this.over(b,t.x,t.y,D&&!D.prop?D.h*(t.s||1):0)){t.dead=1;hit.add(V.chunkOf(x,y));return false}return true});if(keep.length<a.length)L[i]=keep.length?keep:null}}for(const c of hit)if(c){c.trees=c.trees.filter(t=>!t.dead);c.ver++;c.sorted=false}},
  /* on its ground, or a tall tree right before it */
  over(b,x,y,h){const a=x-b.x,c=y-b.y;if(Math.max(Math.abs(a),Math.abs(c))<this.H+.4)return true;return h>1.2&&a+c>0&&Math.max(a,c)<this.H+2.6&&Math.min(a,c)>-this.H-1},
  /* ---------- what it is good for ---------- */
  shelter(v){const P=v.pir&&Pirates.get(v.pir.id);return P&&P.b&&!v.ship&&Pirates.home(P,v,9)?1.2:1},
  foe(P){const b=P.b;let c=null,cd=1e9;const see=o=>{const d=Math.hypot(Math.max(0,Math.abs(o.x-b.x)-this.H),Math.max(0,Math.abs(o.y-b.y)-this.H));if(d<5.6&&d<cd){cd=d;c=o}};
    for(const o of Sea.ships){if(o.dead||o.st==='sink'||o.st==='kraken'||o.st==='moored'||o.st==='board')continue;const J=o.job,q=J&&J.kind==='navy'&&Navy.get(J.sq);if(q&&q.b===PIR.HUNT0+P.id)see(o)}
    for(const o of Pirates.ships){const Q=Pirates.get(o.pir);if(Q&&Q!==P&&!o.dead&&o.st!=='sink'&&o.st!=='moored'&&Q.go&&Q.go.k==='storm'&&Q.go.P===P.id&&Q.go.st!=='back')see(o)}return c},
  guns(P,d){const H=Pirates.men(P).filter(p=>!p.ship&&p.hp>.35&&Pirates.home(P,p,14));if(H.length<2)return;const o=this.foe(P);if(!o)return;const b=P.b,F=P._g&&P._g.b===b?P._g:Object.defineProperty(P,'_g',{value:{b,k:'pirate',id:-P.id,pir:P.id,tribe:0,name:'guns of '+P.name,pass:[],face:1,sunk:0,cool:0,fort:1},enumerable:false,writable:true,configurable:true})._g;
    F.crew=H.map(p=>p.id);F.x=Math.max(b.x-this.H,Math.min(b.x+this.H,o.x));F.y=Math.max(b.y-this.H,Math.min(b.y+this.H,o.y));const n=Sea.shots.length;Sea.shoot(F,o,d);if(Sea.shots.length>n){Pirates.stats.guns++;if(!(P.gunT>W.time-DAY)){Pirates.log(P,'fired the guns of the base at the '+o.name);if(typeof SagaCrew!=='undefined')SagaCrew.say('pir_guns',P,'The guns of '+P.name+', against the '+o.name,{on:()=>({x:b.x+3,y:b.y+3})})}P.gunT=W.time}},
  name(P){return P.b?({pb1:'a fortress of ship timber',pb2:'a stone fort on the skull rock',pb3:'the horned rock'})[P.b.k]+(P.b.sea?' in the open sea':''):'a camp of tents'},
  /* ---------- left behind ---------- */
  leave(P){if(!P.b)return;const F=Pirates.forts||(Pirates.forts=[]);F.push({x:P.x,y:P.y,w:P.w,g:P.g,b:Object.assign({x:P.b.x,y:P.b.y,k:P.b.k},P.b.sea?{sea:1}:null),at:W.time,name:P.name});P.b=0},
  empty(dark){const F=(Pirates.forts||[]).filter(f=>(f.b.k==='pb3')===!!dark&&![...Folk.tribes.values()].some(t=>t.camp&&Math.hypot(t.camp.x-f.x,t.camp.y-f.y)<20)&&Sea.open(f.w[0],f.w[1])&&Folk.ok(f.g[0],f.g[1])&&Folk.ok(f.x,f.y));if(!F.length)return null;const f=F[0];return{x:f.x,y:f.y,w:f.w,g:f.g,b:f.b}},
  daily(){for(const b of this.all())this.fetch(b);const F=Pirates.forts;if(!F||!F.length)return;const K=F.filter(f=>W.time-f.at<YEAR*this.YEARS);if(K.length<F.length){for(const f of F)if(!K.includes(f))this.fetch(f.b);Pirates.forts=K;this.fresh()}},
  /* a crew from a world before there were bases gets its own; built in a night, the sea does not say how */
  tend(P,d){if(P.b===undefined){const f=this.fit(P,P.dark);P.b=f||0;if(f){this.take(P);Pirates.lay(P);P._o&&(P._o.x=null);Pirates.log(P,'have a base of their own: '+this.name(P))}}if(P.b)this.guns(P,d)},
  /* ---------- from the boat to the camp: the keeper of the chain brings in the new captives ---------- */
  haul(P,L){const C=L.filter(q=>!q.dead&&q.chain&&q.chain.pir===P.id),w=L.find(p=>isKeep(p)&&!p.dead&&p.hp>.3);P.hl=C.length&&w&&!w.stand?{on:C.map(q=>q.id),L:[w.id],lead:w.id,w:w.id,st:'ashore',g:P.g,trail:[[w.x,w.y]],t:0}:null;if(P.hl)for(const q of C)q.pjob=null},
  hauling(P,dt){const H=P.hl,w=Folk.byId.get(H.w);H.t+=dt;if(!w||w.dead||w.ship||w.stand||P.go&&P.go.L&&P.go.L.includes(w.id)||H.t>DAY*.35||Math.hypot(w.x-P.pen[0],w.y-P.pen[1])<1.1){P.hl=null;for(const i of H.on){const q=Folk.byId.get(i);if(q&&!q.dead){q.drg=0;Folk.done(q)}}if(w&&!w.dead&&w.state==='pirhaul')Folk.done(w);return}Pirates.line(P,H,dt)},
};
Pirates.forts=[];
Object.assign(Pirates,{
  /* ---------- the first meeting ---------- */
  look(D){if(!D.met)D.met={};if(this.men(D).some(p=>p.pir.k==='stro'))return;const L=this.men(D);for(const Q of this.list){if(Q===D||Q.dark||Q.over||D.met[Q.id])continue;const p=this.men(Q).find(p=>p.pir.k==='stro'&&p.hp>.15);if(!p)continue;let m=null,md=10;for(const q of L){const d=this.d(p,q);if(d<md){md=d;m=q}}if(m){this.meet(D,Q,p,m);return}}},
  meet(D,Q,p,m){D.met[Q.id]=W.time;const a=this.ship(D),o=this.ship(Q),G=D.go,X=Q.go,was=Q.cap===p.id;
    /* out of the old crew */Q.M=Q.M.filter(i=>i!==p.id);if(X&&X.L)X.L=X.L.filter(i=>i!==p.id);if(o){o.crew=o.crew.filter(i=>i!==p.id);o.pass=o.pass.filter(i=>i!==p.id)}if(was)Q.cap=0;Q.baldT=W.time+YEAR*(1+Math.random());if(p.brl){Q.food+=p.brl;p.brl=0}
    /* into the new one */p.pir={id:D.id,k:'stro',was:Q.id};p.band=D.band;p.stand=0;p.carry=0;p.carryKind='';p.tgt=0;p.inside=0;if(!D.M.includes(p.id))D.M.push(p.id);for(const q of Folk.list)if(q.stand===p.id&&q.pir&&q.pir.id===D.id)q.stand=0;
    const sea=a&&a.st==='sail'&&(p.ship||m.ship);if(sea||p.ship&&a&&a.st==='land'){p.ship=0;p.aboard=0;this.aboard(a,p)}
    else{if(p.ship){const g=Sea.beach(m.x,m.y,6)||[m.x,m.y];Sea.release(p,g[0],g[1])}p.ship=0;if(G&&G.st==='ashore'&&G.L&&G.L.includes(m.id)){if(!Way.joined(p.x,p.y,m.x,m.y)){p.x=p.tx=m.x;p.y=p.ty=m.y}G.L.push(p.id);G.n0++}else if(!Way.joined(p.x,p.y,D.x,D.y)){p.x=p.tx=D.g[0];p.y=p.ty=D.g[1]}}Folk.done(p);
    /* what he leaves behind */if(G&&G.k==='visit'&&G.P===Q.id)G.re=1;if(X&&X.k==='visit'&&X.P===D.id)X.re=1;if(a&&o){a.truce=o.truce=Math.max(a.truce||0,o.truce||0,W.time+DAY*.8);a.duel=o.duel=0}
    this.stats.betrayed++;D.bald=p.id;const w=p.name;this.shift(D,Q,-70-this.rel(D,Q),w+' left the one for the other');this.log(D,w+', the strong man of '+Q.name+', came over to them');this.log(Q,'were betrayed by '+w+', their strong man, who went over to '+D.name);
    Folk.note(p,'Betrayed '+Q.name+' and went over to '+D.name);for(const q of this.men(Q))if(Psyche.of&&Psyche.remember){Psyche.of(q);Psyche.remember(q,w+' betrayed us and went over to '+D.name,-.7)}
    this.tell(D,w+', the strong man of '+Q.name+', betrayed his crew and went over to '+D.name+'.',{x:p.x,y:p.y,imp:3});History.add(null,w+' betrayed '+Q.name+' and joined the dark crew, '+D.name+'.','dark');if(was)this.heir(Q);return p},
});
{const RS=Pirates.reset;Pirates.reset=function(){RS.apply(this,arguments);this.forts=[];PirBase._c=null};
 const LV=Pirates.live;Pirates.live=function(P,d){LV.apply(this,arguments);if(P.over||!this.list.includes(P))return;PirBase.tend(P,d);if(P.dark)this.look(P)};
 const TK=Pirates.tick;Pirates.tick=function(dt){TK.apply(this,arguments);for(const P of this.list)if(P.hl)PirBase.hauling(P,dt)};
 /* round the fire, on a base in the sea: only where there is a floor, and where one is seen */
 const AT=Pirates.at;Pirates.at=function(P,p,a,r){if(!P.b||!P.b.sea)return AT.apply(this,arguments);let F=P._d;if(!F||F.b!==P.b){const L=[];for(const i of PirBase.cells(P.b)){const x=i%W.N+.5,y=(i/W.N|0)+.5,q=PirBase.to(P.b,x,y),d=PirBase.deck(P.b.k,q[0],q[1]);if(d[3]||d[2]>45)continue;const e=Math.hypot(x-P.x,y-P.y);if(e<6.5)L.push([x,y,e,Math.atan2(y-P.y,x-P.x)])}Object.defineProperty(P,'_d',{value:F={b:P.b,L},enumerable:false,writable:true,configurable:true})}
  let b=null,bs=1e9;for(const c of F.L){const v=Math.abs(c[2]-r)*.55+(1-Math.cos(c[3]-a))*1.1+((p.id*7+c[0]*13+c[1]*29)%5)*.05;if(v<bs){bs=v;b=c}}return b?[b[0]+((p.id*37%9)-4)*.07,b[1]+((p.id*53%9)-4)*.07]:AT.apply(this,arguments)};
 const DY=Pirates.daily;Pirates.daily=function(){DY.apply(this,arguments);PirBase.daily()};
 const EN=Pirates.end;Pirates.end=function(P){const was=P.over,b=P.b,r=EN.apply(this,arguments);if(!was){PirBase.leave(P);PirBase.fetch(b)}return r};
 const LO=Pirates.loose;Pirates.loose=function(P,q){const r=LO.apply(this,arguments);if(P.b&&P.b.sea&&!q.dead&&!q.ship)PirBase.fetch(P.b);return r};
 /* the courts and landing stages of a base in the sea are decks, like those of the piers */
 const DK=Sea.decks;Sea.decks=function(){const A=Eco.PR;DK.apply(this,arguments);if(Eco.PR===A)return;const L=PirBase.all().filter(b=>b.sea);if(!L.length)return;for(const b of L)for(const i of PirBase.cells(b))if(!Eco.PR[i]&&W.H[i]<W.sea)Eco.PR[i]=255;Eco.regDirty=1};
 /* nobody walks through it, nothing grows and nobody builds there, no ship crosses it */
 const HO=Mining.holes;Mining.holes=function(force){const N=W.N,L=PirBase.all();let key=N;for(const b of L)key=(key*31+b.x*8+b.y*8191)|0;const was=Eco.Hole;HO.call(this,force||key!==PirBase.hk);if(Eco.Hole===was&&key===PirBase.hk)return;PirBase.hk=key;const H=Eco.Hole,k=PirBase.H-.35;for(const b of L)if(!b.sea)for(let y=Math.max(0,(b.y-k)|0);y<=Math.min(N-1,(b.y+k)|0);y++)for(let x=Math.max(0,(b.x-k)|0);x<=Math.min(N-1,(b.x+k)|0);x++)if(Math.abs(x+.5-b.x)<k&&Math.abs(y+.5-b.y)<k)H[y*N+x]=1;Eco.regDirty=1};
 const BL=Settle.blocks;Settle.blocks=function(x,y,h){if(BL.apply(this,arguments))return true;for(const b of PirBase.all())if(Math.abs(b.x-x)<16&&Math.abs(b.y-y)<16&&PirBase.over(b,x,y,h))return true;return false};
 const SO=Settle.siteOk;Settle.siteOk=function(x,y,foot){return!PirBase.near(x,y,(foot||2)*.5+1)&&SO.apply(this,arguments)};
 const GR=Sea.grid;Sea.grid=function(){const G=GR.apply(this,arguments);if(G._pb)return G;G._pb=1;for(const b of PirBase.all()){const n=G.n,k=PirBase.H,id=G.lsize.length;let c=0;const L=[];for(let y=Math.max(0,(b.y-k)>>1);y<=Math.min(n-1,(b.y+k)>>1);y++)for(let x=Math.max(0,(b.x-k)>>1);x<=Math.min(n-1,(b.x+k)>>1);x++){const g=y*n+x;if(G.nav[g]&&Math.abs(x*2+1-b.x)<k&&Math.abs(y*2+1-b.y)<k){G.nav[g]=0;G.size[G.body[g]]--;G.body[g]=id;c++;L.push([x,y])}}if(c)G.lsize.push(c);for(const[x,y]of L)for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const X=x+u,Y=y+v;if((u||v)&&X>=0&&Y>=0&&X<n&&Y<n)G.near[Y*n+X]++}}return G};
 const UN=SaveGame.unpack;SaveGame.unpack=function(){const r=UN.apply(this,arguments);if(!Pirates.forts)Pirates.forts=[];for(const k of['dark','betrayed','dragged','forts','guns'])if(Pirates.stats[k]==null)Pirates.stats[k]=0;if(W&&PirBase.all().length){PirBase.hk=0;PirBase._c=null;PirBase.fresh()}return r}}
;
