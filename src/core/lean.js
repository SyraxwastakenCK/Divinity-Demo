/* ---- src/core/lean.js ---- */
'use strict';
/* ===== A phone's memory =====
   A phone closes a page that holds too much (an iPhone at some 1.5 GB), without a word. There (LEAN) the game keeps less:
     pictures   the asset files are texts of 190 MB; each picture is handed to the browser as a file (blob) and its text let go (everywhere, not only on phones)
     sprites    are made when they are first drawn, never ahead, and let go again when they have not been drawn for a while
     ground, woods   smaller stores of painted chunks (terrain.js, trees.js)
     pictures   an iPhone keeps every picture that was ever drawn unpacked for as long as the page holds it (1 GB after a walk through a village). So the page holds none: a picture is
                opened when it is needed (Pic), its smaller sizes are painted, and it is closed again; the full size is opened anew when somebody comes that close
     opening    the game's picture is not copied to the graphics card; light and cloud are laid over it (cinema_gl.js)
   What is drawn stays the same. localStorage dvLean = 1 / 0 forces it on or off. */
const LEAN=(()=>{try{const f=localStorage.getItem('dvLean');if(f!=null)return f==='1'}catch(e){}try{return matchMedia('(pointer:coarse)').matches||navigator.deviceMemory>0&&navigator.deviceMemory<=4}catch(e){return false}})();
/* a picture that is not open: its file, and how large it is */
class Pic{constructor(b,url){this.blob=b;this.url=url;this.width=b.W;this.height=b.H;this.bm=null;this.t=0;this.go=0;this.bad=0}}
const Lean={
  max:80,mb:0,L:new Set(),freed:0,
  bytes(v){if(!v)return 0;if(v.w0&&v.pic){let s=v.top?v.top.width*v.top.height*4/1e6:0;for(let i=1;i<v.length;i++)s+=this.bytes(v[i]);return s}if(v.getContext||typeof ImageBitmap!=='undefined'&&v instanceof ImageBitmap)return v.width*v.height*4/1e6;if(Array.isArray(v)){let s=0;for(const q of v)s+=this.bytes(q);return s}return 0},
  /* a sprite made at first use, and made anew if it was let go in between */
  hold(o,k,make){const e={v:null,t:0,m:0},A=this;Object.defineProperty(o,k,{configurable:true,enumerable:true,get(){e.t=performance.now();if(e.v===null){A.deep++;let v;try{v=make()}catch(x){if(x!==A.WAIT)throw x;v=null}finally{A.deep--}if(v===null){A.miss++;if(A.deep)throw A.WAIT;return A.none}e.v=v;e.m=A.bytes(e.v);A.mb+=e.m;A.L.add(e);if(A.mb>A.max)A.sweep()}return e.v},set(v){A.L.delete(e);A.mb-=e.m;Object.defineProperty(o,k,{value:v,writable:true,configurable:true,enumerable:true})}})},
  /* on a phone: what has not been seen for half a minute is let go even when there is room for it (its file stays and is opened again when it is needed),
     and before a world is saved, which needs some 150 MB for a moment, everything that is not in sight */
  rest(all){if(!LEAN)return;const now=performance.now(),old=all?4000:3e4,lim=all?0:this.max*.4;for(const e of[...this.L].sort((a,b)=>a.t-b.t)){if(this.mb<=lim||now-e.t<old)break;this.L.delete(e);this.mb-=e.m;this.freed+=e.m;if(e.v&&e.v.shut)e.v.shut();e.v=null;e.m=0}
    if(typeof W==='undefined'||!W)return;if(typeof cache!=='undefined'){const st=all?stamp-2:stamp-600;for(const[k,c]of[...cache])if(c.t<st){cpx-=c.px;cache.delete(k);c.cv.width=c.cv.height=0}}
    if(all&&W.veg&&W.veg.chunks&&typeof Trees!=='undefined')Trees.evict();if(all)this.close()},
  sweep(){const now=performance.now();if(now-(this.at||0)<1000)return;this.at=now;for(const e of[...this.L].sort((a,b)=>a.t-b.t)){if(this.mb<this.max*.7||now-e.t<3500)break;this.L.delete(e);this.mb-=e.m;this.freed+=e.m;if(e.v&&e.v.shut)e.v.shut();e.v=null;e.m=0}},
  /* ---------- pictures that are opened and closed ---------- */
  WAIT:{},deep:0,miss:0,none:null,q:[],run:0,rpx:0,tops:new Set(),
  /* a picture for the loaders: on a phone only its file (Pic), elsewhere the picture itself */
  img(src,msg){const B=LEAN&&!this.nopic&&window.dvPic&&dvPic.B,b=B&&B.get(src);if(b&&b.W&&typeof createImageBitmap==='function')return Promise.resolve(new Pic(b,src));return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error((msg||'Missing image: ')+src));im.src=src})},
  /* opened: something that can be drawn, and must be closed (shut) */
  open(b,im){return new Promise((ok,no)=>{this.q.push([b,ok,no,im]);this.pump()})},
  /* many at a time, but never more than a few megabytes of them (rpx: pixels under way) */
  pump(){while(this.q.length&&(this.run<1||this.run<60&&this.rpx<6e6)){const[b,ok,no,im]=this.q.shift();if(im&&performance.now()-im.t>2500){/* nobody waits for it any more */no(this.WAIT);continue}
    const n=(b.W||512)*(b.H||512);this.run++;this.rpx+=n;createImageBitmap(b).catch(()=>this.slow(b)).then(ok,no).finally(()=>{this.run--;this.rpx-=n;this.pump()})}},
  /* what the first picture of a world asked for is there (or ms have passed) */
  async settle(ms){if(!LEAN)return;const t=performance.now();while((this.q.length||this.run)&&performance.now()-t<ms)await new Promise(r=>setTimeout(r,40))},
  slow(b){return new Promise((ok,no)=>{const u=URL.createObjectURL(b),im=new Image(),end=()=>{URL.revokeObjectURL(u);im.onload=im.onerror=null;im.src=''};im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);end();ok(c)};im.onerror=()=>{end();no(new Error('unreadable picture'))};im.src=u})},
  shut(c){if(!c)return;if(c.kin){for(const k of c.kin)this.shut(k);c.kin=null}if(c.close)c.close();else if(c.getContext)c.width=c.height=0},
  /* what was made of an opened picture (a mirrored one, one in another light) goes with it */
  kin(im,c){if(LEAN&&(im.close||im.kin))(im.kin||(im.kin=[])).push(c),c.kin=[]},
  /* for the few that are kept open from the start */
  async real(im){return im instanceof Pic?this.open(im.blob):im},
  /* the picture now, or WAIT thrown and it is there a moment later */
  src(im){if(!(im instanceof Pic))return im;im.t=performance.now();if(im.bm)return im.bm;if(!im.go&&im.bad<3){im.go=1;this.open(im.blob,im).then(b=>{im.bm=b;im.go=0;im.t=performance.now();this.tidy(im)},e=>{im.go=0;if(e!==this.WAIT)im.bad++})}throw this.WAIT},
  /* opened for nobody (who asked has gone away): closed after a moment */
  tidy(im){setTimeout(()=>{if(im.bm&&performance.now()-im.t>2500){this.shut(im.bm);im.bm=null}else if(im.bm)this.tidy(im)},3000)},
  /* a picture and its smaller sizes, [full, half, quarter…]. f: what is done to it first (a colour). The full size is not kept: v[0] opens it when asked for, and is the half size till then */
  chain(im,f,min){const b=this.src(im),o=im instanceof Pic,A=this,top=f?f(b):b,L=[top];let c=top;while(c.height>=min){const n=document.createElement('canvas');n.width=Math.max(1,c.width>>1);n.height=Math.max(1,c.height>>1);const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);L.push(n);c=n}
    L.w0=top.width;L.h0=top.height;if(!o)return L;L.pic=im;L.f=f||null;const done=()=>{im.bm=null;this.shut(b)};
    if(L.length<2){/* small as it is: kept */if(!f){im.bm=null}else done();return L}
    if(f)this.shut(top);done();L.top=null;L.tt=0;let go=0;
    Object.defineProperty(L,0,{configurable:true,enumerable:true,get(){L.tt=performance.now();if(L.top)return L.top;if(!(A.hard>L.tt))A.miss++;if(!go&&!(A.hard>L.tt)){go=1;A.open(im.blob).then(b=>{go=0;let t=b;if(f){t=f(b);A.shut(b)}L.top=t;A.tops.add(L);A.tmb=(A.tmb||0)+t.width*t.height*4/1e6},()=>{go=0;A.hard=performance.now()+4000})}return L[1]}});
    L.shut=()=>{if(L.top){A.tmb-=L.top.width*L.top.height*4/1e6;A.shut(L.top);L.top=null}A.tops.delete(L)};return L},
  /* a chain in another colour, made of another chain (the dead, the kinds a god has made) */
  again(v,g,min){return v.pic?this.chain(v.pic,b=>{const a=v.f?v.f(b):b,r=g(a);if(a!==b)this.shut(a);return r},min||40):v.map(g)},
  /* is what stands in v[0] really the full size */
  full(v){return !v.pic||!!v.top||v.length<2},
  /* full sizes nobody has looked at for a while are closed; more than TOPS of them: the longest unseen first, and for a moment no new ones */
  TOPS:90,tmb:0,hard:0,
  close(){const now=performance.now();let n=0;const S=[...this.tops].sort((a,b)=>a.tt-b.tt);for(const L of S){if(now-L.tt>4000||this.tmb>this.TOPS&&now-L.tt>700)L.shut();else n++}if(this.tmb>this.TOPS*1.25){for(const L of[...this.tops].slice(0,this.tops.size>>2))L.shut();this.hard=now+2500}return n},

  /* the texts have become files while the page was read (dvPic in shell_head.html). Here one picture is tried: where a page may not show or read such files, all of them become texts again */
  async assets(){const A=window.TREE_ASSETS,P=window.dvPic;if(!A||this.done)return;this.done=1;if(!P)return;try{P()}catch(e){}const B=P.B;if(!B||!B.size)return;
    let first='',m=1e12;for(const k in A){const b=B.get(A[k]);if(b&&/^image/.test(b.type)&&b.size<m){m=b.size;first=A[k]}}if(!first)return;
    const ok=await new Promise(r=>{const im=new Image(),t=setTimeout(()=>{/* slow is not broken (a phone that is busy, or shows another app): to turn everything into texts then cost a phone 800 MB for the whole visit */this.why='late';r(true)},15000);im.onload=()=>{clearTimeout(t);try{const c=document.createElement('canvas');c.width=c.height=2;const g=c.getContext('2d');g.drawImage(im,0,0,2,2);g.getImageData(0,0,1,1);r(im.width>0)}catch(e){this.why=''+e;r(false)}};im.onerror=()=>{clearTimeout(t);this.why='unreadable';r(false)};im.src=first});
    if(ok&&!this.deny){this.blobs=B.size;return}
    P.off=1;for(const k in A){const b=B.get(A[k]);if(!b)continue;const s=await new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});URL.revokeObjectURL(A[k]);A[k]=s}B.clear();this.done=2},
};
{const n=document.createElement('canvas');n.width=n.height=1;Lean.none=[n];Lean.none.wait=1}
/* a picture that was closed a moment too early is passed over (it is there again in the next picture) instead of stopping the whole drawing; who asked is written down */
if(LEAN){const D=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(i,a,b,c,d,e,f,g,h){if(i.width===0){if(!Lean.odd)Lean.odd=0;if(Lean.odd++<5)console.warn('closed picture '+(new Error().stack||'').split('\n').slice(2,6).join(' < '));return}
  switch(arguments.length){case 3:return D.call(this,i,a,b);case 5:return D.call(this,i,a,b,c,d);default:return D.call(this,i,a,b,c,d,e,f,g,h)}}}
