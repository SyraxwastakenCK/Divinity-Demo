/* ---- src/ui/lighters_ui.js ---- */
'use strict';
/* ===== What the panels say about ships at anchor and their transport ships (lighters.js) ===== */
{const D0=Sea.doing;Sea.doing=function(s,t){if(!Lighters.big(s))return D0.apply(this,arguments);const J=s.job;
   if(s.mv&&s.st==='moored')return'being towed from the slip out to its anchorage';
   if(s.st==='moored')return D0.apply(this,arguments).replace('at the pier','at anchor off '+(t?t.camp.name:'the shore'));
   if(J&&J.un)return'at anchor, while its transport ship brings the crew ashore';
   if(s.rd&&s.rd.ld)return'at anchor off the shore, while its transport ship lands '+(J&&J.kind==='raid'?'the warriors':J&&J.kind==='colony'?'the settlers':J&&J.kind==='trade'?'the goods':'people');
   if(s.rd&&J&&J.stage==='back'&&Lighters.busy(s))return'at anchor off the shore, waiting for its transport ship';
   if(s.st==='board'&&s.bo&&s.bo.some(b=>b.L.length))return D0.apply(this,arguments).replace('taking people aboard','at anchor, taking people aboard by transport ship');
   return D0.apply(this,arguments)};
 Lighters.line=function(s){const B=this.boats(s),n=B.length,at={deck:'on deck',pier:'at the pier',beach:'on the shore',sea:'under way'};return'<span>Transport ship'+(n>1?'s':'')+'</span><b>'+(n>1?n+', ':'')+[...new Set(B.map(b=>at[b.bs]+(b.L.length?' with '+b.L.length+' aboard':'')))].join('; ')+'</b>'};
 const R0=PeopleUI.renderS;PeopleUI.renderS=function(){const r=R0.apply(this,arguments),s=Sea.get(Sea.sel),k=s&&Lighters.big(s)&&s.st!=='sink'&&document.querySelector('#hum .kv');if(k)k.insertAdjacentHTML('beforeend',Lighters.line(s));return r}}

;
