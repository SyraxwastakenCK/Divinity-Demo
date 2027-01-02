'use strict';
/* ===== The stag and the wolf in the panels: what the god knows, and what people say (src/sim/myth.js) =====
   "What it is" is the truth and stands only where the god looks. "What they say" is a story, with how many believe it. */
const MythUI={
  who(b){const n=Math.max(1,Math.min(9,Math.round(b*10)));return n+' in 10 say so'},
  line(t,k){const e=Myth.of(t,k);if(!e)return'';return'It is '+Myth.text(k,e.tell)+' <span>('+this.who(e.bel)+')</span>. Others: it is '+Myth.text(k,e.alt)+'. <span>('+(e.wit.length?e.wit.length+' alive '+(e.wit.length>1?'have':'has')+' seen it':e.old?'nobody alive has seen it: only a story now':e.from?'heard from the '+e.from:'nobody here has seen it clearly')+')</span>'},
  tribe(t){if(!t.myth)return'';let h='';for(const k of['stag','wolf','siren'])if(t.myth[k])h+='<span>'+(k==='stag'?'The White Stag':k==='wolf'?'The Night Wolf':'The Voice in the Sea')+'</span><b>'+this.line(t,k)+'</b>';return h?'<div class="sec">Stories nobody can prove</div><div class="kv">'+h+'</div>':''},
  person(p){if(p.age<7||!Folk.tribes.get(p.tribe))return'';let h='';for(const k of['stag','wolf','siren']){const m=Myth.mind(p,k),q=m&&Myth.quote(p,k);if(q)h+='<span>Of '+MYTH_NAME[k]+'</span><b>&ldquo;'+q+'&rdquo;'+(m.saw?' <span>(has seen it)</span>':'')+'</b>'}return h},
  /* what the peoples say of a beast that walks now */
  told(k){const N={};let n=0;for(const t of Folk.tribes.values()){const e=Myth.of(t,k);if(e){n++;N[e.tell]=(N[e.tell]||0)+1}}if(!n)return'nothing yet: no people has met it';return Object.keys(N).sort((a,b)=>N[b]-N[a]).slice(0,3).map(id=>Myth.text(k,id)+(N[id]>1?' ('+N[id]+' peoples)':'')).join('; ')+'. None of them knows.'},
};
{const M=LifeUI.mind;LifeUI.mind=function(a){const h=M.apply(this,arguments),k=MYTH_OF[a.myth];if(!k)return h;const L=Providence.leg.find(q=>q.id===a.id),T=L&&L.wrath&&Folk.tribes.get(L.wrath);
   return h+'<span>What it is</span><b class="secret">'+(k==='stag'?'your reflection; '+Myth.look():'your anguish and your anger'+(L&&L.curse?', torn loose when the White Stag was killed':T?', which fell on the '+T.name+' and got up again':''))+'</b><span>What people say</span><b>'+MythUI.told(k)+'</b>'};
 const F=PeopleUI.faith;PeopleUI.faith=function(t){return F.apply(this,arguments)+MythUI.tribe(t)};
 const P=Beyond.person;Beyond.person=function(p){return P.apply(this,arguments)+MythUI.person(p)};
 const H=Holy.html;Holy.html=function(t){const h=H.apply(this,arguments),C=Holy.of(t);if(!h||!C)return h;const i=h.lastIndexOf('</div>'),m=Math.min(1,(C.mercy||0)/Myth.MERCY);
   return h.slice(0,i)+'<span>What it is</span><b class="secret">your own anguish; they do not know that</b><span>Forgive them</span><b>heal, feed or shield them, and it will lie down'+(m>0?' ('+Math.round(m*100)+'% done)':'')+'</b>'+h.slice(i)}}
/* the narrator tells the god; the peoples hear nothing of it */
Saga.rules.unshift([/^By the fire .+ They did not agree\.$/,'tale_doubt'],[/with their own eyes is gone\. What is left is a story/,'tale_fades']);
SAGA_AT.lore_stag=SAGA_AT.stag_come;SAGA_AT.lore_wolf=SAGA_AT.wolf_wrath=SAGA_AT.wolf_haunts;
SAGA_MOOD.dark+=' lore_wolf wolf_wrath';SAGA_MOOD.grief+=' tale_fades forgiven';
WATCH_OF.lore_stag=WATCH_OF.lore_wolf=WATCH_OF.wolf_wrath='person';
DV.on('historyEvent',(t,e)=>{if(!t||!e||!e.text.startsWith('Nobody among the '+t.name+' can say what '))return;if(/Voice in the Sea is\./.test(e.text))return;const k=/White Stag is\./.test(e.text)?'white_stag':'night_wolf',a=Holy.leg(k);if(a)Saga.cue(k==='white_stag'?'lore_stag':'lore_wolf',{who:MYTH_NAME[MYTH_OF[k]].replace(/^t/,'T')+', near '+t.camp.name,x:a.x,y:a.y,t:t.id})});
DV.on('wrathWalks',(t,a)=>{Saga.cue('wolf_wrath',{who:'The Night Wolf, near '+t.camp.name,x:a.x,y:a.y,t:t.id});HUD.toast('Your anger walks','What you did to the '+t.name+' has grown teeth. Be good to them again and it will lie down.',{cls:'bad',icon:'alert',long:1,go:[a.x,a.y]})});
DV.on('forgiven',t=>Saga.cue('forgiven',{who:'The '+t.name,x:t.camp.x,y:t.camp.y,t:t.id}));
