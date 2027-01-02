/* ---- src/render/eastwar_art.js ---- */
'use strict';
/* ===== The king and the warriors of the medieval east =====
   Drawn by the player of this world (twenty-five sheets); tools/eastwar/ made 67 movements of them (dist/assets_34.js, numbers in content/eastwar_art.js).
   Only for the peoples of the east (East.is) from the Early Medieval age on, like the clothes of their people (eastfolk_art.js); DesertFolk draws them too.
   - ekg: the king. He sits on his throne, is served at his table and wears a sword that he draws only in the last need (sim/eastwar.js)
   - egd: the two who guard him, with the spear (p.rg, royals.js)      - esm: the samurai (p.sam), and whoever leads the army or a company of it
   - enj: the ninja (p.nin) at work, at exercise, on the road and by night; by day, among the neighbours, nobody knows who it is
   - ear: the archer of the army, emw: the one who fights hand to hand. Villagers who take up arms to defend their homes stand among them.
   - a blow (p.atkT) is shown from the moment before it falls: hit in the numbers is the picture in which it lands or the arrow leaves.
   EastWarLook: the drawings keep their cloths apart by hue, so no marks are needed. The red of guard and samurai and the blue of the two soldiers take the colour of the
   people, a king has a robe of his own, a ninja a dark cloth of their own; skin, gold, leather and steel stay as drawn.
   Without assets_34.js, and until the pictures are there, everybody is drawn as before. */
const EASTWAR_SETS=new Set(['ekg','egd','esm','enj','ear','emw']);
/* a: hues from a to b, e and f how softly it ends, s: how much colour it must have, k: how much of the new colour, v: light. dark: what is nearly grey and dark (the ninja's cloth) */
const EASTWAR_RULE={ekg:{a:338,b:370,e:6,f:5,s:[.5,.66],k:.94,v:1},egd:{a:336,b:369,e:6,f:5,s:[.46,.62],k:.92,v:.98},esm:{a:322,b:369,e:10,f:6,s:[.3,.44],k:.9,v:1},enj:{a:318,b:366,e:12,f:8,s:[.24,.36],k:.85,v:1},
  ear:{a:208,b:262,e:14,f:14,s:[.08,.16],k:.85,v:1.16},emw:{a:208,b:262,e:14,f:14,s:[.08,.16],k:.85,v:1.16}};
/* the robes of kings: as drawn, and seven more; what a ninja wears: cloth, sash */
const EASTWAR_ROBE=[null,[46,66,128],[84,44,104],[28,92,78],[150,84,34],[30,84,112],[112,34,52],[70,66,84]];
const EASTWAR_NIGHT=[null,[[46,54,78],[96,104,120]],[[62,50,42],[150,104,56]],[[46,58,50],[104,122,84]],[[70,48,56],[128,70,76]],[[52,52,56],[172,160,140]]];
const EastWarLook=typeof EASTWAR_ANIMS==='undefined'?null:Object.assign(Object.create(SlaveLook),{on:true,L:new WeakMap(),T:{},M:new Map(),V:new Map(),px:0,n:0,at:-1,tT:0,c0:null,g0:null,ONE:{d:1},
  /* the soldiers of the desert and of the east share the room for painted frames */
  get CAP(){const C=SoldierLook?SoldierLook.CAP:typeof LEAN!=='undefined'&&LEAN?5e6:14e6;return Math.max(C*.45,C-(SoldierLook?SoldierLook.px:0))},
  mask(){return this.ONE},
  of(p,s){const Z=this.L.get(p),id=p.id||p.bid||1;let c;if(p.ewc!=null)c=p.ewc;else if(s==='ekg')c='r'+Math.floor(this.rnd(id,81)*EASTWAR_ROBE.length)%EASTWAR_ROBE.length;else if(s==='enj')c='n'+Math.floor(this.rnd(id,82)*EASTWAR_NIGHT.length)%EASTWAR_NIGHT.length;else{const t=Folk.tribes.get(p.tribe);c=t?t.color:'#a03c32'}
    if(Z&&Z.s===s&&Z.c===c)return Z;const v=/^(ekg|enj)$/.test(s)?0:Math.floor(this.rnd(id,83)*3),h={ekg:1.03,egd:1.02,esm:1.035,enj:.975,ear:.985,emw:1}[s],q={s,c,v,ew:1,plain:c==='r0'||c==='n0',h:h+this.rnd(id,84)*.04-(p.sex==='F'?.045:0),w:.98+this.rnd(id,85)*.045,key:s+c+v};this.L.set(p,q);return q},
  unit:c=>{const l=c[0]*.3+c[1]*.55+c[2]*.15||1;return[c[0]/l,c[1]/l,c[2]/l,l]},
  /* the colour of a people as a good dyer gives it: clear, but not loud */
  dye(c){let r=.63,g=.24,b=.2;const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(m){const v=parseInt(m[1],16);r=(v>>16)/255;g=(v>>8&255)/255;b=(v&255)/255}else if(/^hsl/.test(c||'')){const q=c.match(/[\d.]+/g).map(Number),h=q[0]/60,s=q[1]/100,l=q[2]/100,k=s*Math.min(l,1-l),f=n=>{const x=(n+h*2)%12;return l-k*Math.max(-1,Math.min(x-3,9-x,1))};r=f(0);g=f(8);b=f(4)}
    const mx=Math.max(r,g,b)||.1,mn=Math.min(r,g,b),sat=(mx-mn)/mx,k=sat>.66?.66/sat:sat>.05&&sat<.42?.42/sat:1;return[r,g,b].map(v=>(mx-(mx-v)*Math.min(k,2.2))*255)},
  rule(L){if(this.T[L.key])return this.T[L.key];const R=EASTWAR_RULE[L.s];let C,N=null;if(L.s==='ekg')C=EASTWAR_ROBE[+L.c.slice(1)]||[150,40,36];else if(L.s==='enj'){const q=EASTWAR_NIGHT[+L.c.slice(1)]||EASTWAR_NIGHT[1];C=q[1];N=this.unit(q[0])}else C=this.dye(L.c);const u=this.unit(C);
    /* red is darker than it looks: a light dye is lifted a little, a dark one sinks a little */return this.T[L.key]={R,u,f:R.v*(1+(L.v-1)*.07)*Math.max(.82,Math.min(1.34,Math.pow(u[3]/92,.3))),N}},
  bake(im,m,s,q,Q,f,L){const w=Q.w,h=Q.h,c=Q.c||1,X=f%c*w,Y=(f/c|0)*h,cv0=this.c0||(this.c0=el('canvas'));if(cv0.width<w)cv0.width=w;if(cv0.height<h)cv0.height=h;const g=this.g0||(this.g0=cv0.getContext('2d',{willReadFrequently:true}));g.clearRect(0,0,cv0.width,cv0.height);g.drawImage(im,X,Y,w,h,0,0,w,h);
    const I=g.getImageData(0,0,w,h),D=I.data,n=w*h*4,{R,u,f:F,N}=this.rule(L),s0=R.s[0],s1=R.s[1]-R.s[0];
    for(let i=0;i<n;i+=4){if(!D[i+3])continue;const r=D[i],a=D[i+1],b=D[i+2],mx=r>a?r>b?r:b:a>b?a:b,mn=r<a?r<b?r:b:a<b?a:b,d=mx-mn;if(mx<20)continue;const sat=d/mx,l=r*.3+a*.55+b*.15;let k=0;
      if(d&&sat>s0){let H=mx===r?(a-b)/d:mx===a?2+(b-r)/d:4+(r-a)/d;H*=60;if(H<0)H+=360;if(H<R.a-R.e-1)H+=360;let x=(H-R.a+R.e)/R.e,y=(R.b+R.f-H)/R.f;x=x<0?0:x>1?1:x;y=y<0?0:y>1?1:y;k=x*y*Math.min(1,(sat-s0)/s1)*R.k}
      if(k>.01){const e=l*F;D[i]=r*(1-k)+Math.min(255,u[0]*e)*k;D[i+1]=a*(1-k)+Math.min(255,u[1]*e)*k;D[i+2]=b*(1-k)+Math.min(255,u[2]*e)*k}
      if(N&&k<.5&&mx<96&&sat<.34){const z=(1-k*2)*Math.min(1,(.34-sat)/.1)*Math.min(1,(96-mx)/24)*.8,e=l*1.12;D[i]+=(N[0]*e-D[i])*z;D[i+1]+=(N[1]*e-D[i+1])*z;D[i+2]+=(N[2]*e-D[i+2])*z}}
    g.putImageData(I,0,0);return cv0}});
const EastWarriors={on:!!(EastWarLook&&EastFolk.on&&window.TREE_ASSETS&&TREE_ASSETS.beast_esm_walk),R:new Map(),
  ACT:/^(attack2?|shoot2?|defend|hurt|roll|flip|rite)$/,
  /* who is a warrior to look at just now ('' : nobody) */
  set(p){if(!this.on||p.fire||p.body||p.age<14||p.slv||p.chain||p.thrall||p.risen||p.vamp||p.role==='infant')return'';const t=Folk.tribes.get(p.tribe);if(!EastFolk.land(t))return'';
    if(p.id===t.chief&&p.sex==='M')return'ekg';if(p.rg&&p.sex==='M')return'egd';const war=p.war&&p.war.side!=='hide',s=p.sol;
    if(p.nin&&(war||EastWar.masked(p)))return'enj';if(p.sam)return war||this.armed(p)?'esm':'';
    if(s){if(!(s.full||s.out||p.away||war||Military.DUTY.test(p.state)))return'';const u=Military.unit(t,s.u);if(!u)return'';if(p.sex==='M'&&(s.rank>=6||(s.rank===4||s.rank===5)&&u.S&&u.S.length>=3))return'esm';return this.bow(p,DesertSoldiers.K[u.type])?'ear':'emw'}
    if(!war)return'';return p.skill&&p.skill.hunt>.35&&t.knows&&t.knows.bow?'ear':'emw'},
  bow(p,k){const b=Military.shoots(p);return b||k==='dss'&&!(p.sol&&p.sol.gear&&p.sol.gear.sword!=null)},
  /* at work in the field or the workshop a samurai wears what the others wear */
  armed(p){return!(p.carry>0)&&!/^(work|gather)$/.test(EastFolk.want(p,'epm'))},
  mind:p=>DesertSoldiers.mind(p),rate:()=>DesertSoldiers.rate(),
  /* which blow: an archer shoots from the knee when there is time, a ninja throws when the other is far */
  blow(p,s,M){const A=DesertFolk.A[s];if(M.a0<0)return'';const far=p.atk&&p.atk!=='melee',q=s==='ear'?(M.n||0)%3===2&&!p.run?'shoot2':'shoot':s==='enj'&&far?'shoot':A.attack2&&((M.n||0)*7+p.id)%(s==='enj'?4:3)===0?'attack2':'attack',Q=A[q];return(vt-M.a0)*Q.fps*this.rate()<Q.o.length-Q.hit+3?q:''},
  struck(p,s,M){const A=DesertFolk.A[s];if(M.h0<0)return'';const q=s==='ear'?'hurt':p.hp>.5&&((M.hn||0)+p.id)%4||p.hp>.8?'defend':'hurt',Q=A[q];return(vt-M.h0)*Q.fps*this.rate()*1.25<Q.o.length?q:''},
  trick(p,s){const k=p.trick;if(!k||s!=='enj')return'';const Q=DesertFolk.A.enj[k.k],M=this.mind(p);if(M.tr!==k.at){M.tr=k.at;M.t0=vt}return Q&&(vt-M.t0)*Q.fps*this.rate()<Q.o.length?k.k:''},
  want(p,s){const A=DesertFolk.A[s],M=this.mind(p),st=p.state;if(st==='sleep')return'sleep';if(st==='rite8'&&A.rite)return p.stT<4?'sit':'rite';const k=this.trick(p,s);if(k)return k;const b=this.blow(p,s,M);if(b&&(!p.moving||s==='enj'))return b;if(st==='kata'&&!p.moving)return this.kata(p,s,A);
    if(p.moving)return A.run&&(p.run||st==='flee')?'run':'walk';if(p.wade)return'idle';const h=this.struck(p,s,M);if(h)return h;if(s==='ekg'&&/^(throne|nobsit)$/.test(st))return p.meal?'meal':Royals.seated(p)?'sit':'idle';if(st==='eat')return A.meal?'meal':'eat';
    if(s==='ekg'&&(st==='defend'||p.war&&p.war.crit))return'defend';return DesertFolk.SIT.test(st)?'sit':'idle'},
  /* at exercise: one form after the other, with a breath between them */
  kata(p,s,A){const L=s==='enj'?['attack','idle','flip','shoot','idle','roll','attack2','idle']:s==='esm'?['attack','idle','defend','attack2','idle']:s==='ear'?['shoot','idle','shoot2','idle']:['attack','idle','defend','attack2','idle'],M=this.mind(p);if(!M.kt||vt-M.kt>12){M.kt=vt;M.ki=p.id%L.length}
    const q=L[M.ki%L.length],Q=A[q],len=q==='idle'?1.3:Q.o.length/Q.fps/this.rate()+.12;if(vt-M.kt>len){M.ki=(M.ki+1)%L.length;M.kt=vt;return L[M.ki]}return q},
  frame(Z,Q,p){const M=this.mind(p),q=Z.q,n=Q.o.length,go=(t,k)=>Q.o[Math.min(n-1,Math.max(0,Math.floor((vt-t)*Q.fps*this.rate()*(k||1))))];if(q==='rite')return go(Z.t);if(p.state==='kata')return go(M.kt);if(q==='roll'||q==='flip')return go(M.t0||Z.t);
    /* his sword before him, until there is a blow to parry */if((q==='defend'||q==='hurt')&&!(M.h0>0&&vt-M.h0<n/Q.fps))return Z.s==='ekg'?Q.o[Math.floor((vt-Z.t)*Q.fps)%n]:go(Z.t);if(q==='defend'||q==='hurt')return go(M.h0,1.25);
    /* the blow falls in the simulation at once: the picture begins three steps before it */const i=Q.hit-3+Math.floor((vt-M.a0)*Q.fps*this.rate());return Q.o[Math.max(0,Math.min(n-1,i))]},
  /* a rider: his picture for the saddle */
  seat(p){const s=this.set(p);if(!s)return null;const L=EastWarLook.of(p,s),k=L.key;let r=this.R.get(k);if(r)return r;const Q=DesertFolk.A[s].idle,sh=Sheets.need('beast_'+s+'_idle');if(!sh)return null;if(!sh.L[0]){Sheets.soon(sh);sh.top=0;return null}if(this.R.size>40)this.R.clear();
    const e=el('canvas');e.width=Q.w;e.height=Q.h;if(L.plain)e.getContext('2d').drawImage(sh.L[0],0,0,Q.w,Q.h,0,0,Q.w,Q.h);else e.getContext('2d').drawImage(EastWarLook.bake(sh.L[0],null,s,'idle',Q,0,L),0,0,Q.w,Q.h,0,0,Q.w,Q.h);
    const L2=[e];for(let i=0;i<2;i++){const a=L2[i],c=el('canvas');c.width=Math.ceil(a.width/2);c.height=Math.ceil(a.height/2);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(a,0,0,c.width,c.height);L2.push(c)}r={M:L2,D:{ax:Q.ax/Q.w,k:200/Q.h,leg:[Math.max(0,Q.ax-34)/Q.w,40/Q.w]}};this.R.set(k,r);return r},
  MOVES:(s,war)=>s==='ekg'?['walk','idle','sit','meal','liedown']:(war?['walk','run','idle',...(s==='ear'?['shoot','shoot2']:['attack','attack2']),'defend','hurt','die']:['walk','idle','run']).concat(s==='enj'&&war?['shoot','roll','flip']:[])};
if(EastWarriors.on){Object.assign(DesertFolk.A,EASTWAR_ANIMS);const mine=s=>EASTWAR_SETS.has(s);
 {const F=DesertFolk.set;DesertFolk.set=function(p){const s=this.on&&EastWarriors.set(p);if(s)return p.sol&&p.sol.mt&&p.state!=='sleep'?'':s;return F.apply(this,arguments)}}
 {const F=DesertFolk.want;DesertFolk.want=function(p,s){return mine(s)?EastWarriors.want(p,s):F.apply(this,arguments)}}
 {const F=EastFolk.place;EastFolk.place=(s,q)=>s==='ekg'&&q==='sit'?'F':F(s,q)}
 /* a blow is no slow change: one pose hardly shines through the other, and nobody gets up at leisure to parry */
 {const F=DesertFolk.step,X=EastWarriors.ACT;DesertFolk.step=function(Z,w,A){if(!mine(Z.s))return F.apply(this,arguments);const q=Z.q;if(w!==q&&(X.test(w)||X.test(q))&&!(w==='rite')&&w!=='sleep'){Z.pq=q;Z.pf=Z.f||0;Z.pt=vt-(w==='idle'||w==='defend'?.06:.1);Z.q=w;Z.r=0;Z.t=vt;Z.o0=0;Z.pos=0;return}return F.apply(this,arguments)}}
 {const F=DesertFolk.frame;DesertFolk.frame=function(Z,Q,p){return mine(Z.s)&&EastWarriors.ACT.test(Z.q)?EastWarriors.frame(Z,Q,p):F.apply(this,arguments)}}
 {const F=DesertLook.of;DesertLook.of=function(p,s){return mine(s)?EastWarLook.of(p,s):F.apply(this,arguments)}}
 {const F=DesertFolk.put;DesertFolk.put=function(g,s,q,Q,f,k,al,L){if(!L.ew)return F.apply(this,arguments);return!L.plain&&EastWarLook.put(g,s,q,Q,f,k,al,L)||Sheets.put(g,this.key(s,q),Q,f,k,al,0)}}
 {const F=DesertSoldiers.seat;DesertSoldiers.seat=function(p){return EastWarriors.seat(p)||(this.on?F.apply(this,arguments):null)}}
 /* the picture; until it is there, the clothes worn at home. Who leads a unit has the standard beside them */
 {const F=DesertFolk.paint;DesertFolk.paint=function(g,p,pc,s){if(!mine(s))return F.apply(this,arguments);const war=p.war||p.stand||p.nin&&(p.nin.job||p.state==='kata')||p.state==='drill'||p.state==='kata'||p.state==='defend';(this.ewSeen||(this.ewSeen=new Map())).set(s,this.ewSeen.get(s)||(war?1:0));if(this.seen)this.seen.delete(s);
   if(p.sol){const t=SoldierArt.flags(p);if(t)SoldierArt.standard(g,p,t,pc)}const r=F.apply(this,arguments);if(this.eastSeen)this.eastSeen.delete(s);if(r)return r;const b=s==='ekg'?'enm':p.sex==='F'?'epw':'epm';if(EastFolk.on)(this.eastSeen||(this.eastSeen=new Set())).add(b);return F.call(this,g,p,pc,b)}}
 {const F=DesertFolk.tend;DesertFolk.tend=function(){const was=this.tT||0;F.apply(this,arguments);EastWarLook.tend();if(was>vt||!this.ewSeen)return;let n=0;const S=this.ewSeen;this.ewSeen=null;for(const[s,war]of S)for(const q of EastWarriors.MOVES(s,war)){if(!this.A[s][q])continue;const k=this.key(s,q),z=Sheets.S[k];if(z)z.u=rt;else if(n<2){Sheets.need(k,1);n++}}}}
 /* the fallen keep the colour they wore */
 {const K=Folk.die;Folk.die=function(p){const s=p&&!p.dead&&!p.inside?EastWarriors.set(p):'',c=s&&EastWarLook.of(p,s).c,r=K.apply(this,arguments);if(s&&p.dead){const B=this.bodies||[];for(let i=B.length-1;i>=0&&i>B.length-4;i--)if(B[i].bid===p.id&&B[i].dsf===s){B[i].ewc=c;break}}return r}}
 DV.on('worldReset',()=>{EastWarriors.R.clear();DesertFolk.ewSeen=null});}
;
