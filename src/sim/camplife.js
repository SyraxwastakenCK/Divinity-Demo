/* ---- src/sim/camplife.js ---- */
'use strict';
/* ===== Settlement layout and daily camp life =====
   LAYOUT  A camp is planned around its hearth, the way real camps and villages grew:
     - the tribe reads its site: where the water is, where the best soil is, where the wood is, and which side is quiet
       and high (the sacred side);
     - a camp opens towards the water: the banner and torches stand at that entrance and the path to the water stays clear;
     - homes stand in a horseshoe around the fire with their backs to the open land; a second ring follows when the first
       is full; in a village they line streets that run from the central square to the water, the fields and the woods;
     - the well, granary, totem and chief's lodge face the square; smokehouses, workshops, woodsheds and hay shelters
       sit on the working side towards the woods; ritual circle, shaman's lodge, carved stones and stone circle on the
       sacred side, the burial mound beyond them outside the camp; the pen lies away from the fields, the lookout faces
       the open country; fields are laid out side by side in the direction of the best soil, beyond the houses.
   LIFE    the chores every real camp had:
     - water carriers (women and older children) fill skins at the river each morning and evening when the camp is not
       right on the bank; the old, the sick and the small drink from them;
     - firewood: children and elders gather dead branches every day; the fire burns low and gives less warmth when the
       fuel runs out, and goes out if nobody tends it;
     - cooking at the fire before the morning and evening meals;
     - at dusk the elders tell the old stories and the children gather to listen (and learn);
     - when beasts have been near, a hunter sits up by the fire as night watch.
   Every trip leaves its mark: see src/render/trails.js (paths worn by feet). */
const Layout={
  /* read the site once per camp: angles (screen plane) towards water, soil, wood, and the quiet high side */
  orient(t){
    const c=t.camp;if(t.layout&&t.layout.at===c.since)return t.layout;const N=W.N,dirs=16,dir=[];
    for(let k=0;k<dirs;k++){const a=k/dirs*6.283;let water=0,soil=0,wood=0,hi=0;
      for(let r=2;r<=12;r+=1){const x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.75,i=(y|0)*N+(x|0);if(i<0||i>=N*N)continue;const near=1/(1+r*.25);
        if(W.H[i]<W.sea||Eco.Wet[i])water+=near*2;if(r>=3&&r<=10&&typeof Farm!=='undefined')soil+=Farm.fert(x,y);const v=W.veg&&W.veg.cell[i];if(v)wood+=v.filter(q=>!DV.trees[q.d].prop).length*near;hi+=W.H[i]}
      dir.push({a,water,soil,wood,hi})}
    const best=f=>dir.slice().sort((p,q)=>f(q)-f(p))[0].a;
    const aw=best(d=>d.water),af=best(d=>d.soil-d.water*.4),ao=best(d=>d.wood);
    const as=best(d=>-Math.cos(d.a-aw)*2-Math.cos(d.a-af)-Math.cos(d.a-ao)*.5+d.hi*.2);
    /* the shape of the settlement: on a river bank the houses line up along the bank; elsewhere a tribe either keeps one
       ring round its fire or grows as family clusters (hamlets) round a shared plaza, like the reference village */
    const wv=Math.max(...dir.map(d=>d.water)),style=wv>2.2?'river':(t.id*7+(c.x|0))%3===0?'round':'cluster';
    t.layout={at:c.since,water:aw,soil:af,wood:ao,sacred:as,open:best(d=>-d.wood-d.water),style};return t.layout},
  /* the unit vectors (screen plane) along and across a direction */
  U(a){const ux=Math.cos(a),uy=Math.sin(a)*.75,n=Math.hypot(ux,uy);return[ux/n,uy/n]},
  P(c,a,r){return[c.x+Math.cos(a)*r,c.y+Math.sin(a)*r*.75]},
  zone(kind){const d=SHELTER[kind];if(!d)return'ring';if(typeof Town!=='undefined'){const z=Town.zone(kind);if(z)return z}   /* the quarters of a town (town.js) */
    if(kind==='field')return'field';if(kind==='midden')return'edge';if(kind==='second_well')return'core';if(kind==='priest_house')return'sacred';if(kind==='burial_mound')return'burial';if(kind==='watchtower_prim')return'edge';if(kind==='animal_pen')return'pen';
    if(kind.startsWith('banner_')||kind==='item_torches')return'gate';
    if(/^(well|granary|wicker_granary|raised_granary|chief_lodge|feather_maypole|village_hall|chapter_hall|stone_guildhall|clock_tower)$/.test(kind)||/^totem_/.test(kind))return'core';
    if(/^(smokehouse|workshop_hut|tool_shelter|hay_shelter|bone_rack|skull_shelf_torches|kiln_house|smithy|carpentry|tannery|bakery|mill_house)$/.test(kind))return'work';
    if(/^(straw_effigy|wicker_stag)$/.test(kind))return'fieldside';
    if(kind==='dolmen_offering')return'burial';
    if(d.cat==='wonder')return'ring';
    if(d.cat==='culture'||d.cat==='temple')return'sacred';
    return'ring'},
  /* ordered places to try for a new building of this kind */
  candidates(t,kind){
    if(t.holy&&Sanctum.holds(kind)){const H=Sanctum.places(t,kind);if(H.length)return H}   /* on the holy ground (sanctum.js) */
    const L=this.orient(t),c=t.camp,z=this.zone(kind),out=[],P=(a,r)=>out.push(this.P(c,a,r)),deg=Math.PI/180,vil=t.camp.kind==='village';
    const homes=Settle.of(t).filter(b=>SHELTER[b.kind].cat==='shelter'&&!SHELTER[b.kind].natural).length;
    switch(z){
      case'gate':for(const r of[2.5,2.9,3.3,3.8])for(const o of(kind==='item_torches'?[-32,32,-45,45,-70,70,-100,100,180]:[0,12,-12,24,-24,40,-40]))P(L.water+o*deg,r);break;
      case'core':{const off={well:60,granary:-50,wicker_granary:-50,raised_granary:-80,chief_lodge:180,feather_maypole:120,village_hall:145,chapter_hall:-145,stone_guildhall:100,clock_tower:25,second_well:-115}[kind];const a=off!=null?L.water+off*deg:L.sacred;
        for(const r of /^(chief_lodge|village_hall|chapter_hall|stone_guildhall|raised_granary)$/.test(kind)?[3.4,4,4.6,5.2,5.8]:kind==='clock_tower'?[2.6,3.1,3.6]:[1.9,2.3,2.7,3.1])for(const o of[0,15,-15,30,-30])P(a+o*deg,r);break}
      case'work':for(const r of[3.4,4,4.6,5.2,5.9,6.6])for(const o of[0,25,-25,45,-45,65,-65])P(L.wood+o*deg,r);break;
      /* the town's quarters (Phase 3.6): the market round the square, the craftsmen beyond the workshops, the lord above the town */
      case'market':{const r0=kind==='market_stall'?[2.6,3.1,3.6]:kind==='timber_warehouse'?[5,5.6,6.2]:[4.2,4.8,5.4];for(const r of r0)for(const o of[90,-90,120,-120,60,-60,150,-150])P(L.water+o*deg,r);break}
      case'guild':for(const r of[5.6,6.3,7,7.8])for(const o of[50,-50,70,-70,30,-30,90,-90])P(L.wood+o*deg,r);break;
      case'lord':for(const r of[8.5,9.5,10.5,11.5,12.5])for(const o of[0,20,-20,40,-40,60,-60])P(L.sacred+Math.PI*.75+o*deg,r);break;
      case'sacred':{const base={ritual_fire_circle:4.6,ritual_circle_drums:4.6,sweat_lodge:4,mask_rack:3.6,ribbon_tree:5.2,spirit_tree_face:5.2,carved_menhir:5.6,sun_menhir:5.6,standing_stones:5.8,rope_obelisk:5.4,sacred_pool:5.8,stone_throne_fire:5.2,antler_cairn:4.8,skull_altar:5.4,totem_circle:5.6,mask_pole:4.8,mask_altar:5,skull_post_offerings:4.6,drum_circle:4.8,cave_temple:4.4,shrine:5,chapel:6.2,parish_church:6.8,bell_tower:6.4,stone_circle_bones:7.2}[kind]||4.5;
        for(const dr of[0,.5,1,1.5])for(const o of[0,22,-22,40,-40,60,-60])P(L.sacred+o*deg,base+dr);break}
      case'burial':for(const r of[7.5,8.3,9.1])for(const o of[0,20,-20,40,-40])P(L.sacred+o*deg,r);break;
      case'edge':for(const r of kind==='midden'?[6.6,7.4,8.4]:[4.6,5.2])for(const o of kind==='midden'?[70,-70,95,-95,45,-45]:[0,20,-20,45,-45])P(L.open+o*deg,r);break;   /* the midden: out at the edge, off the way to the water */
      case'pen':for(const r of[4.6,5.4,6.2])for(const o of[0,25,-25,50,-50])P(L.soil+Math.PI+o*deg,r);break;
      case'fieldside':for(const r of[4.2,4.8])for(const o of[30,-30,50,-50])P(L.soil+o*deg,r);break;
      case'field':{/* the open field: one block of strips beyond the last houses, each new strip laid against the ones
           already tilled (a balk between them), the block growing over the best soil (like a real village's open fields) */
        const own=Settle.of(t),F=own.filter(b=>b.kind==='field'),fw=SHELTER.field.foot+.1,fh=1.7;let A;
        if(F.length){A=[F.reduce((a,b)=>a+b.x,0)/F.length,F.reduce((a,b)=>a+b.y,0)/F.length]}
        else{const[ux,uy]=this.U(L.soil);let reach=3;for(const b of own){if(b.kind==='field'||SHELTER[b.kind].natural)continue;const d=(b.x-c.x)*ux+(b.y-c.y)*uy;if(Math.hypot(b.x-c.x,b.y-c.y)<9)reach=Math.max(reach,d)}
          const g=typeof Streets!=='undefined'&&Streets.has(t)?Streets.R[t.street.stage]-1.5:0,s=Math.max(g,Math.min(9,reach+2.6));A=[c.x+ux*s,c.y+uy*s+.8]}
        const C=[];const ox=F.length?F[0].x:A[0],oy=F.length?F[0].y:A[1];
        for(let j=-5;j<=5;j++)for(let i=-4;i<=4;i++){const x=ox+i*fw,y=oy+j*fh,dc=Math.hypot(x-c.x,y-c.y);if(dc>(F.length>=8?17:13)+(typeof Streets!=='undefined'&&Streets.has(t)?[0,3,7,11][t.street.stage]:0))continue;
          const adj=F.some(f=>Math.abs(f.x-x)<fw*1.2&&Math.abs(f.y-y)<.2||Math.abs(f.y-y)<fh*1.2&&Math.abs(f.x-x)<.2);
          C.push([x,y,Math.hypot((x-A[0])*.8,y-A[1])-(adj?2.5:0)+dc*.08])}
        C.sort((a,b)=>a[2]-b[2]);for(const q of C)out.push([q[0],q[1]]);return out}
      default:{
        const st=L.style,[wx,wy]=this.U(L.water),bx=-wy,by=wx,big=vil?1:0;
        if(st==='river'){/* rows parallel to the bank, the front row facing the water, lanes between them down to it */
          for(const row of(big?[-1.8,1.9,5.3,8.6]:[-1.8,1.5,4.3]))for(const along of(big?[2.8,-2.8,5.7,-5.7,8.6,-8.6,11.5,-11.5]:[2.3,-2.3,4.7,-4.7,7.1,-7.1])){if(Math.abs(along)<1&&row<0)continue;
            out.push([c.x-wx*row+bx*along,c.y-wy*row+by*along])}
          break}
        if(st==='cluster'){/* family hamlets: three to five little groups of houses round their own yard, facing the plaza */
          const ang=[180,-65,65,-125,125].slice(0,big?5:3),R=big?[5.2,8.6]:[4.6];
          for(const rr of R)for(let k=0;k<6;k++)for(const o of ang){const[cx,cy]=this.P(c,L.water+o*deg,rr),ha=Math.atan2((c.y-cy)/.75,c.x-cx)+Math.PI+(k-2.5)*.95;   /* around the yard, open to the plaza */
            if(k===0||k===5)continue;out.push([cx+Math.cos(ha)*(big?2:1.7),cy+Math.sin(ha)*(big?2:1.7)*.75])}
          if(!big)break}
        if(vil){/* streets: from the square to the water, the fields and the woods; houses on both sides */
          for(const s of[3.4,6.3,9.2,12.1])for(const st of[L.water,L.soil,L.wood,L.water+Math.PI])for(const side of[1,-1]){const ux=Math.cos(st),uy=Math.sin(st)*.75,n=Math.hypot(ux,uy);   /* house plots with room between them (gardens behind) */
            out.push([c.x+ux/n*s-uy/n*2.1*side,c.y+uy/n*s+ux/n*2.1*side])}}
        else{/* horseshoe round the fire, open towards the water */
          for(const[r,n]of[[2.9,7],[4.4,10],[5.8,13]])for(let k=0;k<n;k++){const sgn=k%2?1:-1,step=Math.ceil(k/2),a=L.water+Math.PI+sgn*step*(300/n)*deg;
            if(Math.abs(((a-L.water+Math.PI*3)%(Math.PI*2))-Math.PI)<36*deg)continue;P(a,r)}}}}
    /* the plan spreads with the size of the buildings (skins.js): every place moves out from the square by the same measure */
    const S=this.SPREAD;return out.map(p=>[c.x+(p[0]-c.x)*S,c.y+(p[1]-c.y)*S])},
  SPREAD:1.3,
  /* the first planned place that is free and buildable */
  pick(t,kind,foot,test){const n=Settle.of(t).filter(b=>b.kind!=='field'&&b.kind!=='bridge').length,far=/^(ring|core|work)$/.test(this.zone(kind))?5.2+n*.42:99,C=this.candidates(t,kind),c=t.camp;   /* close to the fire first: a camp fills up from its hearth outwards */
    for(const pass of[0,1])for(const p of C)if((Math.hypot(p[0]-c.x,(p[1]-c.y)*1.3)>far?1:0)===pass)for(const j of(kind==='field'?[[0,0]]:[[0,0],[.25,.15],[-.25,-.15]])){const x=p[0]+j[0],y=p[1]+j[1];if(test(x,y))return[x,y]}return null},
};

const CampLife={
  fuel(t){return t.fuel==null?(t.fuel=1):t.fuel},
  /* daily needs of the hearth (from Settle.tick, every quarter day) */
  tick(t,ppl,dt){const s=seasonAt(),cold=Env.temp(Eco.idx(t.camp),true)<.35||s===3;t.fuel=Math.max(0,this.fuel(t)-dt/DAY*(cold?.4:.25))},
  busy(t,st){return Folk.member(t,q=>q.state===st).length},
  water(t){const c=t.camp,i=Eco.idx(c);if(Eco.atWater(i))return null;if(Settle.of(t).some(b=>(b.kind==='well'||b.kind==='second_well')&&b.done))return null;const w=Eco.downhill(i,HUMAN);return w&&Math.hypot(w[0]-c.x,w[1]-c.y)<16?w:null},
  /* adults' chores (from Folk.decide, before the trades) */
  chore(p,t){const hr=Folk.ctx.hr,c=t.camp;
    if((hr>=6&&hr<9||hr>=17&&hr<19)&&p.age>=12&&(p.sex==='F'||p.age<16)&&t.waterAt!==Math.floor(W.time/(DAY/2))&&!this.busy(t,'fetchWater')){const w=this.water(t);if(w){Folk.set(p,'fetchWater',w[0],w[1]);t.waterAt=Math.floor(W.time/(DAY/2));return true}}
    if((hr>=6.5&&hr<8||hr>=17.5&&hr<19)&&t.store>1&&!this.busy(t,'cook')&&t.cookAt!==Math.floor(W.time/(DAY/2))&&(p.sex==='F'||p.role==='elder')){Folk.set(p,'cook',c.x+.55,c.y+.35);t.cookAt=Math.floor(W.time/(DAY/2));return true}
    const fu=this.fuel(t);if(fu<.6&&hr>=7&&hr<18&&this.busy(t,'sticks')<(fu<.2?3:2)&&(fu<.2||p.role==='gatherer'||p.role==='elder'||p.role==='builder'||p.age<16)){const s=this.sticks(t);if(s){Folk.set(p,'sticks',s[0],s[1]);return true}}
    return false},
  child(p,t){const hr=Folk.ctx.hr,c=t.camp;
    if(hr>=19.5&&hr<21.5&&p.age>=4){const e=Folk.member(t,q=>q.state==='story')[0];if(e){Folk.set(p,'listen',e.x+(Math.random()-.5)*1.4,e.y+.5+Math.random()*.5);p.tgt=e.id;return true}}
    if(p.age>=8&&hr>=8&&hr<16&&this.fuel(t)<.7&&this.busy(t,'sticks')<2&&Math.random()<.5){const s=this.sticks(t);if(s){Folk.set(p,'sticks',s[0],s[1]);return true}}
    if(p.age>=9&&(hr>=6&&hr<9)&&t.waterAt!==Math.floor(W.time/(DAY/2))&&!this.busy(t,'fetchWater')){const w=this.water(t);if(w){Folk.set(p,'fetchWater',w[0],w[1]);t.waterAt=Math.floor(W.time/(DAY/2));return true}}
    return false},
  elder(p,t){const hr=Folk.ctx.hr,c=t.camp;
    if(hr>=19.5&&hr<21.5&&!this.busy(t,'story')&&Folk.member(t,q=>q.age>=4&&q.age<14).length){Folk.set(p,'story',c.x-.7,c.y+.45);
      if(!t.storyTold){t.storyTold=1;Folk.event(t,p.name+' began to tell the children the old stories of the '+t.name+' by the fire.','culture')}return true}
    return false},
  /* a hunter sits up by the fire when beasts have been near */
  watch(p,t){const hr=Folk.ctx.hr;if(!(hr>=21||hr<1.5)||p.age<18||p.age>50||p.role!=='hunter'&&p.role!=='chief'||p.hp<.6)return false;
    if(!(t.beastAt&&W.time-t.beastAt<DAY*1.5))return false;const w=Folk.member(t,q=>q.state==='watch')[0];if(w&&w!==p)return false;
    Folk.set(p,'watch',t.camp.x+.75,t.camp.y-.2);return true},
  sticks(t,far){const c=t.camp,V=W.veg,N=W.N,R=far?48:16;let best=null,bd=1e9;for(let k=0;k<(far?60:30);k++){const x=c.x+(Math.random()-.5)*R,y=c.y+(Math.random()-.5)*R*.75,i=(y|0)*N+(x|0);if(i<0||i>=N*N||!Folk.ok(x,y))continue;
    const a=V&&(V.cell[i]||V.pcell[i]);if(!a||!a.length)continue;const d=(x-c.x)**2+(y-c.y)**2;if(d<bd&&d>9){bd=d;best=[x+.4,y+.2]}}return best||(far?null:this.sticks(t,1))},   /* bare ground round the camp (ice, sand): further out for wood */
  work(p,t,dt){
    switch(p.state){
      case'fetchWater':if(Folk.arrived(p,.7)||Eco.atWater(Folk.idx(p))&&p.stT>2){if(p.stT>3||Eco.atWater(Folk.idx(p))){p.thirst=0;p.carry=1;p.carryKind='water';Folk.done(p)}}break;
      case'sticks':if(Folk.arrived(p,.6)){if((p.stT%1.4)<dt)p.lunge=.25;if(p.stT>8){p.carry=1;p.carryKind='sticks';Folk.done(p)}}else if(p.stT>40)Folk.done(p);break;
      case'cook':if(Folk.arrived(p,.6)&&p.stT>7){t.cooked=W.time;Folk.done(p)}break;
      case'story':if(Folk.ctx.hr>=21.5||p.stT>40){Folk.done(p)}break;
      case'listen':{const e=Folk.byId.get(p.tgt);if(!e||e.state!=='story'){Folk.done(p);break}p.face=(e.x-e.y)<(p.x-p.y)?1:-1;p.skill.hunt=Math.min(1,p.skill.hunt+dt*.0006);p.skill.gather=Math.min(1,p.skill.gather+dt*.0006);break}
      case'watch':if(Folk.ctx.hr>=1.5&&Folk.ctx.hr<20){Folk.done(p)}else p.energy=Math.max(.05,p.energy-dt/DAY*.3);break;
    }},
  /* what water carriers and wood gatherers bring home */
  deliver(p,t){
    if(p.carryKind==='sticks'){t.fuel=Math.min(1.6,this.fuel(t)+.8);p.carry=0;p.carryKind='';return true}
    if(p.carryKind==='water'){let n=0;for(const q of Folk.member(t,q=>q.thirst>.2&&Math.hypot(q.x-t.camp.x,q.y-t.camp.y)<5).sort((a,b)=>b.thirst-a.thirst)){q.thirst=Math.max(0,q.thirst-.45);if(++n>=6)break}
      t.waterTrips=(t.waterTrips||0)+1;p.carry=0;p.carryKind='';return true}
    return false},
  /* the fire's strength: warmth at the hearth needs fuel */
  fire(t){return Math.min(1,this.fuel(t)/.35)},
};
Object.assign(FOLK_STATE,{fetchWater:'Fetching water',sticks:'Gathering firewood',cook:'Cooking',story:'Telling the old stories',listen:'Listening to the stories',watch:'Keeping the night watch'});
Object.assign(COMMIT,{fetchWater:40,sticks:40,cook:8,story:30,listen:12,watch:30});

;
