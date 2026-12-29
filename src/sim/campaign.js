/* ---- src/sim/campaign.js ---- */
'use strict';
/* ===== The long price of war: supply on the march, tired soldiers, a people that has had enough =====
   supply     a band leaves with what the store could give (War: B.sup). Every day away uses it up, faster far from home,
              in winter and with a big band; allies and conquered fields help, burnt or poor land does not. When it is gone
              the men go hungry, tire, and some go home at night: most often the less loyal, seldom beside a loved leader.
   tired      marching and fighting drain strength (p.energy); tired fighters hit less often (Military.blow asks weary()).
   exhaustion t.weary 0..1: every day at war and every death adds to it, peace heals it in a few years. It lowers contentment,
              makes new wars unlikely and brings peace of its own accord. A people attacked at home tires half as fast. */
const Campaign={
  acc:0,left:0,
  reset(){this.acc=0;this.left=0},
  tired(p){return p.energy==null?1:cl(.55+p.energy*.7,.55,1)},
  /* one battle on its way, dt seconds later */
  road(B,dt){const att=Folk.tribes.get(B.att),def=Folk.tribes.get(B.def);if(!att||!def)return;const F=B.F.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B&&p.war.side==='att'&&p.war.stage!=='flee');if(!F.length)return;
    if(B.food==null)B.food=.35+.9*(B.sup==null?1:B.sup);const L=F[0],d=Math.hypot(L.x-att.camp.x,L.y-att.camp.y),winter=seasonAt()===3||W.T[Eco.idx(L)]+W.so<.22,fert=Farm.fert(L.x,L.y)||0,h=dt/DAY;
    B.food=Math.max(0,B.food-(B.wcm?.3:1)*h*(.32+d*.006+F.length*.006)*(winter?1.6:1)*(1.15-fert*.35));for(const p of F)p.energy=Math.max(.05,p.energy-h*(winter?.32:.2));
    if(B.food>0)return;if(!B.hungry){B.hungry=1;War.ev(att,'The war band of the '+att.name+' ran out of food on the road to '+def.camp.name+(winter?', in the depth of winter.':'.'))}
    const lead=Folk.byId.get(B.lead),hold=lead&&!lead.dead?.5+lead.trait.lead*.5:.3;for(const p of F){p.hunger=Math.min(1,p.hunger+h*.5);if(p.id===B.lead)continue;if(Math.random()<h*.55*(1.25-(p.trait.loyalty==null?.5:p.trait.loyalty))*(1.3-hold)){p.war.stage='flee';p.war.left=1;B.gone=(B.gone||0)+1;this.left++;Folk.note(p,'Left the war band at night: there was nothing to eat')}}
    if(B.gone>=2&&!B.toldGone){B.toldGone=1;War.ev(att,'Hungry men are leaving the war band of the '+att.name+' by night.')}},
  daily(){for(const t of Folk.tribes.values()){const A=War.of(t),n=Math.max(6,t.members.size);let u=t.weary||0;
      if(A.length){let v=0;for(const w of A){const me=w.a===t.id,s=me?'a':'b',D=w.seenD||(w.seenD={a:0,b:0}),nw=w.dead[s]-D[s];D[s]=w.dead[s];v+=(me?.006:.003)+nw/n*1.5}u=Math.min(1,u+v)}else u=Math.max(0,u-u*.035-.001);
      if(u>.5&&(t.weary||0)<=.5&&A.length)Folk.event(t,'The '+t.name+' are tired of the war: there is hardly a house that mourns no one.','war');t.weary=u<.002?0:u}},
  step(sd){this.acc+=sd;if(this.acc<DAY)return;this.acc=0;this.daily()},
};
DV.on('worldReset',()=>Campaign.reset());DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G)Campaign.step(sd)});
{const F=War.fight;War.fight=function(B,dt){if(B.phase==='march'||B.phase==='siege')Campaign.road(B,dt);return F.call(this,B,dt)};
 const J=War.judge;War.judge=function(w,a,b){if(J.call(this,w,a,b))return true;const x=a.weary||0,y=b.weary||0;if(w.battles>0&&(x>.7||x+y>1.1)&&Math.random()<.4){this.peace(w,a,b,'weary');return true}return false};
 const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(m)m.score-=(a.weary||0)*45;return m};
 const C=Statecraft.content;Statecraft.content=function(t){return C.call(this,t)-(t.weary||0)*.22};
 const K=Military.blow;Military.blow=function(p,q,bow){const r=K.call(this,p,q,bow),u=Campaign.tired(p);return[r[0]-(1-u)*.25,r[1]*u]}}

;
