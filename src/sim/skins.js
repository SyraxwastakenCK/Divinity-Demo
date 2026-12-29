/* ---- src/sim/skins.js ---- */
'use strict';
/* ===== Skins: how a building looks, apart from what it is =====
   A building's kind says what it does (a home, a granary, the ruler's seat). Its skin says how it is drawn: a desert
   people builds the same home of mud brick and palm beams, a later age of domes and arches. The skin is chosen when the
   building is begun (Settle.add) and kept for good; BuildArt draws b.skin when it has a picture, else b.kind.
     desert peoples   Late Stone Age and Early Medieval: adobe huts, mud-brick village and oasis houses, courtyard
                      dwellings, terraced houses, stone-and-reed compounds, watchtower dwellings, the elders' longhouse,
                      the granary hut, the potter's hut, the chieftain's council hall, the governorate, the citadel...
                      Medieval: fortified and domed houses, walled courtyards, the chieftain's dwelling, the defensive
                      granary, the domed council hall, the adobe town hall, the oasis pavilion, the great citadel.
     everyone         the new pens and barns (Phase 3.4b herds), the caravan shelter, the treasury and the council hall.
   The pictures are cut by tools/desertart.py. Adding a skin: a picture id in SKIN_ART, and a line in Skins.pick(). */
const SKIN_ART=["pen_basic", "pen_adobe", "pen_pack", "barn_corral", "stable_stone", "coop", "d_adobe_hut", "d_timber_thatch", "d_courtyard_dwelling", "d_terraced_house", "d_elder_longhouse", "d_granary_hut", "d_mudbrick_house", "d_oasis_house", "d_reed_compound", "d_family_home", "d_potter_hut", "d_watchtower_dwelling", "d_council_hall", "d_town_hall", "d_governorate", "d_archive", "d_pavilion", "d_citadel", "dm_fortified_house", "dm_chieftain_dwelling", "dm_walled_courtyard", "dm_terraced_house", "dm_council_house", "dm_defensive_granary", "dm_village_house", "dm_oasis_house", "dm_courtyard_compound", "dm_family_house", "dm_potter_house", "dm_watchtower_house", "dm_council_hall", "dm_town_hall", "dm_governorate", "dm_archive", "dm_pavilion", "dm_citadel", "pack_donkey_idle_0", "pack_donkey_idle_1", "pack_donkey_idle_2", "pack_donkey_idle_3", "pack_donkey_walk_0", "pack_donkey_walk_1", "pack_donkey_walk_2", "pack_donkey_walk_3", "pack_donkey_walk_4", "pack_donkey_walk_5", "pack_donkey_sleep_0", "pack_donkey_sleep_1", "pack_donkey_sleep_2", "pack_donkey_sleep_3", "pack_camel_idle_0", "pack_camel_idle_1", "pack_camel_idle_2", "pack_camel_idle_3", "pack_camel_walk_0", "pack_camel_walk_1", "pack_camel_walk_2", "pack_camel_walk_3", "pack_camel_walk_4", "pack_camel_walk_5", "pack_camel_sleep_0", "pack_camel_sleep_1", "pack_camel_sleep_2", "pack_camel_sleep_3"];

Object.assign(SHELTER,{
  barn_corral:{name:'Barn and corral',cat:'pen',cap:0,animals:14,cost:{wood:12,thatch:4},work:44,foot:2.8,fn:'A timber barn with stalls and a fenced corral: the herd winters under a roof.'},
  stable_stone:{name:'Stone stable',cat:'pen',cap:0,animals:16,cost:{stone:10,wood:8,thatch:3},work:60,foot:2.8,fn:'Stone stalls under a timber roof, and a trough fed by a spout.'},
  coop:{name:'Coop and fold',cat:'pen',cap:0,animals:6,small:1,cost:{wood:5,thatch:2},work:20,foot:2.2,fn:'A raised coop and a fenced fold for the goats, sheep and small stock.'},
  pack_shelter:{name:'Caravan shelter',cat:'pen',cap:0,animals:0,cost:{wood:6,hides:2},work:22,foot:2.6,fn:'Shade, troughs and saddle racks for the pack animals of the traders.'},
  treasury:{name:'Archive and treasury',cat:'seat',cap:0,cost:{stone:14,wood:6},work:90,foot:2.5,fn:'The tallies and the tribute are kept here under guard: the treasury wastes a third as much.'},
  council_lodge:{name:'Council hall',cat:'seat',cap:0,cost:{wood:10,stone:4,thatch:3},work:60,foot:2.5,fn:'The chief and the elders meet here to judge and decide.'},
  temple_court:{name:'Court of the high priest',cat:'seat',cap:0,cost:{stone:16,wood:6},work:110,foot:2.6,light:1,lightY:.4,fn:'Where the high priest rules in the name of the gods.'},
});
/* the pictures of the kinds that have none of their own */
const SKIN_DEFAULT={pack_shelter:'pen_pack',treasury:'stone_store',council_lodge:'chief_hall',temple_court:'chapter_hall'};
const SKIN_HOUSES={
  2:['d_adobe_hut','d_mudbrick_house','d_oasis_house','d_family_home','d_courtyard_dwelling','d_terraced_house','d_reed_compound','d_watchtower_dwelling','d_timber_thatch'],
  3:['dm_fortified_house','dm_walled_courtyard','dm_terraced_house','d_courtyard_dwelling','d_family_home','d_oasis_house','d_mudbrick_house'],
  4:['dm_village_house','dm_oasis_house','dm_courtyard_compound','dm_family_house','dm_watchtower_house','dm_fortified_house','dm_walled_courtyard','dm_terraced_house']};
const Skins={
  desert(t){return!!t&&typeof Wonders!=='undefined'&&Wonders.desert(t)},
  pick(b){const t=Folk.tribes.get(b.tribe),k=b.kind,d=SHELTER[k];if(!d)return null;const e=t?(t.era||1):1,D=this.desert(t),E=(a,m,l)=>e<=2?a:e===3?m:l;
    /* the forges and the mines: by their level, and the desert has its own (mining.js) */
    if(k==='smithy')return D?'forge_desert':b.lv>=3?'forge_grand':b.lv===2?(b.id%2?'forge_blacksmith':'forge_advanced'):'smithy';
    if(k==='cave_mine'||k==='gold_mine'){const s=/^(desert|beach)$/.test(HAB[Env.hk[Eco.idx(b)]]);   /* the look of the ground it is dug in */return k==='gold_mine'?(s?'gold_mine_desert':'gold_mine'):b.lv===2?(s?'mine_pit_desert':'mine_pit'):'cave_mine'}
    if(!D)return SKIN_DEFAULT[k]||null;
    if(k==='chief_lodge')return E('d_elder_longhouse','dm_chieftain_dwelling','dm_chieftain_dwelling');
    if(/granary|storehouse|stilt_store|raised_store/.test(k))return E('d_granary_hut','dm_defensive_granary','dm_defensive_granary');
    if(k==='kiln_house')return E('d_potter_hut','d_potter_hut','dm_potter_house');
    if(k==='animal_pen'||k==='barn_corral')return b.id%2?'pen_adobe':'pen_basic';
    if(k==='village_hall'||k==='meeting_hall'||k==='council_lodge')return E('d_council_hall','dm_council_house','dm_pavilion');
    if(k==='manor_house'||k==='fortified_manor')return E('d_governorate','d_governorate','dm_governorate');
    if(/keep|castle/.test(k))return E('d_citadel','d_citadel','dm_citadel');
    if(k==='clock_hall')return E('d_town_hall','d_town_hall','dm_town_hall');
    if(k==='treasury')return E('d_archive','d_archive','dm_archive');
    if(k==='temple_court')return E('d_pavilion','dm_council_hall','dm_council_hall');
    if(k==='inn'||k==='inn_court')return E('d_pavilion','d_pavilion','dm_pavilion');
    if(k==='farmstead')return Env.temp(Eco.idx(b),true)<.32?'sod_cabin':e>=3?'farmstead':'timber_barn';
    if(k==='priest_house')return e>=3?'stone_hall':'dome_lodge_painted';
    if(SKIN_DEFAULT[k])return SKIN_DEFAULT[k];
    /* homes: the house of the age least seen in the village, so the streets are not all one house */
    if(d.cat==='shelter'&&t&&(t.camp.kind==='village'||t.camp.kind==='permanent')&&!/tent|yurt|cave|lean|windbreak|wickiup|shelter|bough/.test(k)){
      const L=SKIN_HOUSES[Math.max(2,Math.min(4,e))],cnt={};for(const o of Settle.of(t))if(o.skin)cnt[o.skin]=(cnt[o.skin]||0)+1;
      return L.slice().sort((a,c)=>(cnt[a]||0)-(cnt[c]||0)||((L.indexOf(a)+b.id)%L.length)-((L.indexOf(c)+b.id)%L.length))[0]}
    return null},
  /* the picture to draw (BuildArt) */
  of(b){return b.skin&&b.skin in BuildArt.img&&CIV_SPRITES[b.skin]?b.skin:b.kind}   /* only asked for, not looked at: looking at it makes the picture (trees.js lazy) */
};

/* ---------- the size of buildings ----------
   The pictures are drawn as wide as a building's footing (foot, in cells). Homes stand a good deal taller than the
   people who live in them, halls and workshops larger again, and the seats of rulers (council hall, manor, keep,
   castle, town hall, treasury) are the largest buildings of a town after its great sanctuaries. The village plan
   (Layout in camplife.js) is spread by the same measure so the bigger buildings keep their room. */
const SIZE_BY_CAT={shelter:1.45,hall:1.6,temple:1.5,storage:1.4,workshop:1.4,pen:1.45,market:1.3,guild:1.6,mill:1.4,well:1.2,tower:1.45,culture:1.15};
const SIZE_SEAT_MIN={council_lodge:3.6,treasury:3.6,temple_court:3.9,manor_house:3.7,fortified_manor:4,keep_square:4,castle_walled:5,castle_royal:5.4,clock_hall:3.9};
(function sizeBuildings(){if(SHELTER.__sized)return;Object.defineProperty(SHELTER,'__sized',{value:1,enumerable:false});
  for(const[k,d]of Object.entries(SHELTER)){if(!d||!d.foot||d.proc||d.cat==='wonder'||d.cat==='farm'||d.cat==='infra'||k==='field')continue;
    if(d.cat==='seat'){d.foot=Math.max(d.foot*1.5,SIZE_SEAT_MIN[k]||3.6);continue}
    let f=SIZE_BY_CAT[d.cat]||1.2;if(d.cat==='shelter'&&(d.natural||/tent|yurt|cave|lean|windbreak|wickiup|bough/.test(k)))f=1.2;
    if(k==='market_stall')f=1.25;if(k==='inn'||k==='inn_court')f=1.55;
    d.foot=+(d.foot*f).toFixed(2)}})();

;
