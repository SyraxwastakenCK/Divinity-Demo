/* ---- src/ui/nobles_ui.js ---- */
'use strict';
/* ===== The nobles of the desert on the screen =====
   Panel of a person: the house they belong to and what they trade. Panel of a house: whose it is, its storerooms. Panel of a people: its noble houses. */
const NobleUI={
  who(id){return PeopleUI.who(id)},
  person(p){const F=Nobles.fam(p);if(!F)return'';const b=Nobles.house(F),L=F.last;return'<span>Rank</span><b class="secret">'+(F.h===p.id?'head of the '+(F.rul?'ruling ':'noble ')+'house of '+F.nm:'of the '+(F.rul?'ruling ':'noble ')+'house of '+F.nm)+'</b>'+(b?'<span>Lives</span><b>in the family\'s mansion, apart from the others'+(p.couch&&p.state==='sleep'?'; tonight on the couch in the court':'')+'</b>':'<span>Lives</span><b>among the others until the mansion stands</b>')+'<span>Caravans led</span><b>'+(p.trips||'none yet')+'</b>'+(L&&L.p===p.id?'<span>Last bargain</span><b>'+(L.sell?'sold ':'bought ')+(TRADE_NAME[L.k]||L.k)+'</b>':'')},
  house(b){if(b.kind!=='noble_house')return'';const t=Folk.tribes.get(b.tribe),F=t&&t.nob&&t.nob.F.find(F=>F.b===b.id||!b.done&&F.id===b.nobF);if(!F)return b.done?'<span>Nobles</span><b>nobody lives here now</b>':'';return'<span>Nobles</span><b>the '+(F.rul?'ruling ':'')+'house of '+F.nm+', under '+this.who(F.h)+'</b>'+(b.done?'<span>Storerooms</span><b>'+Nobles.goods(F)+'</b><span>Coin</span><b>'+Math.max(0,Math.round(F.c))+'</b><span>Trade</span><b>'+(F.deals?F.deals+(F.deals===1?' bargain':' bargains'):'no bargain yet')+(F.led?', '+F.led+(F.led===1?' caravan':' caravans')+' led':'')+(F.hosted?', '+F.hosted+' received':'')+'</b>':'')},
  tribe(t){const N=t.nob;if(!N||!N.F.length)return'';return'<div class="sec">Noble houses</div><div class="kv">'+N.F.map(F=>{const b=Nobles.house(F);return'<span>House of '+F.nm+'</span><b>'+(F.rul?'rules here; ':'')+'under '+this.who(F.h)+', '+F.m.length+(F.m.length===1?' person':' people')+'. '+(b?'<a data-b="'+b.id+'">Their mansion</a> stands apart from the others':N.pj&&(Settle.byId.get(N.pj)||{}).nobF===F.id?'Their mansion is being built':'No mansion yet')+'. Storerooms: '+Nobles.goods(F)+'. Coin: '+Math.max(0,Math.round(F.c))+(F.led?'. Caravans led: '+F.led:'')+'</b>'}).join('')+'</div>'},
};
{const C=PeopleUI.close_;PeopleUI.close_=function(p){return C.apply(this,arguments)+NobleUI.person(p)};
 const H=Urban.house;Urban.house=function(b){return H.apply(this,arguments)+NobleUI.house(b)};
 const T=PeopleUI.renderTribe;PeopleUI.renderTribe=function(){T.apply(this,arguments);const b=$('#trb'),t=Folk.tribes.get(this.selT);if(!b||b.hidden||!t||!b.querySelector('.kv'))return;const h=NobleUI.tribe(t);if(!h)return;const s=el('div','lifes');s.innerHTML=h;const L=b.querySelectorAll('.lifes');(L[L.length-1]||b.lastElementChild).after(s);this.wire(s)}}
;
