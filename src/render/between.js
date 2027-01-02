/* ---- src/render/between.js ---- */
'use strict';
/* ===== From one picture of a drawn set to the next =====
   The drawn sets (royal, unfree, desert folk and soldiers, pirates) have 7 to 30 pictures a movement, shown at 5 to 16 a second: a screen shows 60. Here the
   next picture grows out of the last one. Where the two are close (most places) one goes over into the other; where the artist made a leap (from standing
   to the knee, from the blow to the guard; SET_JUMPS, made by tools/between/jumps.py) the body is moved, widened and lowered on the way from the one to
   the other, and the leap takes a little longer than one picture. Nothing of it is stored: no pictures more, no memory more.
   draw(o: the person or the fallen, s,q: set and movement, f: the picture due now, Q: its numbers, H: height on the screen, put(q,f,alpha,[sx,sy,tx])) */
const Between={on:typeof SET_JUMPS!=='undefined',M:new WeakMap(),n:0,at:-1,
  D:q=>/^(att|sho|hur|def|whip|pull)/.test(q)?.1:/^(die|adie)/.test(q)?.15:/^(sit|lie|eat|fed|dri|mou|dis|sle)/.test(q)?.3:.17,
  jump(s,q,a,b){const J=SET_JUMPS[s]&&SET_JUMPS[s][q];if(!J)return null;const r=J[a+'>'+b];if(r)return r;const z=J[b+'>'+a];return z?[z[3],z[4],z[5],z[0],z[1],z[2]]:null},
  /* what was shown last, and since when it goes over into what is shown now */
  track(o,s,q,f,Q){let B=this.M.get(o);if(!B||B.s!==s||B.q!==q||vt-B.l>.4||vt<B.l){this.M.set(o,B={s,q,f,a:-1,t:-9,d:.1,j:null,l:vt,c:vt});return B}B.l=vt;
    if(f!==B.f){const gap=vt-B.c,j=this.jump(s,q,B.f,f);B.c=vt;if(j||!(B.j&&vt-B.t<B.d)){B.a=B.f;B.t=vt;B.j=j;B.d=j?Q.film?1/Q.fps:this.D(q):Math.max(.02,Math.min(.2,Q.fps&&!Q.go?1/Q.fps:gap))}B.f=f}return B},
  draw(o,s,q,f,Q,H,put){if(!this.on)return put(q,f,1);const B=this.track(o,s,q,f,Q),u=(vt-B.t)/B.d;if(u>=1||B.a<0||B.a===f||H<30*dpr)return put(q,f,1);
    if(this.at!==rt){this.at=rt;this.n=0}
    if(!B.j){/* a runner changes his picture fast enough by himself, and his face would blur */if(/run$/.test(q)||H<44*dpr||++this.n>40)return put(q,f,1);put(q,B.a,Math.min(1,(1-u)*2.4));return put(q,f,Math.min(1,.05+u*1.5))}
    const e=u*u*(3-2*u),J=B.j,c=J[0]+(J[3]-J[0])*e,w=J[1]+(J[4]-J[1])*e,h=J[2]+(J[5]-J[2])*e,T=(i)=>{const x=Math.max(.6,Math.min(1.6,w/J[i+1])),y=Math.max(.5,Math.min(1.9,h/J[i+2]));return[x,y,c-J[i]*x]};
    /* a film is made of steps on the way: one picture at a time, moved */if(Q.film)return e<.5?put(q,B.a,1,T(0)):put(q,f,1,T(3));
    /* the old one stays whole until the new one is whole: nobody is ever seen through */const n=(e-.28)*4.5,z=(.72-e)*4.5;if(z>0)put(q,B.a,Math.min(1,z),T(0));return n>0?put(q,f,Math.min(1,n),T(3)):true}};
