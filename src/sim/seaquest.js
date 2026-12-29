/* ---- src/sim/seaquest.js ---- */
'use strict';
/* ===== Phase 9.6: voyages of discovery =====
   Ships, charts, storms, landfalls and colonies were there (sea.js). A voyage to unknown waters is now an expedition like those by land
   (expedition.js, k 'sea'): it has a reason, a captain, food, a hull in this or that state, a risk, and a book of what it met. What the
   lookout sees goes on the ship's own chart (e.C, e.L) and is known at home when the ship is home; a ship that goes down takes it along.
   On the way: a crew that knows neither the stars nor a chart can lose its course in a storm; after many days fever comes aboard.
   Why they sail (why): no room at home, buyers over the sea, or only to know. Peoples without ships look for their luck on land. */
const SeaQuest={
  off:0,
  T(id){return Folk.tribes.get(id)},ship(e){return Sea.ships.find(s=>s.id===e.sid&&!s.dead)},
  why(t){const S=Exped.state(t),tm=S.V('mercantile'),c=t.camp.name,l=(t.lands||[]).length;if(S.crowd>.85)return c+' has no room left, and nobody knows a shore to settle.';if(tm>.6)return'The merchants of '+c+' want harbours that no one else trades with.';if(l)return'There was land on the horizon last time, and nobody could tell how far it goes.';return S.ch&&S.rc>.6?S.ch.name+' asked what lies behind the horizon, and nobody could answer.':'From '+c+' one sees only water, and birds that come from somewhere.'},
  /* how well they find their way */
  nav(t){const K=t.knows;return cl(.15+(K.sailing?.2:0)+(K.astronomy?.25:0)+Exped.X(t).sk*.3+Carto.v(t,'coast')*.3)},
  depart(t,s){const J=s.job,C=s.crew.map(id=>Folk.byId.get(id)).filter(Boolean),cp=Folk.byId.get(s.cap)||C[0];if(!cp)return;const d=Math.hypot(J.x-s.x,J.y-s.y),need=C.length*.7*J.days,fr=cl(s.prov/Math.max(.1,need)),nv=this.nav(t),hull=cl(s.hp),prep=cl(fr*.4+hull*.25+nv*.35),risk=cl(.12+(1-hull)*.35+(1-nv)*.22+d/500+(seasonAt()===3?.12:0)+(1-fr)*.2);
    const e={id:Exped.nid++,k:'sea',sid:s.id,sn:s.name,t:t.id,tn:t.name,st:'out',from:[+t.camp.x.toFixed(1),+t.camp.y.toFixed(1),t.camp.name],lead:cp.id,ln:cp.name,who:C.map(p=>p.id),nm:C.map(p=>p.name),x:+J.x.toFixed(1),y:+J.y.toFixed(1),o:0,why:this.why(t),food:+s.prov.toFixed(2),gear:{},prep:+prep.toFixed(2),risk:+risk.toFixed(2),days:J.days,far:Math.round(d),legs:J.legs,t0:W.time,due:W.time+DAY*(J.days*1.6+3),n:0,J:{},F:[],ev:[],hurt:0,dead:0,km:0,ok:0,C:Object.assign({},t.chart||{}),L:(t.lands||[]).slice(),c0:Object.keys(t.chart||{}).length,l0:(t.lands||[]).length};
    J.ex=e.id;Exped.list.push(e);Exped.stats.sent++;const X=Exped.X(t);X.n++;X.by.sea=(X.by.sea||0)+1;t.exps=(t.exps||0)+1;for(const p of C){const x=p.xpe||(p.xpe={n:0,ok:0,km:0,new:0,lead:0});x.n++;if(p===cp)x.lead++}
    Exped.say(e,'The '+s.name+' put out from '+t.camp.name+' with '+C.length+' aboard and food for '+Math.max(1,Math.round(s.prov/.7/C.length))+' days.');Exped.chron(t,'out',e,cp.name+' sailed in the '+s.name+' '+EXP_KINDS.sea.goal)},
  /* the ship's chart, not the one at home */
  aboard(t,e,f,shy){const C=t.chart,L=t.lands,F=t.edgeFear;t.chart=e.C;t.lands=e.L;if(shy)t.edgeFear=Math.max(F||0,.95);try{return f()}finally{e.C=t.chart;e.L=t.lands;t.chart=C;t.lands=L;t.edgeFear=F}},
  of(s){const e=s.job&&s.job.ex&&Exped.get(s.job.ex);return e&&e.st==='out'?e:null},
  look(t,s,e,f){const l0=e.L.length;const r=this.aboard(t,e,f);for(const q of e.L.slice(l0)){Exped.find(e,'isle',q.l+'.'+Math.round(q.x),(q.big?'an unknown '+q.big+', which they named ':'a far shore of their own land, ')+(q.name||''),q.x,q.y)}
    for(const n of s.job.met||[])if(!(e.pp||(e.pp=[])).includes(n)){e.pp.push(n);Exped.say(e,'They came to the shore of the '+n+'.');e.F.push({k:'people',id:n,s:'a people called the '+n,x:+s.x.toFixed(1),y:+s.y.toFixed(1),d:+((W.time-e.t0)/DAY).toFixed(1)})}
    for(const f of Lands.list)if(f.k==='bay'&&!(t.lnd&&t.lnd[f.id])&&Math.hypot(f.x-s.x,f.y-s.y)<9){const i=GeoKnow.i(f.x,f.y);if((e.J[i]||0)<3){e.J[i]=3;Exped.say(e,'They lay for a night in a harbour made by nature.')}}return r},
  see(p,t){const s=Sea.ships.find(o=>o.id===p.ship);if(!s)return false;const e=this.of(s);if(!e)return false;const m=Explore.m(),B=Explore.B,cx=s.x/B|0,cy=s.y/B|0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const x=cx+a,y=cy+b,k=y*m+x;if(x<0||y<0||x>=m||y>=m||a*a+b*b>5)continue;const l=a*a+b*b<2?3:2;if((e.J[k]||0)<l)e.J[k]=l}
    if(p.id===e.lead||!this.P(e.lead)){if(e.lx!=null)e.km+=Math.hypot(s.x-e.lx,s.y-e.ly);e.lx=+s.x.toFixed(1);e.ly=+s.y.toFixed(1);const w=e.wk||(e.wk=[]),l=w[w.length-1];if(!l||Math.hypot(l[0]-s.x,l[1]-s.y)>5){w.push([e.lx,e.ly]);if(w.length>90)w.splice(1,2)}}return true},
  P(id){const p=Folk.byId.get(id);return p&&!p.dead?p:null},
  daily(){for(const e of Exped.list.slice()){if(e.k!=='sea'||e.st!=='out')continue;const t=this.T(e.t);if(!t){Exped.miss(e);continue}const s=this.ship(e),on=s&&s.job&&s.job.ex===e.id;
      if(on&&s.st!=='sink'&&s.st!=='kraken'){const L=e.who.map(id=>this.P(id)).filter(p=>p&&p.ship===s.id),d=(W.time-e.t0)/DAY,nv=this.nav(t);if(s.st==='sail'&&s.job.stage!=='back'){const wx=Env.weatherAt(Eco.idx(s));if(wx.shelter&&!e.sto){e.sto=1;Exped.say(e,'A storm drove them before it for a whole day.')}if(wx.shelter&&Math.random()<.35*(1-nv)){const w=Sea.next(t,s);if(w){const a=Math.random()*6.283,q=Sea.water(cl(s.x+Math.cos(a)*22,6,W.N-6),cl(s.y+Math.sin(a)*22,6,W.N-6),10,Sea.body(s.x,s.y));if(q&&Sea.rim(q[0],q[1])>Sea.EDGE()+5){s.job.x=q[0];s.job.y=q[1];s.path=null;Sea.course(s,q[0],q[1],1);e.stray=(e.stray||0)+1;Exped.stats.stray++;Exped.say(e,'They lost their course, and no one aboard knew the stars of that sky.')}}}}
        if(d>4&&L.length&&Math.random()<.05*(1-e.prep*.6)){const q=Doings.pick(L);if(!q.sick){q.sick=.3+Math.random()*.25;e.hurt++;Exped.say(e,'Fever came aboard; '+q.name+' could not stand.')}}continue}
      if(s&&!on&&s.st==='moored'&&s.hp>0){/* never left, or came home by another way */if(e.km<8)Exped.off_(e,t);else this.home(t,e,s);continue}
      const L=e.who.map(id=>this.P(id)).filter(p=>p&&p.tribe===t.id&&!p.ship);if(L.length&&!s){this.wreck(t,e,L);continue}if(W.time>e.due&&!s)Exped.miss(e);else if(W.time>e.due+YEAR*2)Exped.miss(e)}},
  home(t,e,s){t.chart=Object.assign(t.chart||{},e.C);const H=t.lands||(t.lands=[]);for(const q of e.L.slice(e.l0))if(H.length<24&&!H.some(o=>o.l===q.l&&Math.hypot(o.x-q.x,o.y-q.y)<30))H.push(q);e.sea1=Object.keys(t.chart).length-e.c0;const cp=this.P(e.lead)||e.who.map(i=>this.P(i)).find(Boolean);if(!cp){Exped.miss(e);return}Exped.home(cp,t,e)},
  /* the ship is gone, but someone reached the shore: they bring the tale and no chart */
  wreck(t,e,L){e.st='over';e.end=W.time;e.ok=0;e.lostS=1;Exped.stats.lost++;Exped.list=Exped.list.filter(q=>q!==e);const p=L[0],s=p.name+(L.length>1?' and '+(L.length-1)+' more came back to ':' alone came back to ')+t.camp.name+' without the '+e.sn+(e.F.length?', and told of '+e.F[0].s:'')+'.';e.tell=s;Exped.past.push(Exped.thin(e));const X=Exped.X(t);X.lost++;X.bad.push([e.lx||e.x,e.ly||e.y,W.time]);if(X.bad.length>10)X.bad.shift();for(const k in e.J)if(Math.random()<.4)GeoKnow.mark(t,+k,1);GeoKnow.C=null;Exped.chron(t,'lost',e,s,{x:e.lx||e.x,y:e.ly||e.y});DV.emit('expedLost',t,e)},
  /* peoples with a reason sail sooner */
  urge(){for(const t of Folk.tribes.values()){if(!t.knows.boats||t.members.size<16||!Sea.of(t).some(s=>Sea.K(s).use==='voyage'&&s.st==='moored'))continue;const S=Exped.state(t);t.expT=(t.expT==null?W.time-YEAR:t.expT)-DAY*(S.cur*.35+S.V('mercantile')*.35+Math.max(0,S.crowd-.8)*2-(S.war?.4:0))}},
};
{const X0=Sea.explore;Sea.explore=function(t,ppl,s){/* few captains steer for the end of the world while there is other water left */const ef=t.edgeFear,cp=(t.rulerTraits||[]).includes('bold')?.3:.1;let r;if(!SeaQuest.off&&Math.random()>cp)t.edgeFear=Math.max(ef||0,.85);try{r=X0.apply(this,arguments)}finally{t.edgeFear=ef}if(r&&s.job)s.job.shy=Math.random()>cp?1:0;if(r&&!SeaQuest.off&&!Exped.off&&s.job&&s.job.kind==='explore'&&!s.job.ex)SeaQuest.depart(t,s);return r};
 const L0=Sea.look;Sea.look=function(t,s){const e=!SeaQuest.off&&SeaQuest.of(s);return e?SeaQuest.look(t,s,e,()=>L0.apply(this,arguments)):L0.apply(this,arguments)};
 const N0=Sea.next;Sea.next=function(t,s){const e=!SeaQuest.off&&SeaQuest.of(s);return e?SeaQuest.aboard(t,e,()=>N0.apply(this,arguments),s.job&&s.job.shy):N0.apply(this,arguments)};
 const H0=Sea.home;Sea.home=function(t,s){const e=!SeaQuest.off&&SeaQuest.of(s),r=H0.apply(this,arguments);if(e)SeaQuest.home(t,e,s);return r};
 const D0=Exped.daily;Exped.daily=function(){D0.apply(this,arguments);if(!SeaQuest.off){SeaQuest.daily();SeaQuest.urge()}};
 const M=Exped.mend;Exped.mend=function(){M.apply(this,arguments);for(const e of this.list)if(e.k==='sea'){if(!e.C||typeof e.C!=='object')e.C={};if(!Array.isArray(e.L))e.L=[];if(!Number.isFinite(e.l0))e.l0=e.L.length;if(!Number.isFinite(e.c0))e.c0=0}}}
DV.on('personDied',(p,cause)=>{if(!p.ship)return;const e=Exped.list.find(e=>e.k==='sea'&&e.st==='out'&&e.who.includes(p.id));if(e){e.dead++;Exped.stats.dead++;Exped.say(e,p.name+' was lost'+(cause?' ('+cause+')':'')+'.')}});

;
