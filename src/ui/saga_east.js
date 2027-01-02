/* ---- src/ui/saga_east.js ---- */
'use strict';
/* ===== What the narrator says of the medieval east =====
   Samurai, those who walk on the roofs, a king who draws his own sword, walls with roofs (lines: content/saga_lines.js, est_...).
   Most of it is heard from the chronicle; what nobody in the world knows (who was sent, who is on the roof) only the god is told, from
   where it happens. These rules come before the others and let the sentence pass on when they have nothing to say of it. */
const SagaEast={
  land(e){const t=e.t[0]&&Folk.tribes.get(e.t[0]);return t&&EastWar.land(t)?t:null},
  rules:[
    [/ was named a samurai of the .+, the first to bear the two swords for /,()=>Saga.told.est_samurai_first?'est_samurai':'est_samurai_first'],
    [/ for long service with the sword, and sits among the landed now\.$/,()=>'est_land'],[/, a samurai of the .+, set out alone to see the world\.$/,()=>'est_road'],
    [/, a samurai of the .+, fell with the sword in hand/,()=>'est_fell'],[/ came home after \d+ days/,e=>{const p=Folk.byId.get(e.p&&e.p[0]);return p&&p.sam?'est_home':''}],
    [/, drew the sword himself: /,()=>'est_king'],[/ who go over the roofs at night and can be hired\.$/,()=>'est_whisper'],
    [/^Not a door was broken and not a dog had barked\./,()=>'est_done'],[/: someone in black had been seen on the roofs!$/,()=>'est_seen'],
    [/^In the night fire broke out in the .+ It had been laid/,e=>/the trail led to/.test(e.text)?'est_trail':'est_fire'],[/^Someone in black was killed at /,e=>/silver of the/.test(e.text)?'est_silver':'est_cloth'],
    [/^The seals on the treasure chamber of .+ were unbroken/,()=>'est_chest'],[/ laid a floor that sings under every foot\./,()=>'est_floor'],[/^The .+ began to burn at its moorings at |Somebody had bored through the planks from below\.$/,()=>'est_ship'],
    [/ the crew found somebody in black\./,()=>'est_found'],[/^The caravan of the .+ found straw in them\./,()=>'est_straw'],[/ was found one morning at the foot of the stairs\. At /,()=>'est_fallen'],[/^A dart no longer than a finger /,()=>'est_dart'],[/^Somebody had lain a night under the roof of /,()=>'est_ear'],
    [/ moved into its new mansion at /,e=>SagaEast.land(e)?'est_mansion':''],
    [/^The .+ round .+ was finished after /,e=>{const t=SagaEast.land(e),s=t&&t.fort&&t.fort.segs[0];return s&&(WALL_SETS[s.set]||{}).east?'est_wall':''}]],
  match(e){for(const[r,k]of this.rules)if(r.test(e.text)){const q=k(e);if(q&&SAGA[q])return q}return''},
  /* somebody with two swords in the middle of a battle */
  blade(){for(const B of War.battles){if(B.phase!=='fight'||!B.rally)continue;for(const L of[B.F,B.D])for(const i of L){const p=Folk.byId.get(i);if(p&&p.sam&&!p.dead&&p.hp>.4&&p.war&&p.war.B===B&&p.state==='fight'){const t=Folk.tribes.get(p.tribe);return{who:p.name+(t?', a samurai of the '+t.name:''),x:p.x,y:p.y,t:p.tribe,on:()=>p.dead?null:p,live:()=>!!p.war&&p.war.B===B,fin:()=>!p.war||!!p.dead}}}}return null},
};
{const M=Saga.match;Saga.match=function(e){return SagaEast.match(e)||M.apply(this,arguments)};
 const C=Saga.count;Saga.count=function(){const r=C.apply(this,arguments);if(War.battles.length&&this.fresh('est_blade')){const o=SagaEast.blade();if(o)this.cue('est_blade',o)}return r}}
{const who=SAGA_FIND.who,hold=(t,e)=>{let b=null;for(const q of t?Settle.of(t):[])if(!q.gone&&q.blaze>0&&(!b||q.blaze>b.blaze))b=q;return SAGA_FIND.mid(b)};
 const pal=t=>{const b=t&&Royals.palace(t);return b?SAGA_FIND.mid(b):null},ship=(t,e)=>{const s=t&&Sea.of(t).find(s=>e.text.includes(' '+s.name+' '));return s?{x:s.x,y:s.y}:null},van=t=>{const q=t&&t.tradeOut&&Folk.byId.get(t.tradeOut);return q?{x:q.x,y:q.y}:null};
 Object.assign(SAGA_AT,{est_chest:pal,est_floor:pal,est_ship:ship,est_found:ship,est_straw:van,est_samurai_first:who,est_samurai:who,est_land:who,est_road:who,est_home:who,est_king:who,est_fire:hold,est_trail:hold,est_wall:t=>{const s=t&&t.fort&&t.fort.segs.find(s=>s.gate);return s?{x:s.x,y:s.y}:null},est_mansion:(t,e)=>{const p=who(t,e),b=p&&p.home&&Settle.byId.get(p.home);return b?SAGA_FIND.mid(b):SAGA_FIND.mid(SAGA_FIND.kind(t,/mansion|noble/))}})}
/* ---------- what only the god sees ---------- */
{const E=EastWar,nm=i=>{const t=Folk.tribes.get(i);return t?'the '+t.name:''},on=(p,J)=>()=>!p.dead&&p.nin&&p.nin.job===J?p:null;
 const S=E.send;E.send=function(H,t,o,J){const p=S.apply(this,arguments),j=p&&p.nin&&p.nin.job;if(j){const a=nm(j.by),b=nm(j.to),q=j.k==='kill'&&Folk.byId.get(j.q);Saga.cue(j.k==='burn'?'est_sentfire':'est_sent',{who:'Somebody in black, paid by '+a+(q?', for '+q.name+(j.by===j.to?'':' of '+b):', on the way to '+b),x:p.x,y:p.y,t:j.by,on:on(p,j),live:()=>!!p.nin&&p.nin.job===j&&!p.dead})}return p};
 const K=E.work;E.work=function(p){const J=p.nin.job,a=J&&J.stage,r=K.apply(this,arguments);if(J&&J.stage!==a){const o={who:p.name+(J.k==='roam'?', practising where nobody looks':', by night at '+(((Folk.tribes.get(J.to)||{}).camp||{}).name||'the houses')),x:p.x,y:p.y,t:p.tribe,on:on(p,J),live:()=>!!p.nin&&p.nin.job===J&&!p.dead};
   if(a==='lurk'&&J.stage==='in'&&!J.dis&&!/^(ship|stow|van)$/.test(J.k))Saga.cue('est_roof',o);else if(a==='go'&&J.stage==='stay')Saga.cue('est_glade',o)}return r}}
/* what nobody in the town, on the ship or in the caravan knows (sim/shadow.js) */
const ShadowSay=(k,p,J,z)=>{const on=()=>!p.dead&&p.nin&&p.nin.job===J?p:null,o=Folk.tribes.get(J.to),at=o?o.camp.name:'the houses',who={scout:' at '+at+', as '+J.dis,water:', in the water at '+at,aboard:', among the cargo of the '+(z&&z.name),join:', with a caravan of '+(o?'the '+o.name:'others')+', as '+J.dis}[k];Saga.cue({scout:'est_scout',water:'est_water',aboard:'est_stow',join:'est_join'}[k],{who:p.name+who,x:p.x,y:p.y,t:p.tribe,on,live:()=>!!on()})};
{const S=Shadow,T=S.turn;S.turn=function(p,t,c,J){const a=J.sc,r=T.apply(this,arguments);if(J.sc===1&&a!==1&&J.dis)ShadowSay('scout',p,J);return r};const V=S.water;S.water=function(p,J,s,home){const r=V.apply(this,arguments);if(!home&&J.sw)ShadowSay('water',p,J,s);return r}}
SAGA_MOOD.bright+=' est_samurai est_land est_home est_wall est_mansion';SAGA_MOOD.dark+=' est_king est_blade est_whisper est_sent est_sentfire est_roof est_seen est_fire est_trail est_chest est_water est_ship est_stow est_found est_straw est_dart est_ear est_scout';SAGA_MOOD.grief+=' est_fallen est_fell est_done est_cloth est_silver est_road';
for(const k of'est_samurai_first est_samurai est_land est_road est_home est_king est_blade est_sent est_sentfire est_roof est_glade est_fell est_scout est_water est_stow est_join'.split(' '))WATCH_OF[k]='person';for(const k of['est_wall','est_mansion','est_fire','est_trail'])WATCH_OF[k]='building';for(const k of['est_floor','est_chest'])WATCH_OF[k]='building';for(const k of['est_ship','est_found','est_straw','est_fallen','est_dart','est_ear','est_whisper','est_seen','est_done','est_cloth','est_silver'])WATCH_OF[k]='town';
/* the chapters of the east in the Holy Book (content/east_book.js) have drawings of their own */
{const D=Drawing.pool;Drawing.pool=function(c){const m=/^e:(\w+)$/.exec(c.k),k=m&&{sun:'east_sun',two:'east_two',roof:'east_roof'}[m[1]];return k&&this.has(k)?[k]:D.apply(this,arguments)}}
