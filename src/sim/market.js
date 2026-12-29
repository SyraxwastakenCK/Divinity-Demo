/* ---- src/sim/market.js ---- */
'use strict';
/* ===== Prices, coin and wealth =====
   Prices      every settled people has its own price for every good. A price rises when the stores hold less than the
               people need and falls when they hold more than they can use; it moves a little each day, so a bad harvest
               is felt over a season. Traders (trade.js) carry goods from where they are cheap to where they are dear,
               and that is what brings the prices of two trading towns together.
   Crafts      wool is woven into cloth, herbs are dried for medicine, and gold, silver, pots and cloth become fine wares
               in the hands of a settled people's craftsmen. Cloth wears out, medicine is used up by the sick, the rich
               ask for fine wares.
   Coin        a people that strikes coin (tech: coinage) turns silver and gold into money. How much one coin buys
               depends on how much coin there is for the goods in the market: more metal struck, or a ruler who debases
               the coin to fill his treasury, and prices rise for everyone (inflation).
   Wages       what a day's work buys, against what a day's food costs. When bread costs more than a day's wage the
               common folk are restless; when it stays so, there is a crisis.
   Speciality  the good a people sells most of; known for it, it works that good better.
   Loans       a rich realm lends to a friend in need, and expects it back. */
Object.assign(TRADE_VAL,{salt:2.2,copper:3,tin:4.6,silver:7.5,coal:1.3,cloth:3,medicine:4,luxury:9});
Object.assign(TRADE_NAME,{salt:'salt',copper:'copper',tin:'tin',silver:'silver',coal:'coal',cloth:'cloth',medicine:'medicine',luxury:'fine wares'});
Object.assign(TRADE_CARRY,{salt:'salt',copper:'ore',tin:'ore',silver:'gold',coal:'ore',cloth:'hides',medicine:'plants',luxury:'gold'});
const Market={
  acc:0,world:{},hist:[],crises:0,
  reset(){this.acc=0;this.world={};this.hist=[];this.crises=0},
  of(t){return t.mkt||(t.mkt={p:{},px:1,coin:0,wage:1,sold:{},spec:'',hist:[],crisis:0})},
  /* what a good is worth here (in meals), and against its usual worth */
  val(t,k){const p=t&&t.mkt&&t.mkt.p[k];return(TRADE_VAL[k]||1)*(p||1)},
  rel(t,k){return(t&&t.mkt&&t.mkt.p[k])||1},
  /* how much of the new goods a people wants to keep by it */
  need(t,k){const n=t.members.size,K=t.knows||{},e=t.era||1;switch(k){case'salt':return n*.1;case'copper':return K.smelting?n*(K.ironworking?.03:.12):0;case'tin':return K.bronze?n*(K.ironworking?.01:.04):0;case'silver':return e>=3||K.coinage?n*.06:0;
      case'coal':return K.steam?n*.5:K.ironworking?n*.12:0;case'cloth':return K.weaving?n*.3:n*.08;case'medicine':return K.herbs||e>=2?n*.08:0;case'luxury':return e>=2?n*.05*(e-1):0}return 0},
  /* ---------- every day ---------- */
  daily(slow){if(slow)this.mean();Turns.each(slow,'market',DAY*.5,t=>{if(!Trade.ok(t))return;const M=this.of(t);this.craft(t,M);this.prices(t,M);this.money(t,M)});if(!slow)this.mean()},
  /* what things cost in the world */
  mean(){const sum={},cnt={};for(const t of Folk.tribes.values()){if(!Trade.ok(t))continue;const M=this.of(t);
      for(const k in M.p){sum[k]=(sum[k]||0)+M.p[k];cnt[k]=(cnt[k]||0)+1}}
    for(const k in sum)this.world[k]=sum[k]/cnt[k]},
  prices(t,M){for(const k in TRADE_VAL){const need=Trade.need(t,k)+t.members.size*.02+.4,have=Math.max(0,Trade.have(t,k)),r=(need+.3)/(have+.3),tgt=cl(Math.pow(r,k==='food'||k==='grain'?.55:.42),.35,4.5)*(M.spec===k?.9:1);
      const o=M.p[k]||1;M.p[k]=o+(tgt-o)*.12}},
  /* the household crafts: real goods used up, real goods made */
  craft(t,M){const r=Econ.res(t),n=t.members.size,K=t.knows,free=Folk.member(t,p=>p.age>=15&&p.age<60&&p.hp>.5).length,g=(typeof Tech!=='undefined'&&K.guilds?1.3:1)*(K.factories?3:1),spare=Econ.days(t)>2;
    const make=(k,v,from)=>{for(const f in from)if((r[f]||0)<from[f]*v)return 0;for(const f in from){r[f]-=from[f]*v;Econ.flow(t,f,-from[f]*v)}r[k]=(r[k]||0)+v;Econ.flow(t,k,v);(M.made||(M.made={}))[k]=(M.made[k]||0)+v;return v};
    if(spare&&K.weaving&&(r.wool||0)>n*.1&&(r.cloth||0)<n*.9)make('cloth',Math.min(free*.05*g*(M.spec==='cloth'?1.3:1),(r.wool-n*.05)/1.2),{wool:1.2});
    if(K.herbs&&t.shaman&&(r.medicine||0)<n*.3&&seasonAt()!==3)make('medicine',.12+free*.004*g*(K.medicine?1.8:1)*(M.spec==='medicine'?1.3:1),{});
    if(spare&&(t.era||1)>=3&&(r.luxury||0)<n*.25){const v=.03*g*Math.min(8,free*.12)*(M.spec==='luxury'?1.4:1);make('luxury',v,(r.gold||0)>.5?{gold:.15,pots:.2}:(r.silver||0)>.5?{silver:.25,cloth:.2}:{cloth:.8,pots:.8})}
    /* used up */
    const wear=(k,v)=>{const x=Math.min(r[k]||0,v);if(x>0){r[k]-=x;Econ.flow(t,k,-x)}return x};wear('cloth',n*.004);const sick=Folk.member(t,p=>p.sick).length;t.med=sick&&wear('medicine',sick*.05)>0?1:(r.medicine||0)>.5?1:0;
    const lx=wear('luxury',n*.0025);if(lx>0&&typeof Statecraft!=='undefined'&&Math.random()<.2){Statecraft.mem(t,'merchants',.6);Statecraft.mem(t,'elders',.4)}
    t.clad=(r.cloth||0)>n*.12?1:0},
  /* ---------- coin ---------- */
  money(t,M){const r=t.res,n=t.members.size,food=(M.p.food||1)*.6+(M.p.grain||1)*.4;
    /* a day's wage: more where hands are few, tools are good and trade is brisk */
    const work=Math.max(1,Econ.workers(t)),wg=.75+.3*Econ.eff(t)+.05*(t.era||1)-(work>40?.1:0);M.wage+=(wg-M.wage)*.06;
    if(t.knows.coinage){const spare=Math.max(0,(r.silver||0)-n*.02),g=Math.max(0,(r.gold||0)-n*.05),s=Math.min(.3,spare),q=Math.min(.12,g);if(s+q>0){r.silver-=s;r.gold-=q;Econ.flow(t,'silver',-s);Econ.flow(t,'gold',-q);const c=s*7+q*11;M.coin+=c;M.minted=(M.minted||0)+c;t.treasury=(t.treasury||0)+c*.12}
      /* an empty treasury and a greedy or desperate ruler: the coin is struck thin */
      const T=typeof Statecraft!=='undefined'?Statecraft.traits(t):[];if((t.treasury||0)<n*.25&&M.coin>4&&Math.random()<(T.includes('greedy')?.05:T.includes('wise')?.002:.012)){const x=M.coin*.22;M.coin+=x;t.treasury=(t.treasury||0)+x*.5;M.debased=(M.debased||0)+1;
        if(W.time-(M.debT||-1e9)>YEAR*2){M.debT=W.time;const ch=Folk.byId.get(t.chief);Folk.event(t,'To fill an empty treasury, '+(ch?Polity.title(t,ch)+' '+ch.name:'the rulers')+' had the coins of the '+t.name+' struck with less silver. Prices rose in every market.','economy')}}
      M.coin*=.9994;const goods=n*(1.6+(t.era||1)*.5),px=cl(Math.pow((M.coin+n*.6)/goods,.5),.7,4);const o=M.px;M.px+=(px-M.px)*.03;M.infl=(M.infl||0)*.97+((M.px-o)/o*(YEAR/DAY)*100)*.03}
    /* when bread is dearer than a day's work can pay for */
    const real=M.wage/(food*Math.max(1,M.px*.35+.65));M.real=real;if(real<.62){M.hard=(M.hard||0)+1;if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',-.5)}else M.hard=Math.max(0,(M.hard||0)-1);
    if(!M.crisis&&M.hard>10&&(t.era||1)>=2){M.crisis=W.time;this.crises++;Folk.event(t,'Hard times at '+t.camp.name+': bread costs more than a day\'s work can pay for'+(M.px>1.6?', and the coin buys less each month':'')+'.','crisis')}
    else if(M.crisis&&M.hard<=2){const y=Math.max(1,Math.round((W.time-M.crisis)/YEAR));M.crisis=0;Folk.event(t,'The hard times at '+t.camp.name+' passed after '+(y===1?'a year':y+' years')+'.','economy')}
    this.loans(t,M)},
  /* what is sold (from Trade.arrive): the speciality of a people */
  sale(t,k,v){const M=this.of(t);M.sold[k]=(M.sold[k]||0)+v;let b='',s=0,all=0;for(const q in M.sold){all+=M.sold[q];if(M.sold[q]>s){s=M.sold[q];b=q}}if(all>25&&s>all*.34&&M.spec!==b){M.spec=b;Folk.event(t,'The '+t.name+' became known among their neighbours for their '+TRADE_NAME[b]+'.','economy')}},
  /* the trader's gain: how much dearer a good is over there */
  gain(t,o,k1,k2){return cl(Math.sqrt((this.rel(o,k1)/this.rel(t,k1))*(this.rel(t,k2)/this.rel(o,k2))),.5,2.5)},
  /* the price two sides agree on lies between their two prices */
  deal(t,o,k){return(TRADE_VAL[k]||1)*Math.sqrt(this.rel(t,k)*this.rel(o,k))},
  /* ---------- loans between realms ---------- */
  loans(t,M){const L=M.debt;if(L){const o=Folk.tribes.get(L.to);if(!o){M.debt=null;return}L.owe*=1+.06*DAY/YEAR;if((t.treasury||0)>t.members.size*.3){const x=Math.min(L.owe,(t.treasury||0)*.06);t.treasury-=x;o.treasury=(o.treasury||0)+x;L.owe-=x}
        if(L.owe<.3){M.debt=null;Folk.event2(t,o,'The '+t.name+' paid the last of what they owed the '+o.name+'.','economy');if(typeof Diplomacy!=='undefined')Diplomacy.remember(o,t,'paid their debt',6)}
        else if(W.time-L.at>YEAR*12){M.debt=null;Folk.event2(t,o,'The '+t.name+' could not repay the '+o.name+' and broke their word.','economy');if(typeof Diplomacy!=='undefined')Diplomacy.remember(o,t,'did not repay their debt',-22)}return}
    if((t.era||1)<3||(t.treasury||0)>1.5||!M.crisis&&Econ.days(t)>1.5||Math.random()>.03)return;
    let b=null;for(const o of Folk.tribes.values()){if(o===t||!o.rel||(o.treasury||0)<30||(o.era||1)<3||!(o.knows.banking||o.allies&&o.allies[t.id]||Statecraft.rel(t,o)>30))continue;if(!b||Statecraft.rel(t,o)>Statecraft.rel(t,b))b=o}
    if(b){const x=Math.min(b.treasury*.3,t.members.size*.8);b.treasury-=x;t.treasury=(t.treasury||0)+x;t.store+=x*.6;M.debt={to:b.id,sum:x,owe:x,at:W.time};Folk.event2(t,b,'In need, the '+t.name+' borrowed from the '+b.name+'.','economy')}},
  record(t){const M=t.mkt;if(!M)return;M.hist.push([Folk.year(),+(M.p.food||1).toFixed(2),+(M.p.grain||1).toFixed(2),+(M.p.tools||1).toFixed(2),+(M.px||1).toFixed(2),+(M.real||1).toFixed(2)]);if(M.hist.length>240)M.hist.splice(1,1)},
};
DV.on('worldReset',()=>Market.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Market.acc+=sd;if(Market.acc>=DAY){Market.acc=0;Market.daily(1)}});
/* medicine and cloth at work */
{const H=Culture.healing;Culture.healing=function(t){return H.call(this,t)*(t.med?1.25:1)}}

;
