/* ---- src/sim/spread.js ---- */
'use strict';
/* ===== The first animals: a thousand of them, on every land =====
   Before, about 600 animals were thrown at random over the whole world: a kind of which there were nine had them all on two or three
   lands, and a continent four times as large as the others could be without a single wolf. Now a new world begins with a thousand wild
   animals (more or fewer as the maker of the world has set it), and
     lands      every continent and island (land that hangs together) is looked at by itself
     a group    each kind has at least one group, with male and female, on every land where it can live: where there is ground of its
                own (desert for the camel, woods for the boar, heights for the goat) and enough of it to feed on (Spread.need)
     the rest   is shared out by how much ground a kind has on each land, so that a large land has more herds than a small one
     apart      each group begins as far as it can from the others of its kind, and not on top of other animals
   Later, when a kind has vanished from a land it lived on but still lives elsewhere, a few find the way back in time, over the ice, swimming or
   on driftwood; what is gone from the whole world does not come back by this. */
const WILD_START=1000;
const Spread={
  off:0,home:[],at:0,came:0,_L:null,done:null,
  reset(){this.home=[];this.at=0;this.came=0;this._L=null;this.done=null},
  /* the lands: which cell belongs to which, and how large each is */
  lands(){const N=W.N,M=N*N,k=this._L;if(k&&k.H===W.H&&k.tv===Eco.tv)return k;const H=W.H,sea=W.sea,R=new Int16Array(M).fill(-1),q=new Int32Array(M),S=[];
    for(let s=0;s<M;s++){if(R[s]!==-1||H[s]<sea)continue;const id=S.length<32000?S.length:31999;let n=1;q[0]=s;R[s]=id;
      for(let h=0;h<n;h++){const i=q[h],x=i%N;if(x>0&&R[i-1]===-1&&H[i-1]>=sea){R[i-1]=id;q[n++]=i-1}if(x<N-1&&R[i+1]===-1&&H[i+1]>=sea){R[i+1]=id;q[n++]=i+1}if(i>=N&&R[i-N]===-1&&H[i-N]>=sea){R[i-N]=id;q[n++]=i-N}if(i+N<M&&R[i+N]===-1&&H[i+N]>=sea){R[i+N]=id;q[n++]=i+N}}
      S[id]=(S[id]||0)+n}
    return this._L={R,S,H,tv:Eco.tv}},
  /* how many cells of its own ground a kind needs to live on a land */
  need(sp){return sp.mass<=.5?8:sp.hunts&&sp.mass>=1.5?60:sp.mass>=2.5?28:18},
  kinds(){return Object.keys(SPECIES).filter(id=>{const sp=SPECIES[id];return!sp.made&&!sp.aquatic&&(sp.cls==='wild'&&sp.dens>0||WILD_STOCK[id])})},
  /* for every land and kind: the ground there is (own) and some places on it (at), the better ones more likely */
  survey(K){const N=W.N,{R,S}=this.lands(),st=N>300?2:1,P=S.map(()=>null),TOP=28;
    for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x,l=R[i];if(l<0||S[l]<10)continue;const big=S[l]>900&&st>1;if(big&&((x&1)||(y&1)))continue;const w=big?4:1,row=P[l]||(P[l]=K.map(()=>({own:0,at:[],lo:0})));
      for(let k=0;k<K.length;k++){const s=Eco.suit(SPECIES[K[k]],i);if(s<=.12)continue;const c=row[k];c.own+=s*w;const key=Math.pow(Math.random(),1/s);
        if(c.at.length<TOP)c.at.push([key,i]);else{if(!c.lo){c.at.sort((a,b)=>a[0]-b[0]);c.lo=1}if(key>c.at[0][0]){c.at[0]=[key,i];let j=0;while(j<TOP-1&&c.at[j][0]>c.at[j+1][0]){const t=c.at[j];c.at[j]=c.at[j+1];c.at[j+1]=t;j++}}}}}
    return P},
  /* of the places of a kind on a land: the one furthest from its own kind, and from the others */
  pick(C,A,id){let b=null,bs=-1;const N=W.N;for(const c of C.at){if(c[2])continue;const x=c[1]%N+.5,y=(c[1]/N|0)+.5;let d=60,e=9;for(const g of A){const q=Math.hypot(g[0]-x,g[1]-y);if(g[2]===id){if(q<d)d=q}else if(q<e)e=q}const s=d+e*1.5+Math.random()*4;if(s>bs){bs=s;b=c}}if(b)b[2]=1;return b?[b[1]%N+.5,(b[1]/N|0)+.5]:null},
  /* a group with male and female; those who live alone keep a few steps apart */
  put(id,x,y,n){const sp=SPECIES[id],alone=sp.social==='solitary';let made=[];if(!alone)made=Eco.release(id,x,y,n);else for(let k=0;k<n;k++)for(let q=0;q<9;q++){const r=k?2+Math.random()*4:0,an=Math.random()*6.283,a=Eco.spawn(id,x+Math.cos(an)*r,y+Math.sin(an)*r,{sex:k%2?'F':'M'});if(a){a.grown=1;if(sp.burrow)a.home={x:a.x,y:a.y};made.push(a);break}}
    if(made.length&&n>1)for(const s of['M','F'])if(!made.some(a=>a.sex===s))for(let q=0;q<24;q++){const r=.7+q*.12,an=Math.random()*6.283,a=Eco.spawn(id,x+Math.cos(an)*r,y+Math.sin(an)*r,{sex:s});if(!a)continue;a.grown=1;const G=made[0].group&&Eco.groups.get(made[0].group);if(G)Eco.join(a,G);if(sp.burrow)a.home=made[0].home||{x:a.x,y:a.y};made.push(a);break}
    /* they come in their prime: old founders died before they had young, and a small island lost its kind within a few years */
    for(const a of made){a.age=Math.min(a.life*.45,sp.mature*(1+Math.random()*.7));a.born=W.time-a.age*YEAR;a.cool=Math.random()*.15;if(sp.cls==='domestic'){a.tame=0;a.owner=null}}return made},
  stock(goal){const K=this.kinds(),P=this.survey(K),J=[],{S}=this.lands();
    for(let l=0;l<P.length;l++)if(P[l])for(let k=0;k<K.length;k++){const c=P[l][k],id=K[k],sp=SPECIES[id];if(c.own<this.need(sp)||!c.at.length)continue;const av=sp.mass<=.5&&!sp.fly&&!sp.desert?Math.max(4,(sp.group[0]+sp.group[1])/2):sp.social==='solitary'?2:Math.max(2,(sp.group[0]+sp.group[1])/2);
      J.push({l,id,sp,c,av,min:2,w:c.own*sp.dens*(WILD_STOCK[id]||.7)*(sp.hunts?.55:1)*(sp.mass<=.5&&!sp.fly?.7:1)})}
    if(!J.length)return 0;
    /* a whole group everywhere if the number allows it, pairs if not */
    let s=0;for(const j of J)s+=j.av;const full=Math.min(1,goal*.72/s);for(const j of J)j.min=Math.max(2,Math.min(Math.round(j.av*full*(.85+Math.random()*.3)),j.c.own/4|0||2));
    /* the rest by the ground: one measure for all, found so that the sum is right */
    const tops={};for(const j of J)if(j.sp.popMax)tops[j.id]=(tops[j.id]||0)+j.w;
    const want=(j,f)=>{let v=Math.max(j.min,f*j.w);if(j.sp.popMax)v=Math.max(j.min,Math.min(v,j.sp.popMax*.7*j.w/tops[j.id]));return Math.min(v,Math.max(j.min,j.c.own*.12))};
    let a=0,b=1;const sum=f=>{let q=0;for(const j of J)q+=want(j,f);return q};while(sum(b)<goal&&b<1e6)b*=2;for(let i=0;i<40;i++){const m=(a+b)/2;if(sum(m)<goal)a=m;else b=m}
    let rest=0;const A=S.map(()=>[]);let n=0;this.home=[];const H=new Map();
    for(const j of J){const v=want(j,b)+rest;j.n=Math.max(j.min,Math.round(v));rest=v-j.n}
    J.sort((p,q)=>q.sp.mass-p.sp.mass);
    for(const j of J){let got=0;const pm=j.sp.popMax;if(pm)j.sp.popMax=1e4;for(let q=0;q<j.c.at.length&&got<j.n;q++){const at=this.pick(j.c,A[j.l],j.id);if(!at)break;let g=j.sp.social==='solitary'?(got?1:2):Math.max(2,Math.min(j.sp.group[1],Math.round(j.av*(.7+Math.random()*.6))));const left=j.n-got;if(g>left)g=got?left:Math.max(2,left);else if(left-g===1&&j.sp.social!=='solitary')g++;if(j.sp.groupMax)g=Math.min(g,j.sp.groupMax);
        const m=this.put(j.id,at[0],at[1],g);if(!m.length)continue;got+=m.length;A[j.l].push([at[0],at[1],j.id]);if(!H.has(j.l))H.set(j.l,[Math.floor(at[1])*W.N+Math.floor(at[0]),[]]);if(H.get(j.l)[1].indexOf(j.id)<0)H.get(j.l)[1].push(j.id)}
      if(pm)j.sp.popMax=pm;n+=got}
    /* where the ground of a kind was too broken, a few are missing: put with the kinds that have room */
    for(let q=0;q<400&&n<goal-2;q++){const j=J[Math.random()*J.length|0];if(j.sp.popMax||j.sp.hunts||j.w<=0||Math.random()>j.w*b/(j.min+1))continue;const c=j.c.at[Math.random()*j.c.at.length|0][1],m=this.put(j.id,c%W.N+.5,(c/W.N|0)+.5,Math.min(goal-n,Math.max(2,j.sp.group[0])));n+=m.length}
    this.home=[...H.values()];return n},
  /* twice a year: a land that has lost one of its kinds */
  back(){if(this.off||!this.home.length||!Eco.list.length||Eco.list.length>=ANIMAL_CAP)return;const N=W.N,{R}=this.lands(),L={},all={};for(const a of Eco.list){if(a.dead||a.owner)continue;all[a.spId]=(all[a.spId]||0)+1;const l=R[(a.y|0)*N+(a.x|0)];if(l>=0)L[l+a.spId]=1}
    const Q=[];for(const[c,ks]of this.home){const l=R[c];if(l<0)continue;for(const id of ks)if(!L[l+id]&&(all[id]||0)>=4&&SPECIES[id]&&!(SPECIES[id].popMax&&all[id]>=SPECIES[id].popMax))Q.push([l,id])}
    if(!Q.length)return;let n=Math.max(1,Math.ceil(Q.length*.2));const T=typeof Folk!=='undefined'&&Folk.tribes?[...Folk.tribes.values()]:[];
    for(let t=0;t<n*3&&n>0&&Q.length;t++){const[l,id]=Q.splice(Math.random()*Q.length|0,1)[0],sp=SPECIES[id];if(typeof Wild!=='undefined'&&!Wild.off&&(all[id]||0)>=Wild.room(sp))continue;
      for(let k=0;k<1500;k++){const x=1+Math.random()*(N-2),y=1+Math.random()*(N-2),i=(y|0)*N+(x|0);if(R[i]!==l||Eco.suit(sp,i)<.25||T.some(v=>Math.hypot(v.camp.x-x,v.camp.y-y)<16))continue;const m=this.put(id,x,y,Math.max(2,sp.group[0]));if(m.length){this.came++;n--;break}}}},
};
{const P0=Eco.populate;Eco.populate=function(){const o=cfg.opt||{};if(Spread.off||o.calm)return P0.apply(this,arguments);
   /* the room of the land for each kind is counted as before */
   let tot=0;for(const id in SPECIES){const sp=SPECIES[id];if(sp.cls==='wild')tot+=this.area[id]*sp.dens*.7*(sp.hunts?.55:1);else if(WILD_STOCK[id])tot+=(this.area[id]||0)*sp.dens*WILD_STOCK[id]}
   const goal=Math.round(WILD_START*(o.life||1)),fit=this.fit=Math.min(1,goal/Math.max(1,tot));for(const id in SPECIES)this.cap[id]=Math.max(6,Math.round(this.area[id]*SPECIES[id].dens*2.4*fit));
   {let s=0;for(const id in this.cap)s+=this.cap[id];const k=ANIMAL_CAP/Math.max(1,s);if(k>1)for(const id in this.cap)this.cap[id]=Math.round(this.cap[id]*k)}
   Spread.stock(goal);Spread.done=W;
   this.base={};this.baseD=0;for(const a of this.list)if(!a.owner&&(a.sp.cls==='wild'||!a.sp.tameOnly))this.base[a.spId]=(this.base[a.spId]||0)+1};
 /* the wild goats, sheep and horses are among them already */
 const H0=Herd.wild;Herd.wild=function(){if(Spread.done===W&&!Spread.off)return;return H0.apply(this,arguments)}}
DV.on('worldReset',()=>Spread.reset());
DV.on('simStep',()=>{if(W.time<Spread.at)return;const f=Spread.at;Spread.at=W.time+YEAR/2;if(f)try{Spread.back()}catch(e){console.error(e)}});
SAVE_MODS.Spread=[()=>Spread,'off _L done'];
{const U=SaveGame.unpack;SaveGame.unpack=function(){Spread.reset();const r=U.apply(this,arguments),f=()=>{Spread._L=null;Spread.done=W;Spread.at=+Spread.at||0;Spread.came=+Spread.came||0;const M=W.N*W.N;Spread.home=(Array.isArray(Spread.home)?Spread.home:[]).filter(h=>Array.isArray(h)&&h[0]>=0&&h[0]<M&&Array.isArray(h[1])).map(h=>[h[0]|0,h[1].filter(id=>SPECIES[id])])};if(r&&r.then)return r.then(v=>{f();return v});f();return r}}

