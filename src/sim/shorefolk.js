/* ---- src/sim/shorefolk.js ---- */
'use strict';
/* ===== Those who live by the sea =====
   When a people looked for a place to live, the land was counted cell by cell and the sea counted for nothing: a camp on the shore had half
   its country under water and was thought poor. But the shore feeds people: fish in the shallows, shellfish on the rocks, nets, later boats.
     map       how near the real sea is (a pond or a small lake is not the sea; nor is the water at the edge of the world, where no boat
               goes), and how much fish there is within reach of that shore (Sea.richness, less what was fished out: Sea.stock)
     worth     what a shore is worth to a people: more with fish, in a bay or at a river mouth; more to those who know nets and boats or
               are short of bread; less to herders, to those who fear the sea and to those who have drowned ships to mourn.
               It is added to Folk.siteScore, so every choice of a place knows it: first camps, moves, daughter villages, settlers
     fishers   the shore feeds in truth: more hands fish where the fish are, they stand on the sea shore itself, bring home more from a rich
               coast than from a poor one, and draw down the same fish that the boats live on
     village   a new reason for a frontier place: a fishing village (FRONT_KINDS.fish)
     families  who leave home for bread or work look to the villages by the sea
     t.shf     {s: camp since, sea, d, F, y year, now, last (meals from the sea), own (all food), lown, by shore, boats, came}   */
const Shorefolk={
  off:0,G:null,at:-1e9,acc:0,REACH:6,   /* reach in cells of the sea grid (2 x 2) */
  reset(){this.G=null;this.at=-1e9;this.acc=0},
  /* ---------- the map of the shores ---------- */
  map(){const S=Sea.grid(),g=this.G;if(g&&g.n===S.n&&(g.S===S&&W.time-this.at<DAY*3||W.time>=this.at&&W.time-this.at<DAY*.5))return g;
    const n=S.n,nn=n*n,D=g&&g.n===n?g.D.fill(99):new Uint8Array(nn).fill(99),q=new Int32Array(nn),E=(Sea.EDGE()+3)/2,R0=this.REACH+1;let t=0,h=0;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;if(S.nav[i]&&S.near[i]&&S.size[S.body[i]]>=140&&Math.min(x,y,n-1-x,n-1-y)>=E){D[i]=0;q[t++]=i}}
    while(h<t){const i=q[h++],x=i%n,d=D[i]+1;if(d>R0)continue;for(let k=0;k<4;k++){const j=k===0?i-n:k===1?i+n:k===2?(x?i-1:-1):(x<n-1?i+1:-1);if(j>=0&&j<nn&&!S.nav[j]&&D[j]>d){D[j]=d;q[t++]=j}}}
    /* the fish within a day's reach of each piece of coast */
    const m=Sea.fn(),R=Sea.richness(),K=Sea.stock||[],F=g&&g.F.length===m*m?g.F:new Float32Array(m*m);
    for(let y=0;y<m;y++)for(let x=0;x<m;x++){let s=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const X=x+a,Y=y+b;if(X<0||Y<0||X>=m||Y>=m)continue;const i=Y*m+X;if(R[i]>0)s+=R[i]*(.3+.7*(K[i]==null?.8:K[i]))/(1+Math.hypot(a,b)*.8)}F[y*m+x]=Math.min(1,s/6)}
    this.at=W.time;return this.G={n,S,D,F}},
  /* how far the sea is, in cells (99: too far to live by it) */
  dist(x,y){const g=this.map(),d=g.D[Sea.cell(x,y)];return d>this.REACH?99:d*2},
  fish(x,y){return this.map().F[Sea.fcell(x,y)]||0},
  /* what the shore is worth to them, in the measure of Folk.siteScore; 0 away from the sea */
  worth(x,y,t){const d=this.dist(x,y);if(d>12)return 0;const F=this.fish(x,y);let v=(.15+1.8*F)*(d<=8?1:d<=10?.7:.35);const h=W.H[(y|0)*W.N+(x|0)]-W.sea;if(h<.03)v*=cl(.3+h*24,.3,1);   /* a little above the water: the low beach drowns in every storm */
    
    if(typeof Strategic!=='undefined')for(const s of Strategic.list)if((s.k==='bay'||s.k==='mouth')&&(s.x-x)**2+(s.y-y)**2<100){v+=.35;break}
    /* nobody lights a fire where the pirates put in */
    if(typeof Pirates!=='undefined'&&!Pirates.off)for(const P of Pirates.list)if(!P.over){const q=Math.hypot(P.x-x,P.y-y);if(q<48)v*=.25+.75*q/48}
    return v*this.heart(t)},
  /* robbed from the sea: it is remembered for some twelve years, and the shore looks less good */
  scare(t){const L=t.seaR;if(!L)return 0;const v=L[1]*Math.max(0,1-(W.time-L[0])/(YEAR*12));return Math.min(.75,v)},
  /* who they are: 1 for a people like any other */
  heart(t){if(!t||!t.knows)return .9;if(t.shH&&W.time-t.shH[0]<DAY&&W.time>=t.shH[0])return t.shH[1];const K=t.knows;let k=.55+((t.id*2654435761>>>0)%1000)/1000*.65+   /* some peoples are drawn to the water, some keep to the hills */
      (K.nets?.12:0)+(K.boats?.18:0)+(K.sailing?.1:0);const f=t.stats?(t.stats.fish||0)/Math.max(30,(t.stats.fish||0)+(t.stats.plants||0)+(t.stats.meat||0)):0;k+=Math.min(.25,f*.8);
    if(t.members&&t.members.size&&Econ.days(t)<2)k+=.2;if(t.ways){if(t.ways.cuisine==='fish')k+=.15;if(t.ways.taboo==='sea')k-=.45}if((t.herd||0)>8)k-=.25;k-=Math.min(.3,(t.edgeFear||0)*.3)+this.scare(t);k=cl(k,.25,1.7);t.shH=[W.time,k];return k},
  /* ---------- a people and its shore ---------- */
  of(t){if(!t||!t.camp)return null;let o=t.shf;if(!o||o.s!==t.camp.since||!(W.time-o.t<DAY*3)||W.time<o.t){const d=this.dist(t.camp.x,t.camp.y),was=o;o=t.shf=Object.assign({y:-1,now:0,last:0,own:0,lown:0,shore:0,boats:0,came:0,sea:0},was||{},{s:t.camp.since,t:W.time,d,F:d>12?0:+this.fish(t.camp.x,t.camp.y).toFixed(3)});const L=d>12?[]:this.banks(t);o.b=L;o.sea=L.length?1:0}return o},
  by(t){const o=!this.off&&this.of(t);return o&&o.sea?o:null},
  /* where one can stand and fish: the nearest places on the sea shore that they can walk to */
  banks(t){const c=t.camp,N=W.N,G=this.map(),r=Folk.landOf(t),L=[];for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){const X=(c.x|0)+x,Y=(c.y|0)+y,d=x*x+y*y;if(d>169||d<5||X<2||Y<2||X>N-3||Y>N-3)continue;const i=Y*N+X;if(W.H[i]<W.sea||Eco.Wet&&Eco.Wet[i])continue;let s=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(W.H[i+b*N+a]<W.sea&&(W.H[i+2*b*N+2*a]<W.sea)&&(G.D[Sea.cell(X+2*a+.5,Y+2*b+.5)]===0||Sea.sizeAt(X+2*a+.5,Y+2*b+.5)>=140)){s=a||(X*7+Y&1?1:-1);break}
      if(!s||!Folk.ok(X+.5,Y+.5)||r>=0&&Eco.region(X+.5,Y+.5)!==r)continue;L.push([d,X+.5,Y+.5,s])}
    L.sort((a,b)=>a[0]-b[0]);const out=[];for(const q of L){if(out.length>=14)break;if(!out.some(o=>Math.hypot(o[0]-q[1],o[1]-q[2])<1.6))out.push([q[1],q[2],q[3]])}return out},
  /* how many of them fish from the shore: as many as the fish are worth, more when the land gives little */
  hands(t,n){const o=this.by(t);if(!o||n<4)return 0;const s=seasonAt(),k=.1+.2*o.F+(t.knows.nets?.04:0)+(s===3?.08:0)+(Econ.days(t)<2?.05:0)-(Settle.of(t).some(b=>b.kind==='field'&&b.done)?.05:0);return Math.max(1,Math.round(n*cl(k*this.heart(t),.08,.4)))},
  /* a place on the shore, not where another already stands */
  spot(p,t){const o=this.by(t);if(!o)return null;let b=null,bs=1e9;const fl=Disaster.flood;for(const q of o.b){if(fl.size&&fl.has((q[1]|0)*W.N+(q[0]|0)))continue;   /* not into a flood */
      const taken=Folk.list.length<2500&&Folk.closest({x:q[0],y:q[1],id:p.id},.9,z=>z!==p&&z.state==='fish');const s=Math.hypot(q[0]-p.x,q[1]-p.y)*.5+Math.hypot(q[0]-t.camp.x,q[1]-t.camp.y)*.5+(taken?6:0)+Math.random()*3;if(s<bs){bs=s;b=q}}if(b)p.shF=b[2];return b&&[b[0]+(Math.random()-.5)*.3,b[1]+(Math.random()-.5)*.3]},
  /* the waters a fisher on the shore reaches */
  water(x,y){const R=Sea.richness(),m=Sea.fn(),c=Sea.fcell(x,y);let b=-1,v=0;for(const d of[0,1,-1,m,-m]){const j=c+d;if(j<0||j>=R.length)continue;const k=R[j]*(Sea.stock[j]==null?.8:Sea.stock[j]);if(k>v){v=k;b=j}}return b<0?null:[b,v]},
  haul(p,t){const o=this.by(t);if(!o||this.dist(p.x,p.y)>4)return 0;if(p.shF)p.face=p.shF;   /* they look at the water */
    const w=this.water(p.x,p.y);return w?3.2+6.5*w[1]:1},
  took(p,t,v){const w=this.water(p.x,p.y);if(w&&this.by(t)){const R=Sea.richness()[w[0]];Sea.stock[w[0]]=Math.max(.02,Sea.stock[w[0]]-v/(260*Math.max(.2,R)))}},
  /* the tide does not wait for talk: a fisher's day begins at the water */
  morning(p,t,c){if(this.off||p.role!=='fisher'||c.hr<5||c.hr>=18||p.carry>0||p.brk||p.away||p.preg>.7||p.hp<.4||Math.random()>.7||!this.by(t))return false;
    if(t.builders&&t.builders.has(p.id)||t.yard&&t.yardCrew&&t.yardCrew.includes(p.id)||t.mil&&t.mil.pj||t.moving)return false;   /* a boat on the slip, a harbour being built, a house: they are needed there */
    const w=this.spot(p,t);if(!w)return false;Folk.set(p,'fish',w[0],w[1]);return true},
  /* what the sea brings in, year by year */
  count(t,v,k){const o=this.of(t),y=Folk.year();if(o.y!==y){if(o.y>=0){o.last=o.y===y-1?o.now:0;o.lown=o.y===y-1?o.own:0}o.y=y;o.now=o.own=0}o.own+=v;if(k){o.now+=v;o[k]=(o[k]||0)+v}},
  share(t){const o=t.shf;if(!o)return 0;const a=o.lown+o.own;return a>4?(o.last+o.now)/a:0},
  /* ---------- the coming to the sea ---------- */
  tick(){for(const t of[...Folk.tribes.values()]){if(t.moving)continue;const o=this.of(t);if(o.d<=10&&!o.came){o.came=W.time;if(!this.quiet&&W.time-t.founded>YEAR*.3&&!((Folk.tribes.get(t.parent)||{}).shf||{}).came&&!(t.front&&t.front.k==='fish'))Folk.event(t,'The '+t.name+' came to live by the sea at '+t.camp.name+(o.F>.5?', where the fish are plenty.':o.F>.2?', for its fish and shellfish.':', though the fishing there is poor.'),'migration')}
      else if(o.d>12&&o.came){Folk.event(t,'The '+t.name+' turned their back on the sea and now live at '+t.camp.name+'.','migration');o.came=0}}this.quiet=0},   /* quiet: a world just opened: who already lived by the sea did not come today */
  /* ---------- a village for the fish ---------- */
  options(t,S,L,R){const c=t.camp,K=t.knows,d=o=>Math.hypot(o.x-c.x,o.y-c.y),home=this.by(t),rg=Eco.region(c.x,c.y),know=K.nets||K.boats||(t.stats.fish||0)>=20;if(!know&&S.days>2.5&&S.crowd<.9)return;const W0=.42+cl((2.6-S.days)*.22,0,.45)+cl((S.crowd-.7)*1.1,0,.5)+(K.nets?.08:0)+(K.boats?.14:0)-(home?.12:0);let b=null,bs=0;
    const see=(x,y,f)=>{const q={x,y},D=d(q);if(D<18||D>R||GeoKnow.at(t,x,y)<2||this.dist(x,y)>8||Eco.region(x,y)!==rg)return;const F=this.fish(x,y);if(F<.28)return;for(const o of Folk.tribes.values())if(o!==t&&Math.hypot(o.camp.x-x,o.camp.y-y)<18)return;const s=Folk.ok(x,y)?Folk.siteScore(x,y,t):-9;if(s<1)return;const v=F*.9+Math.min(.5,s*.07)-D*.004;if(v>bs){bs=v;b={x,y,F,f}}};
    for(const f of Lands.known(t))if(f.k==='bay'||f.k==='mouth')for(let k=0;k<4;k++){const a=Math.random()*6.283,r=3+Math.random()*6;see(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,f)}
    for(let k=0;k<70;k++){const a=Math.random()*6.283,r=18+Math.random()*(R-18);see(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r)}
    if(!b)return;const w=(W0+Math.min(.5,b.F*.55))*Math.min(1.25,this.heart(t))-d(b)*.004;if(w>.3)L.push({k:'fish',w,x:b.x,y:b.y,f:b.f?b.f.id:0,why:(b.f?Lands.call(t,b.f).replace(/^the/,'The'):'The shore in the '+Exped.dir(b.x-c.x,b.y-c.y))+(b.F>.6?' swarms with fish':' has good fishing')+(S.days<2.4?', and bread is short at '+c.name:S.crowd>.85?', and '+c.name+' is full':'')+'.'})},
  mend(){this.G=null;this.quiet=1;for(const t of Folk.tribes.values()){const o=t.shf;if(o===undefined)continue;if(!o||typeof o!=='object'||!Number.isFinite(o.s)||['y','now','last','own','lown','shore','boats','came'].some(k=>!Number.isFinite(o[k])))delete t.shf;else o.t=-1e9;delete t.shH;if(t.seaR&&!(Array.isArray(t.seaR)&&Number.isFinite(t.seaR[0]+t.seaR[1])))delete t.seaR}},
  /* a line in the window of a people */
  panel(t){if(this.off)return'';const o=this.by(t),k=Math.round(this.share(t)*100);if(!o)return'';const n=Folk.member(t,p=>p.role==='fisher').length;return'<span>By the sea</span><b>'+(o.F>.6?'rich fishing grounds':o.F>.3?'good fishing':o.F>.12?'some fish':'poor fishing')+(n?' &middot; '+n+' fisher'+(n>1?'s':''):'')+(o.now+o.last>1?' &middot; '+k+'% of their food comes from the sea'+(o.boats>1?' ('+Math.round(o.shore)+' meals from the shore, '+Math.round(o.boats)+' by boat so far)':''):'')+'</b>'}};
Sea.sizeAt=function(x,y){const b=this.body(x,y);return b<0?0:this.G.size[b]};
FRONT_KINDS.fish={name:'Fishing village',icon:'boat',what:'to live off the sea',n:9};
SAVE_MODS.Shorefolk=[()=>Shorefolk,'off'];
{/* every choice of a place knows the shore */
 const S=Folk.siteScore;Folk.siteScore=function(x,y,t){const v=S.apply(this,arguments);return Shorefolk.off||v<-9||!W.g3?v:v+Shorefolk.worth(x,y,t)};
 const H=Folk.shore;Folk.shore=function(p,t){if(!Shorefolk.off&&Shorefolk.by(t))return Shorefolk.spot(p,t);return H.apply(this,arguments)};
 const O=Frontier.options;Frontier.options=function(t){const L=O.apply(this,arguments);if(!Shorefolk.off&&W.g3){Shorefolk.options(t,Exped.state(t),L,Math.min(Explore.range(t),110));L.sort((a,b)=>b.w-a.w)}return L};
 const F=Frontier.found;Frontier.found=function(t,o,s){if(o.k==='fish'&&Shorefolk.dist(s.x,s.y)>8){s=Folk.bestSite(o.x,o.y,0,5,t);if(!s||s.s<-1.5||Shorefolk.dist(s.x,s.y)>10||!this.free(s.x,s.y,t,14)||Eco.region(s.x,s.y)!==Eco.region(t.camp.x,t.camp.y))return null}return F.call(this,t,o,s)};
 const M=Migrate.hosts;Migrate.hosts=function(t,g){const L=M.apply(this,arguments);if(!Shorefolk.off&&(g.k==='work'||g.k==='crowd'||g.k==='hunger')){let c=0;for(const h of L){const q=Shorefolk.by(h.o);if(!q||q.F<.25)continue;const v=+(.08+q.F*.22).toFixed(3);h.s+=v;h.R.push([v,'the sea feeds them']);h.R.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]));c=1}if(c)L.sort((a,b)=>b.s-a.s)}return L};
 const A=Sea.arrive;Sea.arrive=function(t,s){const v=t&&s.load&&s.load.food||0;if(v>0&&!Shorefolk.off)Shorefolk.count(t,v,'boats');return A.apply(this,arguments)};
 const P=Sea.panel;Sea.panel=function(t){return Shorefolk.panel(t)+P.apply(this,arguments)};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),m=()=>{try{Shorefolk.mend()}catch(e){console.warn('Shorefolk.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}}
/* pirates.js comes later in the row of files: taken hold of at the first step */
Shorefolk.hook=()=>{if(typeof Pirates==='undefined'||Pirates.shf)return;Pirates.shf=1;const R=Pirates.raided;Pirates.raided=function(P,G){const t=Folk.tribes.get(G.t);if(t&&!Shorefolk.off){t.seaR=[W.time,Shorefolk.scare(t)+.3];t.shH=0}return R.apply(this,arguments)}};
DV.on('tribeFounded',t=>{const P=t.parent&&Folk.tribes.get(t.parent);if(P&&P.seaR)t.seaR=P.seaR.slice()});
DV.on('worldReset',()=>{Shorefolk.reset()});
DV.on('terrainChanged',()=>{for(const t of Folk.tribes?Folk.tribes.values():[])if(t.shf)t.shf.t=Math.min(t.shf.t,W.time-DAY*2.5)});
DV.on('simStep',sd=>{if(Shorefolk.off||!W||!W.g3||!Folk.tribes||!Env.G)return;Shorefolk.hook();Shorefolk.acc+=sd;if(Shorefolk.acc>=DAY){Shorefolk.acc=0;Shorefolk.tick()}});
