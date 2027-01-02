/* ---- src/ui/saga_view.js ---- */
'use strict';
/* ===== The view goes to what is told =====
   When the narrator speaks of something that happens at a place, the view flies there, the picture grows narrower, the
   panels step back, and the player watches while the words are spoken; then it flies home. A small film, not a stop: the
   world goes on (at its own pace, no faster than 1x while one looks).
     begin(e,d)  e: what Saga says (x,y | on(): where it is now, from(): where the look begins, fin(): is it over), d: seconds of words
     at the place the look is never quite still: slowly nearer (or farther, where something large shall be seen), and with
     whoever walks, rides or sails there
     told()      the words are over: it stays a moment, with a battle until it is decided (not for ever), and goes home
   It belongs to the player: whoever moves the view, or takes another speed, has it at once, and a button that leads home.
   It does not come while somebody paints, follows a creature, walks as one of them, reads a window, or has stopped the time.
   Settings > Sound: The view goes to what is told. With "Less motion" there is no flight but a short dark and a still picture. */
/* cells across the picture, and how it moves: in, out */
const WATCH_VIEW={
  person:{w:19,m:'in',k:'slaver_first slaver taken sold_first sold no_sale for_bread bought_back chain_opened chain_revolt runaway hounds slaver_dead came_home caravan royal_guard king_dead crown_passes royal_wedding hero captain_fell murder maneater familiar chosen prophet nobles raid outlaws philosophy dogs vampire werewolf farming wolf_haunts'},
  building:{w:27,m:'out',k:'palace palace_grand palace_gold palace_begun palace_begun_e shipyard naval_yard lighthouse wonder fort tower tower_falls holy siege_engine breach keel'},
  ship:{w:25,m:'in',k:'boat_first voyage_first voyage_home warship wreck pirates ship land kraken blockade landing colony whale'},
  battle:{w:27,m:'in',k:'battle_great battle_won storm_wall sea_battle sea_won march war_camp town_rises uprising hunt'},
  town:{w:40,m:'out',k:'siege town_falls siege_lifted starved_out town_free rising_crushed great_war annexed city civil_war burning town village fall library_lost plague famine'},
  wide:{w:58,m:'out',k:'eruption impact tsunami flood drought storm wildfire winter locusts quake land_dies age_ice age_ash'},
};
const WATCH_OF={};for(const g in WATCH_VIEW)for(const k of WATCH_VIEW[g].k.split(' '))WATCH_OF[k]=g;
const SagaView={
  on:null,home:null,since:1e9,len:0,idle:9,d:null,off:0,
  /* where it is now */
  at(e){if(!e||!W)return null;let p=null;if(e.on)try{p=e.on()}catch(x){}if(p&&p.x!=null&&isFinite(p.x)){e.lx=p.x;e.ly=p.y;return[p.x,p.y]}if(e.lx!=null)return[e.lx,e.ly];return e.x!=null&&isFinite(e.x)&&isFinite(e.y)?[e.x,e.y]:null},
  /* somebody is busy with something else */
  busy(){return P.size>0||typeof BookUI!=='undefined'&&BookUI.on||speed===0||typeof Warp!=='undefined'&&Warp.on||typeof Avatar!=='undefined'&&Avatar.id||Eco.follow||Folk.follow||typeof Sea!=='undefined'&&Sea.fol||typeof Almanac!=='undefined'&&Almanac.d&&!Almanac.d.hidden||!$('#help').hidden||$('#ask')&&!$('#ask').hidden||typeof Menu!=='undefined'&&Menu.on||typeof Cinema!=='undefined'&&Cinema.on||document.body.classList.contains('pan')||/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')&&document.activeElement.type!=='checkbox'},
  wants(e){const v=Settings.v.watch;if(this.off||v==='none'||v==='great'&&e.p<5)return false;if(this.on)return true;/* the longer the last look was, the longer the world is the player's own before the next */const r={5:[14,1.4],4:[45,3],3:[90,4]}[e.p]||[120,5];return this.since>=Math.max(r[0],r[1]*this.len)&&!!this.at(e)&&!this.busy()},
  /* the hand is still on the map: wait a little for it, not for ever */
  wait(e,dt){if(this.idle>1.6||!this.wants(e)){this.wt=0;return false}this.wt=(this.wt||0)+dt;if(this.wt>6){this.wt=0;return false}return true},
  /* cells across the picture -> how near the view must be */
  zoom(w){return cl(Math.sqrt(vw*vh)/w/W.K,Math.min(vw,vh)/W.S*.5,20)},
  /* something is about to happen that is worth seeing: time runs at 1x until the view is there (or for a few seconds, if it does not come) */
  slow(){if(this.sp==null){this.sp=speed;if(speed>1){speed=1;spd()}this.sp1=speed}this.slowT=9;return true},
  begin(e,d,force){if(!force&&(!this.wants(e)||this.idle<1.2))return false;const p=this.at(e);if(!p)return false;this.make();
    const V=WATCH_VIEW[WATCH_OF[e.k]]||{w:36,m:'in'},small=Math.sqrt(vw*vh)<760?.86:1;
    if(!this.home){this.home={x:cam.tx,y:cam.ty,z:cam.tz};if(this.sp==null)this.slow()}this.slowT=0;
    let f=null;if(e.from)try{f=e.from()}catch(x){}if(f&&(f.x==null||Math.hypot(f.x-p[0],f.y-p[1])>26||Math.hypot(f.x-p[0],f.y-p[1])<1.5))f=null;
    const z=this.zoom(V.w*small),a=f?[p[0]+(f.x-p[0])*.75,p[1]+(f.y-p[1])*.75]:p,o={e,V,z,z0:V.m==='out'?z*1.32:z*.84,z1:V.m==='out'?z*.9:z*1.12,t:0,d:Math.max(4,d||6),told:force?0:null,hold:0,off:[a[0]-p[0],a[1]-p[1]],p:p.slice(),free:0,force:!!force};
    const X=a[0]*W.K,Y=a[1]*W.K,dist=Math.hypot(X-cam.tx,Y-cam.ty)/W.K;
    o.fly=this.flight(X,Y,o.z0);if(Settings.v.calm||typeof Settings.v.calm==='undefined'){o.fly.T=.01;o.z0=o.z1=z;o.off=[0,0];o.fly.z1=z;if(dist>6)this.dark()}
    this.on=o;document.body.classList.add('watching');this.d.classList.add('on');this.chip(0);this.lx=cam.tx;this.ly=cam.ty;this.lz=cam.tz;return true},
  /* a way through the air: what lies far is seen from higher up */
  flight(x,y,z){const d=Math.hypot(x-cam.tx,y-cam.ty)/W.K,z0=cam.tz,see=this.zoom(Math.max(8,d*1.15)),lo=Math.min(z0,z),h=see<lo?Math.min(1.9,Math.log(lo/see)):0;return{x0:cam.tx,y0:cam.ty,z0,x1:x,y1:y,z1:z,h,t:0,T:cl(.9+Math.log2(1+d/9)*.55+Math.abs(Math.log(z/z0))*.22,.9,4.2)}},
  step(F,dt,mv){F.t+=dt;const s=cl(F.t/F.T),q=s*s*s*(s*(s*6-15)+10),g=s*s*(3-2*s);if(mv){F.x1=mv[0];F.y1=mv[1]}cam.tx=F.x0+(F.x1-F.x0)*q;cam.ty=F.y0+(F.y1-F.y0)*q;cam.tz=Math.exp(Math.log(F.z0)+(Math.log(F.z1)-Math.log(F.z0))*g-F.h*Math.pow(Math.sin(Math.PI*s),1.3));return s>=1},
  told(){if(this.on)this.on.told=this.on.t},
  over(){const o=this.on,e=o.e,since=o.t-o.told;if(since<2)return false;if(e.fin){let f=true;try{f=e.fin()}catch(x){}if(!f){/* the hosts still walk towards each other: they are waited for, and time may run a little faster meanwhile */let w=false;try{w=e.wait&&e.wait()}catch(x){}if(w){o.w=since;if(this.sp>1&&speed===this.sp1&&speed<3){speed=this.sp1=Math.min(3,this.sp);spd()}return since>45}if(o.w!=null&&speed===this.sp1&&speed>1){speed=this.sp1=1;spd()}return since-(o.w||0)>18}o.hold=o.hold||since;return since-o.hold>2.2}return since>2.4},
  frame(dt){this.since+=dt;this.idle+=dt;const B=this.back;if(this.slowT>0&&(this.slowT-=dt)<=0&&!this.on&&!B)this.pace();
    if(!this.on&&!B)return;if(typeof Menu!=='undefined'&&Menu.on||typeof Warp!=='undefined'&&Warp.on||!W){this.stop();return}
    /* somebody else moved the view: it is theirs */
    if(Math.abs(cam.tx-this.lx)+Math.abs(cam.ty-this.ly)>.02||Math.abs(cam.tz-this.lz)>1e-6){this.let_();return}
    if(B){if(this.step(B,dt)){this.back=null;this.home=null;this.end()}}
    else{const o=this.on,e=o.e;o.t+=dt;const p=this.at(e)||o.p,k=1-Math.exp(-dt*(o.fly?3:1.7));/* it goes with them, softly */if(Math.hypot(p[0]-o.p[0],p[1]-o.p[1])>30){this.go();return}o.p[0]+=(p[0]-o.p[0])*k;o.p[1]+=(p[1]-o.p[1])*k;
      if(o.fly){if(this.step(o.fly,dt,[(o.p[0]+o.off[0])*W.K,(o.p[1]+o.off[1])*W.K])){o.fly=null;o.s=0}}
      else{o.s+=dt;const s=cl(o.s/Math.max(5,o.d+2)),u=s*s*(3-2*s),c=1-cl(o.s/Math.max(4,o.d*.75)),v=c*c*(3-2*c),calm=Settings.v.calm;cam.tx=cl((o.p[0]+o.off[0]*v+(calm?0:Math.sin(o.s*.21)*.35))*W.K,0,W.S);cam.ty=cl((o.p[1]+o.off[1]*v-(calm?0:Math.sin(o.s*.17)*.3))*W.K,0,W.S);cam.tz=Math.exp(Math.log(o.z0)+(Math.log(o.z1)-Math.log(o.z0))*u)}
      if(o.told==null&&o.t>o.d+20)o.told=o.t;/* never without an end */
      if(o.told!=null&&!(o.force&&o.t<o.d)&&this.over()&&!o.fly)this.go()}
    this.lx=cam.tx;this.ly=cam.ty;this.lz=cam.tz},
  /* home again */
  go(){const h=this.home;if(this.on)this.len=this.on.t;this.on=null;if(!h){this.end();return}if(Settings.v.calm){if(Math.hypot(h.x-cam.tx,h.y-cam.ty)/W.K>6)this.dark();cam.tx=cam.x=h.x;cam.ty=cam.y=h.y;cam.tz=cam.z=h.z;this.home=null;this.back=null;this.end();return}
    this.back=this.flight(h.x,h.y,h.z);this.lx=cam.tx;this.ly=cam.ty;this.lz=cam.tz;this.bare()},
  bare(){document.body.classList.remove('watching');if(this.d)this.d.classList.remove('on')},
  pace(){if(this.sp!=null&&this.sp>1){if(speed===this.sp1){speed=this.sp;spd()}else if(!speed&&typeof Now!=='undefined'&&Now.last===this.sp1)Now.last=this.sp/* paused meanwhile: play goes on as fast as before the look */}this.sp=null},
  end(){if(this.on||this.back)this.len=this.on?this.on.t:this.len;this.bare();this.pace();this.since=0;this.on=this.back=null},
  /* the player has the view: it stays where it is, and for a while there is a way back */
  let_(){const h=this.home,away=h&&Math.hypot(h.x-cam.tx,h.y-cam.ty)/W.K>8;this.end();this.home=null;if(away){this.ret=h;this.chip(1)}},
  stop(){this.slowT=0;this.end();this.home=null;this.chip(0)},
  dark(){this.make();const v=this.d.querySelector('.wv');v.classList.remove('on');void v.offsetWidth;v.classList.add('on')},
  chip(on){this.make();clearTimeout(this.ct);this.b.hidden=!on;if(on)this.ct=setTimeout(()=>{this.b.hidden=true;this.ret=null},12000);else this.ret=null},
  make(){if(this.d)return;const d=this.d=el('div');d.id='watch';d.innerHTML='<i class="wt"></i><i class="wb"></i><i class="wv"></i>';const r=el('div','wbt'),a=el('button','','Stay here'),b=el('button','','Go back');a.onclick=()=>this.let_();b.onclick=()=>{if(this.on)this.go()};r.append(a,b);d.append(r);document.body.append(d);
    const c=this.b=el('button','','Back to where you were');c.id='wback';c.hidden=true;c.onclick=()=>{const h=this.ret;this.chip(0);if(!h||!W)return;this.home=h;this.sp=null;this.go()};document.body.append(c)},
};
for(const t of['pointerdown','pointermove','wheel'])cv.addEventListener(t,e=>{if(t!=='pointermove'||e.buttons||e.pointerType!=='mouse')SagaView.idle=0},{passive:true,capture:true});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(SagaView.on&&e.key==='Escape'){e.stopImmediatePropagation();SagaView.go();return}if(/^(Arrow|\+|-|=)/.test(e.key))SagaView.idle=0},true);
DV.on('worldReset',()=>{SagaView.stop();SagaView.since=1e9;SagaView.len=0});
DV.on('settings',k=>{if(k==='watch'&&Settings.v.watch==='none'&&SagaView.on)SagaView.go()});
DV.on('frame',dt=>SagaView.frame(dt));
{const s=el('style');s.textContent=`
#watch{position:fixed;inset:0;z-index:6;pointer-events:none}#watch .wt,#watch .wb{position:absolute;left:0;right:0;height:max(7vh,env(safe-area-inset-top));background:#050406;transition:transform 1s cubic-bezier(.3,0,.2,1)}#watch .wt{top:0;transform:translateY(-101%)}#watch .wb{bottom:0;transform:translateY(101%)}#watch.on .wt,#watch.on .wb{transform:none}
#watch .wv{position:absolute;inset:0;background:#050406;opacity:0}#watch .wv.on{animation:wvd .9s ease-out}@keyframes wvd{0%{opacity:1}35%{opacity:1}100%{opacity:0}}
#watch .wbt{position:absolute;right:max(14px,env(safe-area-inset-right));top:calc(max(7vh,env(safe-area-inset-top)) + 10px);display:flex;gap:8px;opacity:0;transition:opacity .6s .8s}#watch.on .wbt{opacity:.88;pointer-events:auto}#watch:not(.on) .wbt{transition:none;visibility:hidden}
#watch .wbt button,#wback{font:700 14px/1 var(--fb,Georgia,serif);min-height:40px;padding:0 16px;border-radius:20px;border:1px solid rgba(255,224,150,.55);background:rgba(28,14,6,.72);color:#ffe9b8;cursor:pointer;text-shadow:0 1px 2px #000}#watch .wbt button:hover,#wback:hover{background:rgba(70,36,12,.85)}#watch .wbt button:focus-visible,#wback:focus-visible{outline:3px solid #ffd977;outline-offset:2px}
#wback{position:fixed;left:50%;transform:translateX(-50%);top:calc(74px + env(safe-area-inset-top));z-index:8;background:rgba(28,14,6,.88)}#wback[hidden]{display:none}
body.watching #hud,body.watching #hud2,body.watching #dock,body.watching #mm,body.watching .panel,body.watching #toasts,body.watching #hum,body.watching #ani{opacity:0;pointer-events:none!important;transition:opacity .5s}body.watching #dock *,body.watching #hud *,body.watching #mm *,body.watching .panel *{pointer-events:none!important}
html body.watching #saga{bottom:calc(max(7vh,env(safe-area-inset-bottom)) + 8px);cursor:default}body.calm #watch *{transition:none}`;document.head.append(s)}
