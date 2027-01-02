/* ---- src/ui/saga_hand.js ---- */
'use strict';
/* ===== What the narrator says when somebody is killed in the dark =====
   The cup and the knife (sim/intrigue.js, statecraft.js, conquest.js) and the ruler to whose bed someone in black found the way (sim/eastwar.js).
   Lines: content/saga_lines.js, hid_... and est_lord. What was done is heard from the chronicle; who is thinking of it, only the god is told. */
const SagaHand={
  tg:null,   /* the ruler whom somebody in black is about to reach */
  rules:[
    [/ was found dead one morning, .+ Before the day was over .+ sat in the seat\.$/,()=>'hid_seat'],[/ was murdered in the hall\. .+, who had plotted it, took the seat\.$/,()=>'hid_seat'],
    [/ was murdered: poisoned\.$/,()=>SagaHand.tg?'':'hid_cup'],[/ was murdered: stabbed in the night\.$/,()=>SagaHand.tg?'':'hid_knife'],
    [/^Not a door was broken and not a dog had barked\./,()=>SagaHand.tg?'est_lord':''],
    [/^The hand behind the death of .+ was /,()=>'hid_hand'],[/^The .+ know now that .+ had .+ killed\.$/,()=>'hid_realm'],
    [/^A plot of .+ against the life of .+ was found out\.$/,()=>'hid_foiled'],[/ had meant to kill .+\.$/,()=>'hid_foiled'],[/^A plot against the .+ was found out: /,()=>'hid_foiled'],
    [/^Someone tried to kill |^Someone put poison in the cup of the governor | tried to kill .+ and was caught\.$/,()=>'hid_lived'],
    [/, who governed .+, was found dead at the foot of the stairs\.$/,()=>'hid_gov']],
  match(e){for(const[r,k]of this.rules)if(r.test(e.text)){const q=k(e);if(q&&SAGA[q])return q}return''},
};
{const M=Saga.match;Saga.match=function(e){return SagaHand.match(e)||M.apply(this,arguments)}}
/* only the god sees the thought */
{const B=Intrigue.begin;Intrigue.begin=function(p,q,why,t){const s=B.apply(this,arguments),v=q&&Folk.tribes.get(q.tribe);if(s&&v&&(why==='realm'||q.id===v.chief))Saga.cue('hid_plot',{who:p.name+(v===t?'':' of the '+t.name)+', thinking of '+q.name+(v===t?'':' of the '+v.name),x:p.x,y:p.y,t:t.id,on:()=>p.dead?null:p,live:()=>!s.over&&!p.dead});return s}}
/* a ruler, and somebody in black: whether the chronicle has room for a word about the doors or not, the god is told */
{const A=EastWar.act;EastWar.act=function(p,t,o,J,X){const q=J.k==='kill'&&X&&X[3],v=q&&Folk.tribes.get(q.tribe);SagaHand.tg=v&&v.chief===q.id?q:null;const g=SagaHand.tg,k=g&&{who:'In the house of '+g.name+', who ruled the '+v.name,x:q.x,y:q.y,t:v.id};
   try{return A.apply(this,arguments)}finally{if(g&&g.dead)Saga.cue('est_lord',k);SagaHand.tg=null}}}
{const who=SAGA_FIND.who;Object.assign(SAGA_AT,{hid_seat:who,hid_lived:who})}
SAGA_MOOD.dark+=' hid_plot hid_seat hid_foiled hid_lived hid_realm est_lord';SAGA_MOOD.grief+=' hid_cup hid_knife hid_hand hid_gov';
for(const k of['hid_plot','hid_seat','hid_lived'])WATCH_OF[k]='person';for(const k of['hid_cup','hid_knife','hid_hand','hid_foiled','hid_realm','hid_gov','est_lord'])WATCH_OF[k]='town';
/* the chapters of the hidden hand (content/hidden_book.js) have drawings of their own; before there were halls and castles, the others */
{const D=Drawing.pool;Drawing.pool=function(c){const m=/^k:(\w)$/.exec(c.k);if(m){const L=m[1]==='e'?['kill_east']:m[1]==='d'?['kill_desert']:c.at>YEAR*40?(/\bcup\b|drank|wine/.test((c.V&&c.V[0]&&c.V[0].x)||c.T||'')?['kill_cup','kill_stair']:['kill_stair','kill_cup']):[],q=L.filter(k=>this.has(k));if(q.length)return q}return D.apply(this,arguments)}}
