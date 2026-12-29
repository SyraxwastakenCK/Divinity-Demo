/* ---- src/render/royal_art.js ---- */
'use strict';
/* ===== How the king, the queen and their guards are drawn =====
   drk: the king, drq: the queen, drg: the guard (dist/assets_17.js, numbers in content/royal_art.js, made by tools/royal/). They are drawn by DesertFolk like
   the other people of the desert; here is only what is their own: which movement belongs to what they do (sit: on the throne, fed: served by the household,
   drink: the queen is brought something to drink, eat: on a stool elsewhere), and the colours.
   RoyalLook: eight looks each. The drawings keep their cloths apart by hue, so no marks are needed: whatever has the blue of the king's coat becomes the
   new colour of the coat, with the light and shade of the drawing. The guard wears the colour of the house he serves. Gold, skin and the thrones stay.
   The guard has nine movements: a blow (p.atkT) is the thrust of the spear, whoever strikes at him meets the shield; in a war he keeps his own armour. */
const RoyalLook=typeof ROYAL_CLOTH==='undefined'?null:Object.assign(Object.create(SlaveLook),{on:true,CAP:typeof LEAN!=='undefined'&&LEAN?4e6:9e6,L:new WeakMap(),T:{},M:new Map(),V:new Map(),px:0,n:0,at:-1,tT:0,c0:null,g0:null,ONE:{d:1},
  mask(){return this.ONE},
  idx(p,s){const N=ROYAL_CLOTH.T[s].length;return Math.floor(this.rnd(p.id||p.bid||1,s==='drk'?41:43)*N)%N},
  of(p,s){let c;if(s==='drg'){const r=p.rg&&Folk.byId.get(p.rg),t=r&&Folk.tribes.get(r.tribe),k=t&&Royals.pair(t)[0]||r;c=p.rgc?p.rgc:k?k.sex==='F'?'q'+this.idx(k,'drq'):'k'+this.idx(k,'drk'):'k0'}else c=this.idx(p,s);
    const Z=this.L.get(p);if(Z&&Z.s===s&&Z.c===c)return Z;const g=s==='drg',q={s,c,roy:1,plain:!g&&!c||c==='q0',h:g?.985+this.rnd(p.id||1,5)*.05:s==='drk'?1.03:1,w:1,key:s+c};this.L.set(p,q);return q},
  /* the guard has one coloured cloth, red as drawn: it takes the hue of the ruler's coat */
  dyes(L){const k=L.key;if(this.T[k])return this.T[k];let G,C;if(L.s==='drg'){const q=L.c[0]==='q',n=+L.c.slice(1),T=ROYAL_CLOTH.T[q?'drq':'drk'][n],m=q?T.robe||[352,1,1]:T.coat||[222,1.05,.95];G={a:[336,366,6,4]};C={a:[m[0],Math.min(1.15,m[1])*.86,Math.min(1.45,m[2])]}}else{G=ROYAL_CLOTH.G[L.s];C=ROYAL_CLOTH.T[L.s][L.c]}
    return this.T[k]=Object.keys(C).map(g=>{const[a,b,e,f]=G[g],[h,s,v]=C[g];return{a,b,e,f,h:h/60,s,v,l:Math.pow(v,.8)}})},
  bake(im,m,s,q,Q,f,L){const w=Q.w,h=Q.h,c=Q.c||1,X=f%c*w,Y=(f/c|0)*h,cv0=this.c0||(this.c0=el('canvas'));if(cv0.width<w)cv0.width=w;if(cv0.height<h)cv0.height=h;const g=this.g0||(this.g0=cv0.getContext('2d',{willReadFrequently:true}));g.clearRect(0,0,cv0.width,cv0.height);g.drawImage(im,X,Y,w,h,0,0,w,h);
    const I=g.getImageData(0,0,w,h),D=I.data,R=this.dyes(L),n=w*h*4;
    for(let i=0;i<n;i+=4){if(!D[i+3])continue;const r=D[i]/255,a=D[i+1]/255,b=D[i+2]/255,mx=r>a?r>b?r:b:a>b?a:b,mn=r<a?r<b?r:b:a<b?a:b,d=mx-mn;if(!mx||d<=mx*.18)continue;const sat=d/mx;let H=mx===r?(a-b)/d:mx===a?2+(b-r)/d:4+(r-a)/d;H*=60;if(H<0)H+=360;
      let o0=r,o1=a,o2=b,hit=0;for(const z of R){let u=H;if(u<z.a-z.e-1)u+=360;let k=(u-z.a+z.e)/z.e,j=(z.b+z.f-u)/z.f;k=k<0?0:k>1?1:k;j=j<0?0:j>1?1:j;k*=j;if(k<=0)continue;j=(sat-.18)/.14;k*=j>1?1:j;
        const V=Math.min(1,mx*z.v),S=Math.min(1,sat*z.s),t=(q=>{q=(q+z.h)%6;const x=q<0?q+6:q;return V-V*S*Math.max(0,Math.min(x,4-x,1))}),n0=t(5),n1=t(3),n2=t(1),nl=n0*.3+n1*.55+n2*.15,lum=r*.3+a*.55+b*.15,y=1+(Math.min(2.2,Math.min(.8,lum*z.l)/Math.max(.02,nl))-1)*.7;
        o0=o0*(1-k)+Math.min(1,n0*y)*k;o1=o1*(1-k)+Math.min(1,n1*y)*k;o2=o2*(1-k)+Math.min(1,n2*y)*k;hit=1}
      if(hit){D[i]=o0*255+.5;D[i+1]=o1*255+.5;D[i+2]=o2*255+.5}}
    g.putImageData(I,0,0);return cv0}});
if(typeof ROYAL_ANIMS!=='undefined'&&window.TREE_ASSETS&&TREE_ASSETS.beast_drk_walk){Object.assign(DesertFolk.A,ROYAL_ANIMS);
 {const S=DesertFolk.set,HURT=new WeakMap();DesertFolk.set=function(p){if(!this.on)return'';
    if(p.rg&&p.sex==='M'&&p.age>=14&&!(p.sol&&p.sol.full)&&!p.fire&&!p.body&&!p.ride&&!p.risen&&!p.vamp&&!p.slv&&!p.chain&&!p.thrall&&this.land(Folk.tribes.get(p.tribe)))return'drg';
    const s=S.apply(this,arguments);if(p.state==='sleep')return s;return(s==='dnm'||s==='dnw')&&Royals.is(p)?s==='dnm'?'drk':'drq':s};
  /* on guard: the shield is up; the blow against it is seen only when there was one */
  const guard=p=>{if(p.hit>0)HURT.set(p,vt);const h=HURT.get(p);return h!=null&&vt-h<2.1};
  const Wn=DesertFolk.want;DesertFolk.want=function(p,s){if(s[1]!=='r')return Wn.apply(this,arguments);
    if(s==='drg'){if(p.state==='sleep')return'sleep';const hurt=guard(p),t=W.time-(p.atkT==null?-99:p.atkT);if(p.moving)return p.run?'run':'walk';if(p.wade)return'idle';if(t>=0&&t<1.7)return'attack';if(hurt||p.state==='defend'||p.state==='fight'||p.war&&Folk.danger(p))return'defend';return p.state==='eat'?'eat':'idle'}
    if(p.moving)return'walk';if(p.wade)return'idle';if(p.state==='eat')return'eat';
    if(/^(throne|nobsit)$/.test(p.state)){if(!Royals.seated(p))return p.state==='nobsit'&&p.meal?'eat':'idle';if(!p.meal||p.state==='nobsit')return p.meal?'eat':'sit';const b=Royals.home(p);if(!Royals.pal(b))return'eat';return s==='drq'&&(Math.floor(W.time/19)+p.id)%2?'drink':'fed'}return'idle'};
  const Fr=DesertFolk.frame;DesertFolk.frame=function(Z,Q,p){if(Z.s==='drg'){if(Z.q==='attack'){/* the thrust falls together with the blow */if(Z.at!==p.atkT){Z.at=p.atkT;Z.t=vt-8/Q.fps/(speed>1?Math.min(2.2,.7+speed*.3):1)}const n=Q.o.length,f=Math.floor((vt-Z.t)*Q.fps*(speed>1?Math.min(2.2,.7+speed*.3):1));return Q.o[(f%n+n)%n]}
    if(Z.q==='defend'){const h=HURT.get(p);if(h==null||vt-h>2.1)return Q.o[0];const n=Q.o.length;return Q.o[Math.min(n-1,Math.floor((vt-Z.t)*Q.fps*1.7+4)%n)]}}return Fr.apply(this,arguments)};
  const O=DesertLook.of;DesertLook.of=function(p,s){return s[1]==='r'?RoyalLook.of(p,s):O.apply(this,arguments)};
  const P=DesertFolk.put;DesertFolk.put=function(g,s,q,Q,f,k,al,L){if(!L.roy)return P.apply(this,arguments);return s[1]==='r'&&!L.plain&&RoyalLook.put(g,s,q,Q,f,k,al,L)||Sheets.put(g,this.key(s,q),Q,f,k,al,0)};
  const T=DesertFolk.tend;DesertFolk.tend=function(){const was=this.tT||0;T.apply(this,arguments);RoyalLook.tend();if(was>vt||!this.roySeen)return;let n=0;const S2=this.roySeen;this.roySeen=null;for(const s of S2)for(const q of s==='drg'?['walk','idle','run']:s==='drk'?['walk','idle','sit','sitdown','fed','eat']:['walk','idle','sit','fed','drink','eat']){const k=this.key(s,q),z=Sheets.S[k];if(z)z.u=rt;else if(n<2){Sheets.need(k,1);n++}}};
  const Q=DesertFolk.paint;DesertFolk.paint=function(g,p,pc,s){if(s[1]==='r'){(this.roySeen||(this.roySeen=new Set())).add(s);if(this.seen)this.seen.delete(s);const r=Q.apply(this,arguments);/* until the pictures are there: as nobles and common people are drawn */return r||Q.call(this,g,p,pc,s==='drk'?'dnm':s==='drq'?'dnw':'dpm')}return Q.apply(this,arguments)};
  /* a fallen guard keeps the colours he served */
  const K=Folk.die;Folk.die=function(p){const c=p.rg&&!p.dead&&this.list&&DesertFolk.set(p)==='drg'?RoyalLook.of(p,'drg').c:'',r=K.apply(this,arguments);if(c&&p.dead){const B=this.bodies||[];for(let i=B.length-1;i>=0&&i>B.length-4;i--)if(B[i].bid===p.id){B[i].rgc=c;break}}return r}}}
;
