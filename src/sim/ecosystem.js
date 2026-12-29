/* ---- src/sim/ecosystem.js ---- */
'use strict';
/* ===== Ecosystem: individual animals =====
   Every animal is its own entity with needs (hunger, thirst, energy, stamina, health), genes, family and a group.
   A finite state machine decides what it does from those needs and what it perceives around it:
     flee / defend / protect offspring > drink > eat (graze, forage, hunt, scavenge, fish) > sleep / hibernate >
     find a mate > follow the herd / pack / mother > migrate > explore
   Decisions run at intervals (shorter for animals on screen); movement and needs run every simulation step.
   Populations are limited by real food, water, predators, disease, weather and habitat capacity, not by counters.
   Hooks for civilizations: cls 'domestic', owner, tame, products, rideable; events animalBorn / animalDied. */
const SPECIES=DV.species;
const ANIMAL_CAP=3000;  /* the most animals the world holds at once (the simulation's cost grows with them); a new world starts with
   ANIMAL_START and the animals multiply toward this over time */
const ANIMAL_START=600;  /* a new world starts with about this many wild animals; predators are fewer still */
const ANIMAL_SPEED=.78;                     // global movement pace (1 = species speeds as listed)
const FOOD_PER_HUNGER=.05;                 // plant units eaten per unit of hunger per unit of body mass                       // hard safety limit; normal populations stay well below it
const GENES=['speed','size','life','cold','heat','disease','stamina','vision'];
const STATE_LABEL={idle:'Idle',explore:'Exploring',forage:'Looking for food',graze:'Grazing',eat:'Eating',feed:'Eating a carcass',drink:'Drinking',seekWater:'Looking for water',
  hunt:'Hunting',down:'Collapsed, badly wounded',flee:'Fleeing',protect:'Protecting offspring',defend:'Defending territory',sleep:'Sleeping',rest:'Resting',hibernate:'Hibernating',mate:'Courting',seekMate:'Searching for a mate',
  herd:'Following the group',follow:'Following its mother',migrate:'Migrating',home:'Returning to the burrow',fish:'Fishing',scavenge:'Scavenging',lurk:'Waiting for the hunters to leave their kill',takeoff:'Taking off',landing:'Landing',soar:'Soaring, watching the ground',fly:'Flying',circle:'Circling over a carcass',land:'Coming down to land',nest:'In the nest',walk:'Walking',pounce:'Pouncing on its prey',climb:'Up a tree',dead:'Dead',display:'Facing off a rival',fight:'Fighting a rival',mourn:'Grieving its young',roam:'Wandering, looking for a group'};
const NAME_A=['A','Be','Ca','Do','E','Fa','Gi','Ha','I','Ka','Lu','Ma','No','O','Pi','Ra','Se','Ta','U','Ve','Ya','Zo','Bri','Ke','Mi','Sa','Tor','El'];
const NAME_B=['ra','rin','lo','mi','dan','sha','ko','ru','lia','ven','tor','na','bel','dor','ka','sel','ni','ro','ta','vi'];
const gauss=()=>{let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2832*Math.random())};
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

/* every animal has all its fields from birth, in one order: objects of one shape are what the browser works with fastest
   (fields added one by one as an animal lives make a thousand different shapes). null = not known yet */
class Beast{constructor(){this.disp=undefined;const t=this;t.breed='';t.elM=0;t.elX=0;t.elY=0;t.elT=0;t.id=0;t.ani=0;t.x=0;t.y=0;t.face=0;t.age=0;t.hp=0;t.hunger=0;t.thirst=0;t.energy=0;t.stamina=0;t.preg=0;t.mate=0;t.cool=0;t.life=0;t.tgt=0;t.tx=0;t.ty=0;t.run=0;t.think=0;t.mother=0;t.father=0;t.group=0;t.born=0;t.gen=0;t.sick=0;t.anim=0;t.ph=0;t.moving=0;t.fx=0;t.fy=0;t.fail=0;t.tame=0;t.kills=0;t.bold=0;t.hum=0;t.sx=0;t.sy=0;t.dk=0;t.ndt=0;t.desT=0;t.stT=0;t.lag=0;t.vmT=0;t.vm=0;t.wade=0;t.v=0;t.run2=0;t.blk=0;t.aw=0;t.rcT=0;t.out=0;t.hid=0;t.grown=0;t.wfail=0;t.wantFish=0;t.lunge=0;t.keep=0;t.alS=0;t.alT=0;t.plT0=0;t.plC=0;t.rsk=0;t.callT=0;t.calm=0;t.noWay=0;t.bite=0;t.jink=0;t.hit=0;t.huntT=0;t.hd=0;t.charge=0;t.gT=0;t.bleed=0;t.chT0=0;t.frz=0;t.miss=0;t.cut=0;t.role=0;t.swT=0;t.vig=0;t.chT=0;t.chBy=0;t.fT=0;t.scT=0;t.rutT=0;t._f=0;t.plT=0;t.ctT=0;t.pxT=0;t.stum=0;t.lostT=0;t.wins=0;t.wlT=0;t.harem=0;t.inPlace=0;t.climbT=0;t.alt=0;t.flapNow=0;t.homeRock=0;t.flap=0;t.huntMiss=0;t.feedAt=0;t.gripT=0;t.fedT=0;t.rgA=0;t.mourn=0;t.grip=0;t.amb=0;t.pairId=0;t.wtH=0;t.rgT=0;t.flk=0;t.nestOf=0;t.nestId=0;t._air=0;t.lame=0;t.stk=0;t.cx=0;t.cy=0;t.circT=0;t.circA=0;t.tgtP=0;t.blS=0;t.blT=0;t.blR=0;t.blH=0;t.ntT=0;t.nomad=0;t.natal=0;t.rgn=0;t.grM=0;t.grA=0;t.spT=0;t.spx=0;t.spy=0;t.mhS=0;t.mhT=0;t.seen=0;t.man=0;t.failR=0;t.trT=0;t.barkT=0;t.mstr=0;t.led=0;t.eyeN=0;t.lk=0;t.sit=0;t.flkT=0;t.sp=null;t.g=null;t.kids=null;t.home=null;t.owner=null;t.mh=null;t.mvA=null;t.fat=null;t.grT=null;t.lkT=null;t.eye=null;t.eyeD=null;t.route=null;t.plE=null;t.pv=null;t.hx=null;t.hg=null;t.wpos=null;t.lurkC=null;t._an=null;t._q=null;t.mournAt=null;t.ambW=null;t.cache=null;t.raid=null;t.nick=null;t.rl=null;t.spId='';t.name='';t.sex='';t.state='';t.cls='';t.lastHurt='';t.next='';t.after='';t.fk='';t.kill='';}}
const Eco={
  list:[],blood:[],byId:new Map(),past:new Map(),corpses:[],groups:new Map(),nid:1,ngid:1,GS:4,sel:0,follow:0,selSp:'deer',cap:{},area:{},stats:null,acc:0,

  reset(){
    if(typeof Birds!=='undefined')Birds.reset();
    this.list=[];this.byId=new Map();this.past=new Map();this.corpses=[];this.blood=[];this.groups=new Map();this.nid=1;this.ngid=1;this.sel=0;this.follow=0;
    this.gw=Math.ceil(W.N/this.GS);this.terrain(0,0,W.N-1,W.N-1);this.desertMask();this.cells=Array.from({length:this.gw*this.gw},()=>[]);
    this.stats={births:0,deaths:0,cause:{},bornSp:{},diedSp:{},hist:[],histT:0,ever:{},base:{}};
    this.area={};for(const id in SPECIES){let a=0;for(let y=1;y<W.N;y+=2)for(let x=1;x<W.N;x+=2)a+=this.suit(SPECIES[id],y*W.N+x)*4;this.area[id]=a;this.cap[id]=Math.max(6,Math.round(a*SPECIES[id].dens*2.4))}
  },
  /* ---------- helpers ---------- */
  idx(a){return Math.min(W.N-1,Math.max(0,a.y|0))*W.N+Math.min(W.N-1,Math.max(0,a.x|0))},
  growth(a){return a.age>=a.sp.mature?1:.45+.55*a.age/a.sp.mature},
  juv(a){return a.age<a.sp.mature},
  mass(a){return a.sp.mass*this.growth(a)*a.g.size},
  preyKey(a){return this.juv(a)&&a.sp.juvenile?a.sp.juvenile:a.spId},
  /* the desert (and its oases): the wild animals of this world are not desert animals. They are not born there, never
     step into it of their own accord, and one that finds itself in it (a terrain edit, a chase) makes for the nearest
     land outside; after two days in it the heat and the thirst kill it. Species with desert:1 (later) live there. */
  dry(i){return this.DM?this.DM[i]===1:false},
  /* the desert as the animals know it: desert and oasis ground, and the green strips along the rivers that cross it
     (a Nile): cells where most of the land around (7x7) is desert */
  desertMask(){if(!Env.hk)return;const N=W.N,n=N*N,M=this.DM&&this.DM.length===n?this.DM:(this.DM=new Uint8Array(n)),S=new Int32Array((N+1)*(N+1)),L=new Int32Array((N+1)*(N+1));
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=Env.hk[i],d=h===HAB_DESERT||h===HAB_OASIS?1:0,l=W.H[i]>=W.sea?1:0,k=(y+1)*(N+1)+x+1;S[k]=d+S[k-1]+S[k-N-1]-S[k-N-2];L[k]=l+L[k-1]+L[k-N-1]-L[k-N-2]}
    const box=(A,x0,y0,x1,y1)=>A[(y1+1)*(N+1)+x1+1]-A[y0*(N+1)+x1+1]-A[(y1+1)*(N+1)+x0]+A[y0*(N+1)+x0];
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=Env.hk[i];if(h===HAB_DESERT||h===HAB_OASIS){M[i]=1;continue}
      const x0=Math.max(0,x-3),y0=Math.max(0,y-3),x1=Math.min(N-1,x+3),y1=Math.min(N-1,y+3),ld=box(L,x0,y0,x1,y1);M[i]=ld>0&&box(S,x0,y0,x1,y1)>=ld*.5?1:0}},
  shuns(a){return!a.owner&&!a.sp.desert},
  exit(a){const N=W.N;for(let r=1.5;r<40;r+=1.5)for(let k=0;k<16;k++){const an=k/16*6.283+r,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;if(x<1||y<1||x>N-2||y>N-2)continue;
      const j=(y|0)*N+(x|0);if(!this.dry(j)&&this.walkable(x,y,a.sp))return[x,y]}return null},
  suit(sp,i,chase){
    if(!sp.desert&&this.dry(i))return 0;if(sp.nearDesert&&!(Veg.DD&&Veg.DD[i]<=sp.nearDesert))return 0;   /* lions: the desert and the dry land round it */
    const h=HAB[Env.hk?Env.hk[i]:0];let s=sp.hab[h]||(h==='steppe'?sp.hab.steppe=Math.min(1.3,Math.max((sp.hab.grass||0)*.95,(sp.hab.savanna||0)*.85)*(sp.open?1.25:1)*(sp.cover?.45:1)):h==='oasis'?Math.max(sp.hab.desert||0,(sp.hab.savanna||0)*.8,(sp.hab.wetland||0)*.6):0);if(!s||this.cost(sp,i))return 0;
    const t=W.T[i]+W.so;if(t<sp.cold)s*=Math.max(0,1-(sp.cold-t)*4);if(t>sp.heat)s*=Math.max(0,1-(t-sp.heat)*4);
    if(sp.terr&&this.Ac)s*=sp.terr[Math.min(2,this.Ac[i])];   /* goats on the heights, sheep on the slopes and hills, horses on the flat */
    if(sp.open&&Veg.D)s*=Math.max(.12,1-Veg.D[i]*sp.open);   /* open country: wild horses keep out of the woods */
    if(sp.cover&&Veg.D)s*=.35+.65*Math.min(1,Veg.D[i]*1.6);   /* deer keep to the trees */
    if(Env.Wd&&!chase&&!sp.desert&&!sp.fly&&this.Ac){const d=this.wd(sp)[i];if(d===65535)return 0;if(d>30)s*=Math.max(.15,1-(d-30)*.02)}   /* no life where there is no way to water */
    if(Env.Wd&&Env.Wd[i]>30)s*=sp.water&&Env.Wd[i]>sp.water&&!chase?0:.6;   /* chase: a hunter follows its prey a little way out of the country it lives in */return s;   /* water: the furthest from fresh water it will live (lions keep near waterholes) */
  },
  /* ---------- terrain access (elevation, cliffs, lava, rivers) ----------
     Ac per cell: 0 lowland, 1 hills, 2 mountain or rocky slope, 3 cliff face or high peak, 5 volcanic ground (nobody);
     Wet per cell: 1 river channel. A species walks up to its 'reach' level; only species with 'ford' wade rivers. */
  terrain(x0,y0,x1,y1){
    const N=W.N,H=W.H,n=N*N;if(!this.Ac||this.Ac.length!==n){this.Ac=new Uint8Array(n);this.Wet=new Uint8Array(n);this.Deep=new Uint8Array(n);this.BR=new Uint8Array(n);x0=y0=0;x1=y1=N-1}
    const sea=W.sea,mtn=W.mtn,sc=N/160,hill=sea+(mtn-sea)*.72;
    for(let y=Math.max(0,y0);y<=Math.min(N-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(N-1,x1);x++){const i=y*N+x,h=H[i];
      if(W.Vo[i]>.15){this.Ac[i]=5;continue}
      let g=0;for(let e_=0,j;e_<4&&(j=e_===0?x>0?i-1:i:e_===1?x<N-1?i+1:i:e_===2?y>0?i-N:i:y<N-1?i+N:i,true);e_++)g=Math.max(g,Math.abs(h-H[j]));g*=sc;   // steepest drop to a neighbour
      let l=h>mtn+.09?3:h>mtn?2:h>hill?1:0;
      if(g>.072)l=Math.max(l,h>hill?3:2);else if(g>.058)l=Math.max(l,h>hill?2:1);
      this.Ac[i]=l}
    this.rivers();this.tv=(this.tv||0)+1;
  },
  /* river cells; a river a cell wide or more is deep: people cannot wade it (Deep), they need a bridge (BR) */
  rivers(){const N=W.N;if(!this.Wet)return;this.Wet.fill(0);this.Deep.fill(0);this.regDirty=1;this.tv=(this.tv||0)+1;if(typeof Hydro==='undefined')return;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(W.H[i]<W.sea)continue;const c=Hydro.at(x+.5,y+.5);
      if(W.R[i]||c>.3)this.Wet[i]=1;if(c>.55&&Hydro.w>=.9)this.Deep[i]=1}
    /* a single deep cell between shallow ones is a ford */
    for(let i=0;i<N*N;i++)if(this.Deep[i]){const x=i%N;let n=0;for(let e_=0,j;e_<8&&(j=e_===0?i-1:e_===1?i+1:e_===2?i-N:e_===3?i+N:e_===4?i-N-1:e_===5?i-N+1:e_===6?i+N-1:i+N+1,true);e_++)if(j>=0&&j<N*N&&this.Deep[j])n++;if(n<2)this.Deep[i]=2}
    for(let i=0;i<N*N;i++)if(this.Deep[i]===2)this.Deep[i]=0},
  /* where people can walk to from where (deep rivers split the land; bridges join it again) */
  region(x,y){const N=W.N;if(!this.Deep)return 0;if(this.regDirty||!this.Reg){this.regDirty=0;const M=N*N,R=this.Reg=(this.Reg&&this.Reg.length===M?this.Reg:new Int32Array(M));let id=0;
      /* each cell is asked once whether it can be walked on (-1 yes and not yet reached, -2 no); it used to be asked by each of its neighbours */
      for(let s=0,y=0;y<N;y++)for(let x=0;x<N;x++,s++)R[s]=this.walkable(x+.5,y+.5,HUMAN)?-1:-2;const q=new Int32Array(M);
      for(let s=0;s<M;s++){if(R[s]!==-1)continue;let n=1;q[0]=s;R[s]=id;for(let h=0;h<n;h++){const i=q[h],cx=i%N;if(i>=N&&R[i-N]===-1){R[i-N]=id;q[n++]=i-N}if(i+N<M&&R[i+N]===-1){R[i+N]=id;q[n++]=i+N}if(cx>0&&R[i-1]===-1){R[i-1]=id;q[n++]=i-1}if(cx<N-1&&R[i+1]===-1){R[i+1]=id;q[n++]=i+1}}id++}
      for(let s=0;s<M;s++)if(R[s]<0)R[s]=-1}
    if(x<0||y<0||x>=N||y>=N)return-1;return this.Reg[(y|0)*N+(x|0)]},
  bankNear(i,r){const N=W.N,x=i%N,y=i/N|0;for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){const X=x+c,Y=y+b;if(X>=0&&Y>=0&&X<N&&Y<N&&this.atWater(Y*N+X))return true}return false},
  atWater(i){if(Env.Wd[i]<=1)return true;if(!this.Wet)return false;const N=W.N,x=i%N;for(let e_=0,j;e_<8&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:e_===3?x<N-1?i+1:-1:e_===4?i-N-1:e_===5?i-N+1:e_===6?i+N-1:i+N+1,true);e_++)if(j>=0&&j<N*N&&(this.Wet[j]||W.H[j]<W.sea))return true;return false},   // standing at a bank
  cost(sp,i){if(!this.Ac)return 0;const l=this.Ac[i];return(l>sp.reach?l-sp.reach:0)+(this.Wet[i]&&!sp.ford?2:0)},
  /* without a species: plain land check. With one: its terrain limits; an animal already stranded on bad ground may
     still step toward easier ground (from = the cell it stands on) so it is never trapped */
  walkable(x,y,sp,from,swim){const N=W.N;if(x<0||y<0||x>=N||y>=N)return false;const i=(y|0)*N+(x|0);if(W.H[i]<W.sea)return sp===HUMAN&&!!this.PR&&this.PR[i]>0;   /* the deck of a pier (sea.js) */if(W.Vo[i]>=.5)return false;
    if(sp&&this.Hole&&this.Hole[i]&&!(from!=null&&this.Hole[from]))return false;   /* nobody walks across the mouth of a mine (mining.js) */
    if(sp===HUMAN&&!swim&&this.Deep&&this.Deep[i]&&!this.BR[i]&&!(from!=null&&this.Deep[from]&&!this.BR[from]))return false;   /* people do not swim deep rivers (one caught in one struggles out) */
    if(!sp)return true;const c=this.cost(sp,i);return !c||(from!=null&&c<this.cost(sp,from))},
  /* is the straight way from the animal to (x,y) open for its species? (no river, cliff or lava in between) */
  clear(a,x,y){const dx=x-a.x,dy=y-a.y,n=Math.ceil(Math.hypot(dx,dy)/.6);for(let k=1;k<=n;k++){const t=k/n;if(!this.walkable(a.x+dx*t,a.y+dy*t,a.sp))return false}return true},
  near(a,r,fn){
    const GS=this.GS,gw=this.gw,x0=Math.max(0,((a.x-r)/GS)|0),x1=Math.min(gw-1,((a.x+r)/GS)|0),y0=Math.max(0,((a.y-r)/GS)|0),y1=Math.min(gw-1,((a.y+r)/GS)|0),r2=r*r;
    for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++)for(const b of this.cells[gy*gw+gx]){if(b===a||b.dead)continue;const d2=(b.x-a.x)**2+(b.y-a.y)**2;if(d2<=r2&&fn(b,d2)===false)return}
  },
  count(spId){let n=0;for(const a of this.list)if(a.spId===spId)n++;return n},

  /* ---------- life ---------- */
  spawn(spId,x,y,o={}){
    const sp=SPECIES[spId];if(!sp||!this.walkable(x,y,sp))return null;
    /* the world is full: each kind keeps its fair share of the room (by its habitat), so fast breeders (rabbits, hares)
       cannot fill it all and leave the slow-breeding hunters no room for their young */
    if(this.list.length>=ANIMAL_CAP){if(this.list.length>=ANIMAL_CAP+60)return null;let tot=0;for(const k in this.cap)tot+=this.cap[k];
      const fair=ANIMAL_CAP*(this.cap[spId]||6)/Math.max(1,tot);let n=0;for(const b of this.list)if(b.sp.kind===sp.kind)n++;if(n>=fair)return null}if(!sp.desert&&!o.owner&&this.dry(((y|0))*W.N+(x|0)))return null;   /* never born in the desert */if(sp.popMax&&this.count(spId)>=sp.popMax)return null;   /* a few top predators at most */
    const g={};for(const k of GENES)g[k]=o.genes?o.genes[k]:cl(1+gauss()*.06,.75,1.25);
    const age=o.age??sp.mature*(1+Math.random()*2.2);
    const a=Object.assign(new Beast(),{id:this.nid++,ani:1,spId,sp,name:NAME_A[rint(0,NAME_A.length-1)]+NAME_B[rint(0,NAME_B.length-1)],x,y,face:Math.random()<.5?1:-1,
      age,sex:o.sex||(Math.random()<.5?'F':'M'),hp:1,hunger:o.age===0?.2:Math.random()*.35,thirst:Math.random()*.35,energy:.6+Math.random()*.4,stamina:1,
      preg:0,mate:0,cool:Math.random()*sp.cool,life:sp.life*g.life*(.85+Math.random()*.3),state:'idle',tgt:0,tx:x,ty:y,run:0,think:Math.random()*.5,
      g,mother:o.mother||0,father:o.father||0,kids:[],group:0,home:sp.burrow?{x,y}:null,born:W.time-age*YEAR,gen:o.gen||1,sick:0,anim:Math.random()*10,ph:Math.random()*6.283,
      moving:0,fx:0,fy:0,fail:0,cls:sp.cls,owner:null,tame:sp.cls==='domestic'?1:0,kills:0});
    this.list.push(a);this.byId.set(a.id,a);this.stats.ever[spId]=1;
    if(!this.stats.base[spId]){const b={};for(const k of GENES)b[k]=g[k];this.stats.base[spId]=b}
    return a;
  },
  newGroup(a){const g={id:this.ngid++,spId:a.sp.kind,kind:a.sp.social,leader:a.id,members:new Set([a.id]),home:{x:a.x,y:a.y}};this.groups.set(g.id,g);a.group=g.id;return g},
  join(a,g){if(a.group)this.leave(a);g.members.add(a.id);a.group=g.id},
  leave(a){const g=this.groups.get(a.group);a.group=0;if(!g)return;g.members.delete(a.id);
    if(!g.members.size){this.groups.delete(g.id);return}
    if(g.leader===a.id){let best=typeof Social!=='undefined'?Social.pickLeader(g):null;if(!best)for(const id of g.members){const b=this.byId.get(id);if(b&&!this.juv(b)&&(!best||b.age>best.age))best=b}g.leader=best?best.id:[...g.members][0]}},
  leader(a){const g=this.groups.get(a.group);return g?this.byId.get(g.leader):null},
  groupName(a){const g=this.groups.get(a.group);if(!g)return null;const l=this.byId.get(g.leader);const k={herd:'Herd',pack:'Pack',family:'Family',colony:'Colony',burrow:'Sett'}[g.kind]||'Group';return(g.bach?'Bachelor group':a.sp.pride?'Pride':k)+' of '+(l?l.name:'?')+' ('+g.members.size+')'},

  /* place a group of animals of one species around a point (used by Populate and the Release tool) */
  release(spId,x,y,n){
    let sp=SPECIES[spId],withFawn=false;if(spId==='fawn'){sp=SPECIES.deer;spId='deer';withFawn=true}
    const size=n||(sp.social==='solitary'?1:rint(sp.group[0],sp.group[1]));let g=null,made=[];
    for(let k=0;k<size;k++){const r=k?Math.sqrt(k)*.7:0,an=Math.random()*6.283;
      const a=this.spawn(spId,x+Math.cos(an)*r,y+Math.sin(an)*r,{sex:size>1?(k===0?'M':k===1||sp.pride?'F':undefined):undefined});if(!a)continue;made.push(a);a.grown=1;   /* groups get at least one of each sex */
      if(sp.social!=='solitary'){if(!g)g=this.newGroup(a);else this.join(a,g)}
      if(sp.burrow&&made[0])a.home=made[0].home||{x,y};}
    if(withFawn||(made.length&&sp.juvenile&&!n))for(const m of made)if(m.sex==='F'&&(withFawn||Math.random()<.4)){const c=this.spawn(spId,m.x+.3,m.y+.2,{age:sp.mature*.15,mother:m.id,genes:m.g});if(c){m.kids.push(c.id);if(m.group)this.join(c,this.groups.get(m.group))}if(withFawn)break}
    return made;
  },
  populate(){
    const N=W.N;let tot=0;const pw=sp=>sp.hunts?.55:1;   /* predators thinned more than their prey */
    for(const id in SPECIES){const sp=SPECIES[id];if(sp.cls==='wild')tot+=this.area[id]*sp.dens*.7*pw(sp)}tot/=(cfg.opt&&cfg.opt.life||1);
    for(const id in WILD_STOCK){const sp=SPECIES[id];if(sp)tot+=(this.area[id]||0)*sp.dens*WILD_STOCK[id]}
    const fit=this.fit=Math.min(1,ANIMAL_START/Math.max(1,tot));   /* every species thinned alike to about ANIMAL_START animals, so none is left out */
    for(const id in SPECIES)this.cap[id]=Math.max(6,Math.round(this.area[id]*SPECIES[id].dens*2.4*fit));
    {let s=0;for(const id in this.cap)s+=this.cap[id];const k=ANIMAL_CAP/Math.max(1,s);if(k>1)for(const id in this.cap)this.cap[id]=Math.round(this.cap[id]*k)}   /* the land's room, shared out by habitat, adds up to ANIMAL_CAP: the young world fills it over time */
    for(const id in SPECIES){const sp=SPECIES[id];if(sp.cls!=='wild')continue;
      const target=Math.round(this.area[id]*sp.dens*.7*fit*pw(sp));let placed=0,tries=0;   /* a young world: fewer animals than the land can feed (predators fewest); they multiply towards its carrying capacity */const avg=(sp.group[0]+sp.group[1])/2;
      while(placed<target&&tries++<target*30){const x=Math.random()*N,y=Math.random()*N,i=(y|0)*N+(x|0);if(Math.random()>this.suit(sp,i))continue;
        placed+=this.release(id,x,y,Math.max(1,Math.min(sp.group[1],Math.round(avg*(.6+Math.random()*.8))))).length}}
    this.base={};this.baseD=0;for(const a of this.list)if(a.sp.cls==='wild'||a.sp.cls==='domestic'&&!a.sp.tameOnly&&!a.owner)this.base[a.spId]=(this.base[a.spId]||0)+1;   /* the founding numbers (see refuge) */
  },
  /* refuges: a wild kind down to its last few (but not gone) is joined now and then
     by a small group wandering in from the wild country beyond, away from people (under 40% of its founding number) - small founding populations of slow
     breeders (wolves, foxes) otherwise die out by bad luck. A kind that is gone stays gone - except the small game everything
     else lives on (hares, rabbits, squirrels...): their kind is never far away, and comes back in a year or two - and the wild
     goats, sheep and horses: they were hunted to the last within forty years, and with them went every chance of herds, wool and ploughs. */
  small(sp){return sp.diet==='herbivore'&&sp.mass<=1.2},
  refuge(){if(!this.base)return;const cnt={};for(const b of this.list)if(!b.owner&&!b.dead)cnt[b.spId]=(cnt[b.spId]||0)+1;
    if(!this.baseD){this.baseD=1;const z=Math.max(8,Math.min(24,10*W.N/192));if(Object.keys(this.base).length>5)for(const id of['goat','sheep','horse_spotted','horse_saddled'])if(SPECIES[id]&&!this.base[id])this.base[id]=z}
    for(const id in this.base){const sp=SPECIES[id],n=cnt[id]||0,dom=sp&&sp.cls==='domestic';if(!sp||!n&&!(this.small(sp)&&Math.random()<.12||dom&&Math.random()<.07)||n>=Math.max(5,this.base[id]*.5)||Math.random()>.5)continue;
      if(sp.popMax&&n>=sp.popMax)continue;
      for(let k=0;k<300;k++){const x=2+Math.random()*(W.N-4),y=2+Math.random()*(W.N-4),i=(y|0)*W.N+(x|0);if(this.suit(sp,i)<.3)continue;
        if(typeof Folk!=='undefined'&&Folk.tribes&&[...Folk.tribes.values()].some(t=>Math.hypot(t.camp.x-x,t.camp.y-y)<(k<150?25:k<230?16:11)))continue;   /* a crowded world still has its empty corners */
        if(this.release(id,x,y,Math.max(this.small(sp)?5:2,sp.group[0])).length)break}}},
  die(a,cause,killer){
    if(a.dead)return;if(typeof Social!=='undefined')Social.onDeath(a,cause,killer);a.dead=1;a.state='dead';this.leave(a);
    const c={id:'c'+a.id,ani:2,x:a.x,y:a.y,spId:a.spId,sp:a.sp,sex:a.sex,breed:a.breed,juv:this.juv(a),age:a.age,g:a.g,face:a.face,meat:this.mass(a)*.9,m0:this.mass(a)*.9,t:0,name:a.name,of:a.id};
    if(cause==='predation'||cause==='killed in a fight'||cause==='wounds from a predator'||cause==='blood loss')c.bloody=1;   /* a pool of blood spreads under it */
    this.corpses.push(c);if(cause==='predation'||cause==='killed in a fight'||cause==='wounds from a predator'){for(let k=0;k<4;k++)this.splat(a.x+(Math.random()-.5)*.6,a.y+(Math.random()-.5)*.3,.12+Math.random()*.15*Math.sqrt(a.sp.mass))}this.stats.deaths++;this.stats.cause[cause]=(this.stats.cause[cause]||0)+1;this.stats.diedSp[a.spId]=(this.stats.diedSp[a.spId]||0)+1;
    this.past.set(a.id,{id:a.id,name:a.name,spId:a.spId,sex:a.sex,g:a.g,gen:a.gen,cause,age:a.age,at:W.time,killer:killer?killer.sp.name:null});
    if(this.past.size>4000)this.past.delete(this.past.keys().next().value);
    DV.emit('animalDied',a,cause);
  },
  birth(m){
    if(m.sp.fly&&typeof Birds!=='undefined'){Birds.lay(m);return}   /* birds lay an egg in their nest */
    const sp=m.sp,f=this.byId.get(m.mate)||this.past.get(m.mate);let n=rint(sp.litter[0],sp.litter[1]);if(m.hunger>.4)n=Math.max(1,n-1);if(sp.pride){const G=this.groups.get(m.group),c=G&&typeof Social!=='undefined'?Social.pride(G):{J:0,n:0};n=Math.min(n,1-c.J,4-c.n);if(n<=0){m.preg=0;m.cool=sp.cool;return}}   /* a pride raises one cub at a time */
    for(let k=0;k<n;k++){
      const genes={};for(const key of GENES)genes[key]=cl(((m.g[key]+(f?f.g[key]:m.g[key]))/2)+gauss()*.035,.6,1.5);   // inheritance + small variation
      const spId=f&&f.spId!==m.spId&&Math.random()<.5?f.spId:m.spId;
      const c=this.spawn(spId,m.x+(Math.random()-.5)*.5,m.y+(Math.random()-.5)*.4,{age:0,mother:m.id,father:f?f.id:0,genes,gen:Math.max(m.gen,f?f.gen:0)+1});
      if(!c)break;m.kids.push(c.id);if(f&&f.kids)f.kids.push(c.id);if(m.group&&this.groups.get(m.group))this.join(c,this.groups.get(m.group));
      this.stats.births++;this.stats.bornSp[c.spId]=(this.stats.bornSp[c.spId]||0)+1;DV.emit('animalBorn',c,m);
    }
    m.preg=0;m.cool=sp.cool;
  },

  /* ---------- main loop: called with simulated seconds ---------- */
  update(sd){if(!this.ctx)this.ctx={s:seasonAt(),hr:hourAt(),wx:Env.weatherAt(0),counts:null};   /* the first moments after a world is loaded */
    if(this.dmDirty&&!(performance.now()-(this.dmT||0)<500)){this.dmDirty=0;this.dmT=performance.now();this.desertMask()}
    if(!this.cells||sd<=0)return;this.wgo();
    this.camBox();
    // logic (needs, decisions, food regrowth, statistics) runs at a fixed 4 steps per simulated second;
    // movement and actions run every frame so animals move smoothly at any speed.
    const L=Warp.on?.9:speed>=20?.5:.25;   /* fast-forward: half-second logic steps (needs and regrowth scale with the step) */
    this.acc+=sd;let n=0;if(Warp.on){this.finish();while(this.acc>=L&&n++<12){this.acc-=L;this.step(L)}if(this.acc>L)this.acc=0}
    /* not all animals in one picture and none in the next: a fifth of them at a time, in turn (as the people are, people.js) */
    else{const P=this.PARTS,Q=L/P;while(this.acc>=Q&&n++<12*P){this.acc-=Q;this.eL=L;this.step(L,this.ep=((this.ep==null?P-1:this.ep)+1)%P)}if(this.acc>L)this.acc=0}
    /* actions and movement: every frame for what is on screen; animals out of sight move in coarser steps (a fifth of
       a second at a time), which nobody can see and which costs a fraction */
    const B=this.lod||this.box,wx=Env.weather(),lagT=Warp.on?.85:speed>=20?.5:speed>=5?.35:.2;   /* out of sight, the coarser the faster the world runs */
    const mx=Warp.on?.9:.25;while(sd>0){const dt=Math.min(sd,mx);sd-=dt;/* each in its own picture */const lagK=Math.max(1,Math.ceil(lagT/dt-1e-6));this.actN=((this.actN|0)+1)%1e6;for(const a of this.list){if(a.dead)continue;
      if(a.x>B[0]&&a.x<B[2]&&a.y>B[1]&&a.y<B[3]){this.fine=1;const aw=Env.weatherAt(this.idx(a));if(a.lag){this.act(a,a.lag,aw);a.lag=0}this.act(a,dt,aw)}
      else{this.fine=0;a.lag=(a.lag||0)+dt;if(a.lag>=lagT*2||(this.actN+a.id)%lagK===0&&(lagK>1||a.lag>=lagT)){this.act(a,a.lag,Env.weatherAt(this.idx(a)));a.lag=0}}}}
  },
  camBox(){const K=W.K,z=cam.z,IV=Iso.view(),hw=IV.hw+6,hh=IV.hh+6,cx=IV.cx,cy=IV.cy;this.box=[cx-hw,cy-hh,cx+hw,cy+hh];
    /* seen from far away an animal is a dot of a pixel or two: it is worked like one out of sight (needs every other step, coarser moves) */
    this.lod=Warp.on||K*z*(typeof dpr!=='undefined'?dpr:1)<4?[-1,-1,-1,-1]:this.box},
  PARTS:5,
  finish(){if(this.ep!=null)while(this.ep<this.PARTS-1)this.step(this.eL||.25,++this.ep)},   /* the round that was begun is brought to its end */
  /* q: only this fifth of the animals; the first with the common beginning, the last with the common end. Without it everybody at once */
  step(dt,q){const all=q==null,P=this.PARTS;
    if(all||!q){Env.update(dt);
    for(const c of this.cells)c.length=0;
    const HC=this.hc&&this.hc.length===this.gw*this.gw?this.hc.fill(0):(this.hc=new Uint16Array(this.gw*this.gw));   /* hunters per grid cell: prey with none round it skips the danger scan */
    for(const a of this.list){const g=Math.min(this.gw-1,(a.y/this.GS)|0)*this.gw+Math.min(this.gw-1,(a.x/this.GS)|0);this.cells[g].push(a);if(a.sp.hunts&&!a.dead)HC[g]++}
    if(!this.hkI){this.hkI={};let n=0;for(const id in SPECIES){const q=SPECIES[id];if(q.diet==='herbivore'&&q.mass>=1&&!q.fly&&this.hkI[q.kind]==null)this.hkI[q.kind]=n++}this.hkN=n}
    {const S=this.MS=12,G=this.mg=Math.ceil(W.N/S),GG=G*G;if(!this.MX||this.MX.length!==GG*this.hkN){this.MX=new Uint16Array(GG*this.hkN);this.MT=new Uint16Array(GG)}else{this.MX.fill(0);this.MT.fill(0)}
      for(const a of this.list){if(a.dead||a.owner)continue;const k=this.hkI[a.sp.kind];if(k==null)continue;const g=Math.min(G-1,(a.y/S)|0)*G+Math.min(G-1,(a.x/S)|0);this.MX[k*GG+g]++;this.MT[g]++}}
    this.stepN=(this.stepN||0)+1}
    const s=seasonAt(),hr=hourAt(),B=this.lod||this.box,wx=Env.weather();
    if(all||!q)this.ctx={s,hr,wx,counts:null};
    /* animals out of sight have their needs worked every other step, with the time of both (half the cost; the same
       hunger, thirst, ageing and births on average), each on its own turn so the work is spread evenly */
    const par=this.stepN&1;
    for(const a of this.list){
      if(a.dead||!all&&a.id%P!==q)continue;
      const near=a.x>B[0]&&a.x<B[2]&&a.y>B[1]&&a.y<B[3];let dt2=dt;
      if(!near){if(((a.id/P|0)&1)!==par){a.ndt=(a.ndt||0)+dt;continue}dt2=dt+(a.ndt||0);a.ndt=0}else if(a.ndt){dt2=dt+a.ndt;a.ndt=0}
      this.needs(a,dt2,s);if(a.dead)continue;
      a.think-=dt2;if(a.think<=0){a.think=(near?.5:2.2)*(speed>=20?1.6:1)*(.75+Math.random()*.5);this.decide(a,s,hr,wx)}   // distant animals think less often
    }
    if(!all&&q!==P-1)return;
    if(typeof Birds!=='undefined')Birds.tick(dt);
    if(this.list.some(a=>a.dead))this.list=this.list.filter(a=>{if(a.dead){this.byId.delete(a.id);return false}return true});
    /* a carcass lasts as long as its meat: it rots away over a time set by how much meat it holds (a jerboa about a day,
       a fox a day and a half, a lion or a camel close to five), so the scavengers find meat on the big ones for days;
       what they eat shortens it. Then the skeleton lies bleaching for three more days (bones), or the remains are gone. */
    for(const c of this.corpses){c.t+=dt;if(!c.life)c.life=DAY*Math.min(5.5,1+.6*(c.m0||0));if(c.meat>0)c.meat=Math.max(0,c.meat-dt*(c.m0||0)/c.life);if(c.meat<=0&&c.bt==null)c.bt=c.t}
    for(const b of this.blood)b.t+=dt;if(this.blood.length&&this.blood[0].t>DAY*.9)this.blood=this.blood.filter(b=>b.t<DAY*.9);
    if(this.corpses.length)this.corpses=this.corpses.filter(c=>c.bt==null||c.sp.bones&&c.t-c.bt<DAY*3);   /* bones bleach in the sun for days */
    this.stats.histT+=dt;if(this.stats.histT>=8){this.stats.histT=0;this.sample()}
    this.refT=(this.refT||0)+dt;if(this.refT>=DAY){this.refT=0;this.refuge()}
  },

  needs(a,dt,s){
    const sp=a.sp,d=dt/DAY,i=this.idx(a),st=a.state,hib=st==='hibernate',sleep=st==='sleep'||hib||st==='rest',run=a.run&&a.moving;
    a.age+=dt/YEAR;
    let hr=.75*sp.hunger*(hib?.12:sleep?.6:1)*(run?1.5:1)*(sp.cache&&s===3?.35:1)*(a.preg?1.25:1);
    a.hunger=Math.min(1,a.hunger+hr*d*(a.owner?.7:1)*(sp.diet==='carnivore'?.62:sp.diet==='omnivore'&&sp.mass>3?.78:1));   /* meat-eaters (and big omnivores) gorge and then go days without food */   /* kept animals rest more and are fed scraps */
    const hk=HAB[Env.hk[i]],snowy=(hk==='snow'||hk==='tundra'||hk==='taiga')&&(s===3||W.T[i]+W.so<.3);   /* where snow lies, animals eat snow */
    a.thirst=Math.min(1,a.thirst+sp.thirst*(hib?.1:1)*Env.weatherAt(this.idx(a)).thirst*(snowy?.35:1)*d);
    a.energy=sleep?Math.min(1,a.energy+2.6*d):Math.max(0,a.energy-(run?2.2:.85)*d);
    a.stamina=run?Math.max(0,a.stamina-dt/(sp.endure*a.g.stamina)):Math.min(1,a.stamina+dt/(sp.endure*1.6));
    if(a.cool>0)a.cool-=dt/YEAR;
    // nursing: young stay fed near their mother
    if(this.juv(a)&&a.age<(sp.wean||sp.mature*.4)){const m=this.byId.get(a.mother);if(m&&!m.dead&&(m.x-a.x)**2+(m.y-a.y)**2<4){a.hunger=Math.max(0,a.hunger-hr*1.2*d);a.thirst=Math.max(0,a.thirst-sp.thirst*d);m.hunger=Math.min(1,m.hunger+hr*.25*d)}}
    // temperature (genes shift tolerance)
    const t=Env.temp(i),lo=sp.cold-(a.g.cold-1)*.25,hi=sp.heat+(a.g.heat-1)*.25;let heat=0;
    if(t<lo&&!hib){a.hp-=(lo-t)*2.2*d;a.energy=Math.max(0,a.energy-(lo-t)*d);heat=-1}
    if(t>hi){a.hp-=(t-hi)*2*d;a.thirst=Math.min(1,a.thirst+(t-hi)*2*d);heat=1}
    // starvation, thirst, recovery
    /* fat: put on in good days, lived on in bad ones (a bison comes thin but alive through a hard winter, a shrew-sized
       animal has a day or so) */
    if(a.fat==null)a.fat=.3+Math.random()*.4;if(a.hunger<.5)a.fat=Math.min(1,a.fat+(s===2?.4:.22)*d);
    if(a.hunger>=.97){if(a.fat>0){a.fat-=d*(sp.mass>5?.3:sp.mass>1.5?.42:.8);a.hunger=Math.min(a.hunger,.985)}else if(a.hunger>=1)a.hp-=(sp.diet==='carnivore'?.3:.5)*d}if(a.thirst>=1)a.hp-=.85*d;
    if(a.hunger<.7&&a.thirst<.6&&!a.sick&&!heat&&!(a.bleed>.05))a.hp=Math.min(1,a.hp+(a.hunger<.45?.45:.2)*d*(a.state==='sleep'||a.state==='rest'?1.6:1));   // wounds heal, faster when fed and resting
    // disease: more likely when weak or crowded; resistance is genetic
    if(!a.sick&&Math.random()<.015*d*(1.6-a.hp)/a.g.disease)a.sick=1;
    if(a.sick){a.hp-=.14*d/a.g.disease;if(Math.random()<.35*d*a.g.disease)a.sick=0;else if(Math.random()<.6*d)this.near(a,1.5,b=>{if(b.spId===a.spId&&!b.sick&&Math.random()<.3/b.g.disease)b.sick=1;return false})}
    // bleeding: drains health until it clots; drips while moving
    if(a.bleed>0){a.hp-=a.bleed*.045*dt;a.bleed=Math.max(0,a.bleed-dt*(.018+.02*a.g.disease*0));if(a.moving&&Math.random()<dt*a.bleed*3)this.splat(a.x,a.y,.04+a.bleed*.05,Math.random()<.5?2:1)}   /* a blood trail: drops and smears */
    // pregnancy
    if(a.preg>0){a.preg-=dt/YEAR;if(a.preg<=0)this.birth(a)}
    // the desert: two days in it kill an animal that does not belong there
    if(this.shuns(a)&&!(a.alt>.02)&&this.dry(this.idx(a))){a.desT=(a.desT||0)+dt;if(a.desT>DAY*2)return this.die(a,'heat and thirst in the desert')}else a.desT=0;
    // death
    if(a.age>=a.life)return this.die(a,'old age');
    if(a.hp<=0)this.die(a,a.bleed>.04?(a.lastHurt==='predation'?'wounds from a predator':'blood loss'):a.hunger>=1?'starvation':a.thirst>=1?'thirst':heat<0?'cold':heat>0?'heat':a.sick?'disease':'injuries');
  },

  /* ---------- perception ---------- */
  /* how much predator p wants animal b (0: not prey). Its own list comes first; any other species it can overpower is
     fair game too, by size (a lion takes a fox, a wolf pack a boar, a fox a hedgehog) - never its own kind, and another
     hunter only when starving (a meal that bites back) */
  preyW(p,b){if(b===p||b.spId===p.spId||b.sp.kind===p.sp.kind)return 0;const L=p.sp.hunts;if(!L)return 0;const w=L[this.preyKey(b)];if(w!=null)return w;
    if(b.sp.aquatic||b.sp.fly)return 0;
    const r=this.mass(b)/Math.max(.1,this.mass(p));if(r<(p.sp.mass>4?.12:p.sp.diet==='carnivore'?.04:.06))return 0;   /* too small to be worth the chase (a lion does not run down rabbits) */
    let v=(p.sp.diet==='carnivore'?.45:.22)*(r<.15?r/.15:r>1?Math.max(0,1.6-r*.6):1);
    if(b.sp.hunts)v*=p.hunger>.7?.35:0;
    return v},
  /* how easy a catch this animal is: the young, the hurt, the sick and the old */
  vul(a){return(this.juv(a)?1.8:1)*(1+(1-a.hp)*1.5)*(a.age>a.life*.85?1.5:1)*(a.sick?1.4:1)},
  /* what this hunter has learned: its record against each kind of prey (a hunter that keeps failing at deer turns to hares) */
  learnt(a,b){const h=a.hx&&a.hx[b.sp.kind];return h?cl((h.k+1)/(h.t+2)*2,.5,1.5):1},
  canHunt(p,a){
    const w=this.preyW(p,a);if(!w||a.hid||a.state==='climb'||a.state==='hibernate'&&a.sp.mass>p.sp.mass)return 0;
    let power=this.mass(p),pack=1;
    if(p.sp.social==='pack')this.near(p,4,b=>{if(b.group===p.group&&b.group&&!this.juv(b)){pack++;power+=this.mass(b)}});
    const vul=this.vul(a);
    /* a scarce prey is hard to find: the last few of a kind hide well (keeps predators from wiping a species out) */
    if(this.ctx&&this.ctx.counts==null)this.census();const cnt=this.ctx&&this.ctx.counts?this.ctx.counts[a.sp.kind]||0:99,scarce=cl(cnt/Math.max(4,this.cap[a.sp.id]*.18),.15,1);
    if(p.hunger>.8)power*=1.35;if(typeof Social!=='undefined')power*=Social.coop(p);   /* a lone lion is no match for big game */                                                     // hunger makes a predator bold
    if(this.mass(a)>power*vul*1.15)return 0;                                     // too big for this predator / pack
    return w*vul*(1-a.sp.armor*.7)*scarce;
  },
  /* noticing danger: src/sim/instinct.js */
  bestFood(a,far){
    const sp=a.sp,i0=this.idx(a),N=W.N,r=Math.max(3,sp.vision*a.g.vision*.8)*(far||1),w0=a.owner?.4:a.hunger>.75?.7:a.hunger>.55?.35:.15,mix=a.hunger>.7?()=>1:this.mixF(a);   /* a starving animal goes wherever there is food */
    let bi=i0,bs=Env.foodAt(i0,sp.food)*1.15*(a.owner?1:(w0+(1-w0)*this.suit(sp,i0)))*mix(a.x,a.y)*this.fearMul(a,a.x,a.y);
    for(let k=0;k<(far?20:12);k++){const x=a.x+(Math.random()*2-1)*r,y=a.y+(Math.random()*2-1)*r;if(!this.walkable(x,y,sp)||!this.clear(a,x,y))continue;const i=(y|0)*N+(x|0),
      s=Env.foodAt(i,sp.food)*(w0+(1-w0)*this.suit(sp,i))*mix(x,y)*this.fearMul(a,x,y)/(1+Math.hypot(x-a.x,y-a.y)*.08);if(s>bs){bs=s;bi=i}}
    return{i:bi,s:bs};
  },
  /* big wild grazers of different kinds do not mingle: deer, horses, bison, sheep and goats each keep to their own
     ground. A place where other kinds are grazing (counted on a 12-cell grid, MX) is worth less to it. */
  mixF(a){const k=this.hkI&&this.hkI[a.sp.kind];if(k==null||a.owner||!this.MX)return ()=>1;const G=this.mg,M=this.MX,T=this.MT,S=this.MS;
    return (x,y)=>{const g=Math.min(G-1,(y/S)|0)*G+Math.min(G-1,(x/S)|0),o=T[g]-M[k*G*G+g];return o>0?1/(1+o*.35):1}},
  /* a hungry hunter with nothing in sight picks up the trail of the nearest animal it hunts, up to three sights away */
  scent(a){const sp=a.sp,R=sp.vision*a.g.vision*3;let best=null,bs=0;
    this.near(a,R,(b,d2)=>{if(b.owner)return;const w=this.preyW(a,b);if(!w||this.suit(sp,this.idx(b),1)<.05)return;const s=w/(Math.sqrt(d2)+4);if(s>bs){bs=s;best=b}});return best},
  /* no tracks within reach: the country where its prey lives - grid cells sampled out to ~60 cells, by how many animals it
     hunts are there and how far, on ground it can live on */
  preyLand(a){const GS=this.GS,gw=this.gw,sp=a.sp,gx0=(a.x/GS)|0,gy0=(a.y/GS)|0,R=Math.ceil(60/GS);let best=null,bs=0;
    for(let k=0;k<16;k++){const gx=gx0+Math.round((Math.random()*2-1)*R),gy=gy0+Math.round((Math.random()*2-1)*R);if(gx<0||gy<0||gx>=gw||gy>=gw)continue;
      let n=0;for(const b of this.cells[gy*gw+gx])if(!b.dead&&!b.owner&&this.preyW(a,b))n++;if(!n)continue;
      const cx=(gx+.5)*GS,cy=(gy+.5)*GS;if(cx>=W.N||cy>=W.N||this.suit(sp,(cy|0)*W.N+(cx|0),1)<.05)continue;
      const sc=n/(1+Math.hypot(cx-a.x,cy-a.y)*.03);if(sc>bs){bs=sc;best=[cx,cy]}}
    return best},
  /* the nearest open water in rings out to 56 cells, or the place it last drank */
  waterNear(a,sp){const N=W.N;
    for(let r=3;r<=56;r+=3){let best=null,bd=1e9;
      for(let k=0;k<20;k++){const an=k/20*6.283+r*.37,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;if(x<1||y<1||x>=N-1||y>=N-1)continue;
        const j=(y|0)*N+(x|0);if(this.atWater(j)&&this.walkable(x,y,sp)){const d=Math.hypot(x-a.x,y-a.y);if(d<bd){bd=d;best=[x,y]}}}
      if(best)return best;if(a.wpos&&r>=12&&Math.hypot(a.wpos[0]-a.x,a.wpos[1]-a.y)>1.5)return a.wpos}
    return a.wpos||null},
  findCorpse(a){let best=null,bd=(a.sp.vision*1.4)**2;const ma=this.mass(a);for(const c of this.corpses){const d2=(c.x-a.x)**2+(c.y-a.y)**2;if(d2<bd&&c.meat>.05){
      const g=c.guard;if(g&&g.t>W.time-3&&g.g!==(a.group||a.id)&&g.m>ma*1.3&&a.hunger<.9){if(a.sp.lurk)a.lurkC=c;continue}   /* a carcass held by something bigger is left alone (unless starving); a small scavenger (the fennec) notes it and waits */
      bd=d2;best=c}}return best},
  /* at a carcass: it is held by whoever is strongest there (with its pack); smaller animals of other kinds are driven
     off (a lion takes the wolves' kill, a wolf pack chases the fox away), a much stronger one makes this one give way */
  guard(a,c){const me=a.group||a.id;let mine=this.mass(a),them=0,top=null;
    this.near(a,3,b=>{if(b.dead||b.tgt!==c.id||b.state!=='feed'&&b.state!=='scavenge')return;const g=b.group||b.id;if(g===me){mine+=this.mass(b);return}if(b.spId===a.spId)return;them+=this.mass(b);if(!top||this.mass(b)>this.mass(top))top=b});
    c.guard={g:me,m:mine,t:W.time};
    if(!top)return false;
    if(mine>them*1.4){a.face=(top.x-top.y)>(a.x-a.y)?1:-1;a.lunge=.3;this.flee(top,a);top.fail=4;return false}   /* drives the smaller one off */
    if(them>mine*1.4&&a.hunger<.95){this.flee(a,top);a.fail=4;c.guard={g:top.group||top.id,m:them,t:W.time};return true}   /* gives way */
    return false},
  seasonOK(sp,s){return sp.breed.includes(s)},
  /* head-count per kind, and the living weight of meat-eaters and plant-eaters (once per logic step) */
  census(){const c=this.ctx;c.counts={};c.pred=0;c.prey=0;for(const b of this.list){if(b.dead)continue;c.counts[b.sp.kind]=(c.counts[b.sp.kind]||0)+1;
    if(b.owner)continue;const m=b.sp.mass||1;if(b.sp.diet==='herbivore')c.prey+=m;else if(b.sp.diet==='carnivore')c.pred+=m}},
  canMate(a){
    const sp=a.sp;if(sp.tameOnly&&!a.owner)return false;   /* cattle breed only in a herd: strays left by a lost tribe die out */
    if(this.juv(a)||a.preg||a.cool>0||a.hp<.5||a.hunger>(sp.diet==='carnivore'||sp.hunts?.7:.5)||a.thirst>.6||!this.seasonOK(sp,this.ctx.s))return false;
    if(sp.pride){const g=this.groups.get(a.group);if(!g||a.nomad)return false;if(a.sex==='F'&&(g.members.size>=4||typeof Social!=='undefined'&&Social.pride(g).J>0||[...g.members].some(id=>{const b=this.byId.get(id);return b&&b!==a&&b.preg>0})))return false}   /* a pride has room for one cub at a time */
    if(sp.alpha){const g=this.groups.get(a.group);if(g&&g.members.size>1){if(a.sex==='M'&&g.leader!==a.id)return false;
      if(a.sex==='F'){let top=null;for(const id of g.members){const b=this.byId.get(id);if(b&&b.sex==='F'&&!this.juv(b)&&(!top||b.age>top.age))top=b}if(top&&top.id!==a.id)return false}}}
    if(this.ctx.counts==null)this.census();
    if(this.ctx.counts[sp.kind]>=this.cap[sp.id])return false;                      // habitat carrying capacity
    /* meat-eaters breed only while there is prey to feed their young: their weight must stay under an eighth of the
       plant-eaters'; so predators follow their prey up and down */
    if(sp.diet==='carnivore'&&!sp.fly){const c=this.ctx;if(c.pred*8>c.prey)return false}   /* (carrion birds live on the dead, not on prey)*/
    if(Env.foodAt(this.idx(a),sp.food)<.12&&!sp.hunts&&!sp.fly)return false;
    let crowd=0;this.near(a,5,b=>{if(b.sp.kind===sp.kind)crowd++});return crowd<sp.group[1]*1.6+3;
  },

  /* ---------- decisions (finite state machine) ---------- */
  /* ---------- people's ground ----------
     Wild animals keep out of camps and villages: the smoke, the noise, the dogs and the people drive them off. Every
     settlement claims a round of ground (its hearth and everything built round it, a little beyond); a wild animal
     never steps into it, its goals are moved to the edge (a wolf stops where the camp begins, a deer grazes outside
     the fields), and one that finds itself inside walks out. Kept animals (Herd) live there. */
  zones(){if(this.Z&&Math.abs(W.time-this.zT)<2)return this.Z;this.zT=W.time;const Z=[];
    if(typeof Folk!=='undefined'&&Folk.tribes)for(const t of Folk.tribes.values()){const c=t.camp;if(!c)continue;let r=3.5;
      if(typeof Settle!=='undefined')for(const b of Settle.of(t)){const d=Math.hypot(b.x-c.x,b.y-c.y)+(b.kind==='field'?1.6:1.2);if(d>r&&d<18)r=d}Z.push({x:c.x,y:c.y,r:r+1.2})}
    return this.Z=Z},
  zoneAt(x,y){for(const z of this.zones())if((x-z.x)**2+(y-z.y)**2<z.r*z.r)return z;return null},
  wild(a){return!a.owner&&!(a.raid&&a.raid.until>W.time)},   /* a raider has made up its mind (encounters.js) */
  set(a,st,tx,ty,run,tgt){a.state=st;a.stT=0;a.hid=0;
    if(tx!=null&&this.wild(a)){const z=this.zoneAt(tx,ty);if(z){let dx=tx-z.x,dy=ty-z.y,d=Math.hypot(dx,dy);if(d<.5){dx=a.x-z.x;dy=a.y-z.y;d=Math.hypot(dx,dy)||1}tx=z.x+dx/d*(z.r+.8);ty=z.y+dy/d*(z.r+.8)}}   /* not into a settlement */
    if(tx!=null){a.tx=cl(tx,.5,W.N-.5);a.ty=cl(ty,.5,W.N-.5)}a.run=run===true?1:run||0;a.tgt=tgt||0},
  decide(a,s,hr,wx){
    const sp=a.sp,i=this.idx(a),st=a.state,juv=this.juv(a);
    if(sp.fly&&typeof Birds!=='undefined')return Birds.decide(a,s,hr,wx,juv);   /* birds think for themselves (src/sim/birds.js) */
    if(this.wild(a)){const z=this.zoneAt(a.x,a.y);if(z&&st!=='down'){const dx=a.x-z.x,dy=a.y-z.y,d=Math.hypot(dx,dy)||1;this.set(a,'flee',z.x+dx/d*(z.r+2.5),z.y+dy/d*(z.r+2.5),1);return}   /* inside a camp: get out */
      if(st==='hunt'&&this.zoneAt(a.tx,a.ty)){this.set(a,'idle');a.think=.6;return}}   /* the prey has run into the camp: give up */
    if(this.shuns(a)&&this.dry(i)&&st!=='down'&&!(st==='flee'&&a.out)){const e=this.exit(a);if(e){this.set(a,'flee',e[0],e[1],1);a.out=1;a.tgt=0;return}}   /* in the desert: out of it */
    if(st!=='flee')a.out=0;
    if(st==='manhunt'||st==='bluff'||st==='raid')return;   /* encounters with people run in act() */
    if(st==='hunt'||st==='feed'&&a.hunger>.05||st==='defend'&&a.stT<3)return;
    if((st==='display'||st==='fight')&&typeof Social!=='undefined'&&Social.busy(a))return;   /* a stand-off or a fight is seen through */
    if(st==='down'){let att=false;this.near(a,2.5,b=>{if(b.state==='hunt'&&b.tgt===a.id){att=true;return false}});if(att||a.stT<6)return;if(a.hp>.12){a.state='idle'}else return}          // committed actions run in act()
    // 1. danger
    const th=this.threat(a);
    if(th){this.respond(a,th,i,juv,st);return}
    if(a.eye&&this.alert(a))return;
    if(st==='hide'){a.hid=0;a.state='idle'}   /* the air is clear: it comes out */
    if(st==='climb'&&a.climbT>0)return;
    // 2. young follow their mother
    const mom=juv&&a.age<sp.mature*.6?this.byId.get(a.mother):null;
    if(mom&&!mom.dead){
      if(mom.state==='sleep'||mom.state==='rest'){this.set(a,'sleep',mom.x+.3,mom.y,0);return}
      const d=Math.hypot(mom.x-a.x,mom.y-a.y);if(d>1.3){this.set(a,'follow',mom.x+(Math.random()-.5),mom.y+(Math.random()-.5),d>4,mom.id);return}
      if(a.thirst>.6&&this.atWater(i)){this.set(a,'drink');return}
      if(Env.foodAt(i,sp.food)>.1&&a.hunger>.25){this.set(a,sp.diet==='herbivore'?'graze':'eat');return}
      if(this.leisure(a,s,juv))return;this.set(a,'idle');return;
    }
    // 2a. kept animals: the tribe's pen, pasture and herder (src/sim/economy.js)
    if(a.owner&&typeof Herd!=='undefined'&&Herd.steer(a,s,hr,wx))return;
    // 2b. too hot or too cold here: move toward a climate it tolerates
    if(a.thirst<.6){const t=Env.temp(i),lo=sp.cold-(a.g.cold-1)*.25,hi=sp.heat+(a.g.heat-1)*.25;
     if((t<lo-.02&&!(sp.hibernate&&s===3))||t>hi+.02){let best=null,bs=-1;for(let k=0;k<16;k++){const an=Math.random()*6.283,r=4+Math.random()*20,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;
       if(!this.walkable(x,y,sp)||!this.clear(a,x,y))continue;const v=this.suit(sp,(y|0)*W.N+(x|0));if(v>bs){bs=v;best=[x,y]}}if(best&&bs>.1){this.set(a,'migrate',best[0],best[1],0);return}}}
    // 3. hibernation (bears, hedgehogs) through winter
    if(sp.hibernate&&s===3&&!juv&&a.hunger<.7&&a.thirst<.7){this.set(a,'hibernate');return}
    if(st==='hibernate'&&s!==3)a.state='idle';
    // 4. storms: shelter in place
    if(wx.shelter&&a.energy<.8&&Math.random()<.5){this.set(a,'rest');return}
    // 5. thirst
    const Wd=this.wd(sp),wfar=Math.min(.35,(Wd[i]===65535?0:Wd[i])/(ANIMAL_SPEED*sp.speed*DAY)*sp.thirst*1.6);   /* the way to water takes time, and thirst grows on it */
    if(a.thirst>.55&&!(a.hunger>a.thirst+.12&&a.thirst<.8-wfar)&&!(a.thirst<.82-wfar&&a.hunger>.5&&(sp.hunts&&sp.diet==='carnivore'&&!a.fail||!sp.hunts&&Env.foodAt(i,sp.food)>.1))&&!(sp.mass<1&&Wd[i]>6&&a.thirst<.86-wfar&&a.hunger>.3&&Env.foodAt(i,sp.food)>.1)){   /* small animals live on the water in their food: with food at their feet they do not set off for a distant stream */   /* food at its feet, or a kill (its blood is water) comes before a long walk to water */   /* the worse need first: a starving animal eats before it walks off to water */
      if(this.atWater(i)||a.thirst>.78&&this.bankNear(i,a.thirst>.9?3:2)){this.set(a,'drink');return}   /* nobody dies of thirst a step above the water: it climbs down and drinks */
      if((s===3||Env.temp(i)<.3)&&(HAB[Env.hk[i]]==='snow'||HAB[Env.hk[i]]==='tundra'||Env.temp(i)<.15)){a.thirst=Math.max(0,a.thirst-.1)}   // eats snow
      else if(Wd[i]<65535||Env.Wd[i]<65535){let t=this.downhill(i,sp);
        if(((t[1]|0)*W.N+(t[0]|0))===i||a.wfail>2)t=this.waterNear(a,sp)||t;   /* the downhill walk is stuck (a cliff or a river it will not ford): head for the nearest open water, or where it last drank */
        if(((t[1]|0)*W.N+(t[0]|0))===i){this.wander(a,sp.vision*2,'seekWater');return}
        this.set(a,'seekWater',t[0],t[1],a.thirst>.85?.7:a.thirst>.65?.3:0);return}
    }
    // 6. hunger
    if(a.hunger>(sp.hunts&&!sp.food.grass?.3:.42)){
      if(a.cache&&this.unearth(a))return;
      const c=sp.food.carrion?this.findCorpse(a):null;
      if(c){a.lurkC=null;this.set(a,'scavenge',c.x,c.y,a.hunger>.7,c.id);return}
      if(a.lurkC){const L=a.lurkC;a.lurkC=null;   /* the lions are on their kill: wait just out of reach, edging in now and then, until they leave it */
        if(L.meat>.05&&(Env.foodAt(i,sp.food)<.12||Math.random()<.6)){const d=Math.hypot(a.x-L.x,a.y-L.y)||1,R=4+Math.random()*1.5;
          if(Math.abs(d-R)>1.2){const tx=L.x+(a.x-L.x)/d*R+(Math.random()-.5),ty=L.y+(a.y-L.y)/d*R+(Math.random()-.5);if(this.walkable(tx,ty,sp)){this.set(a,'lurk',tx,ty,0);a.lk=0;return}}
          this.set(a,'lurk');a.lk=1;a.face=L.x-L.y>a.x-a.y?1:-1;a.think=1.5+Math.random()*1.5;return}}
      if(sp.hunts&&a.hunger>sp.huntAt&&a.hp>(a.hunger>.6?.1:.35)&&!a.fail&&(!wx.shelter||a.hunger>.65||sp.cold<0)){   /* snow and rain do not stop a hungry hunter; cold-country hunters hunt in any weather */const p=this.pickPrey(a);if(p){this.startHunt(a,p);return}
        const roam=sp.diet==='carnivore'||sp.huntFirst&&Math.random()<sp.huntFirst||Env.foodAt(i,sp.food)<.08&&this.bestFood(a).s<.05;   /* huntFirst: an omnivore that would rather track prey (foxes after rabbits) than fill up on berries */   /* an omnivore with plants or insects about eats those instead of roaming after prey */
        if(roam){const q=a.scT>W.time?null:(a.scT=W.time+4,this.scent(a));if(q){this.set(a,'explore',q.x+(Math.random()-.5)*4,q.y+(Math.random()-.5)*4,0);return}
        /* lying in wait by a waterhole: the prey comes to drink */
        if(a.amb>W.time-DAY*.4&&a.ambW&&Math.hypot(a.ambW[0]-a.x,a.ambW[1]-a.y)<4){this.set(a,'idle');a.think=1.5+Math.random();return}
        /* back to where the last kill was made */
        if(a.hg&&Math.hypot(a.hg[0]-a.x,a.hg[1]-a.y)>6&&Math.random()<.5){this.set(a,'explore',a.hg[0]+(Math.random()-.5)*5,a.hg[1]+(Math.random()-.5)*5,0);return}
        /* nothing anywhere near: set off for the country where its prey lives */
        if(!(a.plT>W.time)){a.plT=W.time+6;const pl=this.preyLand(a);if(pl){this.set(a,'explore',pl[0]+(Math.random()-.5)*3,pl[1]+(Math.random()-.5)*3,0);return}}
        /* or go and wait at the nearest water (big hunters) */
        if(sp.diet==='carnivore'&&!(a.amb>W.time-DAY*.8)&&Math.random()<.35){const wp=this.waterNear(a,sp);if(wp&&Math.hypot(wp[0]-a.x,wp[1]-a.y)<18){const an=Math.random()*6.283,ax=wp[0]+Math.cos(an)*2.2,ay=wp[1]+Math.sin(an)*2.2;
          if(this.walkable(ax,ay,sp)){a.amb=W.time;a.ambW=[ax,ay];this.set(a,'explore',ax,ay,0);return}}}}}   /* nothing in sight: follow the tracks toward the nearest herd it hunts */
      if(sp.food.fish&&this.atWater(i)&&Math.random()<.6){this.set(a,'fish');return}
      const plant=sp.food.grass||sp.food.browse||sp.food.fruit||sp.food.insects;
      if(plant){const f=this.bestFood(a);
        if(f.i===i&&Env.foodAt(i,sp.food)>.08){this.set(a,sp.diet==='herbivore'?'graze':'eat');return}
        if(f.s>.05){this.set(a,'forage',f.i%W.N+.5,(f.i/W.N|0)+.5,a.hunger>.8);return}
        if(a.hunger>.55){const g=this.bestFood(a,3.5);if(g.s>.03){this.set(a,'forage',g.i%W.N+.5,(g.i/W.N|0)+.5,0);return}}}   /* bare ground all round: walk on toward greener land further off */
      if(sp.food.fish&&Env.Wd[i]<40){const t=this.downhill(i,sp);this.set(a,'seekWater',t[0],t[1],0);a.wantFish=1;return}
      this.wander(a,sp.vision*2,'forage');return;
    }
    // 7. sleep
    const night=hr<5||hr>21,day=hr>7&&hr<18,sleepy=a.energy<.2||(sp.act==='day'&&night&&a.energy<.9)||(sp.act==='night'&&day&&a.energy<.9)||(sp.act==='dusk'&&(hr>10&&hr<16)&&a.energy<.85);
    if(sleepy){if(a.home&&Math.hypot(a.home.x-a.x,a.home.y-a.y)>1.2){this.set(a,'home',a.home.x,a.home.y,0);return}this.set(a,'sleep');return}
    if(st==='sleep'&&a.energy<.97&&!(sp.act==='day'&&day)&&!(sp.act==='night'&&night))return;
    // 7b. social life: grief, coming of age, calls, prides, the rut, leadership, territory (src/sim/social.js)
    if(typeof Social!=='undefined'&&Social.decide(a,s,hr,wx,i,juv))return;
    // 8. mating (males court the fittest receptive female; females choose)
    if(this.canMate(a)){
      if(a.sex==='M'){if(typeof Social!=='undefined'){if(Social.mate(a))return}else{const R=Math.max(12,sp.vision*2.5);let best=null,bd=R*R;this.near(a,R,(b,d2)=>{if(b.sp.kind===sp.kind&&b.sex==='F'&&d2<bd&&this.canMate(b)){bd=d2;best=b}});
        if(best){this.set(a,'mate',best.x,best.y,0,best.id);return}}
        if(sp.social==='solitary'||sp.social==='family'){this.wander(a,10,'seekMate');return}}   // roam to find a partner
    }
    // 9. groups: stay with the leader
    const L=this.leader(a);
    if(L&&L!==a){const d=Math.hypot(L.x-a.x,L.y-a.y),R=1.4+Math.sqrt(this.groups.get(a.group).members.size)*.6;
      if(d>R){this.set(a,'herd',L.x+(Math.random()-.5)*R,L.y+(Math.random()-.5)*R,d>R*3?1:d>R*1.7?.4:0,L.id);return}
      if(L.state==='sleep'||L.state==='rest'&&!(sp.roam&&a.energy>.4)){this.set(a,'rest');return}}
    if(typeof Social!=='undefined')Social.groups(a,juv);   // lone adults find or found a group; overfull groups split (src/sim/social.js)
    // 10. migration: move toward better habitat (season, food, temperature)
    const here=this.suit(sp,i)*(.3+Env.foodAt(i,sp.food));
    if((!L||L===a)&&here<.25&&sp.cls!=='domestic'){let best=null,bs=here;for(let k=0;k<14;k++){const an=Math.random()*6.283,r=8+Math.random()*22,x=a.x+Math.cos(an)*r,y=a.y+Math.sin(an)*r;
      if(!this.walkable(x,y,sp)||!this.clear(a,x,y))continue;const j=(y|0)*W.N+(x|0),v=this.suit(sp,j)*(.3+Env.foodAt(j,sp.food));if(v>bs*1.3){bs=v;best=[x,y]}}
      if(best){this.set(a,'migrate',best[0],best[1],0);return}}
    // 11. light grazing / resting / exploring
    if(a.hunger>.15&&Env.foodAt(i,sp.food)>.15&&Math.random()<.5){this.set(a,sp.diet==='herbivore'?'graze':'eat');return}
    if(this.leisure(a,s,juv))return;
    if(Math.random()<(sp.roam?.18:.35)){this.set(a,a.energy<(sp.roam?.25:.5)?'rest':'idle');return}   /* roamers (camels) keep walking through the day */
    this.wander(a,(!L||L===a)?Math.max(3,sp.vision*.8):2,'explore');
  },
  wander(a,r,st){
    for(let k=0;k<8;k++){const an=Math.random()*6.283,d=r*(.4+Math.random()*.6),x=a.x+Math.cos(an)*d,y=a.y+Math.sin(an)*d;
      if(this.walkable(x,y,a.sp)&&this.clear(a,x,y)&&this.suit(a.sp,(y|0)*W.N+(x|0))>.15&&(k>5||Math.random()<this.fearMul(a,x,y)+.1)){this.set(a,st,x,y,0);return}}
    this.set(a,'idle');
  },
  /* how far it is to water ON FOOT for this kind of animal: distances spread from every bank it can stand on over the
     ground it can walk (a goat's differs from a bison's). 65535 = no water it could ever reach from here. One field per
     way of moving (reach, fording), made again when the land or the water changes. */
  wd(sp){const k=sp.reach*2+(sp.ford?1:0)+(sp.desert?16:0),F=this.WF||(this.WF={}),v=Env.wv||0,n=W.N*W.N,f=F[k];if(f&&f.v===v&&f.D.length===n&&f.tv===(this.tv||0))return f.D;
    /* while the world is watched the old field serves a moment longer and the new one is reckoned a slice at a time: on a great map it was a stop of a tenth of a second and more, once for every way of moving */
    if(f&&f.D.length===n&&Slices.live()){(this.wq||(this.wq={}))[k]=sp;return f.D}
    const D=f&&f.D.length===n?f.D:new Uint16Array(n);Slices.all(this.wdRun(sp,D,Big.queue(n)));F[k]={v,tv:this.tv||0,D};if(this.wq)delete this.wq[k];return D},
  *wdRun(sp,D,q){const N=W.N,n=N*N;let h=0,t=0,m=0;D.fill(65535);
    for(let i=0;i<n;i++){if(!(i&4095))yield;if(W.H[i]<W.sea||Env.Wd[i]>2)continue;const x=i%N;if(!sp.desert&&this.dry(i)||!this.walkable(x+.5,(i/N|0)+.5,sp))continue;let ok=Env.Wd[i]<=1;if(!ok&&this.Wet)for(let e_=0,j;e_<8&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:e_===3?x<N-1?i+1:-1:e_===4?i-N-1:e_===5?i-N+1:e_===6?i+N-1:i+N+1,true);e_++)if(j>=0&&j<n&&this.Wet[j]){ok=true;break}if(ok){D[i]=0;q[t++]=i}}
    while(h<t){if(!(++m&1023))yield;const i=q[h++],x=i%N,d=D[i]+1;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&D[j]===65535&&W.H[j]>=W.sea&&this.walkable(j%N+.5,(j/N|0)+.5,sp)&&(sp.desert||!this.dry(j))){D[j]=d;q[t++]=j}}},
  /* the fields that are asked for, one after the other, two thousandths of a second in a picture */
  wgo(){Env.waterGo();let J=this.wjob;const n=W.N*W.N;if(J&&(J.W!==W||Warp.on))J=this.wjob=null;if(Warp.on){this.wq=null;return}
    if(!J){for(const k in this.wq||{}){const D=this.wfree&&this.wfree.length===n?this.wfree:new Uint16Array(n),q=this.wown&&this.wown.length===n?this.wown:(this.wown=new Int32Array(n));this.wfree=null;
        J=this.wjob={W,k,D,v:Env.wv||0,tv:this.tv||0,g:k==='men'?this.hwRun(D,q,this.HWo2&&this.HWo2.length===n?this.HWo2:(this.HWo2=new Uint8Array(n))):this.wdRun(this.wq[k],D,q),key:this.hkey()};delete this.wq[k];break}if(!J)return}
    if(!Slices.go(J.g,1.5))return;this.wjob=null;if(J.k==='men'){const o=this.HWF;this.HWF={k:J.key,D:J.D,t:W.time};this.wfree=o&&o.D}else{const o=this.WF&&this.WF[J.k];(this.WF||(this.WF={}))[J.k]={v:J.v,tv:J.tv,D:J.D};this.wfree=o&&o.D}},
  /* walk down the water-distance field; cells the species cannot enter are skipped, except the water itself (it drinks at the edge) */
  /* how far people have to walk to water (steps over ground they can cross; Env.Wd is the distance as the crow flies, and
     following it led people into the foot of a cliff with the river behind it, where they died of thirst) */
  hkey(){return(Env.wv||0)+':'+(this.tv||0)+':'+(W.brv||0)},
  hwd(){const n=W.N*W.N,key=this.hkey();const F=this.HWF;if(F&&F.k===key&&F.D.length===n)return F.D;if(F&&F.D.length===n&&W.time-F.t<DAY*.25&&W.time>=F.t)return F.D;   /* a bridge more or less: a quarter day later is soon enough */
    if(F&&F.D.length===n&&W.time>=F.t&&Slices.live()){if(!(this.wjob&&this.wjob.k==='men'))(this.wq||(this.wq={})).men=HUMAN;return F.D}
    const D=F&&F.D.length===n?F.D:new Uint16Array(n);Slices.all(this.hwRun(D,Big.queue(n),this.HWo&&this.HWo.length===n?this.HWo:(this.HWo=new Uint8Array(n))));
    this.HWF={k:key,D,t:W.time};if(this.wq)delete this.wq.men;return D},
  *hwRun(D,q,ok){const N=W.N,n=N*N;let a=0,b=0,m=0;D.fill(65535);
    for(let i=0;i<n;i++){if(!(i&4095))yield;ok[i]=this.walkable(i%N+.5,(i/N|0)+.5,HUMAN)?1:0;if(ok[i]&&this.atWater(i)){D[i]=0;q[b++]=i}}
    while(a<b){if(!(++m&2047))yield;const i=q[a++],x=i%N,d=D[i]+1;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&ok[j]&&D[j]>d){D[j]=d;q[b++]=j}}},
  downhill(i,sp){const N=W.N,D=sp&&sp!==HUMAN&&!sp.fly?this.wd(sp):sp===HUMAN&&this.hwd()[i]<65535?this.hwd():Env.Wd;let b=i;for(let k=0;k<8;k++){const x=b%N;let nb=b;for(let e_=0,j;e_<8&&(j=e_===0?b-N:e_===1?b+N:e_===2?x>0?b-1:-1:e_===3?x<N-1?b+1:-1:e_===4?b-N-1:e_===5?b-N+1:e_===6?b+N-1:b+N+1,true);e_++)if(j>=0&&j<N*N&&D[j]<D[nb]&&(!sp||D[j]<=1||!this.cost(sp,j)))nb=j;if(nb===b)break;b=nb;if(D[b]===0)break}return[b%N+.5,(b/N|0)+.5]},
  pickPrey(a){
    let best=null,bs=0,leaderT=null;const L=this.leader(a);
    if(a.sp.social==='pack'&&L&&L!==a&&L.state==='hunt'){const t=this.byId.get(L.tgt);if(t&&!t.dead)return t}      // pack hunts together
    this.near(a,a.sp.vision*a.g.vision,(b,d2)=>{if(b.owner&&typeof Herd!=='undefined'&&Herd.inPen(b))return;   /* the pen fence keeps wolves out; a herd in the open is fair game */if(this.suit(a.sp,this.idx(b),1)<.05||!this.clear(a,b.x,b.y))return;const w=this.canHunt(a,b);if(!w)return;
      /* worth it? more meat on a bigger animal (up to what it can eat), less on one that fights back (unless starving), and
         leave an animal another hunter is already chasing */
      const m=this.mass(b),ma=this.mass(a),val=Math.sqrt(Math.min(m,ma*1.3)),risk=cl(b.sp.aggr*m/Math.max(.2,ma)*.35,0,.8)*(a.hunger>.85?.4:1),
        rival=b.chT>W.time-3&&b.chBy!==(a.group||a.id)?.3:1,s=w*val*(1-risk)*rival*this.learnt(a,b)/(Math.sqrt(d2)+2);if(s>bs){bs=s;best=b}});
    return best;
  },
  /* ---------- actions (every step) ---------- */
  /* moving: src/sim/gait.js; the hunt: src/sim/predation.js */
  /* the way to (tx,ty): null = go straight; a waypoint; false = there is no way there (it rethinks) */
  route(a,tx,ty,d0){let r=a.route;
    if(r&&(Math.abs(r.tx-tx)+Math.abs(r.ty-ty)>2.5||W.time-r.t>DAY*.25))r=a.route=null;
    if(!r){if(d0<1.1||(a.rcT||0)>W.time)return null;a.rcT=W.time+.7+Math.random()*.5;
      if(this.clear(a,tx,ty))return null;
      const pts=this.plan(a,tx,ty);if(!pts){const f=a.nwN=Math.min(5,W.time-(a.nwT||0)<40?(a.nwN||0)+1:0);a.nwT=W.time;a.rcT=a.noWay=W.time+3*(1+f);return false}   /* a search that fails again and again is tried less and less often */
      r=a.route={tx,ty,pts,k:0,t:W.time}}
    while(r.k<r.pts.length&&Math.hypot(r.pts[r.k][0]-a.x,r.pts[r.k][1]-a.y)<.45)r.k++;
    if(r.k+1<r.pts.length&&((a.rsk=(a.rsk||0)+1)%10===0)&&this.clear(a,r.pts[r.k+1][0],r.pts[r.k+1][1]))r.k++;   /* cut corners when the next point is in plain view */
    if(r.k>=r.pts.length-1){a.route=null;return null}
    return r.pts[r.k]},
  /* A* over the cells, for this species (its reach, fording, the desert it shuns), in a box round the way */
  plan(a,tx,ty){const N=W.N,sp=a.sp,sx=Math.min(N-1,a.x|0),sy=Math.min(N-1,a.y|0),ex=Math.max(0,Math.min(N-1,tx|0)),ey=Math.max(0,Math.min(N-1,ty|0));
    if(Math.abs(ex-sx)+Math.abs(ey-sy)>140)return null;
    const pad=16,x0=Math.max(0,Math.min(sx,ex)-pad),x1=Math.min(N-1,Math.max(sx,ex)+pad),y0=Math.max(0,Math.min(sy,ey)-pad),y1=Math.min(N-1,Math.max(sy,ey)+pad);
    if(!this._g||this._g.length!==N*N){this._g=new Float32Array(N*N);this._st=new Uint32Array(N*N);this._pa=new Int32Array(N*N);this._sn=0}
    const g=this._g,st=this._st,pa=this._pa,sn=++this._sn,shun=this.shuns(a),inD=shun&&this.dry(sx+sy*N),Ac=this.Ac,Wt=this.Wet;
    const HK=[],HI=[];const push=(k,i)=>{let n=HK.length;HK.push(k);HI.push(i);while(n>0){const p=(n-1)>>1;if(HK[p]<=HK[n])break;[HK[p],HK[n]]=[HK[n],HK[p]];[HI[p],HI[n]]=[HI[n],HI[p]];n=p}};
    const pop=()=>{const i=HI[0],lk=HK.pop(),li=HI.pop();if(HK.length){HK[0]=lk;HI[0]=li;let n=0;for(;;){const l=2*n+1,r=l+1;let m=n;if(l<HK.length&&HK[l]<HK[m])m=l;if(r<HK.length&&HK[r]<HK[m])m=r;if(m===n)break;[HK[m],HK[n]]=[HK[n],HK[m]];[HI[m],HI[n]]=[HI[n],HI[m]];n=m}}return i};
    /* what was found out about a cell is kept for this search (each cell is asked about up to eight times); only from bad
       ground, where the answer depends on where one stands, is it asked anew */
    if(!this._ok||this._ok.length!==N*N)this._ok=new Uint32Array(N*N);const OK=this._ok,sn2=sn*2;
    const ok=(j,from)=>{const v=OK[j];if(v===sn2)return false;if(v===sn2+1)return true;const x=j%N,y=(j/N)|0;if(x<x0||x>x1||y<y0||y>y1)return false;if(shun&&!inD&&this.dry(j)){OK[j]=sn2;return false}const r=this.walkable(x+.5,y+.5,sp,from);if(r?this.cost(sp,j)===0:this.cost(sp,from)===0&&!(this.Hole&&this.Hole[from])&&!(this.Deep&&this.Deep[from]))OK[j]=r?sn2+1:sn2;return r};
    const s0=sy*N+sx;g[s0]=0;st[s0]=sn;pa[s0]=-1;push(0,s0);let end=-1,exp=0;
    const DX=[1,-1,0,0,1,1,-1,-1],DY=[0,0,1,-1,1,-1,1,-1];
    while(HK.length&&exp<5000){const i=pop(),x=i%N,y=(i/N)|0;exp++;
      if(Math.abs(x-ex)<=1&&Math.abs(y-ey)<=1){end=i;break}
      for(let k=0;k<8;k++){const nx=x+DX[k],ny=y+DY[k];if(nx<0||ny<0||nx>=N||ny>=N)continue;const j=ny*N+nx;
        if(!ok(j,i))continue;if(k>=4&&(!ok(y*N+nx,i)||!ok(ny*N+x,i)))continue;   /* no squeezing diagonally between two blocked cells */
        const c=(k>=4?1.414:1)+(Ac&&Ac[j]>=2&&!sp.climber?.7:0)+(Wt&&Wt[j]?1.5:0),ng=g[i]+c;
        if(st[j]!==sn||ng<g[j]-1e-4){st[j]=sn;g[j]=ng;pa[j]=i;push(ng+Math.hypot(nx-ex,ny-ey)*1.05,j)}}}
    if(end<0)return null;const P=[];for(let i=end;i!==-1&&i!==s0;i=pa[i])P.push(i);P.reverse();
    const pts=[];let pd=null;for(let k=0;k<P.length;k++){const i=P[k],nd=k+1<P.length?P[k+1]-i:null;if(nd!==pd||k===P.length-1)pts.push([i%N+.5,((i/N)|0)+.5]);pd=nd}   /* corners only */
    pts.push([tx,ty]);return pts},
  /* a.vm: what the picture shows - walking goes on a moment after a stop (a pause between two steps is not a halt) */
  act(a,dt,wx){this.act0(a,dt,wx);if(this.fine&&a.group&&a.sp.mass>=3&&!a.moving)this.elbow(a,dt,wx);if(a.moving){a.vmT=.18;a.vm=1}else{a.vmT=(a.vmT||0)-dt;a.vm=a.vmT>0?1:0}},
  act0(a,dt,wx){
    const sp=a.sp,st=a.state,i=this.idx(a);a.stT+=dt;a.moving=0;if(a.hit>0)a.hit-=dt;if(a.lunge>0)a.lunge-=dt;
    if(sp.fly&&typeof Birds!=='undefined'){Birds.act(a,dt,wx);return}   /* flying, landing, nesting (src/sim/birds.js) */
    if(st==='down')return;
    switch(st){
      case'graze':case'eat':{if(this.fine&&this.drift(a,dt,wx))break;   // a full meal takes a few seconds; big bodies remove more plants (FOOD_PER_HUNGER x mass)
        const want=Math.min(a.hunger,.12*dt),need=want*sp.mass*FOOD_PER_HUNGER,got=Env.eat(i,sp.food,need);const ate=want*Math.min(1,got/Math.max(1e-6,need));a.hunger=Math.max(0,a.hunger-ate);if(sp.desert||sp.mass<1)a.thirst=Math.max(0,a.thirst-ate*(sp.desert?.3:.45));   /* desert browsers, and small animals (hedgehogs, hares), get water from what they eat */
        if(got<need*.25||a.hunger<.04)a.think=0;break}
      case'drink':a.thirst=Math.max(0,a.thirst-dt*.25);a.wpos=[a.x,a.y];a.wfail=0;if(a.thirst<.04)a.think=0;break;
      case'fish':if(Math.random()<dt*.12*(this.ctx.s===1||this.ctx.s===2?1.3:.8)){a.hunger=Math.max(0,a.hunger-.3);a.think=0}if(a.stT>20)a.think=0;break;
      case'sleep':case'hibernate':case'rest':case'idle':if(st==='rest')a.energy=Math.min(1,a.energy+dt/DAY*.8);if(st==='idle'&&Math.random()<dt*.14)a.face=-a.face;break;   // looks around
      case'alert':case'hide':case'freeze':case'curl':case'pant':break;
      case'wallow':if(Math.random()<dt*5&&typeof FX!=='undefined'&&FX.near(a.x,a.y))FX.dust(a.x,a.y,[Math.random()-.5,Math.random()-.5]);break;
      case'play':this.playAct(a,dt,wx);break;
      case'bolt':if(this.move(a,dt,a.tx,a.ty,1,wx)&&a.home&&Math.hypot(a.home.x-a.x,a.home.y-a.y)<.8)this.hide(a);break;
      case'ring':{const th=this.byId.get(a.tgt);if(Math.hypot(a.tx-a.x,a.ty-a.y)>.25)this.move(a,dt,a.tx,a.ty,.6,wx);else if(th){a.mh=Math.atan2(th.y-a.y,th.x-a.x);a.face=(th.x-th.y)>(a.x-a.y)?1:-1;
        if(!this.juv(a)&&Math.hypot(th.x-a.x,th.y-a.y)<1.5&&th.state==='hunt')this.set(a,'defend',th.x,th.y,1,th.id)}break}
      case'manhunt':case'bluff':case'raid':if(typeof Encounters!=='undefined')Encounters.act(a,dt,wx);else a.state='idle';break;
      case'climb':a.climbT-=dt;if(a.climbT<=0){a.state='idle';a.think=0}break;
      case'hunt':this.hunt(a,dt,wx);break;
      case'feed':case'scavenge':{const c=this.corpses.find(c=>c.id===a.tgt);if(!c||c.meat<=0){a.think=0;a.state='idle';break}
        if((a.gT=(a.gT||0)-dt)<=0&&sp.hunts){a.gT=1;if(this.guard(a,c))break}
        if(this.move(a,dt,c.x+.25*a.face,c.y,st==='scavenge'&&a.hunger>.7,wx)){a.state='feed';const bite=Math.min(c.meat,dt*.12*sp.mass*.3);c.meat-=bite;a.hunger=Math.max(0,a.hunger-bite/(sp.mass*.3));if(sp.diet==='carnivore')a.thirst=Math.max(0,a.thirst-bite/(sp.mass*.3)*.8);   /* a kill's blood and flesh are most of a hunter's water */if(a.hunger<.05){a.think=0;a.state='idle';this.fed(a,c)}}break}
      case'flee':case'protect':{
        const th=this.byId.get(a.tgt);if(th){const dd=Math.hypot(th.x-a.x,th.y-a.y);if(dd>Math.min(a.sp.vision*1.5,this.fid(a,th)*(th.charge?3.2:2.1)+2)){a.state=a.stamina<.4?'pant':'alert';a.stT=0;a.alS=W.time;a.eyeD=dd;a.think=a.state==='pant'?2+Math.random()*2:.6;break}
          if(dd<4&&a.stT>.5&&a.think>.5)a.think=.3}
        let run=1;if(st==='protect'){const k=this.byId.get(a.keep);if(k&&!k.dead&&Math.hypot(k.x-a.x,k.y-a.y)>1.2)run=0}   // a mother never outruns her young
        if(this.move(a,dt,a.tx,a.ty,run,wx))a.think=0;break}
      case'defend':{const th=this.byId.get(a.tgt);if(!th||th.dead||a.stT>4||th.state!=='hunt'&&a.stT>1){a.state='idle';a.think=0;break}
        if(this.move(a,dt,th.x,th.y,1,wx)){a.bite=(a.bite||0)-dt;if(a.bite<=0){a.bite=.9+Math.random()*.5;a.lunge=.3;if(Math.random()<.6)this.wound(th,.12*Math.sqrt(this.mass(a)/Math.max(.3,this.mass(th)))*sp.aggr,a,'killed in a fight')}
          if(!th.dead&&(th.state!=='hunt'||Math.random()<dt*.6)){this.flee(th,a);th.fail=6;th.charge=0}}break}
      case'display':case'fight':case'mourn':if(typeof Social!=='undefined')Social.act(a,dt,wx);else a.state='idle';break;
      case'mate':{const b=this.byId.get(a.tgt);if(!b||b.dead||!this.canMate(b)){a.think=0;a.state='idle';break}
        if(b.sex==='F'&&typeof Social!=='undefined'&&Math.hypot(b.x-a.x,b.y-a.y)<1.2&&!Social.accept(b,a)){a.cool=sp.cool*.12;a.state='idle';a.think=0;break}   /* she turns him down: a stronger male is near */
        if(this.move(a,dt,b.x,b.y,0,wx)||Math.hypot(b.x-a.x,b.y-a.y)<.7){if(b.sex==='F'){b.preg=sp.gest*(.9+Math.random()*.2);b.mate=a.id}a.cool=sp.cool*.4;a.state='idle';a.think=0}break}
      case'lurk':if(a.lk){if(Math.random()<dt*.1)a.face=-a.face;break}   // waiting by a guarded kill; walking to its waiting place falls through
      default:{ // moving states
        const tg=(st==='herd'||st==='follow')?this.byId.get(a.tgt):null;
        if(tg&&!tg.dead&&Math.hypot(tg.x-a.tx,tg.y-a.ty)>2){a.tx=tg.x+(a.tx-tg.x)*.3;a.ty=tg.y+(a.ty-tg.y)*.3}
        if(this.move(a,dt,a.tx,a.ty,a.run,wx)){
          if(st==='forage')a.state=sp.diet==='herbivore'?'graze':'eat';else if(st==='seekWater'){if(this.atWater(i))a.state=a.wantFish?'fish':'drink';else{a.state='idle';a.wfail=(a.wfail||0)+1}}else if(st==='home')a.state='sleep';else a.state='idle';
          a.wantFish=0;a.think=Math.min(a.think,st==='forage'||st==='seekWater'?2:.3)}
      }
    }
    if(a.fail>0)a.fail=Math.max(0,a.fail-dt);
    if(!a.moving&&st!=='feed'&&st!=='hunt'&&Math.random()<dt*1.5){   // personal space: resting/grazing animals drift apart instead of stacking
      const r=.55*a.sp.h;let px=0,py=0;this.near(a,r,b=>{if(b.sp.kind===a.sp.kind&&!(b.mother===a.id||a.mother===b.id)){const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy)||.01;px+=dx/d;py+=dy/d}});
      if(px||py){const d=Math.hypot(px,py),nx=a.x+px/d*.18,ny=a.y+py/d*.18;if(this.walkable(nx,ny,a.sp,this.idx(a))){a.x=nx;a.y=ny}}}
  },
  /* injury: health loss, bleeding (keeps draining health until it clots), blood on the ground, a flinch */
  wound(v,dmg,src,cause){
    if(v.dead)return;v.hp-=dmg;v.bleed=Math.min(1.5,(v.bleed||0)+dmg*1.7);if(typeof FX!=='undefined'&&dmg>.03&&FX.near(v.x,v.y))FX.blood(v.x,v.y,[Math.random()-.5,Math.random()-.5],3+Math.min(10,dmg*24)|0);   /* drops fly from the wound */v.hit=.35;v.stamina=Math.max(0,v.stamina-.12);v.lastHurt=cause;
    for(let k=0;k<2+dmg*12;k++)this.splat(v.x+(Math.random()-.5)*.6,v.y+(Math.random()-.5)*.35,.09+Math.random()*.14*Math.sqrt(v.sp.mass));
    if(v.hp<=0){this.die(v,cause,src);return}
    if(v.hp<.2&&v.state!=='hunt'){v.state='down';v.stT=0;v.think=1.5}            // collapses: too weak to run
    else if(v.state!=='hunt'&&v.state!=='defend'&&v.state!=='down')v.think=0;
  },
  splat(x,y,s,v){this.blood.push({x,y,s,t:0,r:Math.random()*6.28,v:v!=null?v:Math.random()*6|0});if(this.blood.length>700)this.blood.splice(0,this.blood.length-700)},

  /* ---------- statistics (from the live entities only) ---------- */
  sample(){
    const by={};let hp=0,pred=0,prey=0;for(const a of this.list){by[a.spId]=(by[a.spId]||0)+1;hp+=a.hp;if(a.sp.hunts)pred++;else prey++}
    const h=this.stats.hist;h.push({t:W.time,n:this.list.length,by,pred,prey,hp:this.list.length?hp/this.list.length:0,veg:Env.coverage(),births:this.stats.births,deaths:this.stats.deaths});
    if(h.length>360)h.shift();
  },
  /* domestic hooks for future civilizations */
  setOwner(a,owner){a.owner=owner;a.tame=1},
  removeAt(c,r){for(const a of this.list)if((a.x-c[0]-.5)**2+(a.y-c[1]-.5)**2<=(r+.5)**2)this.die(a,'removed by a god')}
};
DV.on('simStep',sd=>{if(W&&Eco.cells)Eco.update(sd)});
DV.on('terrainChanged',(x0,y0,x1,y1)=>{if(Eco.Ac)Eco.terrain(x0-2,y0-2,x1+2,y1+2)});
DV.on('hydroRebuilt',()=>{if(Eco.Ac)Eco.rivers()});

DV.on('terrainChanged',()=>{Eco.dmDirty=1});   /* the desert mask follows terrain edits (recomputed in update, at most twice a second) */

;
DV.on('worldReset',()=>{Eco.WF={};Eco.wq=null;Eco.wjob=null;Eco.HWF=null});
