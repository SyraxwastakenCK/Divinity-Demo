/* ---- src/sim/eastwalls.js ---- */
'use strict';
/* ===== The walls of the medieval east =====
   A town of an eastern people (East.is, from the Early Middle Ages on) that raises a stone wall raises it in the manner of its own land: thick grey runs
   with battlements on both edges, a roofed walk here and there, watch houses with a gong and paper lanterns, a tower on every corner and a gatehouse
   with two roofs. The pictures are the player's three sheets (content/eastwalls_art.js); everything else a wall does (who builds it, what it costs,
   gates, sieges, breaches) is that of Fort, Ramparts and Siege. The style stays 'stone', only the set of pieces is another.
     pick    which piece follows which along a side (fort.js, fill): a watch house in every fourth, a roof now and then
     inner   the two back sides are seen from within the town, so they have the pictures drawn from there; the corner between them is the one with the ladder
     each    the pieces are shorter than those of the western wall, and each takes as much less stone
   A stone wall of the western kind round an eastern town (older worlds) is laid out anew once, as if it had always stood so: what was done is done,
   a breach stays a breach (Fort.reset2). */
Object.assign(WALL_FEET,EASTWALL_FEET);
{const n=x=>'wall_be_'+x;WALL_SETS.beast={great:1,old:'stone',top:2,len:4.3,nook:1,each:.6,east:1,straight:n('straight'),walk:n('roof'),tower:n('tower'),post:n('post'),half:n('half'),short:n('short'),end:n('post'),corner:n('corner'),
  gate:n('g0'),arch:n('g0'),open:[n('g0'),n('g1'),n('g2'),n('g3')],locked:n('g0'),aopen:[n('g0'),n('g1'),n('g2'),n('g3')],inside:n('gb'),inner:{walk:n('roofb'),tower:n('towerb')},
  pick:(si,i,m,a,b)=>m>=3&&i%4===(m>6?2:1)&&i<m-1?'tower':m<3&&i===m-1&&b<.35?'tower':i%4===3&&a<.75?'walk':'straight'}}
const EastWalls={off:false,acc:0,SET:'beast',
  drawn(){return!!(window.TREE_ASSETS&&TREE_ASSETS.b_wall_be_g0)},
  land(t){return!this.off&&this.drawn()&&EastWar.land(t)},
  /* an older wall of western stone */
  right(t){const f=t.fort;if(!f||f.style!=='stone'||!f.segs.length||f.segs[0].set===this.SET||f.ew||t.moving||!this.land(t)||f.wip||typeof Siege!=='undefined'&&Siege.list.some(s=>s.d===t.id)||War.of(t).some(w=>w.battle))return 0;
    const v=f.v2;f.ew=1;f.v2=0;const r=Fort.reset2(t);if(!r){f.v2=v;return 0}t.fort.ew=1;return 1},
  step(sd){this.acc+=sd;if(this.acc<DAY)return;this.acc=0;for(const t of Folk.tribes.values())if(!t.gone&&t.fort)this.right(t)},
};
/* the set of pieces follows the people */
{const P=Fort.plan;Fort.plan=function(t,style){const S=FORT_STYLES[style],s0=S.set;if(style==='stone'&&EastWalls.land(t))S.set=EastWalls.SET;try{return P.apply(this,arguments)}finally{S.set=s0}};
 const F=Fort.frame;Fort.frame=function(b){const WS=WALL_SETS[b.set];return WS.inside&&b.side>=2?WS.inside:F.call(this,b)};
 const T=Folk.step;Folk.step=function(sd){const r=T.apply(this,arguments);EastWalls.step(sd);return r}}
/* ---------- the lanterns ---------- */
const EastWallArt={
  /* a point of a piece's picture, on the screen */
  at(s,F0,u,v){const F=s.mir?F0.map(q=>[1-q[0],q[1]]).reverse():F0,P=s.pts.map(p=>[Iso.sx(p[0],p[1]),Iso.sy(p[0],p[1])]);if(s.mir)u=1-u;const i=F.length>2&&u>F[1][0]?1:0,a=F[i],b=F[i+1],A=P[i],B=P[i+1],dx=b[0]-a[0];if(Math.abs(dx)<.01)return null;
    const sx=(B[0]-A[0])/dx,k=(B[1]-A[1]-(b[1]-a[1])*sx)/dx;return[A[0]+(u-a[0])*sx,A[1]+(v-a[1])*sx+k*(u-a[0]),sx]},
  glows(pc){if(pc<4)return;for(const t of Folk.tribes.values()){const f=t.fort;if(!f||!f.segs.length||!WALL_SETS[f.segs[0].set].east)continue;
    for(const s of f.segs){if(!s.done||s.burnt||s.gap)continue;const id=s.gate||s.gate2?Fort.frame(s):s.kind,L=EASTWALL_LAMPS[id];if(!L)continue;const x0=Iso.sx(s.x,s.y),y0=Iso.sy(s.x,s.y);if(x0<-pc*6||x0>cv.width+pc*6||y0<-pc*3||y0>cv.height+pc*12)continue;
      for(let i=0;i<L.length;i++){const q=this.at(s,WALL_FEET[id],L[i][0],L[i][1]);if(!q)continue;const R=pc*.85*(1+.05*Math.sin(vt*(6+i)+s.x*3));ctx.drawImage(Light.glowSprite('#ff7a3a'),q[0]-R,q[1]-R,R*2,R*2)}}}},
};
{const G=BuildArt.glows;BuildArt.glows=function(pc){const r=G.apply(this,arguments);if(Folk.ctx&&(Folk.ctx.night||Folk.ctx.storm))EastWallArt.glows(pc);return r}}
