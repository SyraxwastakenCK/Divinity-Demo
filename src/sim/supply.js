/* ---- src/sim/supply.js ---- */
'use strict';
/* ===== Supply, demand and what a town lives by (Phase 7.3) =====
   market.js had one rule for prices: how much is needed against how much there is. Here every price has its reasons, and
   each of them is something that is really so in the world at that moment:
     scarcity     what is needed against what lies in the stores; one thing can stand in for another (grain for meals, cloth
                  for hides, wood for coal), so nobody pays any price for salt fish while the barn is full
     making       more is made than used, or the store is running down
     season       grain is dear before the harvest and cheap after it; wood, coal and warm things are dear in winter
     harvest      fields that failed, drought, plague
     the road     a good that a neighbour has too much of costs no more here than there plus the way (cost); one that a
                  neighbour pays well for is not given away at home
     the cut      who brought it before no longer comes: war, a closed market, a siege, a blockade, sickness at the gates
     war          what an army eats, wears and carries
     the barns    more in store than there is room for: it is sold cheap, and part of it spoils
   There is no dice in any of it.
   Goods are followed from people to people (move): who feeds whom, what share of its salt a town has from where. From that,
   from the ledger, the ground, the harbour and the workshops comes what a town lives by (character): a farming town, a
   mining town, a port, a market town that buys to sell again, a city that lives on other people's grain.
   Those who can pay in coin buy with coin when they have nothing else to give (coin trade, Trade.plan).
   Prices also reach the work: more fields where grain sells, one more digger where the ore sells, merchants who fill the
   warehouse with what is dear elsewhere.
   Kept in t.mkt: im / ex {good:{people:amount of a year}}, eco (character), av (usual price), ph (prices of past years).
   Supply.off=1 brings back the prices and the trade before this phase. */
const SUPPLY_FOR={food:{grain:2.2},grain:{food:.3},hides:{wool:.6,cloth:.8},wool:{hides:.5,cloth:.8},cloth:{wool:.7,hides:.5},coal:{wood:.35},wood:{coal:.6},metal:{copper:.5,ore:.3},copper:{metal:.6},ore:{copper:.5,metal:.8},pots:{clay:.15},luxury:{gold:.4}};
const SUPPLY_ECO={farm:{name:'Farming town',what:'grain and bread'},herd:{name:'Herding town',what:'its herds'},fish:{name:'Fishing town',what:'the sea'},wood:{name:'Timber town',what:'its woods'},mine:{name:'Mining town',what:'what lies in the ground'},craft:{name:'Town of craftsmen',what:'the work of its hands'},
  port:{name:'Trading port',what:'the ships that come and go'},market:{name:'Market town',what:'buying and selling'},city:{name:'City fed by others',what:'grain from elsewhere'},self:{name:'Keeps itself',what:'what its own land gives'}};
const Supply={
  off:0,W:new Map(),acc:0,said:0,stats:{coin:0,shocks:0,spoilt:0},
  reset(){this.W=new Map();this.acc=0;this.said=0;this.stats={coin:0,shocks:0,spoilt:0}},
  T(i){return Folk.tribes.get(+i)},
  M(t){const M=Market.of(t);if(!M.im)M.im={};if(!M.ex)M.ex={};if(!M.av)M.av={};return M},
  /* ---------- goods from people to people ---------- */
  move(a,b,k,v,sea){if(!a||!b||!(v>0)||!TRADE_VAL[k])return;const A=this.M(a),B=this.M(b),e=A.ex[k]||(A.ex[k]={}),i=B.im[k]||(B.im[k]={});e[b.id]=(e[b.id]||0)+v;i[a.id]=(i[a.id]||0)+v;if(sea){A.sea=(A.sea||0)+v*TRADE_VAL[k];B.sea=(B.sea||0)+v*TRADE_VAL[k]}
    const S=A.src&&A.src[k];if(S)A.src[k]=Math.max(0,S-v)},
  sum(o){let s=0;if(o)for(const i in o)s+=o[i];return s},
  /* half of what was a year ago is remembered: the numbers are 'about a year of trade' */
  fade(M){for(const L of[M.im,M.ex])for(const k in L){for(const i in L[k])if((L[k][i]*=.917)<.05)delete L[k][i];if(!Object.keys(L[k]).length)delete L[k]}if(M.sea)M.sea=M.sea<.1?0:M.sea*.917},
  /* what a people uses of a good in a year (eight days) */
  use(t,k){const n=t.members.size;if(k==='food')return n*.67*8;if(k==='grain')return n*.67*8/2.6;const r=Econ.rate(t,k);return Math.max(r?r[1]*8:0,Trade.need(t,k)*.6,.5)},
  share(t,k,id){const M=t.mkt,L=M&&M.im&&M.im[k];if(!L||!L[id])return 0;return Math.min(1,L[id]/Math.max(this.use(t,k),this.sum(L)))},
  /* of all it eats, how much came from others */
  fed(t){const M=t.mkt;if(!M||!M.im)return 0;return Math.min(1,(this.sum(M.im.food)+this.sum(M.im.grain)*2.6)/(t.members.size*.67*8))},
  /* is the way between two peoples closed for traders? '' or the reason */
  cut(t,o,sea){if(!o||o.gone)return'they are no more';if(War.at(t,o))return'they are at war';if(Diplomacy.pact(t,o,'embargo'))return'their markets are closed to each other';if(typeof Siege!=='undefined'){if(Siege.shut(t))return'the town is besieged';if(Siege.shut(o))return o.camp.name+' is besieged'}
    if(sea&&typeof Navy!=='undefined'){if(Navy.blk(t))return'the harbour is closed by enemy ships';if(Navy.blk(o))return'the harbour of '+o.camp.name+' is closed'}
    if(typeof Plague!=='undefined'){if(Plague.closed(t))return'the gates are shut against the sickness';if(Plague.closed(o))return o.camp.name+' has shut its gates against the sickness'}if(Polity.feud(t,o))return'there is blood between them';if(Statecraft.rel(t,o)<-30)return'there is bad blood between them';return''},
  /* what the way adds to a price: distance, the road, the tolls */
  cost(t,o){const d=Math.hypot(t.camp.x-o.camp.x,t.camp.y-o.camp.y),free=typeof Treaty!=='undefined'&&!Treaty.off&&Treaty.has(t,o,'access');return(.08+d/95/Roads.boost(t,o))*(typeof Bazaar!=='undefined'&&Bazaar.has(o,'trading_post')?.8:1)+(!free&&(o.laws||[]).includes('road_toll')?.08:0)},
  /* those it really trades with */
  partners(t){const L=[];for(const i in t.ties||{}){if(!(t.ties[i]>=1))continue;const o=this.T(i);if(o&&o!==t&&o.mkt)L.push(o)}return L},
  /* ---------- room in the stores ---------- */
  ROOM:{granary:130,wicker_granary:90,raised_granary:190,timber_warehouse:220,smokehouse:60,merchant_house:40,trading_post:60,noble_house:30},
  room(t){let v=16+t.members.size*6;for(const b of Settle.of(t))if(b.done&&!b.abandoned&&this.ROOM[b.kind])v+=this.ROOM[b.kind];return v},
  held(t){return t.store+((t.res&&t.res.grain)||0)},
  /* ---------- the price of a thing and why ---------- */
  /* what stands in for it, and what is really to be had */
  has(t,k){let v=Math.max(0,Trade.have(t,k));const S=SUPPLY_FOR[k];if(S)for(const s in S)v+=Math.max(0,Trade.have(t,s)-(s==='grain'||s==='food'?0:Trade.need(t,s)*.5))*S[s];return v},
  scan(t){const F=Settle.of(t).filter(b=>b.kind==='field'&&b.done),f=F.filter(b=>b.stage==='failed').length,z=typeof Disaster!=='undefined'&&Disaster.zones&&Disaster.zones.length?Disaster.zoneAt(Eco.idx(t.camp)):null,ph=(W.time/YEAR)%1,W1=War.of(t);
    return{s:seasonAt(),ph,farm:F.length&&t.knows&&t.knows.farming,ripe:F.some(b=>b.stage==='ripe'),fail:F.length?f/F.length:0,dry:z&&(z.kind==='drought'||z.kind==='heat')?z:null,cold:z&&z.kind==='cold',ash:z&&z.kind==='ash',war:W1.length,sieged:typeof Siege!=='undefined'&&Siege.shut(t),full:this.held(t)/this.room(t),sick:typeof Plague!=='undefined'&&Plague.closed(t),P:this.partners(t).map(o=>{const sea=!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y);return{o,sea,cut:this.cut(t,o,sea),c:this.cost(t,o),w:Math.min(.55,.12+t.ties[o.id]*.03)}})}},
  price(t,M,k,Z){const n=t.members.size,need=Trade.need(t,k)+n*.02+.4,R=[],f=(v,w)=>{if(Math.abs(v-1)>.02)R.push([+v.toFixed(2),w]);return v};let have,p;
    if(k==='food'||k==='grain'){const d=Econ.days(t)/6.4;p=cl(Math.pow((1+.08)/(d+.08),.55),.3,4.5);R.push([+p.toFixed(2),d<.35?'the stores are nearly empty':d<.85?'there is not much in store':d<1.6?'there is bread enough':'the stores are full'])}
    else{have=this.has(t,k);p=cl(Math.pow((need+.3)/(have+.3),.42),.35,4.5);R.push([+p.toFixed(2),p>2.6?'there is almost none of it':p>1.25?'there is less than is needed':p>.8?'there is about as much as is needed':'there is more than is needed'])}
    const food=k==='food'||k==='grain',r=Econ.rate(t,k),q=[];
    /* made and used */
    if(k==='food'){const s=t.supply==null?1:t.supply;if(s<.8&&Econ.days(t)<9)q.push(f(1+(.8-s)*.35,'less comes in than is eaten'));else if(s>1.25)q.push(f(.92,'more comes in than is eaten'))}
    else if(r&&!food){const net=r[0]-r[1],h=Math.max(.3,Trade.have(t,k));if(net<-.02&&h/-net<8)q.push(f(1+.28*(1-h/-net/8),'it is used up faster than it comes in'));else if(net>need*.05)q.push(f(.9,'more is made than used'))}
    /* the time of the year, the fields */
    if(food&&Z.farm){if(Z.s===2&&(Z.ripe||t.harvests))q.push(f(k==='grain'?.84:.93,'the harvest is in'));else if(Z.s===0||Z.s===1&&!Z.ripe)q.push(f(k==='grain'?1.14:1.05,'the harvest is still far'));if(Z.fail>.2)q.push(f(1+Z.fail*.55,'fields have failed'))}
    if(food&&(Z.dry||Z.ash))q.push(f(1.18,Z.dry?'of the drought':'of the ash on the fields'));if(Z.s===3||Z.cold){if(k==='wood'||k==='coal')q.push(f(1.2,'of the winter'));else if(k==='hides'||k==='wool'||k==='cloth')q.push(f(1.12,'of the winter'))}
    if(Z.sick&&k==='medicine')q.push(f(1.5,'of the sickness'));
    /* war */
    if(Z.war&&/^(metal|tools|food|grain|hides|medicine|ore|copper)$/.test(k))q.push(f(1.06+Math.min(3,Z.war)*.05,'of the war'));if(Z.sieged&&/^(food|grain|wood|medicine|salt)$/.test(k))q.push(f(1.45,'nothing comes through the siege'));
    if(food&&Z.full>1)q.push(f(Math.max(.6,1-(Z.full-1)*.35),'the barns cannot hold it all'));
    for(const v of q)p*=v;
    /* the neighbours */
    let lo=null,hi=null,lost=0,why='';const im=M.im&&M.im[k],tot=im?Math.max(this.use(t,k),this.sum(im)):0;
    for(const e of Z.P){const o=e.o,cu=e.cut||(typeof Commerce!=='undefined'?Commerce.ban(o,t,k):'');if(cu){const s=im&&im[o.id]?im[o.id]/tot:0;if(s>.06&&s>lost*.6){why=cu;lost+=s}else if(s>.06)lost+=s;continue}const po=o.mkt.p[k];if(!po)continue;if(Trade.surplus(o,k)>.5){const c=po*(1+e.c);if(!lo||c<lo.c)lo={c,e}}const c=po/(1+e.c);if(Trade.surplus(t,k)>.5&&Trade.short(o,k)>.5&&(!hi||c>hi.c))hi={c,e}}
    if(im)for(const i in im)if(!this.T(i)&&im[i]/tot>.06){lost+=im[i]/tot;why=why||'those who brought it are no more'}
    if(lost>.06)p*=f(1+Math.min(1,lost)*.75,why);
    if(lo&&lo.c<p*.96){const q=p;p+=(lo.c-p)*lo.e.w;f(p/q,'the '+lo.e.o.name+' bring it cheaply')}if(hi&&hi.c>p*1.05){const q=p;p+=(hi.c-p)*hi.e.w*.7;f(p/q,'the '+hi.e.o.name+' pay well for it')}
    /* what is not needed to live cannot cost more than people have */
    if(k==='luxury'||k==='gold'||k==='silver'){const cap=1.3+Math.min(3.2,((t.treasury||0)/n)*.5+(t.era||1)*.18);if(p>cap){f(cap/p,'few can pay more for it');p=cap}}
    if(M.spec===k)p*=f(.9,'they are known for it');return[cl(p,.25,6),R]},
  prices(t,M){this.M(t);const Z=this.scan(t),W1={at:W.time,why:{},pull:{},tgt:{}};for(const k in TRADE_VAL){const[tg,R]=this.price(t,M,k,Z),o=M.p[k]||1;M.p[k]=o+(tg-o)*.16;W1.why[k]=R;W1.tgt[k]=tg;M.av[k]=M.av[k]?M.av[k]+(M.p[k]-M.av[k])*.045:M.p[k];
      let b=0;for(const e of Z.P)if(!e.cut&&e.o.mkt.p[k])b=Math.max(b,e.o.mkt.p[k]/(1+e.c)*(Trade.short(e.o,k)>.4?1:.6));W1.pull[k]=b/M.p[k]}
    W1.cut=Z.P.filter(e=>e.cut).length;this.W.set(t.id,W1);
    /* no room: what lies outside spoils */
    if(Z.full>1){const x=(this.held(t)-this.room(t))*.025,g=Math.min(t.res.grain||0,x);if(g>0){t.res.grain-=g;Econ.flow(t,'grain',-g)}if(x>g)t.store-=Math.min(t.store*.05,x-g);this.stats.spoilt+=x}
    /* merchants of a market town fill the warehouse with what is dear elsewhere */
    M.re={};if((t.era||1)>=3&&Z.P.length>=3&&Town.stalls(t).length>=2&&Econ.days(t)>1.5){const L=Object.keys(W1.pull).filter(k=>k!=='food'&&k!=='thatch'&&W1.pull[k]>1.3).sort((a,b)=>W1.pull[b]-W1.pull[a]).slice(0,3);for(const k of L)M.re[k]=+(Trade.need(t,k)*.45+2+(Town.has(t,'timber_warehouse')?3:0)).toFixed(2)}
    this.shock(t,M,W1)},
  /* a thing that has become much dearer, and the reason is not just an empty store */
  shock(t,M,X){if((t.era||1)<2||t.members.size<18||W.time<this.said||W.time-(M.shT||-1e9)<YEAR*4)return;for(const k in M.p){if(!(M.p[k]>1.35&&M.p[k]>(M.av[k]||1)*1.32)||Trade.need(t,k)<1.5)continue;const R=X.why[k].slice(1).filter(r=>r[0]>1.1&&/war|closed|besieged|sickness|siege|blood|failed|drought|ash|no more|harbour|at home|sell the/.test(r[1])).sort((a,b)=>b[0]-a[0])[0];if(!R)continue;
      M.shT=W.time;this.said=W.time+YEAR*.4;this.stats.shocks++;const w=R[1];Folk.event(t,TRADE_NAME[k].charAt(0).toUpperCase()+TRADE_NAME[k].slice(1)+' became dear at '+t.camp.name+': '+(/^of /.test(w)?'that came '+w:w)+'.','economy');return}},
  /* the usual words for a price */
  word(v){return v>3?'very dear':v>1.7?'dear':v>1.2?'a little dear':v>.8?'fair':v>.55?'cheap':'very cheap'},
  /* ---------- what a town lives by ---------- */
  character(t,M){const n=t.members.size,S=Settle.of(t).filter(b=>b.done&&!b.abandoned),has=re=>S.filter(b=>re.test(b.kind)).length,val=(L,ks)=>{let s=0;for(const k of ks)s+=this.sum(L&&L[k])*(TRADE_VAL[k]||1);return s},ex=M.ex||{},im=M.im||{};
    const made=ks=>{let s=0;for(const k of ks){const r=Econ.rate(t,k);if(r)s+=Math.max(0,r[0]*8-this.sum(im[k]))*(TRADE_VAL[k]||1)}return s},all=Object.keys(TRADE_VAL),vEx=val(ex,all),vIm=val(im,all),fields=S.filter(b=>b.kind==='field').length,herd=Herd.of(t).length,fed=this.fed(t),pier=typeof Sea!=='undefined'&&Sea.pier(t);
    const G={mine:['ore','copper','tin','silver','coal','salt','gold','metal','stone'],wood:['wood'],craft:['tools','pots','cloth','luxury','medicine'],herd:['hides','wool']},sc={self:n*.55,farm:fields*1.6+val(ex,['grain','food'])*1.4+made(['grain'])*.35,herd:herd*.7+val(ex,G.herd)*1.4,wood:val(ex,G.wood)*1.6+made(G.wood)*.08,mine:val(ex,G.mine)*1.5+made(G.mine)*.4,craft:val(ex,G.craft)*1.5+made(G.craft)*.4+has(/smithy|kiln|guild_house|weav|cooperage/)*1.2,
      fish:pier?Math.min(n*1.2,(t.seaFish||0)/Math.max(1,(W.time-(t.founded||0))/YEAR)*1.2+n*.08):0,port:pier?(M.sea||0)*2+(t.seaTrades||0)*.12:0,market:Math.min(vEx,vIm)*1.3+(Object.keys(M.re||{}).length?n*.12:0)+(this.partners(t).length>=5?n*.1:0)-n*.2,city:n>=55&&fed>.12?n*(.35+fed*3):0};
    let b='self';for(const k in sc)if(sc[k]>sc[b])b=k;const E=M.eco||(M.eco={k:'self',at:W.time,c:'',n:0});if(b!==E.k&&sc[b]>(sc[E.k]||0)*1.15){if(E.c===b)E.n++;else{E.c=b;E.n=1}if(E.n>=3){const was=E.k;E.k=b;E.at=W.time;E.c='';E.n=0;this.became(t,E,was)}}else{E.c='';E.n=0}
    E.fed=+fed.toFixed(2);E.ex=+vEx.toFixed(1);E.im=+vIm.toFixed(1);E.fields=fields;E.herd=herd;E.pier=pier?1:0;E.next=W.time+YEAR*.5;return E},
  became(t,E,was){if((t.era||1)<2||t.members.size<18||W.time-(E.told||-1e9)<YEAR*12)return;const n=t.camp.name,s={mine:n+' lived by what lay in the ground: '+this.top(t,'ex',2,['ore','copper','tin','silver','coal','salt','gold','metal','stone'])+' went out on every road.',port:n+' had become a trading port. More came over the water than over the land.',market:n+' had become a market town: its merchants bought where things were cheap and sold where they were dear.',city:'The fields round '+n+' no longer fed it. The people of '+n+' ate bread that was grown by others.',craft:'The workshops of '+n+' made more than '+n+' needed, and the traders carried it away.'}[E.k];if(!s||/undefined/.test(s))return;E.told=W.time;Folk.event(t,s,'economy');if(E.k==='port'||E.k==='city'||E.k==='mine')History.add(t,s,'economy')},
  top(t,w,n,only){const L=t.mkt&&t.mkt[w]||{};return Object.keys(L).filter(k=>!only||only.includes(k)).map(k=>[k,this.sum(L[k])*(TRADE_VAL[k]||1)]).sort((a,b)=>b[1]-a[1]).slice(0,n||3).map(e=>TRADE_NAME[e[0]]).join(' and ')||'much'},
  /* ---------- coin for goods ---------- */
  /* those who strike coin buy what they lack, or sell what they have too much of, when no exchange of goods was found */
  coin(t){if(!this.pays(t)||t.tradeOut||Econ.days(t)<1)return;let best=null;const B=Town.boost(t);for(const o of this.near(t,B)){if(!this.pays(o))continue;for(const k in TRADE_VAL){const pr=this.worth(t,o,k),b1=Trade.short(t,k),s1=b1>.5&&Math.min(b1,Trade.spare(o,t,k));if(s1>.5&&t.treasury>4){const v=Math.min(s1*pr,t.treasury*.3,16*B.load);if(v>1.5){const sc=(/food|grain/.test(k)&&Econ.days(t)<3.5?3:1)*v*Math.min(3,this.rel(t,k)/this.rel(o,k))/(1+this.dist(t,o)/40);if(!best||sc>best.sc)best={o,k1:'coin',a1:v,k2:k,a2:v/pr,sc}}}
        const s2=Trade.spare(t,o,k),b2=s2>.8?Trade.short(o,k):0;if(b2>.5&&(o.treasury||0)>6){const v=Math.min(Math.min(s2,b2)*pr,o.treasury*.25,16*B.load);if(v>1.5){const sc=v*Math.min(3,this.rel(o,k)/this.rel(t,k))/(1+this.dist(t,o)/40);if(!best||sc>best.sc)best={o,k1:k,a1:v/pr,k2:'coin',a2:v,sc}}}}}
    if(!best)return;const p=Treaty.carrier(t);if(!p)return;const prov=Math.min(t.store*.25,1.6+this.dist(t,best.o)*.05);Trade.add(t,best.k1,-best.a1);t.store-=prov;p.trade={to:best.o.id,k1:best.k1,a1:best.a1,k2:best.k2,a2:best.a2,stage:'go',t0:W.time,prov,beast:Treaty.dry(t.camp)||Treaty.dry(best.o.camp)?'camel':'donkey',coin:1};p.pk=null;t.tradeOut=p.id;Folk.done(p);this.stats.coin++;Folk.note(p,best.k1==='coin'?'Set out with a purse to buy '+TRADE_NAME[best.k2]+' of the '+best.o.name:'Set out to sell '+TRADE_NAME[best.k1]+' to the '+best.o.name)},
  pays(t){return!!(t.knows&&t.knows.coinage)&&t.mkt&&Trade.ok(t)},
  rel(t,k){return Market.rel(t,k)},dist(t,o){return Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)},
  /* in coin: dearer where the coin buys less */
  worth(t,o,k){return Market.deal(t,o,k)*Math.sqrt((t.mkt.px||1)*(o.mkt.px||1))},
  near(t,B){const L=[];for(const o of Folk.tribes.values()){if(o===t||!Trade.ok(o)||!o.mkt||!Explore.met(t,o)||!Diplomacy.trade(t,o)||this.cut(t,o)||this.dist(t,o)>Trade.RANGE*B.range||!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))continue;L.push(o)}return L},
  /* ---------- the clock ---------- */
  daily(){for(const t of Folk.tribes.values()){const M=t.mkt;if(!M)continue;this.M(t);this.fade(M);if(Trade.ok(t)&&!(M.eco&&M.eco.next>W.time))this.character(t,M)}for(const i of this.W.keys())if(!Folk.tribes.has(i))this.W.delete(i)},
  yearly(){const y=Folk.year();for(const t of Folk.tribes.values()){const M=t.mkt;if(!M||!Object.keys(M.p).length)continue;const h=M.ph||(M.ph=[]);if(h.length&&h[h.length-1][0]===y)continue;const r=[y];for(const k in TRADE_VAL)r.push(Math.round((M.p[k]||1)*100));h.push(r);if(h.length>60)h.splice(0,h.length-60)}},
  history(t,k){const i=Object.keys(TRADE_VAL).indexOf(k)+1;return((t.mkt&&t.mkt.ph)||[]).map(r=>[r[0],(r[i]||100)/100])},
  /* why a price is what it is; the reasons are made again after a world is loaded */
  why(t,k){let X=this.W.get(t.id);if(!X||!X.why[k]){if(!t.mkt)return[];this.M(t);const Z=this.scan(t);return this.price(t,t.mkt,k,Z)[1]}return X.why[k]},
  /* after loading: only what makes sense stays */
  mend(){this.W=new Map();const num=v=>typeof v==='number'&&isFinite(v);for(const t of Folk.tribes.values()){const M=t.mkt;if(!M||typeof M!=='object')continue;if(!M.p||typeof M.p!=='object')M.p={};for(const k in M.p)if(!num(M.p[k])||M.p[k]<=0||!TRADE_VAL[k])delete M.p[k];for(const w of['im','ex']){const L=M[w];if(!L||typeof L!=='object'){M[w]={};continue}for(const k in L){if(!TRADE_VAL[k]||!L[k]||typeof L[k]!=='object'){delete L[k];continue}for(const i in L[k])if(!num(L[k][i])||L[k][i]<=0)delete L[k][i]}}
      if(!M.av||typeof M.av!=='object')M.av={};for(const k in M.av)if(!num(M.av[k]))delete M.av[k];if(M.ph&&!Array.isArray(M.ph))M.ph=[];if(M.ph)M.ph=M.ph.filter(r=>Array.isArray(r)&&r.every(num));if(M.eco&&!SUPPLY_ECO[M.eco.k])delete M.eco;if(M.sea&&!num(M.sea))M.sea=0;if(M.coin&&!num(M.coin))M.coin=0}},
};
SAVE_MODS.Supply=[()=>Supply,'off W acc ROOM'];
DV.on('worldReset',()=>Supply.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G||Supply.off)return;Supply.acc+=sd;if(Supply.acc<DAY)return;Supply.acc=0;Supply.daily();const y=Folk.year();if(Supply.y!==y){Supply.y=y;Supply.yearly()}});
/* where it meets the rest */
{const P=Market.prices;Market.prices=function(t,M){return Supply.off?P.apply(this,arguments):Supply.prices(t,M)};
 const S=Market.sale;Market.sale=function(t,k){if(k==='coin')return;return S.apply(this,arguments)};
 const V=Market.rel;Market.rel=function(t,k){return k==='coin'?1/Math.max(.5,(t&&t.mkt&&t.mkt.px)||1):V.apply(this,arguments)};
 const H=Trade.have;Trade.have=function(t,k){return k==='coin'?t.treasury||0:H.apply(this,arguments)};
 const A=Trade.add;Trade.add=function(t,k,v){if(k==='coin')t.treasury=Math.max(0,(t.treasury||0)+v);else return A.apply(this,arguments)};
 const N=Trade.need;Trade.need=function(t,k){return k==='coin'?t.members.size*.05:N.apply(this,arguments)};
 const Sh=Trade.short;Trade.short=function(t,k){const v=Sh.apply(this,arguments),M=t.mkt;return!Supply.off&&M&&M.re&&M.re[k]?Math.max(0,this.need(t,k)+M.re[k]-this.have(t,k)):v};
 const Pl=Trade.plan;Trade.plan=function(t){if(!Supply.off&&Supply.pays(t)&&!t.tradeOut&&W.time>=(t.tradeNext||0)&&((t.treasury||0)>8&&Econ.days(t)<3.5||(t.stats.trades||0)%3===2)){/* a hungry town with a full purse buys bread before it thinks of anything else; and every third journey is for coin */Supply.coin(t);if(t.tradeOut){t.tradeNext=W.time+DAY*this.EVERY*Town.boost(t).every*.8;return}}
   const n=t.tradeNext,r=Pl.apply(this,arguments);if(!Supply.off&&!t.tradeOut&&t.tradeNext!==n)Supply.coin(t);return r};
 const R=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade,go=T&&T.stage==='go'&&!T.pact,o=go&&Folk.tribes.get(T.to),a=go?T.a1:0,r=R.apply(this,arguments);if(o&&T.stage==='back'&&T.a2>0&&p.trade===T){Supply.move(t,o,T.k1,a-(T.ret||0));Supply.move(o,t,T.k2,T.a2)}return r};
 const B=Sea.barter;Sea.barter=function(t,s){const J=s.job,o=J&&J.k1&&Folk.tribes.get(J.to),r=B.apply(this,arguments);if(o&&s.load[J.k2]>0){Supply.move(t,o,J.k1,J.a1-(s.load[J.k1]||0),1);Supply.move(o,t,J.k2,s.load[J.k2],1)}return r};
 if(typeof Treaty!=='undefined'){const G=Treaty.got;Treaty.got=function(q,g,f,t,v){Supply.move(f,t,g.k,v);return G.apply(this,arguments)}}
 const F=Farm.want;Farm.want=function(t){const v=F.apply(this,arguments);if(Supply.off||!v)return v;const X=Supply.W.get(t.id);return X&&X.pull.grain>1.25&&t.mkt.p.grain<1.6?v+Math.min(3,1+Math.floor(t.members.size/50)):v};
 const C=Geology.choose;Geology.choose=function(t){const r=C.apply(this,arguments);if(!Supply.off&&t.digs){const o=this.get(t.digs),X=Supply.W.get(t.id);if(o&&X&&(X.pull[o.k]>1.3||t.mkt&&t.mkt.p[o.k]>2.2)&&t.members.size>=24&&Econ.days(t)>3)t.digN=(t.digN||1)+1}return r};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);const m=()=>{try{Supply.mend()}catch(e){console.warn('Supply.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}}

;
