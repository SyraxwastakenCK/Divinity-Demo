/* ---- src/sim/bigger.js ---- */
'use strict';
/* ===== The size of buildings beside people =====
   A house has to look like something people live in. Two measures belong to every building:
     foot   the ground it is given when a place for it is sought (skins.js), as before
     big    how much larger than that it is drawn and stands; Settle.wide(b) is the real width of the picture in cells
   The ground diamond of a picture covers a square of wide * .707 cells, so a house of 3.2 cells foot, drawn a third
   larger, still stands on ground of its own; Settle.siteOk keeps those squares apart.
   Buildings that came into the game after skins.js had measured the first ones are brought to the same measure here.
   A world saved before this is set right once when it is opened (ease): houses that would now stand in each other or on
   the street move aside a step, and where there is no room at all they stay a little smaller (b.sz). */
const BIG_BY_CAT={shelter:1.36,hall:1.36,temple:1.36,storage:1.32,workshop:1.32,pen:1.22,market:1.32,guild:1.36,mill:1.32,well:1.15,tower:1.36,culture:1.2,seat:1.4,military:1.34,wonder:1.25};
const BIG_OWN={training_ground:1.18,archery_butts:1.18,riding_yard:1.18,games_ground:1.18,garden:1.15,bazaar:1.2,trading_post:1.25,cave_mine:1,gold_mine:1,shipyard:1,lighthouse:1.3,naval_yard:1.25,market_stall:1.3,noble_house:1.36,second_well:1.15};
/* the late ones, as skins.js would have measured them */
const LATE_FOOT={farmstead:1.4,priest_house:1.45,mansion:1.55,turret_house:1.45,garden_house:1.45,balcony_house:1.45,stair_house:1.45,terrace_row:1.35,apartment:1.45,university:1.65,printing_house:1.4,bank_house:1.5,observatory:1.45,wash_house:1.4,factory:1.35,station:1.4,hospital:1.55,school_house:1.45,power_house:1.35,soldiers_hall:1.4,great_hall:1.55,arsenal:1.4,army_granary:1.35,alehouse:1.25,library:1.3,gaol:1.4,theatre:1.12,naval_yard:1.2,harbour_tower:1.2};
for(const k in LATE_FOOT)if(SHELTER[k]&&SHELTER[k].foot)SHELTER[k].foot=+(SHELTER[k].foot*LATE_FOOT[k]).toFixed(2);
for(const k in SHELTER){const d=SHELTER[k];if(!d||!d.foot||d.proc||k==='field')continue;d.big=BIG_OWN[k]||(d.natural?1.08:/tent|yurt|lean|windbreak|wickiup|bough/.test(k)?1.28:BIG_BY_CAT[d.cat]||1)}
const Bigger={
  /* the real half of the ground a building stands on */
  half(b){return Settle.wide(b)*.354},
  box(b){return b.kind==='field'?[b.x,b.y-.85,1.25,.9]:[b.x,b.y-.3,this.half(b),this.half(b)]},
  still(b){return!!(b.pier||b.kind==='field'||b.kind==='bridge'||SHELTER[b.kind].natural||/^(cave_mine|gold_mine|naval_yard|shipyard|harbour_tower|lighthouse)$/.test(b.kind)||SHELTER[b.kind].cat==='wonder'||SHELTER[b.kind].cat==='mill'||/^palace_/.test(b.skin||''))},
  ok(x,y,h){for(const[dx,dy]of[[0,0],[h,0],[-h,0],[0,h],[0,-h],[h*.8,h*.8],[-h*.8,-h*.8]]){const X=x+dx,Y=y+dy;if(!Folk.ok(X,Y))return false;const i=(Y|0)*W.N+(X|0);if(Eco.Wet[i]||W.H[i]<W.sea||Eco.Ac[i]>1)return false}
    if(W.oases&&W.oases.length){const z=oasisNear(x,y);if(z&&z.d<z.o.rs+h)return false}return!Fort.blocks(x,y,h*.9)},
  /* how far two of them stand in each other, along the shorter way out; [dx, dy] moves the first */
  hit(a,b,g){const A=this.box(a),B=this.box(b),dx=A[0]-B[0],dy=A[1]-B[1],ox=A[2]+B[2]+g-Math.abs(dx),oy=A[3]+B[3]+g-Math.abs(dy);if(ox<=0||oy<=0)return null;return ox<oy?[ox*(dx<0?-1:1),0]:[0,oy*(dy<0?-1:1)]},
  /* a town built to the old measure is loosened */
  ease(all){const L=Settle.list.filter(b=>!b.gone&&!b.item&&b.tribe&&b.kind!=='bridge'&&!b.pier),C=new Map(),key=(x,y)=>((y/7)|0)*999+((x/7)|0);let moved=0,small=0;
    const near=(b,f)=>{const cx=b.x/7|0,cy=b.y/7|0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const q=C.get((cy+j)*999+cx+i);if(q)for(const o of q)if(o!==b)f(o)}},M=L.filter(b=>!this.still(b)&&(all||!b.gs)),O=new Map(M.map(b=>[b,[b.x,b.y]]));if(!M.length)return[0,0];
    for(let n=0;n<26;n++){C.clear();for(const b of L){const k=key(b.x,b.y);let q=C.get(k);if(!q)C.set(k,q=[]);q.push(b)}let go=0;
      for(const b of M){let mx=0,my=0;near(b,o=>{const h=this.hit(b,o,.12);if(!h)return;const s=O.has(o)?.55:1;mx+=h[0]*s;my+=h[1]*s});
        const t=Folk.tribes.get(b.tribe);if(t&&typeof Streets!=='undefined'&&Streets.has(t)){const h=this.half(b),q=Streets.near(t,b.x,b.y-.3,h+.4);if(q&&q.i>2){const p=q.s.p[q.i],a=q.s.ax==='x'?1:0,d=(a?b.y-.3:b.x)-p[a],r=h+.4-Math.abs(d);if(r>0){if(a)my+=r*(d<0?-1:1)*.6;else mx+=r*(d<0?-1:1)*.6}}}
        const l=Math.hypot(mx,my);if(l<.05)continue;const k=Math.min(1,.3/l),o=O.get(b);for(const[x,y]of[[b.x+mx*k,b.y+my*k],[b.x+mx*k,b.y],[b.x,b.y+my*k]]){if(Math.hypot(x-o[0],y-o[1])>1.7||!this.ok(x,y-.3,this.half(b)*.92))continue;b.x=x;b.y=y;go++;break}}
      if(!go)break}
    /* no room at all: it stays a little smaller */
    C.clear();for(const b of L){const k=key(b.x,b.y);let q=C.get(k);if(!q)C.set(k,q=[]);q.push(b)}
    for(const b of M){let w=0;near(b,o=>{const h=this.hit(b,o,0);if(h)w=Math.max(w,Math.abs(h[0]+h[1])*(O.has(o)?.5:1))});if(w>.22){const h=this.half(b),d=Settle.def(b);b.sz=+Math.max(1/(d.big||SHELTER[b.kind].big||1)/(CIV_SPRITES[b.skin]&&CIV_SPRITES[b.skin].big||1),1-(w-.12)/h).toFixed(2);small++}b.gs=1;const o=O.get(b);if(Math.hypot(b.x-o[0],b.y-o[1])>.1)moved++}
    for(const b of L)b.gs=1;return[moved,small]}
};
/* the houses of the desert have small doors and many rooms: beside a person they need more still */
for(const k in CIV_SPRITES){const f=/^dh_/.test(k)?1.22:/^mansion_/.test(k)?1.2:/^dm?_/.test(k)?1.14:0;if(f)CIV_SPRITES[k].big=f}
{const S0=Settle.start;Settle.start=function(t,kind,why,o){const was=this.sk,f=(o&&o.bdef||SHELTER[kind]||{}).foot;this.sk=this.bigOf(kind,f,t);try{return S0.apply(this,arguments)}finally{this.sk=was}};
 const N0=Nobles.site;Nobles.site=function(t,foot){const was=Settle.sk;Settle.sk=Settle.bigOf('noble_house',foot,t);try{return N0.apply(this,arguments)}finally{Settle.sk=was}};
 const A=Settle.add;Settle.add=function(o){o.gs=1;return A.apply(this,arguments)};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);try{if(Settle.list.some(b=>b.tribe&&!b.gs&&!b.item))this.eased=Bigger.ease()}catch(e){console.error('bigger: '+(e.stack||e))}return r}}

