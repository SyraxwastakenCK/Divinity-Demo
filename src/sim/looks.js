/* ---- src/sim/looks.js ---- */
'use strict';
/* ===== Everything looks like the land it stands on =====
   One question for the whole game: is this place desert? (Looks.sand) More than half of the ground around must be sand or oasis. Mud-brick
   houses, sandstone walls, domes, caravan things and the desert's own towers are for such places only; savanna, steppe, grass, woods and
   snow get timber, thatch and grey stone. (Before, everything within nine steps of a desert, and all savanna, counted as desert.)
   The watchtowers are six pictures drawn by the player of this world (tools/fortart/towers.py): timber on the frontier; a stone tower with a
   timber room; a beacon tower on coasts; a strong square tower; a heavy one with a bell; and a small castle for a stone fort. What was painted
   as fire and flag on them is alive here: fires burn at night where somebody keeps watch, flags fly in the colour of those who hold the place.
   Worlds saved before get new clothes when they are opened (Looks.redress): only the pictures change. */
const TOWER_ART=Object.keys(TOWER_LIVE);for(const k of TOWER_ART)if(!SKIN_ART.includes(k))SKIN_ART.push(k);
const Looks={
  R:6,
  /* is the ground around desert? */
  sand(x,y){if(!W||!Env.hk)return false;const N=W.N,R=this.R,X=x|0,Y=y|0;let n=0,s=0;for(let b=-R;b<=R;b+=2)for(let a=-R;a<=R;a+=2){const u=X+a,v=Y+b;if(u<0||v<0||u>=N||v>=N||a*a+b*b>R*R+2)continue;const h=HAB[Env.hk[v*N+u]];if(h==='water')continue;n++;if(h==='desert'||h==='oasis')s++}return n>0&&s/n>=.5},
  town(t){return!!t&&!!t.camp&&this.sand(t.camp.x,t.camp.y)},
  /* does the place look out over the sea or a great lake? */
  coast(x,y){const N=W.N;let n=0;for(let k=0;k<32;k++){const a=k*.785,r=3+(k>>3)*1.7,i=(y+Math.sin(a)*r|0)*N+(x+Math.cos(a)*r|0);if(W.H[i]<W.sea)n++}return n>=5},
  DESERT:/^(d_|dm_|g_|forge_desert|mine_pit_desert|gold_mine_desert|n_well_awning|t_well_winch|t_spice_stall|pen_adobe)/,
  /* a tower or a fort of the army, a post on a pass or a hill */
  tower(k,lv,s){return k==='fort'?(lv>1?'wt_citadel':'palisade_fort'):lv<2?'wt_wood':lv>2?'wt_stone':this.coast(s.x,s.y)?'wt_coast':'wt_guard'},
  post(s,lv){return lv<2?'wt_wood':lv===2?(s.k==='mouth'||this.coast(s.x,s.y)?'wt_coast':'wt_guard'):s.k==='hill'?'wt_stone':'wt_heavy'},
  /* ---------- an older world: what stands gets the look of its land ---------- */
  redress(){let n=0;const sand=new Map(),of=t=>{if(!sand.has(t.id))sand.set(t.id,this.town(t));return sand.get(t.id)};
    for(const b of Settle.list){const t=Folk.tribes.get(b.tribe),dry=t?of(t):this.sand(b.x,b.y);if(dry)continue;const was=b.skin;
      if(was&&this.DESERT.test(was)||b.kind==='gold_mine'||b.kind==='watchtower_prim'){b.skin=null;let k=null;try{k=t?Skins.pick(b):null}catch(e){}if(k)b.skin=k;else delete b.skin}
      const d=!b.skin&&SHRINE_BACK[b.kind];if(d&&CIV_SPRITES[d])b.skin=d;if(b.skin!==was)n++}
    for(const t of Folk.tribes.values())for(const f of[t.fort,t.fort&&t.fort.prev])if(f&&f.style==='sandstone'&&!of(t)){f.style='stone';n++;for(const L of[f.segs,f.oldSegs])for(const s of L||[]){if(typeof s.kind==='string')s.kind=s.kind.replace('wall_bs_','wall_bg_').replace('wall_sand_','wall_stone_');if(s.set==='bsand')s.set='bstone';else if(s.set==='sand')s.set='stone'}t.fortItems=null;if(Fort.items)Fort.items(t)}
    for(const s of Strategic.list){const o=s.post;if(!o)continue;const k=s.made?(this.sand(s.x,s.y)?INFRA_WORKS[s.k][o.lv].dry:this.tower(s.k,o.lv,s)):Strategic.art(s,o.lv);if(k&&k!==o.kind&&CIV_SPRITES[k]){o.kind=k;n++}}
    return n},
};
/* the shrines of the desert gods, and what the same god has elsewhere */
const SHRINE_BACK={};for(const d in DESERT_SHRINE)if(DOMAINS[d]&&DOMAINS[d].shrine&&!SHRINE_BACK[DESERT_SHRINE[d]])SHRINE_BACK[DESERT_SHRINE[d]]=DOMAINS[d].shrine;
/* ---------- the one answer, everywhere ---------- */
Wonders.desert=t=>Looks.town(t);Fort.dry=t=>Looks.town(t);Strategic.dry=s=>Looks.sand(s.x,s.y);
{const L=WarCamp.layout;WarCamp.layout=function(c){const D=this.desert;this.desert=(x,y)=>Looks.sand(x,y);try{return L.apply(this,arguments)}finally{this.desert=D}};
 const A=Strategic.art;Strategic.art=function(s,lv){return s.k==='oasis'||this.dry(s)?A.apply(this,arguments):Looks.post(s,lv)};
 const B=Infra.begin;Infra.begin=function(t,k,lv,x,y){const s=B.apply(this,arguments);if(s&&s.post&&!Looks.sand(x,y))s.post.kind=Looks.tower(k,lv,s);return s};
 const P=Skins.pick;Skins.pick=function(b){const t=Folk.tribes.get(b.tribe),k=b.kind;if(t&&!this.desert(t)){if(k==='watchtower_prim')return(t.era||1)>=4?'wt_guard':'wt_wood';if(k==='trading_post')return'merchant_house';if(k==='bazaar')return'arcade_house';if(k==='gold_mine')return'gold_mine'}
   const r=P.apply(this,arguments);return r&&/_desert$/.test(r)&&!Looks.sand(b.x,b.y)?r.replace(/_desert$/,''):r};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);try{this.dressed=Looks.redress()}catch(e){console.error('looks: '+(e.stack||e))}return r}}
for(const w of INFRA_WORKS.tower)if(w)w.art=w===INFRA_WORKS.tower[1]?'wt_wood':'wt_guard';INFRA_WORKS.fort[2].art='wt_citadel';
INFRA_WORKS.tower.push({name:'great watchtower',era:4,tech:'masonry',cost:{stone:24,wood:8},work:220,men:3,bread:10,foot:2.6,art:'wt_stone',dry:'g_defense_tower'});
/* ---------- drawing: size, fires, flags ---------- */
{const Z=BuildArt.size;BuildArt.size=function(b,pc){const r=Z.apply(this,arguments),D=CIV_SPRITES[Skins.of(b)];return D&&D.fs?[r[0]*D.fs,r[1]*D.fs]:r};
 const D0=BuildArt.draw;BuildArt.draw=function(g,b,pc){D0.apply(this,arguments);const k=b.skin||b.kind,L=TOWER_LIVE[k];if(!L||!(b.done||b.item&&b.prog>=1)||b.abandoned)return;TowerLive.draw(g,b,pc,k,L)};
 for(const k of TOWER_ART){const f=TOWER_LIVE[k].fire;InfraArt.TOP[k]=f.length?1-f.reduce((a,q)=>a+q[1],0)/f.length:.86}
 const F=InfraArt.dress;InfraArt.dress=function(){F.apply(this,arguments);TowerLive.see()}}
const TowerLive={
  lit:new WeakSet(),big:new WeakSet(),at:0,
  /* where somebody keeps watch tonight, and where the alarm burns */
  see(){if(vt<this.at)return;this.at=vt+1;this.lit=new WeakSet();this.big=new WeakSet();for(const s of Strategic.list){const o=s.post;if(!o||!TOWER_LIVE[o.kind])continue;if(s.made?Infra.manned(s):s.by&&!o.empty)this.lit.add(o);if(s.beacon>W.time)this.big.add(o)}},
  draw(g,b,pc,k,L){const[w,h]=BuildArt.size(b,pc),D=CIV_SPRITES[k],x=b.sx-w*D.ax,y=b.sy-h*D.ay,m=b.mir&&!b.item||b.flip,px=u=>x+w*(m?1-u:u),t=Folk.tribes.get(b.item?b.t:b.tribe);if(h<24)return;
    for(const[u,v,s]of L.flag)this.flag(g,px(u),y+h*v,h*s,t?t.color:'#9a8f7c',b.x*3+b.y+u*9);
    if(this.big.has(b)||!L.fire.length)return;const dark=Math.max(Light.dark||0,Flame.dim());if(dark<.22||b.item&&!this.lit.has(b))return;if(!Flame.on()){Flame.warm();return}Flame.l=Flame.lean()*.6;let i=0;const al=Math.min(1,(dark-.22)*4);
    for(const[u,v,s]of L.fire){const X=px(u),Y=y+h*v,z=h*s,R=z*2.6;g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=.34*al*(.92+.08*Math.sin(vt*11+i));g.drawImage(Light.glowSprite('#ff9a40'),X-R,Y-z*.4-R,R*2,R*2);g.restore();Flame.put(g,'tall',X,Y,z,Math.round(b.x*7+b.y*13)+i++*5+1,al);this.G.push([X,Y-z*.4,z*7,al])}},
  G:[],
  /* a pennant that runs out from its pole and beats in the wind: it hangs in a calm, stands out in a storm */
  flag(g,X,Y,l,col,id){const w=FX.wind(),v=Math.min(1,.35+Math.hypot(w[0],w[1])*.7),n=l>26?9:6,H=l*.36,P=[],d=(w[0]-w[1])<-.15?-1:1;for(let i=0;i<=n;i++){const u=i/n;P.push([X+d*l*u*(.72+.28*v),Y+l*.07+u*u*l*.34*(1-v)+Math.sin(vt*(3.4+v*3)-u*6.2+id)*l*.075*u,H*(1-.42*u)])}
    g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.moveTo(P[0][0],P[0][1]);for(const p of P)g.lineTo(p[0],p[1]);const e=P[n],q=P[n-2]||P[0];g.lineTo(q[0],q[1]+q[2]*.5);g.lineTo(e[0],e[1]+e[2]);for(let i=n;i>=0;i--)g.lineTo(P[i][0],P[i][1]+P[i][2]);g.closePath();g.fillStyle=col;g.fill();
    g.clip();for(let i=1;i<=n;i++){const s=Math.sin(vt*(3.4+v*3)-(i-.5)/n*6.2+id+1.1);g.fillStyle=s>0?'rgba(255,255,255,'+(.2*s).toFixed(2)+')':'rgba(0,0,0,'+(-.3*s).toFixed(2)+')';const a=P[i-1][0],b=P[i][0];g.fillRect(Math.min(a,b)-.3,Math.min(P[i-1][1],P[i][1])-1,Math.abs(b-a)+.6,H+l*.2)}g.restore();g.save();g.setTransform(1,0,0,1,0,0);g.strokeStyle='rgba(24,16,10,.8)';g.lineWidth=Math.max(.7,l*.035);g.lineJoin='round';g.beginPath();g.moveTo(P[0][0],P[0][1]);for(const p of P)g.lineTo(p[0],p[1]);g.lineTo(q[0],q[1]+q[2]*.5);g.lineTo(e[0],e[1]+e[2]);for(let i=n;i>=0;i--)g.lineTo(P[i][0],P[i][1]+P[i][2]);g.closePath();g.stroke();g.restore()},
  /* their light in the night */
  glows(){for(const[x,y,R,al]of this.G){const a=ctx.globalAlpha;ctx.globalAlpha=a*al*.8;ctx.drawImage(Light.glowSprite('#ff9040'),x-R,y-R,R*2,R*2);ctx.globalAlpha=a}this.G.length=0},
};
{const G=InfraArt.glows;InfraArt.glows=function(pc){G.apply(this,arguments);TowerLive.glows()};const F=InfraArt.fires;InfraArt.fires=function(){if(!(Light.dark>.02))TowerLive.G.length=0;
   /* the alarm of the new towers burns in their own fire baskets */
   const pc=W.K*cam.z*dpr,H=[];if(pc>=3)for(const s of Strategic.list){const o=s.post;if(s.made&&s.beacon>W.time&&o&&o.prog>=1&&TOWER_LIVE[o.kind]&&TOWER_LIVE[o.kind].fire.length){H.push([s,s.beacon]);s.beacon=0;const[w,h]=BuildArt.size(o,pc),D=CIV_SPRITES[o.kind],X=Iso.sx(o.x,o.y)-w*D.ax,Y=Iso.sy(o.x,o.y)-h*D.ay;if(X<-w-200||X>cv.width+200||Y<-h-200||Y>cv.height+200)continue;let i=0;for(const[u,v,z]of TOWER_LIVE[o.kind].fire)Flame.hearth(ctx,X+w*u,Y+h*v,Math.max(5,h*z*1.75),s.id*3+1+i++*4,1)}}
   try{return F.apply(this,arguments)}finally{for(const[s,b]of H)s.beacon=b}}}
