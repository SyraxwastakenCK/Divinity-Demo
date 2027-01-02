/* ---- src/ui/eastwar_ui.js ---- */
'use strict';
/* ===== Samurai, ninjas and the east's own royal guard on the screen (src/sim/eastwar.js) ===== */
const EastWarUI={
  age(s){const y=Math.floor((W.time-s)/YEAR);return y<1?'for less than a year':y===1?'for one year':'for '+y+' years'},
  person(p){let h='';if(p.sam){const S=p.sam,t=Folk.tribes.get(p.tribe);h+='<span>Samurai</span><b class="secret">'+this.age(S.since)+(t?', bears the two swords for the '+t.name:'')+'</b>';if(S.land)h+='<span>Land</span><b>given for long service with the sword</b>';if(S.ways)h+='<span>Alone on the road</span><b>'+(S.ways===1?'once':S.ways+' times')+'</b>'}
    if(p.nin){const N=p.nin,J=N.job,o=J&&Folk.tribes.get(J.to);h+='<span>Ninja</span><b class="secret">'+this.age(N.since)+'; nobody at home knows</b><span>Now</span><b>'+(!J?'waiting for someone with silver':J.k==='roam'?'out alone, to keep the hand in':J.stage==='back'||J.stage==='out'?'on the way home':!Shadow.off&&Shadow.now(p,J)?Shadow.now(p,J):J.k==='burn'?'paid for a fire'+(o?' at '+o.camp.name:''):'paid for a death'+(o?' at '+o.camp.name:''))+'</b>'+this.craft(p,N,J)+'<span>Jobs done</span><b>'+(N.done||0)+'</b>'}return h},
  /* what was learned, how it is to be done, and how near they are to being seen (shadow.js) */
  craft(p,N,J){if(Shadow.off)return'';let h='<span>The craft</span><b>'+Shadow.rank(p)+'</b>';if(!J||J.k==='roam')return h;if(J.dis)h+='<span>Dressed as</span><b>'+J.dis+'</b>';if(J.k==='kill'&&J.way&&!J.done)h+='<span>The way</span><b class="secret">'+Shadow.WAYS[J.way]+'</b>';
    if(/^(in|join)$/.test(J.stage)||J.sc===1){const s=J.sus||0;h+='<span>Doubt</span><b>'+(s<.12?'nobody has looked up':s<.5?'somebody has raised their head':s<1?'somebody is almost sure':'seen')+'</b>'}if(J.loot)h+='<span>Carries</span><b class="secret">'+(J.loot.k==='coin'?'silver':J.loot.k==='food'?'food':TRADE_NAME[J.loot.k]||J.loot.k)+' that is not theirs</b>';return h},
  tribe(t){if(!EastWar.land(t))return'';const S=Folk.member(t,p=>p.sam),n=Folk.member(t,p=>p.nin).length;if(!S.length&&!n)return'';return'<div class="sec">The two swords</div><div class="kv"><span>Samurai</span><b>'+(S.length?S.slice(0,6).map(p=>PeopleUI.who(p.id)).join(', ')+(S.length>6?' and '+(S.length-6)+' more':''):'none yet')+'</b><span>Those who go by night</span><b class="secret">'+(n?n+', and only you know their names':'none')+'</b></div>'},
};
{const C=PeopleUI.close_;PeopleUI.close_=function(p){return C.apply(this,arguments)+EastWarUI.person(p)};
 const T=NobleUI.tribe;NobleUI.tribe=function(t){return T.apply(this,arguments)+EastWarUI.tribe(t)}}
;
