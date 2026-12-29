/* ---- src/sim/leisure.js ---- */
'use strict';
/* ===== Time off =====
   Work, food and sleep are not a life. Everyone needs a little pleasure (p.fun): it runs out in about three days, and
   whoever has had none for long loses heart (minds.js). What they do about it depends on who they are and what there is:
     by the fire    dice and board games, a song, an evening with a sweetheart, watching the stars
     on the grass   a ball, a race, wrestling; in winter the children throw snow, on hot days people bathe
     with the dogs  whoever is fond of animals
     the alehouse   grain is brewed into ale; people drink, talk, sing, quarrel, and some cannot stop
     the theatre    plays made out of the people's own history (letters.js)
     the games      once a year a people that is doing well holds games on its games ground: bouts, one after another,
                    until one is left. The winner is known to everyone. Friendly neighbours send their best.
   All of it happens on the map, by people who walk there. */
Object.assign(SHELTER,{
  alehouse:{name:'Alehouse',cat:'market',cap:0,cost:{wood:8,thatch:3,stone:2},work:46,foot:2.7,light:1,lightY:.6,fn:'Grain is brewed into ale, and in the evening people come to drink it: they leave happier, and sometimes quarrelling.'},
  theatre:{name:'Theatre',cat:'hall',cap:0,cost:{stone:20,wood:8},work:100,foot:3.6,flat:1,fn:'Plays made of the people\'s own history: those who see them are lifted, and remember who they are.'},
  games_ground:{name:'Games ground',cat:'hall',cap:0,cost:{wood:6},work:26,foot:3.2,flat:1,fn:'A fenced ring where the young wrestle and race, and where once a year the great games are held.'},
});
const Leisure={
  acc:0,balls:[],
  reset(){this.acc=0;this.balls=[]},
  joy(p,v){p.fun=cl((p.fun==null?.5:p.fun)+v*1.8)},
  /* who has time now: evenings, the old, the young, and those the heart is empty in */
  time(p,t,c){if(c.storm||t.moving||t.rite||p.carry>0||p.hunger>.55||p.thirst>.5||p.sick>.2||p.hp<.45)return false;const f=p.fun==null?.5:p.fun;if(p.age<14)return true;if(c.hr>=17.5&&c.hr<21)return f<.85;if(c.hr>=8&&c.hr<17.5)return f<.3&&Econ.days(t)>1.8&&Math.random()<.5;return false},
  want(p,t,c){const L=[],o=(k,w,f)=>{if(w>0)L.push([k,w,f])},day=c.hr<19.5,s=seasonAt(),T=p.trait,C=t.camp;
    const mate=()=>Folk.closest(p,9,q=>q.tribe===p.tribe&&Doings.free(q)&&!q.inside&&Math.abs(q.age-p.age)<(p.age<14?5:22)&&/^(idle|chat|roam|play|tend)$/.test(q.state));
    const A=p.age>=15&&Doings.has(t,'alehouse');if(A&&(t.res.ale||0)>.4&&c.hr>=17)o('alehouse',1.4+(Marks.has(p,'drinker')?4:0)+(p.mood&&p.mood.h<.4?1:0),()=>{const d=Settle.door(A),q=Doings.spot(d[0],d[1]+.4,.3,1.7);return q&&['drinkale',q[0],q[1],A.id]});
    if(p.age>=8)o('dice',.8+(T.greed||.5)*.5,()=>{const q=mate();return q&&['dice',C.x+Math.cos(p.id)*2.4,C.y+Math.sin(p.id)*1.6,q.id]});
    if(day&&p.age>=6&&p.age<34)o('ball',(p.age<14?1.7:.6)+(t.ball?1.2:0),()=>{const b=this.ball(t);return b&&['ball',b.x,b.y,0]});
    if(day&&p.age>=13&&p.age<36&&p.sex==='M')o('spar',.35+(T.brave||.5)*.7,()=>{const q=mate(),g=Doings.has(t,'games_ground');return q&&q.age>=13&&['spar',g?g.x+(Math.random()-.5):q.x,g?g.y-.3:q.y,q.id]});
    if(p.age>=9)o('sing',.3+(Minds.on(p,'song')?5:0)+(T.curiosity||.5)*.3,()=>{const q=Doings.spot(C.x,C.y,1.2,2.6);return q&&['sing',q[0],q[1],0]});
    if(p.age>=9){const m=Folk.closest(p,14,q=>q.tribe===p.tribe&&q.state==='sing'&&!q.moving);if(m)o('harken',3,()=>{const q=Doings.spot(m.x,m.y,.8,1.7);return q&&['harken',q[0],q[1],m.id]})}
    if(p.age>=16&&p.age<50){const q=p.partner?Folk.byId.get(p.partner):Folk.closest(p,12,q=>q.tribe===p.tribe&&!q.partner&&q.sex!==p.sex&&q.age>=16&&Math.abs(q.age-p.age)<12&&Psyche.like(p,q)>.12&&!Folk.kin(p,q));if(q&&!q.dead&&Doings.free(q)&&!q.inside&&Math.hypot(q.x-p.x,q.y-p.y)<14)o('court',p.partner?.5:1.5,()=>{const s=Doings.spot(C.x,C.y,4,8);return s&&['court',s[0],s[1],q.id]})}
    if(c.hr>=20&&p.age>=7&&Env.weatherAt(Folk.idx(p))===WEATHER.clear)o('stars',.2+(T.curiosity||.5)*.7,()=>{const s=Doings.spot(C.x,C.y,3,6);return s&&['stars',s[0],s[1],0]});
    if(day&&Env.temp(Folk.idx(p))>.62&&p.age>=5&&!(p.preg>0))o('bathe',.9,()=>{const w=Eco.downhill&&Eco.hwd()[Eco.idx(C)]<7?Eco.downhill(Eco.idx(C),HUMAN):null;return w&&Math.hypot(w[0]-C.x,w[1]-C.y)<11&&['bathe',w[0],w[1],0]});
    if(p.age<14&&typeof Snow!=='undefined'&&Snow.at(p.x,p.y)>.25)o('snow',2.4,()=>{const q=Folk.closest(p,10,q=>q.age<15&&q.age>=5&&!q.inside&&q.tribe===p.tribe);return q&&['snowball',p.x+(Math.random()-.5)*3,p.y+(Math.random()-.5)*2,q.id]});
    if(t.dogs||Encounters.dogs(t)>0){let d=null;Eco.near(p,10,a=>{if(a.spId==='dog'&&a.owner===t.id&&!d)d=a});if(d)o('pet',.7+(Marks.has(p,'beastfriend')?1.5:0)+(p.age<14?.7:0),()=>['pet',d.x+.4,d.y,d.id])}
    const Th=Doings.has(t,'theatre');if(Th&&t.play&&W.time<t.play.until)o('play',5,()=>{const q=Doings.spot(Th.x,Th.y-1,.5,1.6);return q&&['theatre',q[0],q[1],Th.id]});
    return L},
  go(p,t,c){if(!this.time(p,t,c)||Math.random()>(p.age<14?.5:.75))return false;const L=this.want(p,t,c);for(let k=0;k<3&&L.length;k++){const w=Doings.weigh(L,x=>x[1]);if(!w)return false;const r=w[2]();if(r&&Folk.ok(r[1],r[2])){Folk.set(p,r[0],r[1],r[2]);p.tgt=r[3]||0;if(r[0]==='dice'||r[0]==='spar'||r[0]==='court'){const q=Folk.byId.get(r[3]);if(q&&Doings.free(q)&&!/^(sleep|eat|drink|seekWater|flee|defend)$/.test(q.state)&&q.hunger<.6&&q.thirst<.55){const s=r[0]==='court'?.45:.7;Folk.set(q,r[0],r[1]+s,r[2]+.1);q.tgt=p.id}}return true}L.splice(L.indexOf(w),1)}return false},
  /* a ball that rolls where it is kicked */
  ball(t){if(t.ball&&W.time<t.ball.until)return t.ball;const g=Doings.has(t,'games_ground'),q=g?[g.x,g.y-.4]:Doings.spot(t.camp.x,t.camp.y,3.5,6.5);if(!q)return null;t.ball={x:q[0],y:q[1],hx:q[0],hy:q[1],vx:0,vy:0,until:W.time+DAY*.14,h:0};return t.ball},
  roll(sd){for(const t of Folk.tribes.values()){const b=t.ball;if(!b)continue;if(W.time>b.until){t.ball=null;continue}const f=Math.exp(-sd*1.5);const nx=b.x+b.vx*sd,ny=b.y+b.vy*sd;if(Folk.ok(nx,ny)){b.x=nx;b.y=ny}else{b.vx*=-.5;b.vy*=-.5}b.vx*=f;b.vy*=f;b.h=Math.max(0,b.h-sd*1.2)}},
  /* ale: two measures of grain make a jug or two; the alehouse keeps as much as a few evenings need */
  brew(t){const A=Doings.has(t,'alehouse');if(!A)return;const n=t.members.size,want=n*.5,r=t.res;r.ale=(r.ale||0)*.985;if(r.ale<want&&(r.grain||0)>n*.35&&Econ.days(t)>2.2){const g=Math.min(n*.05,r.grain*.1);r.grain-=g;r.ale+=g*1.8;t.brewed=(t.brewed||0)+g*1.8}},
  /* a play: the people's history on the stage */
  stage(t){const Th=Doings.has(t,'theatre');if(!Th||t.play&&W.time<t.play.until+DAY*3||t.moving||War.of(t).length)return;const H=t.history.filter(e=>/^(war|leader|founding|tragedy|faith|fame|split|discovery)$/.test(e.kind)&&W.time-e.t>YEAR),e=Doings.pick(H);if(!e)return;t.play={at:W.time,until:W.time+DAY*.2,about:e.text};t.plays=(t.plays||0)+1;Doings.say(t,'play',YEAR*2,'At the theatre of '+t.camp.name+' they played what happened long ago: "'+e.text.slice(0,110)+(e.text.length>110?'...':'')+'"','culture')},
  /* ---------- the great games ---------- */
  games(t){const n=t.members.size,s=seasonAt();if(t.tour||t.moving||s!==1||n<18||W.time-(t.gamesT||-1e9)<YEAR*(1.6-Math.min(.7,(t.morale||.5)))||Econ.days(t)<4||War.of(t).length||typeof Plague!=='undefined'&&Plague.in(t))return;if((t.era||1)<2)return;
    const hr=hourAt();if(hr<9||hr>13)return;const g=Doings.has(t,'games_ground'),q=g?[g.x,g.y-.3]:Doings.spot(t.camp.x,t.camp.y,4,7);if(!q)return;t.gamesT=W.time;
    const L=Folk.member(t,p=>Doings.free(p)&&p.age>=16&&p.age<45&&p.hp>.7&&!(p.preg>0)&&p.hunger<.6).map(p=>[p,p.skill.hunt+(p.trait.brave||.5)*.5+Marks.mul(p,'fight')*.5+Math.random()*.4]).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]);
    /* a guest from a friendly people: he walked here before the games (told, not drawn), and goes home after them */
    if(L.length<4)return;t.tour={x:q[0],y:q[1],at:W.time,until:W.time+DAY*.5,L:L.map(p=>p.id),out:[],pair:null,n:L.length,k:(t.gamesN=(t.gamesN||0)+1)};for(const p of L)Folk.done(p);
    Doings.say(t,'games',YEAR*3,'The '+t.name+' hold games at '+t.camp.name+': '+L.length+' of them step into the ring.','culture')},
  bout(t,sd){const G=t.tour;if(!G)return;G.L=G.L.filter(id=>{const p=Folk.byId.get(id);return p&&!p.dead&&!p.war&&p.tribe===t.id});
    if(W.time>G.until||G.L.length<2){const w=Folk.byId.get(G.L.sort((a,b)=>((Folk.byId.get(b)||{}).tw||0)-((Folk.byId.get(a)||{}).tw||0))[0]);t.tour=null;for(const id of[...G.L,...G.out]){const p=Folk.byId.get(id);if(p)p.tw=0}if(w){Psyche.fame(w,.35,'winning the games');Psyche.feel(w,'joy',.6);Psyche.remember(w,'Won the games before the whole people',.8);this.joy(w,1);Folk.note(w,'Won the '+(G.k>1?ordN(G.k)+' ':'')+'games of the '+t.name);Marks.give(w,'champion');if(t.relT==null||W.time-t.relT>YEAR*6){t.relT=W.time;if(typeof Relics!=='undefined'&&(t.era||1)>=2)Relics.make(w,t,{kind:'crown',q:1,plain:1,why:'given to the winner of the games at '+t.camp.name})}Doings.say(t,'gamesw',YEAR,w.name+' of the '+w.clan+' won the games at '+t.camp.name+'.','fame')}
      for(const p of Folk.member(t))if(Math.hypot(p.x-G.x,p.y-G.y)<9){this.joy(p,.45);Psyche.feel(p,'joy',.1)}t.morale=Math.min(1,(t.morale||.5)+.03);return}
    if(!G.pair||!G.pair.every(id=>G.L.includes(id))){G.pair=[G.L[0],G.L[1]];G.pt=0}
    const[a,b]=G.pair.map(id=>Folk.byId.get(id));if(a.state!=='bout'||b.state!=='bout'||a.moving||b.moving)return;G.pt+=sd;if(G.pt<4.5)return;
    const s=p=>(p.skill.hunt*.6+(p.trait.brave||.5)*.3+.3)*Marks.mul(p,'fight')*(.6+Math.random()*.9),win=s(a)>s(b)?a:b,lose=win===a?b:a;win.tw=(win.tw||0)+1;lose.hp=Math.max(.35,lose.hp-.06);lose.hit=.35;win.skill.hunt=Math.min(1,win.skill.hunt+.01);if((lose.trait.temper||.5)>.75&&Math.random()<.25)Psyche.bond(lose,win,-.25);
    G.L=G.L.filter(id=>id!==lose.id&&id!==win.id).concat(win.id);G.out.push(lose.id);G.pair=null;Folk.done(win);Folk.done(lose)},
  daily(){for(const t of Folk.tribes.values()){if(!Doings.lasting(t))continue;this.brew(t);this.stage(t)}},
  tick(sd){this.roll(sd);this.acc+=sd;if(this.acc<1)return;const d=this.acc;this.acc=0;for(const t of Folk.tribes.values()){if(t.tour)this.bout(t,d);else if(Math.random()<.02*d)this.games(t)}this.dT=(this.dT||0)+d;if(this.dT>DAY/2){this.dT=0;this.daily()}},
  /* ---------- drawn: the ball ---------- */
  draw(pc){if(pc<14||!Folk.tribes)return;for(const t of Folk.tribes.values()){const b=t.ball;if(!b||!Iso.on(b.x,b.y,pc))continue;const x=Iso.sx(b.x,b.y),y=Iso.sy(b.x,b.y),r=pc*.055,h=Math.sin(Math.min(1,b.h)*Math.PI)*pc*.5;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,y,r,r*.45,0,0,6.3);ctx.fill();ctx.fillStyle='#b5793e';ctx.strokeStyle='#4a2d16';ctx.lineWidth=Math.max(1,r*.22);ctx.beginPath();ctx.arc(x,y-r-h,r,0,6.3);ctx.fill();ctx.stroke()}},
};
const ordN=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
Doings.add('drinkale',{name:'Drinking at the alehouse',commit:16,sit:1,work(p,t,dt){if(!t||!(t.res.ale>0)){Folk.done(p);return}if(!Folk.arrived(p,.6)){if(p.stT>22)Folk.done(p);return}const k=Math.min(t.res.ale,dt*.03);t.res.ale-=k;p.thirst=Math.max(0,p.thirst-k*2);p.ale=(p.ale||0)+k;p.aleT=(p.aleT||0)+k;Leisure.joy(p,k*1.2);p.mood&&(p.mood.grief=Math.max(0,p.mood.grief-k*.1));
    if(p.stT>16){Folk.near(p,2.6,q=>{if(q.state==='drinkale')Psyche.bond(p,q,(Psyche.suit(p,q)+.25)*.07)});if(p.aleT>9&&!Marks.has(p,'drinker')&&Math.random()<.02+(p.mood.h<.4?.05:0))Marks.give(p,'drinker','Began to drink more than was good');
      if(p.ale>.8&&(p.trait.temper||.5)>.6&&Math.random()<.05){const q=Folk.closest(p,4,q=>q.age>=16&&q.state==='drinkale');if(q){p.quar=q.id;Psyche.feel(p,'anger',.4)}}p.ale=0;Folk.done(p)}},why:p=>Marks.has(p,'drinker')?'Needs a drink, as every evening.':p.mood&&p.mood.h<.4?'Drinks to forget the day.':'An evening among friends.'});
Doings.add('dice',{name:'Playing dice',commit:14,sit:1,work(p,t,dt){if(Folk.arrived(p,.5))Leisure.joy(p,dt*.02);if(p.stT>14){const q=Folk.byId.get(p.tgt);if(q&&q.state==='dice'&&p.id<q.id){Psyche.bond(p,q,.04);Psyche.bond(q,p,.04);const w=Math.random()<.5?p:q,l=w===p?q:p,hb=x=>x.home&&Settle.byId.get(x.home),A=hb(w),B=hb(l);if(A&&B&&A!==B&&A.hh&&B.hh&&B.hh.w>.6){const v=Math.min(.12,B.hh.w*.05);B.hh.w-=v;A.hh.w+=v;if((l.trait.temper||.5)>.75&&Math.random()<.12)Psyche.bond(l,w,-.3)}}Folk.done(p)}else if(p.stT>4&&!Folk.arrived(p,.6)&&p.stT>18)Folk.done(p)},why:(p)=>{const q=Folk.byId.get(p.tgt);return'Plays dice'+(q?' with '+q.name:'')+(p.trait.greed>.65?', for more than fun.':'.')}});
Doings.add('ball',{name:'Playing ball',commit:14,work(p,t,dt){const b=t&&t.ball;if(!b){Folk.done(p);return}Leisure.joy(p,dt*.035);p.tx=b.x;p.ty=b.y;p.run=1;if(Math.hypot(b.x-p.x,b.y-p.y)<.55&&p.cool<=0){p.cool=.8;const a=Math.atan2(b.hy-b.y,b.hx-b.x)+(Math.random()-.5)*(Math.hypot(b.x-b.hx,b.y-b.hy)>3?.8:5),v=2.6+Math.random()*2;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.h=1;p.lunge=.2}if(p.stT>16)Folk.done(p)},why:p=>'The ball is in the air, and nothing else matters.'});
Doings.add('spar',{name:'Wrestling',commit:12,work(p,t,dt){const q=Folk.byId.get(p.tgt);if(!q||q.dead||q.state!=='spar'&&p.stT>6){Folk.done(p);return}Leisure.joy(p,dt*.025);if(Folk.arrived(p,.5)){p.face=(q.x-q.y)<(p.x-p.y)?1:-1;if((p.stT%1.6)<dt){p.lunge=.35;p.atk='melee';p.atkT=W.time}p.skill.hunt=Math.min(1,p.skill.hunt+dt*.0004)}if(p.stT>12){Psyche.bond(p,q,.03);if(Math.random()<.06){p.hp=Math.max(.4,p.hp-.08);p.hit=.35}Folk.done(p)}},why:p=>'Wants to know who is the stronger.'});
Doings.add('bout',{name:'In the ring at the games',commit:10,work(p,t,dt){const G=t&&t.tour;if(!G||!G.pair||!G.pair.includes(p.id)){Folk.done(p);return}if(Folk.arrived(p,.5)&&(p.stT%1.4)<dt){p.lunge=.35;p.atk='melee';p.atkT=W.time}},why:p=>'The whole people is watching.'});
Doings.add('cheer',{name:'Watching the games',commit:8,work(p,t,dt){if(!t||!t.tour){Folk.done(p);return}Leisure.joy(p,dt*.02);if(p.stT>8)Folk.done(p)},why:p=>'No one misses the games.'});
Doings.add('sing',{name:'Singing',commit:16,work(p,t,dt){Leisure.joy(p,dt*.015);if(p.stT>16){if(t&&typeof Letters!=='undefined')Letters.sung(p,t);Folk.done(p)}},why:p=>{const S=typeof Letters!=='undefined'&&Letters.get(p.song);return S?'Sings "'+S.title+'".':'Has a tune in mind.'}});
Doings.add('harken',{name:'Listening to a song',commit:12,sit:1,work(p,t,dt){const q=Folk.byId.get(p.tgt);if(!q||q.state!=='sing'){if(p.stT>2)Folk.done(p);return}Leisure.joy(p,dt*.03);p.face=(q.x-q.y)<(p.x-p.y)?1:-1;if(p.stT>14)Folk.done(p)},why:p=>'Someone is singing.'});
Doings.add('court',{name:'Walking with someone dear',commit:18,work(p,t,dt){const q=Folk.byId.get(p.tgt);if(!q||q.dead){Folk.done(p);return}Leisure.joy(p,dt*.022);if(p.stT>16){Psyche.bond(p,q,.09);Folk.done(p)}},why:p=>{const q=Folk.byId.get(p.tgt);return q?(p.partner===q.id?'A quiet hour with '+q.name+'.':'Hopes that '+q.name+' feels the same.'):''}});
Doings.add('stars',{name:'Watching the stars',commit:16,sit:1,work(p,t,dt){Leisure.joy(p,dt*.018);if(p.stT>16)Folk.done(p)},why:p=>'Wonders what the lights up there are.'});
Doings.add('bathe',{name:'Bathing',commit:14,work(p,t,dt){if(Folk.arrived(p,.6)){Leisure.joy(p,dt*.03);p.thirst=Math.max(0,p.thirst-dt*.02);if((p.stT%2)<dt&&typeof FX!=='undefined'&&FX.splash)FX.splash(p.x,p.y,.5)}if(p.stT>16)Folk.done(p)},why:p=>'It is hot, and the water is cool.'});
Doings.add('snowball',{name:'Throwing snow',commit:8,work(p,t,dt){const q=Folk.byId.get(p.tgt);Leisure.joy(p,dt*.04);if(q&&(p.stT%2.2)<dt&&typeof PeopleArt!=='undefined'){p.lunge=.3;p.atk='throw';p.atkT=W.time;if(Eco.box&&q.x>Eco.box[0]&&q.x<Eco.box[2]&&q.y>Eco.box[1]&&q.y<Eco.box[3])Leisure.balls.push({x0:p.x,y0:p.y,x1:q.x,y1:q.y,t:vt})}if(p.stT>9)Folk.done(p)},why:p=>'Snow!'});
Doings.add('pet',{name:'With a dog',commit:9,sit:1,work(p,t,dt){const a=Eco.byId.get(p.tgt);if(!a||a.dead){Folk.done(p);return}p.tx=a.x+.4;p.ty=a.y;if(Folk.arrived(p,.7)){Leisure.joy(p,dt*.04);p.face=(a.x-a.y)<(p.x-p.y)?1:-1}if(p.stT>11)Folk.done(p)},why:p=>'A dog asks no questions.'});
Doings.add('theatre',{name:'At the theatre',commit:20,sit:1,work(p,t,dt){if(!t||!t.play||W.time>t.play.until){Folk.done(p);return}Leisure.joy(p,dt*.04);if(p.mood)p.mood.grief=Math.max(0,p.mood.grief-dt*.004)},why:(p,t)=>t&&t.play?'They play: "'+t.play.about.slice(0,70)+'..."':''});
/* the games come before other business */
Doings.idea((p,t,c)=>{const G=t.tour;if(!G||c.storm)return false;if(G.pair&&G.pair.includes(p.id)){const k=G.pair.indexOf(p.id);Folk.set(p,'bout',G.x+(k?.38:-.38),G.y);return true}if(Math.hypot(p.x-G.x,p.y-G.y)>20||p.carry>0||p.age<4)return false;if(p.state==='cheer'&&p.stT<8)return true;if(Math.random()>.7)return false;const a=p.id*2.4,x=G.x+Math.cos(a)*1.9,y=G.y+Math.sin(a)*1.4;if(!Folk.ok(x,y))return false;Folk.set(p,'cheer',x,y);return true});
Doings.idea((p,t,c)=>Leisure.go(p,t,c));
/* children play all sorts of things, not only one */
{const C=CampLife.child;CampLife.child=function(p,t){if(C.call(this,p,t))return true;return p.age>=5&&Doings.free(p)&&Math.random()<.45&&Leisure.go(p,t,Folk.ctx)};
 const Z=Town.zone;Town.zone=function(k){return k==='alehouse'?'market':k==='theatre'||k==='games_ground'?'edge':k==='library'||k==='gaol'?'core':Z.call(this,k)};
 const N=Town.need;Town.need=function(t,ppl,mine){const r=N.apply(this,arguments);if(r)return r;if(!/^(village|permanent)$/.test(t.camp.kind)||(t.era||1)<2)return null;const n=ppl.length,has=k=>mine.some(b=>b.kind===k),ns=t.noSite||{},re=k=>ns[k]&&W.time-ns[k]<YEAR*1.5,e=t.era||1;
   if(!has('alehouse')&&n>=18&&(t.res.grain||0)>n*.8&&(t.knows||{}).farming&&!re('alehouse'))return{kind:'alehouse',why:'there is grain to brew and nowhere to drink it'};
   if(!has('games_ground')&&n>=26&&(t.gamesN||0)>=1&&!re('games_ground'))return{kind:'games_ground',why:'the games deserve a ring of their own'};
   if(!has('theatre')&&n>=44&&e>=3&&((t.knows||{}).philosophy||e>=5)&&!re('theatre'))return{kind:'theatre',why:'the people want to see their own story played'};return null}}
/* what else gives pleasure: a talk, a visit, a feast, a story */
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Leisure.tick(sd);Leisure.sA=(Leisure.sA||0)+sd;if(Leisure.sA<2)return;const d=Leisure.sA;Leisure.sA=0;for(const p of Folk.list)if(/^(chat|visit|rite|story|listen|play|market)$/.test(p.state))p.fun=Math.min(1,(p.fun==null?.5:p.fun)+d*.02)});
DV.on('worldReset',()=>Leisure.reset());

;
