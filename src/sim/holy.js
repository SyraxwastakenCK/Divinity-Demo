/* ---- src/sim/holy.js ---- */
'use strict';
/* ===== The White Stag, the curse, and the Night Wolf =====
   The White Stag and the Night Wolf are two of the legends (providence.js). Here is what is between them:
     The stag     comes into the world by itself now and then, or by the god's hand. Beasts do not touch it. Hunters who see it have
                  to decide: a hungry people under a proud ruler may dare, a devout one never will. Killed, it is not meat: it
                  kneels, rises, and goes up into the sky (a "carcass" with holy=1, drawn by render/holy_art.js).
     The curse    whoever killed it brings a curse on their whole people (Holy.curses): their game grows shy, what grows round their
                  houses withers a little, their neighbours turn away from them, they are afraid at night; and the Night Wolf haunts
                  them. It ends when enough of them have been taken (the price; a rite of atonement halves what is left of it),
                  or after three years. A wolf that is slain comes again while the curse lasts, but the price is lower for it.
     The wolf     eats the flesh of people and nothing else: no animal, no carcass. Its hunger is real. By day it sleeps in a den far
                  from people; at night it goes round the houses, stalks someone who is out, leaps, bites, eats, and is gone before
                  morning. Fires, company and walls help; if it finds no one for some nights it comes to a door, and walls that it
                  cannot pass it passes as mist. Those with spears can hurt it and drive it off, and heroes can kill it.
                  Without a curse it haunts whichever people is nearest.
   State: Holy {curses, next, stats}; what the wolf is doing is kept with its legend (Providence.leg[..].w). Both are saved. */
const HOLY={price:p=>cl(Math.round(p*.1),2,7),years:3,rest:.4,den:[13,22],night:h=>h>=19.2||h<5.4,leapHit:.8,biteHit:.5,leapT:1.5,biteT:1.8,reach:1.25};
const Holy={
  curses:[],next:0,stats:{slain:0,taken:0,nights:0,driven:0,doors:0,mist:0,wolf:0,bodies:0,lifted:0},
  reset(){this.curses=[];this.next=0;this.acc=0;this.stats={slain:0,taken:0,nights:0,driven:0,doors:0,mist:0,wolf:0,bodies:0,lifted:0}},
  leg(k){return Providence.leg.find(M=>M.k===k&&!M.gone)},
  of(t){return t?this.curses.find(C=>C.tid===t.id&&!C.over):null},
  /* ---------- the stag: who would raise a spear against it ---------- */
  dares(p,t){if(!t||!p)return false;const w=t.stagWill;if(w&&W.time-w.at<YEAR*.6)return w.yes;
    const F=t.faith||{},c=Folk.byId.get(t.chief),n=Math.max(1,t.members.size),need=cl(1-(t.store||0)/n,0,1),know=this.curses.some(C=>C.tid===t.id||Explore.met(t,Folk.tribes.get(C.tid)||t)&&Folk.tribes.get(C.tid)!==t);
    const v=.12+need*.3+(c&&c.trait?(c.trait.ambition||.5)*.3+(1-(c.trait.kind||.5))*.2:.2)-(F.dev||0)*.45-(F.gods&&F.gods.some(g=>g.dom==='beast'||g.dom==='forest')?.3:0)-(know?.5:0)+Myth.scorn(t),yes=Math.random()<cl(v,.02,.6)?1:0;
    t.stagWill={at:W.time,yes};if(yes)Folk.event(t,(c?c.name+', ruler of the '+t.name+', ':'Someone among the '+t.name+' ')+'wanted the antlers of the White Stag over the door. The hunters did not like it, and went.','hunt');
    else Doings.say(t,'stag',YEAR*4,'Hunters of the '+t.name+' saw the White Stag between the trees, and lowered their spears.','faith');return yes},
  /* it is dead: it goes up into the sky; and whoever did it pays */
  slain(a,cause){const M=Providence.leg.find(q=>q.id===a.id),man=/human|hunt|spear|arrow/.test(cause||'')||a.hurtP&&W.time-a.hurtAt<DAY*2&&!/god|dragon|giant/.test(cause||'');if(M)M.gone=W.time;
    const c=Eco.corpses.find(q=>q.of===a.id);Eco.blood=Eco.blood.filter(b=>Math.hypot(b.x-a.x,b.y-a.y)>1.8);if(c){c.holy=1;c.meat=0;c.bloody=0;c.m0=1}
    const p=man&&Folk.byId.get(a.hurtP),t=man&&(p&&Folk.tribes.get(p.tribe)||Folk.tribes.get(a.hurtT));this.stats.slain++;
    if(t)this.curse(t,p,a.x,a.y);else Chronicle.add(null,(p?p.name+', who belongs to no people, killed it. ':'')+'The White Stag knelt, and rose, and went up into the sky.','divine',{x:a.x,y:a.y,imp:4});
    if(p){Psyche.of(p);Folk.note(p,'Killed the White Stag');Psyche.feel(p,'fear',.8);p.fame=Math.max(-1,(p.fame||0)-.4)}
    /* the ground where it knelt is green for ever after */
    const N=W.N;for(let y=-2;y<3;y++)for(let x=-2;x<3;x++){const i=((a.y|0)+y)*N+(a.x|0)+x;if(W.H[i]>=W.sea){Env.G[i]=1.4;Env.F[i]=1.3;Env.B[i]=1.2}}},
  /* the wolf leaves no body: it staggers, falls, and comes apart into shadow (render/holy_art.js) */
  fallen(a){const c=Eco.corpses.find(q=>q.of===a.id);if(c){c.holy=2;c.meat=.01;c.life=1e9;c.bloody=0;c.m0=.01;c.face=a.face}/* not a mouthful on it, but no bare bones either */Folk.near(a,16,q=>{if(q.dead||q.age<4)return;Psyche.feel(q,'fear',-.3);Psyche.feel(q,'joy',.25)})},
  curse(t,p,x,y){const o=this.of(t);if(o){o.need+=2;o.until=W.time+YEAR*HOLY.years;return o}
    const C={tid:t.id,name:t.name,by:p?p.id:0,byName:p?p.name:'',x,y,at:W.time,until:W.time+YEAR*HOLY.years,need:HOLY.price(t.members.size),taken:0,fed:[],atone:0,over:0,nights:0,next:W.time+DAY*(.4+Math.random()*.5)};this.curses.push(C);if(this.curses.length>40)this.curses.shift();t.stagWill={at:W.time+YEAR*50,yes:0};
    Folk.event(t,(p?p.name:'A hunter')+' of the '+t.name+' killed the White Stag. It knelt, and rose, and went up into the sky, and no one brought any meat home.','dark');History.add(t,'The White Stag was killed by '+(p?p.name+' of ':'')+'the '+t.name+'. Hard years followed, and many called it a curse.','dark');
    Faith.feel(t,'moon',1.5,'the White Stag that was killed');for(const q of Folk.member(t))if(q.age>5)Psyche.feel(q,'fear',.35);t.content=Math.max(.1,(t.content||.5)-.12);return C},
  lift(C,why){if(C.over)return;C.over=W.time;C.why=why;this.stats.lifted++;const t=Folk.tribes.get(C.tid);if(t){t.content=Math.min(1,(t.content||.5)+.15);Folk.event(t,'The blood of the White Stag is paid for'+(why==='time'?', they say, for the third year has gone':why==='rite'?', the elders say, for what was given was taken':', they say')+': the Night Wolf turned away from the '+t.name+'.'+(why==='mercy'?' Nobody knows why.':''),'faith');History.add(t,'What they call the curse of the White Stag left the '+t.name+(C.taken?' after the Night Wolf had taken '+C.taken:'')+'.','faith');for(const q of Folk.member(t))if(q.mood)q.mood.fear=(q.mood.fear||0)*.4}
    /* the wolf that came for them has nothing more to do here */const M=this.leg('night_wolf');if(M&&M.curse&&!this.curses.some(q=>!q.over)){if(M.w&&/^(feed|lick)$/.test(M.w.st))M.leave=1;else this.vanish(M)}},
  vanish(M){const a=Eco.byId.get(M.id);M.gone=W.time;M.away=1;if(a&&!a.dead){this.mist(a.x,a.y);Eco.leave(a);const i=Eco.list.indexOf(a);if(i>=0)Eco.list.splice(i,1);Eco.byId.delete(a.id)}},
  mist(x,y){if(typeof HolyArt!=='undefined')HolyArt.mist(x,y)},
  /* ---------- once a day ---------- */
  daily(){const y=Folk.year();
    /* a white stag comes by itself */
    if(!this.next)this.next=W.time+YEAR*(5+Math.random()*7);
    if(W.time>=this.next&&Myth.heart.anger<.6&&!(laws.dark===0||laws.dark===false)){this.next=W.time+DAY*3;const T=[...Folk.tribes.values()];if(T.length&&!this.leg('white_stag')&&!this.curses.some(C=>!C.over))for(let k=0;k<60;k++){const t=Doings.pick(T),a=Math.random()*6.283,r=13+Math.random()*16,X=t.camp.x+Math.cos(a)*r,Y=t.camp.y+Math.sin(a)*r;if(X<4||Y<4||X>W.N-4||Y>W.N-4||T.some(o=>Math.hypot(o.camp.x-X,o.camp.y-Y)<11)||this.wood(X,Y)<3)continue;
        if(Providence.raise('white_stag',X,Y)){this.next=W.time+YEAR*(14+Math.random()*18);Chronicle.add(null,'The White Stag came into the world.','divine',{x:X,y:Y,imp:4});break}}}
    for(const C of this.curses){if(C.over)continue;const t=Folk.tribes.get(C.tid);if(!t){C.over=W.time;C.why='gone';const M=this.leg('night_wolf');if(M&&M.curse&&!this.curses.some(q=>!q.over))this.vanish(M);continue}this.weigh(C,t)}
    this.haunt()},
  wood(x,y){return Sea.wood(x,y,2)},
  /* what the curse does to a people */
  weigh(C,t){const N=W.N,c=t.camp;if(C.taken>=C.need){this.lift(C,'blood');return}if(W.time>C.until){this.lift(C,'time');return}
    /* the game has heard of it */Eco.near({x:c.x,y:c.y},15,a=>{if(!a.owner&&!a.dead&&PREY[a.spId])a.hum=Math.max(-1,(a.hum||0)-.12)});
    for(let k=0;k<40;k++){const x=(c.x+(Math.random()-.5)*20)|0,y=(c.y+(Math.random()-.5)*20)|0;if(x<1||y<1||x>=N-1||y>=N-1)continue;const i=y*N+x;Env.F[i]*=.9;Env.B[i]*=.94}
    t.content=Math.max(.08,(t.content||.5)-.012);t.morale=Math.max(0,(t.morale||0)-.02);
    for(const o of Folk.tribes.values()){if(o===t||!Explore.met(t,o))continue;const r=Statecraft.rel(o,t);if(r>-18)(o.rel||(o.rel={}))[t.id]=r-.5}
    if(Math.random()<.25)Faith.feel(t,'moon',.3,'what goes round the houses at night');
    /* the rite of atonement: food carried out to where the stag knelt */
    const s=Folk.byId.get(t.shaman),F=t.faith||{};if(C.taken+C.nights>0&&C.atone<2&&W.time-(C.atT||C.at)>YEAR*.3&&Math.random()<(.04+(F.dev||0)*.12+(s?.06:0))*Myth.heed(t)&&(t.store||0)>t.members.size*.4&&!t.moving&&!t.rite){const give=t.store*.25,R=Rites.start(t,'offering',{x:c.x+1.4,y:c.y+1.6,subj:'for the White Stag',fire:1,dur:DAY*.16});if(R){t.store-=give;C.atone++;C.atT=W.time;C.need=Math.max(C.taken,C.taken+Math.floor((C.need-C.taken)/2));Folk.event(t,'The '+t.name+' laid a quarter of their stores on the fire and asked the White Stag to forgive them'+(s?'; '+s.name+' spoke the words':'')+'.','faith');if(C.need<=C.taken)this.lift(C,'rite')}}},
  /* is the wolf where it is wanted */
  haunt(){const C=this.curses.find(C=>!C.over);let M=this.leg('night_wolf');if(!C)return;if(M){if(!M.w)M.w={};return}if(W.time<C.next)return;const t=Folk.tribes.get(C.tid);if(!t)return;const d=this.den(t);if(!d)return;const a=Providence.raise('night_wolf',d[0],d[1]);if(!a)return;M=Providence.leg[Providence.leg.length-1];M.curse=1;M.w={st:'den',den:d,at:W.time,tid:t.id};a.hunger=.8},
  /* ---------- the wolf ---------- */
  den(t,r0,r1){const c=t.camp,R=Eco.region(c.x,c.y);let b=null,bs=-1;for(let k=0;k<70;k++){const a=Math.random()*6.283,r=(r0||HOLY.den[0])+Math.random()*((r1||HOLY.den[1])-(r0||HOLY.den[0])),x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;if(x<3||y<3||x>W.N-4||y>W.N-4||!Folk.ok(x,y)||Eco.Wet&&Eco.Wet[(y|0)*W.N+(x|0)])continue;let near=99;for(const o of Folk.tribes.values())near=Math.min(near,Math.hypot(o.camp.x-x,o.camp.y-y));if(near<11)continue;const s=Math.min(8,this.wood(x,y))*.15+(Eco.region(x,y)===R?1:0)+Math.random()*.4;if(s>bs){bs=s;b=[x,y]}}return b},
  target(a){let C=null,cd=1e9;for(const q of this.curses){if(q.over)continue;const t=Folk.tribes.get(q.tid);if(!t)continue;const d=Math.hypot(t.camp.x-a.x,t.camp.y-a.y);if(d<cd){cd=d;C=q}}if(C)return{t:Folk.tribes.get(C.tid),C};const n=Doings.nearest(a.x,a.y,t=>t.members.size>=4);return n&&n.d<70?{t:n.t,C:null}:null},
  set(M,st,o){const w=M.w;w.st=st;w.at=W.time;w.go=null;Object.assign(w,o||{})},
  armed(q){return q.age>=15&&q.age<62&&q.hp>.4&&(q.sol||/^(hunter|chief|warrior|soldier|guard)$/.test(q.role)||q.state==='defend')},
  /* whom it would take: someone out of doors, alone, best of all the one who did it */
  prey(a,M,T){const w=M.w;let best=null,bv=-1e9;const out=q=>!q.dead&&!q.inside&&!q.risen&&!q.shape&&!q.ship&&q.age>=8&&q.state!=='carried'&&!(q.war&&T.C);
    const look=(q)=>{if(!out(q))return;const d=Math.hypot(q.x-a.x,q.y-a.y);if(d>22)return;const r=Eco.region(q.x,q.y);if(r!==Eco.region(a.x,a.y))return;let g=0,al=0;Folk.near(q,3.2,o=>{if(o===q||o.inside||o.dead)return;if(o.state!=='sleep'){al++;if(this.armed(o))g++}});const v=1.1-g*.45-al*.12-d*.045+(q.state==='sleep'?.25:0)+(T.C&&q.id===T.C.by?1.2:0)+Math.max(0,(w.dry||0))*.35+a.hunger*.5+Math.random()*.2;if(v>bv){bv=v;best=q}};
    if(T.C)for(const id of T.t.members){const q=Folk.byId.get(id);if(q)look(q)}else Folk.near(a,20,look);return bv>.75?best:null},
  fear(a,r,v,flee){Folk.near(a,r,q=>{if(q.dead||q.inside||q.risen||q.age<3||q.war)return;Psyche.feel(q,'fear',v);if(flee&&q.state!=='sleep'&&q.state!=='defend'&&!this.armed(q)&&q.state!=='flee'){const d=Math.hypot(q.x-a.x,q.y-a.y)||1;Folk.set(q,'flee',cl(q.x+(q.x-a.x)/d*6,2,W.N-3),cl(q.y+(q.y-a.y)/d*6,2,W.N-3),1);q.fleeWhy='dread'}})},
  howl(a,M,T){M.w.howl=W.time;this.set(M,'howl');Social.call(a,'roar');if(typeof HolyArt!=='undefined')HolyArt.sound('howl',a.x,a.y);if(T){for(const q of Folk.member(T.t))if(Math.hypot(q.x-a.x,q.y-a.y)<26)Psyche.feel(q,'fear',.1);
      if(T.C){T.C.nights++;this.stats.nights++;if(T.C.nights===1){Folk.event(T.t,'The Night Wolf has found the '+T.t.name+'. All night it went round the houses, and no dog barked.','dark')}}else Doings.say(T.t,'wolfn',YEAR*2,'Something as large as a horse goes round '+T.t.camp.name+' at night. In the morning they find the tracks.','dark')}},
  /* the blow */
  hit(a,M,p,dm){if(!p||p.dead)return false;const t=Folk.tribes.get(p.tribe);p.hp-=dm;p.hit=.35;p.bleed=(p.bleed||0)+dm*.4;p.hurtBy='torn by the Night Wolf';if(typeof FX!=='undefined'&&FX.near(p.x,p.y))FX.blood(p.x,p.y,[p.x-a.x,p.y-a.y],8);for(let k=0;k<4;k++)Eco.splat(p.x+(Math.random()-.5)*.5,p.y+(Math.random()-.5)*.3,.12+Math.random()*.14);if(typeof HolyArt!=='undefined')HolyArt.sound('bite',a.x,a.y);
    if(p.hp>0){Psyche.feel(p,'fear',.8);if(!(p.nwT>W.time-DAY)){p.nwT=W.time;Folk.note(p,'Was in the jaws of the Night Wolf and lived')}return false}
    const w=M.w,x=p.x,y=p.y,C=t&&this.of(t),nm=p.name,mine=C&&p.id===C.by;Folk.die(p,'torn apart and eaten by the Night Wolf');this.stats.taken++;M.eaten=(M.eaten||0)+1;w.body={x,y,name:nm};
    const b=(Folk.bodies||[]).find(b=>b.name===nm&&W.time-b.at<1);if(b)b.wolf=1;
    if(t&&Folk.tribes.has(t.id)&&!(t.foe&&t.foe.id===a.id)){const o=t.foe&&Eco.byId.get(t.foe.id);if(!o||o.dead)t.foe={id:a.id,name:'the Night Wolf',sp:'night wolf',n:1,names:[nm],since:W.time}}
    if(C){C.taken++;C.fed.push(nm);if(mine){C.need=Math.max(C.taken,C.need-1);Folk.event(t,'It was '+nm+' who had killed the White Stag, and it was '+nm+' the Night Wolf came for.','dark')}}return true},
  /* one step of its life (from Eco.act) */
  live(a,M,dt,wx){const w=M.w||(M.w={st:'den',at:W.time}),hr=hourAt(),night=HOLY.night(hr),T=this.target(a),t=T&&T.t,dT=W.time-w.at;a.thirst=.1;a.energy=1;a.stamina=1;a.sick=0;a.hunger=Math.min(a.hunger,.97);if(a.state==='down'||a.state==='flee')a.state='idle';if(a.bleed>.3)a.bleed=.3;
    if(!w.st)w.st='den';const go=(x,y,run,slow,near)=>{w.go=[x,y];a.run=run?1:0;if(Math.hypot(x-a.x,y-a.y)<(near||.5)){a.moving=0;return true}const X=a.x,Y=a.y;Eco.move(a,dt,x,y,run,wx,slow||1);if(Math.hypot(a.x-X,a.y-Y)<dt*.05){w.stuck=(w.stuck||0)+dt;if(w.stuck>3){w.stuck=0;return'stuck'}}else w.stuck=0;return false},face=p=>{a.face=(p.x-p.y)>(a.x-a.y)?1:-1};
    /* it is beaten: hurt badly, with spears round it */
    if(a.hp<.42&&!/^(den|home)$/.test(w.st)){let g=0;Folk.near(a,5,q=>{if(!q.inside&&this.armed(q))g++});this.stats.driven++;w.dry=0;this.set(M,'home');if(t&&g)Doings.say(t,'wolfoff',DAY*4,'With torches and spears the '+t.name+' drove the Night Wolf off, bleeding. It will be back.','fame')}
    switch(w.st){
      case'den':{a.state='sleep';a.moving=0;a.hp=Math.min(1,a.hp+dt/DAY*.7);if(dT<.1&&a.hunger<.5)w.dry=0;
        if(!w.den&&t){w.den=this.den(t)||[a.x,a.y];this.set(M,'home');break}
        if(!t)break;
        /* the people it haunts are far off, or beyond a water: by day it is gone from here, and lies in the woods near them */
        if(!night&&T&&(w.tid!==t.id||Math.hypot(t.camp.x-a.x,t.camp.y-a.y)>38||Eco.region(a.x,a.y)!==Eco.region(t.camp.x,t.camp.y)&&dT>DAY*.4)){w.tid=t.id;if(Math.hypot(t.camp.x-a.x,t.camp.y-a.y)>38||Eco.region(a.x,a.y)!==Eco.region(t.camp.x,t.camp.y)){const d=this.den(t);if(d){this.mist(a.x,a.y);this.stats.mist++;a.x=d[0];a.y=d[1];a.route=null;w.den=d;w.at=W.time;this.mist(a.x,a.y)}}break}
        if(night&&a.hp>.6&&(a.hunger>.45||T.C&&a.hunger>.25)){w.ate=0;w.tries=0;w.tid=t.id;this.set(M,'prowl')}break}
      case'home':{a.state='shift';if(!w.den){w.den=t&&this.den(t)||[a.x,a.y]}const r=go(w.den[0],w.den[1],dT<4||a.hp<.6||!night?.9:.3,1,.7);if(r===true)this.set(M,'den');else if(r==='stuck'||dT>DAY*.5||!night&&dT>3.5){/* the first light takes it */this.mist(a.x,a.y);a.x=w.den[0];a.y=w.den[1];a.route=null;this.set(M,'den')}break}
      case'prowl':{a.state='manhunt';if(!night||!t){if(!w.ate)w.dry=(w.dry||0)+1;this.set(M,'home');break}
        const d=Math.hypot(t.camp.x-a.x,t.camp.y-a.y);
        /* the unburied dead are its food too */
        if((w.lb=(w.lb||0)-dt)<=0){w.lb=1.5;const b=(Folk.bodies||[]).filter(b=>!b.wolf&&W.time-b.at>4&&Math.hypot(b.x-a.x,b.y-a.y)<14&&Eco.region(b.x,b.y)===Eco.region(a.x,a.y)).sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y))[0];if(b&&a.hunger>.35){let g=0;Folk.near(b,4,q=>{if(!q.inside&&q.state!=='sleep')g++});if(g<3){b.wolf=1;w.body={x:b.x,y:b.y,name:b.name};this.stats.bodies++;this.set(M,'tobody');break}}}
        if((w.lk=(w.lk||0)-dt)<=0){w.lk=.7;const p=this.prey(a,M,T);if(p){w.pid=p.id;this.set(M,'stalk');break}}
        if(d<13&&W.time-(w.howl||-1e9)>DAY*.6&&!w.ate){this.howl(a,M,T);break}
        /* no one is out: late in the night it comes to a door */
        if(hr>.5&&hr<4&&(a.hunger>.75||(w.dry||0)>=1)&&d<20&&W.time-(w.dr||-1e9)>DAY*.4){w.dr=W.time;const L=Folk.member(t,q=>q.inside>0&&q.age>=8&&q.state==='sleep'&&!q.risen&&!q.jail).filter(q=>{const b=Settle.byId.get(q.inside);return b&&b.done});if(L.length){const C=T.C,p=C&&L.find(q=>q.id===C.by)||Doings.pick(L);w.pid=p.id;this.set(M,'door');break}}
        /* round and round the houses */
        if(!w.pt||Math.hypot(w.pt[0]-a.x,w.pt[1]-a.y)<1||dT>9){w.at=W.time;w.pt=null;const g0=Math.atan2(a.y-t.camp.y,a.x-t.camp.x);for(let k=0;k<8&&!w.pt;k++){const g=g0+(.5+Math.random()*.5)*(w.dir||(w.dir=Math.random()<.5?1:-1)),r=7.5+Math.random()*3.5+k*.7,x=t.camp.x+Math.cos(g)*r,y=t.camp.y+Math.sin(g)*r;if(Folk.ok(x,y))w.pt=[x,y]}if(!w.pt)w.pt=[t.camp.x,t.camp.y]}
        const far=d>13;if(go(w.pt[0],w.pt[1],far?.85:.1,1,.8)==='stuck')w.pt=null;this.fear(a,5,dt*.05,Math.random()<dt*.5);break}
      case'howl':a.state='bluff';a.moving=0;if(t)face(t.camp);if(dT>2.4)this.set(M,'prowl');break;
      case'door':{const p=Folk.byId.get(w.pid),b=p&&p.inside>0&&Settle.byId.get(p.inside);a.state='manhunt';if(!p||p.dead||!b){this.set(M,'prowl');break}const D=Settle.door(b),r=go(D[0]+.7,D[1]+.7,.3,1,.7);
        if(r==='stuck'||dT>14){/* walls, a gate that is shut: it goes through as mist */this.mist(a.x,a.y);this.stats.mist++;const s=Doings.spot(D[0],D[1],.5,1.6);a.route=null;if(s){a.x=s[0];a.y=s[1];this.mist(a.x,a.y);if(typeof Fort!=='undefined'&&t.fort)Doings.say(t,'wolfmist',YEAR,'The gate of '+t.camp.name+' was shut, and in the night the Night Wolf stood between the houses all the same.','dark')}else this.set(M,'prowl');w.at=W.time;break}
        if(r===true){this.stats.doors++;p.inside=0;p.x=D[0];p.y=D[1];p.goSleep=0;Folk.set(p,'idle',p.x,p.y);p.think=1.5;p.commit=1.5;this.set(M,'crouch');face(p)}break}
      case'stalk':{const p=Folk.byId.get(w.pid);a.state='manhunt';if(!p||p.dead||p.inside||!night&&dT>6){this.set(M,'prowl');break}const d=Math.hypot(p.x-a.x,p.y-a.y);if(d>26||dT>30){this.set(M,'prowl');w.lk=3;break}face(p);
        if(d<4.4){this.set(M,'crouch');break}if(go(p.x,p.y,d>9?.75:d>6?.35:.12,1,.8)==='stuck'){w.lk=5;this.set(M,'prowl')}break}
      case'crouch':{const p=Folk.byId.get(w.pid);a.state='manhunt';a.moving=0;if(!p||p.dead){this.set(M,'prowl');break}face(p);if(dT>.6){this.set(M,'charge');Encounters.cry(p,a);p.think=0;if(p.state!=='sleep'&&p.age>=8&&!this.armed(p)){const d=Math.hypot(p.x-a.x,p.y-a.y)||1;Folk.set(p,'flee',cl(p.x+(p.x-a.x)/d*7,2,W.N-3),cl(p.y+(p.y-a.y)/d*7,2,W.N-3),1);p.fleeWhy='dread'}this.fear(a,6,.3,1)}break}
      case'charge':{const p=Folk.byId.get(w.pid);a.state='manhunt';if(!p||p.dead||p.inside&&Math.random()<.7){this.set(M,'prowl');w.lk=2;break}const d=Math.hypot(p.x-a.x,p.y-a.y);face(p);if(d<2){this.set(M,'leap',{did:0,x0:a.x,y0:a.y});break}if(dT>6||d>24||!night&&dT>2){w.tries=(w.tries||0)+1;this.set(M,w.tries>2?'home':'prowl');w.lk=4;break}if(go(p.x,p.y,.9,1,.8)==='stuck'){w.lk=5;this.set(M,'prowl')}break}
      case'leap':case'bite':{const p=Folk.byId.get(w.pid),L=w.st==='leap',at=L?HOLY.leapHit:HOLY.biteHit;a.state='manhunt';a.moving=0;
        if(p&&!w.did){face(p);const d=Math.hypot(p.x-a.x,p.y-a.y);if(L&&dT<at&&d>.55){const k=Math.min(1,dt/Math.max(.05,at-dT));const nx=a.x+(p.x-a.x)*(1-.5/d)*k,ny=a.y+(p.y-a.y)*(1-.5/d)*k;if(Folk.ok(nx,ny)){a.x=nx;a.y=ny}}
          if(dT>=at){w.did=1;let d=Math.hypot(p.x-a.x,p.y-a.y);if(L&&d>.7&&d<4.6&&!p.inside){const k=1-.6/d,nx=a.x+(p.x-a.x)*k,ny=a.y+(p.y-a.y)*k;if(Folk.ok(nx,ny)){a.x=nx;a.y=ny;d=.6}}if(d<HOLY.reach+.35&&!p.inside){const dead=this.hit(a,M,p,L?.5+Math.random()*.35:.35+Math.random()*.3);if(dead){w.ate=1;w.dry=0;break}}}}
        if(w.did&&w.body&&dT>at+.35){a.x+=0;this.set(M,'feed');break}
        if(dT>(L?HOLY.leapT:HOLY.biteT)){if(!p||p.dead){this.set(M,w.body?'feed':'prowl');break}const d=Math.hypot(p.x-a.x,p.y-a.y);if(d<HOLY.reach+.2)this.set(M,'bite',{did:0});else this.set(M,'charge')}break}
      case'tobody':{a.state='manhunt';const b=w.body;if(!b||dT>25){w.body=null;this.set(M,'prowl');break}const r=go(b.x,b.y,.3,1,.7);if(r===true)this.set(M,'feed');else if(r==='stuck'){w.body=null;this.set(M,'prowl')}break}
      case'feed':{a.state='feed';a.moving=0;const b=w.body;if(!b){this.set(M,'prowl');break}a.face=(b.x-b.y)>(a.x-a.y)+.05?1:(b.x-b.y)<(a.x-a.y)-.05?-1:a.face;a.hunger=Math.max(0,a.hunger-dt*.1);if(Math.random()<dt*.5)Eco.splat(b.x+(Math.random()-.5)*.7,b.y+(Math.random()-.5)*.4,.1+Math.random()*.1);
        /* what it has eaten is not there to be buried */if(dT>5&&!b.done){b.done=1;if(Folk.bodies)Folk.bodies=Folk.bodies.filter(q=>!(q.wolf&&q.name===b.name))}
        this.fear(a,4.5,dt*.1,Math.random()<dt);if(dT>9.5||a.hunger<=0&&dT>6){w.body=null;this.set(M,'lick')}break}
      case'lick':a.state='rest';a.moving=0;if(dT>3){if(M.leave){this.vanish(M);return}this.set(M,'home')}break;
      default:this.set(M,'prowl')}
    M.x=a.x;M.y=a.y},
  /* ---------- in the panels ---------- */
  html(t){const C=this.of(t);if(!C)return'';const M=this.leg('night_wolf'),yr=Math.max(0,(C.until-W.time)/YEAR);return'<div class="kv"><span>The curse</span><b class="secret">of the White Stag'+(C.byName?', killed by '+C.byName:'')+'</b><span>The Night Wolf</span><b>'+(M?(C.taken?'has taken '+C.taken+': '+C.fed.slice(-4).join(', '):'has found them'):'has not come yet')+'</b><span>It will end</span><b>when '+(C.need-C.taken)+' more '+(C.need-C.taken===1?'has':'have')+' been taken, or in '+yr.toFixed(1)+' years'+(C.atone?'; they have atoned '+(C.atone>1?'twice':'once'):'')+'</b><span>What it does</span><b>game is shy, wild food withers, neighbours turn away, fear at night</b></div>'},
  doing(a){const M=Providence.leg.find(q=>q.id===a.id&&!q.gone),w=M&&M.w;if(!w)return'';return{den:'sleeping in its den till dark',home:'going back to its den',prowl:'going round the houses',howl:'howling',stalk:'stalking someone',crouch:'about to leap',charge:'running someone down',leap:'on its prey',bite:'on its prey',door:'at a door',tobody:'has smelled the dead',feed:'eating',lick:'licking its muzzle'}[w.st]||''},
};
PREY.myth_white_stag=1.3;
/* no sacred animal dies of old age, not the Ember Eagle and the Old Bear either, and none grows feeble with the years: they stay in their prime.
   (The great beasts of titans.js have no age at all, and the god's own creature is kept by familiar.js.) What kills them is a spear, a storm or a god. */
DV.on('simStep',()=>{if(!W||!Eco.byId)return;for(const M of Providence.leg){const a=Eco.byId.get(M.id);if(a&&!a.dead&&a.age>a.life*.5)a.age=a.life*.5}});
{const D=Eco.die;Eco.die=function(a,cause,killer){if(!a.dead&&a.myth&&/old age/.test(cause||'')){a.age=Math.min(a.age,a.life*.5);a.hp=Math.max(a.hp,.5);return}return D.apply(this,arguments)}}
{const D=Eco.die;Eco.die=function(a,cause,killer){if(a.dead||!a.myth||a.myth!=='white_stag'&&a.myth!=='night_wolf')return D.apply(this,arguments);if(a.myth==='white_stag'&&/old age|starv|thirst|cold|heat|disease/.test(cause||'')){a.hp=.6;a.hunger=.2;a.thirst=.2;a.age=Math.min(a.age,a.life*.5);return}
   if(a.myth==='night_wolf'){if(/old age|starv|thirst|cold|heat|disease/.test(cause||'')){a.hp=.5;a.age=Math.min(a.age,a.life*.5);return}Holy.stats.wolf++;const M=Providence.leg.find(q=>q.id===a.id),p=Folk.byId.get(a.hurtP),t=p&&Folk.tribes.get(p.tribe);if(M){M.x=a.x;M.y=a.y;M.by=p?p.id:0;M.byT=t?t.id:0}for(const C of Holy.curses)if(!C.over){C.next=W.time+YEAR*HOLY.rest;C.need=Math.max(C.taken+1,C.need-2)}}
   const r=D.apply(this,arguments);if(a.dead&&a.myth==='white_stag')Holy.slain(a,cause);else if(a.dead&&a.myth==='night_wolf')Holy.fallen(a);return r};
 const P=Eco.preyW;Eco.preyW=function(p,b){return p.myth==='night_wolf'||b.myth?0:P.call(this,p,b)};
 const C0=Eco.decide;Eco.decide=function(a,s,hr,wx){if(a.myth==='night_wolf')return;return C0.call(this,a,s,hr,wx)};
 const A=Eco.act;Eco.act=function(a,dt,wx){if(a.myth!=='night_wolf')return A.apply(this,arguments);const M=Providence.leg.find(q=>q.id===a.id);if(!M||M.gone)return A.apply(this,arguments);a.stT+=dt;a.moving=0;if(a.hit>0)a.hit-=dt;if(a.lunge>0)a.lunge-=dt;Holy.live(a,M,dt,wx);if(a.moving){a.vmT=.18;a.vm=1}else{a.vmT=(a.vmT||0)-dt;a.vm=a.vmT>0?1:0}};
 const S=Eco.set;Eco.set=function(a,st){if(a.myth==='night_wolf')return;return S.apply(this,arguments)};
 /* who struck it last */
 const X=Eco.wound;Eco.wound=function(v,dmg,src,cause){if(v.myth==='white_stag'||v.myth==='night_wolf'){if(src===HUMAN_SRC){let b=null,bd=1e9;Folk.near(v,11,(p,d2)=>{const s=d2-(p.tgt===v.id?200:0)-(W.time-(p.atkT||-99)<.3?100:0);if(s<bd){bd=s;b=p}});if(b){v.hurtP=b.id;v.hurtT=b.tribe;v.hurtAt=W.time}}if(v.myth==='night_wolf')dmg*=.45}return X.call(this,v,dmg,src,cause)};
 const F=Folk.fair;Folk.fair=function(p,t,b){if(b&&b.myth==='white_stag'&&(!t||!F.apply(this,arguments)||!Holy.dares(p,t)))return false;if(b&&b.myth==='white_stag')return true;return F.apply(this,arguments)};
 const Y=Folk.trophy;Folk.trophy=function(p,t,b,verb){if(b.myth==='white_stag'||b.myth==='night_wolf'){p.kills=(p.kills||0)+1;if(t&&t.hunt&&t.hunt.tgt===b.id)t.hunt=null;return}return Y.apply(this,arguments)};
 /* beasts weigh up people themselves: not this one */
 const E=Encounters.weigh;Encounters.weigh=function(b){if(b.myth==='night_wolf')return;return E.apply(this,arguments)};
 const R=Providence.register;Providence.register=function(D){const s=R.apply(this,arguments);if(s&&D.id==='myth_night_wolf'){s.hunts={};s.food={};Eco.hkI=null}return s}}
DV.on('worldReset',()=>Holy.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Holy.acc=(Holy.acc||0)+sd;if(Holy.acc>=DAY){Holy.acc-=DAY;Holy.daily()}
  for(let i=Eco.corpses.length-1;i>=0;i--){const c=Eco.corpses[i];if(c.holy&&c.t>11&&!(typeof HolyArt!=='undefined'&&HolyArt.busy(c)))Eco.corpses.splice(i,1)}});
SAVE_MODS.Holy=[()=>Holy,'acc'];
Object.assign(LEGENDS.white_stag,{text:'Where it walks the grass comes back, the fruit is heavy, and the sick find their feet. Whoever kills it brings a curse on their whole people.'});
Object.assign(LEGENDS.night_wolf,{text:'A terror as large as a horse that eats the flesh of people and nothing else. It sleeps by day and comes at night; heroes are made by hunting it.'});
for(const k of['white_stag','night_wolf']){const d=DIVINE_POWERS['legend_'+k];if(d)d.desc='Bring a legend to life. '+LEGENDS[k].text}

;
