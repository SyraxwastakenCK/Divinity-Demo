'use strict';
/* ===== The mind of the dragon =====
   A dragon is no storm. It has a character of its own (T.mind: patience, greed, pride, curiosity), it remembers what each people
   did to it, and it burns no one for being hungry or for being near.
     HUNGRY   it hunts wild beasts far from the houses, or fishes on open water. It leaves herds alone.
     CALM     it sleeps on its gold, suns itself, flies its rounds, looks at a town from high above, and visits those who worship it.
     ANGER    only for a reason, and only at the people who gave it: they drew its blood, stole its gold, did not bring what was
              promised, took back the one promised to it, make war on those it counts as its own, or live too close to its bed.
     WARNING  before it burns anyone it flies there, circles low and burns nothing. Then it waits (Wyrm.grace), longer the more
              patient it is. Whoever brings a gift in that time (appease.js) is let off; it also waits for a gift on the road.
     ATTACK   only whoever is warned and has not made it good, or has wounded it badly. It goes for what it is angry about (the
              thief's house, the stores, the towers), burns as much as it is angry, spares the rest and flies home. It is careful
              of those who have hurt it: it waits until it is whole again, and comes at night.
   Peace is possible without gifts: a people it has never harmed may simply leave it in peace. */
const WYRM_WHY={
  wound:{they:'drew its blood',sum:'they drew its blood'},
  theft:{they:'stole from under it',sum:'gold was stolen from under it'},
  debt:{they:'did not bring what they had promised',sum:'what they had promised did not come'},
  stolen:{they:'took back the one they had promised',sum:'the one promised to it was taken away'},
  war:{they:'make war on those it counts as its own',sum:'they make war on those it counts as its own'},
  near:{they:'live too close to where it sleeps',sum:'they live too close to where it sleeps'},
};
const Wyrm={
  WARN:.5,NEAR:15,
  of(T){return T.mind||(T.mind={pat:Math.random(),greed:Math.random(),pride:Math.random(),cur:Math.random(),wrath:{},why:{},warn:{},burnt:{},scar:{},looked:{},foes:{},thief:0,gr:0,guard:0})},
  /* its character in words */
  temper(T){const M=this.of(T),A=[['pat','patient','quick to anger'],['greed','greedy','careless of gold'],['pride','proud','careful'],['cur','curious','aloof']].map(([k,h,l])=>[Math.abs(M[k]-.5),M[k]>=.5?h:l]).sort((a,b)=>b[0]-a[0]);return A.slice(0,2).map(a=>a[1]).join(' and ')},
  anger(T,t){return this.of(T).wrath[t.id]||0},
  grace(T){return DAY*(7+this.of(T).pat*8)},
  /* ---------- anger, and how it goes ---------- */
  rise(T,t,v,why){if(!t||!T||T.gone||T.k!=='dragon')return 0;const M=this.of(T),w=Math.min(1.6,(M.wrath[t.id]||0)+v*(.8+M.pride*.4)),was=M.why[t.id];M.wrath[t.id]=w;if(!was||was.k!=='wound'||why==='wound')M.why[t.id]={k:why,at:W.time};T.seen[t.id]=T.seen[t.id]||W.time;if(why==='wound'||why==='theft')delete T.pact[t.id];return w},
  soothe(T,t,v){const M=this.of(T),w=M.wrath[t.id]||0;if(!w)return;const n=Math.min(.3,w-v),warned=M.warn[t.id];delete M.warn[t.id];if(T.owed)delete T.owed[t.id];if(M.thief&&(M.why[t.id]||{}).k==='theft')M.thief=0;if(n<=.05){delete M.wrath[t.id];delete M.why[t.id]}else M.wrath[t.id]=n;if(w>=this.WARN){if(T.prey===t.id&&T.go&&T.go.k==='attack'&&T.st==='fly')Titans.home(T);Folk.event(t,T.name+' took what the '+t.name+' had brought, and its anger '+(n>.05?'grew smaller':'was gone')+'. '+(warned?'It had warned them once, and they had understood.':'The fires were lit again at '+t.camp.name+'.'),'politics');DV.emit('dragonCalmed',T,t)}},
  /* a gift that is on its way */
  coming(T,t){return Appease.runs.some(r=>r.t===t.id&&r.b===T.id&&r.st!=='back')},
  /* may it burn them now? */
  ready(T,t){if(T.pact[t.id]||this.coming(T,t))return false;const M=this.of(T),w=M.wrath[t.id]||0,q=M.why[t.id];if(w<this.WARN)return false;return w>=1&&q&&q.k==='wound'||!!M.warn[t.id]&&W.time>=M.warn[t.id]},
  reach(T,t){return!t.gone&&Math.hypot(t.camp.x-T.lair.x,t.camp.y-T.lair.y)<95},
  /* those it is burning now; anyone else has nothing to fear */
  raging(T){return T.st==='circle'||T.st==='land'||T.st==='fight'||!!T.br},
  foe(T,q){return q.slay===T.id||q.burg===T.id&&q.burgS===2||(this.of(T).foes[q.tribe]||0)>W.time},
  /* they burned once, or have sworn to give it nothing: from such a people the bravest may go out to kill it */
  grudge(T,t){const b=this.of(T).burnt[t.id],P=Appease.P[t.id];return b!=null&&W.time-b<YEAR*12||!!P&&P.b===T.id&&P.k==='defy'&&this.anger(T,t)>.1},
  /* ---------- what to do when it wakes ---------- */
  plan(T){const M=this.of(T),K=TITANS.dragon,L=[...Folk.tribes.values()].filter(t=>this.reach(T,t)),by=(a,b)=>this.anger(T,b)-this.anger(T,a);
    /* wounds first: a hurt beast stays in bed */
    if(T.hp<K.max*.4)return this.stay(T,1.5+Math.random()*2);
    const A=L.filter(t=>this.ready(T,t)).sort(by)[0];
    if(A){const s=M.scar[A.id]||0,hr=hourAt();if(T.hp<K.max*(.85-M.pride*.25))return this.stay(T,.6+Math.random());if(s>3&&hr>5&&hr<21&&M.pride<.8)return this.stay(T,.12);return this.attack(T,A)}
    const B=L.filter(t=>!T.pact[t.id]&&!M.warn[t.id]&&this.anger(T,t)>=this.WARN&&!this.coming(T,t)).sort(by)[0];if(B)return this.setoff(T,'warn',B.camp.x,B.camp.y,{t:B.id});
    /* a little hunger can wait: now and then it goes about other things first */if(T.hunger>.45&&(T.hunger>.8||Math.random()<.7)){const g=this.game(T);if(g)return this.setoff(T,'game',g.x,g.y,{id:g.id});const s=this.water(T);if(s)return this.setoff(T,'fish',s[0],s[1])}
    const own=L.filter(t=>{const P=Appease.P[t.id];return P&&P.b===T.id&&P.pat});if(own.length&&Math.random()<.35){const t=Doings.pick(own);return this.setoff(T,'visit',t.camp.x,t.camp.y,{t:t.id})}
    if(Math.random()<.2+M.cur*.5){const t=L.filter(t=>t.members.size>=6&&W.time-(M.looked[t.id]==null?-1e9:M.looked[t.id])>YEAR*4).sort((a,b)=>b.members.size-a.members.size)[0];if(t)return this.setoff(T,'look',t.camp.x,t.camp.y,{t:t.id})}
    if(Math.random()<.5){const q=this.sunny(T);if(q)return this.setoff(T,'bask',q[0],q[1])}
    for(let k=0;k<20;k++){const a=Math.random()*6.283,r=14+Math.random()*26,x=T.lair.x+Math.cos(a)*r,y=T.lair.y+Math.sin(a)*r;if(x>8&&y>8&&x<W.N-8&&y<W.N-8)return this.setoff(T,'round',x,y)}
    return this.stay(T,1)},
  stay(T,days){if(T.st==='sleep'){T.until=W.time+DAY*days;T.hunger=Math.min(T.hunger,.9)}else Titans.home(T)},
  setoff(T,k,x,y,o){T.go=Object.assign({k,at:W.time},o||{});T.prey=k==='warn'||k==='attack'?o.t:0;T.tx=cl(x,4,W.N-5);T.ty=cl(y,4,W.N-5);T.took=0;T.st='fly';T.stT=0;T.mark=null;T.cx=null},
  /* big wild beasts, where nobody lives */
  game(T){let b=null,s=0;const near=(x,y)=>{const n=Doings.nearest(x,y);return n?n.d:99};for(const a of Eco.list){if(a.dead||a.owner||a.myth||a.fam||a.were||a.apx||a.sp.fly||a.sp.mass<.5)continue;const d=Math.hypot(a.x-T.lair.x,a.y-T.lair.y);if(d>75||!Folk.ok(a.x,a.y))continue;const v=Math.min(3,a.sp.mass)*1.2-d*.03+3+Math.random();if(v>s&&near(a.x,a.y)>15){s=v;b=a}}return b},
  water(T){for(let k=0;k<60;k++){const a=Math.random()*6.283,r=8+Math.random()*60,x=T.lair.x+Math.cos(a)*r,y=T.lair.y+Math.sin(a)*r;if(x<6||y<6||x>W.N-7||y>W.N-7)continue;if(W.H[(y|0)*W.N+(x|0)]<W.sea){const n=Doings.nearest(x,y);if(!n||n.d>12)return[x,y]}}return null},
  sunny(T){let b=null,s=0;for(let k=0;k<30;k++){const q=Doings.spot(T.lair.x,T.lair.y,7,30);if(!q)continue;const n=Doings.nearest(q[0],q[1]);if(n&&n.d<18)continue;const v=(Eco.Ac[(q[1]|0)*W.N+(q[0]|0)]||0)+Math.random()*.5+.01;if(v>s){s=v;b=q}}return b},
  /* how much it burns: one breath for a small wrong, three for a great one (Titans.dragon counts three fires to a breath) */
  attack(T,t){const M=this.of(T),w=this.anger(T,t),q=(M.why[t.id]||{k:'debt'}).k,air=T.z>.6;this.setoff(T,'attack',t.camp.x,t.camp.y,{t:t.id,why:q,max:w<.8?3:w<1.2?6:9});if(air&&Math.hypot(t.camp.x-T.x,t.camp.y-T.y)<9){T.st='circle';T.burns=0;T.ca=Math.random()*6.283}
    Folk.event(t,T.name+' rose against '+t.camp.name+': '+WYRM_WHY[q].sum+(M.warn[t.id]?', and the warning had not been heeded.':'.'),'dark')},
  /* does it come down to take something? only for what it is owed, or out of greed, and not among many bows */
  down(T,t){const g=T.go;if(!g||g.k!=='attack')return true;const bows=Folk.member(t,p=>!p.inside&&Military.shoots(p)&&Math.hypot(p.x-T.x,p.y-T.y)<9).length;return(/^(theft|debt|stolen)$/.test(g.why)||this.of(T).greed>.7)&&T.hp>TITANS.dragon.max*.55&&bows<8},
  /* it has had its answer: most of the anger is spent */
  paid(T,t){const M=this.of(T),g=T.go;if(!t||!g||g.paid)return;g.paid=1;M.burnt[t.id]=W.time;delete M.warn[t.id];M.wrath[t.id]=Math.min(.25,(M.wrath[t.id]||0)*.2);M.thief=0;if(!T.took&&T.burns){Folk.event(t,T.name+' burned what it had come for at '+t.camp.name+', touched nothing else, and flew home.','tragedy');Titans.deal(T,t)}},
  /* what it aims at, by the reason */
  mark(T,t){const g=T.go,M=this.of(T),B=Settle.of(t).filter(b=>b.done&&!b.abandoned&&!b.natural&&!(b.blaze>0)&&b.kind!=='field'&&Math.hypot(b.x-T.cx,b.y-T.cy)<14);if(!g||!B.length)return null;const cat=b=>(SHELTER[b.kind]||{}).cat;
    if(g.why==='theft'){const p=Folk.byId.get(M.thief),h=p&&p.home&&B.find(b=>b.id===p.home);if(h)return h}
    const F={wound:b=>/tower|barrack|armou?ry|garrison|fort|gate|smith/.test(b.kind)||cat(b)==='military',theft:b=>cat(b)==='storage'||/market|treasur|mint/.test(b.kind),debt:b=>cat(b)==='storage'||/market|treasur|mint/.test(b.kind),stolen:b=>/temple|shrine|altar|sanct/.test(b.kind)||cat(b)==='storage',war:b=>/tower|barrack|armou?ry|garrison|palace|hall/.test(b.kind),near:()=>true}[g.why],L=F?B.filter(F):[];
    if(g.why==='near')return B.sort((a,b)=>Math.hypot(a.x-T.lair.x,a.y-T.lair.y)-Math.hypot(b.x-T.lair.x,b.y-T.lair.y))[0];
    return Doings.pick(L.length?L:B)},
  /* ---------- the warning ---------- */
  warned(T,t){const M=this.of(T),q=(M.why[t.id]||{k:'debt'}).k,P=Appease.P[t.id];M.warn[t.id]=W.time+this.grace(T);Folk.event(t,T.name+' circled three times over '+t.camp.name+' and burned nothing. Everyone understood: '+WYRM_WHY[q].sum+'.','dark');for(const p of Folk.member(t))if(!p.inside&&p.age>3)Psyche.feel(p,'fear',.25);
    DV.emit('dragonWarns',T,t,q);
    if(P&&P.b===T.id&&APPEASE[P.k].every){P.next=W.time;P.tries=0;return}
    if(P)P.not=Object.assign(P.not||{},{leave:W.time+YEAR*6,[P.k]:W.time+YEAR*2});const c=Appease.choose(t,T,'After the warning:');if(c)c.next=W.time},
  /* ---------- in the air and on the ground, in peace ---------- */
  live(T,dt,slow){const K=TITANS.dragon,g=T.go;switch(T.st){
      case'fly':if(Titans.rising(T,dt))return;T.z=Math.min(3.4,T.z+dt*1.3);if(Titans.go(T,dt,true,Titans.pace(T,dt,K.spd))){T.stT=0;T.st=g.k==='game'?'graze':g.k==='bask'?'bask':'soar';T.ca=Math.random()*6.283;T.cx=T.tx;T.cy=T.ty;T.gT=0}return;
      case'soar':{const z=g.k==='warn'?1.7:g.k==='fish'?(T.stT%6>4?.75:1.7):3,r=g.k==='warn'?5:g.k==='fish'?4:7;T.ca+=dt*(g.k==='warn'?.75:.5);T.tx=T.cx+Math.cos(T.ca)*r;T.ty=T.cy+Math.sin(T.ca)*r*.8;T.z+=(z-T.z)*Math.min(1,dt*.8);Titans.go(T,dt,true,3.7);if(T.stT<(g.k==='warn'?25:g.k==='fish'?14:13))return;
        const t=Folk.tribes.get(g.t),M=this.of(T);if(g.k==='warn'&&t&&!T.pact[t.id]&&!this.coming(T,t))this.warned(T,t);else if(g.k==='look'&&t){M.looked[t.id]=W.time;Titans.see(T)}else if(g.k==='fish')T.hunger=Math.max(0,T.hunger-.45);
        else if(g.k==='visit'&&t){for(const p of Folk.member(t))if(p.mood)Psyche.feel(p,'joy',.12);Doings.say(t,'dragonvisit',YEAR*5,T.name+' flew slowly over '+t.camp.name+'. The '+t.name+' went out of their houses and lifted up their children to see.','faith')}
        Titans.home(T);return}
      case'graze':{if(g.k!=='game'){Titans.home(T);return}if(T.z>0){const a=Eco.byId.get(g.id);if(a&&!a.dead&&Math.hypot(a.x-T.x,a.y-T.y)<14&&Folk.ok(a.x,a.y)){T.tx=a.x;T.ty=a.y}T.z=Math.max(0,T.z-dt*(T.z<1?.95:1.9));Titans.go(T,dt,true,T.z<1?2.6:3.4);T.gT=0;return}
        T.gT+=dt;if(slow&&(g.n||0)<3&&T.gT>.4+(g.n||0)*2){g.n=(g.n||0)+1;let best=null;Eco.near(T,3.6,a=>{if(!a.dead&&!a.fly&&!a.fam&&!a.owner&&!a.myth&&!a.were&&(!best||a.sp.mass>best.sp.mass))best=a});if(best){T.smash=vt;Eco.die(best,'dragon',null);const i=Eco.corpses.findIndex(c=>c.of===best.id);if(i>=0&&best.sp.mass<4)Eco.corpses.splice(i,1);T.hunger=Math.max(0,T.hunger-.3-best.sp.mass*.12)}}
        if(T.gT>7){/* it was quicker than the dragon: next time */if(T.hunger>.45)T.hunger-=.1;Titans.home(T)}return}
      case'bask':if(T.z>0){T.z=Math.max(0,T.z-dt*(T.z<1?.95:1.6));Titans.go(T,dt,true,T.z<1?1:2.4);T.stT=0;return}if(T.stT>DAY*.35)Titans.home(T)}},
  /* asleep it still hears */
  guard(T){const M=this.of(T);if(W.time<M.guard)return;let q=null;Folk.near({x:T.lair.x,y:T.lair.y,id:0},3.6,p=>{if(!p.dead&&!p.apx&&!p.slay&&!p.burg&&p.age>=5&&!p.risen)q=q||p});if(!q)return;M.guard=W.time+DAY*3;const t=Folk.tribes.get(q.tribe);Folk.near({x:T.lair.x,y:T.lair.y,id:0},5,p=>{if(p.apx||p.slay||p.burg||p.dead)return;const d=Math.hypot(p.x-T.x,p.y-T.y)||1;Folk.set(p,'flee',cl(p.x+(p.x-T.x)/d*9,2,W.N-3),cl(p.y+(p.y-T.y)/d*9,2,W.N-3),1);p.commit=5;p.fleeWhy='dread';Psyche.feel(p,'fear',.3)});
    if(t&&!T.pact[t.id]){this.rise(T,t,.06,'near');Doings.say(t,'dragoneye',YEAR*4,q.name+' came too close to where '+T.name+' sleeps. It opened one eye, and that was enough.','dark')}},
  /* ---------- once a day ---------- */
  daily(){for(const T of Titans.live('dragon')){const M=this.of(T),f=Math.pow(.5,DAY/(YEAR*3));
      for(const id in M.wrath){const t=Folk.tribes.get(+id),q=M.why[id];if(!t){for(const k of['wrath','why','warn','burnt','scar','looked','foes'])delete M[k][id];continue}
        if(!M.warn[id])M.wrath[id]*=f;else if(T.pact[id])delete M.warn[id];if(M.wrath[id]<.04){delete M.wrath[id];delete M.why[id];delete M.warn[id]}
        /* something to see to: it does not sleep on it */
        if(T.st==='sleep'&&this.reach(T,t)&&T.hp>TITANS.dragon.max*.5&&(this.ready(T,t)||M.wrath[id]>=this.WARN&&!M.warn[id]&&!T.pact[id]&&!this.coming(T,t)))T.until=Math.min(T.until,W.time+DAY*(.1+Math.random()*.8))}
      for(const id in M.scar)M.scar[id]*=.992;
      for(const t of Folk.tribes.values()){if(t.moving||T.pact[t.id]||t.members.size<6)continue;if(Math.hypot(t.camp.x-T.lair.x,t.camp.y-T.lair.y)<this.NEAR&&this.anger(T,t)<.7&&!M.warn[t.id])this.rise(T,t,.03,'near')}
      this.temptation(T,M)}},
  /* gold that lies under a sleeping dragon is still gold */
  temptation(T,M){if(T.st!=='sleep'||T.gold<5||M.thief||Math.random()>.012||Folk.list.some(p=>p.burg===T.id))return;const n=Doings.nearest(T.lair.x,T.lair.y,t=>t.members.size>=10&&T.seen[t.id]&&!t.moving&&!War.of(t).length);if(!n||n.d>60)return;const p=Folk.member(n.t,p=>Doings.free(p)&&!p.slay&&p.age>=16&&p.age<45&&p.hp>.75&&p.hunger<.5&&p.id!==n.t.chief&&(p.trait.brave||.5)>.6&&((p.trait.kind||.5)<.5||p.crimes>0||(p.trait.curiosity||.5)>.75)).sort((a,b)=>b.trait.brave-a.trait.brave)[0];if(p)this.burgle(p,T)},
  burgle(p,T){p.burg=T.id;p.burgS=1;p.burgG=0;p.burgT=W.time;p.bread=1.6;Folk.done(p);Folk.note(p,'Went up alone to where '+T.name+' sleeps')},
  /* the hand in the gold */
  grab(p,t,T){const M=this.of(T),g=Math.min(T.gold*.35,2+Math.random()*3);T.gold-=g;p.burgG=g;p.burgS=2;p.carry=1;p.carryKind='gold';M.thief=p.id;Folk.done(p);const quiet=(p.trait.tact||.5)*.5+.3>Math.random();this.rise(T,t,quiet?.6:.75,'theft');Folk.note(p,'Took gold from under '+T.name);DV.emit('dragonTheft',T,t,p);
    if(quiet){T.until=Math.min(Math.max(T.until,W.time+DAY),W.time+DAY*3);Folk.event(t,p.name+' of the '+p.clan+' put a hand into the gold of '+T.name+' while it slept, and got away. It will count it when it wakes.','fame')}
    else{T.until=W.time+DAY*.1;Folk.event(t,p.name+' of the '+p.clan+' reached into the gold of '+T.name+', and a coin fell. It opened its eyes, and looked at '+Doings.him(p)+' for a long time.','dark')}},
  /* what the panel says it is about */
  doing(T){const g=T.go,t=g&&Folk.tribes.get(g.t),at=t?t.camp.name:'';switch(T.st){case'sleep':return'asleep on its gold'+(T.hp<TITANS.dragon.max*.6?', and its wounds are closing':'');case'fly':return!g?'in the air':({warn:'flies to warn '+at,attack:'flies against '+at,game:'goes hunting in the wild',fish:'goes fishing on open water',look:'is curious about '+at,visit:'visits those who worship it',bask:'looks for a warm rock',round:'flies its round'})[g.k]||'in the air';case'soar':return!g?'circles':({warn:'warns '+at+': it circles and burns nothing',fish:'is fishing',look:'looks at '+at+' from high above',visit:'flies slowly over those who worship it',round:'flies its round'})[g.k]||'circles';case'graze':return'eats what it has caught';case'bask':return'lies in the sun';case'circle':return'burns '+(at||'a town');case'land':return'takes what it came for';case'home':return'flies home';case'settle':return'comes down on its gold';case'fight':return'defends itself';case'claim':return'comes for what it was brought'}return T.st},
  /* how it stands with a people */
  stand(T,t){const M=this.of(T),w=this.anger(T,t),q=M.why[t.id],why=q?WYRM_WHY[q.k].sum:'';if(T.prey===t.id&&T.go&&T.go.k==='attack')return['burns them: '+why,3];if(this.coming(T,t))return['waits: they are on their way to it with a gift',1];if(T.pact[t.id])return['at peace with them for '+Divine.span(T.pact[t.id]-W.time),0];if(M.warn[t.id])return[(W.time<M.warn[t.id]?'has warned them, and will wait '+Divine.span(M.warn[t.id]-W.time)+' for a gift: ':'has waited long enough: ')+why,2];if(w>=this.WARN)return['is angry, and will warn them: '+why,2];if(w>.1)return['has not forgotten: '+why,1];const P=Appease.P[t.id];return[P&&P.b===T.id&&P.pat?'counts them as its own':'has nothing against them',0]},
};
/* living beside it, without gifts, as long as it has no reason to be angry */
APPEASE.leave={name:'Leaving it in peace',every:0,does:(t,T)=>'keep away from the lair of '+T.name+', and it leaves them alone'};
{const Wt=Appease.weights;Appease.weights=function(t,T){const w=Wt.apply(this,arguments),M=T&&T.k==='dragon'&&Wyrm.of(T),P=this.P[t.id],a=M?Wyrm.anger(T,t):1;w.leave=M&&a<.25&&M.burnt[t.id]==null&&!(P&&P.not&&P.not.leave>W.time)?.9:0;return w};
 const Te=Appease.tell;Appease.tell=function(t,T,P,why){if(P.k!=='leave')return Te.apply(this,arguments);const ch=Folk.byId.get(t.chief);Folk.event(t,(why?why+' ':'')+(ch?ch.name:'The elders')+' of the '+t.name+' had it told in every house: no one goes near the mountain of '+T.name+', no one points a bow at it, and no one takes what is its own.','politics');DV.emit('dragonPeace',T,t)};
 /* whoever leaves it in peace has to think again when it is angry with them */
 const Da=Appease.daily;Appease.daily=function(){for(const id in this.P){const P=this.P[id],t=Folk.tribes.get(+id),T=P&&P.k==='leave'&&this.beast(P.b);if(t&&T&&Wyrm.anger(T,t)>=Wyrm.WARN){P.not.leave=W.time+YEAR*6;const c=this.choose(t,T,WYRM_WHY[(Wyrm.of(T).why[t.id]||{k:'near'}).k].sum.replace(/^./,q=>q.toUpperCase())+'.');if(c)c.next=W.time}}return Da.apply(this,arguments)};
 const Wr=Appease.wrath;Appease.wrath=function(t,T,P){const r=Wr.apply(this,arguments);Wyrm.rise(T,t,.65+.15*Math.min(3,P&&P.miss||1),P&&P.k==='worship'?'stolen':'debt');return r};
 const Do=Appease.done;Appease.done=function(R,t,T){const lost=R.lost,r=Do.apply(this,arguments);if(!lost&&t&&T)Wyrm.soothe(T,t,{worship:1.3,relic:1.5,word:1,gold:.6+Wyrm.of(T).greed*.7,goods:.7,cattle:.8}[R.k]||.7);return r};
 const No=Appease.noshow;Appease.noshow=function(R,t,T){const r=No.apply(this,arguments);if(t&&T)Wyrm.soothe(T,t,.6);return r};
 const Fr=Doings.free;Doings.free=function(p){return Fr.call(this,p)&&!p.burg}}
{const H=Titans.hunt;Titans.hunt=function(T,away){if(T.k!=='dragon'||away)return H.apply(this,arguments);if(T.set){const e=Folk.tribes.get(T.set);if(e&&!T.pact[e.id]&&Wyrm.ready(T,e))return Wyrm.attack(T,e)}return Wyrm.plan(T)};
 const Ho=Titans.home;Titans.home=function(T){if(T.k==='dragon'&&T.go&&T.go.k==='attack'&&!T.go.paid&&(T.took||T.burns&&(T.st==='circle'||T.st==='land')))Wyrm.paid(T,Folk.tribes.get(T.go.t));const r=Ho.apply(this,arguments);if(T.k==='dragon')T.go=null;return r};
 const Ai=Titans.aim;Titans.aim=function(T,t){const b=t&&T.go&&T.go.k==='attack'&&Wyrm.mark(T,t);if(!b)return Ai.apply(this,arguments);const x=b.x+(Math.random()-.5)*.5,y=b.y+(Math.random()-.5)*.5,d=3;let dir=(T.x-T.y)-(x-y)>0?-1:1;if(x-dir*d<2||y+dir*d<2||x-dir*d>W.N-3||y+dir*d>W.N-3)dir=-dir;return{x,y,dir,hx:x-dir*d,hy:y+dir*d,until:W.time+7}};
 const D=Titans.dragon;Titans.dragon=function(T,dt,slow){const K=TITANS.dragon,st=T.st;
   if(!T.mind){Wyrm.of(T);/* a world from before it had a mind, in the middle of a raid */if(/^(fly|circle|land)$/.test(st)&&!T.go){this.home(T);return}}
   if(st==='fly'&&T.go&&T.go.k!=='attack'||st==='soar'||st==='graze'||st==='bask'){if(!T.go){this.home(T);return}return Wyrm.live(T,dt,slow)}
   if(st==='sleep'&&slow&&Math.random()<.2)Wyrm.guard(T);
   if(st==='circle'&&T.go&&!T.br){const M=Wyrm.of(T),t=Folk.tribes.get(T.prey);
     if(t&&T.pact[t.id]){this.home(T);return}
     if(T.hp<K.max*(.62-M.pride*.25)){if(t)M.scar[t.id]=(M.scar[t.id]||0)+2;this.home(T);return}}
   const r=D.apply(this,arguments);
   /* it fought away from home: it does not lie down among strangers */
   if(st==='fight'&&T.st==='sleep'&&Math.hypot(T.x-T.lair.x,T.y-T.lair.y)>2)this.home(T);
   return r};
 const Hu=Titans.hurt;Titans.hurt=function(T,v,p){const st=T.st,was=T.gone,r=Hu.apply(this,arguments);if(T.k!=='dragon'||T.gone||was||!p)return r;const t=Folk.tribes.get(p.tribe);if(!t)return r;const M=Wyrm.of(T);M.foes[t.id]=W.time+DAY*.6;M.scar[t.id]=(M.scar[t.id]||0)+v;const w=Wyrm.rise(T,t,.1+v*.35,'wound');
   if((st==='bask'||st==='graze')&&T.z<.3){T.st='fight';T.stT=0;T.go=null}else if(/^(soar|fly)$/.test(st)&&T.go&&T.go.k!=='attack'&&w>=1&&T.hp>TITANS.dragon.max*.6)Wyrm.attack(T,t);return r};
 /* nobody runs from a dragon that only flies by, and nobody shoots at it, but those who have sworn to */
 const Aw=Titans.awe;Titans.awe=function(T){if(T.k!=='dragon'||Wyrm.raging(T))return Aw.apply(this,arguments);if(T.st==='sleep')return;
   if(T.z>1.4)return;Folk.near(T,T.z>.6?3:4.5,q=>{if(q.inside||q.dead||q.war||q.risen||q.age<3||q.slay||q.apx||q.shape||T.pact[q.tribe])return;const P=Appease.P[q.tribe],d=Math.hypot(q.x-T.x,q.y-T.y)||1;
      if(P&&P.b===T.id&&P.k==='defy'&&q.age>=16&&Military.shoots(q)&&q.trait.brave>.7){if((q.tiT||0)<W.time){q.tiT=W.time+3;q.lunge=.35;q.atk='bow';q.atkT=W.time;if(typeof PeopleArt!=='undefined'&&Eco.box)PeopleArt.spear(q.x,q.y,T.x,T.y-T.z*.4,1,1);if(Math.random()<.35)this.hurt(T,.1+Math.random()*.16,q)}return}
      if(P&&P.b===T.id&&P.pat)return;if(q.state!=='flee'||q.stT>2){Folk.set(q,'flee',cl(q.x+(q.x-T.x)/d*7,2,W.N-3),cl(q.y+(q.y-T.y)/d*7,2,W.N-3),1);q.commit=4;q.fleeWhy='dread';Psyche.feel(q,'fear',.15)}});
   if(T.z<.6&&T.st!=='graze')Eco.near(T,4,a=>{if(!a.dead&&!a.fly&&a.state!=='flee'&&!a.fam&&!a.apx){const d=Math.hypot(a.x-T.x,a.y-T.y)||1;Eco.set(a,'flee',cl(a.x+(a.x-T.x)/d*8,2,W.N-3),cl(a.y+(a.y-T.y)/d*8,2,W.N-3),1)}})}}
/* the thief */
Doings.add('burgle',{name:'Going to steal from the dragon',commit:1.6,work(p,t){const T=Appease.beast(p.burg);if(!T||!t){p.burg=0;Folk.done(p);return}if(Eco.atWater(Folk.idx(p)))p.thirst=Math.min(p.thirst,.05);if(p.hunger>.45&&p.bread>0){const k=Math.min(p.bread,p.hunger-.1);p.bread-=k;p.hunger-=k}if(p.burgS===1&&T.st==='sleep'&&Math.hypot(p.x-T.lair.x,p.y-T.lair.y)<2.2)Wyrm.grab(p,t,T);else if(p.stT>2)Folk.done(p)},why:p=>{const T=Appease.beast(p.burg);return!T?'':p.burgS===2?'Runs home with gold that belongs to '+T.name+'.':'Has heard how much gold lies under '+T.name+', and that it sleeps.'}});
Doings.drive((p,t)=>{if(!p.burg)return false;const T=Appease.beast(p.burg),end=()=>{p.burg=0;p.burgS=0;p.burgG=0;if(p.carryKind==='gold')p.carry=0;return false};if(!T||!t||p.war||p.hp<.25||W.time-p.burgT>DAY*8)return end();if(p.burgS===2){if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<5){const g=p.burgG||0;t.res.gold=(t.res.gold||0)+g*.6;p.wealth=(p.wealth||0)+g;Folk.event(t,p.name+' came home to '+t.camp.name+' with gold that nobody had given '+Doings.him(p)+'.','fame');Psyche.fame(p,.4,'stealing from '+T.name);return end()}Folk.set(p,'burgle',t.camp.x,t.camp.y,p.energy>.2?1:0);return true}
  if(p.thirst>.8||p.hunger>.85)return false;if(T.st!=='sleep')return end();const s=Folk.ok(T.lair.x+1.2,T.lair.y+.6)?[T.lair.x+1.2,T.lair.y+.6]:[T.lair.x,T.lair.y];if(p.state!=='burgle'||p.stT>2)Folk.set(p,'burgle',s[0],s[1],0);return true});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;if((Wyrm.acc=(Wyrm.acc||0)+sd)>=DAY){Wyrm.acc-=DAY;if(Titans.list.length)Wyrm.daily()}});
