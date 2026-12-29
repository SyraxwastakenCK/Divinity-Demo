/* ---- src/sim/streets.js ---- */
'use strict';
/* ===== Streets and quarters =====
   A settled people does not scatter its houses round the fire for ever: once it is a village it has a street plan, and
   every new building is set on it. The plan is made for the ground it lies on:
     village   a main street through the square and a way across it, both bending round water, rock and what stands there
     town      lanes to either side of the main street, houses on both sides of them, gardens between the rows
     city      further lanes that join the first ones into blocks
   Streets run along the two directions the buildings face, so that fronts look onto the street. A street is only trodden
   as far as houses stand on it; the two main ones run on to the gates of the wall (fort.js).
   Four quarters lie between the main streets, each with its own work and name: the waterside, the craftsmen towards the
   wood, the farmers towards the good soil, and the high quarter for the temple's folk, the lord and the noble houses.
   What stood there before the plan stays where it is; streets go round it, and when a house is rebuilt it moves to one. */
const STREET_NAMES={
  main:[['High Street','Broad Street','King\'s Way','Long Street'],['Caravan Road','Palm Street','The Long Souk','Sultan\'s Way']],
  water:[['Water Street','Bridge Street','Fisher Row','Well Lane','Mill Lane','Willow Lane'],['Cistern Street','Well Street','Water-Carriers\' Lane','Reed Lane','Jar Lane','Fountain Lane']],
  craft:[['Smith Street','Potter Row','Tanner Lane','Hammer Lane','Weaver Street','Cooper Row'],['Coppersmith Street','Dyer Lane','Carpet Lane','Potter Street','Saddler Row','Weaver Lane']],
  farm:[['Field Street','Barley Lane','Ox Lane','Orchard Lane','Hay Lane','Baker Street'],['Date Lane','Granary Street','Camel Lane','Orchard Street','Baker Lane','Barley Lane']],
  high:[['Temple Street','Hill Street','Chapel Lane','Garden Lane','Bell Lane','Rose Lane'],['Temple Street','Garden Street','Jasmine Lane','Scholar Lane','Judge\'s Lane','Lamp Lane']]};
const QUARTER_NAMES={
  square:[['the Green','Market Square'],['the Well Court','Caravan Square']],
  water:[['Waterside','Bridge End','Well End','Lower End'],['the Cistern Quarter','the Well Quarter','the Lower Quarter']],
  craft:[['Smithfield','Hammer End','Wood End','the Craftsmen\'s Quarter'],['the Dyers\' Quarter','the Coppersmiths\' Quarter','the Weavers\' Quarter']],
  farm:[['Field End','Barley End','Orchard End','Drovers\' End'],['the Date Quarter','the Drovers\' Quarter','the Granary Quarter']],
  high:[['the High Quarter','the Hill','Upper End','Temple End'],['the Palm Quarter','the Upper Quarter','the Garden Quarter']]};
const QUARTER_WORK={water:'fishers, carriers and mills',craft:'smiths, potters and their halls',farm:'farmers and herders',high:'the temple, the lord and the noble houses',square:'the market, the hall and the well'};
const Streets={
  R:[0,13,18.5,24],HALF:.45,
  h(t,k){const v=Math.sin((t.id+1)*127.1+(t.camp.x|0)*311.7+(t.camp.y|0)*74.7+k*53.3)*43758.5453;return v-Math.floor(v)},
  /* how far the place has come (it never goes back) */
  stage(t){if(!t||!t.camp||t.camp.kind!=='village'||t.moving)return 0;const n=t.members.size,P=t.street&&t.street.at===t.camp.since?t.street.stage:0,town=Town.is(t);return Math.max(P,town&&n>=48?3:town||n>=30?2:1)},
  dry(t){return typeof Fort!=='undefined'&&Fort.dry(t)},
  /* the plan of a place, made once and widened as it grows */
  plan(t){const s=this.stage(t);if(!s)return null;let P=t.street;if(P&&P.at===t.camp.since&&P.stage===s)return P;if(!P||P.at!==t.camp.since){P=t.street={at:t.camp.since,stage:0,S:[],Q:[],rev:0};this.quartersOf(t,P)}
    for(let l=P.stage+1;l<=s;l++)this.widen(t,P,l);P.stage=s;P.rev++;return P},
  /* the streets are full */
  more(t){const P=t.street;if(!P||P.stage<2||(P.x||0)>=4||P.xt>W.time)return false;if(this.widen(t,P,P.stage,1)){P.x=(P.x||0)+1;P.rev++;return true}P.xt=W.time+DAY*4;return false},
  has(t){return!!(t&&t.street&&t.camp&&t.street.at===t.camp.since&&t.camp.kind==='village')},
  /* ---------- quarters ---------- */
  quartersOf(t,P){const L=Layout.orient(t),de=this.dry(t)?1:0,wet=!!(L.style==='river'||Env.Wd[Eco.idx(t.camp)]<=7),D=[[-1,-1],[1,-1],[1,1],[-1,1]],cos=(q,a)=>{const n=Math.SQRT2;return(q[0]*Math.cos(a)+q[1]*Math.sin(a))/n};
    const want=[['water',q=>cos(q,L.water)*1.4],['farm',q=>cos(q,L.soil)],['high',q=>cos(q,L.sacred)*.6-(q[0]+q[1])*.45],['craft',q=>cos(q,L.wood)]];let best=null,bs=-1e9;
    const perm=(a,i)=>{if(i===4){let s=0;for(let k=0;k<4;k++)s+=want[k][1](D[a[k]]);if(s>bs){bs=s;best=a.slice()}return}for(let j=i;j<4;j++){[a[i],a[j]]=[a[j],a[i]];perm(a,i+1);[a[i],a[j]]=[a[j],a[i]]}};perm([0,1,2,3],0);
    P.Q=want.map((w,k)=>{const N=QUARTER_NAMES[w[0]][de];let i=Math.floor(this.h(t,k+3)*N.length);if(w[0]==='water'&&!de)i=wet?i%2:2+i%2;return{role:w[0],sx:D[best[k]][0],sy:D[best[k]][1],name:N[i]}});P.sq=QUARTER_NAMES.square[de]},
  /* the quarter a place belongs to; the square is the middle */
  quarter(t,x,y){if(!this.has(t))return null;const P=t.street,dx=x-t.camp.x,dy=y-t.camp.y;if(Math.hypot(dx,dy)<4.3)return{role:'square',name:P.sq[P.stage>1?1:0]};return P.Q.find(q=>q.sx===(dx<0?-1:1)&&q.sy===(dy<0?-1:1))},
  role(t,r){return this.has(t)?t.street.Q.find(q=>q.role===r):null},
  /* ---------- laying the streets ---------- */
  ground(t,x,y){const N=W.N;if(x<3||y<3||x>N-4||y>N-4||!Folk.ok(x,y))return false;const i=(y|0)*N+(x|0);if(Eco.Wet[i]||W.H[i]<W.sea||W.Vo[i]>=.05||Eco.Ac[i]>=2)return false;if(W.oases&&W.oases.length){const z=oasisNear(x,y);if(z&&z.d<z.o.rs+.4)return false}return true},
  free(t,x,y,B){for(const b of B)if(x>b[0]&&x<b[1]&&y>b[2]&&y<b[3])return false;return!(t.holy&&Sanctum.inside(t.holy,x,y,.5))},
  /* a line from (x,y) towards a, half a cell at a time, turning out of the way of water, rock and houses, and back to its course */
  run(t,x,y,ax,ay,len,B,amp,ph,hard){const out=[[x,y]],a0=Math.atan2(ay,ax),x0=x,y0=y;let a=a0,fail=0;for(let u=.5;u<=len;u+=.5){const off=(x-x0)*-ay+(y-y0)*ax,want=a0+Math.atan2(amp*Math.sin(u*.27+ph)*Math.min(1,u/4)-off,4);let c=null;
      for(const soft of hard?[0]:[0,1]){for(const d of[0,.3,-.3,.6,-.6,.95,-.95,1.25,-1.25]){const q=want+d;let ok=1;for(const r of[.5,1.1,1.7]){const X=x+Math.cos(q)*r,Y=y+Math.sin(q)*r;if(!this.ground(t,X,Y)||!soft&&u>1.5&&!this.free(t,X,Y,B)){ok=0;break}}if(ok){c=q;break}}if(c!=null)break}
      if(c==null)break;a=c;x+=Math.cos(a)*.5;y+=Math.sin(a)*.5;out.push([+x.toFixed(2),+y.toFixed(2)])}return out},
  widen(t,P,lv,more){const c=t.camp,L=Layout.orient(t),h=k=>this.h(t,k),de=this.dry(t)?1:0,used=new Set(P.S.map(s=>s.name)),B=[];for(const b of Settle.list){if(b.gone||b.item||b.kind==='bridge'||Math.abs(b.x-c.x)>30||Math.abs(b.y-c.y)>30)continue;const f=Settle.wide(b);if(b.kind==='field')B.push([b.x-1.5,b.x+1.5,b.y-1.9,b.y+.3]);else B.push([b.x-f*.36-.5,b.x+f*.36+.5,b.y-.3-f*.36-.5,b.y-.3+f*.36+.5])}
    const name=(role,k)=>{const N=STREET_NAMES[role][de],i0=Math.floor(h(k)*N.length);for(let i=0;i<N.length;i++){const n=N[(i0+i)%N.length];if(!used.has(n)){used.add(n);return n}}for(const r in STREET_NAMES)for(const n of STREET_NAMES[r][de])if(!used.has(n)){used.add(n);return n}return N[i0]+' End'};
    const add=(o,x,y,ax,ay,len,amp,k)=>{const p=this.run(t,x,y,ax,ay,len,B,amp,h(k)*6.28,more);if(p.length<8)return null;o.id=P.S.length;o.lv=lv;o.p=p;o.ax=Math.abs(ax)>Math.abs(ay)?'x':'y';o.d=[ax,ay];P.S.push(o);return o};
    if(more){/* every plot is taken: one lane more, off any street, where there is room between the others */
      const K=[],R0=this.R[P.stage],all=P.S.slice();for(const s of all)for(let i=8;i<s.p.length-2;i+=3){const[x,y]=s.p[i],r=Math.hypot(x-c.x,y-c.y);if(r>R0)break;for(const e of[1,-1]){const ax=s.ax==='x'?0:e,ay=s.ax==='x'?e:0;let near=0;for(const u of[2.5,5,7.5])if(this.near(t,x+ax*u,y+ay*u,u<3?2.3:3.6)){near=1;break}if(!near)K.push([r+Math.hypot(x+ax*6-c.x,y+ay*6-c.y),s,i,e,ax,ay])}}
      K.sort((a,b)=>a[0]-b[0]);for(const[,s,i,e,ax,ay]of K.slice(0,14)){const[x,y]=s.p[i],Q=this.quarter(t,x+ax*5,y+ay*5);if(this.run(t,x,y,ax,ay,10,B,.55,1,1).length<14)continue;if(add({k:'lane',name:name(Q&&Q.role!=='square'?Q.role:'craft',80+P.S.length),par:s.id,at:i},x,y,ax,ay,10,.55,90+P.S.length))return true}
      return false}
    if(lv===1){/* the main street lies towards the water or along it, whichever runs further */
      const wx=Math.cos(L.water),wy=Math.sin(L.water),reach=(ax,ay)=>this.run(t,O[0],O[1],ax,ay,18,B,0,0).length;
      /* the square itself may lie by a pool or a rock where no street can start: then they cross on the nearest good ground */
      let O=[c.x,c.y],bo=-1;for(const r of[0,2,3.5,5,7]){for(let k=0;k<(r?10:1);k++){const x=c.x+Math.cos(k*.63+r)*r,y=c.y+Math.sin(k*.63+r)*r;if(!this.ground(t,x,y))continue;const A=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>this.run(t,x,y,d[0],d[1],12,B,0,0).length),v=A.reduce((a,b)=>a+b,0)-r*2+(A.filter(q=>q>=8).length)*6;if(v>bo){bo=v;O=[x,y]}}if(bo>=(r?40:26))break}
      const X=reach(1,0)+reach(-1,0)+(Math.abs(wx)>Math.abs(wy)?8:0),Y=reach(0,1)+reach(0,-1)+(Math.abs(wx)>Math.abs(wy)?0:8),m=X>=Y?[1,0]:[0,1],q=X>=Y?[0,1]:[1,0],mn=name('main',1);
      for(const s of[1,-1])add({k:'high',name:mn},O[0],O[1],m[0]*s,m[1]*s,26,1.1,10+s);
      for(const s of[1,-1]){const d=[q[0]*s,q[1]*s],Q=P.Q.slice().sort((a,b)=>(b.sx*d[0]+b.sy*d[1])-(a.sx*d[0]+a.sy*d[1])||0).slice(0,2),A={water:L.water,craft:L.wood,farm:L.soil,high:L.sacred};Q.sort((a,b)=>Math.cos(A[b.role]-Math.atan2(d[1],d[0]))-Math.cos(A[a.role]-Math.atan2(d[1],d[0])));add({k:'cross',name:name(Q[0].role,20+s)},O[0],O[1],d[0],d[1],26,.9,30+s)}
      return}
    /* lanes: from a point on a main street to either side of it */
    const hi=P.S.filter(s=>s.k==='high'),cr=P.S.filter(s=>s.k==='cross'),from=(S,u,len,k)=>{for(const s of S){const i=Math.round((s.ax==='y'?u:u*1.12)*2);if(s.p.length<i+3)continue;const[x,y]=s.p[i];for(const e of[1,-1]){const ax=s.ax==='x'?0:e,ay=s.ax==='x'?e:0,Q=this.quarter(t,x+ax*5+s.d[0]*2,y+ay*5+s.d[1]*2);add({k:'lane',name:name(Q&&Q.role!=='square'?Q.role:'craft',k+s.id*7+e),par:s.id,at:i},x,y,ax,ay,len,.55,k+s.id*5+e)}}};
    if(lv===2)from(cr,7.2+h(41)*.8,15,40);
    else{from(hi,8+h(51)*.8,16,50);from(cr,14.6+h(61)*.8,13,60)}},
  /* the point where a street meets the line of the wall (fort.js): the gate stands there, and the street runs through it */
  arm(t,side){if(!this.has(t))return null;return t.street.S.find(s=>(s.k==='high'||s.k==='cross')&&(side===0?s.d[1]>0:side===1?s.d[0]>0:side===2?s.d[1]<0:s.d[0]<0))||null},
  crossing(s,side,at){const i=side===0||side===2?1:0;for(let k=0;k<s.p.length;k++){const v=s.p[k][i];if((side===0||side===1)?v>=at:v<=at)return s.p[k][1-i]}return null},
  /* ---------- how far each street is trodden ---------- */
  open(t){const P=this.plan(t);if(!P)return[];const O=P.S.map(s=>s.lv>P.stage?0:s.k==='high'||s.k==='cross'?6:0),mine=Settle.of(t).filter(b=>b.kind!=='field'&&b.kind!=='bridge'&&!b.gone);
    for(const b of mine){const n=this.near(t,b.x,b.y-.3,Settle.wide(b)*.36+2.2);if(n&&n.s.k!==''&&O[n.s.id]!=null)O[n.s.id]=Math.max(O[n.s.id],n.i*.5+2)}
    const f=t.fort;if(f&&f.gates)for(const g of f.gates)if(g.st!=null&&P.S[g.st])O[g.st]=Math.max(O[g.st],(g.si||0)*.5+2.5);
    for(let k=P.S.length-1;k>=0;k--){const s=P.S[k];if(O[k]>0&&s.par!=null)O[s.par]=Math.max(O[s.par],s.at*.5+1)}
    return P.S.map((s,k)=>Math.min(s.p.length-1,Math.round(O[k]*2)))},
  /* the nearest point of any street of the plan within r */
  near(t,x,y,r,all){const P=t.street;if(!P)return null;let b=null,bd=r;for(const s of P.S){if(!all&&s.lv>P.stage)continue;const p=s.p,e=p[p.length-1],m=r+1.5;if(x<Math.min(p[0][0],e[0])-m-2||x>Math.max(p[0][0],e[0])+m+2||y<Math.min(p[0][1],e[1])-m-2||y>Math.max(p[0][1],e[1])+m+2)continue;for(let i=0;i<p.length;i++){const d=Math.hypot(p[i][0]-x,p[i][1]-y);if(d<bd){bd=d;b={s,i,d}}}}return b},
  /* would a building with this foot stand on a street? (x,y: where it is put down) */
  on(x,y,foot){for(const t of Folk.tribes.values()){if(!this.has(t)||Math.abs(t.camp.x-x)>30||Math.abs(t.camp.y-y)>30)continue;const P=t.street,q=foot*(foot>7?1:Settle.sk||1.32)*.36+this.HALF,cy=y-.3;const O=this.loose?this.trod(t):null;for(const s of P.S){if(s.lv>P.stage)continue;const lim=Math.min(s.p.length,(this.R[P.stage]+4)*2,O?(O[s.id]||0)+3:1e9);for(let i=2;i<lim;i++){const p=s.p[i];if(Math.abs(p[0]-x)<q&&Math.abs(p[1]-cy)<q)return true}}}return false},
  /* loose: where a village has no ground left for a roof (housing.js) only the streets that are walked keep their place; one that was planned and
     never built gives way, and ends where the house stands */
  loose:0,tr:new Map(),trod(t){if(this.trT!==W.time||this.trW!==W){this.tr.clear();this.trT=W.time;this.trW=W}let O=this.tr.get(t.id);if(!O)this.tr.set(t.id,O=this.open(t));return O},
  yield(x,y,foot){const q=foot*.36+this.HALF,cy=y-.3;for(const t of Folk.tribes.values()){if(!this.has(t)||Math.abs(t.camp.x-x)>30||Math.abs(t.camp.y-y)>30)continue;const P=t.street;let ch=0;for(const s of P.S)for(let i=4;i<s.p.length;i++)if(Math.abs(s.p[i][0]-x)<q&&Math.abs(s.p[i][1]-cy)<q){s.p.length=i;ch=1;break}if(ch)P.rev++}},
  /* the strip on either side of the built-up streets is for houses, not for fields */
  strip(x,y,r){for(const t of Folk.tribes.values()){if(!this.has(t)||Math.abs(t.camp.x-x)>26||Math.abs(t.camp.y-y)>26)continue;const P=t.street,R=this.R[P.stage]-1.5,c=t.camp;for(const s of P.S){if(s.lv>P.stage)continue;const lim=s.k==='lane'?s.p.length:s.p.length;for(let i=0;i<lim;i++){const p=s.p[i],main=Math.hypot(p[0]-c.x,p[1]-c.y)<R;if(Math.hypot(p[0]-x,p[1]-y)<(main?r:.9))return true}}}return false},
  /* ---------- plots ----------
     every place along the streets where a building of this size can stand, best first: near the square, next to the
     neighbours on the same side, in the quarter where such work belongs, inside the wall */
  plots(t,kind,foot){const P=this.plan(t);if(!P)return[];const c=t.camp,z=Layout.zone(kind),R=this.R[P.stage]+(foot>4?3:1.5),h=foot*Settle.bigOf(kind,foot,t)*.36,out=[],mine=Settle.of(t).filter(b=>b.kind!=='field'&&b.kind!=='bridge'&&!b.gone).map(b=>[b.x,b.y,Settle.def(b).foot]),wall=t.fort&&t.fort.box,home=SHELTER[kind]&&SHELTER[kind].cat==='shelter';
    const role=z==='work'||z==='guild'?'craft':z==='lord'||kind==='noble_house'?'high':z==='sacred'?'high':null,fish=/fish|smokehouse|net|dye|tannery|mill/.test(kind)?'water':/granary|hay|barn|pen/.test(kind)?'farm':null,rl=fish||role;
    for(const s of P.S){if(s.lv>P.stage)continue;for(const side of[-1,1])for(let i=5;i<s.p.length;i+=2){const p=s.p[i];if(Math.hypot(p[0]-c.x,p[1]-c.y)>R)break;const g=(side<0?.62:1.05)+(s.k!=='lane'&&t.city&&t.city.wide?.4:0),x=s.ax==='x'?p[0]:p[0]+side*(g+h),y=(s.ax==='x'?p[1]+side*(g+h):p[1])+.3,r=Math.hypot(x-c.x,(y-c.y)*1.1);
        if(r<3.1+h*.5&&z!=='market'&&z!=='core')continue;let v=r+(side>0?.5:0)+(s.k==='lane'?.4:0),bad=0,nb=0;for(const b of mine){const d=Math.hypot(b[0]-x,(b[1]-y)*1.3),n=(b[2]+foot)*.55+.25;if(d<n){bad=1;break}if(d<n+1.3)nb=1}if(bad)continue;if(nb)v-=2.6;else if(s.k==='lane')v+=1.2;
        const q=this.quarter(t,x,y);if(rl)v+=q&&q.role===rl?-3.5:2.5;else if(home&&q&&q.role==='high')v+=3;else if(home&&q&&q.role==='craft')v+=.8;if(wall&&(x<wall[0]||x>wall[2]||y<wall[1]||y>wall[3]))v+=8;out.push([x,y,v,s.ax==='x'?1:0])}}
    return out.sort((a,b)=>a[2]-b[2])},
  /* ---------- where somebody lives ---------- */
  address(t,b){if(!this.has(t)||b.kind==='field'||b.kind==='bridge')return null;const n=this.near(t,b.x,b.y-.3,Settle.wide(b)*.36+2.4),q=this.quarter(t,b.x,b.y);if(!n)return{q};const s=n.s,p=s.p[n.i],sd=s.ax==='x'?(b.y-.3>p[1]?1:0):(b.x>p[0]?1:0),tw=t.street.S.filter(z=>z.name===s.name),half=tw.indexOf(s);return{q,s,no:2*Math.max(1,Math.round(n.i/6)+(half>0?9:0))-1+sd}},
  /* the quarters as they stand today */
  list(t){if(!this.has(t))return[];const P=t.street,o=[{role:'square',name:P.sq[P.stage>1?1:0]}].concat(P.Q).map(q=>({role:q.role,name:q.name,homes:0,people:0,other:[],st:new Set()})),out=[];
    for(const b of Settle.of(t)){if(!b.done||b.gone||b.abandoned||b.kind==='field'||b.kind==='bridge')continue;const a=this.address(t,b),q=a&&a.q&&o.find(z=>z.role===a.q.role);if(!q)continue;if(a.s)q.st.add(a.s.name);if(SHELTER[b.kind].cat==='shelter'){q.homes++;q.people+=(b.res||[]).length}else q.other.push(Settle.def(b).name)}
    return o},
};
/* ---- the plan is followed ---- */
{const K0=Layout.pick;Layout.pick=function(t,kind,foot,test){const P=Streets.plan(t);if(!P)return K0.apply(this,arguments);
  if(kind==='field')return K0.apply(this,arguments);const z=this.zone(kind),holy=t.holy&&Sanctum.holds(kind);
  if(!holy&&/^(ring|work|guild|lord|market)$/.test(z)){if(z==='market'){const p=K0.call(this,t,kind,foot,test);if(p&&Math.hypot(p[0]-t.camp.x,p[1]-t.camp.y)<7)return p}for(const q of Streets.plots(t,kind,foot))if(test(q[0],q[1])){this.mir=q[3];return[q[0],q[1]]}
    while(Streets.more(t))for(const q of Streets.plots(t,kind,foot))if(test(q[0],q[1])){this.mir=q[3];return[q[0],q[1]]}}
  const k0=K0.apply(this,arguments);if(k0||holy)return k0;
  /* no free plot on any street and no place of the old plan: open ground behind the streets, as near as there is any */
  const c=t.camp,R=Streets.R[P.stage]+7,h=foot*.5;for(let r=4.5+h;r<R;r+=1.1)for(let k=0,n=Math.ceil(r*2.6);k<n;k++){const a=(k+(r*7%1))/n*6.283,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;if(test(x,y))return[x,y]}return null};
 /* a house beside a street turns its front to it */
 const A0=Settle.add;Settle.add=function(o){if(o.mir==null&&o.tribe&&!o.item&&!o.pier&&o.kind!=='field'&&o.kind!=='bridge'){const t=Folk.tribes.get(o.tribe);if(t&&Streets.has(t)){const n=Streets.near(t,o.x,o.y-.3,(Settle.def(o)?Settle.wide(o):2)*.36+1.6);if(n&&Math.hypot(o.x-t.camp.x,o.y-t.camp.y)>4.5)o.mir=n.s.ax==='x'?1:0}}return A0.apply(this,arguments)};
 const S0=Settle.siteOk;Settle.siteOk=function(x,y,foot){return S0.apply(this,arguments)&&!Streets.on(x,y,foot)};
 const F0=Farm.ok;Farm.ok=function(x,y,w,h){return F0.apply(this,arguments)&&!Streets.strip(x,y-h/2,w*.5+2.6)}}
