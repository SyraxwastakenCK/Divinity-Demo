/* ---- src/core/big.js ---- */
'use strict';
/* ===== Big arrays and pictures of the whole world =====
   A world of 864 x 864 cells has 746 000 of them: one number for each is 3 MB, a picture of it with three points to a cell 27 MB.
   A phone's browser throws away late what is no longer used, so what is made anew again and again piles up until it closes the page.
     Big      arrays that are needed only for a moment (the making of a world, a flood fill) are lent and taken back, not made anew
     Sparse   a picture of the whole world of which only the squares that hold something exist (worn paths, borders, burnt land) */
const Big={
  F:new Map(),out:[],Q:null,T:0,made:0,
  get(C,n){const k=C.name+n,L=this.F.get(k),a=L&&L.pop()||(this.made++,new C(n));this.out.push([k,a]);return a},
  /* all zero, like a new one */
  zero(C,n){const k=C.name+n,L=this.F.get(k),old=L&&L.length;const a=this.get(C,n);return old?a.fill(0):a},
  f32(n){return this.zero(Float32Array,n)},i32(n){return this.zero(Int32Array,n)},u8(n){return this.zero(Uint8Array,n)},
  /* what was lent since mark() is given back by back(mark): nothing of it may be kept */
  mark(){return this.out.length},
  back(m){while(this.out.length>m){const[k,a]=this.out.pop();let L=this.F.get(k);if(!L)this.F.set(k,L=[]);L.push(a)}if(!m){clearTimeout(this.T);this.T=setTimeout(()=>{if(!this.out.length)this.F.clear()},3000)}},
  run(f){const m=this.mark();try{return f()}finally{this.back(m)}},
  /* the one waiting line for flood fills over the cells (never two at a time; what is in it is old) */
  queue(n){return this.Q&&this.Q.length===n?this.Q:(this.Q=new Int32Array(n))},
};
/* canvases for a moment's work: their sizes go up in steps and they are kept, for setting a canvas to a new size makes a new picture in memory */
Big.up=n=>{let s=64;while(s<n)s=s<512?s*2:s+256;return s};
Big.pad={L:[],
  /* a canvas of exactly w x h (both from Big.up), the last few are kept */
  get(w,h){const L=this.L,i=L.findIndex(c=>c.width===w&&c.height===h);let c;if(i>=0)c=L.splice(i,1)[0];else{Big.made++;c=el('canvas');c.width=w;c.height=h}L.push(c);let n=0;for(const q of L)n+=q.width*q.height;while(L.length>1&&(L.length>10||n>3e6)){const q=L.shift();n-=q.width*q.height;q.width=q.height=0}return c}};
class Sparse{
  /* N cells, R points to a cell, squares of E points */
  constructor(N,R,E=256){this.N=N;this.R=R;this.M=N*R;this.E=E;this.n=Math.ceil(this.M/E);this.S=new Map()}
  /* a piece (ImageData, inside one square) goes to its place; an empty one makes no square */
  put(im,x,y,empty){const E=this.E,k=(y/E|0)*this.n+(x/E|0);let c=this.S.get(k);if(!c){if(empty)return;c=el('canvas');c.width=c.height=E;this.S.set(k,c)}c.getContext('2d').putImageData(im,x%E,y%E)}
  drop(k){const c=this.S.get(k);if(c){c.width=c.height=0;this.S.delete(k)}}
  clear(){for(const k of[...this.S.keys()])this.drop(k)}
  shut(){this.clear()}
  /* laid over the ground (g is set to map space, K points to a cell): the squares in view are first put together without a seam, on one
     canvas that all these pictures share. V: the cells in view. Seen from very far they are put together at half size */
  draw(g,K,V){if(!this.S.size)return;const E=this.E,n=this.n,c=E/this.R,a0=Math.max(0,Math.floor((V.x0-2)/c)),b0=Math.max(0,Math.floor((V.y0-2)/c)),a1=Math.min(n-1,Math.floor((V.x1+2)/c)),b1=Math.min(n-1,Math.floor((V.y1+2)/c));let x0=n,y0=n,x1=-1,y1=-1,m=0,one=null;
    for(const[k,q]of this.S){const x=k%n,y=k/n|0;if(x<a0||x>a1||y<b0||y>b1)continue;m++;one=q;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(!m)return;let w=E,h=E,q=1;if(m>1){w=(x1-x0+1)*E;h=(y1-y0+1)*E;while(w*h/(q*q)>4.2e6)q*=2;w/=q;h/=q;
      let s=Sparse.cv;if(!s||s.width<w||s.height<h){if(!s)s=Sparse.cv=el('canvas');const W1=Math.max(s.width,Big.up(w)),H1=Math.max(s.height,Big.up(h)),big=W1*H1>4.6e6;Big.made++;s.width=big?Big.up(w):W1;s.height=big?Big.up(h):H1}
      const t=s.getContext('2d');t.clearRect(0,0,Math.min(s.width,w+2),Math.min(s.height,h+2));t.imageSmoothingEnabled=q>1;for(const[k,u]of this.S){const x=k%n,y=k/n|0;if(x>=x0&&x<=x1&&y>=y0&&y<=y1)t.drawImage(u,(x-x0)*E/q,(y-y0)*E/q,E/q,E/q)}one=s}
    g.drawImage(one,0,0,w,h,x0*c*K,y0*c*K,w*q/this.R*K,h*q/this.R*K)}
}
Sparse.cv=null;
