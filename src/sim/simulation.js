/* ---- src/sim/simulation.js ---- */
'use strict';
/* ===== Simulation: fixed-step world tick (seasons, ecosystems) and the per-frame loop. ===== */
let dr=null;
/* a cell's biome changed: its terrain is re-painted later, in batches - cells gathered per 16x16 block, each block's
   changed box baked and sent once (scattered changes over the whole map used to merge into one map-wide rectangle) */
const pend=new Map();
function mark(i){const N=W.N,x=i%N,y=i/N|0,k=(y>>4)*4096+(x>>4),r=pend.get(k);if(r){if(x<r[0])r[0]=x;if(y<r[1])r[1]=y;if(x>r[2])r[2]=x;if(y>r[3])r[3]=y}else pend.set(k,[x,y,x,y]);dr=1}
/* blocks out of view are kept back and painted when the view comes to them (a few per frame, see flushLater): on fast
   forward the seasons move the snow line over the whole map, and only what is on screen needs painting now */
const later=new Map();
DV.on('worldBuilt',()=>{pend.clear();later.clear();dr=null});
const inView=r=>{const R=typeof Ground!=='undefined'&&Ground.R;return!R||!(r[2]<R.x0-2||r[0]>R.x1+2||r[3]<R.y0-2||r[1]>R.y1+2)};
/* what is in view is painted now, within a few milliseconds; the rest waits for flushLater (fast forward over the whole map
   moves the snow line everywhere at once, and painting it all in one frame was a stall) */
function flushMarks(){const t0=performance.now();for(const[k,r]of pend){if(!inView(r)||performance.now()-t0>8){const o=later.get(k);if(o){o[0]=Math.min(o[0],r[0]);o[1]=Math.min(o[1],r[1]);o[2]=Math.max(o[2],r[2]);o[3]=Math.max(o[3],r[3])}else later.set(k,r);continue}
   later.delete(k);bake(r[0]-1,r[1]-1,r[2]+1,r[3]+1);upload(r[0]-1,r[1]-1,r[2]+1,r[3]+1)}pend.clear();dr=null}
function flushLater(){if(!later.size)return;const t0=performance.now();for(const[k,r]of later){if(performance.now()-t0>3)break;if(!inView(r))continue;later.delete(k);bake(r[0]-1,r[1]-1,r[2]+1,r[3]+1);upload(r[0]-1,r[1]-1,r[2]+1,r[3]+1)}}
function tick(){const{N,Bi,M}=W;
 if(laws.seas){const so=Math.round(Math.sin((W.time/YEAR)%1*6.2832)*SEASON_AMP+Cosmos.dT*100)/100;if(so!==W.so){W.so=so;for(let i=0;i<N*N;i++){const b=bio(i);if(b!==Bi[i]){Bi[i]=b;mark(i)}}}}
 if(laws.eco)for(let k=0,c=N*N/960|0;k<c;k++){   /* forest and grass trade ground slowly: each change re-paints terrain and regrows trees */const i=Math.random()*N*N|0,b=Bi[i];if(b<2||b>4)continue;
  const j=cl(i+[1,-1,N,-N][Math.random()*4|0],0,N*N-1),bj=Bi[j],q=Math.random();
  if(b===2&&bj===3&&q<.2)M[i]=Math.max(M[i],.62);else if(b===2&&bj===4&&q<.04)M[i]=Math.min(M[i],.28);else if(b===3&&q<.01)M[i]=.45;
  const nb=bio(i);if(nb!==b){Bi[i]=nb;mark(i);Veg.queue(i)}}   // biome flipped by the ecosystem: regrow trees there
 DV.emit('tick');}
/* The years run by without being drawn: for a world that is to begin with a history behind it, for "skip ahead", and for
   the tests. The same simulation in coarser steps: everybody is worked like one far out of sight. */
const Warp={on:0,stop:0,SD:.9,
  async run(years,tell){if(this.on||!W)return 0;const old=speed;this.on=1;this.stop=0;speed=50;const end=W.time+years*YEAR,t0=W.time;let mark=performance.now();
    try{while(W.time<end&&!this.stop){W.time+=this.SD;DV.emit('simStep',this.SD);tick();if(performance.now()-mark>90){this.full=1;if(tell)tell((W.time-t0)/(end-t0));await new Promise(r=>setTimeout(r,0));mark=performance.now()}}}
    finally{this.on=0;speed=old;if(this.full){for(const[k,r]of pend)if(inView(r)&&!later.has(k)){pend.delete(k);bake(r[0]-1,r[1]-1,r[2]+1,r[3]+1);upload(r[0]-1,r[1]-1,r[2]+1,r[3]+1)}dr=pend.size?1:null;this.full=0;if(typeof Trails!=='undefined')Trails.full=1}   /* what changed in view is painted now, the rest when the view comes to it (flushLater), not the whole map at once */}
    return(W.time-t0)/YEAR}};
let last=0,acc=0,lastUp=0,hs='';
function frame(now){requestAnimationFrame(frame);const rd=Math.max(0,now-last),dt=Math.min(.1,rd/1e3||0);last=now;if(!W||Warp.on)return;if(typeof Perf!=='undefined'&&!(typeof Cinema!=='undefined'&&Cinema.on))Perf.tick(rd);
 {const n=performance.now()/1000;rt+=Math.min(.4,Math.max(0,n-(DV.rt0||n)));DV.rt0=n}vt+=dt*(speed?1:.2);const sd=dt*speed;W.time+=sd;DV.moving=1;try{DV.emit('simStep',sd);acc+=sd;for(let n=0;acc>.25&&n<4;n++){acc-=.25;tick()}}finally{DV.moving=0}if(acc>.25)acc=0;
 const e=1-Math.exp(-dt*10);cam.x+=(cam.tx-cam.x)*e;cam.y+=(cam.ty-cam.y)*e;cam.z+=(cam.tz-cam.z)*e;if(typeof Relief!=='undefined'){const lt=Relief.on?Relief.lift(cam.x/W.K,cam.y/W.K):0;cam.l=(cam.l||0)+(lt-(cam.l||0))*e*.6}   /* the camera rides over the relief */
 if(dr&&now-lastUp>(speed>3?400:250)){flushMarks();lastUp=now}else if(later.size&&now-lastUp>100)flushLater()
 Season.update();Light.update();Veg.flush(24);DV.emit('frame',dt);
 /* behind the almanac or a full page of the menu the picture needs few frames: the time goes to the simulation */
 if(!(typeof Almanac!=='undefined'&&(Almanac.d&&!Almanac.d.hidden||typeof BookUI!=='undefined'&&BookUI.on||Menu.on&&Menu.page!=='home'))||(frame.n=(frame.n|0)+1)%5===0)if(typeof Cinema!=='undefined'&&Cinema.on)Cinema.picture();else draw();pump();const t=W.time,h=((t%DAY)/DAY*24+6)%24,s=['Spring','Summer','Autumn','Winter'][Math.floor(((t/YEAR%1+.125)%1)*4)],
 x='Day '+(Math.floor(t/DAY)+1)+', '+String(h|0).padStart(2,'0')+':'+String(h%1*60|0).padStart(2,'0')+', '+s+(Env.G?', '+Env.weatherName(Eco.idx({x:cam.x/W.K,y:cam.y/W.K})):'');if(x!==hs){hs=x;$('#clk').textContent=x}}

;
