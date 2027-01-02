/* ---- src/sim/deserthouse.js ---- */
'use strict';
/* ===== The houses of the desert towns =====
   Sixteen houses of mud brick, palm beams, domes, wind towers and shaded roofs, drawn by the player of this world (four sheets, cut by
   tools/deserthouse/cut.py into dist/assets_16.js). From the Early Medieval age on every home of a desert people is one of them.
   The rule of the land, both ways:
     - whatever stands in a desert town looks like the desert. No half-timbered house, no thatched barn, no slate roof and no grey church:
       the bakery, the guild house, the gaol, the library and the works of the later ages have a house of the desert each (WORK)
     - nobody else lives in such houses. A people of grass, woods or snow never gets one, and does not build its own houses on the sand
   A town keeps up with this by itself: every day what looks foreign is put right, and one old house a day is rebuilt in the new manner.
   Worlds saved before get it when they are opened. */
Object.assign(CIV_SPRITES,{dh_forge:{k:'b',w:426,h:306,ax:.5,ay:.96,fs:1.000,door:[0.770,0.850],smoke:[[.10,.34,.8]],light:[[.19,.70,1.4]]},
 dh_drum:{k:'b',w:340,h:385,ax:.5,ay:.96,fs:0.800,door:[0.800,0.920]},
 dh_arcade:{k:'b',w:437,h:336,ax:.5,ay:.96,fs:1.000,door:[0.260,0.830]},
 dh_dovecote:{k:'b',w:411,h:345,ax:.5,ay:.96,fs:0.967,door:[0.760,0.880]},
 dh_vine:{k:'b',w:448,h:336,ax:.5,ay:.96,fs:1.000,door:[0.380,0.880]},
 dh_dome:{k:'b',w:419,h:305,ax:.5,ay:.96,fs:0.986,door:[0.800,0.830]},
 dh_tower:{k:'b',w:312,h:351,ax:.5,ay:.96,fs:0.734,door:[0.770,0.850]},
 dh_palmcourt:{k:'b',w:436,h:332,ax:.5,ay:.96,fs:1.000,door:[0.260,0.790]},
 dh_bay:{k:'b',w:384,h:348,ax:.5,ay:.96,fs:0.904,door:[0.850,0.900]},
 dh_loggia:{k:'b',w:439,h:316,ax:.5,ay:.96,fs:1.000,door:[0.420,0.900]},
 dh_domebay:{k:'b',w:392,h:342,ax:.5,ay:.96,fs:0.922,door:[0.660,0.900]},
 dh_ovencourt:{k:'b',w:394,h:351,ax:.5,ay:.96,fs:0.927,door:[0.620,0.890]},
 dh_windshop:{k:'b',w:394,h:338,ax:.5,ay:.96,fs:0.927,door:[0.550,0.870]},
 dh_rugs:{k:'b',w:406,h:356,ax:.5,ay:.96,fs:0.955,door:[0.780,0.910]},
 dh_rolls:{k:'b',w:414,h:310,ax:.5,ay:.96,fs:0.974,door:[0.470,0.900]},
 dh_corner:{k:'b',w:437,h:378,ax:.5,ay:.96,fs:1.000,door:[0.550,0.900]}});
const DESERT_HOMES=['dh_corner','dh_domebay','dh_ovencourt','dh_windshop','dh_rugs','dh_rolls','dh_dome','dh_tower','dh_palmcourt','dh_bay','dh_loggia','dh_forge','dh_drum','dh_arcade','dh_dovecote','dh_vine'].filter(k=>{if(window.TREE_ASSETS&&TREE_ASSETS['b_'+k])return true;delete CIV_SPRITES[k];return false});
for(const k of DESERT_HOMES)if(!SKIN_ART.includes(k))SKIN_ART.push(k);
const DesertTown={
  /* kinds that had only the picture of a colder land: [Late Stone Age, from the Early Medieval age on] */
  WORK:{smokehouse:['d_oasis_house','dh_rugs'],hay_shelter:['d_reed_compound','dh_rolls'],tool_shelter:['d_reed_compound','dh_rolls'],workshop_hut:['d_courtyard_dwelling','dh_dome'],
    carpentry:['d_courtyard_dwelling','dh_forge'],bakery:['d_courtyard_dwelling','dh_ovencourt'],kiln_house:['d_courtyard_dwelling','dh_ovencourt'],tannery:['d_family_home','dh_rugs'],cooperage:['d_family_home','dh_windshop'],
    timber_warehouse:['d_reed_compound','dh_rolls'],guild_house:['d_terraced_house','dh_arcade'],watermill:['d_courtyard_dwelling','dh_dovecote'],mill_house:['d_courtyard_dwelling','dh_dovecote'],wash_house:['d_courtyard_dwelling','dh_palmcourt'],
    printing_house:['d_family_home','dh_windshop'],factory:['d_terraced_house','dh_loggia'],station:['g_trading_post','g_trading_post'],power_house:['d_watchtower_dwelling','dh_tower'],naval_yard:['d_terraced_house','dh_loggia'],shipyard:['d_terraced_house','dh_loggia'],
    chapter_hall:['d_town_hall','dm_council_house'],stone_guildhall:['d_town_hall','dm_town_hall'],clock_tower:['d_town_hall','dm_town_hall'],clock_hall:['d_town_hall','dm_town_hall'],theatre:['d_pavilion','dm_pavilion'],library:['d_archive','dm_archive'],
    bank_house:['d_archive','dm_archive'],gaol:['d_watchtower_dwelling','dh_drum'],observatory:['d_watchtower_dwelling','dh_drum'],hospital:['d_terraced_house','dh_vine'],school_house:['d_town_hall','dh_loggia'],university:['d_governorate','dm_governorate'],
    alehouse:['d_terraced_house','dh_vine'],shrine:['dm_village_house','dm_village_house'],chapel:['dm_council_hall','dm_council_hall'],parish_church:['dm_council_hall','dm_council_hall'],bell_tower:['dm_council_hall','dm_council_hall'],
    farmstead:['d_family_home',0],priest_house:['d_oasis_house','dh_domebay'],coop:['pen_adobe','pen_adobe'],stable_stone:['pen_adobe','pen_adobe'],barn_corral:['pen_adobe','pen_adobe'],animal_pen:['pen_adobe','pen_adobe'],
    market_stall:['t_spice_stall','t_spice_stall'],well:['n_well_awning','n_well_awning'],second_well:['t_well_winch','t_well_winch'],
    chief_lodge:['d_courtyard_dwelling','dm_chieftain_dwelling'],granary:['d_adobe_hut','dm_defensive_granary'],village_hall:['dm_council_house',''],meeting_hall:['dm_council_house',''],council_lodge:['dm_council_house','']},
  STORE:/granary|storehouse|stilt_store|raised_store/,
  /* pictures of timber frames and thatch that the first desert houses were given */
  OLD:/^(d_timber_thatch|d_elder_longhouse|d_granary_hut|d_potter_hut|dm_potter_house|d_council_hall|pen_basic)$/,
  /* what may stand in a desert town, and what belongs to the desert alone */
  OURS:/^(palace_|yard_dry|d_|dm_|dh_|g_|mansion_|n_desert|n_well_awning|t_well_winch|t_spice_stall|pen_adobe|pen_pack|forge_desert|mine_pit_desert|gold_mine_desert|lighthouse_d$|siren_[a-z]*_d$)/,
  /* ---------- is it a desert people? The land of the whole town counts, not only its square ---------- */
  memo:new WeakMap(),
  people(t){if(!t||!t.camp||!W)return false;const m=this.memo.get(t),c=t.camp;if(m&&m.x===c.x&&m.y===c.y&&Math.abs(W.time-m.at)<DAY*3)return m.v;const v=Looks.sand(c.x,c.y)||this.share(c.x,c.y,13)>=.42;this.memo.set(t,{x:c.x,y:c.y,at:W.time,v});return v},
  share(x,y,R){const N=W.N;let n=0,s=0;if(!Env.hk)return 0;for(let b=-R;b<=R;b+=2)for(let a=-R;a<=R;a+=2){const u=(x|0)+a,v=(y|0)+b;if(u<0||v<0||u>=N||v>=N||a*a+b*b>R*R)continue;const h=HAB[Env.hk[v*N+u]];if(h==='water')continue;n++;if(h==='desert'||h==='oasis')s++}return n?s/n:0},
  /* ---------- the picture ---------- */
  home(b){const d=SHELTER[b.kind];return!!d&&d.cat==='shelter'&&!d.natural&&b.kind!=='noble_house'&&!/tent|yurt|cave|lean|windbreak|wickiup|bough/.test(b.kind)},
  /* the house least seen in the town, and not the one the neighbour has */
  pickHome(b,t){const c={},near=new Set();for(const o of Settle.of(t))if(o!==b&&o.skin){c[o.skin]=(c[o.skin]||0)+(this.home(o)?1:.4);if(Math.hypot(o.x-b.x,o.y-b.y)<6.5)near.add(o.skin)}
    const L=DESERT_HOMES,n=L.length,h=(b.id*7+(t.id||0)*3)%n;return L.slice().sort((p,q)=>((c[p]||0)+(near.has(p)?1.5:0))-((c[q]||0)+(near.has(q)?1.5:0))||(L.indexOf(p)+h)%n-(L.indexOf(q)+h)%n)[0]},
  skin(b,t,was){const e=t.era||1,k=b.kind,late=e>=3?1:0;if(k==='noble_house'||SHELTER[k].natural)return was;if(late&&k==='smithy'&&(b.lv||1)>=2&&CIV_SPRITES.dh_forge)return'dh_forge';
    if(k==='smithy'&&/^(smithy|forge)$/.test(was||'smithy')||k==='gold_mine')return CIV_SPRITES[(k==='smithy'?'forge':k)+'_desert']?(k==='smithy'?'forge':k)+'_desert':was;
    if(this.STORE.test(k)&&(!was||this.OLD.test(was)))was=this.WORK.granary[late];const w=this.WORK[k];if(w&&(!was||!this.OURS.test(was)||this.OLD.test(was)||late&&/^dh_/.test(w[1])||k==='alehouse')){const s=w[late];if(s&&CIV_SPRITES[s])return s}
    if(late&&this.home(b)&&DESERT_HOMES.length&&!(w&&w[1])&&k!=='chief_lodge')return this.pickHome(b,t);
    if(was&&this.OLD.test(was))return e<=2?'d_mudbrick_house':'dm_village_house';return was},
  /* ---------- a town puts itself right ---------- */
  right(t,all){if(!t.camp||!Skins.desert(t))return 0;const late=(t.era||1)>=3;let n=0,one=0;for(const b of Settle.of(t)){if(b.gone||b.natural||b.kind==='field'||b.kind==='bridge')continue;const d=SHELTER[b.kind];if(!d||!this.WORK[b.kind]&&(d.cat==='wonder'||d.cat==='infra'||d.cat==='culture'))continue;const now=Skins.of(b),home=this.home(b),stale=!this.OURS.test(now)||this.OLD.test(now),old=!stale&&late&&home&&!/^dh_/.test(now)&&b.done&&!(typeof Renewal!=='undefined'&&!Renewal.off&&Renewal.old(b,t));
      if(!stale&&!old||old&&one&&!all)continue;let s=null;try{s=Skins.pick(b)}catch(e){}if(s&&s!==now&&CIV_SPRITES[s]&&this.OURS.test(s)){b.skin=s;n++;if(old)one=1}}return n},
  /* a house of the desert outside it: only if a people without a desert lives in it */
  wrong(t){if(!t.camp||Skins.desert(t))return 0;let n=0;for(const b of Settle.of(t)){if(!b.skin||b.kind==="noble_house"||!this.OURS.test(b.skin)||/^(g_|pd_)/.test(b.skin)||Looks.sand(b.x,b.y))continue;const was=b.skin;b.skin=null;let s=null;try{s=Skins.pick(b)}catch(e){}if(s)b.skin=s;else delete b.skin;if(b.skin!==was)n++}return n},
  day(all){for(const t of Folk.tribes.values())if(!t.moving&&t.camp){this.right(t,all);this.wrong(t)}},
};
Wonders.desert=t=>DesertTown.people(t);Fort.dry=t=>DesertTown.people(t);
{const P=Skins.pick;Skins.pick=function(b){const r=P.apply(this,arguments),t=Folk.tribes.get(b.tribe);if(!t||!SHELTER[b.kind])return r;if(this.desert(t))return DesertTown.skin(b,t,r);
   return r&&b.kind!=="noble_house"&&DesertTown.OURS.test(r)&&!/^(g_|lighthouse_d|siren_)/.test(r)?SKIN_DEFAULT[b.kind]&&!DesertTown.OURS.test(SKIN_DEFAULT[b.kind])?SKIN_DEFAULT[b.kind]:null:r};
 /* a people that is not of the desert does not put its houses on the sand */
 const S=Settle.start;Settle.start=function(t){const o=DesertTown.of;DesertTown.of=t&&t.camp&&!Skins.desert(t)?t:null;try{return S.apply(this,arguments)}finally{DesertTown.of=o}};
 const K=Settle.siteOk;Settle.siteOk=function(x,y,foot){if(DesertTown.of&&HAB[Env.hk[(y|0)*W.N+(x|0)]]==='desert')return false;return K.apply(this,arguments)};
 let at=-1;const A=Folk.act;Folk.act=function(){const r=A.apply(this,arguments);const d=Math.floor(W.time/DAY);if(d!==at){at=d;try{DesertTown.day(0)}catch(e){console.error('desert houses: '+(e.stack||e))}}return r};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);at=-1;try{DesertTown.day(1)}catch(e){console.error('desert houses: '+(e.stack||e))}return r}}
