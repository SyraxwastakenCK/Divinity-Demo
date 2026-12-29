/* ---- src/render/desert_soldiers.js ---- */
'use strict';
/* ===== The medieval soldiers of the desert =====
   Drawn by the player of this world (fifteen sheets); tools/soldierart/ made 51 movements of them (dist/assets_19.js, numbers in content/soldier_art.js).
   Only for the peoples of the desert from the Early Medieval age on, like the other clothes of these peoples (desertfolk_art.js), which draws them too:
   - dss: scouts and all who fight with the bow; dsp: spearmen, shield infantry; dsw: swordsmen, heavy infantry, champions; dsc: the chieftain: who leads the army,
     a general, the captain of a unit, a ruler who goes to war himself. Villagers who take up arms to defend their homes stand among them as spearmen and
     swordsmen. The two guards of a king keep their own armour.
   - a blow (p.atkT) is shown from the moment before it falls; a bowman lets go when the arrow flies. Who is struck takes it on the shield, or staggers.
   - SoldierLook: the headcloth and the light cloth take a colour near that of the people, as a desert dyer would make it; leather, skin and steel stay.
   - riders sit on their horses in the same clothes (soldiers.js has the horse).
   Without assets_19.js everything is drawn as before. */
const SoldierLook=typeof SOLDIER_ANIMS==='undefined'?null:Object.assign(Object.create(RoyalLook||SlaveLook),{on:true,CAP:typeof LEAN!=='undefined'&&LEAN?5e6:14e6,L:new WeakMap(),T:{},M:new Map(),V:new Map(),px:0,n:0,at:-1,tT:0,c0:null,g0:null,ONE:{d:1},HUES:{},
  mask(){return this.ONE},
  /* the colour of a people, made into a cloth of the desert: [r,g,b] at light 1 */
  dye(c){if(this.HUES[c])return this.HUES[c];let r=.7,g=.6,b=.45;const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(m){const v=parseInt(m[1],16);r=(v>>16)/255;g=(v>>8&255)/255;b=(v&255)/255}else if(/^hsl/.test(c||'')){const q=c.match(/[\d.]+/g).map(Number),h=q[0]/60,s=q[1]/100,l=q[2]/100,k=s*Math.min(l,1-l),f=n=>{const x=(n+h*2)%12;return l-k*Math.max(-1,Math.min(x-3,9-x,1))};r=f(0);g=f(8);b=f(4)}
    const l=r*.3+g*.55+b*.15||.1;let o=[r/l,g/l,b/l];/* no louder than madder, indigo or henna */const mx=Math.max(...o),mn=Math.min(...o),sat=(mx-mn)/mx,k=sat>.46?.46/sat:1;o=o.map(v=>1+(v-1)*k);return this.HUES[c]=o},
  of(p,s){let Z=this.L.get(p);const t=Folk.tribes.get(p.tribe),c=p.dsk||(t?t.color:'#b99a62');if(Z&&Z.s===s&&Z.c===c)return Z;const id=p.id||p.bid||1,q={s,c,sol:1,h:s==='dsc'?1.03+this.rnd(id,5)*.02:.975+this.rnd(id,5)*.055,w:.98+this.rnd(id,6)*.045,v:Math.floor(this.rnd(id,7)*3)};q.key=s+c+q.v;this.L.set(p,q);return q},
  bake(im,m,s,q,Q,f,L){const w=Q.w,h=Q.h,c=Q.c||1,X=f%c*w,Y=(f/c|0)*h,cv0=this.c0||(this.c0=el('canvas'));if(cv0.width<w)cv0.width=w;if(cv0.height<h)cv0.height=h;const g=this.g0||(this.g0=cv0.getContext('2d',{willReadFrequently:true}));g.clearRect(0,0,cv0.width,cv0.height);g.drawImage(im,X,Y,w,h,0,0,w,h);
    const I=g.getImageData(0,0,w,h),D=I.data,n=w*h*4,O=this.dye(L.c),K=(s==='dss'?.5:.76)+(L.v-1)*.1,V=(s==='dss'?.88:.8)+(L.v-1)*.06,ss=(a,b,x)=>{x=(x-a)/(b-a);return x<=0?0:x>=1?1:x*x*(3-2*x)};
    for(let i=0;i<n;i+=4){if(!D[i+3])continue;const r=D[i],a=D[i+1],b=D[i+2],mx=Math.max(r,a,b),mn=Math.min(r,a,b),d=mx-mn;if(mx<46||!d)continue;const sat=d/mx,l=r*.3+a*.55+b*.15;let k=0;
      if(mx===r&&a>=b){const H=(a-b)/d*60;/* the light cloth: yellower and paler than skin and leather */k=ss(25,29.5,H)*(1-ss(50,60,H))*(1-ss(.43,.52,sat))*ss(.13,.2,sat)*ss(86,128,mx)}
      if(s==='dsc'&&b>=a&&d>mx*.08){k=Math.max(k,ss(.08,.14,sat)*(b>r*.92?1:0)*.95)}
      if(k<=.01)continue;k*=K;D[i]=r*(1-k)+Math.min(255,O[0]*l*V)*k;D[i+1]=a*(1-k)+Math.min(255,O[1]*l*V)*k;D[i+2]=b*(1-k)+Math.min(255,O[2]*l*V)*k}
    g.putImageData(I,0,0);return cv0}});
const DesertSoldiers={on:!!(typeof SOLDIER_ANIMS!=='undefined'&&window.TREE_ASSETS&&TREE_ASSETS.beast_dss_walk),H:new WeakMap(),
  K:{archer:'dss',longbow:'dss',crossbow:'dss',horsearcher:'dss',scout:'dss',spearman:'dsp',shield:'dsp',lightcav:'dsp',guard:'dsp',swordsman:'dsw',heavy:'dsw',heavycav:'dsw',elite:'dsw'},
  /* '' : no soldier just now */
  set(p){if(!this.on||p.fire||p.body||p.age<14||p.slv||p.chain||p.thrall||p.risen||p.vamp||p.rg&&p.sex==='M'||p.role==='infant')return'';const t=Folk.tribes.get(p.tribe);if(!DesertFolk.land(t))return'';
    const war=p.war&&p.war.side!=='hide',s=p.sol;if(s){if(!(s.full||s.out||p.away||war||Military.DUTY.test(p.state)))return'';const u=Military.unit(t,s.u);if(!u)return'';if(p.sex==='F')return'dss';
      if(s.rank>=6||(s.rank===4||s.rank===5)&&u.S&&u.S.length>=3)return'dsc';const k=this.K[u.type];if(k)return k;return Military.shoots(p)?'dss':p.id%5<2?'dsw':'dsp'}
    if(!war)return'';if(p.id===t.chief&&p.sex==='M')return'dsc';return p.sex==='F'||p.skill&&p.skill.hunt>.6&&t.knows&&t.knows.bow&&p.id%3===0?'dss':p.nb||p.id%5<2?'dsw':'dsp'},
  /* what happened to him last: a blow of his own, a blow against him */
  mind(p){let M=this.H.get(p);if(!M){M={at:p.atkT,a0:-99,h0:-99,ph:p.hit||0,hk:'hurt'};this.H.set(p,M);if(p.atkT!=null&&W.time-p.atkT<.5&&W.time>=p.atkT)M.a0=vt}
    if(p.atkT!==M.at){M.at=p.atkT;M.a0=vt;M.n=(M.n||0)+1}const h=p.hit||0;if(h>M.ph+.01&&vt-M.h0>.5){M.h0=vt;M.hn=(M.hn||0)+1}M.ph=h;return M},
  rate(){return speed>1?Math.min(2.2,.7+speed*.3):1},
  /* where in the order of its frames the blow falls (the arrow flies) */
  at(Q,q){if(Q.i0==null)Q.i0=q==='shoot'?Math.max(0,Q.o.lastIndexOf(6)-1):Math.max(0,Q.o.indexOf(4));return Q.i0},
  blow(p,s,M){const A=DesertFolk.A[s];if(M.a0<0)return'';const q=p.atk!=='melee'&&A.shoot&&p.atk?'shoot':A.attack2&&(M.n*7+p.id)%3===0?'attack2':'attack',Q=A[q],left=Q.o.length-this.at(Q,q)+3;return(vt-M.a0)*Q.fps*this.rate()<left?q:''},
  struck(p,s,M){const A=DesertFolk.A[s];if(M.h0<0)return'';const q=A.defend&&(p.hp>.5&&(M.hn+p.id)%4||s!=='dsp'&&p.hp>.8)?'defend':'hurt',Q=A[q];return(vt-M.h0)*Q.fps*this.rate()*1.25<Q.o.length-2?q:''},
  want(p,s){const M=this.mind(p),st=p.state;if(st==='sleep')return'sleep';const b=this.blow(p,s,M);if(b&&!p.moving)return b;if(p.moving)return p.run||st==='flee'?'run':'walk';if(p.wade)return'idle';const h=this.struck(p,s,M);if(h)return h;if(st==='eat')return'eat';return DesertFolk.SIT.test(st)?'sit':'idle'},
  frame(Z,Q,p){const M=this.H.get(p),q=Z.q,n=Q.o.length;if(!M)return Q.o[0];if(q==='defend'||q==='hurt')return Q.o[Math.min(n-1,Math.max(0,Math.floor((vt-M.h0)*Q.fps*this.rate()*1.25)+1))];
    /* the blow falls in the simulation at once: the picture begins three steps before it */const i=this.at(Q,q)-3+Math.floor((vt-M.a0)*Q.fps*this.rate());return Q.o[Math.max(0,Math.min(n-1,i))]},
  /* a rider: his picture for the saddle, once for a people and a kind */
  R:new Map(),
  seat(p){const s=this.set(p);if(!s)return null;const L=SoldierLook.of(p,s),k=L.key;let r=this.R.get(k);if(r)return r;const Q=DesertFolk.A[s].idle,sh=Sheets.need('beast_'+s+'_idle');if(!sh)return null;if(!sh.L[0]){Sheets.soon(sh);sh.top=0;return null}if(this.R.size>40)this.R.clear();
    const src=SoldierLook.bake(sh.L[0],null,s,'idle',Q,0,L),e=el('canvas');e.width=Q.w;e.height=Q.h;e.getContext('2d').drawImage(src,0,0,Q.w,Q.h,0,0,Q.w,Q.h);const L2=[e];for(let i=0;i<2;i++){const a=L2[i],c=el('canvas');c.width=Math.ceil(a.width/2);c.height=Math.ceil(a.height/2);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(a,0,0,c.width,c.height);L2.push(c)}
    r={M:L2,D:{ax:Q.ax/Q.w,k:200/Q.h,leg:[Math.max(0,Q.ax-34)/Q.w,40/Q.w]}};this.R.set(k,r);return r}};
if(DesertSoldiers.on){Object.assign(DesertFolk.A,SOLDIER_ANIMS);
 const mine=s=>s&&s[1]==='s'&&s[0]==='d';
 {const S=DesertFolk.set;DesertFolk.set=function(p){const s=this.on&&DesertSoldiers.set(p);if(s)return p.sol&&p.sol.mt&&p.state!=='sleep'?'':s;return S.apply(this,arguments)}}
 {const F=DesertFolk.want;DesertFolk.want=function(p,s){return mine(s)?DesertSoldiers.want(p,s):F.apply(this,arguments)}}
 {const F=DesertFolk.frame;DesertFolk.frame=function(Z,Q,p){return mine(Z.s)&&/^(attack2?|shoot|defend|hurt)$/.test(Z.q)?DesertSoldiers.frame(Z,Q,p):F.apply(this,arguments)}}
 /* a blow is no slow change: one pose hardly shines through the other */
 {const F=DesertFolk.step;DesertFolk.step=function(Z,w,A){const q=Z.q;F.apply(this,arguments);if(mine(Z.s)&&Z.q!==q&&(/^(att|sho|def|hur)/.test(Z.q)||/^(att|sho|def|hur)/.test(q)))Z.pt=vt-.1}}
 {const F=DesertLook.of;DesertLook.of=function(p,s){return mine(s)?SoldierLook.of(p,s):F.apply(this,arguments)}}
 {const F=DesertFolk.put;DesertFolk.put=function(g,s,q,Q,f,k,al,L){if(!L.sol)return F.apply(this,arguments);return SoldierLook.put(g,s,q,Q,f,k,al,L)||Sheets.put(g,this.key(s,q),Q,f,k,al,0)}}
 {const F=DesertFolk.tend;DesertFolk.tend=function(){const was=this.tT||0;F.apply(this,arguments);SoldierLook.tend();if(was>vt||!this.solSeen)return;let n=0;const S=this.solSeen,war=this.solWar;this.solSeen=null;this.solWar=0;for(const s of S)for(const q of war?['walk','idle','run','attack','defend','hurt','attack2','shoot','die']:['walk','idle','run']){if(!this.A[s][q])continue;const z=Sheets.S[this.key(s,q)];if(z)z.u=rt;else if(n<2){Sheets.need(this.key(s,q),1);n++}}}}
 /* the picture; until it is there, the clothes the man wears at home. The captain has the standard beside him */
 {const F=DesertFolk.paint;DesertFolk.paint=function(g,p,pc,s){if(!mine(s))return F.apply(this,arguments);(this.solSeen||(this.solSeen=new Set())).add(s);if(p.war||p.state==='drill')this.solWar=1;if(this.seen)this.seen.delete(s);
   if(p.sol){const t=SoldierArt.flags(p);if(t)SoldierArt.standard(g,p,t,pc)}return F.apply(this,arguments)||F.call(this,g,p,pc,p.sex==='F'?'dpw':'dpm')}}
 /* the fallen keep the colour they fought for */
 {const K=Folk.die;Folk.die=function(p){const s=p&&!p.dead&&!p.inside?DesertSoldiers.set(p):'',t=s&&Folk.tribes.get(p.tribe),r=K.apply(this,arguments);if(s&&p.dead){const B=this.bodies||[];for(let i=B.length-1;i>=0&&i>B.length-4;i--)if(B[i].bid===p.id&&B[i].dsf===s){B[i].dsk=t?t.color:'';break}}return r}}
 DV.on('worldReset',()=>{DesertSoldiers.H=new WeakMap();DesertSoldiers.R.clear();DesertFolk.solSeen=null});}
;
