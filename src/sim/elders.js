/* ---- src/sim/elders.js ---- */
'use strict';
/* ===== The old are looked after =====
   A grown child with an old mother or father in the village (or a kind neighbour of someone old and alone) brings them food
   and sits with them: state 'care'. The food is taken from the store and eaten; the old one is fed, a little stronger, and glad.
   The frail and the sick are visited first. Who has a hard heart comes less often. The old who have no one feel it. */
Object.assign(FOLK_STATE,{care:'Looking after an old parent'});Object.assign(COMMIT,{care:14});
const Elders={
  visits:0,
  who(p,t){let b=null,s=0;for(const id of[p.mother,p.father]){const q=id&&Folk.byId.get(id);if(!q||q.dead||q.tribe!==t.id||q.age<58||q.war||q.trip||q.trade)continue;const v=1+(q.age-58)/20+(1-q.hp)*2+q.hunger+(q.sick>0?1:0);if(v>s){s=v;b=q}}
    if(!b&&p.trait.kind>.62&&Math.random()<.25)for(const id of t.members){const q=Folk.byId.get(id);if(!q||q===p||q.age<64||q.war||q.trip||(q.partner&&Folk.byId.get(q.partner))||q.kids&&q.kids.some(k=>{const c=Folk.byId.get(k);return c&&c.tribe===t.id&&c.age>=16}))continue;b=q;s=1;break}
    return b&&(b.x-p.x)**2+(b.y-p.y)**2<30*30&&!(W.time-(b.caredT||-1e9)<DAY*(b.hp<.6||b.sick?.6:1.6))?b:null},
  start(p,t,c){if(p.age<16||p.age>=60||c.storm||c.night||p.thrall||p.chain||p.jail||p.hunger>.65||p.thirst>.65||t.moving||W.time<(p.careN||0))return false;p.careN=W.time+DAY*(.12+Math.random()*.3);const q=this.who(p,t);if(!q||Math.random()>.5+p.trait.kind*.6+(q.hp<.6||q.sick?.3:0))return false;
    const b=q.inside&&Settle.byId.get(q.inside),d=b&&Settle.door(b);q.caredT=W.time-DAY;Folk.set(p,'care',d?d[0]+.3:q.x+(q.x<p.x?.6:-.6),d?d[1]+.15:q.y);p.tgt=q.id;if(t.store>t.members.size*.5){p.carry=.01;p.carryKind='food'}return true},
  work(p,t){const q=Folk.byId.get(p.tgt);if(!q||q.dead){p.carry=0;Folk.done(p);return}if(p.stT>COMMIT.care+16){p.carry=0;Folk.done(p);return}if(!Folk.arrived(p,1.2)||p.stT<4)return;
    q.caredT=W.time;this.visits++;if(p.carry&&t.store>.5){const x=Math.min(.55,q.hunger,t.store);t.store-=x;q.hunger=Math.max(0,q.hunger-x);q.hp=Math.min(1,q.hp+.04)}p.carry=0;if(q.sick>0)q.sick=Math.max(.01,q.sick-.08);Psyche.bond(p,q,.05);Psyche.bond(q,p,.08);Psyche.feel(q,'joy',.14);Psyche.feel(p,'joy',.04);Folk.done(p)}
};
{const D0=Psyche.decide;Psyche.decide=function(p,t,c){return D0.apply(this,arguments)||Elders.start(p,t,c)};
 const W0=Psyche.work;Psyche.work=function(p,t,dt){if(p.state==='care'){Elders.work(p,t);return}return W0.apply(this,arguments)};
 const Y0=Psyche.why;Psyche.why=function(p){if(p.state==='care'){const q=Folk.byId.get(p.tgt);return q?(q.id===p.mother||q.id===p.father?'Brings food to '+(q.sex==='F'?'their old mother ':'their old father ')+q.name+' and sits with them a while.':q.name+' is old and has no one: they look in now and then.'):'Looks after the old.'}return Y0.apply(this,arguments)}}
SAVE_MODS.Elders=[()=>Elders,''];DV.on('worldReset',()=>{Elders.visits=0});

;
