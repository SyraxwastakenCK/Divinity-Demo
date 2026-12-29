'use strict';
/* ===== What the narrator says of the holy beasts =====
   The White Stag, the Night Wolf, the Ember Eagle and the Old Bear (providence.js, holy.js), the animal a people holds sacred
   (faith.js) and the creature of the god (familiar.js). The view goes to the beast itself while it can be seen, and to the place
   where it knelt or fell afterwards. */
{const L=k=>()=>{const M=Providence.leg.filter(M=>M.k===k).pop(),a=M&&Eco.byId.get(M.id);return a&&!a.dead?a:M&&!M.away?{x:M.x,y:M.y}:null},
  /* what goes up into the sky, or comes apart into shadow */
  gone=(h,k)=>()=>Eco.corpses.find(c=>c.holy===h)||L(k)();
 Object.assign(SAGA_AT,{stag_come:L('white_stag'),stag_met:L('white_stag'),stag_spared:L('white_stag'),stag_hunted:L('white_stag'),stag_gone:gone(1,'white_stag'),stag_slain:gone(1,'white_stag'),
  wolf_haunts:L('night_wolf'),wolf_prowls:L('night_wolf'),wolf_mist:L('night_wolf'),wolf_driven:L('night_wolf'),wolf_killer:L('night_wolf'),wolf_slain:gone(2,'night_wolf'),
  eagle_come:L('ember_eagle'),eagle_met:L('ember_eagle'),eagle_fell:L('ember_eagle'),eagle_gone:L('ember_eagle'),phoenix:L('ember_eagle'),
  bear_come:L('old_bear'),bear_met:L('old_bear'),bear_gone:L('old_bear'),
  atonement:t=>t&&t.rite?t.rite:null,familiar:()=>Familiar.beast(),familiar_rises:()=>Familiar.beast(),
  beast_sacred:t=>{const k=t&&t.faith&&t.faith.cust&&t.faith.cust.taboo;return k?near2(Eco.list.filter(a=>!a.dead&&!a.owner&&a.spId.includes(k)&&Math.hypot(a.x-t.camp.x,a.y-t.camp.y)<30),t.camp.x,t.camp.y):null}})}
/* before the older rules: these say more than "a legend walks" */
Saga.rules.unshift(
  [/^The White Stag came into the world\.$/,'stag_come'],[/^The Night Wolf came into the world\.$/,'wolf_prowls'],[/^The Ember Eagle came into the world\.$/,'eagle_come'],[/^The Old Bear came into the world\.$/,'bear_come'],
  [/ met the White Stag and lived/,'stag_met'],[/ met the Ember Eagle and lived/,'eagle_met'],[/ met the Old Bear and lived/,'bear_met'],
  [/saw the White Stag between the trees, and lowered their spears\.$/,'stag_spared'],[/wanted the antlers of the White Stag over the door\./,'stag_hunted'],[/The White Stag knelt, and rose, and went up into the sky\.$/,'stag_gone'],
  [/ asked the White Stag to forgive them/,'atonement'],[/^Something as large as a horse goes round /,'wolf_prowls'],[/^It was .+ who had killed the White Stag, and it was /,'wolf_killer'],[/ drove the Night Wolf off, bleeding\./,'wolf_driven'],[/ the Night Wolf stood between the houses all the same\.$/,'wolf_mist'],
  [/^The Ember Eagle fell from the sky in flames\.$/,'eagle_fell'],[/^The Ember Eagle was seen no more\.$/,'eagle_gone'],[/^The Old Bear was seen no more\.$/,'bear_gone'],
  [/ is sacred to the .+: their hunters no longer kill it\.$/,'beast_sacred'],[/ was struck down and lay as if dead\. In the evening it got up again\.$/,'familiar_rises']);
/* whom it has taken: the look stays with the wolf (nothing of what it does is shown nearer than the world shows it) */
{const H=Holy.hit;Holy.hit=function(a,M,p,dm){const t=p&&Folk.tribes.get(p.tribe),nm=p&&p.name,r=H.apply(this,arguments);if(r&&!(t&&Saga.q.some(e=>e.k==='wolf_killer')))Saga.cue('wolf_takes',{who:nm+(t?' of the '+t.name:'')+', taken by the Night Wolf',x:t?t.camp.x:p.x,y:t?t.camp.y:p.y,t:t?t.id:0});return r}}
SAGA_MOOD.bright+=' stag_come stag_met stag_spared eagle_come eagle_met phoenix beast_sacred familiar_rises bear_met wolf_driven';
SAGA_MOOD.dark+=' stag_hunted wolf_prowls wolf_mist wolf_killer';
SAGA_MOOD.grief+=' stag_gone wolf_takes eagle_fell eagle_gone bear_gone atonement';
for(const k of'stag_come stag_met stag_spared stag_hunted stag_gone stag_slain wolf_prowls wolf_killer wolf_driven wolf_mist wolf_slain eagle_come eagle_met eagle_gone phoenix bear_come bear_met bear_gone beast_sacred familiar_rises familiar_dead atonement'.split(' '))WATCH_OF[k]=WATCH_OF[k]||'person';
