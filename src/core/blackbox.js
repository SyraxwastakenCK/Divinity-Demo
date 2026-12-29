/* ---- src/core/blackbox.js ---- */
'use strict';
/* ===== The black box =====
   When a phone closes a page that needs too much, the page is told nothing and can say nothing. So every few seconds one
   line about itself is written down (localStorage divinity.run): what is on the screen, how much is held, what happened
   last. A page that is left in the ordinary way signs off (pagehide), one in the background is marked as resting (a phone
   may close those whenever it likes). A line without either means: this page was cut off. Then the next visit
     - says so in the menu, with the last save to go on from, and what was going on
     - keeps smaller stores (tight 1, 2): fewer sprites and sheets ready in advance, never a poorer picture
   After twenty quiet minutes a step is taken back. */
const BlackBox={
  KEY:'divinity.run',LOG:'divinity.stops',tight:0,last:null,note:'',n:0,t0:0,
  get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},
  put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
  begin(){this.t0=Date.now();const r=this.get(this.KEY);this.tight=r&&+r.tight||0;
    if(r&&r.t&&!r.end&&!r.rest&&this.t0-r.t<6*36e5&&r.up>8){this.last=r;const L=this.get(this.LOG)||[];L.unshift(r);this.put(this.LOG,L.slice(0,6));if(LEAN)this.tight=Math.min(2,this.tight+1)}
    this.limits();this.write({});
    addEventListener('pagehide',()=>this.write({end:1}));addEventListener('pageshow',()=>this.write({}));document.addEventListener('visibilitychange',()=>this.write(document.hidden?{rest:1}:{}));
    addEventListener('error',e=>{if(e.message)this.err=(e.message+' @'+(e.lineno||0)).slice(0,160)});addEventListener('unhandledrejection',e=>{this.err=('' + (e.reason&&e.reason.message||e.reason)).slice(0,160)});
    setInterval(()=>{if(document.hidden)return;this.write({});if(this.tight&&Date.now()-this.t0>12e5){this.t0=Date.now();this.tight--;this.limits()}},2500)},
  limits(){if(!LEAN)return;const k=[1,.7,.5][this.tight];Lean.max=Math.round(80*k);Lean.TOPS=Math.round(90*k);if(typeof Sheets!=='undefined')Sheets.TOP=Math.round(2.2e7*k)},
  line(){const o={t:Date.now(),up:Math.round((Date.now()-this.t0)/1e3),tight:this.tight,lean:LEAN?1:0,n:++this.n};
    try{o.cv=cv.width+'x'+cv.height;o.z=+cam.z.toFixed(1);o.what=typeof Cinema!=='undefined'&&Cinema.on?'opening':Menu.on?'menu '+(Menu.page||''):typeof BookUI!=='undefined'&&BookUI.on?'holy book':Almanac.d&&!Almanac.d.hidden?'almanac':Saga.cur?'told: '+Saga.cur.k:'play';o.speed=speed;
      o.mb={sprites:Math.round(Lean.mb),full:Math.round(Lean.tmb||0),sheets:Math.round((Sheets.px||0)*4/1e6)};if(typeof performance.memory!=='undefined')o.mb.js=Math.round(performance.memory.usedJSHeapSize/1e6);
      if(W&&Folk.list){o.year=Folk.year();o.people=Folk.list.length;o.size=W.N;const e=Chronicle.list&&Chronicle.list[Chronicle.list.length-1];if(e)o.event=String(e.text).slice(0,90)}if(SaveGame.busy)o.saving=1;const D=window.dvLoad||{};o.files=(Lean.done||0)+(Lean.why?' '+Lean.why:'')+(D.no?' '+D.why:'');if(this.err)o.err=this.err;if(this.gl)o.gl=this.gl}catch(e){}
    return o},
  write(x){this.put(this.KEY,Object.assign(this.line(),x))},
  /* the graphics part of the browser was closed and opened again: every picture kept in it may be gone. All of them are made anew */
  renew(why){this.gl=(this.gl||0)+1;try{for(const e of Lean.L){Lean.mb-=e.m;if(e.v&&e.v.shut)e.v.shut();e.v=null;e.m=0}Lean.L.clear();for(const q in Sheets.S)if(q[0]!=='~')Sheets.drop(q);else delete Sheets.S[q];
      if(W&&W.veg&&W.veg.chunks){for(const c of W.veg.chunks){c.bakes={};c.shade=null}Trees.px=0;Trees.shades=[]}for(const t of Folk.tribes?Folk.tribes.values():[]){t.netPic=undefined}for(const c of cache.values())c.cv.width=0;cache.clear();cpx=0;Ground.redo()}catch(e){console.warn('renew',e)}},
  /* for the menu */
  words(){const r=this.last;if(!r)return'';const m=Math.max(1,Math.round(r.up/60));return'Last time the browser closed the game by itself after '+m+' minute'+(m>1?'s':'')+(r.year?', in the year '+r.year:'')+'. '+(LEAN?'It now keeps less in memory. ':'')+'Your world is safe up to its last save.'},
  report(){return JSON.stringify({now:this.line(),stops:this.get(this.LOG)||[],ua:navigator.userAgent})},
};
