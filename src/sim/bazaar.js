/* ---- src/sim/bazaar.js ---- */
'use strict';
/* ===== Life in the desert (Phase 8) =====
   What a desert people has round its houses, and where its caravans go. The pictures are in civ_camp.js.
     buildings  the desert han and the caravanserai take in the traders (inn, inn_court), wells stand under an awning, the
                watch looks out from a mud-brick tower; the companies drill in a guard post, an outpost or a desert fort.
                New: the trading post, which carries the trade further, and the bazaar, where every deal brings more.
     things     ovens, carpets, water jars, baskets of dates and spices, resting camels, wind towers. Each stands there for a
                reason: a baker needs grain, a carpet rack wool or hides, camels a trade, a forge a smith.
     shade      in the heat of the day people leave their work for a while and sit under the awnings (rest); it spares
                their water.
     nomads     lonely oases have the traces of those who pass: a tent, water skins, a cairn that shows the way. */
SKIN_ART.push('g_desert_han','g_desert_market','g_caravanserai','g_desert_bazaar','g_caravan_rest','g_trading_post','g_guard_post','g_watch_tower','g_fort_outpost','g_border_outpost','g_defense_tower','g_signal_tower','t_spice_stall','n_well_awning','t_well_winch','tower_timber','tower_square','tower_beacon2','watchtower_prim');
Object.assign(SHELTER,{
  trading_post:{name:'Desert trading post',cat:'market',cap:0,cost:{wood:6,stone:8},work:54,foot:3.8,light:1,lightY:.5,fn:'Caravans unload here: the traders of this people go a third further than others.'},
  bazaar:{name:'Bazaar',cat:'market',cap:0,cost:{wood:12,stone:8,hides:3},work:80,foot:4.7,flat:1,light:1,lightY:.5,fn:'Awnings, carpets and spices round an open square: every exchange with another people brings in more.'},
});
SKIN_DEFAULT.trading_post='g_trading_post';SKIN_DEFAULT.bazaar='g_desert_bazaar';
{const F={n_shade_rugs:2,n_waterskins:.95,n_kiln_pots:1.35,n_jar_tripod:1,n_dates:.75,n_windcatcher:1.6,n_astrolabe:.95,n_tea_rug:1.3,n_litter:1.2,n_desert_forge:1.3,n_carpets:1,n_tandoor:1.15,n_cairn_sign:.95,n_desert_gear:.7,n_palm_screen:1.35,n_falcon_stand:.7,n_saddle_stand:.85,n_hookah:.95,n_camel_rest:1.5,
  t_trough_wood:.95,t_trough_stone:.95,t_amphorae:.65,t_bucket:.4,t_crates:.95,t_sacks:.8,t_barrels:.85,t_handcart:1.25,t_parcel:.5,t_scales_table:.95,t_carpet_rack:.95,t_spice_baskets:.95,t_clay_oven:.95,t_lean_tent:1.7,t_tripod_pot:.9,t_packs:.8,t_cart_ladder:1.3,t_signpost:.7};for(const k in F)CAMP_ITEMS[k]=Object.assign({foot:F[k]},CAMP_ITEMS[k]||{})}
const Bazaar={
  FIRE:{n_tandoor:.35,n_tea_rug:.3,n_desert_forge:.45,n_kiln_pots:.4,t_tripod_pot:.4},
  has(t,k){return Settle.of(t).some(b=>b.done&&!b.abandoned&&b.kind===k)},
  /* ---------- the things about the houses ---------- */
  /* [what, beside which building (or the fire), when] */
  want(t,ppl,S){const L=[],r=t.res||{},K=t.knows||{},e=t.era||1,role=k=>ppl.some(p=>p.role===k),of=re=>S.filter(b=>re.test(b.kind)),homes=S.filter(b=>SHELTER[b.kind].cat==='shelter'&&!SHELTER[b.kind].portable),add=(k,b,n)=>{if(b)L.push([k,b,n||0])},pick=(A,i)=>A.length?A[i%A.length]:null;
    const stalls=of(/^(market_stall|bazaar)$/),inn=of(/^(inn|inn_court|trading_post|pack_shelter)$/),well=of(/^(well|second_well)$/),lodge=of(/^(chief_lodge|council_lodge|manor_house|village_hall)$/)[0],forge=of(/^smithy$/)[0],kiln=of(/^kiln_house$/)[0],trades=t.stats.trades||0;
    homes.slice(0,14).forEach((b,i)=>{const q=(b.id*7+i)%6;if(q===0&&((r.grain||0)>.5||K.farming))add('n_tandoor',b);else if(q===1)add('t_amphorae',b);else if(q===2&&((r.hides||0)>1||t.culture.wool))add('n_carpets',b);else if(q===3)add('n_jar_tripod',b);else if(q===4)add('n_palm_screen',b);else add(e>=3?'t_sacks':'n_dates',b)});
    stalls.slice(0,4).forEach((b,i)=>{add(['t_spice_baskets','t_scales_table','t_carpet_rack','n_dates'][i%4],b);if(i<2)add(i?'n_carpets':'t_crates',b,1)});
    inn.slice(0,2).forEach((b,i)=>{add('n_camel_rest',b);add(i?'t_packs':'n_saddle_stand',b,1);if(e>=3)add(i?'t_barrels':'t_handcart',b,2)});if(!inn.length&&trades>0){add('n_camel_rest',null);L.push(['n_camel_rest',null,1])}
    if(well[0]){add(e>=3?'t_trough_stone':'t_trough_wood',well[0]);add('t_bucket',well[0],1)}
    if(forge)add('n_desert_forge',forge);if(kiln||role('potter'))L.push(['n_kiln_pots',kiln,0]);
    if(lodge){add('n_shade_rugs',lodge);if(e>=2)add('n_windcatcher',lodge,1);if(e>=3){add('n_falcon_stand',lodge,2);add('n_litter',lodge,3)}if(e>=4&&(K.writing||K.calendar))add('n_astrolabe',lodge,4)}
    L.push(['n_tea_rug',null,2]);if(ppl.length>=16)L.push(['n_shade_rugs',null,3]);if(ppl.length>=26&&e>=3)L.push(['n_hookah',null,4]);if(role('hunter'))L.push(['n_desert_gear',null,5]);L.push([trades>2?'t_signpost':'n_cairn_sign','edge',0]);return L},
  items(t){const ppl=Folk.member(t),S=Settle.of(t).filter(b=>b.done&&!b.abandoned&&!b.gone),old=t.desertItems||[],out=[],c=t.camp;
    const free=(x,y,f)=>{const i=(y|0)*W.N+(x|0);if(Eco.Ac[i]>1)return false;const h=f*.5;for(const[u,v]of[[0,0],[h,0],[-h,0],[0,h],[0,-h],[h,-h],[-h,h]])if(!Folk.ok(x+u,y+v)||Eco.Wet[((y+v)|0)*W.N+((x+u)|0)])return false;if(typeof Fort!=='undefined'&&Fort.blocks(x,y,f*.5+.3))return false;if(W.oases&&W.oases.length){const z=oasisNear(x,y);if(z&&z.d<z.o.rs+f*.5)return false}for(const b of Settle.list){if(b.gone)continue;const F=Settle.def(b).foot;if(b.kind==='field'?Math.abs(b.x-x)<F*.5+f*.4&&Math.abs(b.y-.8-y)<1.1:Math.hypot(b.x-x,(b.y-F*.25-y)*1.15)<F*.46+f*.4)return false}
      for(const A of[out,t.homeItems||[],Object.values(t.items||{})])for(const o of A)if(Math.hypot(o.x-x,o.y-y)<((o.foot||CAMP_ITEMS[o.kind]&&CAMP_ITEMS[o.kind].foot||.5)+f)*.5)return false;return Math.hypot(x-c.x,y-c.y)>1.5};
    const cap=8+Math.round(ppl.length*.45);for(const[k,b,n]of this.want(t,ppl,S)){if(out.length>=cap)break;const f=CAMP_ITEMS[k].foot,key=k+(b&&b.id||b||'fire')+n,was=old.find(o=>o.key===key);if(was&&free(was.x,was.y,f*.8)){out.push(was);continue}
      const F=b&&b.x!=null?Settle.def(b).foot:0,cx=F?b.x:c.x,cy=F?b.y-F*.25:c.y,r0=F?F*.5+f*.45:b==='edge'?6.5+Math.sqrt(S.length)*1.1:2.2+n*.35;for(let j=0;j<16;j++){const a=(b&&b.id||n*1.7+t.id)+.8+n*1.9+j*.785,r=r0+(j>>3)*.6,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.95;if(free(x,y,f)){out.push({key,kind:k,x,y,foot:f,item:1,t:t.id,flip:j%2===1});break}}}
    t.desertItems=out},
  daily(){for(const t of Folk.tribes.values()){const lasting=t.camp.kind==='permanent'||t.camp.kind==='village';if(!lasting||t.moving||!Skins.desert(t)){if(t.desertItems)t.desertItems=null;continue}if(t.desertAt!=null&&W.time-t.desertAt<DAY*.8&&t.desertCamp===t.camp.since)continue;if(t.desertCamp!==t.camp.since)t.desertItems=null;t.desertAt=W.time;t.desertCamp=t.camp.since;this.items(t)}},
  /* the noon rest: those who have nothing urgent to do sit in the shade; sitting there they thirst more slowly */
  shade(){const h=hourAt();for(const t of Folk.tribes.values()){const L=t.desertItems&&t.desertItems.filter(o=>/shade|tea|palm|hookah|carpets/.test(o.kind));if(!L||!L.length)continue;const hot=Env.temp(Eco.idx(t.camp))>.66;if(!(h>11.5&&h<15.5&&hot||h>18&&h<20.5))continue;
      for(const p of Folk.member(t)){if(p.war||p.trade||p.ship||p.away||p.age<6||p.inside||!/^(idle|chat|roam)$/.test(p.state)||p.hunger>.5||p.thirst>.5||Math.random()>.25)continue;const o=L[p.id%L.length];if(Math.hypot(o.x-p.x,o.y-p.y)>11)continue;const a=p.id*2.4,x=o.x+Math.cos(a)*o.foot*.35,y=o.y+Math.sin(a)*o.foot*.3+.15;if(!Folk.ok(x,y))continue;if(Math.hypot(p.x-x,p.y-y)>.7)Folk.set(p,'roam',x,y);else{Folk.set(p,'chat');p.commit=8;if(hot)p.thirst=Math.max(0,p.thirst-.03);p.energy=Math.min(1,p.energy+.02)}}}},
  /* ---------- the lonely oases ---------- */
  nomads(){if(this.wW===W&&this.wild)return this.wild;this.wW=W;const L=this.wild=[];(W.oases||[]).forEach((o,k)=>{const r=(o.rg||3)+1.2,a0=(o.x*7+o.y*3)%6.283;['t_lean_tent','n_waterskins','n_cairn_sign','n_camel_rest','n_palm_screen'].slice(0,2+(k*3+(o.x|0))%4).forEach((kind,j)=>{const f=CAMP_ITEMS[kind].foot;for(let q=0;q<6;q++){const a=a0+j*.55+q*.9,x=o.x+Math.cos(a)*(r+q*.2),y=o.y+Math.sin(a)*(r+q*.2);if([[0,0],[f*.5,0],[-f*.5,0],[0,f*.5],[0,-f*.5]].some(q=>!Folk.ok(x+q[0],y+q[1])||Eco.Wet[((y+q[1])|0)*W.N+((x+q[0])|0)])||L.some(e=>Math.hypot(e.x-x,e.y-y)<(e.foot+f)*.55))continue;L.push({kind,x,y,foot:f,item:1,oa:o});break}})});return L},
  taken(e){return Folk.tribes&&([...Folk.tribes.values()].some(t=>Math.hypot(t.camp.x-e.oa.x,t.camp.y-e.oa.y)<13)||Strategic.list.some(s=>s.k==='oasis'&&s.post&&Math.hypot(s.x-e.oa.x,s.y-e.oa.y)<3))},
  collect(vis,x0,x1,y0,y1){const put=o=>{if(o.x<x0-2||o.x>x1+2||o.y<y0-1||o.y>y1+2)return;o.bld=1;Animals.screen(o);vis.push(o);const f=this.FIRE[o.kind];if(f&&typeof FX!=='undefined'&&Folk.ctx&&(Folk.ctx.night||(Math.floor(W.time/DAY*6)+(o.x|0))%3===0)){const d=Math.min(.1,Math.max(0,vt-(o._lt||vt)));o._lt=vt;FX.fire(o.x-.1,o.y-.12,f*.6,d,false)}};
    for(const t of Folk.tribes.values())if(t.desertItems)for(const o of t.desertItems)put(o);if(W.oases&&W.oases.length&&Eco.Ac)for(const e of this.nomads()){if(e.x<x0-2||e.x>x1+2||e.y<y0-1||e.y>y1+2)continue;if(!this.taken(e))put(e)}},
};
DV.on('worldReset',()=>{Bazaar.wild=null;Bazaar.acc=0});DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;Bazaar.acc=(Bazaar.acc||0)+sd;if(Bazaar.acc<4)return;Bazaar.acc=0;Bazaar.daily();Bazaar.shade()});
/* where it meets the rest */
{const P=Skins.pick;Skins.pick=function(b){const t=Folk.tribes.get(b.tribe),k=b.kind,e=t?t.era||1:1;if(k==='trading_post')return'g_trading_post';if(k==='bazaar')return b.id%2?'g_desert_bazaar':'g_desert_market';if(t&&this.desert(t)){
     if(k==='inn')return'g_desert_han';if(k==='inn_court')return'g_caravanserai';if(k==='market_stall')return b.id%3?'t_spice_stall':null;if(k==='well')return'n_well_awning';if(k==='second_well')return't_well_winch';
     if(k==='watchtower_prim'&&e>=2)return'g_watch_tower';if(k==='armory_yard')return'g_guard_post';if(k==='stone_barracks')return'g_fort_outpost'}return P.call(this,b)};
 const N=Town.need;Town.need=function(t,ppl,mine){if(Skins.desert(t)&&(t.camp.kind==='village')&&(t.era||1)>=2){const has=k=>mine.some(b=>b.kind===k),ns=t.noSite||{},re=k=>ns[k]&&W.time-ns[k]<YEAR,tr=t.stats.trades||0;
     if(!has('trading_post')&&(tr>=2||ppl.length>=24)&&!re('trading_post'))return{kind:'trading_post',why:'the caravans need a place to unload'};if((t.era||1)>=3&&!has('bazaar')&&mine.filter(b=>b.kind==='market_stall').length>=2&&(tr>=4||ppl.length>=36)&&!re('bazaar'))return{kind:'bazaar',why:'the stalls no longer hold what the caravans bring'}}return N.apply(this,arguments)};
 const Z=Town.zone;Town.zone=function(k){return k==='bazaar'||k==='trading_post'?'market':Z.call(this,k)};
 const M=Polity.mod;Polity.mod=function(t,k){return M.call(this,t,k)+(k==='trade'&&t&&Bazaar.has(t,'trading_post')?.33:0)};
 const G=Market.gain;Market.gain=function(t,o){return G.apply(this,arguments)*(Bazaar.has(t,'bazaar')||Bazaar.has(o,'bazaar')?1.2:1)};
 if(typeof Trade!=='undefined'&&Trade.end){const E=Trade.end;Trade.end=function(p,t){const T=p.trade,ok=T&&T.stage==='back'&&T.a2>0,o=T&&Folk.tribes.get(T.to),v=ok?T.a2*(TRADE_VAL[T.k2]||1):0,r=E.apply(this,arguments);if(v)for(const q of[t,o])if(q&&Bazaar.has(q,'bazaar'))q.treasury=(q.treasury||0)+Math.min(4,v*.2);return r}}}

;
