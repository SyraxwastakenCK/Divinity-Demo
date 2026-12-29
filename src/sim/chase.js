/* ---- src/sim/chase.js ---- */
'use strict';
/* ===== The hunt of people =====
   Until now each hunter went after the nearest animal alone: it smelled him coming and was gone. Now big game is hunted together.
     choice     in the morning the best hunter weighs what grazes round the settlement: how much meat, how many together, how far, how
                dangerous; a herd with only a few heads left is spared as long as there is bread
     muster     the party meets at the edge of the houses (two for deer, four for bison), each with his part: the leader, those who
                lie in wait, those who drive
     approach   in file behind the leader, to the side the wind blows to, so that nothing smells them (the wind is the sky's own)
     places     those who wait creep to a few steps before the herd and lie down; the drivers go far round it to the other side
     drive      at the leader's sign the drivers run and shout, the herd breaks away from them, past the spears of the others
     trail      a wounded animal is followed along its blood by all of them; the meat is carried home together
     snares     hares and rabbits are not run down but caught: loops on their paths, looked after every day by hunters and the young
   Every animal is a real one, every throw is a throw (people.js), and what is learned stays with those who were there. */
const CHASE_NEED={bison:4,camel:3,boar:3,horse_spotted:3,horse_saddled:3,deer:2,goat:2,sheep:2},CHASE_SMALL=/^(rabbit|hare|squirrel)$/;
const CHASE_SAY={muster:'gathering at the edge of the houses',go:'on the way, against the wind',place:'creeping to their places',drive:'driving the herd',trail:'following a blood trail'};
const Chase={
  off:0,acc:0,nid:1,stats:{n:0,ok:0,kills:0,spook:0,snares:0,caught:0,by:{}},reset(){this.acc=0;this.nid=1;this.stats={n:0,ok:0,kills:0,spook:0,snares:0,caught:0,by:{}}},
  of(p){const t=p.pty&&Folk.tribes.get(p.tribe);return t&&t.hp&&t.hp.id===p.pty&&t.hp.M[p.id]?t.hp:null},
  men(P){const L=[];for(const id in P.M){const p=Folk.byId.get(+id);if(p&&!p.dead&&p.pty===P.id)L.push(p)}return L},
  can(p,t){return p.age>=15&&p.age<58&&p.hp>.6&&p.hunger<.5&&p.thirst<.42&&p.energy>.4&&!p.sick&&!(p.preg>0)&&!p.pty&&!(p.carry>0)&&Doings.free(p)&&!p.alarm&&!p.slv&&!(p.sol&&p.sol.full&&War.of(t).length)&&/^(idle|scout|gather|chat|tend|play|hunt|roam|sticks|warm)$/.test(p.state)&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<13},
  H(t){return t.hst||(t.hst={n:0,ok:0,by:{},sn:0,last:0})},
  /* what is worth going out for */
  choose(t,p,n,far){const c=t.camp,R=far?40:21,rg=Eco.region(p.x,p.y),K={},days=Econ.days(t,t.members.size);for(const b of Eco.list){if(b.dead||b.owner||!(CHASE_NEED[b.sp.kind]||CHASE_NEED[b.spId])||b.myth||b.hid)continue;const d=Math.hypot(b.x-c.x,b.y-c.y);if(d>R||Eco.region(b.x,b.y)!==rg)continue;const o=K[b.spId]||(K[b.spId]={n:0,L:[]});o.n++;if(Folk.fair(p,t,b)&&!Eco.juv(b))o.L.push([b,d])}
    let best=null,bs=0;for(const k in K){const o=K[k],need=CHASE_NEED[k];if(!o.L.length||n<need||o.n<3&&days>1.2)continue;const h=this.H(t).by[k],luck=h?cl((h[1]+1)/(h[0]+2)*2,.5,1.4):1;for(const[b,d]of o.L){let g=0;for(const[q]of o.L)if(Math.hypot(q.x-b.x,q.y-b.y)<5)g++;const s=(PREY[k]||.5)*Math.pow(b.sp.mass,.55)*(1+Math.min(4,g)*.12)*(b.hp<.6||b.lame>W.time?1.4:1)*luck/(1+d*(far?.03:.085));if(s>bs){bs=s;best=b}}}return best&&bs>(far?.55:.35)?best:null},
  start(p,t){const H=this.H(t),c=Folk.ctx||{};if(t.hp||t.moving||W.time<(H.next||0)||c.night||c.storm||!(c.hr>=5.5&&c.hr<15)||t.siege)return false;H.next=W.time+DAY*.12;
    const L=Folk.member(t,q=>q!==p&&this.can(q,t)&&(q.role==='hunter'||q.role==='chief'&&!Royals_hunt(t)||q.skill.hunt>.4&&(q.role==='gatherer'||q.role==='woodcutter'))).sort((a,b)=>b.skill.hunt+(b.role==='hunter'?.4:0)-a.skill.hunt-(a.role==='hunter'?.4:0));/* whoever can run can drive: the party is filled up with other grown people */
    if(L.length<4)L.push(...Folk.member(t,q=>q!==p&&!L.includes(q)&&q.age<50&&q.hp>.7&&this.can(q,t)&&!q.job&&!/^(chief|healer|priest|shaman|elder|child|infant|noble|king|queen)$/.test(q.role)).slice(0,4-L.length));
    let b=this.choose(t,p,L.length+1),far=0;
    if(!b&&L.length&&t.store>t.members.size*1.1+4&&c.hr<11&&W.time-(H.farT||-1e9)>DAY*1.5&&(typeof War==='undefined'||!War.of(t).length)){b=this.choose(t,p,L.length+1,1);if(b){far=1;H.farT=W.time}}if(!b)return false;
    const need=CHASE_NEED[b.spId]||3,n=Math.min(L.length+1,Math.max(need,Math.min(b.sp.mass>6?7:5,need+1))),A=[p,...L.slice(0,n-1)],ld=A.slice().sort((x,y)=>y.skill.hunt+(y.trait.lead||.5)*.4-x.skill.hunt-(x.trait.lead||.5)*.4)[0],dv=n<=2?1:Math.max(1,Math.round(n*.45)),a=Math.atan2(b.y-t.camp.y,b.x-t.camp.x),mr=Math.min(3.5,Math.hypot(b.x-t.camp.x,b.y-t.camp.y)*.3);
    let m=null;for(const da of[0,.5,-.5,1,-1]){const x=t.camp.x+Math.cos(a+da)*mr,y=t.camp.y+Math.sin(a+da)*mr;if(Folk.ok(x,y)){m=[x,y];break}}if(!m)m=[t.camp.x+.8,t.camp.y+.8];
    const P=t.hp={id:this.nid++,k:b.spId,tgt:b.id,ld:ld.id,M:{},st:'muster',at:W.time,t0:W.time,mx:m[0],my:m[1],kill:0,n:n,w0:0,far};let d=0;for(const q of A.slice().sort((x,y)=>(x.age-30)**2-(y.age-30)**2)){const r=q===ld?'lead':d<dv?(d++,'drive'):'wait';P.M[q.id]=r;q.pty=P.id;q.gangT=0;Folk.drop&&q!==p&&Folk.drop(q);Folk.set(q,'hunt',m[0]+(Math.random()-.5)*1.6,m[1]+(Math.random()-.5)*1.2);q.tgt=b.id;q.huntT=0;/* bread and a skin of water for the day */const k=Math.min(far?1.7:.7,t.store*.1);if(k>.1&&!(q.prov>.3)){t.store-=k;q.prov=(q.prov||0)+k}q.skin=Math.max(q.skin||0,far?2:.9)}
    H.n++;this.stats.n++;const y=H.by[b.spId]||(H.by[b.spId]=[0,0]);y[0]++;const Y=this.stats.by[b.spId]||(this.stats.by[b.spId]=[0,0]);Y[0]++;t.hunt=null;return true},
  /* the hunters agree in the morning to go out, not only when somebody happens to have nothing else to do */
  call(t){const L=Folk.member(t,q=>q.role==='hunter'&&this.can(q,t));if(!L.length)return false;const d=Econ.days(t,t.members.size);if(d>6&&Math.random()<.7)return false;return this.start(L.sort((a,b)=>b.skill.hunt-a.skill.hunt)[0],t)},
  phase(P,st){P.st=st;P.at=W.time},
  herd(P){let b=Eco.byId.get(P.tgt);if(!b||b.dead||b.owner){b=null;let bd=100;const l=Folk.byId.get(P.ld);if(l)for(const q of Eco.list)if(q.spId===P.k&&!q.dead&&!q.owner){const d=(q.x-l.x)**2+(q.y-l.y)**2;if(d<bd){bd=d;b=q}}if(b)P.tgt=b.id}return b},
  spotAt(b,an,r,reg){for(const da of[0,.35,-.35,.7,-.7,1.1,-1.1]){const x=b.x+Math.cos(an+da)*r,y=b.y+Math.sin(an+da)*r;if(Folk.ok(x,y)&&Eco.region(x,y)===reg&&!(Eco.Wet&&Eco.Wet[(y|0)*W.N+(x|0)]))return[x,y]}return null},
  out(p){p.pty=0;p.stalk=0},
  end(t,P,ok,why){for(const p of this.men(P)){this.out(p);p.skill.hunt=Math.min(1,p.skill.hunt+(ok?.012:.003));if(p.state==='hunt'){Folk.done(p);p.run=0;if(!ok)p.huntT=0}}const H=this.H(t);H.next=W.time+DAY*(ok?.45:.2);t.hp=null;H.why=why;if(ok){H.ok++;(H.by[P.k]||(H.by[P.k]=[1,0]))[1]++;this.stats.ok++;(this.stats.by[P.k]||(this.stats.by[P.k]=[1,0]))[1]++}},
  /* one of the herd fell: everybody helps to carry */
  took(t,P,b){if(P.tk&&P.tk[b.id])return;(P.tk||(P.tk={}))[b.id]=1;P.kill++;this.stats.kills++;const M=this.men(P),l=Folk.byId.get(P.ld),nm=b.sp.name.toLowerCase(),H=this.H(t),c=Eco.corpses.find(q=>q.of===b.id);H.last=W.time;if(c)t.carcass=c.id;for(const p of M)Folk.note(p,'Brought down '+aAn(nm)+' together with '+(M.length-1)+(M.length===2?' other':' others'));
    if(!H.said){H.said=1;Folk.event(t,'The hunters of the '+t.name+' no longer went out one by one: '+(l?l.name:'one of them')+' set some to drive the '+nm+' and others to lie in wait, and they brought meat for days.','hunt')}
    const more=b.sp.mass>6?0:1;if(P.kill>more||P.st!=='drive'){this.end(t,P,1,'killed '+aAn(nm));if(c)for(const p of M)if(p.state==='idle'||p.state==='hunt'){Folk.set(p,'haul',c.x,c.y);p.tgt=c.id}}},
  tick(t){const P=t.hp;if(!P)return;const M=this.men(P),c=Folk.ctx||{},T=W.time-P.at;for(const p of M){if(p.state==='sleep'&&p.biv||p.state==='drink'||p.state==='seekWater'){P.at+=.5/M.length;continue}
      if(p.state!=='hunt'&&P.wk&&P.wk[p.id]&&!c.night&&p.hunger<.75&&p.thirst<.6&&/^(idle|sleep)$/.test(p.state)){delete P.wk[p.id];const b=this.herd(P);if(b){Folk.set(p,'hunt',b.x,b.y);p.tgt=b.id;p.huntT=0;P.g=null;if(P.st==='drive'||P.st==='place')this.phase(P,'go')}}
      if(p.state!=='hunt'&&p.state!=='butcher'&&p.state!=='haul'&&!(P.wk&&P.wk[p.id]))this.out(p)}
    for(const p of M)if(p.state==='sleep'&&p.biv||p.state==='drink'||p.state==='seekWater')(P.wk||(P.wk={}))[p.id]=1;const rest=M.filter(p=>p.pty&&P.wk&&P.wk[p.id]&&p.state!=='hunt').length;/* one that was hit bled to death on its way */
    if(P.fell&&P.fell.length){const a=P.fell.shift(),k=M.find(p=>p.id===P.hw[a.id])||M[0];if(k&&!(P.tk&&P.tk[a.id])){k.pty=P.id;Folk.trophy(k,t,a,'brought down');if(t.hp!==P)return}}
    const A=M.filter(p=>p.pty&&p.state==='hunt');
    if(!A.length&&rest&&W.time-P.t0<DAY*3)return;   /* they sleep by a small fire, or drink */
    if(!A.length||W.time-P.t0>DAY*(P.far?3:1.9)||c.storm&&P.st!=='trail'||c.night&&P.st==='muster'){this.end(t,P,P.kill>0,A.length?'the day was over':'the party broke up');return}
    let l=Folk.byId.get(P.ld);if(!l||l.dead||l.pty!==P.id||l.state!=='hunt'){l=A.slice().sort((a,b)=>b.skill.hunt-a.skill.hunt)[0];if(P.M[P.ld])P.M[P.ld]='wait';P.ld=l.id;P.M[l.id]='lead'}
    const b=this.herd(P);if(!b){this.end(t,P,P.kill>0,'the herd was gone');return}const rg=Eco.region(l.x,l.y);if(Eco.region(b.x,b.y)!==rg||Math.hypot(b.x-t.camp.x,b.y-t.camp.y)>(P.far?58:44)){this.end(t,P,P.kill>0,'the herd crossed to where nobody could follow');return}
    const w=Eco.wind(Eco.idx(b)),dw=Math.atan2(w[1],w[0]),D=(p,x,y)=>Math.hypot(p.x-x,p.y-y);for(const p of A){p.commit=p.stT+9;p.tgt=b.id}
    if(P.st==='muster'){if(A.every(p=>D(p,P.mx,P.my)<2.6)||T>6)this.phase(P,'go');return}
    if(P.st==='go'){const d=D(l,b.x,b.y);if(P.d0==null)P.d0=d;
      /* a herd that is moving away faster than they come nearer, or that stands behind a long way round: they do not walk after it until night, but turn back and try others */
      if(!P.far&&T>9&&d>Math.max(13,P.d0+2)){this.end(t,P,P.kill>0,'the herd drew away from them');return}
      if(!P.far&&l.path&&l.path.length&&l.state==='hunt'){let q=0,x=l.x,y=l.y;for(const s of l.path){q+=Math.hypot(s[0]-x,s[1]-y);x=s[0];y=s[1]}if(q>24+d*1.6){this.end(t,P,P.kill>0,'the way round to the herd was too long');return}}if(d<9.5&&T>.6||T>DAY*(P.far?2:1)){this.phase(P,'place');P.w0=dw;for(const p of A)p.wp=null;return}const G=this.spotAt(b,dw,7.5,rg)||[b.x,b.y];if(!P.g||Math.hypot(P.g[0]-G[0],P.g[1]-G[1])>2.5||T%8<.6||A.some(p=>!p.moving&&p.tx===p.x&&p.ty===p.y&&D(p,G[0],G[1])>3))   /* somebody stands before water or a cliff: they look for the way anew */{P.g=G;let k=0;for(const p of A){k++;const u=p===l?0:k*.55,L=Math.max(1,D(l,G[0],G[1]));let x=G[0]-(G[0]-l.x)/L*u,y=G[1]-(G[1]-l.y)/L*u;if(!Folk.ok(x,y)){x=G[0];y=G[1]}const s=p.stT;Folk.set(p,'hunt',x,y);p.stT=s;p.stalk=0;p.run=d>12?1:0}}return}
    if(P.st==='place'){const fled=b.state==='flee'||b.state==='protect';let ready=1,i=0,j=0;const wn=A.filter(p=>P.M[p.id]!=='drive').length;for(const p of A){const dr=P.M[p.id]==='drive'&&A.length>1;if(dr){/* round the herd, out of its sight, to where the wind comes from */const goal=dw+Math.PI+(j++-.5)*.5*(A.length>3?1:0),an=Math.atan2(p.y-b.y,p.x-b.x),df=Eco.angDiff(goal,an),near=Math.abs(df)<.3;const s=this.spotAt(b,near?goal:an+Math.sign(df||1)*Math.min(.55,Math.abs(df)),near?5.6:7.4,rg);p.stalk=near||D(p,b.x,b.y)<6?1:0;p.run=!near&&D(p,b.x,b.y)>6.5?1:0;if(s){p.tx=s[0];p.ty=s[1]}if(!near||D(p,b.x,b.y)>7.4)ready=0}
        else{const sp=(i++-(wn-1)/2)*.42,s=this.spotAt(b,dw+sp,4.2,rg);p.stalk=D(p,b.x,b.y)<8?1:0;p.run=0;if(s){if(D(p,s[0],s[1])>1){p.tx=s[0];p.ty=s[1];ready=0}else{p.tx=p.x;p.ty=p.y}}}}
      if(ready||T>15||fled&&T>1.5){if(fled&&!ready)this.stats.spook++;P.early=fled&&!ready?1:0;this.phase(P,'drive');for(const p of A)if(P.M[p.id]==='drive'){Social.call&&0;p.stalk=0;p.run=1}}return}
    if(P.st==='drive'||P.st==='trail'){const hurt=[];let nearD=99;const wt=A.filter(p=>P.M[p.id]!=='drive'),gx=wt.reduce((s,p)=>s+p.x,0)/(wt.length||1),gy=wt.reduce((s,p)=>s+p.y,0)/(wt.length||1);for(const q of Eco.list){if(q.spId!==P.k||q.dead||q.owner)continue;const d=Math.min(...A.map(p=>D(p,q.x,q.y)));if(d<nearD)nearD=d;if((q.bleed>.04||q.hp<.62||q.lame>W.time&&d<12)&&d<26&&Folk.fair(l,t,q))hurt.push([d,q])}
      hurt.sort((x,y)=>x[0]-y[0]);
      if(P.st==='drive'){if(T<6)for(const p of A)if(P.M[p.id]==='drive')Eco.near(p,8,q=>{if(q.spId!==P.k||q.owner||q.state==='down')return;const an=(wt.length?Math.atan2(gy-q.y,gx-q.x):P.w0)+(Math.random()-.5)*.6,x=q.x+Math.cos(an)*7,y=q.y+Math.sin(an)*7;if(Eco.walkable(x,y,q.sp)){q.aw=1.6;Eco.set(q,q.kids&&q.kids.length&&q.state==='protect'?'protect':'flee',x,y,1);q.fx=p.x;q.fy=p.y;q.think=.7}});
        if(T>9&&hurt.length){this.phase(P,'trail');return}if(T>9&&nearD>9||T>30){this.end(t,P,P.kill>0,P.early?'the herd had noticed them':'the herd broke through');if(!P.kill)Eco.near(l,14,q=>{if(q.spId===P.k)Eco.regard(q,-.02)})}return}
      if(!hurt.length||T>DAY*.6){this.end(t,P,P.kill>0,'they lost the trail');return}P.tgt=hurt[0][1].id}},
  /* what one of the party does this moment; true when it has been done here */
  work(p,t,P,dt){if(p.thirst>.8||p.hunger>.88||p.hp<.35){this.out(p);return false}
    if(P.st==='muster'||P.st==='go'||P.st==='place'){p.huntT=0;return true}
    /* spears: at the nearest of the herd that is worth it */
    let b=Eco.byId.get(p.tgt);const wait=P.M[p.id]!=='drive'&&P.st==='drive'&&W.time-P.at<6;let bs=1e9,n=null;Eco.near(p,wait?6.2:11,(q,d2)=>{if(q.spId!==P.k||q.dead||!Folk.fair(p,t,q))return;const s=Math.sqrt(d2)*(q.hp<.7||q.bleed>.04?.45:1)*(Eco.juv(q)?1.7:1);if(s<bs){bs=s;n=q}});if(n)b=n;
    if(!b||b.dead||b.spId!==P.k){if(P.st==='trail'){p.run=1;const h=Eco.byId.get(P.tgt);if(h&&!h.dead){p.tx=h.x;p.ty=h.y}}return true}
    if(wait&&!n){p.tx=p.x;p.ty=p.y;p.stalk=1;return true}p.tgt=b.id;p.huntT=0;p.fledT=0;
    const s0=p.skill.hunt,fresh=!p.cast||p.cast!==P.id,d=Math.hypot(b.x-p.x,b.y-p.y);if(wait&&d>5.4){p.tx=p.x;p.ty=p.y;return true}p.skill.hunt=Math.min(1.5,s0+(fresh&&wait?.4:.12));const cool=p.cool,h0=b.hp;this.H0.call(Folk,p,t,dt);const g=p.skill.hunt-Math.min(1.5,s0+(fresh&&wait?.4:.12));p.skill.hunt=Math.min(1,s0+Math.max(0,Math.min(.02,g)));if(p.cool>cool){p.cast=P.id;if(b.hp<h0)(P.hw||(P.hw={}))[b.id]=p.id}return true},
  /* ---------- snares ---------- */
  traps(t){const L=t.sn;if(!L||!L.length)return;for(let i=L.length-1;i>=0;i--){const s=L[i];if(W.time-s.at>DAY*4&&!s.c){L.splice(i,1);continue}if(s.c){const c=Eco.corpses.find(q=>q.id===s.c);if(!c||c.meat<.03){s.c=0;s.n=(s.n||0)+1;if(s.n>2)L.splice(i,1)}continue}
      let n=0,a=null,bd=1e9;Eco.near(s,3.6,(q,d2)=>{if(!CHASE_SMALL.test(q.spId)||q.owner||q.dead||q.hid)return;n++;if(d2<bd){bd=d2;a=q}});if(!a||Math.random()>1-Math.exp(-n*.15)||typeof Faith!=='undefined'&&Faith.spares(t,a))continue;a.x=s.x;a.y=s.y;Eco.die(a,'caught in a snare');const c=Eco.corpses.find(q=>q.of===a.id);if(c)s.c=c.id;this.stats.caught++;this.H(t).sn++;t.stats.kills[a.spId]=(t.stats.kills[a.spId]||0)+1}},
  want(p,t){return(p.role==='hunter'||p.role==='child'&&p.age>=9||p.role==='gatherer'&&p.skill.hunt>.25)&&p.hunger<.6&&p.thirst<.5&&p.energy>.35},
  mend(){if(!this.stats||typeof this.stats!=='object')this.reset();if(!this.stats.by)this.stats.by={};for(const t of Folk.tribes.values()){const P=t.hp;if(P&&(!P.M||!CHASE_SAY[P.st]||!isFinite(P.at)||!isFinite(P.t0)))t.hp=null;if(t.hp)t.hp.fell=null;if(t.hst&&(typeof t.hst!=='object'||!t.hst.by))t.hst=undefined;if(t.sn&&!Array.isArray(t.sn))t.sn=undefined;if(t.sn)t.sn=t.sn.filter(s=>s&&isFinite(s.x)&&isFinite(s.y)&&isFinite(s.at));if(t.hp)this.nid=Math.max(this.nid||1,t.hp.id+1)}for(const p of Folk.list)if(p.pty&&!this.of(p))p.pty=0},
};
/* a ruler of the later ages does not go out with every party */
function Royals_hunt(t){return(t.era||1)>=3||t.members.size>40}
{const H=Folk.hunt;Chase.H0=H;Folk.hunt=function(p,t,dt){if(p.pty&&!Chase.off){const P=t&&Chase.of(p);if(!P)p.pty=0;else if(p.state==='hunt'&&Chase.work(p,t,P,dt))return}return H.apply(this,arguments)};
 const G=Folk.goHunt;Folk.goHunt=function(p,t){if(!Chase.off&&t&&!p.pty&&Chase.can(p,t)&&(p.role==='hunter'||p.role==='chief')&&!(t.hunt&&t.foe&&t.hunt.tgt===t.foe.id)){const P=t.hp;if(P&&P.st==='muster'&&Object.keys(P.M).length<6&&Math.hypot(P.mx-p.x,P.my-p.y)<10){P.M[p.id]='wait';p.pty=P.id;p.gangT=0;Folk.set(p,'hunt',P.mx+(Math.random()-.5)*1.6,P.my+(Math.random()-.5));p.tgt=P.tgt;p.huntT=0;return}if(!P&&Chase.start(p,t))return}return G.apply(this,arguments)};
 const Y=Folk.trophy;Folk.trophy=function(p,t,b){const P=t&&p.pty&&Chase.of(p),r=Y.apply(this,arguments);if(P&&b.spId===P.k)Chase.took(t,P,b);return r};
 /* a beast close by makes people think anew what to do: whoever is on a hunt does not go off to build a house then */
 const D0=Folk.decide;Folk.decide=function(p){if(!p.pty||p.state!=='hunt'||Chase.off||!Chase.of(p))return D0.apply(this,arguments);const a=[p.tx,p.ty,p.stalk,p.run,p.tgt,p.stT,p.commit,p.huntT],r=D0.apply(this,arguments);if(!p.dead&&p.pty&&p.state!=='hunt'&&!/^(flee|defend|drink|seekWater|eat|sleep|warm|butcher|haul|carried|migrate|return|hide|fight)$/.test(p.state)&&!p.war&&!p.trip&&!p.refuge&&!(p.state==='idle'&&(p.goHome||p.hunger>.7||p.thirst>.6))){const T=p.state;Folk.set(p,'hunt',a[0],a[1]);p.stalk=a[2];p.run=a[3];p.tgt=a[4];p.stT=a[5];p.commit=a[5]+9;p.huntT=a[7]}return r};
 const U=Folk.giveUp;Folk.giveUp=function(p,t,b){if(p.pty&&Chase.of(p)){p.tgt=0;p.huntT=0;p.fledT=0;return}return U.apply(this,arguments)}}
/* loops on the paths of the hares */
Doings.add('snare',{name:'Setting a snare',commit:12,work(p,t,dt){if(!Folk.arrived(p,.8)){if(p.stT>32)Folk.done(p);return}if((p.stT%1.5)<dt)p.lunge=.12;p.atT=(p.atT||0)+dt;if(p.atT<3.2)return;p.atT=0;const L=t.sn||(t.sn=[]),s=L.find(q=>Math.hypot(q.x-p.x,q.y-p.y)<1.4);
   if(s&&s.c){const c=Eco.corpses.find(q=>q.id===s.c);s.c=0;s.at=W.time;s.n=(s.n||0)+1;if(c&&c.meat>.03){if(typeof Settle.skin==='function')Settle.skin(t,c);p.carry+=c.meat*MEAT_UNITS;p.carryKind='meat';c.meat=0;p.skill.hunt=Math.min(1,p.skill.hunt+.006);Folk.done(p);Folk.set(p,'return',t.camp.x,t.camp.y);return}}
   else if(!s&&L.length<8){L.push({x:+p.x.toFixed(2),y:+p.y.toFixed(2),at:W.time,by:p.id,c:0,n:0});Chase.stats.snares++;p.skill.hunt=Math.min(1,p.skill.hunt+.003)}Folk.done(p)},why:p=>'Sets loops on the paths of the hares, or looks what is caught in them.'});
Doings.drives.push((p,t,c)=>{if(Chase.off||!t||t.moving||c.night||c.storm||c.hr<6.5||c.hr>17||!Chase.want(p,t)||p.pty||p.carry>0||!Doings.free(p)||W.time-(p.snT||-1e9)<DAY*.4)return false;p.snT=W.time-DAY*.3;const L=t.sn||[];if(Folk.member(t,q=>q.state==='snare').length>=2)return false;
  const f=L.filter(s=>s.c&&Eco.region(s.x,s.y)===Eco.region(p.x,p.y)).sort((a,b)=>(a.x-p.x)**2+(a.y-p.y)**2-(b.x-p.x)**2-(b.y-p.y)**2)[0];let g=f?[f.x,f.y]:null;
  if(!g){const cap=Math.min(7,1+Math.ceil(t.members.size/12));if(L.length>=cap||Math.random()<.4)return false;let b=null,bs=0;Eco.near({x:t.camp.x,y:t.camp.y},p.role==='child'?9:14,(a,d2)=>{if(!CHASE_SMALL.test(a.spId)||a.owner||L.some(s=>Math.hypot(s.x-a.x,s.y-a.y)<3))return;const s=Math.random()/(1+d2*.01);if(s>bs){bs=s;b=a}});if(!b||typeof Faith!=='undefined'&&Faith.spares(t,b))return false;const h=b.home||b;g=Doings.spot(h.x,h.y,.2,1.1);if(!g||Eco.region(g[0],g[1])!==Eco.region(p.x,p.y))return false}
  p.snT=W.time;p.atT=0;Folk.set(p,'snare',g[0],g[1]);return true});
DV.on('animalDied',a=>{if(Chase.off||!a||!Folk.tribes)return;for(const t of Folk.tribes.values()){const P=t.hp;if(P&&P.hw&&P.hw[a.id]&&a.spId===P.k)(P.fell||(P.fell=[])).push({id:a.id,spId:a.spId,sp:a.sp,x:a.x,y:a.y})}});
DV.on('simStep',sd=>{if(Chase.off||!Folk.tribes)return;Chase.acc+=sd;if(Chase.acc<.5)return;Chase.acc=0;Chase.tn=(Chase.tn||0)+1;const tr=Chase.tn%40===0;for(const t of Folk.tribes.values()){if(t.hp)try{Chase.tick(t)}catch(e){console.error(e);t.hp=null}if(tr&&t.sn&&t.sn.length)Chase.traps(t);if(tr&&!t.hp&&t.members.size>9&&W.time-((t.hst||{}).last||0)>DAY*1.2)try{Chase.call(t)}catch(e){console.error(e)}}});
DV.on('worldReset',()=>Chase.reset());SAVE_MODS.Chase=[()=>Chase,'off H0 acc tn'];
{const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),f=()=>{try{Chase.mend()}catch(e){console.error(e)}};if(r&&r.then)return r.then(v=>{f();return v});f();return r}}

;
