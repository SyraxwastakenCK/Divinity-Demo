/* ---- src/sim/town.js ---- */
'use strict';
/* ===== Phase 3.6: towns =====
   A village of the Medieval age (or a big Early Medieval one that has grown a market) is a town. A town grows by
   quarters, each in its own place round the square (Layout in camplife.js):
     the market      stalls round the square, an inn for the traders who come, a warehouse for the goods
     the craftsmen's quarter   the guild halls and workshops, out towards the woods
     the homes       the town houses on the streets (merchants and the well-off in the bigger houses)
     the holy quarter          the chapel and temples on the quiet high side
     the lord's seat the manor, keep or castle of the ruler (polity.js) on the far side, above the town
   Market days  every fourth day, from mid morning to early afternoon, the townsfolk go to the stalls; stall keepers stand
                behind them. A town with a market trades further, more often and in bigger loads (Trade.boost).
   Guilds       once the craft guilds are known, every trade with two or more masters in the town forms its guild with a
                master at its head; a guild with its own hall works a third faster, one without a hall a sixth faster.
   Adding a quarter, a guild or a town building: TOWN_GUILDS below, Town.need(), and a zone in Town.zone(). */

Object.assign(SHELTER,{
  market_stall:{name:'Market stall',cat:'market',cap:0,cost:{wood:3,thatch:1},work:14,foot:1.6,fn:'A trestle and an awning on the square: on market days goods change hands here.'},
  inn:{name:'Inn',cat:'market',cap:0,cost:{wood:8,stone:4,thatch:2},work:50,foot:2.2,light:1,lightY:.4,fn:'Beds and a fire for traders and travellers: traders from further off come to a town with an inn.'},
  inn_court:{name:'Coaching inn',cat:'market',cap:0,cost:{wood:10,stone:8},work:64,foot:2.3,light:1,lightY:.4,fn:'A great inn round a yard, with stables for the carts of the long-distance traders.'},
  timber_warehouse:{name:'Warehouse',cat:'storage',cap:0,cost:{wood:10,stone:2},work:44,foot:2.3,fn:'The market\'s store: traded goods wait here, dry and counted.'},
  guild_house:{name:'Guild house',cat:'guild',cap:0,cost:{stone:8,wood:6},work:60,foot:2.2,fn:'The hall of one craft\'s guild: its masters meet, set prices and train apprentices here.'},
  cooperage:{name:'Cooperage',cat:'workshop',cap:0,cost:{wood:8,stone:2},work:40,foot:2.1,fn:'Barrels and casks: salted meat, grain and ale keep a tenth longer.'},
  merchant_house:{name:'Merchant\'s house',cat:'shelter',cap:9,warm:1,cost:{wood:8,stone:8},work:72,foot:2.2,era:4,fn:'The tall house of a merchant family, with a store on the ground floor.'},
  arcade_house:{name:'Arcaded house',cat:'shelter',cap:9,warm:.95,cost:{stone:9,wood:6},work:70,foot:2.2,era:4,fn:'Shops under arches on the square, the family above.'},
  courtyard_house:{name:'Courtyard house',cat:'shelter',cap:10,warm:1,cost:{stone:10,wood:7},work:76,foot:2.3,era:4,fn:'Rooms round a private yard: a house for a large household.'},
  hall_house:{name:'Hall house',cat:'shelter',cap:9,warm:.95,cost:{wood:10,stone:4},work:70,foot:2.3,era:4,fn:'A great open hall with chambers at either end.'},
});
/* the town houses of the Medieval age: the merchants' and the well-off households' among them */
ERA_HOUSES[4].any.push('hall_house','courtyard_house');
const TOWN_GUILDS={smith:{name:'Smiths\' guild',of:'smiths'},potter:{name:'Potters\' guild',of:'potters'},toolmaker:{name:'Toolmakers\' guild',of:'toolmakers'},
  miner:{name:'Miners\' guild',of:'miners'},woodcutter:{name:'Carpenters\' guild',of:'carpenters'},scribe:{name:'Scribes\' guild',of:'scribes'},herder:{name:'Drovers\' guild',of:'drovers'}};
Object.assign(FOLK_STATE,{market:'At the market',sell:'Selling at the market'});
Object.assign(COMMIT,{market:9,sell:12});

const Town={
  /* a town: the Medieval age, or a big Early Medieval village with a market */
  is(t){if(!t||t.camp.kind!=='village')return false;if((t.era||1)>=4)return true;return(t.era||1)>=3&&t.members.size>=30&&this.stalls(t).length>=2},
  stalls(t){return Settle.of(t).filter(b=>b.kind==='market_stall'&&b.done)},
  has(t,k){return Settle.of(t).some(b=>b.kind===k&&b.done)},
  /* the places of a town's quarters (Layout.zone) */
  zone(kind){if(kind==='market_stall'||kind==='inn'||kind==='inn_court'||kind==='timber_warehouse')return'market';
    if(kind==='guild_house'||kind==='cooperage')return'guild';
    if(kind==='council_lodge'||kind==='treasury'||kind==='temple_court')return'core';   /* the council hall and the treasury stand by the square */
    if(typeof POLITY_SEATS!=='undefined'&&POLITY_SEATS.includes(kind))return'lord';return null},
  /* what a town asks to be built (called from Settle.need after Tech.need) */
  need(t,ppl,mine){if(t.camp.kind!=='village'||(t.era||1)<3)return null;const n=ppl.length,K=t.knows||{},cnt=k=>mine.filter(b=>b.kind===k).length,ns=t.noSite||{},recent=k=>ns[k]&&W.time-ns[k]<YEAR;
    const trades=t.stats.trades||0,stalls=cnt('market_stall'),want=Math.min(6,1+Math.floor(n/10)+(trades>=4?1:0));
    if(n>=22&&stalls<want&&!recent('market_stall'))return{kind:'market_stall',why:stalls?'the market is too small for the town':'the people want a market on the square'};
    if(stalls>=2&&!cnt('inn')&&!cnt('inn_court')&&(trades>=2||n>=30)&&!recent('inn'))return{kind:'inn',why:'traders and travellers need beds'};
    if(stalls>=3&&!cnt('timber_warehouse')&&trades>=4&&!recent('timber_warehouse'))return{kind:'timber_warehouse',why:'the traded goods need a store'};
    if(K.guilds){const G=t.guilds||{};for(const r in G)if(!G[r].hall&&cnt('guild_house')<Math.min(3,Object.keys(G).length)&&!recent('guild_house'))return{kind:'guild_house',why:'the '+TOWN_GUILDS[r].name.toLowerCase()+' wants its own hall',guild:r}}
    if(K.guilds&&(t.era||1)>=4&&!cnt('cooperage')&&n>=30&&!recent('cooperage'))return{kind:'cooperage',why:'the food of a town needs barrels to keep'};
    if((t.era||1)>=4&&cnt('inn')&&!cnt('inn_court')&&trades>=12&&n>=45&&!recent('inn_court'))return{kind:'inn_court',why:'the long-distance traders need a great inn'};
    if((t.era||1)>=4&&trades>=6&&!cnt('merchant_house')&&!recent('merchant_house'))return{kind:'merchant_house',why:'the merchant families want a house worthy of their trade'};
    if((t.era||1)>=4&&stalls>=3&&!cnt('arcade_house')&&!recent('arcade_house'))return{kind:'arcade_house',why:'shops are wanted under arches on the square'};
    return null},
  /* craft speed: guilds (tech.js work) */
  guild(t,role){if(t.strikeUntil&&W.time<t.strikeUntil&&/smith|potter|toolmaker|miner|woodcutter/.test(role))return .4;   /* the guilds are on strike (statecraft.js) */
    if(!t.knows||!t.knows.guilds)return 1;const G=t.guilds&&t.guilds[role];return G?(G.hall?1.33:1.17):1.08},
  /* trade: a town with a market trades further, more often and in bigger loads (trade.js) */
  boost(t){const s=this.stalls(t).length;if(!s)return{range:1,every:1,load:1};const inn=this.has(t,'inn')||this.has(t,'inn_court');
    return{range:1+s*.08+(inn?.25:0)+(this.has(t,'inn_court')?.25:0),every:Math.max(.45,1-s*.1),load:1+s*.15+(this.has(t,'timber_warehouse')?.3:0)}},
  marketDay(){return Math.floor(W.time/DAY)%4===0},
  /* every day: the guilds (from Econ.tick, every quarter day) */
  tick(t,ppl){if(W.time-(t.townT||0)<DAY/2)return;t.townT=W.time;
    const town=this.is(t);if(town&&!t.townAt){t.townAt=W.time;Folk.event(t,t.camp.name+' had become a town: '+ppl.length+' people'+(this.stalls(t).length?', a market on the square':'')+', streets of houses and the workshops of the crafts.','settlement');
      if(typeof History!=='undefined')History.add(t,t.camp.name+' of the '+t.name+' became a town.','era')}
    if(this.marketDay()&&this.stalls(t).length&&t.marketDay!==Math.floor(W.time/DAY)){t.marketDay=Math.floor(W.time/DAY);t.markets=(t.markets||0)+1;if(t.markets===1)Folk.event(t,'The first market day was held on the square of '+t.camp.name+'.','economy')}
    /* guilds */
    if(t.knows&&t.knows.guilds){const G=t.guilds||(t.guilds={});
      for(const r in TOWN_GUILDS){const M=ppl.filter(p=>p.role===r&&p.age>=16);
        if(!G[r]&&M.length>=2){const m=M.sort((a,b)=>(b.skill.craft||0)+b.age*.01-(a.skill.craft||0)-a.age*.01)[0];G[r]={since:W.time,master:m.id,hall:0};
          Folk.event(t,'The '+TOWN_GUILDS[r].of+' of '+t.camp.name+' formed the '+TOWN_GUILDS[r].name+', with '+m.name+' as its master.','economy');Folk.note(m,'Became master of the '+TOWN_GUILDS[r].name)}
        else if(G[r]){const m=Folk.byId.get(G[r].master);if(!m||m.dead||m.role!==r){const n=M.sort((a,b)=>(b.skill.craft||0)-(a.skill.craft||0))[0];if(n){G[r].master=n.id;Folk.note(n,'Became master of the '+TOWN_GUILDS[r].name)}else G[r].master=0}
          const h=G[r].hall&&Settle.byId.get(G[r].hall);if(G[r].hall&&(!h||h.gone))G[r].hall=0}}
      /* a finished guild house belongs to the first guild without one */
      for(const b of Settle.of(t))if(b.kind==='guild_house'&&b.done&&!Object.values(G).some(g=>g.hall===b.id)){const r=Object.keys(G).find(k=>!G[k].hall);if(r){G[r].hall=b.id;b.guild=r;Folk.event(t,'The '+TOWN_GUILDS[r].name+' of '+t.camp.name+' moved into its own hall.','economy')}}}},
  /* the townsfolk on a market day (Folk.decide, before the builders' work); true when handled */
  market(p,t,c){if(!this.marketDay()||c.hr<9.5||c.hr>14||p.age<10||p.hp<.4||p.preg>.7)return false;const S=this.stalls(t);if(!S.length)return false;
    const k=p.id%S.length,b=S[k],keeper=Folk.member(t,q=>q.state==='sell'&&q.tgt===b.id).length===0&&(p.role==='farmer'||p.role==='potter'||p.role==='toolmaker'||p.role==='herder'||p.role==='woodcutter');
    if(keeper&&Math.random()<.5){Folk.set(p,'sell',b.x+.1,b.y-.25);p.tgt=b.id;p.face=1;return true}
    if(Math.random()>.3)return false;const a=Math.random()*6.283;Folk.set(p,'market',b.x+Math.cos(a)*.9,b.y+.55+Math.abs(Math.sin(a))*.4);p.tgt=b.id;return true},
  /* for the tribe panel */
  quarters(t){const S=Settle.of(t).filter(b=>b.done),q={market:[],guild:[],homes:0,holy:[],lord:[]};
    for(const b of S){const d=SHELTER[b.kind],z=Layout.zone(b.kind);if(z==='market')q.market.push(d.name);else if(z==='guild'||z==='work')q.guild.push(d.name);else if(z==='lord')q.lord.push(d.name);else if(z==='sacred')q.holy.push(d.name);else if(d.cat==='shelter')q.homes++}
    return q}
};

;
