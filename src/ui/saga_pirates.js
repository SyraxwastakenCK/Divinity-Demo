/* ---- src/ui/saga_pirates.js ---- */
'use strict';
/* ===== What the pirates and the alliances bring to the narrator =====
   The lines are in src/content/saga_lines.js (from 'pir_first' on), their recordings in sounds_23.mp3. Like the other newer
   lines: some come through a sentence of the chronicle, what can be watched comes from where it happens. */
const SagaCrew={
  cap(P){const c=P&&P.cap&&Folk.byId.get(P.cap);return c&&!c.dead?c:null},
  /* where a crew is to be seen now: whoever leads it ashore, else its ship, else its fire */
  at(P){return()=>{if(!P||P.over)return null;const G=P.go,s=Pirates.ship(P);if(G&&G.st==='ashore'){const l=Folk.byId.get(G.lead);if(l&&!l.dead)return l}return s&&!s.dead?s:{x:P.x,y:P.y}}},
  say(k,P,who,o){return Saga.cue(k,Object.assign({who:cap(who),on:this.at(P),x:P.x,y:P.y},o||{}))},
};
{const PU=Pirates;
 const C=PU.come;PU.come=function(){const P=C.apply(this,arguments);if(P){P.cap0=P.cap;const c=SagaCrew.cap(P),s=this.ship(P);SagaCrew.say(P.dark?Saga.told.pir_dark?'pir_dark_come':'pir_dark':Saga.told.pir_first?'pir_come':'pir_first',P,P.name+(c?' under '+c.name:'')+(s?', in the '+s.name:''))}return P};
 const L=PU.landing;PU.landing=function(P){const G=P.go,r=L.apply(this,arguments);if(G&&G.k==='raid'&&P.go===G&&G.st==='ashore'){const t=Folk.tribes.get(G.t);if(t)SagaCrew.say(P.dark?'pir_dark_raid':'pir_raid',P,P.name+' at '+t.camp.name+', among the '+t.name,{t:t.id,live:()=>P.go===G&&G.st==='ashore',fin:()=>P.go!==G||G.st!=='ashore'})}return r};
 const B=PU.board;PU.board=function(P,s,G,o,t){const n=P.prizes,r=B.apply(this,arguments);if(P.prizes>n&&t&&Sea.K(o).use!=='war'&&Object.values(s.load||{}).some(v=>v>1))SagaCrew.say(P.dark?'pir_dark_prize':'pir_prize',P,'The '+o.name+' of the '+t.name+', taken by '+P.name,{t:t.id});return r};
 const S=PU.seize;PU.seize=function(P,q,how){const t=Folk.tribes.get(q.tribe),nm=q.name,r=S.apply(this,arguments);if(r&&how==='raid')SagaCrew.say('pir_taken',P,nm+(t?' of the '+t.name:'')+', carried off by '+P.name,{on:()=>q.dead||!q.chain?null:q,t:t?t.id:0});return r};
 const V=PU.sale;PU.sale=function(P,G){const n=this.stats.sold,r=V.apply(this,arguments);if(this.stats.sold>n){const t=Folk.tribes.get(G.t);SagaCrew.say('pir_sold',P,P.name+' at '+(t?t.camp.name:'a foreign shore'),{t:t?t.id:0})}return r};
 const F=PU.feed;PU.feed=function(P,G){const n=this.stats.inns,t=Folk.tribes.get(G.t),inn=t&&this.inn(t),r=F.apply(this,arguments);if(inn&&this.stats.inns>n)SagaCrew.say('pir_inn',P,P.name+' at '+t.camp.name,{t:t.id});return r};
 const I=PU.guestIn;PU.guestIn=function(P,q){const r=I.apply(this,arguments);if(q&&q.pir&&q.pir.st==='stay')SagaCrew.say(P.dark?'pir_dark_slaver':'pir_slaver',P,q.name+', the slave master, and '+P.name,{on:()=>P.over?null:{x:P.x,y:P.y}});return r};
 const H=PU.shift;PU.shift=function(P,Q){if(!P||!Q||P===Q)return H.apply(this,arguments);const a=this.rel(P,Q),r=H.apply(this,arguments),b=this.rel(P,Q);if(a<45&&b>=45)SagaCrew.say('pir_ally',P,P.name+' and '+Q.name);else if(a>-45&&b<=-45)SagaCrew.say('pir_rival',P,P.name+' and '+Q.name);return r};
 const N=PU.heir;PU.heir=function(P){const had=P.cap||P.cap0,r=N.apply(this,arguments),c=SagaCrew.cap(P);if(c)P.cap0=c.id;if(had&&c&&c.id!==had&&!P.over&&W.time-P.at>DAY)SagaCrew.say(P.dark?'pir_dark_captain':'pir_captain',P,c.name+', captain of '+P.name,{on:()=>c.dead?null:c});return r};
 /* the dark crew: the man who goes over, those who are dragged, and the fortresses */
 const MT=PU.meet;PU.meet=function(D,Q){const p=MT.apply(this,arguments);if(p)SagaCrew.say('pir_traitor',D,p.name+', from '+Q.name+' to '+D.name,{on:()=>p.dead?null:p});return p};
 const LI=PU.line;PU.line=function(P,G){const n=this.stats.dragged,r=LI.apply(this,arguments);if(this.stats.dragged>n){const w=Folk.byId.get(G.w),q=G.on.map(i=>Folk.byId.get(i)).find(q=>q&&!q.dead);if(w&&q)SagaCrew.say('pir_dragged',P,q.name+', on the chain of '+w.name,{on:()=>w.dead?null:w})}return r};
 const MO=PU.moor;PU.moor=function(P){const r=MO.apply(this,arguments);if(P.b&&P.fortS!==P.b.x){P.fortS=P.b.x;SagaCrew.say(P.dark?'pir_dark_fort':'pir_fort',P,'The home of '+P.name,{on:()=>P.b?{x:P.b.x,y:P.b.y}:null})}return r}}
/* a sentence about the dark crew; or about them and the crew their strong man came from */
SagaCrew.dark=t=>PIR_CREWS[4].some(n=>t.toLowerCase().includes(n.toLowerCase()));
SagaCrew.old=t=>{const D=Pirates.dark(),p=D&&D.bald&&Folk.byId.get(D.bald),Q=p&&!p.dead&&p.pir&&p.pir.id===D.id&&Pirates.get(p.pir.was);return!!Q&&[D,Q].every(P=>t.toLowerCase().includes(P.name.toLowerCase()))};
/* through the chronicle: the sentences of the pirates and of the envoys */
/* before the older ones: a pirate ship that sinks is not one more wreck of a people */
Saga.rules.unshift(
  [/ met at sea and ran out their guns\.$/,e=>SagaCrew.old(e.text)?'pir_revenge':'pir_duel'],[/ landed at the hidden camp of .+ with drawn swords\.$/,e=>SagaCrew.old(e.text)?'pir_revenge':'pir_storm'],[/ put to sea against the pirates\.$/,'pir_hunted'],
  [/, the ship of .+, was .+/,e=>!Pirates.stats.came?'':SagaCrew.dark(e.text)?'pir_dark_sunk':'pir_sunk'],[/ are no more: nobody of the crew is left\.$| are scattered; the last of them, /,e=>SagaCrew.dark(e.text)?'pir_dark_end':'pir_end'],
  [/ swore an alliance at .+: in every war, side by side\.$/,()=>Saga.told.ally_first?'ally':'ally_first'],[/ swore to stand together against the /,'league'],[/^True to their word, the .+ stood by the /,'ally_war'],
  [/ no longer called the .+ their allies/,'ally_end'],[/^They had sworn to stand together\. The /,'ally_betrayed']);
SAGA_AT.pir_hunted=()=>{const q=Navy.sqs.find(q=>q.b>PIR.HUNT0);return q?Sea.get(q.flag)||null:null};
SAGA_AT.ally_war=t=>near2(Folk.list.filter(p=>t&&p.tribe===t.id&&p.war&&!p.dead),t.camp.x,t.camp.y);
/* their music, and how near the view goes */
SAGA_MOOD.dark+=' pir pir_come pir_raid pir_prize pir_inn pir_slaver pir_rival pir_duel pir_storm pir_hunted league pir_dark pir_dark_come pir_traitor pir_dragged pir_dark_raid pir_dark_prize pir_dark_fort pir_fort pir_guns pir_dark_slaver pir_revenge pir_dark_captain';
SAGA_MOOD.bright+=' ally ally_war';
SAGA_MOOD.grief+=' pir_taken pir_sold pir_sunk pir_captain pir_end ally_end ally_betrayed pir_dark_sunk pir_dark_end';
for(const[g,k]of[['ship','pir_first pir_come pir_prize pir_duel pir_hunted pir_sunk pir_dark pir_dark_come pir_dark_prize pir_dark_sunk pir_guns pir_dark_fort pir_fort'],['battle','pir_raid pir_storm pir_dark_raid pir_revenge'],['person','pir_taken pir_sold pir_inn pir_slaver pir_ally pir_rival pir_captain pir_end ally_war pir_traitor pir_dragged pir_dark_slaver pir_dark_captain pir_dark_end']])for(const x of k.split(' '))WATCH_OF[x]=g;
/* a world that has had its first alliance, or its first pirates, before these lines */
{const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);if(!Saga.told.ally_first&&([...Folk.tribes.values()].some(t=>t.allies&&Object.keys(t.allies).length)||History.log.some(e=>/ swore an alliance at /.test(e.text))))Saga.mark('ally_first',0);if(!Saga.told.pir_first&&Pirates.stats.came>0)Saga.mark('pir_first',0);if(!Saga.told.pir_dark&&Pirates.stats.dark>0)Saga.mark('pir_dark',0);return r}}
