/* ---- src/sim/fort.js ---- */
'use strict';
/* ===== Walls round a village (Phase 3.9) =====
   A village that has known war, lives near enemies, or has grown into a lord's seat or a town rings itself with a wall:
   a palisade of sharpened logs, a sandstone wall in dry country, later (medieval, dry-stone building) a stone curtain
   wall. The walls are built from modular pieces (tools/wallart.py): straight runs, runs with a walkway, runs with a
   watchtower, a corner piece at the back corner, an end post at the front corner and a gateway whose doors open and
   shut (an animated sequence). The pieces are laid end to end round a rectangle that hugs the houses, and each is
   drawn so that its foot runs exactly from one joint to the next on the isometric grid (BuildArt.wall), so the wall
   is one closed, unbroken ring; only a side that would stand in the sea is left open.
   The wall goes up piece by piece from the gate round, built by the villagers out of the tribe's wood or stone.
   In war a wall counts: raiders must break the gate before they can reach the houses, defenders fight from cover,
   and a battle reckoned far away weighs the wall in. A lost battle can break the gate or burn a stretch of palisade;
   the village mends it. Wall styles are data (FORT_STYLES and WALL_SETS) so new ones can be added. */
const FORT_STYLES={
  palisade:{lvl:1,set:'wood',name:'palisade',mat:'wood',cost:1.1,gateHp:1,tough:1,hand:.35,ok:t=>(t.era||1)>=2&&!Fort.dry(t)},
  sandstone:{lvl:2,set:'bsand',name:'sandstone wall',mat:'stone',cost:1.3,gateHp:2,tough:2.4,hand:.2,ok:t=>(t.era||1)>=2&&Fort.dry(t)},
  stone:{lvl:2,set:'bstone',name:'stone wall',mat:'stone',cost:2,gateHp:2.6,tough:3.4,hand:.16,ok:t=>(t.era||1)>=3&&Tech.has(t,'masonry')&&!Fort.dry(t)},
};
/* the pieces of each set, and the gate's frames from shut to wide open (locked: the barred frame, if the set has one) */
const WALL_SETS={
  wood:{straight:'wall_wood_straight',walk:'wall_wood_walk',tower:'wall_wood_tower',corner:'wall_wood_corner',end:'wall_wood_end',gate:'wall_wood_gate',
    open:['wall_wood_g0','wall_wood_g1','wall_wood_g2','wall_wood_g3','wall_wood_g4','wall_wood_g5'],locked:'wall_wood_g0',len:2.8},
  sand:{straight:'wall_sand_straight',walk:'wall_sand_walk',tower:'wall_sand_tower',corner:'wall_sand_corner',end:'wall_sand_end',gate:'wall_sand_gate',
    open:['wall_sand_g0','wall_sand_g1','wall_sand_g2','wall_sand_g3'],locked:'wall_sand_g5',len:2.8},
  stone:{straight:'wall_stone_straight',walk:'wall_stone_walk',tower:'wall_stone_tower',corner:'wall_stone_corner',end:'wall_stone_end',gate:'wall_stone_gate',
    open:['wall_stone_g0','wall_stone_g1','wall_stone_g2','wall_stone_g3','wall_stone_g4','wall_stone_g5'],locked:'wall_stone_g0',len:2.8},
};
/* the high, wide walls of sandstone and of grey stone (content/great_walls.js): long runs with a walk on top, runs with a stair, runs with a
   bastion and a watchtower, a tower at three corners and a great bastion at the front one, a gatehouse with two leaves (for a seat or a town)
   or an arched gate with a grating (for a village). half, short: to fill what is left of a side. top: how high men stand on it.
   old: the pieces of the walls built before, which older worlds still have (and what is drawn until the new pictures are there) */
for(const[k,s,o]of[['bsand','bs','sand'],['bstone','bg','stone']]){const n=x=>'wall_'+s+'_'+x;WALL_SETS[k]={great:1,old:o,top:1.62,straight:n('straight'),walk:n('stairs'),tower:n('bastion'),post:n('tower'),half:n('half'),short:n('short'),end:n('corner'),corner:n('tower'),gate:n('g0'),arch:n('a0'),
  open:[n('g0'),n('g1'),n('g2'),n('g3')],locked:n('g0'),aopen:[n('a0'),n('a1'),n('a2')],len:7.6}}
/* where each piece stands on the ground, in widths of its picture: [left foot],[right foot] for a run of wall
   (rising to the right as drawn), [left arm end],[corner],[right arm end] for the corner and the end post */
const WALL_FEET={"wall_wood_straight":[[0.003,0.642],[0.962,0.315]],"wall_wood_walk":[[0.003,0.662],[0.965,0.411]],"wall_wood_tower":[[0.002,0.724],[0.963,0.475]],"wall_wood_gate":[[0.002,0.677],[0.967,0.356]],"wall_wood_g0":[[0.002,0.677],[0.967,0.356]],"wall_wood_g1":[[0.002,0.677],[0.967,0.356]],"wall_wood_g2":[[0.002,0.677],[0.966,0.355]],"wall_wood_g3":[[0.002,0.677],[0.967,0.354]],"wall_wood_g4":[[0.002,0.678],[0.967,0.356]],"wall_wood_g5":[[0.002,0.678],[0.964,0.356]],"wall_wood_corner":[[0.002,0.475],[0.527,0.33],[0.968,0.455]],"wall_wood_end":[[0.028,0.537],[0.364,0.698],[0.953,0.508]],"wall_sand_straight":[[0.04,0.632],[0.96,0.357]],"wall_sand_walk":[[0.04,0.636],[0.98,0.432]],"wall_sand_tower":[[0.037,0.727],[0.966,0.477]],"wall_sand_gate":[[0.045,0.687],[0.957,0.407]],"wall_sand_g0":[[0.043,0.952],[0.959,0.648]],"wall_sand_g1":[[0.038,0.956],[0.964,0.652]],"wall_sand_g2":[[0.034,0.963],[0.954,0.655]],"wall_sand_g3":[[0.034,0.964],[0.964,0.662]],"wall_sand_g4":[[0.034,0.961],[0.969,0.65]],"wall_sand_g5":[[0.038,0.957],[0.967,0.641]],"wall_sand_corner":[[0.034,0.499],[0.463,0.362],[0.97,0.49]],"wall_sand_end":[[0.043,0.508],[0.373,0.674],[0.957,0.484]],"wall_stone_straight":[[0.003,0.634],[0.955,0.366]],"wall_stone_walk":[[0.003,0.64],[0.96,0.37]],"wall_stone_tower":[[0.002,0.724],[0.958,0.475]],"wall_stone_gate":[[0.002,0.661],[0.957,0.391]],"wall_stone_g0":[[0.005,0.665],[0.969,0.387]],"wall_stone_g1":[[0.002,0.667],[0.967,0.39]],"wall_stone_g2":[[0.002,0.662],[0.964,0.391]],"wall_stone_g3":[[0.002,0.665],[0.969,0.389]],"wall_stone_g4":[[0.002,0.667],[0.971,0.389]],"wall_stone_g5":[[0.002,0.667],[0.969,0.391]],"wall_stone_corner":[[0.002,0.463],[0.493,0.321],[0.981,0.46]],"wall_stone_end":[[0.029,0.472],[0.505,0.661],[0.954,0.515]]};
const FORT_ART=Object.keys(WALL_FEET);Object.assign(WALL_FEET,GREAT_FEET);
const Fort={
  SEG:1.55,
  dry(t){const i=Eco.idx(t.camp),h=HAB[Env.hk[i]];return h==='desert'||h==='savanna'||!!(Veg.DD&&Veg.DD[i]<=9)},
  /* the strength a wall adds to the defenders (1 = none) */
  bonus(t){if(typeof Siege!=='undefined'&&Siege.ov&&t&&Siege.ov.t===t.id)return Siege.ov.f;/* an assault weighs the wall by the way over it (siege.js) */const f=this.ring(t);if(!f||!f.segs.length)return 1;const b=this.built(f);if(b<.6)return 1;const S=FORT_STYLES[f.style];
    return 1+(S.lvl>=2?.65:.35)*b*(f.gateHp>0?1:.55)},
  built(f){let n=0,d=0;for(const s of f.segs){if(s.gap)continue;n++;if(s.done&&!s.burnt)d+=s.hp==null?1:.4+.6*cl(s.hp/this.tough(f))}return n?d/n:0},
  standing(t){const f=this.ring(t);return!!f&&this.built(f)>=.6},
  /* the wall that guards them today: while a wider ring is going up, the old one still does its work until the new one can */
  ring(t){const f=t&&t.fort;if(!f||!f.prev||this.built(f)>=.6)return f||null;return this.built(f.prev)>=.6?f.prev:f},
  /* how much a stretch of it can take, and how strong its gate is made (an iron-bound gate is half as strong again) */
  tough(f){return FORT_STYLES[f.style].tough*(this.great(f)?1.35:1)},
  great(f){return!!(f&&f.segs[0]&&WALL_SETS[f.segs[0].set].great)},
  /* how high above the ground men stand on it */
  top(f){return this.great(f)?WALL_SETS[f.segs[0].set].top:.74},
  gateMax(f){return FORT_STYLES[f.style].gateHp*(f.works&&f.works.iron?1.5:1)},
  /* the gate: the point outside it the raiders make for, and inside it where the defenders stand */
  gate(t){const f=this.ring(t);if(!f||!f.gate)return null;return f.gate},
  /* ---- deciding to build, to rebuild in stone, to mend (every quarter day, from the economy tick) ---- */
  tick(t,ppl){if(!t.camp||t.moving||!(t.camp.kind==='village'||t.camp.kind==='permanent'))return;
    const f=t.fort;
    if(f&&(Math.hypot(f.cx-t.camp.x,f.cy-t.camp.y)>3)){t.fort=null;t.fortItems=null;return}   /* the village moved away: the old wall is left to rot */
    if(!f||f.done&&W.time>(f.check||0)){if(f)f.check=W.time+DAY*2;const want=this.want(t,ppl);if(want)this.plan(t,want);else if(f&&f.done&&!f.wip&&typeof Siege!=='undefined'&&this.improve(t))return;
      else if(f&&this.outgrown(t)){this.plan(t,f.style);t.fort.grow=1}
      else if(f&&this.narrow(t,f,ppl)){this.plan(t,f.style);t.fort.grow=3}
      else if(f&&this.small(t,f,ppl)){this.plan(t,f.style);t.fort.grow=2}}
    },
  /* what a finished wall can still be given (content/siege_data.js), when there is reason to fear and something to spare */
  improve(t){const f=t.fort;if(!(t.mil&&t.mil.threat>.22||War.of(t).length||W.time-(t.sackT||-1e9)<YEAR*8))return false;for(const k in FORT_WORKS){const o=FORT_WORKS[k];if(f.works&&f.works[k]||(t.era||1)<o.era||o.tech&&!Tech.has(t,o.tech))continue;let ok=1;for(const m in o.make)if((t.res[m]||0)<o.make[m])ok=0;if(!ok)continue;for(const m in o.make)t.res[m]-=o.make[m];f.wip={k,prog:0};return true}return false},
  /* a low wall of the old kind gives way to a high one when the town is rich in stone and at peace */
  small(t,f,ppl){const S=FORT_STYLES[f.style];return S.lvl>=2&&!this.great(f)&&ppl.length>=20&&(t.res[S.mat]||0)>S.cost*9&&!War.of(t).length},
  /* a wall that hugs the houses, from before the place had streets (or from when it was smaller), gives way to a far wider one in quiet years */
  narrow(t,f,ppl){const st=typeof Streets!=='undefined'?Streets.stage(t):0,S=FORT_STYLES[f.style];return st>(f.wide||0)&&ppl.length>=14&&W.time-(f.at||0)>YEAR*(f.wide?3:1)&&(t.res[S.mat]||0)>S.cost*5&&!War.of(t).length},
  /* ---------- how far out the wall stands ----------
     Not round the last houses but round the whole place and the ground it means to grow into: its streets and quarters,
     the pens and the near fields, the holy ground, and open land for houses to come. Each side stands as far out as
     good ground goes: it draws in from water, cliffs and other people's houses, never nearer than the houses need. */
  REACH:[0,14.5,18.5,22.5],
  extent(t,st,big){const c=t.camp,Rm=this.REACH[st],B=Settle.of(t).filter(b=>b.kind!=='bridge'&&!b.abandoned&&!b.gone),tight=[4.5,4.5,4.5,4.5],full=[Rm,Rm,Rm,Rm],take=(x,y,m,must)=>{const d=[x-c.x,c.x-x,y-c.y,c.y-y];if(Math.abs(x-c.x)>26||Math.abs(y-c.y)>26)return;d.forEach((v,k)=>{if(must)tight[k]=Math.max(tight[k],v+m);full[k]=Math.min(28,Math.max(full[k],v+m))})};   /* +x, -x, +y, -y */
    for(const b of B)if(b.kind==='field')take(b.x,b.y-.8,2.6,0);else take(b.x,b.y,(Settle.def(b).foot||1.5)*.42+1.4,1);if(t.holy)take(t.holy.x,t.holy.y,Sanctum.R(t.holy)+1.6,0);
    if(big){tight[0]+=2.2;tight[2]+=2.2;tight[1]+=.9;tight[3]+=.9}
    const reg=Eco.region(c.x,c.y),e=full.map((v,k)=>Math.max(v,tight[k])),N=W.N;const lim=[N-6-c.x,c.x-6,N-6-c.y,c.y-6];for(let k=0;k<4;k++)e[k]=Math.min(e[k],Math.max(5,lim[k]));
    const good=(x,y)=>{const i=Eco.idx({x,y});return i>=0&&W.H[i]>=W.sea&&W.H[i]<1&&!(Eco.Wet&&Eco.Wet[i])&&!(W.Vo[i]>=.5)&&(!Eco.Ac||Eco.Ac[i]<2)&&Eco.region(x,y)===reg};
    for(let k=0;k<4;k++){const o=k<2?[-e[3],e[2]]:[-e[1],e[0]];let b=e[k],bs=-1e9;for(let v=e[k];v>=tight[k]-.01;v-=.75){let g=0;for(let q=0;q<=22;q++){const w=o[0]+(o[1]-o[0])*q/22,s=k===0||k===2?v:-v,x=k<2?c.x+s:c.x+w,y=k<2?c.y+w:c.y+s;if(good(x,y))g++}const m=g/23*1.1+v/e[k];if(m>bs+.001){bs=m;b=v}}e[k]=b}
    /* not round the houses of another people */
    for(const b of Settle.list){if(b.tribe===t.id||!b.tribe||b.gone||b.item)continue;const dx=b.x-c.x,dy=b.y-c.y,m=3.2;if(dx>e[0]+m||dx<-e[1]-m||dy>e[2]+m||dy<-e[3]-m)continue;const c4=[dx-m,-dx-m,dy-m,-dy-m];let k=-1,bv=-1e9;c4.forEach((v,q)=>{if(v>=tight[q]&&v-e[q]>bv){bv=v-e[q];k=q}});if(k>=0)e[k]=c4[k]}
    return{ex1:e[0],ex0:e[1],ey1:e[2],ey0:e[3]}},
  want(t,ppl){if(ppl.length<14||t.members.size<14)return null;const f=t.fort,cur=f&&FORT_STYLES[f.style];
    const pick=()=>{let best=null;for(const id in FORT_STYLES){const S=FORT_STYLES[id];if(S.ok(t)&&(!best||S.lvl>FORT_STYLES[best].lvl))best=id}return best};
    const id=pick();if(!id)return null;if(cur&&FORT_STYLES[id].lvl<=cur.lvl)return null;
    /* the reason: a war now or within memory, a feud or hostile neighbours close by, or the dignity of a seat or a town */
    const war=typeof War!=='undefined'&&(War.of(t).length||War.list.some(w=>(w.a===t.id||w.b===t.id)&&W.time-(w.end||W.time)<YEAR*6));
    let threat=0;for(const o of Folk.tribes.values()){if(o===t)continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>70)continue;
      if(typeof Polity!=='undefined'&&Polity.feud(t,o)||typeof Statecraft!=='undefined'&&Statecraft.rel(t,o)<-25)threat++}
    const seat=typeof Polity!=='undefined'&&t.gov&&/lordship|kingdom/.test(t.gov),town=(t.era||1)>=3&&ppl.length>=24;
    if(!(war||threat||seat||town||(t.laws||[]).includes('levy')))return null;
    if(cur&&!(town||seat||war))return null;
    return id},
  /* the world length of a piece: its foot across the sheet, at the set's scale (a straight run is WALL_SETS[set].len) */
  span(id,i,j){const F=WALL_FEET[id],D=CIV_SPRITES[id];return Math.abs(F[j==null?F.length-1:j][0]-F[i||0][0])*(D?D.w:400)},
  scale(set){const W_=WALL_SETS[set];return W_.len/this.span(W_.straight)},
  /* lay out the wall: a rectangle round the houses (fields stay outside), a corner piece at the back, an end post at the
     front, runs of wall between them laid end to end, the gate on the side towards the neighbours */
  plan(t,style){const S=FORT_STYLES[style],WS=WALL_SETS[S.set],big=!!WS.great,k=this.scale(S.set),c=t.camp,B=Settle.of(t).filter(b=>b.kind!=='field'&&b.kind!=='bridge'&&!b.abandoned&&!b.gone);
    let ex0=4.5,ex1=4.5,ey0=4.5,ey1=4.5;for(const b of B){const fo=(Settle.def(b).foot||1.5)*.42+1.4,dx=b.x-c.x,dy=b.y-c.y;if(Math.abs(dx)>26||Math.abs(dy)>26)continue;
      if(dx>=0)ex1=Math.max(ex1,dx+fo);else ex0=Math.max(ex0,-dx+fo);if(dy>=0)ey1=Math.max(ey1,dy+fo);else ey0=Math.max(ey0,-dy+fo)}
    const st=typeof Streets!=='undefined'&&Streets.plan(t)?t.street.stage:0;if(st){const E=this.extent(t,st,big);ex0=E.ex0;ex1=E.ex1;ey0=E.ey0;ey1=E.ey1}
    else if(big){ex1+=2.2;ey1+=2.2;ex0+=.9;ey0+=.9}   /* a high wall stands further off: it is thick, and it hides what is close behind it */
    const x0=c.x-ex0,x1=c.x+ex1,y0=c.y-ey0,y1=c.y+ey1;
    const arch=big&&!(t.members.size>=36||typeof Polity!=='undefined'&&t.gov&&/lordship|kingdom/.test(t.gov)),GP=arch?WS.arch:WS.gate;
    const cl=big?0:this.span(WS.corner,0,1)*k,cr=big?0:this.span(WS.corner,1,2)*k,el=this.span(WS.end,0,1)*k,er=this.span(WS.end,1,2)*k;
    /* sides: 0 front-left (y=y1, x0..x1-el), 1 front-right (x=x1, y0..y1-er), 2 back-right (y=y0, x0+cr..x1), 3 back-left (x=x0, y0+cl..y1) */
    const sides=[{ax:'x',at:y1,a:x0,b:x1-el},{ax:'y',at:x1,a:y0,b:y1-er},{ax:'x',at:y0,a:x0+cr,b:x1},{ax:'y',at:x0,a:y0+cl,b:y1}];
    const pt=(sd,u)=>sd.ax==='x'?[u,sd.at]:[sd.at,u],normal=[[0,1],[1,0],[0,-1],[-1,0]];
    const reg=Eco.region(c.x,c.y),dryAt=(x,y)=>{const i=Eco.idx({x,y});return i>=0&&W.H[i]>=W.sea&&!(Eco.Wet&&Eco.Wet[i])&&Eco.region(x,y)===reg};
    const sea=(x,y)=>{const i=Eco.idx({x,y});return i<0||W.H[i]<W.sea||W.H[i]>=1.02};   /* the sea, or a mountain: either guards the place better than a wall */
    const open=sides.map(sd=>{let n=0;for(let q=0;q<=10;q++){const[x,y]=pt(sd,sd.a+(sd.b-sd.a)*q/10);if(sea(x,y))n++}return n>=5});
    /* the gate's side: towards the nearest neighbour, on dry ground joined to the village */
    let pref=0,bd=1e9;for(const o of Folk.tribes.values()){if(o===t)continue;const d=Math.hypot(o.camp.x-c.x,o.camp.y-c.y);if(d<bd){bd=d;const a=Math.atan2(o.camp.y-c.y,o.camp.x-c.x);pref=Math.abs(Math.cos(a))>Math.abs(Math.sin(a))?(Math.cos(a)>0?1:3):(Math.sin(a)>0?0:2)}}
    /* a town that lives from its harbour turns its gate towards the pier (Phase 6.7): or everyone who works there walks right round the wall */
    const P=typeof Navy!=='undefined'&&!Navy.off&&Sea.pier(t);if(P&&Math.abs(P.x-c.x)<26&&Math.abs(P.y-c.y)<26){const D=[P.y-y1,P.x-x1,y0-P.y,x0-P.x],m=Math.max(...D);if(m>-2)pref=D.indexOf(m)}
    let gside=-1;for(const s0 of[pref,(pref+1)%4,(pref+3)%4,(pref+2)%4]){if(open[s0])continue;const sd=sides[s0],[x,y]=pt(sd,(sd.a+sd.b)/2),n=normal[s0];
      if(dryAt(x+n[0]*2.2,y+n[1]*2.2)&&dryAt(x-n[0]*1.6,y-n[1]*1.6)){gside=s0;break}}
    if(gside<0)gside=[pref,(pref+1)%4,(pref+3)%4,(pref+2)%4].find(s0=>!open[s0]&&sides[s0].b-sides[s0].a>1.5)??-1;   /* every wall has a gate, even on poor ground */
    /* gates where the main streets of the plan meet the wall (streets.js): the chief one towards the neighbours or the harbour, the others for the fields, the wood and the water */
    const GW=this.span(GP)*k,AP=big?WS.arch:WS.gate,AW=this.span(AP)*k,side=sides.map(()=>null),gates=[];if(st){const ok=[];sides.forEach((sd,si)=>{if(open[si])return;const a=Streets.arm(t,si);if(!a)return;const u=Streets.crossing(a,si,sd.at);if(u==null||u<sd.a+GW*.75||u>sd.b-GW*.75)return;const n=normal[si],[x,y]=pt(sd,u);if(dryAt(x+n[0]*2.2,y+n[1]*2.2)&&dryAt(x-n[0]*1.6,y-n[1]*1.6))ok.push({si,u,a})});
      if(ok.length){const m=ok.find(q=>q.si===gside)||ok[0];gside=m.si;const n=big?4:st>1?3:2;ok.sort((p,q)=>(q===m)-(p===m)||((q.si-m.si+4)%4===2)-((p.si-m.si+4)%4===2));for(const q of ok.slice(0,n))side[q.si]={u:q.u,st:q.a.id,main:q===m}}}
    const segs=[],rnd=(i)=>((Math.sin(c.x*12.9+c.y*78.2+i*37.7)*43758.5)%1+1)%1;let gate=null;
    sides.forEach((sd,si)=>{if(open[si])return;const len=sd.b-sd.a;if(len<.5)return;
      if(st&&side[si]||st&&gside>=0){this.fill(t,{sd,si,pt,WS,big,k,rnd,sea,S,segs,gates,arch,n:normal[si],GP,AP,g:side[si]||(si===gside?{u:(sd.a+sd.b)/2,main:true}:null)});return}
      const g=si===gside,Lg=g?this.span(GP)*k:0,L0=WS.len;let m=Math.max(g?0:1,Math.round((len-Lg)/L0));
      const kinds=[];for(let j=0;j<m;j++)kinds.push(m>=3&&j===Math.floor(m/2)&&!g||m>=5&&(j===1||j===m-2)&&rnd(si*9+j)<.5?'tower':rnd(si*7+j)<.3?'walk':'straight');
      if(g)kinds.splice(Math.floor(m/2),0,'gate');
      if(big){/* which pieces fill this side best, none of them stretched much */const wd=q=>this.span(q==='gate'?GP:WS[q])*k,H=wd('half'),h=wd('short');let b=null;for(let i=0;i<=Math.ceil((len-Lg)/L0);i++)for(let j=0;j<=2;j++)for(let q=0;q<=1;q++){const n=Lg+i*L0+j*H+q*h;if(n<=0)continue;const v=Math.abs(Math.log(len/n))+(j+q)*.012;if(!b||v<b[0])b=[v,i,j,q]}
        const[,i0,j0,q0]=b,R=[];for(let i=0;i<i0;i++)R.push(i0>=2&&i===(i0>>1)&&!g||i0>=3&&rnd(si*9+i)<.4||!g&&i0===1&&rnd(si*5)<.6?'tower':si>=2||rnd(si*7+i)<.25?'walk':'straight');for(let i=0;i<j0;i++)R.splice(i%2?0:R.length,0,'half');for(let i=0;i<q0;i++)R.push('short');if(g)R.splice(Math.floor(R.length/2),0,'gate');kinds.length=0;kinds.push(...R)}
      const nat=kinds.map(q=>this.span(q==='gate'?GP:WS[q])*k),f=len/nat.reduce((s1,v)=>s1+v,0);let u=sd.a;
      kinds.forEach((q,j)=>{const l=nat[j]*f,ua=u,ub=u+l;u=ub;const mir=sd.ax==='x',A=pt(sd,ua),Bp=pt(sd,ub);
        /* the picture's left foot is the screen-left end: along x that is the start (mirrored picture), along y the far end */
        const pts=mir?[A,Bp]:[Bp,A],o={kind:q==='gate'?GP:WS[q],piece:q,set:S.set,wall:1,mir,pts,x:(A[0]+Bp[0])/2,y:(A[1]+Bp[1])/2,len:l,item:1,t:t.id,fort:1,prog:0,done:0,side:si};
        if(q!=='gate'&&sea(A[0],A[1])&&sea(Bp[0],Bp[1])&&sea(o.x,o.y))return;   /* a piece that would stand in the sea: the shore guards it */
        if(q==='tower')o.tower=1;
        if(q==='gate'){o.gate=1;if(arch)o.arch=1;const n=normal[si],a=big?2.7:2.2,b=big?2.4:1.6;gate={x:o.x,y:o.y,ox:o.x+n[0]*a,oy:o.y+n[1]*a,ix:o.x-n[0]*b,iy:o.y-n[1]*b}}
        segs.push(o)})});
    if(gates.length){gate=gates.find(g=>g.main)||gates[0];for(const g of gates)if(g.st!=null){const p=t.street.S[g.st].p;let b=0,bd=9;p.forEach((q,i)=>{const d=Math.hypot(q[0]-g.x,q[1]-g.y);if(d<bd){bd=d;b=i}});g.si=b}}
    /* the towers at three corners of a high wall */
    if(big){const h=this.span(WS.post,0,1)*k/2;for(const[cx,cy,a,b]of[[x0,y0,2,3],[x1,y0,1,2],[x0,y1,0,3]]){if(open[a]&&open[b])continue;const o={kind:WS.post,piece:'post',set:S.set,wall:1,pts:[[cx-h,cy+h],[cx+h,cy+h],[cx+h,cy-h]],x:cx,y:cy,len:h*4,item:1,t:t.id,fort:1,tower:1,prog:0,done:0,side:a};if(sea(cx,cy))continue;segs.push(o)}}
    /* the back corner and the front end post */
    if(!big&&!(open[2]&&open[3]))segs.push({kind:WS.corner,piece:'corner',set:S.set,wall:1,pts:[[x0,y0+cl],[x0,y0],[x0+cr,y0]],x:x0+cr*.3,y:y0+cl*.3,len:cl+cr,item:1,t:t.id,fort:1,tower:1,prog:0,done:0,side:2});
    if(!(open[0]&&open[1])&&!(st&&sea(x1,y1)))segs.push({kind:WS.end,piece:'end',set:S.set,wall:1,pts:[[x1-el,y1],[x1,y1],[x1,y1-er]],x:x1-.3,y:y1-.3,len:el+er,item:1,t:t.id,fort:1,tower:1,prog:0,done:0,side:0});
    /* building order: the gate first, then outwards round both ways */
    const gs=segs.find(q=>q.gate)||segs[0];segs.sort((a,b)=>Math.hypot(a.x-gs.x,a.y-gs.y)-Math.hypot(b.x-gs.x,b.y-gs.y));
    const old=t.fort;t.fort={style,cx:c.x,cy:c.y,box:[x0,y0,x1,y1],segs,gate,gates,wide:st,gateHp:0,door:0,since:W.time,done:0,old:old?old.style:null,oldSegs:old?old.segs.filter(q=>q.done&&!q.gap):null};
    if(old){if(old.works)t.fort.works=old.works;const o=this.built(old)>=.6?old:old.prev;if(o)t.fort.prev={style:o.style,box:o.box,segs:o.segs,gate:o.gate,gates:o.gates,gateHp:o.gateHp,works:o.works}}
    this.items(t);
    const what=S.name;if(old&&old.style===style){Folk.event(t,'The '+t.name+' began to build a '+(st?'far wider':'wider')+' '+what+' round '+c.name+(st?': it is to take in the streets, the near fields and the ground for the quarters to come.':': the village had grown past its old wall.'),'war');return}Folk.event(t,old?'The '+t.name+' began to raise a '+what+' in place of their old '+FORT_STYLES[old.style].name+' round '+c.name+'.':'The '+t.name+' began to ring '+c.name+' with a '+what+', with a gate and a watch on the wall.','war')},
  /* one side of a wide wall: runs of wall from corner to gate and from gate to corner, laid with the pieces that fit best */
  fill(t,o){const{sd,si,pt,WS,big,k,rnd,sea,S,segs,gates,g}=o,wd=q=>this.span(q==='gate'?(g&&!g.main?o.AP:o.GP):WS[q])*k,L0=WS.len,mir=sd.ax==='x';
    const run=(len,s)=>{if(len<.4)return[];if(!big){const m=Math.max(1,Math.round(len/L0)),K=[];for(let j=0;j<m;j++)K.push(m>=3&&j===(m>>1)||m>=6&&j%4===1&&rnd(s*9+j)<.6?'tower':rnd(s*7+j)<.3?'walk':'straight');return K}
      const H=wd('half'),h=wd('short');let b=null;for(let i=0;i<=Math.ceil(len/L0);i++)for(let j=0;j<=2;j++)for(let q=0;q<=1;q++){const n=i*L0+j*H+q*h;if(n<=0)continue;const v=Math.abs(Math.log(len/n))+(j+q)*.012;if(!b||v<b[0])b=[v,i,j,q]}
      const[,i0,j0,q0]=b,K=[];for(let i=0;i<i0;i++)K.push(WS.pick?WS.pick(si,i,i0,rnd(s*7+i),rnd(s*9+i)):i0>=2&&i===(i0>>1)||i0>=4&&i%2===1&&rnd(s*9+i)<.5||i0===1&&rnd(s*5)<.6?'tower':si>=2||rnd(s*7+i)<.25?'walk':'straight');for(let i=0;i<j0;i++)K.splice(i%2?0:K.length,0,'half');for(let i=0;i<q0;i++)K.push('short');return K};
    const put=(q,ua,ub)=>{const A=pt(sd,ua),Bp=pt(sd,ub),gt=q==='gate',e={kind:gt?(g.main?o.GP:o.AP):si>=2&&WS.inner&&WS.inner[q]||WS[q],piece:q,set:S.set,wall:1,mir,pts:mir?[A,Bp]:[Bp,A],x:(A[0]+Bp[0])/2,y:(A[1]+Bp[1])/2,len:ub-ua,item:1,t:t.id,fort:1,prog:0,done:0,side:si};
      if(!gt&&sea(A[0],A[1])&&sea(Bp[0],Bp[1])&&sea(e.x,e.y))return;if(q==='tower')e.tower=1;
      if(gt){if(g.main)e.gate=1;else e.gate2=1;if(big&&(!g.main||o.arch))e.arch=1;const n=o.n,a=big?2.7:2.2,b=big?2.4:1.6;gates.push({x:e.x,y:e.y,ox:e.x+n[0]*a,oy:e.y+n[1]*a,ix:e.x-n[0]*b,iy:e.y-n[1]*b,main:g.main?1:0,st:g.st})}segs.push(e)};
    const lay=(a,b,s)=>{const K=run(b-a,s);if(!K.length)return;const nat=K.map(wd),f=(b-a)/nat.reduce((x,y)=>x+y,0);let u=a;K.forEach((q,j)=>{const v=u+nat[j]*f;put(q,u,v);u=v})};
    if(!g){lay(sd.a,sd.b,si+1);return}const w=wd('gate');let a=g.u-w/2,b=g.u+w/2;if(a-sd.a<1.2)a=sd.a;if(sd.b-b<1.2)b=sd.b;lay(sd.a,a,si+1);put('gate',a,b);lay(b,sd.b,si+5)},
  /* the picture of the gate as its doors stand (0 shut .. 1 wide open; locked in war) */
  frame(b){const f0=(Folk.tribes.get(b.t)||{}).fort,f=f0&&f0.prev&&f0.prev.segs.includes(b)?f0.prev:f0,WS=WALL_SETS[b.set],O=b.arch?WS.aopen:WS.open;if(!f)return O[0];if(b.gate2)return O[f.locked?0:Math.min(O.length-1,Math.round((b.door||0)*(O.length-1)))];   /* the other gates of a wide wall */if(f.gateHp<=0&&(f.done||f!==f0))return O[O.length-1];
    if(f.locked&&f.door<.05)return b.arch?O[0]:WS.locked;return O[Math.min(O.length-1,Math.round((f.door||0)*(O.length-1)))]},
  /* the village has spread past its wall: three or more houses outside it */
  outgrown(t){const f=t.fort;if(!f||!f.box)return false;const[x0,y0,x1,y1]=f.box;let n=0;
    for(const b of Settle.of(t)){if(b.kind==='field'||b.kind==='bridge'||b.abandoned||b.gone||!b.done)continue;const dx=Math.max(x0-b.x,b.x-x1,0),dy=Math.max(y0-b.y,b.y-y1,0);if((dx+dy>.3||f.N&&!this.inside(f,b.x,b.y))&&dx<20&&dy<20)n++}return n>=3},
  /* is (x,y) on a wall line (within r)? new buildings keep off it (settlement.js, economy.js) */
  blocks(x,y,r){for(const t of Folk.tribes.values()){const f=t.fort;if(!f||!f.box)continue;const[x0,y0,x1,y1]=f.box;if(f.prev&&f.prev.box&&!f.done){const[a,b,c,d]=f.prev.box,q=r+.6;if((x>a-q&&x<c+q&&y>b-q&&y<d+q)&&!(x>a+q&&x<c-q&&y>b+q&&y<d-q))return true}   /* the old ring stands until the new one is closed */if(x<x0-r-2||x>x1+r+2||y<y0-r-2||y>y1+r+2)continue;
      if(this.great(f)){const o=r+.2,k=1.2;/* the wall is that thick: behind its line as we see it */if(x>x0-o-k&&x<x1+o&&y>y0-o-k&&y<y1+o&&!(x>x0+o&&x<x1-o-k&&y>y0+o&&y<y1-o-k))return true;continue}
      const inX=x>x0-r&&x<x1+r,inY=y>y0-r&&y<y1+r;if(inY&&(Math.abs(x-x0)<r||Math.abs(x-x1)<r)||inX&&(Math.abs(y-y0)<r||Math.abs(y-y1)<r))return true}return false},
  /* a walk that crosses a finished wall goes through the gate: the waypoints (Folk.set) */
  walled:[],wlT:-1,
  /* the way through the gate of a walled town, or round it. Strangers on their way go round the walls and not through the
     town; and who has once gone out by the gate is not led back to it when the way beyond crosses the town again (whole
     bands went in circles at a gate until they starved). A gate point carries the town it leads out of (Folk.move) */
  round(t,x,y,tx,ty){const b=t.fort.box;if(typeof Siege==='undefined'||!Siege.cuts||!Siege.cuts(x,y,tx,ty,b,.6))return[];const R=Siege.route(x,y,tx,ty,b,1.4);R.pop();let X=x,Y=y;for(const q of R.concat([[tx,ty]])){if(!this.ok2(q[0],q[1])||q[0]!==tx&&typeof Way!=='undefined'&&!Way.clear(X,Y,q[0],q[1]))return null;X=q[0];Y=q[1]}return R.length&&!Siege.cuts(R[R.length-1][0],R[R.length-1][1],tx,ty,b,.6)?R:null},
  ok2(x,y){return x>1&&y>1&&x<W.N-1&&y<W.N-1&&Folk.ok(x,y)},
  via(p,tx,ty,way){if(this.wlT!==W.time){this.wlT=W.time;this.walled=[...Folk.tribes.values()].filter(t=>t.fort&&t.fort.gate&&t.fort.box)}for(const t of this.walled){const f=t.fort,G=f&&f.gate;if(!G||!f.done||!f.box||t.gone)continue;const[x0,y0,x1,y1]=f.box,ins=(x,y)=>this.inside(f,x,y),a=ins(p.x,p.y),b=ins(tx,ty);
      if(a&&b)continue;if(!a&&!b){if(way||p.tribe===t.id)continue;const R=this.round(t,p.x,p.y,tx,ty);if(R&&R.length)return R;continue}
      if(a&&(p.gtI===t.id&&W.time-p.gtT<DAY*1.5||way&&p.tribe!==t.id))continue;   /* out by the gate already: straight on now; and a stranger whose planned road leads through the town follows it */
      /* through the gate that is least out of the way; an enemy knows only the chief one */let Q=G;if(f.gates&&f.gates.length>1&&!(p.war&&p.tribe!==t.id)){let bd=1e9;for(const g of f.gates){const d=Math.hypot(p.x-g.x,p.y-g.y)+Math.hypot(tx-g.x,ty-g.y);if(d<bd){bd=d;Q=g}}}
      const D0=Math.hypot(tx-p.x,ty-p.y),D1=Math.hypot(Q.x-p.x,Q.y-p.y)+Math.hypot(tx-Q.x,ty-Q.y);if(D1>D0*1.5+14)continue;   /* the gate is on the far side: over a postern or a stile, not once round the town */
      if(Math.hypot(p.x-Q.x,p.y-Q.y)<1.2)return a?[[Q.ox,Q.oy,t.id]]:[[Q.ix,Q.iy,-1]];   /* in the gate: on through it (left to themselves here they turned back in) */
      if(a){const R=way?[]:this.round(t,Q.ox,Q.oy,tx,ty);if(!R)continue;return[[Q.ix,Q.iy],[Q.ox,Q.oy,t.id],...R]}
      const R=way?[]:this.round(t,p.x,p.y,Q.ox,Q.oy);if(!R)continue;return[...R,[Q.ox,Q.oy],[Q.ix,Q.iy,-1]]}return null},
  /* the villagers at work on it: a few hands each day, more in war */
  labour(t,ppl){const f=t.fort;if(typeof Siege!=='undefined'&&Siege.list.some(s=>s.d===t.id)||f.done&&!f.wip&&!f.segs.some(q=>q.burnt||q.hp!=null)&&f.gateHp>=this.gateMax(f))return;
    const hr=hourAt();if(hr<(f.wide?6:7)||hr>(f.wide?16:18)||Folk.lctx&&Folk.ctx&&Folk.lctx(Eco.idx(t.camp)).storm)return;   /* nobody is sent out into a storm, or so late that they would turn round half way */
    const atWar=typeof War!=='undefined'&&War.of(t).length,want=Math.min(atWar?9:f.wide?12:6,Math.ceil(ppl.length/(f.wide?4:6))),busy=ppl.filter(p=>p.fortW===t.id&&p.state==='build').length;
    if(busy>=want)return;
    const S=FORT_STYLES[f.style],have=t.res[S.mat]||0,short=have<S.cost*2&&!atWar;
    const free=ppl.filter(p=>(p.role!=='fisher'||atWar)&&!/^(drill|fletch|guard|patrol)$/.test(p.state)&&!(p.sol&&Military.busy(p,t))&&p.age>=15&&p.age<58&&p.hp>.6&&!p.war&&!p.trade&&!p.trip&&!p.away&&!p.ship&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.sick&&p.hunger<.45&&p.thirst<.4&&p.energy>.3&&(p.warmth==null||p.warmth>.5)&&!/^(sow|harvest|tendField|serve|offer|mourn|sleep|eat|drink|seekWater|fetchWater|flee|defend|shipbuild|toship|aboard|butcher|haul|return|build|heal|ritual|rite|carried|follow|wonder|pilgrim|pray|trade|march|fight|hide|teach|migrate|quarry|chop|warm|craft|forge|smelt|arms|goldwork|mine|mineGold|pan|dig|trapped|trek|pots|digClay|write|reeds)$/.test(p.state)&&!p.mc&&!p.pty&&p.id!==t.chief)   /* and nobody is taken away from a hunting party: the others would wait for them in vain */
      .sort((a,b)=>CRAFTSMAN.test(a.role)-CRAFTSMAN.test(b.role));   /* the smith is called from the forge last, and never from the fire */
    /* short of wood or stone: some of the hands go to fetch it first */
    if(short){let n=0;for(const p of free.slice(0,Math.max(1,Math.ceil((want-busy)/2)))){if(S.mat==='wood'){const tr=Settle.tree(p,t);if(tr){Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tgt=0;p.tree=tr;n++}}
        else{const q=Econ.quarry(p,t);if(q){Folk.set(p,'quarry',q[0],q[1]);n++}}}if(have<S.cost*.5)return}
    for(const p of free.slice(0,want-busy)){if(p.state==='chop'||p.state==='quarry')continue;const s=this.next(f,p);if(!s)break;const q=this.spot(t,s);Folk.set(p,'build',q[0]+(Math.random()-.5)*.3,q[1]+(Math.random()-.5)*.2);this.join(p,t,s);p.gangT=f.wide?W.time+DAY*4:0}},
  join(p,t,s){p.fortW=t.id;p.fortS=t.fort.segs.indexOf(s);p.commit=Math.max(45,Math.hypot(s.x-p.x,s.y-p.y)*2.2+12)},
  /* A wide wall stands most of a day's walk from the houses. Its builders go out for some days together: they eat from the
     pot that is carried out to them, sleep at the foot of the wall and go on in the morning, and only then walk home */
  gang(p,t,c){const f=t&&t.fort;if(!p.gangT||p.pty||!f||!f.wide||f.done&&!f.wip||W.time>p.gangT||!Doings.free(p)||t.moving||p.sick||typeof Siege!=='undefined'&&Siege.list.some(s=>s.d===t.id)){p.gangT=0;return false}
    {const w=f.segs[p.fortS];if(w&&Math.hypot(w.x-p.x,w.y-p.y)<4){if(p.thirst>.3)p.thirst=.08;if(p.hunger>.3&&t.store>1){const k=Math.min(p.hunger-.05,t.store*.5);t.store-=k;p.hunger-=k}}}   /* the pot and the water skins at the foot of the wall */
    if(/^(build|sleep|eat|drink|flee|defend)$/.test(p.state)&&!(p.state==='build'&&c.storm)||c.night||p.hunger>.7||p.thirst>.6||p.energy<.25||p.warmth<.4||Folk.danger(p))return false;
    if(c.storm){if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<8)return false;Folk.set(p,'idle',p.x,p.y);p.commit=4;return true}
    if(p.stT<(p.commit||0)&&p.state!=='idle')return false;const s=this.next(f,p);if(!s||Math.hypot(s.x-p.x,s.y-p.y)>14)return false;
    const q=this.spot(t,s);if(!q)return false;const g=p.gangT;Folk.set(p,'build',q[0]+(Math.random()-.5)*.3,q[1]+(Math.random()-.5)*.2);if(p.state!=='build')return false;this.join(p,t,s);p.gangT=g;return true},
  next(f,p){let best=null,bd=1e9;const t=Folk.tribes.get(p.tribe);for(const s of f.segs){if(s.gap||s.done&&!s.burnt&&s.hp==null&&!(s.gate&&(f.gateHp<this.gateMax(f)||f.wip)))continue;if(t&&!this.spot(t,s)){this.leave(t,s);continue}const d=Math.hypot(s.x-p.x,s.y-p.y)+f.segs.indexOf(s)*(p.gangT?.02:f.wide?.25:.6);if(d<bd){bd=d;best=s}}return best},
  /* where a hand can stand to work on a piece: on the ground of the village, best on its inner side. A piece that stands in the
     water, on a cliff or beyond a stream has none, and for as long as it was still waited for the whole wall stayed unfinished */
  spot(t,s){const k=s.wk;if(k&&W.time-k[2]<YEAR)return k[0]==null?null:k;const f=t.fort,C=t.camp,reg=Eco.region(C.x,C.y),a=Math.atan2(C.y-s.y,C.x-s.x);let b=null;
    for(let r=.55;r<=3.4&&!b;r+=.4)for(let i=0;i<12;i++){const q=a+(i%2?1:-1)*Math.ceil(i/2)*.524,x=s.x+Math.cos(q)*r,y=s.y+Math.sin(q)*r;if(Folk.ok(x,y)&&Eco.region(x,y)===reg){b=[x,y];break}}
    s.wk=b?[b[0],b[1],W.time]:[null,0,W.time];return b?s.wk:null},
  /* nobody can stand there: water or rock guards that place, and the wall ends on both sides of it. (A gate is let down from the wall.) */
  leave(t,s){if(s.gate){s.done=1;s.burnt=0;t.fort.gateHp=this.gateMax(t.fort)}else s.gap=1;this.items(t);this.check(t)},
  /* a worker at a wall segment (Settle.work, state build) */
  work(p,t,dt){const f=t.fort;if(!f||p.fortW!==t.id){p.fortW=0;Folk.done(p);return}const s=f.segs[p.fortS];if(!s||s.gap){p.fortW=0;Folk.done(p);return}
    if(!Folk.arrived(p,.7)){if(p.stT>Math.max(34,(p.commit||0))){s.miss=(s.miss||0)+1;p.fortW=0;Folk.done(p);if(s.miss>=6){s.miss=0;this.leave(t,s)}}return}s.miss=0;p.commit=Math.max(p.commit||0,p.stT+8);/* once there, they stay at it */
    if(f.wide){if(p.thirst>.35)p.thirst=Math.max(.1,p.thirst-dt*.12);if(p.hunger>.4&&t.store>.5){const k=Math.min(dt*.06,t.store);t.store-=k;p.hunger-=k}}
    p.face=(s.x-s.y)<(p.x-p.y)?1:-1;if((p.stT%1.2)<dt)p.lunge=.3;
    const S=FORT_STYLES[f.style],r=dt*(.045+(p.skill.build||0)*.035)*(typeof Polity!=='undefined'?Polity.build(t):1)*(s.len?2.3/Math.max(1.2,s.len):1)*(s.tower?.7:s.gate?.6:s.gate2?.75:1)*(f.wide?6.5:1);
    const G=this.gateMax(f);if(s.gate&&s.done&&f.gateHp<G){f.gateHp=Math.min(G,f.gateHp+r*2);if(f.gateHp>=G){p.fortW=0;Folk.done(p)}return}
    if(s.gate&&s.done&&f.wip){f.wip.prog+=r*.5;if(f.wip.prog>=1){(f.works||(f.works={}))[f.wip.k]=1;Folk.event(t,FORT_WORKS[f.wip.k].done.replace('$',t.camp.name),'war');if(f.wip.k==='iron')f.gateHp=this.gateMax(f);f.wip=null;p.fortW=0;Folk.done(p)}return}
    if(s.done&&!s.burnt&&s.hp!=null){const m=this.tough(f),c=S.cost*r*.7;if((t.res[S.mat]||0)>=c)t.res[S.mat]-=c;else if(!War.of(t).length){p.fortW=0;Folk.done(p);return}s.hp+=r*m;if(s.hp>=m){delete s.hp;this.items(t);p.fortW=0;Folk.done(p)}return}
    const need=S.cost*(s.tower?1.6:s.gate?2:s.gate2?1.5:1)*(WALL_SETS[s.set].great?1.8:1)*(WALL_SETS[s.set].each||1)*(f.wide?.6:1)*r;   /* a wide wall is laid with more hands and less stone to the yard */if((t.res[S.mat]||0)>=need)t.res[S.mat]-=need;else if(!War.of(t).length)return;
    s.prog=Math.min(1,s.prog+r);p.skill.build=Math.min(1,(p.skill.build||0)+dt*.0004);
    if(s.prog>=1){const was=s.burnt;if(WALL_SETS[s.set].great)for(let a=0;a<s.pts.length-1;a++)for(let q=0,n=Math.max(1,Math.round((s.len||2)/1.6));q<=n;q++){const A=s.pts[a],B=s.pts[a+1];this.clearAt({x:A[0]+(B[0]-A[0])*q/n-.4,y:A[1]+(B[1]-A[1])*q/n-.4},1.3)}else this.clearAt(s,(s.len||2)*.55+.3);s.done=1;s.burnt=0;delete s.hp;if(s.gate)f.gateHp=G;this.items(t);p.fortW=0;Folk.done(p);if(!was)this.check(t)}},
  /* the trees that stood where the wall runs are cut down for it, and a strip either side kept clear */
  clearAt(s,r){const V=W.veg;if(!V||!V.cell)return;const N=W.N;for(let y=Math.floor(s.y-r-1);y<=s.y+r+1;y++)for(let x=Math.floor(s.x-r-1);x<=s.x+r+1;x++){if(x<0||y<0||x>=N||y>=N)continue;const a=V.cell[y*N+x];if(!a)continue;
      for(const tr of a.slice())if(!tr.dead&&Math.hypot(tr.x-s.x,tr.y-s.y)<r+.5)Settle.fell(tr)}},
  check(t){const f=t.fort;if(f.done)return;if(f.segs.every(q=>q.gap||q.done)){f.done=1;f.at=W.time;f.oldSegs=null;f.prev=null;this.items(t);const S=FORT_STYLES[f.style],yrs=Math.max(1,Math.round((W.time-f.since)/YEAR));
      Folk.event(t,'The '+S.name+' round '+t.camp.name+' was finished after '+yrs+' year'+(yrs>1?'s':'')+'. '+(S.lvl>=2?'Its towers can be seen from far off.':'Raiders will find the gate barred.'),'war');
      if(typeof History!=='undefined'&&S.lvl>=2&&!this.firstStone){this.firstStone=1;History.add(t,'The '+t.name+' finished the first stone wall in the world, round '+t.camp.name+'.','war')}}},
  /* what is drawn: finished segments, piles where work is going on, the old wall while the new one rises */
  items(t){const f=t.fort;if(!f){t.fortItems=null;return}const L=[];
    const add=s=>{if(!s.pts){L.push(s);return}const P=s.pts,arms=P.length-1,k=Math.max(2,Math.round((s.len||2.4)/(arms*.8)));
      for(let a=0;a<arms;a++)for(let j=0;j<k;j++){const u0=j/k,u1=(j+1)/k,um=(u0+u1)/2,A=P[a],B=P[a+1];
        L.push({wall:1,ref:s,arm:a,u0,u1,bk:s.burnt&&arms===1&&u0>.22&&u1<.78?1:0,x:A[0]+(B[0]-A[0])*um,y:A[1]+(B[1]-A[1])*um,item:1,t:s.t,fort:1})}};   /* a long piece is drawn in slices, each sorted by its own depth */
    if(f.oldSegs)for(const s of f.oldSegs){if(f.segs.some(q=>q.done&&!q.burnt&&Math.hypot(q.x-s.x,q.y-s.y)<(q.len||2)*.5+(s.len||2)*.5+.5))continue;if(s.burnt&&!s.gate)L.push({ruin:1,ref:s,x:s.x,y:s.y,item:1,t:t.id,fort:1});else add(s)}
    for(const s of f.segs){if(s.gap)continue;const gr=WALL_SETS[s.set].great;if(gr&&s.burnt&&!s.gate&&s.pts.length===2)add(s);else if(gr&&!s.done&&!s.burnt&&s.prog>.03)add(s);
      if(s.burnt&&!s.gate)L.push({ruin:1,ref:s,x:s.x,y:s.y,item:1,t:t.id,fort:1});if(s.done&&!s.burnt)add(s);else if(s.prog>.05||s.burnt&&s.gate||s.gate&&s.done)L.push({x:s.x+.2,y:s.y+.25,kind:FORT_STYLES[f.style].mat==='wood'?'mat_logs':'mat_stone',foot:.9,item:1,t:t.id,fort:1})}
    t.fortItems=L},
  /* after a lost battle: the gate is broken, a stretch of palisade burns */
  harm(t,how){const f=this.ring(t);if(!f)return'';f.gateHp=0;const S=FORT_STYLES[f.style];let n=0;
    if(S.mat==='wood'||how==='breach'){const L=f.segs.filter(s=>s.done&&!s.gap&&!s.gate&&!s.tower);for(let k=0;k<Math.min(L.length,S.lvl>=2?1:2);k++){const s=L[Math.floor(Math.random()*L.length)];if(!s.burnt){s.burnt=1;s.prog=0;n++}}}
    this.items(t);return n?(S.lvl>=2?' and threw down part of the wall':' and set the palisade alight'):' and broke the gate'},
  /* the siege at the gate (war.js fight): raiders batter it, archers on the wall shoot down */
  batter(t,dmg){const f=this.ring(t);if(!f||!f.gate)return true;dmg*=FORT_STYLES[f.style].hand;/* bare hands and axes against a barred gate */f.gateHp=Math.max(0,f.gateHp-dmg);return f.gateHp<=0},
  describe(t){const f=t.fort;if(!f)return null;const S=FORT_STYLES[f.style],b=this.built(f),G=this.gateMax(f);
    return{name:S.name,built:b,done:f.done,gate:f.gateHp/G,burnt:f.segs.filter(s=>s.burnt).length,hurt:f.segs.filter(s=>s.done&&!s.burnt&&s.hp!=null).length,works:Object.keys(f.works||{}),wip:f.wip?f.wip.k:'',old:f.prev&&this.ring(t)===f.prev?FORT_STYLES[f.prev.style].name:'',towers:f.segs.filter(s=>s.tower&&s.done&&!s.gap).length,bonus:this.bonus(t)}},
};
/* the work crews are called every few seconds of daylight */
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;Fort.acc=(Fort.acc||0)+sd;if(Fort.acc<4)return;Fort.acc=0;
  for(const t of Folk.tribes.values())if(t.fort&&!t.moving){const ppl=Folk.member(t,p=>!p.dead);Fort.labour(t,ppl)}});
/* the gate opens when someone comes to it by day, shuts behind them, stays shut at night and barred in war */
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;Fort.dacc=(Fort.dacc||0)+sd;if(Fort.dacc<.2)return;const d=Fort.dacc;Fort.dacc=0;const hr=hourAt();
  for(const t of Folk.tribes.values()){const f=t.fort,G=f&&f.gate;if(!G)continue;const gs=f.segs.find(q=>q.gate);if(!gs||!gs.done)continue;
    const war=typeof War!=='undefined'&&(War.of(t).length>0||War.battles.some(B=>B.def===t.id)),shut=war||Plague.closed&&Plague.closed(t);
    f.locked=shut;let want=0;if(!shut&&hr>=5.5&&hr<21.5){Folk.near(G,2.6,q=>{want=1})}
    f.door=Math.max(0,Math.min(1,(f.door||0)+(want?1:-1)*d*.9));
    if(f.gates&&f.gates.length>1)for(const s of f.segs)if(s.gate2&&s.done&&!s.burnt){let w=0;if(!shut&&hr>=5.5&&hr<21.5)Folk.near(s,2.6,q=>{w=1});s.door=Math.max(0,Math.min(1,(s.door||0)+(w?1:-1)*d*.9))}}});

;
