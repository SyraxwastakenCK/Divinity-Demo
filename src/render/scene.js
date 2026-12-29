/* ---- src/render/scene.js ---- */
'use strict';
/* ===== Scene: canvas, camera, water, clouds, day/night, volcano glow, and the draw order of a frame. ===== */
function waves(){const c=el('canvas');c.width=c.height=128;const g=c.getContext('2d');
 for(let i=0;i<46;i++){const x=Math.random()*110,y=Math.random()*128,w=6+Math.random()*16;g.strokeStyle='rgba(255,255,255,'+(.12+Math.random()*.2)+')';g.lineWidth=1+Math.random();g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y-2.5,x+w,y);g.stroke()}return c}
const cv=$('#c'),pat=cv.getContext('2d').createPattern(waves(),'repeat');
const cam={x:0,y:0,z:1,tx:0,ty:0,tz:1};let ctx=cv.getContext('2d');   /* the context being drawn into: the screen, or the flat ground picture during Ground's pass */
let dpr=1,vw=0,vh=0,vt=0,rt=0,speed=1,hov=null,sel=null,tool=null,brush=2,tab='Creation';   /* vt: the time pictures move by (short steps, almost still in a pause). rt: real seconds in which something was drawn; what is kept or let go goes by it, or a slow phone, and a paused one, would never let go of anything */   // tool = active tool object from DV.tabs, or null for inspect
/* ===== One projection for the whole world =====
   The world is seen from one fixed, elevated, orthographic camera: a 2:1 dimetric ("game isometric") projection.
   A ground point (X,Y) in map pixels (cells x K) appears at
       u = (X - Y) * C,   v = (X + Y) * C / 2,        C = 1/sqrt(2)
   so a map cell is a diamond twice as wide as it is tall, with the same area the old square had (zoom feels the same).
   - ground layers (terrain, water, paths, shadows, fields' soil, the cursor) are painted in map space and drawn
     through this matrix: wt();
   - everything that stands (trees, people, animals, buildings, items) is drawn upright, its ground-contact point
     at Iso.S(x,y), and the scene is sorted by ground depth x + y (Iso.depth), never by sprite size;
   - the camera (cam.x, cam.y) is the map point at the centre of the screen; Iso.cell turns a screen point back into a
     map point, Iso.delta a screen drag into a map move, Iso.view gives the map box the screen can see. */
const ISO_C=Math.SQRT1_2;
const Iso={
  C:ISO_C,
  sx(x,y){return(((x-y)*W.K-(cam.x-cam.y))*ISO_C*cam.z+vw/2)*dpr},
  sy(x,y){return((((x+y)*W.K-(cam.x+cam.y))*ISO_C/2-(Relief.lift(x,y)-(cam.l||0))*W.K)*cam.z+vh/2)*dpr},   /* the camera looks at the ground at its own height (cam.l) */   /* lifted by the ground's height (src/render/relief.js) */
  S(x,y){return[this.sx(x,y),this.sy(x,y)]},
  depth(x,y){return x+y},
  /* projected offsets (in cells of screen size) -> map offsets (cells) */
  un(du,dv){const a=du/ISO_C,b=dv*2/ISO_C;return[(a+b)/2,(b-a)/2]},
  flat(px,py){const[dx,dy]=this.un((px-vw/2)/cam.z,(py-vh/2)/cam.z-(cam.l||0)*W.K);return[(cam.x+dx)/W.K,(cam.y+dy)/W.K]},
  /* screen -> map on the relief: walk down the line of sight until it meets the ground */
  cell(px,py){let p=this.flat(px,py);if(!Relief.on||Relief.max<.2)return p;const k=W.K*cam.z;
    for(let d=Relief.max+1;d>=0;d-=.25){const q=this.flat(px,py+d*k);if(Relief.lift(q[0],q[1])>=d-.05)return q}return p},
  delta(dx,dy,z){return this.un(dx/z,dy/z)},
  view(m=0){if(typeof Ground!=='undefined'&&Ground.pass){const R=Ground.R;return{x0:R.x0-m,y0:R.y0-m,x1:R.x1+m,y1:R.y1+m,cx:(R.x0+R.x1)/2,cy:(R.y0+R.y1)/2,hw:(R.x1-R.x0)/2+m,hh:(R.y1-R.y0)/2+m}}   /* painting the ground picture: its whole area */
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const lv=Relief.on?Relief.max*W.K*cam.z:0;   /* high ground below the screen's edge can rise into view */
    for(const[px,py]of[[0,0],[vw,0],[0,vh],[vw,vh],[0,vh+lv],[vw,vh+lv]]){const[x,y]=this.flat(px,py);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
    return{x0:x0-m,y0:y0-m,x1:x1+m,y1:y1+m,cx:(x0+x1)/2,cy:(y0+y1)/2,hw:(x1-x0)/2+m,hh:(y1-y0)/2+m}},
  /* is a map point (with a sprite reaching r device px around it) on screen? */
  on(x,y,r){const X=this.sx(x,y),Y=this.sy(x,y);return X>-r&&Y>-r&&X<cv.width+r&&Y<cv.height+r*2}
};
const wt=()=>{if(Ground.pass){const a=Ground.tp/W.K,b=Ground.tq/W.K,F=Ground.F;ctx.setTransform(a,b,-a,b,-F.p0*Ground.tp,-F.q0*Ground.tq);return}   /* the ground picture: map pixels into its screen-like frame (P=x-y across, Q=x+y down) */
 const k=dpr*cam.z*ISO_C;ctx.setTransform(k,k/2,-k,k/2,dpr*(vw/2-(cam.x-cam.y)*cam.z*ISO_C),dpr*(vh/2-((cam.x+cam.y)*ISO_C/2-(cam.l||0)*W.K)*cam.z))};   /* flat fallback */
/* adaptive resolution: when frames run long (a high-DPI screen on a modest GPU) the picture is drawn at fewer pixels
   and scaled up by the browser; when there is room again it climbs back. The choice is remembered for this machine. */
let RS=1;try{RS=Math.min(1,Math.max(.55,+localStorage.dvRS||1))}catch(e){}
function resize(){const nat=Math.min(devicePixelRatio||1,2);dpr=Math.max(Math.min(1,nat)*.7,nat*RS);vw=innerWidth;vh=innerHeight;cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr)}
const Perf={ema:16.7,acc:0,hi:0,
  tick(ms){if(!(ms>0)||ms>250)return;this.ema+=(ms-this.ema)*.05;this.acc+=ms;if(this.acc<2000)return;this.acc=0;
    if(this.ema>60||document.hidden)return;   /* not really drawing (a background tab, software rendering): leave it */
    if(this.ema>23&&RS>.55){RS=Math.max(.55,+(RS-.15).toFixed(2));this.hi=0;this.apply()}
    else if(this.ema<13.5&&RS<1){if(++this.hi>=2){this.hi=0;RS=Math.min(1,+(RS+.15).toFixed(2));this.apply()}}else this.hi=0},
  apply(){try{localStorage.dvRS=RS}catch(e){}resize()}};
addEventListener('resize',resize);resize();
function wave(sc,vx,vy,al){const S=W.S;ctx.save();ctx.beginPath();ctx.rect(0,0,S,S);ctx.clip();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al;ctx.scale(sc,sc);
 ctx.translate(vt*vx%128,vt*vy%128);ctx.fillStyle=pat;ctx.fillRect(-128,-128,S/sc+256,S/sc+256);ctx.restore()}
/* the map is a diamond; its two front edges are drawn as the side of a slab (sea water over sea bed) so the world
   reads as one solid block seen from the single isometric camera */
function slab(){const N=W.N,pc=W.K*cam.z*dpr,T=Math.max(6,pc*2.4),[lx,ly]=Iso.S(0,N),[bx,by]=Iso.S(N,N),[rx,ry]=Iso.S(N,0);ctx.setTransform(1,0,0,1,0,0);
 for(const[ax,ay,cx,cy,sh]of[[lx,ly,bx,by,.78],[bx,by,rx,ry,1]]){const g=ctx.createLinearGradient(0,Math.min(ay,cy),0,Math.max(ay,cy)+T);
  g.addColorStop(0,'rgba('+Math.round(34*sh)+','+Math.round(92*sh)+','+Math.round(130*sh)+',1)');g.addColorStop(.45,'rgba('+Math.round(20*sh)+','+Math.round(52*sh)+','+Math.round(82*sh)+',1)');g.addColorStop(1,'rgba('+Math.round(46*sh)+','+Math.round(38*sh)+','+Math.round(34*sh)+',1)');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(cx,cy);ctx.lineTo(cx,cy+T);ctx.lineTo(ax,ay+T);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(190,230,255,.35)';ctx.lineWidth=Math.max(1,pc*.04);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(cx,cy);ctx.stroke()}
 wt()}
/* the ground, painted flat in map pixels (Ground lays it on the relief): the terrain, and what lies on it */
function baseLayers(){const{S}=W;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';wt();ctx.drawImage(W.WC,0,0,S,S);land()}
const veiled=()=>typeof Cinema!=='undefined'&&Cinema.veiled;   /* the opening is showing a world still being made (src/ui/cinema.js) */
function overLayers(){if(veiled()){if(W.K*cam.z*dpr>=NEAR_PC&&Cinema.woodsAll())Trees.shadows(W.K*cam.z*dpr);Volcano.ground();return}if(typeof PeopleArt!=='undefined'&&PeopleArt.groundMap)PeopleArt.groundMap();const pc=W.K*cam.z*dpr;
 if(typeof Lens!=='undefined')Lens.draw();   // the quantity the god is looking at (src/ui/lenses.js)
 Trails.draw();   // paths worn by feet (src/render/trails.js)
 if(pc>3)Trails.drawNet(pc,'ground');   // the footpath network and bridge decks
 if(typeof BuildArt!=='undefined'&&BuildArt.fieldsGround)BuildArt.fieldsGround();   // fields, gardens and bedrolls lie on the ground
 if(pc>=NEAR_PC)Trees.shadows(pc);   // tree shadows on the ground
 Volcano.ground();   // the crater's heat (src/render/volcano.js)
 DisasterFX.ground()}   // scorched land, craters, cracks, floods, drought, snow and ash (src/render/disaster_fx.js)
function draw(){const{S,K}=W,z=cam.z,pc=K*z*dpr;
 const layered=Ground.render(baseLayers,overLayers);   // the ground on its relief, on its own layer (src/render/relief.js)
 ctx.setTransform(1,0,0,1,0,0);
 if(layered)ctx.clearRect(0,0,cv.width,cv.height);
 else{ctx.fillStyle='#06121d';ctx.fillRect(0,0,cv.width,cv.height);baseLayers();Water.draw();overLayers();wt();   /* no WebGL: the old flat ground */
  ctx.lineWidth=1.5/z;if(hov){ctx.strokeStyle='rgba(255,236,180,.85)';if(tool){if(!tool.noRing){ctx.beginPath();ctx.arc((hov[0]+.5)*K,(hov[1]+.5)*K,(brush+.5)*K,0,6.283);ctx.stroke()}}else ctx.strokeRect(hov[0]*K,hov[1]*K,K,K)}
  if(sel){ctx.strokeStyle='#e6bb62';ctx.lineWidth=2/z;ctx.strokeRect(sel[0]*K,sel[1]*K,K,K)}}
 slab();   // the map's two front sides: a cut through the sea, like the edge of a diorama
 Trees.draw();   // trees, people, animals, buildings, depth-sorted (src/render/trees.js)
 if(veiled()){if(Cinema.alive)Ambient.draw();Volcano.draw(pc);ctx.setTransform(1,0,0,1,0,0);wt();return}
 Ambient.draw();   // birds, butterflies, leaves, fish (src/render/ambient.js)
 Atmos.draw(pc);   // gusts, mist, glitter, haze (src/render/atmosphere.js)
 if(typeof Lens==='undefined'||!Lens.on)SkyFX.draw();   // cloud shadows, clouds, rain seen from afar (src/render/sky_fx.js)
 Wonders.draw(pc);   // the fallen star (wonders.js)
 Rites.drawFires(pc);   // pyres and festival fires (faith.js)
 FX.draw(pc);   // dust, splashes, drops, camp fire smoke (src/render/fx.js)
 Volcano.draw(pc);   // smoke, steam and ash (src/render/volcano.js)
 ctx.setTransform(1,0,0,1,0,0);DisasterFX.draw(pc);Divine.preview(pc);
 if(layered){   /* light and weather on their own layers: the tint multiplies everything under it, light is added on top */
  const t=Light.tint,lens=typeof Lens!=='undefined'&&!!Lens.on,tc=laws.dn&&!lens?'rgb('+t[0]+','+t[1]+','+t[2]+')':'';if(Ground.tc!==tc){Ground.tc=tc;Ground.tint.style.background=tc;Ground.tint.style.display=tc&&tc!=='rgb(255,255,255)'?'block':'none'}
  /* the glow and weather layers are full-screen canvases: when they have nothing to show (day, clear sky) they are
     cleared once and hidden, so the browser neither clears nor composites them every frame */
  const main=ctx,needG=laws.dn&&Light.dark>.08||Atmos.lit()>.02||W.vol&&W.vol.some(v=>Volcano.st(v)==='active')||FX.G.length>0||!!Wonders.fall||!!Wonders.star||Divine.active.length>0||DisasterFX.hot()||WarCamp.hot()||Folk.tribes&&[...Folk.tribes.values()].some(t=>t.rite&&(t.rite.fire||t.rite.mode==='lanterns'||t.rite.mode==='vigil')),needF=Env.G&&laws.weather&&(Env.wx!=='clear'&&Env.wx!=='cloudy'||WeatherFX.k>.01)||!!Omens.on||Disaster.zones.length>0||WorldEvents.list.length>0&&WorldEvents.live().some(e=>e.type==='meteor_shower'||e.type==='aurora');
  const layer=(c,need,fn)=>{if(!need){if(c.on!==false){c.getContext('2d').clearRect(0,0,c.width,c.height);c.style.display='none';c.on=false}return}
    if(!c.on){c.style.display='';c.on=true}ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);try{fn()}finally{ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx=main}};
  layer(Ground.glow,needG&&!lens,()=>{Light.overlay(true);Ambient.glow();FX.glow(pc);Rites.glow(pc);Wonders.glow(pc);SeaArt.glow(pc);Volcano.glow(pc);DisasterFX.glow(pc);Divine.glow(pc);Atmos.glow()});
  layer(Ground.fx,needF&&!lens,()=>{WeatherFX.draw();Omens.draw()})}
 else{Light.overlay();Ambient.glow();FX.glow(pc);Rites.glow(pc);Wonders.glow(pc);WeatherFX.draw();Omens.draw();Volcano.glow(pc);DisasterFX.glow(pc);Divine.glow(pc)}
 ctx.setTransform(1,0,0,1,0,0);wt()}

;
