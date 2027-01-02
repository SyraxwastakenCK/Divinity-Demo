/* ---- src/sim/sea.js ---- */
'use strict';
/* ===== Phase 3.13: seafaring =====
   Harbours    a people that fishes from the shore hollows out its first boats, and builds a pier: people walk out on it,
               fish from its end and go aboard there. It grows with the place (log pier, T-shaped fishing pier, stone quay,
               the harbour with its hut and crane) and decides how many ships can lie there.
   Ships       twenty kinds, from the dugout to the flagship (SHIPS). Each is built on the shore by a few shipwrights out of
               timber they fell, cloth for its sails, metal for its nails; it has a name, a crew of real people, food and
               water aboard, a hull that wears, and an end: broken up, wrecked, burned, sunk or taken.
   Fishing     the sea is a map of fishing grounds with a stock that can be fished out and grows back. Boats go where the
               fish are, let down their nets, and come home when they are full or the evening comes.
   Trade       a merchant ship carries far more than a man can, to any people with a shore, however far round by land. People
               who want to leave, the young and the hungry, take passage on it.
   Exploring   explorers sail for what is blank on their people's chart. They sight coasts and name them, meet peoples nobody
               at home had heard of, and bring back what they learned.
   Colonies    a crowded people sends a shipload of families, seed and tools to a good shore its explorers found. A colony of
               a great people pays tribute until it is strong enough to say no.
   War         peoples across the water fight with fleets: warships hunt the enemy's boats, shoot, burn, ram and board; a war
               band lands on the enemy's shore and goes home by ship.
   Danger      storms damage hulls and drive them off course. And at the edge of the world the kraken waits: no ship that
               comes near the end of the map sails home. Now and then one sailor drifts ashore and tells of it, and then a
               people's explorers keep away from the edge. */
Object.assign(FOLK_STATE,{toship:'Going aboard',aboard:'At sea',shipbuild:'Building a ship'});
Object.assign(COMMIT,{toship:30,aboard:1e9,shipbuild:26});Object.assign(WORK_STILL,{shipbuild:1,aboard:1});
/* len: length in cells; crew [least, full]; pass: how many more it can carry; hold: loads; range: how far it dares go;
   sea: how well it stands a storm; atk/reach: of a warship; catch: how fast it fishes; right: the picture's bow is right */
const SHIPS={
  dugout:   {name:'Dugout canoe',art:'sh_dug',use:'fish',len:2.7,crew:[1,2],pass:1,hold:5,spd:1.0,range:16,sea:.35,hp:1,catch:1,cost:{wood:4},work:16,tech:'boats',fn:'A hollowed trunk with a reed shelter: two people, a net and a fire pot. It keeps close to the shore.'},
  catamaran:{name:'Outrigger',art:'sh_cat',use:'fish',len:3.1,crew:[2,3],pass:3,hold:9,spd:1.6,range:30,sea:.5,hp:1.2,catch:1.25,cloth:1,cost:{wood:7},work:28,tech:'sailing',fn:'Two hulls lashed side by side under a patched sail: fast, steady, a good boat for traps and nets.'},
  harvester:{name:'Flat-bottomed fishing boat',art:'sh_harv',use:'fish',len:3.3,crew:[2,3],pass:2,hold:15,spd:.95,range:22,sea:.4,hp:1.4,catch:1.6,cost:{wood:9},work:34,tech:'sailing',fn:'Broad and slow, with a beam to lift heavy nets and a hut for the crew.'},
  expedition:{name:'Expedition boat',art:'sh_exped',use:'voyage',len:3.7,crew:[3,4],pass:9,hold:12,spd:1.35,range:70,sea:.6,hp:1.7,catch:1,cost:{wood:11},work:44,cloth:1,tech:'sailing',fn:'The first boat that goes out of sight of land: oars, an awning, a raised deck and room for families.'},
  skiff:    {name:'Skiff',art:'sh_skiff',use:'fish',len:3,crew:[1,2],pass:2,hold:9,spd:1.5,range:28,sea:.5,hp:1.3,catch:1.4,cloth:1,cost:{wood:7},work:26,tech:'shipbuilding',fn:'A light plank-built boat with a square sail, for the coast.'},
  cog:      {name:'Fishing cog',art:'sh_cog',use:'fish',len:3.6,crew:[2,3],pass:4,hold:18,spd:1.7,range:44,sea:.7,hp:1.9,catch:1.7,cloth:2,cost:{wood:11},work:44,tech:'shipbuilding',fn:'A clinker-built cog with a striped sail: it fishes the banks far from the shore and carries goods when asked.'},
  barge:    {name:'Fishing barge',art:'sh_barge',use:'fish',len:3.7,crew:[3,4],pass:3,hold:30,spd:1.0,range:30,sea:.55,hp:2.1,catch:2.4,cost:{wood:14,metal:.5},work:56,tech:'shipbuilding',fn:'A floating smokehouse with a crane for its nets: slow, but it feeds a town.'},
  vessel:   {name:'Deep-sea fishing vessel',art:'sh_vessel',use:'fish',len:4.1,crew:[3,5],pass:5,hold:34,spd:1.7,range:80,sea:.8,hp:2.4,catch:2.3,cloth:2,cost:{wood:16,metal:1},work:66,tech:'shipbuilding',fn:'It stays out for days on the rich grounds of the open sea.'},
  caravel:  {name:'Scout caravel',art:'sh_caravel',right:1,use:'voyage',len:4.1,crew:[3,5],pass:8,hold:20,spd:2.4,range:150,sea:.75,hp:2.2,cloth:3,cost:{wood:14,metal:1},work:64,tech:'shipbuilding',fn:'Light and quick, with a lookout in the basket: the eyes of its people.'},
  xcaravel: {name:'Expedition caravel',art:'sh_xcaravel',right:1,use:'voyage',len:4.9,crew:[4,6],pass:12,hold:34,spd:2.2,range:260,sea:.85,hp:2.8,cloth:4,cost:{wood:19,metal:1.5},work:88,tech:'navigation',fn:'Three masts and a deep hold for the open sea.'},
  carrack:  {name:'Navigator\'s carrack',art:'sh_carrack',right:1,use:'voyage',len:5.4,crew:[5,7],pass:16,hold:52,spd:2.05,range:400,sea:.92,hp:3.5,atk:.12,reach:4.5,cloth:5,cost:{wood:25,metal:2},work:116,tech:'navigation',fn:'High-sided and roomy, with charts and compass aboard: it goes anywhere, with a village in its hold.'},
  galleon:  {name:'Expedition galleon',art:'sh_galleon',right:1,use:'voyage',len:6.1,crew:[6,9],pass:22,hold:80,spd:2.0,range:600,sea:.97,hp:4.6,atk:.2,reach:5,cloth:6,cost:{wood:34,metal:4},work:160,tech:'navigation',big:1,fn:'The greatest of the explorers\' ships: whole colonies cross the sea in it.'},
  warcog:   {name:'War cog',art:'sh_wcog',use:'war',len:4.1,crew:[4,8],pass:6,hold:10,spd:1.85,range:120,sea:.72,hp:2.6,atk:.26,reach:5,shot:'bolt',cloth:2,cost:{wood:14,metal:2},work:66,tech:'shipbuilding',fn:'A fishing cog with a fighting deck, shields along the rail and a great crossbow in the bow.'},
  galley:   {name:'War galley',art:'sh_galley',use:'war',len:5.1,crew:[6,12],pass:8,hold:10,spd:2.35,range:110,sea:.55,hp:3.2,atk:.24,reach:4,shot:'fire',ram:.8,oars:1,cloth:2,cost:{wood:19,metal:3},work:92,tech:'shipbuilding',fn:'A bank of oars and an iron ram: it does not wait for the wind, and it throws fire.'},
  heavyship:{name:'Heavy warship',art:'sh_heavy',use:'war',len:5.2,crew:[7,12],pass:14,hold:18,spd:1.7,range:220,sea:.88,hp:4.6,atk:.42,reach:7,shot:'stone',ram:.5,cloth:4,cost:{wood:26,metal:4},work:130,tech:'navigation',fn:'Castles fore and aft and a catapult amidships.'},
  flagship: {name:'Flagship',art:'sh_flag',use:'war',len:6,crew:[9,16],pass:18,hold:24,spd:1.75,range:300,sea:.94,hp:6.4,atk:.55,reach:7.5,shot:'stone',ram:.9,cloth:6,cost:{wood:36,metal:7},work:185,tech:'navigation',big:1,fn:'A floating fortress: catapult, crossbows, a ram, and the ruler\'s banner.'},
};
for(const k in SHIPS)SHIPS[k].id=k;
const SHIP_BIG=1.12;   /* ships are drawn a little larger than life, like the houses */

/* ---- the pier: a building with one end on land ---- */
SHELTER.pier={name:'Log pier',cat:'infra',cap:0,far:1,cost:{wood:5},work:26,foot:4,docks:2,fn:'Logs on posts in the water: boats lie here, people fish from its end and go aboard.'};
const PIERS=[null,SHELTER.pier,
  Object.assign({},SHELTER.pier,{name:'Fishing pier',cost:{wood:12},work:54,docks:4,fn:'A long pier with racks for nets and fish: fishers bring in more, and four ships can lie here.'}),
  Object.assign({},SHELTER.pier,{name:'Quay',cost:{wood:9,stone:12},work:84,docks:6,fn:'A quay of fitted stone with a crane: merchant ships load twice as fast, six can lie here.'}),
  Object.assign({},SHELTER.pier,{name:'Harbour',cost:{wood:24,stone:8,metal:1},work:140,docks:9,fn:'The harbour of a seafaring people, with its harbour master\'s hut, cranes and stores: nine ships, built a third faster.'})];
BUILD_PRI.pier=58;
/* the pictures: [first ages, later ages], and L: how many cells the deck reaches out. Those with "far" show their land end
   at the lower left only, so they stand on coasts whose water lies away from the eye */
const PIER_ART={pier_log:4.5,pier_wood:4.6,pier_t:5,pier_fish:5,pier_stone:4.7,pier_cargo:4.8,pier_hut:4.4,pier_grand:4.6};
const PIER_SKIN=(lv,late,back)=>back?[0,['pier_log','pier_wood'],['pier_t','pier_fish'],['pier_stone','pier_cargo'],['pier_hut','pier_grand']][lv][late]:[0,['pier_log','pier_wood'],['pier_log','pier_wood'],['pier_stone','pier_cargo'],['pier_stone','pier_cargo']][lv][late];
CIV_SPRITES.pier_grand.light=[[.72,.27,.9],[.22,.5,.6]];CIV_SPRITES.pier_hut.light=[[.76,.3,.8]];
if(typeof SKIN_ART!=='undefined')for(const k in SEA_ART)if(!SKIN_ART.includes(k))SKIN_ART.push(k);

/* ---- what must be known ---- */
TK('boats',{name:'Dugout boats',era:1,needs:['stoneTools'],cost:50,practice:1,desc:'Trunks hollowed with fire and stone: fishing from boats, and a pier to land at.',want:t=>1.4,
  cond:t=>!perm(t)?'needs a lasting camp':!Sea.site(t)?'needs a sea coast near the camp':(t.stats.fish||0)<6?'needs fishing ('+Math.round(t.stats.fish||0)+' of 6 fish)':null});
TK('sailing',{name:'Sails and outriggers',era:2,needs:['boats'],cost:140,desc:'Boats that go out of sight of land: trade over the sea, exploring, and settling far shores.',want:t=>1.3,
  cond:t=>!Sea.pier(t)?'needs a pier':(t.seaTrips||0)<5?'needs more voyages ('+(t.seaTrips||0)+' of 5)':null});
TK('shipbuilding',{name:'Shipbuilding',era:3,needs:['sailing','ironworking'],cost:230,desc:'Plank ships held with iron nails: cogs, caravels and warships.',want:t=>1.3,
  cond:t=>!Sea.pier(t)?'needs a pier':null});
TK('navigation',{name:'Navigation',era:3,needs:['shipbuilding','writing'],cost:310,desc:'Compass and charts: great ships that can go anywhere.',want:t=>1.1+(Sea.of(t).length>2?.3:0),
  cond:t=>Object.keys(t.chart||{}).length<14?'needs charts of the sea ('+Object.keys(t.chart||{}).length+' of 14 waters)':null});
Object.assign(TECH_TEXT,{
  boats:t=>'The '+t.name+' hollowed a trunk with fire and pushed it out on the water at '+t.camp.name+'.',
  sailing:t=>'The '+t.name+' raised a sail: for the first time their boats went out of sight of the land.',
  shipbuilding:t=>'The shipwrights of '+t.camp.name+' learned to build ships of planks and iron nails.',
  navigation:t=>'With compass and charts the '+t.name+' learned to find their way on any sea.'});

const Sea={
  ships:[],nid:1,shots:[],acc:0,qacc:0,sel:0,lost:0,taken:0,
  reset(){this.ships=[];this.nid=1;this.shots=[];this.acc=0;this.qacc=0;this.sel=0;this.lost=0;this.taken=0;this.G=null;this.dirty=1;this.stock=null;Eco.PR=null;this.prk=-1},
  of(t){return this.ships.filter(s=>s.tribe===t.id&&!s.dead)},
  get(id){return this.ships.find(s=>s.id===id)},
  K(s){return SHIPS[s.k]},
  /* ---------- the water: a grid of 2 x 2 cells, which waters hang together, which lands ---------- */
  EDGE(){return Math.max(8,Math.min(13,W.N*.029))},
  rim(x,y){return Math.min(x,y,W.N-x,W.N-y)},
  grid(){if(this.G&&!this.dirty&&this.G.N===W.N)return this.G;this.dirty=0;const N=W.N,n=N>>1,nn=n*n,O=this.G&&this.G.N===N?this.G:null,nav=O?O.nav:new Uint8Array(nn),body=(O?O.body:new Int32Array(nn)).fill(-1),near=O?O.near.fill(0):new Uint8Array(nn),size=[],lsize=[],H=W.H,sea=W.sea;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*2*N+x*2;nav[y*n+x]=H[i]<sea&&H[i+1]<sea&&H[i+N]<sea&&H[i+N+1]<sea?1:0}
    if(typeof Reefs!=='undefined')Reefs.chart(nav);   /* rocks in the sea */
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const g=y*n+x;if(!nav[g])continue;let c=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<n&&Y<n&&!nav[Y*n+X])c++}near[g]=c}
    const q=O?O.p:new Int32Array(nn);for(let s=0;s<nn;s++){if(body[s]>=0)continue;const w=nav[s],id=w?size.length:lsize.length;let h=0,t=0;q[t++]=s;body[s]=id;while(h<t){const g=q[h++],x=g%n;for(let e_=0,j;e_<4&&(j=e_===0?g-n:e_===1?g+n:e_===2?x?g-1:-1:x<n-1?g+1:-1,true);e_++)if(j>=0&&j<nn&&body[j]<0&&nav[j]===w){body[j]=id;q[t++]=j}}(w?size:lsize).push(t)}
    this.G=O?{N,n,nav,body,near,size,lsize,g:O.g,p:O.p,st:O.st,cl:O.cl,hk:O.hk,hf:O.hf,stamp:O.stamp}:{N,n,nav,body,near,size,lsize,g:new Float32Array(nn),p:new Int32Array(nn),st:new Uint32Array(nn),cl:new Uint32Array(nn),hk:new Int32Array(nn*2),hf:new Float32Array(nn*2),stamp:0};
    if(!this.stock||this.stock.length!==this.fn()**2)this.fishInit();return this.G},
  cell(x,y){const n=W.N>>1;return Math.max(0,Math.min(n-1,y/2|0))*n+Math.max(0,Math.min(n-1,x/2|0))},
  open(x,y){if(x<1||y<1||x>W.N-1||y>W.N-1)return false;const G=this.grid();return G.nav[this.cell(x,y)]===1},
  body(x,y){const G=this.grid(),g=this.cell(x,y);return G.nav[g]?G.body[g]:-1},
  land(x,y){const G=this.grid(),g=this.cell(x,y);return G.nav[g]?-1:G.body[g]},
  /* the nearest open water to a place, of a given sea */
  water(x,y,r,b){const G=this.grid(),n=G.n,cx=x/2|0,cy=y/2|0,R=Math.ceil(r/2);let best=null,bd=r*r;for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=n||Y>=n)continue;const g=Y*n+X;if(!G.nav[g]||b!=null&&G.body[g]!==b||G.size[G.body[g]]<60)continue;const wx=X*2+1,wy=Y*2+1,d=(wx-x)**2+(wy-y)**2+(G.near[g]>4?6:0);if(d<bd){bd=d;best=[wx,wy]}}return best},
  /* the way over the water. edge: they do not know what waits there, or do not care */
  /* shy: a people that has lost ships to the end of the world will not sail along it, even where that is the only way */
  route(x0,y0,x1,y1,edge,shy){const G=this.grid(),n=G.n,a=this.water(x0,y0,8),b=this.water(x1,y1,8,a?this.body(a[0],a[1]):null);if(!a||!b)return null;const s=this.cell(a[0],a[1]),e=this.cell(b[0],b[1]);if(s===e)return[[x1,y1]];
    const DR=this.dreadful||null,st=++G.stamp,{g:gc,p,st:S,cl:C,hk,hf,nav,near}=G,E=this.EDGE()/2+.8,B0=(this.EDGE()+3)/2,ex=e%n,ey=e/n|0;let hn=0;
    const push=(k,f)=>{let i=hn++;while(i>0){const q=(i-1)>>1;if(hf[q]<=f)break;hk[i]=hk[q];hf[i]=hf[q];i=q}hk[i]=k;hf[i]=f},pop=()=>{const r=hk[0],k=hk[--hn],f=hf[hn];let i=0;for(;;){let c=i*2+1;if(c>=hn)break;if(c+1<hn&&hf[c+1]<hf[c])c++;if(hf[c]>=f)break;hk[i]=hk[c];hf[i]=hf[c];i=c}hk[i]=k;hf[i]=f;return r};
    const Hh=(x,y)=>{const dx=Math.abs(x-ex),dy=Math.abs(y-ey);return Math.max(dx,dy)+.414*Math.min(dx,dy)};
    gc[s]=0;S[s]=st;p[s]=s;push(s,0);let ok=false,c=0;while(hn>0&&hn<hk.length-9&&c<60000){const k=pop();if(C[k]===st)continue;C[k]=st;c++;if(k===e){ok=true;break}const x=k%n,y=k/n|0;
      for(let d=0;d<8;d++){const X=x+[1,-1,0,0,1,1,-1,-1][d],Y=y+[0,0,1,-1,1,-1,1,-1][d];if(X<0||Y<0||X>=n||Y>=n)continue;const j=Y*n+X;if(!nav[j]||C[j]===st)continue;if(d>3&&(!nav[y*n+X]||!nav[Y*n+x]))continue;
        const m=Math.min(X,Y,n-1-X,n-1-Y);if(shy&&!edge&&m<B0&&m<=Math.min(x,y,n-1-x,n-1-y))continue;const w=(1+(near[j]?.5+near[j]*.12:0)+(m<E&&!edge?26*(1-m/E)+4:0)+(DR?SirenLore.cost(DR,X*2+1,Y*2+1):0))*(d>3?1.414:1),v=gc[k]+w;if(S[j]!==st||v<gc[j]){S[j]=st;gc[j]=v;p[j]=k;push(j,v+Hh(X,Y))}}}
    if(!ok)return null;const R=[];for(let k=e;k!==s;k=p[k])R.push([(k%n)*2+1,(k/n|0)*2+1]);R.push([(s%n)*2+1,(s/n|0)*2+1]);R.reverse();
    /* pulled straight over open water */
    const out=[];let at=[x0,y0],i=0;while(i<R.length){let k=Math.min(R.length-1,i+22);while(k>i&&!this.clear(at[0],at[1],R[k][0],R[k][1],edge))k--;out.push(R[k]);at=R[k];i=k+1}out.push([x1,y1]);out.far=gc[e]*2;return out},
  clear(x0,y0,x1,y1,edge){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/1.1),E=this.EDGE()+1.5,r0=Math.min(this.rim(x0,y0),this.rim(x1,y1));for(let k=1;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n;if(!this.open(x,y)||this.dreadful&&SirenLore.cost(this.dreadful,x,y)>SirenLore.cost(this.dreadful,x0,y0)+1)return false;if(!edge&&this.rim(x,y)<E&&this.rim(x,y)<r0-.5)return false}return true},
  /* ---------- fish ---------- */
  FG:8,fn(){return Math.ceil(W.N/8)},
  fishInit(){const m=this.fn();this.stock=new Array(m*m).fill(.8);this.rich=null},
  richness(){const m=this.fn();if(this.rich&&this.rich.length===m*m)return this.rich;const G=this.grid(),R=this.rich=new Float32Array(m*m),nz=Noise((+cfg.seed||1)+4177);
    for(let y=0;y<m;y++)for(let x=0;x<m;x++){let w=0,s=0;for(let b=0;b<4;b++)for(let a=0;a<4;a++){const X=x*4+a,Y=y*4+b;if(X>=G.n||Y>=G.n)continue;const g=Y*G.n+X;if(G.nav[g]){w++;if(G.near[g])s++}}
      if(!w)continue;const i=Math.min(W.N-1,y*8+4)*W.N+Math.min(W.N-1,x*8+4),t=Env.temp?Env.temp(i,true):.5,n=nz(x*.31,y*.31,3);R[y*m+x]=cl((w/16)*(.25+n*1.05+(s?.18:0)+(t<.45?.12:0)),0,1.2)}return R},
  fcell(x,y){const m=this.fn();return Math.max(0,Math.min(m-1,y/8|0))*m+Math.max(0,Math.min(m-1,x/8|0))},
  /* the best ground within reach: the nets go where the fish are, but not farther than they must */
  ground(t,s,P){const m=this.fn(),R=this.richness(),K=this.K(s),r=K.range,b=this.body(P[0],P[1]),E=this.EDGE()+3,DR=SirenLore.dread(t);let best=null,bs=0;for(let y=0;y<m;y++)for(let x=0;x<m;x++){const i=y*m+x;if(R[i]<.08)continue;const X=x*8+4,Y=y*8+4,d=Math.hypot(X-P[0],Y-P[1]);if(d>r||this.rim(X,Y)<E||this.body(X,Y)!==b)continue;
      const v=R[i]*this.stock[i]/(1+d/(r*.42))*(.8+Math.random()*.4)/(DR?1+SirenLore.cost(DR,X,Y):1);if(v>bs){bs=v;best=[X,Y]}}return bs>.03?best:null},
  grow(dt){const R=this.richness(),S=this.stock,k=dt/DAY;if(!S)return;for(let i=0;i<S.length;i++)if(S[i]<1)S[i]=Math.min(1,S[i]+k*(.05*S[i]*(1-S[i])+.004))},
  /* ---------- the wind: the same for everyone, turning slowly ---------- */
  wind(){return W.time*.004+Math.sin(W.time*.013)*1.4},
  sail(s,h){const K=this.K(s);if(K.oars||!K.cloth)return 1;return .86+.3*Math.cos(h-this.wind())},
  /* ---------- where a pier can stand ---------- */
  DIR:[[0,-1],[-1,0],[0,1],[1,0]],
  site(t){const c=t.camp,k=t.pierS;if(k&&k.at===c.since&&W.time-k.t<YEAR*(k.p?3:1))return k.p;const G=this.grid(),reg=Eco.region(c.x,c.y);let best=null,bs=-1e9;const sea=(x,y)=>x>=0&&y>=0&&x<W.N&&y<W.N&&W.H[(y|0)*W.N+(x|0)]<W.sea;
    for(let dy=-15;dy<=15;dy++)for(let dx=-15;dx<=15;dx++){const x=(c.x|0)+dx+.5,y=(c.y|0)+dy+.5,d=Math.hypot(dx,dy);if(d>13||d<3||!Folk.ok(x,y))continue;const i=(y|0)*W.N+(x|0);if(Eco.Ac[i]>1||Eco.Wet[i])continue;
      for(let q=0;q<4;q++){const[a,b]=this.DIR[q];let ok=1,side=0;if(typeof Reefs!=='undefined'&&Reefs.near(x+a*4,y+b*4,4.5))continue;/* no pier among the rocks */for(let k=1;k<=6&&ok;k++){if(!sea(x+a*k,y+b*k))ok=0;if(k>=2)for(const o of[-1,1])if(sea(x+a*k+b*o,y+b*k+a*o))side++}if(!ok||side<8)continue;
        const w=this.water(x+a*6,y+b*6,5);if(!w||G.size[this.body(w[0],w[1])]<140||this.rim(x+a*6,y+b*6)<this.EDGE()+3)continue;
        if(Settle.list.some(o=>o.kind!=='pier'&&o.kind!=='bridge'&&Math.hypot(o.x-x,o.y-y)<(Settle.def(o).foot||1)*.5+.7))continue;
        const s=-d-(q>1?1.6:0)+side*.15;if(s>bs&&Eco.region(x,y)===reg){bs=s;best={x,y,dx:a,dy:b}}}}
    if(best&&Mining.way(t,best.x,best.y)>19)best=null;t.pierS={at:c.since,t:W.time,p:best};return best},
  coast(t){return!!this.pier(t)||(t.camp.kind!=='camp'||W.time-t.camp.since>YEAR*.5)&&!!this.site(t)},
  pier(t){let q=null;for(const b of Settle.of(t))if(b.kind==='pier'&&b.done&&!b.abandoned&&b.pier&&(!q||(b.lv||1)>(q.lv||1)))q=b;return q},
  pierAny(t){return Settle.list.find(b=>b.kind==='pier'&&b.tribe===t.id&&!b.abandoned)},
  head(b){const p=b.pier,L=Math.ceil(PIER_ART[b.skin]||4.5);return[p.x+p.dx*(L+.6),p.y+p.dy*(L+.6)]},
  away(t){const b=this.pier(t);return b?Math.hypot(b.pier.x-t.camp.x,b.pier.y-t.camp.y):0},   /* how far the harbour lies from the fire */
  docks(t){const b=this.pier(t);return b?Settle.def(b).docks||2:0},
  /* where a people's ships put in: its pier, or the shore by its camp */
  haven(t){const b=this.pier(t);if(b)return this.water(...this.head(b),8)||null;const k=t.shoreS;if(k&&k.at===t.camp.since&&W.time-k.t<YEAR)return k.p;const p=this.water(t.camp.x,t.camp.y,17);t.shoreS={at:t.camp.since,t:W.time,p:p&&this.G.size[this.body(p[0],p[1])]>=140?p:null};return t.shoreS.p},
  /* dry land by the ship where people can step ashore */
  beach(x,y,r,reg){let best=null,bd=1e9;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const X=(x|0)+dx+.5,Y=(y|0)+dy+.5,i=(Y|0)*W.N+(X|0);if(X<1||Y<1||X>=W.N-1||Y>=W.N-1||W.H[i]<W.sea||!Folk.ok(X,Y)||reg!=null&&Eco.region(X,Y)!==reg)continue;const d=dx*dx+dy*dy;if(d<bd){bd=d;best=[X,Y]}}return best},
  /* ---------- the cells of the decks, where people can walk ---------- */
  decks(force){const L=Settle.list.filter(b=>b.kind==='pier'&&b.done&&!b.abandoned);let key=W.N;for(const b of L)key=(key*31+b.id*8+(b.lv||1))|0;if(!force&&key===this.prk&&Eco.PR&&Eco.PR.length===W.N*W.N)return;this.prk=key;const A=Eco.PR=new Uint8Array(W.N*W.N);this.deckL=L;
    for(const b of L.slice(0,250)){const p=b.pier,n=Math.floor(PIER_ART[b.skin]||4.5);for(let k=1;k<=n;k++){const i=((p.y+p.dy*k)|0)*W.N+((p.x+p.dx*k)|0);if(W.H[i]<W.sea)A[i]=L.indexOf(b)+1}}Eco.regDirty=1;W.brv=(W.brv||0)+1},
  /* anyone standing in the sea with nothing under their feet (a pier that is gone, a child born on a ship that was lost) gets ashore */
  dry(){for(const p of Folk.list)if(!p.dead&&!p.aboard&&p.state!=='carried'){const i=Folk.idx(p);if(W.H[i]<W.sea&&!(Eco.PR&&Eco.PR[i])&&!(p.swim>W.time)){const t=Folk.tribes.get(p.tribe),g=this.beach(p.x,p.y,7)||t&&[t.camp.x,t.camp.y];if(g){p.x=p.tx=g[0];p.y=p.ty=g[1];p.path=null}}
    /* caught in a deep river or on a spot nobody can stand on, and still there after some hours: someone pulls them out (whoever stood there could neither reach water nor bread) */
    else if(!p.inside&&!p.ship&&!p.trap&&!p.war&&!(p.swim>W.time)&&!Folk.ok(p.x,p.y)&&!(Eco.Hole&&Eco.Hole[i])){if(p.offX===i){if(++p.offN>=12){const g=this.beach(p.x,p.y,7);p.offN=0;if(g){p.x=p.tx=g[0];p.y=p.ty=g[1];p.path=null;Folk.done(p)}}}else{p.offX=i;p.offN=1}}else if(p.offX){p.offX=0;p.offN=0}}},
  refuge(p){const s=this.get(p.ship);return s&&s.beach?{x:s.beach[0],y:s.beach[1]}:null},
  /* ---------- the harbour grows (Tech.need) ---------- */
  need(t,ppl,mine){const K=t.knows,n=ppl.length,r=t.res,ns=t.noSite||{};if(!K.boats||ns.pier&&W.time-ns.pier<YEAR*1.5)return null;const P=mine.filter(b=>b.kind==='pier'),late=(t.era||1)>=3?1:0,mk=(p,lv,why,o)=>{const back=p.dx+p.dy<0,sk=PIER_SKIN(lv,late,back),A=SEA_ART[sk],L=PIER_ART[sk],D=Object.assign({},PIERS[lv],{foot:+(L*Math.SQRT1_2/(A.b[0]-A.a[0])).toFixed(2)});
        return Object.assign({kind:'pier',why,xy:[p.x+p.dx*L*.55,p.y+p.dy*L*.55],bdef:D,lv,skin:sk,pier:{x:p.x,y:p.y,dx:p.dx,dy:p.dy},mir:p.dx?1:0},o||{})};
    if(!P.length){const p=this.site(t);return p?mk(p,1,'the boats need somewhere to land'):null}
    const b=P[0];if(P.length>1||!b.done||b.fake||!b.pier)return null;const lv=b.lv||1,S=this.of(t).length,up=lv===1&&n>=15&&S>=1&&(t.seaTrips||0)>=4?2:lv===2&&K.masonry&&K.sailing&&n>=22&&(S>=2||(t.seaTrades||0)>=2)?3:lv===3&&K.shipbuilding&&n>=30&&S>=3?4:0;
    if(up&&Mining.stocked(r,PIERS[up].cost,.7))return mk(b.pier,up,up===2?'the boats have outgrown the old pier':up===3?'merchant ships need a quay':'the harbour of '+t.camp.name+' should be worthy of its ships',{after:b.id});return null},
  /* ---------- building ships ---------- */
  wants(t,ppl){const K=t.knows,S=this.of(t),n=ppl.length,d=this.docks(t);if(!d||S.length>=d)return null;const c=u=>S.filter(s=>this.K(s).use===u).length,ok=k=>K[SHIPS[k].tech],F=c('fish'),V=c('voyage'),M=c('war');
    const best=(L)=>{const A=L.filter(ok);return A.length?A[0]:null};const foe=this.foes(t).length,uneasy=foe||this.colonies(t).length||(t.shipsTaken||0)>0||(typeof Statecraft!=='undefined'&&[...Folk.tribes.values()].some(o=>o!==t&&o.members.size>14&&this.haven(o)&&Statecraft.rel(t,o)<-25));
    if(!F)return best(n>=34?['cog','harvester','skiff','catamaran','dugout']:['skiff','catamaran','dugout']);
    if(foe&&M<2&&n>=20){const w=best(n>=60?['flagship','heavyship','galley','warcog']:n>=40?['heavyship','galley','warcog']:['warcog']);if(w)return w}
    if(!V&&n>=14&&ok('expedition'))return best(n>=55?['galleon','carrack','xcaravel','caravel','expedition']:n>=36?['carrack','xcaravel','caravel','expedition']:['xcaravel','caravel','expedition']);
    if(F<Math.min(d-1,1+Math.floor(n/15))){const L=K.shipbuilding?(F%2?['vessel','barge','cog','skiff']:['cog','skiff']):F%2?['harvester','catamaran','dugout']:['catamaran','dugout'];return best(n<24?L.slice(-2):L)}
    if((t.era||1)>=3&&uneasy&&M<(n>=50?2:1)&&n>=24)return best(n>=60?['flagship','heavyship','galley','warcog']:n>=40?['galley','heavyship','warcog']:['warcog','galley']);
    if(V<2&&n>=42&&K.shipbuilding)return best(['carrack','xcaravel','caravel']);return null},
  yard(t,ppl){const P=this.pier(t);let y=t.yard;if(y&&(!P||W.time-Math.max(y.last||0,y.t0)>YEAR*2.5)){t.res.wood=(t.res.wood||0)+(y.got.wood||0)*.5;t.yard=y=null;t.yardT=W.time+YEAR}
    if(!P){t.yardCrew=[];return}
    if(!y&&W.time>=(t.yardT||0)&&Econ.days(t,ppl.length)>1.4){t.yardT=W.time+DAY;const k=this.wants(t,ppl);if(k){const K=SHIPS[k];if((!K.cost.metal||(t.res.metal||0)>=K.cost.metal*.6)&&(!K.cloth||this.cloth(t)>=K.cloth*.5)){const h=this.slot(t,k);t.yard=y={k,got:{wood:0,metal:0,cloth:0},work:0,t0:W.time,x:h[0],y:h[1]};if(K.use!=='fish'||!this.of(t).length)Folk.event(t,'The keel of '+Social.an(K.name.toLowerCase())+' was laid on the shore of '+t.camp.name+'.','sea')}}}
    if(!y){t.yardCrew=[];return}const K=SHIPS[y.k],r=t.res;
    if((y.got.metal||0)<(K.cost.metal||0)){const g=Math.min(K.cost.metal-y.got.metal,r.metal||0);if(g>0){r.metal-=g;y.got.metal+=g;y.last=W.time;Econ.flow(t,'metal',-g)}}
    if((y.got.cloth||0)<(K.cloth||0))for(const c of['wool','hides','thatch']){const g=Math.min((K.cloth-y.got.cloth)*(c==='thatch'?2:1),Math.max(0,(r[c]||0)-(c==='wool'?0:1)));if(g>0){r[c]-=g;y.got.cloth+=g/(c==='thatch'?2:1);y.last=W.time;Econ.flow(t,c,-g)}}
    if(y.got.wood<K.cost.wood){const g=Math.min(K.cost.wood-y.got.wood,Math.max(0,(r.wood||0)-(t.craftW||0)-(Settle.byId.get(t.project)?2:1))*.6);if(g>0){r.wood-=g;y.got.wood+=g;y.last=W.time;Econ.flow(t,'wood',-g)}}
    /* the hull was finished before the last iron or cloth came: now she can go into the water */
    if(y.work>=K.work&&(y.got.metal||0)>=(K.cost.metal||0)-.01&&(y.got.cloth||0)>=(K.cloth||0)-.01){this.launch(t,y);t.yardCrew=[];return}
    const yc=new Set(t.yardCrew||[]),m=ppl.length>=40?4:ppl.length>=18?3:2;t.yardCrew=Econ.days(t,ppl.length)<1?[]:ppl.filter(p=>p.age>=15&&p.age<58&&p.hp>.5&&!(p.preg>.5)&&!p.ship&&!p.mc&&!p.trap&&!p.trade&&!p.away&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.war&&!(t.craftCrew||[]).includes(p.id)&&!(t.builders&&t.builders.has(p.id))&&/^(fisher|gatherer|hunter|woodcutter|farmer)$/.test(p.role)&&!(p.role==='farmer'&&(Farm.sowing(t)||seasonAt()===2)))
      .sort((a,b)=>(yc.has(b.id))-(yc.has(a.id))||(b.role==='fisher')-(a.role==='fisher')||(b.skill.build||0)-(a.skill.build||0)).slice(0,m).map(p=>p.id)},
  cloth(t){const r=t.res;return(r.wool||0)+Math.max(0,(r.hides||0)-1)+Math.max(0,(r.thatch||0)-1)/2},
  /* shipwrights whose slip lies far from the village camp beside it, with food from home */
  camp(p){const t=Folk.tribes.get(p.tribe);if(!t||!t.yard||!t.yardCrew||!t.yardCrew.includes(p.id)||p.war||p.sick||p.hp<.4||t.store<1)return false;const P=this.pier(t);if(!P||this.away(t)<6||Math.hypot(p.x-P.pier.x,p.y-P.pier.y)>4)return false;const c=Folk.lctx(Folk.idx(p)),th=Folk.danger(p);if(th)return false;
    if(p.hunger>.45){const k=Math.min(t.store,p.hunger-.1);t.store-=k;p.hunger-=k}if(p.thirst>.45)p.thirst=.1;if(p.warmth<.5)p.warmth=.5;
    if(c.night||c.storm||p.energy<.2||p.state==='sleep'&&p.energy<.8){if(p.state!=='sleep')Folk.set(p,'sleep');return true}return this.job(p,t)},
  job(p,t){if(!t.yardCrew||!t.yardCrew.includes(p.id)||!t.yard)return false;const y=t.yard,K=SHIPS[y.k];
    if(y.got.wood>=K.cost.wood*Math.min(1,y.work/K.work+.25)&&y.work<K.work){const P=this.pier(t);if(!P)return false;const q=P.pier,a=(p.id*2.4)%6.283;let x=q.x-q.dx*.3+Math.cos(a)*.9,Y=q.y-q.dy*.3+Math.sin(a)*.9;if(!Folk.ok(x,Y)){x=q.x;Y=q.y}Folk.set(p,'shipbuild',x,Y);return true}
    if(y.got.wood<K.cost.wood){const tr=Settle.tree(p,t);if(tr){Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tree=tr;p.yardW=1;return true}}return false},
  work(p,t,dt){if(p.state!=='shipbuild')return false;if(!Folk.arrived(p,.7))return true;const y=t.yard;if(!y){Folk.done(p);return true}const K=SHIPS[y.k];if((p.stT%1.1)<dt)p.lunge=.32;
    if(y.work<K.work*Math.min(1,y.got.wood/K.cost.wood+.02)){const P=this.pier(t);y.work+=dt*(.8+(p.skill.build||0)*.7)*Tech.build(t)*(P&&P.lv>=4?1.33:1);y.last=W.time;p.skill.build=Math.min(1,(p.skill.build||0)+dt*.0008)}else Folk.done(p);
    if(y.work>=K.work&&(y.got.metal||0)>=(K.cost.metal||0)-.01&&(y.got.cloth||0)>=(K.cloth||0)-.01)this.launch(t,y);if(p.stT>COMMIT.shipbuild)Folk.done(p);return true},
  NAMES:['wolf','bear','eagle','moon','sun','star','storm','wind','fish','deer','spirit','stone','fire','mother','home','river','mountain','rain'],
  name(t){const L=t.lang,A=this.NAMES.filter(w=>L.lex[w]),used=new Set(this.of(t).map(s=>s.name));for(let k=0;k<14;k++){const w=A[Math.floor(Math.random()*A.length)]||'water',n=cap(k<7?L.lex[w]:Lang.join(L.lex[w],L.lex.water||L.lex.sea||''));if(!used.has(n))return[n,w]}return['The '+t.name,'home']},
  launch(t,y){const K=SHIPS[y.k];t.yard=null;t.yardT=W.time+DAY*2;const s=this.make(t,y.k,y.x,y.y);const first=!(t.shipsBuilt||0);t.shipsBuilt=(t.shipsBuilt||0)+1;
    if(first)Folk.event(t,'The '+t.name+' launched their first boat, the '+s.name+'.','sea');else if(K.use!=='fish')Folk.event(t,Social.an(K.name.toLowerCase()).replace(/^a/,'A')+', the '+s.name+' ("'+s.mean+'"), was launched at '+t.camp.name+'.','sea');
    if(!this['first_'+K.use]){this['first_'+K.use]=1;History.add(t,'The '+t.name+' launched the '+s.name+': the first '+(K.use==='fish'?'boat':K.use==='war'?'warship':'ship to cross open water')+' in the world.','sea')}DV.emit('shipLaunched',t,s);return s},
  make(t,k,x,y){const[n,w]=this.name(t),K=SHIPS[k],s={id:this.nid++,tribe:t.id,k,name:n,mean:w,x,y,face:1,h:0,v:0,hp:1,st:'moored',crew:[],pass:[],load:{},prov:0,t0:0,built:W.time,trips:0,caught:0,sunk:0,cap:0,fire:0,job:null,path:null,pi:0,wk:[],ph:Math.random()*6};this.ships.push(s);return s},
  /* a free place by the pier, clear of the others as the eye sees them */
  slot(t,k,me){const P=this.pier(t),K=SHIPS[k];if(!P){const h=this.haven(t);return h||[t.camp.x,t.camp.y]}const q=P.pier,H=this.head(P),L=PIER_ART[P.skin]||4.5,T=[],S=this.ships.filter(s=>s!==me&&!s.dead&&(s.st==='moored'||s.st==='board')&&Math.hypot(s.x-H[0],s.y-H[1])<20),w0=K.len*SHIP_BIG;
    for(let dy=-10;dy<=10;dy+=.8)for(let dx=-10;dx<=10;dx+=.8){const x=H[0]+dx,y=H[1]+dy;if(!this.open(x,y)||!this.open(x+1.2,y-1.2)||!this.open(x-1.2,y+1.2))continue;const u=(x-y-q.x+q.y)*ISO_C,v=(x+y-q.x-q.y)*ISO_C/2;
      /* off the deck: the pier as a line on the screen */
      let bad=0;for(let k=0;k<=5&&!bad;k++){const a=q.dx*L*k/5,b=q.dy*L*k/5,pu=(a-b)*ISO_C,pv=(a+b)*ISO_C/2;if(Math.abs(u-pu)<w0*.5+.35&&v-pv>-.75&&v-pv<1.1)bad=1}if(bad)continue;
      for(const s of S){const su=(s.x-s.y-q.x+q.y)*ISO_C,sv=(s.x+s.y-q.x-q.y)*ISO_C/2;if(Math.abs(u-su)<(w0+this.K(s).len*SHIP_BIG)*.5+.2&&Math.abs(v-sv)<1.15){bad=1;break}}if(bad)continue;T.push([Math.hypot(dx,dy)+Math.random()*.4,x,y])}
    T.sort((a,b)=>a[0]-b[0]);return T.length?[T[0][1],T[0][2]]:(this.water(H[0],H[1],10)||H)},
  /* ---------- who goes aboard ---------- */
  hands(t,ppl,n,o){o=o||{};const P=this.pier(t),c=P?P.pier:t.camp,rg=Eco.region(c.x,c.y);return ppl.filter(p=>p.age>=15&&p.age<58&&p.hp>.6&&!(p.preg>.15)&&!p.sick&&!p.ship&&!p.mc&&!p.trap&&!p.trade&&!p.away&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.war&&!p.novice&&p.id!==t.chief&&p.energy>(o.any?.2:.4)&&p.hunger<.8&&p.state!=='carried'&&!/^(shaman|elder|soldier|smith|scribe|herder|infant|child)$/.test(p.role)&&!(p.role==='farmer'&&!o.war&&(Farm.sowing(t)||seasonAt()===2))&&(!o.war||War.able(p,t))&&!(t.craftCrew||[]).includes(p.id)&&!(t.yardCrew||[]).includes(p.id)&&Math.hypot(p.x-c.x,p.y-c.y)<26&&Eco.region(p.x,p.y)===rg)
      .sort((a,b)=>o.war?War.str(b,t)-War.str(a,t):(b.role==='fisher')-(a.role==='fisher')||(Math.hypot(a.x-c.x,a.y-c.y)/7|0)-(Math.hypot(b.x-c.x,b.y-c.y)/7|0)||(b.sailed||0)-(a.sailed||0)||(b.skill.fish||0)-(a.skill.fish||0)).slice(0,n)},
  /* a voyage begins: the crew is called, takes food, and walks to the pier */
  send(t,s,job,C,Q){s.job=job;s.crew=C.map(p=>p.id);s.pass=(Q||[]).map(p=>p.id);s.st='board';s.t0=W.time;s.cap=(C.slice().sort((a,b)=>(b.sailed||0)+b.trait.lead-(a.sailed||0)-a.trait.lead)[0]||{}).id||0;const m=C.length+s.pass.length,days=job.days||1;s.prov=Math.min(m*.7*days,Math.max(0,t.store*.3));t.store-=s.prov;
    for(const p of C.concat(Q||[])){Folk.drop(p);p.carry=0;p.inside=0;p.ship=s.id;p.aboard=0;p.commit=0;p.think=0;Folk.done(p)}return s},
  people(s){const L=[];for(const id of s.crew)L.push(Folk.byId.get(id));for(const id of s.pass)L.push(Folk.byId.get(id));return L.filter(p=>p&&!p.dead&&p.ship===s.id)},
  /* a person who belongs to a ship: true when the ship decides for them */
  hand(p){const s=this.get(p.ship);if(!s||s.dead){this.release(p);return false}if(p.aboard)return true;if(p.war)return false;
    const th=Folk.danger(p);if(th&&Math.hypot(th.x-p.x,th.y-p.y)<2.6)return false;if(p.thirst>.7||p.hunger>.85)return false;
    /* a war band just landed gathers on the beach before it marches */
    if(s.job&&s.job.stage==='ashore'&&s.job.fl&&!s.job.fl.go){if(p.state!=='idle')Folk.set(p,'idle',p.x,p.y);return true}
    if(s.job&&s.job.stage==='ashore'&&s.job.kind==='timber'&&this.lumber(p,s))return true;
    const g=this.gate(s);if(!g){this.release(p);return false}if(Math.hypot(p.x-g[0],p.y-g[1])<1.1){this.board(p,s);return true}
    if(p.state!=='toship'||p.stT>12)Folk.set(p,'toship',g[0],g[1]);return true},
  /* where people step aboard: the end of the pier, or the beach they landed on */
  gate(s){if(s.beach)return s.beach;const t=Folk.tribes.get(s.tribe),P=t&&this.pier(t);if(!P)return null;const q=P.pier,k=Math.max(1,Math.floor((PIER_ART[P.skin]||4.5)-1));return[q.x+q.dx*k,q.y+q.dy*k]},
  board(p,s){p.aboard=1;p.inside=-1;p.state='aboard';p.stT=0;p.commit=1e9;p.path=null;p.moving=0;p.x=s.x;p.y=s.y;p.tx=p.x;p.ty=p.y},
  release(p,x,y){p.ship=0;p.aboard=0;p.inside=0;p.commit=0;p.think=0;p.stT=0;p.path=null;if(p.state==='aboard'||p.state==='toship')p.state='idle';if(x!=null){p.x=p.tx=x;p.y=p.ty=y}},
  /* everyone off, at the pier or on the shore */
  ashore(s,L,at){const g=at||this.gate(s)||this.beach(s.x,s.y,9);for(const p of L){if(!g){Folk.die(p,'lost at sea');continue}let x=g[0]+(Math.random()-.5)*.7,y=g[1]+(Math.random()-.5)*.7;if(!Folk.ok(x,y)){x=g[0];y=g[1]}this.release(p,x,y)}},
  /* ---------- the harbour master: which ship does what (every quarter day) ---------- */
  fleet(t,ppl){const P=this.pier(t),S=this.of(t);if(!P||!S.length)return;const hr=hourAt(),n=ppl.length,days=Econ.days(t,n),wx=Env.weatherAt(Eco.idx(P.pier)),storm=!!wx.shelter,H=this.haven(t);if(!H||t.moving)return;
    const hunted=this.ships.some(o=>!o.dead&&o.st!=='moored'&&this.K(o).atk&&this.K(o).use==='war'&&Math.hypot(o.x-H[0],o.y-H[1])<15&&War.enemy(t,Folk.tribes.get(o.tribe)));
    /* people of ours on another shore with no way home: a boat goes for them */
    const lost=this.stranded(t,ppl);if(lost)for(const s of S){if(s.st!=='moored'||s.hp<.5||this.K(s).pass+this.K(s).crew[1]<3)continue;const w=this.water(lost.x,lost.y,20,this.body(H[0],H[1]));if(!w)break;const g=this.beach(w[0],w[1],9,Eco.region(lost.x,lost.y));if(!g)break;const C=this.hands(t,ppl,this.K(s).crew[0],{any:1});if(C.length<this.K(s).crew[0])break;
      this.send(t,s,{kind:'fetch',x:w[0],y:w[1],g,reg:Eco.region(lost.x,lost.y),days:3,stage:'out'},C);t.fetchT=W.time+DAY*3;Folk.event(t,'The '+s.name+' went to bring '+lost.name+' home from a far shore.','sea');break}
    for(const s of S){if(s.st!=='moored')continue;const K=this.K(s);if(Math.hypot(s.x-H[0],s.y-H[1])>24){const q=this.slot(t,s.k,s);s.x=q[0];s.y=q[1]}
      /* the hull: worn by years and weather, mended with wood */
      s.wear=(W.time-s.built)/(YEAR*(K.big?26:K.use==='fish'?15:19));if(s.hp<1&&(t.res.wood||0)>1+(t.craftW||0)){const d=Math.min(1-s.hp,.14);s.hp+=d;t.res.wood-=d*K.cost.wood*.35}
      if(s.wear>1&&Math.random()<.12){this.scrap(t,s);continue}if(s.hp<.55||storm&&K.sea<.9||W.time<(s.rest||0))continue;
      if(K.use==='war'){if(this.warJob(t,ppl,s,H,hunted))continue;continue}
      if(hunted)continue;
      if(K.hold>=9&&days>1.5&&hr>=4.5&&hr<=14&&this.timber(t,ppl,s,H))continue;if(K.use==='voyage'&&days>1.6&&this.voyage(t,ppl,s,H,days))continue;
      if(K.use==='voyage'&&K.catch&&days<24||K.use==='fish'){if(!(hr<4.5||hr>14&&K.range<60&&this.away(t)<=5||days>(K.use==='fish'?40:24)&&Math.random()>.62)){const C=this.hands(t,ppl,K.crew[1]);const g=C.length>=K.crew[0]&&this.ground(t,s,H);if(g){
        const long=K.range>=60||this.away(t)>5?1:0;   /* a harbour far from the village: they stay out over night rather than walk there and back every day */
        this.send(t,s,{kind:'fish',x:g[0],y:g[1],days:long?2.2:.8,long,stage:'out'},C);continue}}}
      /* a cog with nothing to fish for carries goods */
      if(K.hold>=9&&t.knows.sailing&&days>2.5&&hr>=4.5&&hr<=14)this.trade(t,ppl,s,H,days)}},
  stranded(t,ppl){if((t.fetchT||0)>W.time||t.moving)return null;const r=Eco.region(t.camp.x,t.camp.y);return ppl.find(p=>!p.ship&&!p.aboard&&!p.war&&!p.trade&&!p.away&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.mc&&p.age>=6&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>9&&Eco.region(p.x,p.y)>=0&&Eco.region(p.x,p.y)!==r&&!(p.strand&&W.time-p.strandAt<DAY*.4)&&this.land(p.x,p.y)!==this.land(t.camp.x,t.camp.y))},
  scrap(t,s){s.dead=1;const K=this.K(s);t.res.wood=(t.res.wood||0)+K.cost.wood*.3;Folk.event(t,'The old '+K.name.toLowerCase()+' '+s.name+' was broken up at '+t.camp.name+' after '+Math.round((W.time-s.built)/YEAR)+' years and '+s.trips+' voyages.','sea')},
  voyage(t,ppl,s,H,days){const n=ppl.length;if(W.time-(t.colT||0)>YEAR*2.5&&n>=24&&days>2.5&&this.colony(t,ppl,s,H))return true;
    const ch=Object.keys(t.chart||{}).length,due=W.time-(t.expT||-1e9)>YEAR*(ch<10?.8:1.6);if(due&&this.explore(t,ppl,s,H))return true;if(this.trade(t,ppl,s,H,days))return true;return false},
  /* ---------- exploring ---------- */
  SEC:16,sec(x,y){return(y/16|0)*64+(x/16|0)},
  chart(t,x,y){const C=t.chart||(t.chart={}),k=this.sec(x,y);if(C[k])return 0;C[k]=1;return 1},
  /* birds, driftwood, a cloud that does not move: sailors feel where land lies beyond the horizon */
  signs(t,X,Y){const me=this.land(t.camp.x,t.camp.y);for(const[a,b]of[[0,0],[7,0],[-7,0],[0,7],[0,-7]]){const x=X+a,y=Y+b;if(x<3||y<3||x>W.N-3||y>W.N-3)continue;const l=this.land(x,y);if(l>=0&&l!==me&&this.G.lsize[l]>60&&!(t.lands||[]).some(q=>q.l===l))return 14}return 0},
  explore(t,ppl,s,H){const K=this.K(s),C=t.chart||{},b=this.body(H[0],H[1]),m=Math.ceil(W.N/16),shy=t.edgeFear||0,Q=[];let best=null,bs=-1e9;
    for(let y=0;y<m;y++)for(let x=0;x<m;x++){if(C[y*64+x])continue;const X=x*16+8,Y=y*16+8,d=Math.hypot(X-H[0],Y-H[1]);if(d>K.range*1.1)continue;const w=this.water(X,Y,8,b);if(!w)continue;const rim=this.rim(w[0],w[1])<this.EDGE()+5;if(rim&&Math.random()<shy)continue;const v=-d*.22+Math.random()*30-(rim?4:0)+this.signs(t,X,Y);if(shy>=.7)Q.push([v,w]);else if(v>bs){bs=v;best=w}}
    if(shy>=.7){Q.sort((a,b)=>b[0]-a[0]);const q=Q.slice(0,5).find(q=>this.route(H[0],H[1],q[1][0],q[1][1],0,1));best=q?q[1]:null}
    t.expT=W.time;if(!best)return false;const L=this.hands(t,ppl,K.crew[1]);if(L.length<K.crew[0]){t.expT=W.time-YEAR*1.4;return false}
    const dy=Math.min(9,2+K.range/60);this.send(t,s,{kind:'explore',x:best[0],y:best[1],days:dy,stage:'out',legs:3+Math.floor(K.range/70),found:0,lands:[],met:[]},L);
    const cp=Folk.byId.get(s.cap);if((t.voyages=(t.voyages||0)+1)<=3||Math.random()<.3)Folk.event(t,(cp?cp.name:'A crew')+' sailed from '+t.camp.name+' in the '+s.name+' to see what lies beyond the known waters.','sea');return true},
  next(t,s){const K=this.K(s),C=t.chart||{},m=Math.ceil(W.N/16),b=this.body(s.x,s.y),shy=t.edgeFear||0,H=this.haven(t);let best=null,bs=-1e9;for(let y=0;y<m;y++)for(let x=0;x<m;x++){if(C[y*64+x])continue;const X=x*16+8,Y=y*16+8,d=Math.hypot(X-s.x,Y-s.y);if(d>60||H&&Math.hypot(X-H[0],Y-H[1])>K.range)continue;const w=this.water(X,Y,8,b);if(!w)continue;if(this.rim(w[0],w[1])<this.EDGE()+5&&Math.random()<shy)continue;const v=-d+Math.random()*14+this.signs(t,X,Y);if(v>bs){bs=v;best=w}}return best},
  /* what the lookout sees */
  look(t,s){const J=s.job;J.found=(J.found||0)+this.chart(t,s.x,s.y);const me=this.land(t.camp.x,t.camp.y),G=this.grid();t.lands=t.lands||[];
    for(let k=0;k<14;k++){const a=k/14*6.283+W.time*.37,r=3+((k*7)%6)*2.1,x=s.x+Math.cos(a)*r,y=s.y+Math.sin(a)*r;if(x<3||y<3||x>W.N-3||y>W.N-3)continue;this.chart(t,x,y);const l=this.land(x,y);if(l<0||G.lsize[l]<30)continue;
      if(l===me){if(Math.hypot(x-t.camp.x,y-t.camp.y)<45||t.lands.some(q=>q.home&&Math.hypot(q.x-x,q.y-y)<34)||t.lands.length>14)continue;t.lands.push({l,x,y,home:1,name:Folk.placeName(t,'sea'),at:W.time});continue}
      if(t.lands.some(q=>q.l===l&&Math.hypot(q.x-x,q.y-y)<40)||t.lands.length>22)continue;const known=t.lands.find(q=>q.l===l),big=G.lsize[l]>900?'land':G.lsize[l]>160?'island':'small island',nm=known?known.name:Folk.placeName(t,big==='land'?'mountain':'sea');t.lands.push({l,x,y,name:nm,big,at:W.time});if(known)continue;
      J.lands.push(nm);const cp=Folk.byId.get(s.cap),first=!Object.values(this.seen||(this.seen={})).includes(l);this.seen[t.id+'-'+l]=l;Folk.event(t,'From the '+s.name+' '+(cp?cp.name:'the lookout')+' sighted an unknown '+big+' and named it '+nm+'.','sea');if(cp)Folk.note(cp,'Discovered '+nm);if(big==='land'&&first)History.add(t,'The '+t.name+' sailed to an unknown land across the sea and named it '+nm+'.','sea')}
    for(const o of Folk.tribes.values()){if(o===t||(t.met||{})[o.id]||Math.hypot(o.camp.x-s.x,o.camp.y-s.y)>15||!o.members.size)continue;(t.met||(t.met={}))[o.id]=W.time;(o.met||(o.met={}))[t.id]=W.time;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d<34&&Way.joined(o.camp.x,o.camp.y,t.camp.x,t.camp.y))continue;J.met.push(o.name);
      const seen=o.seaSeen;o.seaSeen=1;t.seaSeen=1;const kin=t.lang.family&&t.lang.family===o.lang.family;Folk.event2(t,o,seen?'The '+s.name+' of the '+t.name+' put in at '+o.camp.name+' for the first time. '+(kin?'The two peoples found that they half understood each other':['The '+o.name+' brought water and fruit down to the shore','They parted with a cup and a promise to come again','The children of '+o.camp.name+' ran along the beach until the sail was gone'][(s.id+o.id)%3])+'.':'The '+s.name+' of the '+t.name+' came to the shore of '+o.camp.name+'. The '+o.name+' had never seen such people'+(kin?', yet some of their words were alike':'')+': gifts were laid on the sand.','sea');Migrate.rel(t,o,6);Migrate.rel(o,t,6)}},
  home(t,s){const J=s.job,D=Math.max(1,Math.round((W.time-s.t0)/DAY));if(J.kind!=='explore')return;const g=J.found||0;t.bank=(t.bank||0)+Math.min(60,g*2+J.lands.length*10+J.met.length*8);if(typeof Statecraft!=='undefined')Statecraft.mem(t,'merchants',3);
    if(J.lands.length||J.met.length||g>=5)Folk.event(t,'The '+s.name+' came home after '+D+' days with '+g+' new waters on its chart'+(J.lands.length?', and word of '+J.lands.join(' and '):'')+(J.met.length?(J.lands.length?' and of':', and word of')+' the '+J.met.join(' and the '):'')+'.','sea')},
  /* ---------- timber from over the water: where the woods at home are gone, a boat fetches it from a wooded shore ---------- */
  wood(x,y,r){const V=W.veg,N=W.N;let n=0;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const X=(x|0)+dx,Y=(y|0)+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const a=V.cell[Y*N+X];if(a)for(const q of a)if(!q.dead&&!DV.trees[q.d].prop&&q.s>=.72&&!DV.trees[q.d].fruit)n++}return n},
  timber(t,ppl,s,H){if(W.time<(t.timberT||0)||!W.veg||!W.veg.cell||(t.res.wood||0)>9||Trade.short(t,'wood')<3)return false;t.timberT=W.time+DAY*1.5;const K=this.K(s),b=this.body(H[0],H[1]),R=Math.min(80,K.range*.75),T=[...Folk.tribes.values()];let best=null,bs=0;
    const old=t.timberAt&&W.time-t.timberAt.t<YEAR*2?[t.timberAt]:[];for(let k=0;k<44;k++){const o=k===0&&old[0],a=Math.random()*6.283,r=9+Math.sqrt(Math.random())*(R-9),x=o?o.x:H[0]+Math.cos(a)*r,y=o?o.y:H[1]+Math.sin(a)*r,w=this.water(x,y,4,b);if(!w||this.rim(w[0],w[1])<this.EDGE()+3)continue;const g=this.beach(w[0],w[1],4);if(!g||T.some(q=>q!==t&&Math.hypot(q.camp.x-g[0],q.camp.y-g[1])<15)||Math.hypot(g[0]-t.camp.x,g[1]-t.camp.y)<16)continue;const n=this.wood(g[0],g[1],5);if(n<9)continue;const v=Math.min(30,n)/(12+Math.hypot(w[0]-H[0],w[1]-H[1]));if(v>bs){bs=v;best={w,g}}}
    if(!best)return false;const C=this.hands(t,ppl,K.crew[1]);if(C.length<K.crew[0])return false;const d=Math.hypot(best.w[0]-H[0],best.w[1]-H[1]);this.send(t,s,{kind:'timber',x:best.w[0],y:best.w[1],g:best.g,days:2+d/30,stage:'out',war:0},C);
    if(!t.timberAt)Folk.event(t,'There is little timber left round '+t.camp.name+': the '+s.name+' sailed to cut wood on a far shore.','sea');t.timberAt={x:best.g[0],y:best.g[1],t:W.time};return true},
  /* the crew ashore: axes among the trees by the beach, and the logs carried down to the ship */
  lumber(p,s){const J=s.job,g=J.g,K=this.K(s);if(p.carry>.05&&p.carryKind==='wood'){if(Math.hypot(p.x-g[0],p.y-g[1])<1.3){s.load.wood=(s.load.wood||0)+p.carry;p.carry=0;p.carryKind='';p.think=0}else if(p.state!=='toship'||p.stT>12)Folk.set(p,'toship',g[0],g[1]);return true}
    if(J.go||p.state==='chop'&&p.tree&&!p.tree.dead)return!J.go;const V=W.veg,N=W.N,reg=Eco.region(g[0],g[1]);let b=null,bd=1e9;for(let dy=-9;dy<=9;dy++)for(let dx=-9;dx<=9;dx++){const X=(g[0]|0)+dx,Y=(g[1]|0)+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const a=V.cell[Y*N+X];if(a)for(const q of a){if(q.dead||q.s<.72||DV.trees[q.d].prop||DV.trees[q.d].fruit)continue;const d=dx*dx+dy*dy+(q.x-p.x)**2*.4+(q.y-p.y)**2*.4;if(d<bd&&Folk.ok(q.x+.45,q.y+.1)&&Eco.region(q.x+.45,q.y+.1)===reg){bd=d;b=q}}}
    if(!b){J.go=1;return false}Folk.set(p,'chop',b.x+(b.x<p.x?.45:-.45),b.y+.1);p.tree=b;p.yardW=0;return true},
  /* ---------- trade and passage ---------- */
  meet(t,o,H){const h=this.haven(o);if(!h||this.body(h[0],h[1])!==this.body(H[0],H[1]))return null;return h},
  trade(t,ppl,s,H,days){if(W.time<(t.seaTradeT||0)||!Trade.ok(t))return false;t.seaTradeT=W.time+DAY*1.2;if(typeof Plague!=='undefined'&&Plague.closed(t))return false;const K=this.K(s);let best=null;const land=o=>Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y);
    for(const o of Folk.tribes.values()){if(o===t||!Trade.ok(o)||typeof Plague!=='undefined'&&Plague.closed(o)||War.enemy(t,o)||Diplomacy.pact(t,o,'embargo')||Polity.feud(t,o)||Statecraft.rel(t,o)<-30)continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>K.range||d<16&&land(o))continue;if(!land(o)&&!(t.met||{})[o.id]&&!(t.colony&&t.colony.of===o.id||o.colony&&o.colony.of===t.id)&&d>30)continue;const h=this.meet(t,o,H);if(!h)continue;
      for(const k1 in TRADE_VAL){const s1=Trade.surplus(t,k1),w1=Trade.short(o,k1);if(s1<.8||w1<.5||Commerce.ban(t,o,k1))continue;for(const k2 in TRADE_VAL){if(k2===k1||Commerce.ban(o,t,k2))continue;const s2=Trade.surplus(o,k2),w2=Trade.short(t,k2);if(s2<.5||w2<.4)continue;const v=Math.min(s1*TRADE_VAL[k1],w1*TRADE_VAL[k1],s2*TRADE_VAL[k2],w2*TRADE_VAL[k2],K.hold*1.6);if(v<2.2)continue;const sc=v*(1+((t.ties||{})[o.id]||0)*.06)/(1+d/90);if(!best||sc>best.sc)best={o,h,k1,k2,v,sc}}}}
    if(!best)return this.passage(t,ppl,s,H,days);const C=this.hands(t,ppl,K.crew[0]+1);if(C.length<K.crew[0])return false;const a1=best.v/TRADE_VAL[best.k1],a2=best.v/TRADE_VAL[best.k2];Trade.add(t,best.k1,-a1);
    this.send(t,s,{kind:'trade',to:best.o.id,k1:best.k1,a1,k2:best.k2,a2,x:best.h[0],y:best.h[1],days:3,stage:'out'},C,Math.random()<.35?this.leavers(t,ppl,best.o,Math.min(4,K.pass)):[]);return true},
  /* those who want to try their luck elsewhere: a family from a hungry people, young people without land or partner */
  leavers(t,ppl,o,n){if(o.members.size>=Urban.limit(o,Folk.member(o))||n<1)return[];const hungry=Econ.days(t,ppl.length)<1,pull=hungry||Urban.pull(o)>Urban.pull(t)+.6;if(!pull)return[];const ok=p=>p&&!p.dead&&!p.ship&&!p.war&&!p.trade&&!p.away&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.mc&&!p.trap&&p.id!==t.chief&&p.id!==t.shaman&&!(p.preg>.6)&&p.state!=='carried';
    if(hungry){const a=ppl.filter(p=>ok(p)&&p.age>=18&&p.age<50&&p.hunger>.4)[0];if(!a)return[];const F=[a],b=Folk.byId.get(a.partner);if(ok(b)&&b.tribe===t.id)F.push(b);for(const p of ppl)if(ok(p)&&!F.includes(p)&&p.age>=3&&p.age<16&&(p.mother===a.id||p.father===a.id))F.push(p);return F.slice(0,n)}
    if(t.members.size<20)return[];return ppl.filter(p=>ok(p)&&p.age>=16&&p.age<30&&!p.partner&&!/^(smith|scribe)$/.test(p.role)).slice(0,Math.min(n,3))},
  passage(t,ppl,s,H,days){if(days>.9||Math.random()>.5)return false;let best=null,bs=1.6;for(const o of Folk.tribes.values()){if(o===t||War.enemy(t,o)||Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))continue;const h=this.meet(t,o,H),d=Econ.days(o);if(h&&d>bs&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<this.K(s).range){bs=d;best=[o,h]}}
    if(!best)return false;const Q=this.leavers(t,ppl,best[0],this.K(s).pass),C=this.hands(t,ppl,this.K(s).crew[0],{any:1});if(!Q.length||C.length<this.K(s).crew[0])return false;const c=C.filter(p=>!Q.includes(p));if(c.length<1)return false;this.send(t,s,{kind:'trade',to:best[0].id,k1:'',a1:0,k2:'',a2:0,x:best[1][0],y:best[1][1],days:2,stage:'out'},c,Q);
    Folk.event(t,Q[0].name+(Q.length>1?' and '+(Q.length-1)+' more':'')+' took passage on the '+s.name+' to seek a living among the '+best[0].name+'.','sea');return true},
  barter(t,s){const J=s.job,o=Folk.tribes.get(J.to);s.load={};
    if(!o||War.enemy(t,o)){s.load[J.k1]=J.a1;return}
    /* the passengers go ashore */
    const Q=s.pass.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.ship===s.id);if(Q.length){const g=this.gateOf(o)||this.beach(s.x,s.y,9);if(g){for(const p of Q){this.release(p,g[0],g[1]);Folk.join(p,o);p.home=0;Folk.done(p);Folk.note(p,'Came over the sea to live with the '+o.name)}Folk.roles(o);s.pass=[];this.ferried=(this.ferried||0)+Q.length;Folk.event2(o,t,Q[0].name+(Q.length>1?' and '+(Q.length-1)+' more':'')+' of the '+t.name+' stepped ashore at '+o.camp.name+' from the '+s.name+' and stayed.','life')}}
    if(!J.k1)return;const can=Math.max(0,Math.min(J.a2,Trade.have(o,J.k2)-Trade.need(o,J.k2)*.9)),got=can>=J.a2*.25?can:0,give=got?Math.min(J.a1,got*TRADE_VAL[J.k2]/TRADE_VAL[J.k1]):0;
    if(J.a1-give>.01)s.load[J.k1]=J.a1-give;if(!got)return;s.load[J.k2]=(s.load[J.k2]||0)+got;Trade.add(o,J.k1,give);Trade.add(o,J.k2,-got);const ty=t.ties||(t.ties={}),oy=o.ties||(o.ties={});ty[o.id]=(ty[o.id]||0)+1;oy[t.id]=(oy[t.id]||0)+1;t.stats.trades=(t.stats.trades||0)+1;o.stats.trades=(o.stats.trades||0)+1;t.seaTrades=(t.seaTrades||0)+1;Migrate.rel(t,o,2);Migrate.rel(o,t,2);
    if((t.era||1)>=3)t.treasury=(t.treasury||0)+Math.min(6,got*TRADE_VAL[J.k2]*.12);const m=(t.seaTo||(t.seaTo={}));m[o.id]=(m[o.id]||0)+1;
    if(m[o.id]===1||m[o.id]%8===0)Folk.event2(t,o,'The '+s.name+' of the '+t.name+' unloaded '+Math.round(give)+' of '+TRADE_NAME[J.k1]+' at '+o.camp.name+' and took on '+Math.round(got)+' of '+TRADE_NAME[J.k2]+'.','economy');
    if(!this.firstTrade){this.firstTrade=1;History.add(t,'The first trade over the sea in the world: the '+t.name+' and the '+o.name+'.','sea')}},
  gateOf(o){const P=this.pier(o);return P?[P.pier.x,P.pier.y]:null},
  /* ---------- colonies ---------- */
  colonies(t){return[...Folk.tribes.values()].filter(o=>o.colony&&o.colony.of===t.id)},
  shoreSite(t,s){let best=null,bs=.7;const T=[...Folk.tribes.values()],me=this.land(t.camp.x,t.camp.y),K=this.K(s),b=this.haven(t),bb=b&&this.body(b[0],b[1]);
    for(const L of t.lands||[]){if(W.time-(L.bad||-1e9)<YEAR*5)continue;let any=0;for(let k=0;k<26;k++){const a=Math.random()*6.283,r=2+Math.random()*13,x=L.x+Math.cos(a)*r,y=L.y+Math.sin(a)*r;if(x<14||y<14||x>W.N-14||y>W.N-14||W.H[(y|0)*W.N+(x|0)]<W.sea)continue;const d=Math.hypot(x-t.camp.x,y-t.camp.y);if(d>K.range||d<34&&this.land(x,y)===me)continue;if(T.some(o=>Math.hypot(o.camp.x-x,o.camp.y-y)<17))continue;
        const w=this.water(x,y,13,bb);if(!w||this.rim(w[0],w[1])<this.EDGE()+3)continue;const v=Folk.siteScore(x,y,t)-d*.004+(this.land(x,y)!==me?.5:0);if(v>bs){const g=this.beach(w[0],w[1],8,Eco.region(x,y));if(g){bs=v;best={x:(x|0)+.5,y:(y|0)+.5,w,g,L};any=1}}else if(v>0)any=1}if(!any)L.bad=W.time}
    return best},
  colony(t,ppl,s,H){const K=this.K(s);if(K.pass<6||!(t.lands||[]).length||this.colonies(t).length>=((t.era||1)>=3?4:2)||War.of(t).length)return false;const S=this.shoreSite(t,s);t.colT=W.time-YEAR*1.7;if(!S)return false;
    const ok=p=>p&&!p.dead&&!p.ship&&!p.war&&!p.trade&&!p.away&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.mc&&!p.trap&&p.id!==t.chief&&p.id!==t.shaman&&p.tribe===t.id&&!(p.preg>.75),max=Math.min(K.pass,Math.floor(ppl.length*.36)),go=[],add=p=>{if(!ok(p)||go.includes(p)||go.length>=max)return;go.push(p);for(const k of p.kids){const c=Folk.byId.get(k);if(ok(c)&&c.age<14&&go.length<max&&!go.includes(c))go.push(c)}};
    const lead=ppl.filter(p=>ok(p)&&p.age>=20&&p.age<48&&p.partner&&p.hp>.6).sort((a,b)=>b.trait.lead+b.trait.brave*.5-a.trait.lead-a.trait.brave*.5)[0];if(!lead)return false;add(lead);add(Folk.byId.get(lead.partner));for(const p of ppl.filter(p=>p.age>=17&&p.age<42&&p.hp>.6).sort(()=>Math.random()-.5)){if(go.length>=max)break;add(p);const q=Folk.byId.get(p.partner);if(q)add(q)}
    if(go.length<6||go.filter(p=>p.age>=15).length<4)return false;const C=this.hands(t,ppl.filter(p=>!go.includes(p)),K.crew[0]+1);if(C.length<K.crew[0])return false;t.colT=W.time;
    const give={};for(const k of['seed','tools','wood','grain','hides']){const x=Math.min((t.res[k]||0)*.35,k==='wood'?8:k==='seed'?4:k==='grain'?20:5);if(x>.1){t.res[k]-=x;give[k]=x}}const food=t.store*.22;t.store-=food;
    this.send(t,s,{kind:'colony',x:S.w[0],y:S.w[1],site:[S.x,S.y],g:S.g,name:S.L.name,lead:lead.id,give,food,days:5,stage:'out'},C,go);
    Folk.event(t,lead.name+' and '+(go.length-1)+' others went aboard the '+s.name+' with seed, tools and their children, to settle in '+S.L.name+'.','sea');return true},
  settle(t,s){const J=s.job,L=s.pass.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.ship===s.id);s.pass=[];const back=()=>{s.pass=L.map(p=>p.id)};if(L.length<3){back();return false}
    const T=[...Folk.tribes.values()].some(o=>o!==t&&Math.hypot(o.camp.x-J.site[0],o.camp.y-J.site[1])<12);let g=J.g&&Folk.ok(J.g[0],J.g[1])?J.g:this.beach(s.x,s.y,9);if(T||!g||Folk.siteScore(J.site[0],J.site[1])<-5){back();return false}
    for(const p of L)this.release(p,g[0]+(Math.random()-.5)*.4,g[1]+(Math.random()-.5)*.4);const lead=Folk.byId.get(J.lead),rel=Object.assign({},t.rel||{}),nt=Folk.spawnTribe(J.site[0],J.site[1],0,t,L);if(!nt){for(const p of L){p.ship=s.id;this.board(p,s)}back();return false}
    if(lead&&!lead.dead&&nt.members.has(lead.id)&&nt.chief!==lead.id){nt.chief=lead.id;nt.rulers=[{id:lead.id,name:lead.name,clan:lead.clan,from:W.time,to:0}]}
    nt.clans=t.clans.slice();nt.culture=Object.assign({},t.culture);nt.store=J.food+s.prov*.5;s.prov*=.5;Econ.res(nt);for(const k in J.give)nt.res[k]=(nt.res[k]||0)+J.give[k];nt.moving=1;nt.lastMove=W.time;nt.colony={of:t.id,name:J.name,at:W.time,mother:t.name};nt.chart=Object.assign({},t.chart);nt.met=Object.assign({},t.met||{},{[t.id]:W.time});nt.edgeFear=t.edgeFear||0;(t.met||(t.met={}))[nt.id]=W.time;(t.ties||(t.ties={}))[nt.id]=3;(nt.ties||(nt.ties={}))[t.id]=3;Migrate.rel(t,nt,30);Migrate.rel(nt,t,30);
    for(const p of L){Folk.dress(p,nt);Folk.done(p);Folk.note(p,'Crossed the sea to settle in '+J.name)}t.splitAt=W.time;if((t.era||1)>=3)Polity.onSplit(t,nt);t.cols=(t.cols||0)+1;this.cols=(this.cols||0)+1;
    Folk.event2(t,nt,'The settlers from '+t.camp.name+' landed in '+J.name+' and founded '+nt.camp.name+', '+(nt.overlord===t.id?'a colony':'a daughter village')+' of the '+t.name+' across the sea.','sea');History.add(t,'The '+t.name+' founded '+nt.camp.name+' in '+J.name+(this.cols===1?': the first settlement ever made from the sea.':', across the sea.'),'sea');DV.emit('colony',t,nt);return true},
  /* a colony that has grown strong may refuse to pay any longer */
  free(o){const c=o.colony,t=c&&Folk.tribes.get(c.of);if(!c||c.free)return;if(!t||o.overlord!==c.of){if(!t){c.free=W.time;o.overlord=o.overlord===c.of?0:o.overlord}return}const y=(W.time-c.at)/YEAR,n=o.members.size;if(y<7||n<26)return;const mood=(o.content==null?.6:o.content),p=.02+(n>t.members.size*.8?.05:0)+(mood<.45?.05:0)+y*.001;if(Math.random()>p)return;c.free=W.time;o.overlord=0;
    const calm=Statecraft.rel(t,o)>10;Folk.event2(o,t,'After '+Math.round(y)+' years the people of '+o.camp.name+' would send no more tribute over the sea. '+(calm?'The '+t.name+' let them go as friends.':'The '+t.name+' called it treason.'),'politics');if(!calm){Migrate.rel(t,o,-30);Migrate.rel(o,t,-20)}History.add(o,'The colony of '+o.camp.name+' became a free people.','politics')},
  /* ---------- war at sea ---------- */
  foes(t){return typeof War==='undefined'?[]:[...Folk.tribes.values()].filter(o=>o!==t&&War.enemy(t,o))},
  carriers(t){return this.of(t).filter(s=>s.st==='moored'&&s.hp>.55&&this.K(s).pass+this.K(s).crew[1]>=7).sort((a,b)=>(this.K(b).use==='war')-(this.K(a).use==='war')||this.K(b).pass+this.K(b).crew[1]-this.K(a).pass-this.K(a).crew[1])},
  /* can a reach b with a war band over the sea? */
  reach(a,b){const H=this.haven(a);if(!H||!this.pier(a))return null;const h=this.meet(a,b,H);if(!h)return null;const d=Math.hypot(h[0]-H[0],h[1]-H[1]);return this.of(a).some(s=>this.K(s).pass+this.K(s).crew[1]>=7&&this.K(s).range>d)?h:null},
  warJob(t,ppl,s,H,hunted){const K=this.K(s),F=this.foes(t);if(!F.length&&!hunted){/* in peace: a turn about the home waters now and then, and an escort for the chart */if(Math.random()<.04&&K.crew[0]<=ppl.length*.2){const C=this.hands(t,ppl,K.crew[0]);if(C.length>=K.crew[0]){const a=Math.random()*6.283,w=this.water(H[0]+Math.cos(a)*18,H[1]+Math.sin(a)*18,8,this.body(H[0],H[1]));if(w&&this.rim(w[0],w[1])>this.EDGE()+4){this.send(t,s,{kind:'patrol',x:w[0],y:w[1],days:1.4,stage:'out',until:DAY*.7},C);return true}}}return false}
    let g=null;if(hunted)g=H;else for(const o of F){const h=this.haven(o);if(h&&this.body(h[0],h[1])===this.body(H[0],H[1])&&Math.hypot(h[0]-H[0],h[1]-H[1])<K.range&&(this.of(o).length||Math.random()<.4)){g=h;break}}
    if(!g||!hunted&&Math.random()>.5)return false;const C=this.hands(t,ppl,K.crew[1],{war:1,any:hunted});if(C.length<Math.max(2,K.crew[0]*.6))return false;
    this.send(t,s,{kind:'patrol',x:g[0],y:g[1],days:3.5,stage:'out',until:hunted?DAY*.8:DAY*1.8,war:1},C);if(!hunted&&!((t.seaWarT||0)>W.time)){t.seaWarT=W.time+YEAR;Folk.event(t,'The '+s.name+' put to sea to hunt the ships of the enemy.','war')}return true},
  /* a war band goes over the sea (War.launch) */
  invade(w,a,b){const h=this.reach(a,b),H=this.haven(a);if(!h)return false;const S=this.carriers(a).filter(s=>this.K(s).range>Math.hypot(h[0]-H[0],h[1]-H[1])).slice(0,4);if(!S.length)return false;const cap=S.reduce((n,s)=>n+this.K(s).crew[1]+this.K(s).pass,0),F=War.band(a,cap).filter(p=>!p.ship&&!p.mc&&!p.trap&&Math.hypot(p.x-a.camp.x,p.y-a.camp.y)<30);if(F.length<4)return false;
    const g=this.beach(h[0],h[1],9,Eco.region(b.camp.x,b.camp.y))||this.beach(h[0],h[1],9);if(!g)return false;const fl={id:w.id+':'+Math.round(W.time),w:w.id,att:a.id,def:b.id,t0:W.time,n:0,up:0};let i=0,used=0;
    for(const s of S){if(i>=F.length||F.length-i<2&&used)break;const K=this.K(s),m=K.crew[1]+K.pass,L=F.slice(i,i+m);i+=m;if(!L.length)break;const need=Math.min(L.length,K.crew[1]);used++;fl.n++;this.send(a,s,{kind:'raid',x:h[0]+(used-1)*2.2,y:h[1]-(used-1)*2.2,g,fl,days:4,stage:'out',war:1},L.slice(0,need),L.slice(need));if(!this.open(s.job.x,s.job.y)){s.job.x=h[0];s.job.y=h[1]}}
    w.next=W.time+DAY*6;w.sea=(w.sea||0)+1;const ld=F[0];Folk.event2(a,b,ld.name+' embarked '+Math.min(F.length,cap)+' warriors of the '+a.name+' on '+(used===1?'the '+S[0].name:used+' ships')+' and set course for '+b.camp.name+'.','war');return true},
  /* the band is on the beach */
  landed(t,s){const J=s.job,fl=J.fl,w=War.list.find(q=>q.id===fl.w),a=t,b=Folk.tribes.get(fl.def),L=this.people(s);s.beach=J.g;for(const p of L){this.release(p,J.g[0]+(Math.random()-.5)*.8,J.g[1]+(Math.random()-.5)*.8);if(!Folk.ok(p.x,p.y)){p.x=p.tx=J.g[0];p.y=p.ty=J.g[1]}p.ship=s.id;p.shore=1}J.stage='ashore';J.at=W.time;fl.up++;fl.F=(fl.F||[]).concat(L.map(p=>p.id))},
  storm(fl,t){const w=War.list.find(q=>q.id===fl.w),b=Folk.tribes.get(fl.def);fl.go=1;const F=(fl.F||[]).map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.tribe===t.id);if(!w||w.over||!b||F.length<1||w.battle){fl.done=1;return}w.battles++;const side=t.id===w.a?'a':'b',al=(side==='a'?w.allyA:w.allyB).map(i=>Folk.tribes.get(i)).filter(Boolean),dl=(side==='a'?w.allyB:w.allyA).map(i=>Folk.tribes.get(i)).filter(Boolean),lead=F.find(p=>t.council&&p.id===t.council.marshal)||F.slice().sort((x,y)=>y.trait.brave-x.trait.brave)[0];
    Folk.event2(t,b,F.length+' warriors of the '+t.name+' waded ashore at '+b.camp.name+'.','war');
    if(War.near(b)){const B={w,att:t.id,def:b.id,side,F:F.map(p=>p.id),D:new Set(),H:new Set(),start:W.time,phase:'march',lead:lead.id,inCamp:0,bonusA:al.reduce((s,o)=>s+War.power(o)*.15,0),bonusD:dl.reduce((s,o)=>s+War.power(o)*.15,0),dead:{att:0,def:0},rally:0};w.battle=B;War.battles.push(B);for(const p of F){if(p.aboard){p.aboard=0;p.inside=0;p.state='idle'}p.war={B,side:'att'};Folk.done(p);p.think=0}}
    else War.reckon(w,t,b,F,al,dl,lead)},
  /* ---------- a fight between ships ---------- */
  hostile(s,o){if(s===o||o.dead||o.tribe===s.tribe||o.st==='sink'||o.st==='kraken')return false;const a=Folk.tribes.get(s.tribe),b=Folk.tribes.get(o.tribe);return!!(a&&b&&War.enemy(a,b))},
  aim(s){let best=null,bd=13*13;for(const o of this.ships){if(!this.hostile(s,o))continue;const d=(o.x-s.x)**2+(o.y-s.y)**2*1+(o.st==='moored'?60:0);if(d<bd){bd=d;best=o}}return best},
  shoot(s,o,dt){const K=this.K(s),d=Math.hypot(o.x-s.x,o.y-s.y);s.cool=(s.cool||0)-dt;if(d>K.reach||s.cool>0)return;const men=this.people(s).length;s.cool=2.6-Math.min(1.1,men*.09);const t=Folk.tribes.get(s.tribe),hit=Math.random()<.72-d*.045-(o.v||0)*.06,kind=K.shot==='fire'||K.shot==='stone'&&Math.random()<.35?'fire':K.shot||'bolt';
    this.shots.push({x0:s.x,y0:s.y,x1:o.x+(hit?0:(Math.random()-.5)*3),y1:o.y+(hit?0:(Math.random()-.5)*3),t:0,T:.35+d*.09,k:kind,to:o.id,by:s.id,hit,p:K.atk*(.6+Math.random()*.8)*(.55+Math.min(1,men/K.crew[1])*.6)*(t?Mining.might(t):1)})},
  strike(o,p,kind,by){const K=this.K(o);o.hp-=p/K.hp;o.shake=1;if(typeof FX!=='undefined'&&FX.near(o.x,o.y)){FX.puff(o.x,o.y,.8,{r:.3,grow:3,life:1,a:.5,tone:'mid'});FX.splash(o.x+(Math.random()-.5)*2,o.y,1.6)}
    if(kind==='fire'&&Math.random()<.4||o.hp<.4&&Math.random()<.25)o.fire=Math.max(o.fire||0,.4);
    if(Math.random()<p*.8){const L=this.people(o);if(L.length){const v=L[Math.floor(Math.random()*L.length)];if(Math.random()<.45){const s=this.get(by),e=s&&Folk.tribes.get(s.tribe);Folk.die(v,'killed in a fight at sea'+(e?' against the '+e.name:''));this.tally(s,o,1)}else v.hp=Math.max(.2,v.hp-.3)}}
    if(o.hp<=0){const s=this.get(by);this.sink(o,s?'sunk by the '+s.name:'sunk');if(s){s.sunk++;this.tally(s,o,0,1)}}},
  tally(s,o,men,ship){const a=s&&Folk.tribes.get(s.tribe),b=Folk.tribes.get(o.tribe),w=a&&b&&War.at(a,b);if(!w)return;const side=a.id===w.a;if(men)w.dead[side?'b':'a']=(w.dead[side?'b':'a']||0)+men;if(ship)w.score+=side?.5:-.5},
  boardShip(s,o){const A=this.people(s),B=this.people(o),t=Folk.tribes.get(s.tribe),b=Folk.tribes.get(o.tribe),K=this.K(o);const pa=A.reduce((x,p)=>x+War.str(p,t),0),pb=B.reduce((x,p)=>x+War.str(p,b),0)*(this.K(o).use==='war'?1.2:.8);if(pa<pb*1.15||Math.random()>.5)return false;
    let k=0;for(const p of B){if(Math.random()<.3){Folk.die(p,'killed when the '+o.name+' was boarded');k++}}const P=B.filter(p=>!p.dead);this.tally(s,o,k,1);const g=b&&(this.gateOf(b)||[b.camp.x,b.camp.y]);for(const p of P){this.release(p,g&&g[0],g&&g[1]);Folk.note(p,'Was taken with the '+o.name+' and put ashore for a ransom')}
    Folk.event2(t,b,'The crew of the '+s.name+' boarded the '+o.name+' of the '+(b?b.name:'enemy')+' and took it'+(k?'; '+k+' of its crew were killed':'')+'.','war');if(b)b.shipsTaken=(b.shipsTaken||0)+1;s.prizes=(s.prizes||0)+1;
    const m=A.filter(p=>p.id!==s.cap).slice(0,Math.max(1,Math.min(K.crew[0],A.length>>1)));if(!m.length||this.of(t).length>=this.docks(t)+2){this.sink(o,'scuttled');return true}for(const p of m){s.crew=s.crew.filter(i=>i!==p.id);s.pass=s.pass.filter(i=>i!==p.id);p.ship=o.id}o.tribe=t.id;o.crew=m.map(p=>p.id);o.pass=[];o.cap=m[0].id;o.job={kind:'home',stage:'back'};o.fire=0;o.hp=Math.max(o.hp,.3);o.beach=null;this.goHome(t,o);return true},
  /* ---------- the end of a ship ---------- */
  sink(s,how){if(s.st==='sink'||s.st==='kraken'||s.dead)return;const was=s.st;s.st='sink';s.sinkT=0;s.how=how;s.path=null;const t=Folk.tribes.get(s.tribe),K=this.K(s),L=was==='moored'||was==='board'?[]:this.people(s).filter(p=>p.aboard);this.lost++;
    const g=this.beach(s.x,s.y,8),d=t?Math.hypot(s.x-t.camp.x,s.y-t.camp.y):99,mate=this.ships.find(o=>o!==s&&o.tribe===s.tribe&&!o.dead&&(o.st==='sail'||o.st==='work')&&Math.hypot(o.x-s.x,o.y-s.y)<9);let dead=0,safe=0;const hg=t&&(this.gateOf(t)||[t.camp.x,t.camp.y]);
    for(const p of L){const ch=(g?.55:.16)+(mate?.3:0)-(p.age<10?.2:0);if(Math.random()<ch){safe++;if(mate&&this.people(mate).length<this.K(mate).crew[1]+this.K(mate).pass+4){p.ship=mate.id;mate.pass.push(p.id);this.board(p,mate)}else{const at=g&&t&&Eco.region(g[0],g[1])===Eco.region(t.camp.x,t.camp.y)?g:hg;this.release(p,at&&at[0],at&&at[1]);p.hp=Math.max(.2,p.hp-.3);Folk.note(p,'Survived the loss of the '+s.name)}}else{dead++;Folk.die(p,'drowned when the '+s.name+' went down')}}
    if(t&&(was!=='moored'||K.use!=='fish'))Folk.event(t,'The '+s.name+' was '+how+(dead?'. '+dead+' drowned'+(safe?', '+safe+' were saved':'')+'.':L.length?'. Everyone aboard was saved.':'.'),K.use==='war'||/sunk by/.test(how)?'war':'sea')},
  /* ---------- the edge of the world ---------- */
  kraken(s,by){if(s.st==='kraken'||s.st==='sink'||s.dead)return;s.kr={t:0,st:'lurk',n:1+(s.id%4),by:by||0};s.st='kraken';for(const p of this.people(s))if(!p.aboard)this.release(p)},
  KT:{lurk:6,attack:9,drag:8},
  prey(s,dt){const k=s.kr;k.t+=dt;const t=Folk.tribes.get(s.tribe);
    if(k.st==='lurk'){s.v=Math.max(.12,(s.v||0)-dt*.25);const x=s.x+Math.cos(s.h)*s.v*dt,y=s.y+Math.sin(s.h)*s.v*dt;if(this.rim(x,y)>2&&this.open(x,y)){s.x=x;s.y=y}this.carry(s);if(k.t>this.KT.lurk){k.st='attack';k.t=0;s.v=0;const cp=Folk.byId.get(s.cap),n=this.people(s).length;Folk.event(null,'The kraken rose '+(k.by?'at a sign from above':'at the edge of the world')+' and seized the '+s.name+(t?' of the '+t.name:'')+', with '+(cp?cp.name+' and '+(n-1)+' others':n+' people')+' aboard.','sea')}return}
    if(k.st==='attack'){this.carry(s);s.hp=Math.max(.15,1-k.t/this.KT.attack);if(typeof FX!=='undefined'&&FX.near(s.x,s.y)&&Math.random()<dt*5)FX.splash(s.x+(Math.random()-.5)*4,s.y+(Math.random()-.5)*3,1.8);if(k.t>this.KT.attack){k.st='drag';k.t=0;
        const L=this.people(s);let sv=null;if(t&&L.length&&Math.random()<.3)sv=L[Math.floor(Math.random()*L.length)];for(const p of L)if(p!==sv)Folk.die(p,'taken by the kraken');if(sv){const g=this.gateOf(t)||[t.camp.x,t.camp.y];this.release(sv,g[0],g[1]);sv.hp=.3;sv.think=1}
        this.taken++;if(t){t.kraken=(t.kraken||0)+1;(t.overdue||(t.overdue=[])).push({n:s.name,at:W.time+DAY*(sv?2.5:4),sv:sv?sv.id:0,sn:sv?sv.name:''})}if(this.taken===1)History.add(t||null,'The kraken took the '+s.name+(t?' of the '+t.name:'')+' at the edge of the world. It was the first ship to go so far.','sea')}return}
    if(typeof FX!=='undefined'&&FX.near(s.x,s.y)&&Math.random()<dt*4)FX.splash(s.x+(Math.random()-.5)*4,s.y+(Math.random()-.5)*3,1.6);if(k.t>this.KT.drag+2)s.dead=1},
  /* a people learns that a ship is not coming back */
  news(t){if(!t.overdue||!t.overdue.length)return;const L=t.overdue.filter(o=>W.time>=o.at);if(!L.length)return;t.overdue=t.overdue.filter(o=>W.time<o.at);for(const o of L){const p=o.sv&&Folk.byId.get(o.sv);if(p&&p.tribe===t.id){t.edgeFear=1;Folk.event(t,p.name+' was found on the shore, more dead than alive, the only one left of the '+o.n+'. He speaks of arms as thick as trees, rising out of the sea at the end of the world.'.replace('He speaks',p.sex==='F'?'She speaks':'He speaks'),'sea');Folk.note(p,'Alone survived the kraken');Faith.feel(t,'water',1.4)}
      else{t.edgeFear=Math.min(1,(t.edgeFear||0)+.4);Folk.event(t,'The '+o.n+' never came home. '+(t.edgeFear>.7?'Nobody at '+t.camp.name+' wants to sail toward the end of the world any more.':'The people of '+t.camp.name+' still look out for its sail.'),'sea');Faith.feel(t,'water',.8)}
      for(const id in t.ties||{}){const q=Folk.tribes.get(+id);if(q)q.edgeFear=Math.max(q.edgeFear||0,(t.edgeFear||0)*.6)}}},
  /* ---------- under way ---------- */
  carry(s){for(const id of s.crew)this.keep(id,s);for(const id of s.pass)this.keep(id,s)},
  keep(id,s){const p=Folk.byId.get(id);if(!p||p.dead||p.ship!==s.id||!p.aboard)return;p.x=p.tx=s.x;p.y=p.ty=s.y;p.inside=-1;if(p.state!=='aboard'){p.state='aboard';p.stT=0}p.commit=1e9;p.moving=0;p.path=null;p.xw=null;p.thirst=Math.min(p.thirst,.35);if(p.warmth<.6)p.warmth=.6;if(p.energy<.45)p.energy=.45;if(p.hunger>.5){if(s.prov>.05){const k=Math.min(s.prov,p.hunger-.1);s.prov-=k;p.hunger-=k}else if((s.load.food||0)>.1){const k=Math.min(s.load.food,p.hunger-.1);s.load.food-=k;p.hunger-=k}}},
  shy(t){return!!t&&(t.edgeFear||0)>=.7},
  course(s,x,y,edge){s.path=this.route(s.x,s.y,x,y,edge,this.shy(Folk.tribes.get(s.tribe)));s.pi=0;return!!s.path},
  goHome(t,s){const J=s.job||(s.job={kind:'home'});J.stage='back';s.st='sail';s.beach=null;const at=this.pier(t)?this.slot(t,s.k,s):this.haven(t);if(!at||!this.course(s,at[0],at[1])){s.path=null;s.lostT=(s.lostT||0)+1;if(s.lostT>4){const L=this.people(s).filter(p=>p.aboard);this.ashore(s,L,[t.camp.x,t.camp.y]);s.dead=1}return}s.lostT=0},
  sailOn(s,dt){const P=s.path;if(!P||s.pi>=P.length)return true;const K=this.K(s),q=P[s.pi],dx=q[0]-s.x,dy=q[1]-s.y,d=Math.hypot(dx,dy);if(d<(s.pi===P.length-1?.25:1)){s.pi++;return s.pi>=P.length}
    const h=Math.atan2(dy,dx);let da=h-s.h;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;s.h+=Math.max(-dt*1.7,Math.min(dt*1.7,da));const wx=Env.weatherAt(Eco.idx(s)),st=wx.shelter,last=s.pi===P.length-1&&d<4,men=s.crew.length,vmax=K.spd*1.3*this.sail(s,s.h)*(.6+.4*s.hp)*(st?.65:1)*(last?Math.max(.25,d/4):1)*(Math.abs(da)>1?.45:1)*(K.oars?.7+.3*Math.min(1,men/K.crew[1]):1);
    s.v+=(vmax-s.v)*Math.min(1,dt*.9);const step=Math.min(s.v*dt,d),nx=s.x+dx/d*step,ny=s.y+dy/d*step;s.x=nx;s.y=ny;const u=dx-dy;if(Math.abs(u)>.4*d)s.face=u>0?1:-1;return false},
  /* the hull in a storm, and the sea carrying it off */
  weather(t,s,dt){const wx=Env.weatherAt(Eco.idx(s));if(!wx.shelter)return;const K=this.K(s),r=1-K.sea;s.hp-=dt*.0055*r*(1.2+Math.random());const a=this.wind();const x=s.x+Math.cos(a)*dt*.22*r,y=s.y+Math.sin(a)*dt*.22*r;if(this.open(x,y)){s.x=x;s.y=y}if(s.hp<=.02)this.sink(s,'lost in a storm')},
  step(dt){const E=this.EDGE();for(const s of this.ships){if(s.dead)continue;if(s.shake>0)s.shake=Math.max(0,s.shake-dt*1.6);
      if(s.st==='kraken'){this.prey(s,dt);continue}
      if(s.st==='sink'){s.sinkT+=dt;if(s.sinkT>13)s.dead=1;continue}
      const t=Folk.tribes.get(s.tribe);if(!t){if(s.st==='moored'||!this.people(s).length){s.dead=1;continue}const p=this.people(s)[0],o=p&&Folk.tribes.get(p.tribe);if(o){s.tribe=o.id}else{for(const q of this.people(s))this.release(q,...(this.beach(s.x,s.y,12)||[q.x,q.y]));s.dead=1}continue}
      if(s.fire>0){s.hp-=dt*.022;const L=this.people(s).length;s.fire+=dt*(.012-(s.st==='moored'?.05:L*.0045)*(Env.weatherAt(Eco.idx(s)).name==='Rain'?2:1));if(s.fire>1)s.fire=1;if(s.fire<=.04)s.fire=0;if(s.hp<=0){this.sink(s,'burned to the water and lost');continue}}
      if(s.st==='moored'){s.v=0;continue}
      if(s.st==='board'){this.boarding(t,s,dt);continue}
      this.weather(t,s,dt);if(s.st==='sink')continue;this.carry(s);
      /* nobody comes home from the edge */
      if(this.rim(s.x,s.y)<E){this.kraken(s);continue}
      const J=s.job;if(!J){this.goHome(t,s);continue}
      const men=this.people(s).filter(p=>p.aboard).length;if(!men&&J.stage!=='ashore'){s.adrift=(s.adrift||0)+dt;if(s.adrift>DAY*.5)this.sink(s,'lost without a living soul aboard');continue}
      if(this.K(s).atk&&(J.war||J.kind==='patrol'||J.kind==='raid')&&J.stage!=='ashore'&&this.fight(t,s,dt))continue;
      /* unarmed ships run from warships */
      if(!J.war&&J.stage!=='back'&&(s.chk=(s.chk||0)+dt)>1.5){s.chk=0;if(this.ships.some(o=>this.hostile(s,o)&&this.K(o).use==='war'&&o.st!=='moored'&&Math.hypot(o.x-s.x,o.y-s.y)<11)){this.goHome(t,s);continue}}
      this.run(t,s,J,dt)}
    for(let i=this.shots.length-1;i>=0;i--){const q=this.shots[i];q.t+=dt;if(q.t<q.T)continue;this.shots.splice(i,1);const o=this.get(q.to);if(q.hit&&o&&!o.dead&&o.st!=='sink'&&o.st!=='kraken'&&Math.hypot(o.x-q.x1,o.y-q.y1)<2.6)this.strike(o,q.p,q.k,q.by);else if(typeof FX!=='undefined'&&FX.near(q.x1,q.y1))FX.splash(q.x1,q.y1,1.5)}
    if(this.ships.some(s=>s.dead)){for(const s of this.ships)if(s.dead){for(const p of Folk.list)if(p.ship===s.id&&!p.dead)this.release(p);if(this.sel===s.id)this.sel=0}this.ships=this.ships.filter(s=>!s.dead)}},
  boarding(t,s,dt){const L=this.people(s),on=L.filter(p=>p.aboard),wait=W.time-s.t0,K=this.K(s),C=s.crew.filter(id=>{const p=Folk.byId.get(id);return p&&!p.dead&&p.ship===s.id&&p.aboard}).length;this.carry(s);
    if(on.length===L.length&&L.length||wait>DAY*(s.job.kind==='fish'?.14:.5)&&C>=K.crew[0]&&on.length>=L.length*(s.job.kind==='fish'?.3:.6)||wait>DAY*(.8+this.away(t)*.035)){for(const p of L)if(!p.aboard)this.release(p);s.crew=s.crew.filter(id=>Folk.byId.get(id)?.ship===s.id);s.pass=s.pass.filter(id=>Folk.byId.get(id)?.ship===s.id);
      if(!s.crew.length&&s.pass.length){s.crew=s.pass.splice(0,K.crew[0])}
      if(s.job.kind==='fish'&&!s.job.long&&hourAt()>14.5&&hourAt()<23||s.crew.length<Math.min(K.crew[0],2)||!s.path&&!this.course(s,s.job.x,s.job.y,s.job.kind==='explore'&&!this.shy(t))){this.cancel(t,s);return}
      s.st='sail';s.t0=W.time;s.trips++;t.seaTrips=(t.seaTrips||0)+1;for(const p of on)p.sailed=(p.sailed||0)+1}},
  cancel(t,s){const J=s.job||{};this.ashore(s,this.people(s).filter(p=>p.aboard));for(const p of this.people(s))this.release(p);if(J.kind==='trade'&&J.k1)Trade.add(t,J.k1,J.a1);if(J.kind==='colony'){for(const k in J.give)t.res[k]=(t.res[k]||0)+J.give[k];t.store+=J.food}t.store+=s.prov;s.prov=0;s.job=null;s.crew=[];s.pass=[];s.st='moored';s.path=null;s.rest=W.time+DAY*.6;s.beach=null},
  run(t,s,J,dt){const K=this.K(s),out=(W.time-s.t0)/DAY;
    if(J.stage==='ashore'){this.wait(t,s,J,dt);return}
    if(s.st==='work'){this.fish(t,s,J,dt);return}
    if(J.kind==='explore'){s.lk=(s.lk||0)+dt;if(s.lk>1){s.lk=0;this.look(t,s);if(J.stage!=='back'&&(s.prov<this.people(s).length*.3||out>J.days||s.hp<.45)){this.goHome(t,s);return}}}
    else if((s.lk=(s.lk||0)+dt)>3){s.lk=0;if(t.knows.sailing)this.chart(t,s.x,s.y);if(J.kind!=='raid'&&J.stage!=='back'&&J.stage!=='ashore'&&(s.hp<.4||out>(J.days||2)*2.2)){this.goHome(t,s);return}}
    if(J.stage==='back'&&!s.path){this.goHome(t,s);return}
    if(!this.sailOn(s,dt))return;
    if(J.stage==='back'){this.arrive(t,s);return}
    switch(J.kind){
      case'fish':s.st='work';J.stage='nets';J.t=0;break;
      case'trade':J.stay=(J.stay||0)+dt;s.v=0;if(J.stay<4/(this.docks(t)>=6?2:1)){return}this.barter(t,s);this.goHome(t,s);break;
      case'explore':{J.legs--;const q=J.legs>0&&s.prov>this.people(s).length*.7&&s.hp>.6?this.next(t,s):null;if(!q||!this.course(s,q[0],q[1],!this.shy(t)))this.goHome(t,s);break}
      case'colony':if((J.stay=(J.stay||0)+dt)<3){s.v=0;return}if(!this.settle(t,s)){J.failed=1;const l=(t.lands||[]).find(q=>q.name===J.name);if(l)l.bad=W.time;Folk.event(t,'The settlers aboard the '+s.name+' found no place to stay in '+J.name+' and turned back.','sea')}this.goHome(t,s);break;
      case'patrol':if((J.stay=(J.stay||0)+dt)>J.until){this.goHome(t,s);return}{const a=Math.random()*6.283,w=this.water(J.x+Math.cos(a)*9,J.y+Math.sin(a)*9,6,this.body(s.x,s.y));if(w&&this.rim(w[0],w[1])>this.EDGE()+3)this.course(s,w[0],w[1])}break;
      case'raid':this.landed(t,s);break;
      case'timber':s.beach=J.g;J.stage='ashore';J.at=W.time;{let k=0;for(const p of this.people(s)){this.release(p,J.g[0]+(Math.random()-.5)*.5,J.g[1]+(Math.random()-.5)*.5);if(!Folk.ok(p.x,p.y)){p.x=p.tx=J.g[0];p.y=p.ty=J.g[1]}p.ship=s.id;k++}}break;
      case'fetch':{/* they did not sit still: they have come down to the shore that lies nearest home */const q=Folk.member(t).filter(p=>!p.ship&&!p.war&&Eco.region(p.x,p.y)===J.reg).sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y))[0];if(!q){this.goHome(t,s);break}if(Math.hypot(q.x-J.g[0],q.y-J.g[1])>11&&(J.re=(J.re||0)+1)<6){const w=this.water(q.x,q.y,20,this.body(s.x,s.y)),g=w&&this.beach(w[0],w[1],9,J.reg);if(g&&Math.hypot(w[0]-s.x,w[1]-s.y)>4&&this.course(s,w[0],w[1])){J.g=g;J.x=w[0];J.y=w[1];break}}}
        s.beach=J.g;J.stage='ashore';J.at=W.time;for(const p of Folk.member(t))if(!p.ship&&!p.war&&Eco.region(p.x,p.y)===J.reg&&Math.hypot(p.x-J.g[0],p.y-J.g[1])<34&&s.pass.length<K.pass+2){Folk.drop(p);p.carry=0;p.inside=0;p.ship=s.id;p.aboard=0;s.pass.push(p.id);Folk.done(p)}break;
      default:this.goHome(t,s)}},
  /* nets out */
  fish(t,s,J,dt){const K=this.K(s),i=this.fcell(s.x,s.y),R=this.richness()[i]||0,L=s.crew.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.ship===s.id);J.t+=dt;s.v+=(.1-s.v)*dt;s.h+=Math.sin(W.time*.4+s.ph)*dt*.2;const x=s.x+Math.cos(s.h)*s.v*dt,y=s.y+Math.sin(s.h)*s.v*dt;if(this.open(x,y)&&this.rim(x,y)>this.EDGE()+2){s.x=x;s.y=y}else s.h+=2;
    const sk=L.reduce((a,p)=>a+.5+(p.skill.fish||0),0),g=dt*.85*K.catch*sk*R*this.stock[i]*(t.knows.nets?1.35:1)*(seasonAt()===3?.7:1);s.load.food=(s.load.food||0)+g;s.caught+=g;this.stock[i]=Math.max(.02,this.stock[i]-g/(150*Math.max(.2,R)));if(typeof FX!=='undefined'&&Math.random()<dt*.5&&FX.near(s.x,s.y))FX.splash(s.x+(Math.random()-.5)*1.6,s.y+.6,.8);
    const hr=hourAt(),full=s.load.food>=K.hold,H=this.haven(t),far=H?Math.hypot(H[0]-s.x,H[1]-s.y)/K.spd/1.2:0,long=J.long;if(full||!long&&(hr>19.3-far/DAY*24||hr<4)||W.time-s.t0>DAY*(long?K.range>=60?2.4:1.7:1.2)||Env.weatherAt(Eco.idx(s)).shelter&&K.sea<.75||s.hp<.4){for(const p of L)p.skill.fish=Math.min(1,(p.skill.fish||0)+.02);this.goHome(t,s);return}
    if(!J.quar&&J.t>3){J.quar=1;const o=this.ships.find(q=>q.tribe!==t.id&&q.st==='work'&&Math.hypot(q.x-s.x,q.y-s.y)<6),q=o&&Folk.tribes.get(o.tribe);if(q){/* two peoples on one bank: nets cross, words follow */Migrate.rel(t,q,-3);Migrate.rel(q,t,-3);if(Math.random()<.12)Folk.event2(t,q,'The crews of the '+s.name+' and the '+o.name+' cut each other\'s nets in a quarrel over the fishing grounds.','sea')}}
    if(this.stock[i]*R<.05&&J.t>6){const q=this.ground(t,s,[s.x,s.y]);if(q&&Math.hypot(q[0]-s.x,q[1]-s.y)<K.range*.5&&!J.moved){J.moved=1;s.st='sail';J.stage='out';if(!this.course(s,q[0],q[1]))this.goHome(t,s)}else this.goHome(t,s)}},
  /* the ships lie off the beach while the band fights ashore */
  wait(t,s,J,dt){s.v=0;if(J.kind==='timber'){const L=this.people(s),w=s.load.wood||0,far=(W.time-J.at)/DAY,storm=Env.weatherAt(Eco.idx(s)).shelter;for(const p of L)if(!p.aboard){if(p.hunger>.5&&s.prov>.05){const k=Math.min(s.prov,p.hunger-.1);s.prov-=k;p.hunger-=k}if(p.thirst>.5)p.thirst=.1}if(!L.length||w>=Math.min(this.K(s).hold,16)||far>1.4||storm)J.go=1;if(J.go&&(L.every(p=>p.aboard)||(J.lv=(J.lv||0)+dt)>DAY*.5)){for(const p of L)if(!p.aboard){if(p.carry>0&&p.carryKind==='wood'){s.load.wood=(s.load.wood||0)+p.carry;p.carry=0}this.board(p,s)}this.goHome(t,s)}return}
    if(J.kind==='fetch'){const L=this.people(s);if(L.every(p=>p.aboard)||W.time-J.at>DAY*2.3){for(const p of L)if(!p.aboard&&Math.hypot(p.x-J.g[0],p.y-J.g[1])>6)this.release(p);else if(!p.aboard)this.board(p,s);this.goHome(t,s)}return}
    const fl=J.fl,w=War.list.find(q=>q.id===fl.w);if(!fl.go&&(fl.up>=fl.n||W.time-J.at>DAY*.4||!this.ships.some(o=>o!==s&&o.job&&o.job.fl&&o.job.fl.id===fl.id&&o.job.stage==='out'&&o.st!=='sink'&&!o.dead)))this.storm(fl,t);
    const L=this.people(s);if(!fl.go||L.some(p=>p.war))return;J.leave=(J.leave||0)+dt;if(L.every(p=>p.aboard)||J.leave>DAY*.5){for(const p of L)if(!p.aboard)this.board(p,s);for(const p of L)p.shore=0;J.war=1;this.goHome(t,s)}},
  arrive(t,s){const J=s.job||{},P=this.pier(t);s.v=0;for(const k in s.load){const v=s.load[k];if(!(v>0))continue;if(k==='food'){t.store+=v;t.inflow=(t.inflow||0)+v;t.stats.fish=(t.stats.fish||0)+v;t.seaFish=(t.seaFish||0)+v;Econ.flow(t,'food',v)}else Trade.add(t,k,v)}
    if(J.kind==='timber'&&(s.load.wood||0)>1)t.seaWood=(t.seaWood||0)+s.load.wood;if(J.kind==='fish'&&(s.load.food||0)>8&&!t.bigCatch){t.bigCatch=1;Folk.event(t,'The '+s.name+' came in low in the water with '+Math.round(s.load.food)+' meals of fish.','sea')}
    if(J.kind==='colony'&&J.failed){for(const k in J.give)t.res[k]=(t.res[k]||0)+J.give[k];t.store+=J.food}this.home(t,s);t.store+=s.prov;s.prov=0;s.load={};this.ashore(s,this.people(s),this.gate(s)||[t.camp.x,t.camp.y]);
    s.crew=[];s.pass=[];s.job=null;s.path=null;s.beach=null;s.rest=W.time+DAY*(this.K(s).use==='fish'?.15:1.2);s.st='moored';if(!P){const h=this.haven(t);if(!h)s.dead=1}},
  fight(t,s,dt){s.aimT=(s.aimT||0)-dt;let o=s.foe&&this.get(s.foe);if(s.aimT<=0){s.aimT=1;o=this.aim(s);s.foe=o?o.id:0}if(!o||o.dead||!this.hostile(s,o))return false;const K=this.K(s),d=Math.hypot(o.x-s.x,o.y-s.y);if(s.hp<.3&&s.job.stage!=='back'&&s.job.kind!=='raid'){this.goHome(t,s);return false}
    this.shoot(s,o,dt);if(s.job.kind==='raid'||s.job.stage==='back')return false;
    const D=(K.len+this.K(o).len)*.36;   /* hull to hull */
    /* ships of one side keep clear of each other */
    for(const q of this.ships)if(q!==s&&q.id!==o.id&&!q.dead&&q.st!=='moored'){const e=Math.hypot(q.x-s.x,q.y-s.y),m=(K.len+this.K(q).len)*.42;if(e<m&&e>.05){const x=s.x+(s.x-q.x)/e*dt*.7,y=s.y+(s.y-q.y)/e*dt*.7;if(this.open(x,y)&&this.rim(x,y)>this.EDGE()+1){s.x=x;s.y=y}}}
    if(d<D+.5){const close=(s.close=(s.close||0)+dt);if(K.ram&&!s.rammed&&s.v>.7){s.rammed=W.time;this.strike(o,K.ram*(.6+s.v*.4),'ram',s.id);s.v*=.2;return true}if(close>2.2){s.close=0;if(this.boardShip(s,o))return true}}else s.close=0;if(s.rammed&&W.time-s.rammed>9)s.rammed=0;
    /* close in, or keep at shooting distance; in open water only */
    const want=K.ram||this.K(o).use!=='war'?D:Math.max(D,K.reach*.7),a=Math.atan2(o.y-s.y,o.x-s.x)+(d<want?1.9:0);let da=a-s.h;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;s.h+=Math.max(-dt*1.9,Math.min(dt*1.9,da));s.v+=(K.spd*this.sail(s,s.h)*(.6+.4*s.hp)-s.v)*Math.min(1,dt);const x=s.x+Math.cos(s.h)*s.v*dt,y=s.y+Math.sin(s.h)*s.v*dt;if(this.open(x,y)&&this.rim(x,y)>this.EDGE()+1){s.x=x;s.y=y}else s.h+=dt*3;const u=Math.cos(s.h)-Math.sin(s.h);if(Math.abs(u)>.35)s.face=u>0?1:-1;s.path=null;if(!s.back2){s.back2=1}s.lost2=(s.lost2||0)+dt;if(s.lost2>40){s.lost2=0;this.goHome(t,s);return true}return true},
  /* ---------- the clock ---------- */
  tribe(t){const ppl=Folk.member(t);if(!t.camp||!ppl.length)return;this.news(t);if(t.colony)this.free(t);if(!t.knows||!t.knows.boats){return}this.yard(t,ppl);this.fleet(t,ppl)},
  tick(dt){if(dt<=0)return;const n=Math.max(1,Math.min(8,Math.ceil(dt/.3)));for(let k=0;k<n;k++)this.step(dt/n);
    this.acc+=dt;if(this.acc>=1){this.acc=0;this.decks();this.dry();for(const s of this.ships)if(s.st==='sail'&&!s.path&&s.job&&s.job.kind==='patrol'&&!s.foe){const t=Folk.tribes.get(s.tribe);if(t)this.goHome(t,s)}}
    this.qacc+=dt;if(this.qacc>=DAY/4){this.grow(this.qacc);this.qacc=0;Turns.go('sea',[...Folk.tribes.values()],DAY/6,t=>this.tribe(t));
      /* a pier whose water has gone */
      for(const b of Settle.list)if(b.kind==='pier'&&!b.abandoned&&b.pier){const q=b.pier,i=((q.y+q.dy*3)|0)*W.N+((q.x+q.dx*3)|0);if(W.H[i]>=W.sea){b.abandoned=W.time;b.tribe=0}}}},
};
DV.on('worldBuilt',()=>Sea.reset());
DV.on('terrainChanged',()=>{Sea.dirty=1;Sea.rich=null;Sea.prk=-1});
DV.on('simStep',sd=>{if(W&&Folk.tribes&&W.H)Sea.tick(sd)});
/* ---------- where the sea meets the rest ---------- */
{const D0=Folk.decide;Folk.decide=function(p){if(p.dead)return D0.apply(this,arguments);if(p.ship){if(Sea.hand(p))return}else if(p.tribe&&Sea.camp(p))return;return D0.apply(this,arguments)};
 const L0=Settle.leave;Settle.leave=function(t){for(const s of Sea.of(t))if(s.st==='moored'||s.st==='board'){if(s.st==='board')Sea.cancel(t,s);s.dead=1}t.yard=null;t.yardCrew=[];t.pierS=null;t.shoreS=null;return L0.apply(this,arguments)};
 const O0=Settle.door;Settle.door=function(b){return b.pier?[b.pier.x,b.pier.y]:O0.apply(this,arguments)};
 const F0=Settle.finish;Settle.finish=function(b,t){const r=F0.apply(this,arguments);if(b.pier){if(b.after){const o=this.byId.get(b.after);b.after=0;if(o&&!o.gone){const c=this.def(o).cost||{};for(const k in c)t.res[k]=(t.res[k]||0)+c[k]*.35;this.remove(o)}}Sea.decks(1);/* the ships make room for the new pier */for(const s of Sea.of(t))if(s.st==='moored'){const q=Sea.slot(t,s.k,s);s.x=q[0];s.y=q[1]}}return r};
 const V0=Settle.deliver;Settle.deliver=function(p,t){if(p.yardW&&p.carryKind==='wood'&&t.yard){const y=t.yard,K=SHIPS[y.k],g=Math.min(p.carry*(Tech.has(t,'wheel')?1.3:1),Math.max(0,K.cost.wood-y.got.wood));y.got.wood+=g;y.last=W.time;p.carry-=g/(Tech.has(t,'wheel')?1.3:1);p.yardW=0;if(p.carry<.05){p.carry=0;p.carryKind='';return}}p.yardW=0;return V0.apply(this,arguments)};
 const H0=Folk.shore;Folk.shore=function(p,t){const b=Math.random()<.6&&Sea.pier(t);if(!b&&t.pierS&&t.pierS.p&&t.pierS.at===t.camp.since&&Math.random()<.7){const q=t.pierS.p;for(let k=0;k<6;k++){const x=q.x+(Math.random()-.5)*(q.dy?5:1),y=q.y+(Math.random()-.5)*(q.dx?5:1);if(Folk.ok(x,y)&&Eco.atWater(Eco.idx({x,y})))return[x,y]}}
  if(b){const q=b.pier,L=Math.floor(PIER_ART[b.skin]||4.5),k=1+Math.floor(Math.random()*L);return[q.x+q.dx*k+(q.dy?(Math.random()<.5?-.3:.3):0),q.y+q.dy*k+(q.dx?(Math.random()<.5?-.3:.3):0)]}return H0.apply(this,arguments)};
 const A0=War.able;War.able=function(p,t){return!p.ship&&A0.apply(this,arguments)};
 /* a war needs a way to the enemy: by land, or in ships */
 const M0=War.motive;War.motive=function(a,b){const m=M0.apply(this,arguments);if(!m||Way.joined(a.camp.x,a.camp.y,b.camp.x,b.camp.y))return m;if(!Sea.reach(a,b))return null;m.score+=((a.shipsTaken||0)>0?8:0)-6;return m};
 const N0=War.launch;War.launch=function(w,att,def){if(!Way.joined(att.camp.x,att.camp.y,def.camp.x,def.camp.y)){if(!Sea.invade(w,att,def))w.next=W.time+DAY*(1+Math.random());return}return N0.apply(this,arguments)};
 /* lightning and other blows from the sky find ships too */
 const S0=Disaster.strike;Disaster.strike=function(x,y,I,R){for(const s of Sea.ships)if(!s.dead&&s.st!=='kraken'&&s.st!=='sink'&&Math.hypot(s.x-x,s.y-y)<Sea.K(s).len*.45){s.fire=Math.max(s.fire||0,.55);Sea.strike(s,.5*(I||1),'fire',0);if(R)Disaster.hit(R,'ships',1)}return S0.apply(this,arguments)};
}
/* the god can call the kraken from the deep */
Divine.add({id:'kraken',cat:'ruin',name:'Call the kraken',icon:'wave',target:'point',radius:false,intensity:[1,1,1],dom:'water',awe:1.6,
  desc:'Call the kraken from the deep to the ship nearest this place. It rises under the hull, wraps its arms round the masts and drags ship and crew down. (At the edge of the world it needs no calling.)',
  dur:.7,cost:o=>14,cool:.5,
  validate(T){return Sea.nearest(T.x+.5,T.y+.5)?null:'There is no ship near that place.'},
  apply(R,o,T){const s=Sea.nearest(T.x+.5,T.y+.5),t=Folk.tribes.get(s.tribe);Sea.kraken(s,1);Divine.note(R,'Something vast rose from the deep under the '+s.name+(t?' of the '+t.name:'')+'.');Divine.witness(R,s.x|0,s.y|0,6);return{dur:.7,sid:s.id}},
  end(E,R){DD.close(this,R,'a monster rising from the sea')}});
Sea.nearest=function(x,y){let b=null,bd=81;for(const s of this.ships){if(s.dead||s.st==='kraken'||s.st==='sink')continue;const d=(s.x-x)**2+(s.y-y)**2;if(d<bd){bd=d;b=s}}return b};

;
