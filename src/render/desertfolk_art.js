/* ---- src/render/desertfolk_art.js ---- */
'use strict';
/* ===== The medieval people of the desert =====
   Drawn by the player of this world (fifteen sheets); tools/desertfolk/ made 37 movements of them (dist/assets_15.js, numbers in
   src/content/desertfolk_art.js). Only for the peoples of the desert from the Early Medieval age on: before it they wear what the desert tribe wears.
   - DesertFolk says who wears which: nobles (sim/nobles.js) dnm, dnw; common men dpm, women dpw; old men dpe (the staff). Soldiers, shamans and those
     in a battle keep their own pictures, children those of the desert tribe, the unfree theirs.
   - DesertLook gives each person cloths and a skin of their own for life: the colours of the drawing or one of a few others that fit the desert, about as
     light as the drawing. The marks for it are in mask_*. An old man's beard is grey. Painted when first seen, forgotten when nobody wears it (slave_looks.js).
   Until the pictures are there (or without assets_15.js) everybody is drawn as before. */
const DesertLook=Object.assign(Object.create(SlaveLook),{on:true,CAP:typeof LEAN!=='undefined'&&LEAN?11e6:22e6,L:new WeakMap(),T:{},M:new Map(),V:new Map(),px:0,n:0,at:-1,tT:0,c0:null,g0:null,
  GREY:[[72,41,24],[104,99,93]],
  /* p: a person or a body; s: whose cloths; the old man's other poses are the peasant's in the old man's brown */
  of(p,s){const old=p.age>=54?1:0,Z=this.L.get(p);if(Z&&Z.s===s&&Z.old===old)return Z;const id=p.id||p.bid||1,r=k=>this.rnd(id,k+20),N=DESERT_CLOTH.T[s].length,c=r(1)<.16?0:1+Math.floor(r(2)*(N-1)),k=s==='dpm'||s==='dpw'?Math.floor(r(3)*8):0;
    const q={s,old,c,k,h:.96+r(4)*.08,w:.97+r(5)*.06};q.key=s+c+'-'+k+(old&&s!=='dpw'?'g':'');q.plain=!c&&!k&&!(old&&s==='dpm');this.L.set(p,q);return q},
  /* what stands for each mark: [from, to], or for clothing from dark to light [[from,to],[from,to]] */
  dyes(s,L){const k='d'+s+L.key;if(this.T[k])return this.T[k];const B=DESERT_CLOTH.B[s],T=DESERT_CLOTH.T[L.s][L.c],o=[],lum=c=>c[0]*.3+c[1]*.55+c[2]*.15;
    const one=(b,t)=>{const l=lum(b);return{a:b.map(v=>v/l),b:t.map(v=>v/l)}};
    for(const m in T)if(B[m])o[m]=Array.isArray(B[m][0])?{x:one(B[m][0],T[m][0]),y:one(B[m][1],T[m][1])}:one(B[m],T[m]);
    if(L.s==='dpe'&&s==='dpm'){const t=T[4]||DESERT_CLOTH.B.dpe[4];o[4]={x:one(B[4][0],t[0]),y:one(B[4][1],t[1])};o[3]=one(B[3],[(t[0][0]+t[1][0])/2,(t[0][1]+t[1][1])/2,(t[0][2]+t[1][2])/2])}
    const sk=DESERT_CLOTH.SKIN[L.k];if(sk&&B[1])o[1]=one(B[1],sk);if(L.old&&B[2])o[2]=one(...this.GREY);return this.T[k]=o},
  bake(im,m,s,q,Q,f,L){const w=Q.w,h=Q.h,c=Q.c||1,X=f%c*w,Y=(f/c|0)*h,cv0=this.c0||(this.c0=el('canvas'));if(cv0.width<w)cv0.width=w;if(cv0.height<h)cv0.height=h;const g=this.g0||(this.g0=cv0.getContext('2d',{willReadFrequently:true}));g.clearRect(0,0,cv0.width,cv0.height);g.drawImage(im,X,Y,w,h,0,0,w,h);
    const I=g.getImageData(0,0,w,h),D=I.data,M=m.d,O=this.dyes(s,L),R=.3;
    for(let y=0;y<h;y++)for(let x=0,j=(Y+y)*m.w+X,i=y*w*4;x<w;x++,j++,i+=4){const d=O[M[j]];if(!d||!D[i+3])continue;const r=D[i],a=D[i+1],b=D[i+2],l=r*.3+a*.55+b*.15;let u0,u1,u2,v0,v1,v2;
      if(d.x){let t=(l-88)/40;t=t<0?0:t>1?1:t;t=t*t*(3-2*t);const n=1-t,A=d.x.a,B=d.y.a,E=d.x.b,F=d.y.b;u0=A[0]*n+B[0]*t;u1=A[1]*n+B[1]*t;u2=A[2]*n+B[2]*t;v0=E[0]*n+F[0]*t;v1=E[1]*n+F[1]*t;v2=E[2]*n+F[2]*t}else{u0=d.a[0];u1=d.a[1];u2=d.a[2];v0=d.b[0];v1=d.b[1];v2=d.b[2]}
      let o0=v0*l+(r-u0*l)*R,o1=v1*l+(a-u1*l)*R,o2=v2*l+(b-u2*l)*R;const e=(o0*.3+o1*.55+o2*.15-190)*.45;if(e>0){o0-=e;o1-=e;o2-=e}D[i]=o0;D[i+1]=o1;D[i+2]=o2}
    g.putImageData(I,0,0);return cv0}});
const DesertFolk={
  A:DESERT_ANIMS,Z:new WeakMap(),U:HUMAN.h/200,on:!!(window.TREE_ASSETS&&TREE_ASSETS.beast_dpm_walk),
  SIT:/^(eat|tend|cook|story|listen|watch|play|warm|sit|teach|tavern|feast|vigil|mourn|storytell|sing|rest|nobsit|heal|carpet|games?)$/,
  GATHER:/^(gather|sow|tendField|reeds|pan|bury|sticks|butcher|milk|douse|fletch|water|pray)$/,WORK:/^(build|chop|dig|mine|mineGold|quarry|digClay|till|craft|smith|carve|repair|mend|harvest|forge)$/,
  land(t){return!!t&&(t.era||1)>=3&&Skins.desert(t)},
  /* which set of pictures: '' = the old ones */
  set(p){if(!this.on||p.fire||p.body||p.age<14||p.slv||p.chain||p.thrall||p.war&&p.war.side!=='hide'||p.ride||p.risen||p.vamp||p.role==='infant')return'';const t=Folk.tribes.get(p.tribe);if(!this.land(t))return'';
    if(p.sol&&(p.sol.full||p.away||/^(drill|guard|patrol|post|relieved)$/.test(p.state)))return'';if(p.nb)return p.sex==='F'?'dnw':'dnm';if(p.id===t.shaman||p.novice||p.role==='shaman'||p.role==='priest')return'';
    return p.sex==='F'?'dpw':p.age>=55?'dpe':'dpm'},
  want(p,s){const st=p.state,A=this.A[s],n=s[1]==='n';if(st==='sleep')return'sleep';if(p.moving)return p.run&&A.run?'run':'walk';if(p.wade)return'idle';if(st==='eat'||st==='nobsit'&&p.meal)return'eat';
    if(n)return st==='nobsit'||st==='feast'||st==='listen'||st==='tavern'?'sit':'idle';if(this.GATHER.test(st))return'gather';if(this.WORK.test(st))return'work';return this.SIT.test(st)?'sit':'idle'},
  low:/^(sit|eat|fed|drink)$/,
  /* one movement goes over into the next: they sit down, get up and lie down, once, in full */
  step(Z,w,A){const has=k=>A[k],go=(q,r)=>{if(Z.q!==q||Z.r!==(r||0)){Z.pq=Z.q;Z.pf=Z.f||0;Z.pt=/walk|run/.test(q)&&/walk|run/.test(Z.q)||/^(sitdown|liedown)$/.test(q)||/^(sitdown|liedown)$/.test(Z.q)?-9:vt;Z.q=q;Z.r=r||0;Z.t=vt}},end=()=>{const Q=A[Z.q];return(vt-Z.t)*Q.fps>=(Q.o?Q.o.length:Q.n)};
    if(Z.q==='sitdown'||Z.q==='liedown'){const goal=Z.r?!this.low.test(w)&&w!=='walk'&&w!=='run':Z.q==='sitdown'?this.low.test(w):w==='sleep';if(goal&&!end())return;go(w);return}
    if(w===Z.q)return;if(has('sitdown')&&this.low.test(w)&&(w!=='eat'||A.eat!==(typeof ROYAL_ANIMS!=='undefined'&&ROYAL_ANIMS.drk.eat))&&!this.low.test(Z.q)&&Z.q!=='sleep'){go('sitdown');return}
    if(has('sitdown')&&this.low.test(Z.q)&&(Z.q!=='eat'||!A.fed)&&(w==='idle'||w==='gather'||w==='work')){go('sitdown',1);return}
    if(has('liedown')&&w==='sleep'){go('liedown');return}go(w)},
  frame(Z,Q,p){if(!Q.fps||Q.go)return Math.floor(Z.ph*Q.n)%Q.n;const L=Q.o,n=L?L.length:Q.n,sp=speed>1?Math.min(2.2,.7+speed*.3):1;let f=Math.floor((vt-Z.t)*Q.fps*(Q.once?1:sp)+(Q.once?0:(p.id%7)*3));if(Q.once){f=Math.max(0,Math.min(n-1,f));if(Z.r)f=n-1-f}else f=(f%n+n)%n;return L?L[f]:f},
  load(g,p,X,Y,H,fx){PeopleArt.bundle(g,p,X+fx*H*.12,Y-H*.55,H)},
  over(Z,B,q,f,u,put){put(Z.pq,Math.min(Z.pf,B[Z.pq].n-1),1);put(q,f,Math.max(.05,u))},
  key(s,q){return'beast_'+s+'_'+q},
  /* the old man has a walk and a stand of his own; in the rest he is the peasant, in his own brown cloth */
  sheet(s,q){return this.A[s][q]?s:'dpm'},
  put(g,s,q,Q,f,k,al,L){return!L.plain&&DesertLook.put(g,s,q,Q,f,k,al,L)||Sheets.put(g,this.key(s,q),Q,f,k,al,0)},
  paint(g,p,pc,s0){const w=this.want(p,s0),s=this.sheet(s0,w),A=this.A[s];let Z=this.Z.get(p);const fresh=!Z||Z.s0!==s0||vt-Z.lt>1.5;if(fresh){Z={s0,s,q:w,t:vt,r:0,ph:p.ph?p.ph%1:0,x:p.x,y:p.y,lt:vt,fl:p.face>0?-1:1,pt:-9};this.Z.set(p,Z)}
    if(!Sheets.has(this.key(s,w))){Sheets.need(this.key(s,w));if(fresh||!Sheets.has(this.key(Z.s,Z.q)))return false}
    else{if(Z.s!==s){Z.s=s;Z.q='idle'===w||!A.idle?w:Z.q==='walk'?'walk':'idle';if(!A[Z.q])Z.q=w;Z.t=vt;Z.pt=-9}this.step(Z,w,A);if(!Sheets.has(this.key(s,Z.q))){Sheets.need(this.key(s,Z.q));Z.q=w;Z.r=0;Z.t=vt;Z.pt=-9}}
    const S=Z.s,B=this.A[S],q=Z.q,Q=B[q],L=DesertLook.of(p,s0),k=pc*this.U*ANIMAL_SCALE*PeopleArt.scale(p)*L.h,H=(L.H||200)*k,X=p.sx,Y=p.sy,dt=Math.min(.1,Math.max(0,vt-Z.lt));Z.lt=vt;if(H<4)return false;Sheets.need(this.key(S,q));
    if(p.trade&&p.trade.beast)PeopleArt.packBeast(g,p,pc,H);
    {const mx=(p.x-Z.x-(p.y-Z.y))*ISO_C,my=(p.x-Z.x+p.y-Z.y)*ISO_C/2,m=Math.hypot(mx,my*1.5);if(Q.go&&m<4)Z.ph=(Z.ph+Math.min(dt*(q==='run'?3.3:2.45),m/(Q.go*1.1*this.U*PeopleArt.scale(p)*L.h)))%1;Z.x=p.x;Z.y=p.y}
    const face=p.face>0?-1:1;Z.fl+=Math.max(-dt*9,Math.min(dt*9,face-Z.fl));const fx=(Z.fl<0?-1:1)*(.34+.66*Math.abs(Z.fl)),f=Z.f=this.frame(Z,Q,p),low=/^(sleep|sit|eat|fed|drink)/.test(q),hit=p.hit>0?Math.sin(vt*70)*H*.012*p.hit/.35:0;
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
    if(!p.wade){const[sw,sh,ox]=Light.shadowBox((low?S[1]==='n'?.72:.6:S==='dnw'||S==='dpe'?.46:.4)*H,0);g.globalAlpha=Light.alpha*.9;g.drawImage(TreeSprites.shadow,X-sw/2+ox,Y-sh*.3,sw,sh*.5);g.globalAlpha=1}
    if(Folk.sel===p.id){const t=Folk.tribes.get(p.tribe);g.strokeStyle=t?t.color:'#e6bb62';g.lineWidth=Math.max(1.5,H*.025);g.beginPath();g.ellipse(X,Y,H*(low?.36:.24),H*.08,0,0,6.283);g.stroke()}
    if(p.wade){g.save();g.beginPath();g.rect(X-H*2,Y-H*2,H*4,H*1.8);g.clip()}
    const oy=p.wade?H*.14:0,put=(q,f,al,T)=>{g.setTransform(fx*L.w,0,0,1,X+hit,Y+oy);if(T)g.transform(T[0],0,T[3]||0,T[1],T[2]*k,0);const r=this.put(g,S,q,B[q],f,k,al,L);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;return r};
    const u=(vt-Z.pt)/.16;if(u<1&&B[Z.pq]&&Sheets.has(this.key(S,Z.pq)))this.over(Z,B,q,f,u,put);else Between.draw(p,S,q,f,Q,H,put);if(p.wade)g.restore();
    if(p.wade){g.strokeStyle='rgba(225,240,250,.55)';g.lineWidth=Math.max(1,H*.02);g.beginPath();g.ellipse(X,Y,H*.2,H*.05,0,0,6.283);g.stroke()}
    if(p.carry>0&&!low)this.load(g,p,X,Y,H,fx,q);
    if(p.kids.length&&p.sex==='F'&&!low)for(const id of p.kids){const b=Folk.byId.get(id);if(!b||b.state!=='carried')continue;const M2=PeopleArt.spr[b.spr],D2=CIV_SPRITES[b.spr];if(!M2||!D2)break;const h2=H*.34;let l2=M2.length-1;while(l2>0&&M2[l2].height<h2)l2--;const i2=M2[l2],k2=h2/i2.height,z=fx>0?-1:1;g.setTransform(k2*z,0,0,k2,X-z*H*.1,Y-H*.34);g.drawImage(i2,-D2.ax*i2.width,-D2.ay*i2.height);g.setTransform(1,0,0,1,0,0);break}
    /* where the pick strikes, dust and chips fly */
    if(Q.hit!=null&&f===Q.hit&&Z.hf!==f&&pc>16&&speed<=3&&laws.fx!==0&&typeof FX!=='undefined'){const o=.5,z=fx>0?1:-1;for(let i=0;i<3;i++)FX.hot(p.x+z*o*.7+(Math.random()-.5)*.1,p.y-z*o*.7+(Math.random()-.5)*.1,.06,{vh:.5+Math.random()*.7,vx:(Math.random()-.5)*.5,vy:(Math.random()-.5)*.5,g:-2.6,life:.35+Math.random()*.3,r:.018,col:'#c0a273',streak:0})}Z.hf=f;
    const wd=H*(low?.36:.22),h=q==='sleep'?H*.6:low?H*.85:H;PeopleArt.drawn.push([p,(X-wd)/dpr,(Y-h)/dpr,(X+wd)/dpr,Y/dpr]);return true},
  /* the fallen lie in their own clothes; dsf: which set */
  body(g,b,pc){const s=this.sheet(b.dsf,'die'),Q=this.A[s].die,key=this.key(s,'die');if(!Sheets.need(key))return false;const L=DesertLook.of(b,b.dsf),k=pc*this.U*ANIMAL_SCALE*PeopleArt.scale(b)*L.h,H=(L.H||200)*k;if(H<4)return true;const n=Q.o.length,f=Q.o[Math.max(0,Math.min(n-1,Math.floor((vt-b.t0)*Q.fps)))],age=(W.time-b.at)/DAY,al=age>1.2?Math.max(0,1-(age-1.2)/.3):1;
    g.setTransform(1,0,0,1,0,0);const[sw,sh,ox]=Light.shadowBox(H*.75,0);g.globalAlpha=Light.alpha*.6*al;g.drawImage(TreeSprites.shadow,b.sx-sw/2+ox,b.sy-sh*.3,sw,sh*.5);Between.draw(b,s,'die',f,Q,H,(q,f,a,T)=>{g.setTransform((b.face>0?-1:1)*L.w,0,0,1,b.sx,b.sy);if(T)g.transform(T[0],0,0,T[1],T[2]*k,0);this.put(g,s,q,Q,f,k,al*a,L)});g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;return true},
  /* what will be needed soon is fetched before it is needed; a few at a time */
  tend(){if((this.tT||0)>vt)return;this.tT=vt+.4;let n=0;const seen=this.seen;this.seen=new Set();if(!seen)return;for(const s of seen)for(const q of s[1]==='n'?['walk','idle','sitdown','sit','eat']:s==='dpe'?['walk','idle']:['walk','idle','run','sitdown','sit','gather','work','eat']){const k=this.key(s,q),z=Sheets.S[k];if(z){z.u=rt;if(!z.L&&!z.bad)n++}else if(n<3){Sheets.need(k,1);n++}}},
};
{const D=PeopleArt.draw;PeopleArt.draw=function(g,p,pc){if(DesertFolk.on&&!p.fire){if(p.body){if(p.dsf&&DesertFolk.body(g,p,pc))return}else if(!(p.fireT&&vt-p.fireT<1.4)){const s=DesertFolk.set(p);if(s){(DesertFolk.seen||(DesertFolk.seen=new Set())).add(s);if(DesertFolk.paint(g,p,pc,s))return}}}return D.apply(this,arguments)};
 const C=PeopleArt.collect;PeopleArt.collect=function(){C.apply(this,arguments);if(DesertFolk.on){DesertFolk.tend();DesertLook.tend()}};
 const K=Folk.die;Folk.die=function(p,cause){const s=!p.dead&&!p.inside&&!p.ship&&cause!=='removed by a god'&&cause!=='divine will'?DesertFolk.set(p):'',n=(this.bodies||[]).length,l=n&&this.bodies[n-1],r=K.apply(this,arguments);if(s&&p.dead){const B=this.bodies||(this.bodies=[]),b=B.length&&B[B.length-1]!==l?B[B.length-1]:null;if(b&&b.name===p.name)Object.assign(b,{dsf:s,bid:p.id,sex:p.sex});else{B.push({body:1,hum:1,x:p.x,y:p.y,spr:p.spr,face:p.face,kind:'die',t0:vt,at:W.time,age:p.age,name:p.name,dsf:s,bid:p.id,sex:p.sex});if(B.length>60)B.shift()}}return r};
 /* the children of these peoples go on wearing the clothes of the desert */
 const E=Folk.desertDress;Folk.desertDress=function(p,t,role,era){if(DesertFolk.on&&p.age<14&&t&&DesertFolk.land(t)&&CIV_SPRITES.desert_girl_f)return p.sex==='F'?'desert_girl_f':'desert_boy_m';return E.apply(this,arguments)}}
DV.on('worldReset',()=>{DesertFolk.Z=new WeakMap();DesertFolk.seen=null});
;
