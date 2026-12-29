/* ---- src/content/civ_assets.js ---- */
'use strict';
/* ===== Civilization asset registry =====
   Describes every person and building sprite cut by tools/civtool.py (sizes and anchors live in civ_sprites.js).
   People:    sex, eras (1 primitive, 2 late primitive, 3 early medieval, 4 medieval), roles they can depict,
              status (common / elite / clergy / military) and dress (fur = cold climates, hide, light = warm, cloth).
   Buildings: category (the function a building serves), eras, material and the culture styles it suits.
   The simulation never names a sprite directly: it asks civArt()/buildArt() for a role, era, sex and culture and the
   registry answers, so new art only needs a line here. Phase 3.1 uses the primitive people; 3.2 raises the primitive shelters (src/sim/settlement.js). */
const PA=(id,sex,eras,roles,o={})=>DV.civArt[id]=Object.assign({id,sex,eras,roles,status:'common',dress:'cloth'},o);
DV.civArt=DV.civArt||{};DV.buildArt=DV.buildArt||{};

/* ---- primitive peoples (eras 1-2) ---- */
PA('tribe_bear_m','M',[1,2],['hunter','chief','warrior'],{dress:'fur'});
PA('tribe_wolf_m','M',[1,2],['hunter','warrior'],{dress:'fur'});
PA('tribe_antler_m','M',[1,2],['hunter','gatherer'],{dress:'fur'});
PA('tribe_stag_m','M',[1,2],['hunter'],{dress:'fur'});
PA('tribe_brute_m','M',[1,2],['hunter','warrior','gatherer'],{dress:'hide'});
PA('tribe_hammer_m','M',[1,2],['hunter','gatherer','warrior'],{dress:'hide'});
PA('tribe_scout_m','M',[1,2],['hunter','gatherer'],{dress:'light'});
PA('tribe_youth_m','M',[1,2],['hunter','gatherer','child'],{dress:'light'});
PA('tribe_chief_m','M',[1,2],['chief','shaman'],{status:'elite',dress:'hide'});
PA('tribe_elder_m','M',[1,2],['elder'],{dress:'hide'});
PA('tribe_druid_m','M',[1,2],['shaman','elder','gatherer'],{status:'clergy',dress:'hide'});
PA('tribe_leopard_f','F',[1,2],['gatherer','shaman'],{dress:'light'});
PA('tribe_huntress_f','F',[1,2],['hunter','gatherer','child'],{dress:'hide'});
PA('tribe_tiger_f','F',[1,2],['hunter','gatherer'],{dress:'light'});
PA('tribe_frost_f','F',[1,2],['gatherer','hunter','chief'],{dress:'fur'});
PA('tribe_sun_f','F',[1,2],['chief','gatherer','child'],{status:'elite',dress:'light'});
PA('tribe_shaman_f','F',[1,2],['shaman','gatherer'],{status:'clergy',dress:'hide'});
PA('tribe_elder_f','F',[1,2],['elder'],{dress:'hide'});

/* ---- villagers and townsfolk (eras 2-4) ---- */
for(const[id,sex,roles]of[['peasant_m','M',['farmer','builder','child']],['peasant_f','F',['farmer','gatherer','child']],['elder_m','M',['elder']],['youth_m','M',['child','herder']],
  ['farmer_m','M',['farmer']],['shepherd_m','M',['herder']],['fisher_m','M',['fisher']],['hunter_m','M',['hunter']],['woodcutter_m','M',['woodcutter']],['miner_m','M',['miner']],
  ['traveler_m','M',['migrant']],['villager_m','M',['farmer','builder']],['villager_f','F',['farmer','gatherer']],['oldman_m','M',['elder']],['oldwoman_f','F',['elder']],
  ['lad_m','M',['child']],['maid_f','F',['child','farmer']],['farmer2_m','M',['farmer']],['farmer_f','F',['farmer']],['shepherd2_m','M',['herder']],['shepherd_f','F',['herder']],
  ['fisher2_m','M',['fisher']],['fisher_f','F',['fisher']],['hunter2_m','M',['hunter']],['hunter_f','F',['hunter']],['woodcutter2_m','M',['woodcutter']],['woodcutter_f','F',['woodcutter']],
  ['miner2_m','M',['miner']],['miner_f','F',['miner']],['wanderer_m','M',['migrant']],['wanderer_f','F',['migrant']],['herbalist_f','F',['healer','gatherer']],['wisewoman_f','F',['healer','shaman']],['hermit_m','M',['migrant','shaman']]])
  PA(id,sex,[2,3,4],roles);
for(const[id,sex,roles]of[['merchant_m','M',['merchant']],['trader_m','M',['merchant']],['trader_f','F',['merchant']],['blacksmith_m','M',['blacksmith']],['apprentice_m','M',['blacksmith','carpenter']],
  ['carpenter_m','M',['carpenter','builder']],['mason_m','M',['builder','mason']],['tailor_m','M',['craftsman']],['baker_m','M',['baker']],['scribe_m','M',['administrator']],['clerk_m','M',['administrator']]])
  PA(id,sex,[3,4],roles);
/* ---- clergy ---- */
for(const[id,sex,eras]of[['priest_m','M',[3,4]],['priestess_f','F',[3,4]],['monk_m','M',[3,4]],['seer_m','M',[2,3]],['bishop_m','M',[4]],['priestess2_f','F',[3,4]],['priest2_m','M',[3,4]],
  ['abbess_f','F',[4]],['nun_f','F',[4]],['monk2_m','M',[3,4]],['friar_m','M',[4]],['templar_m','M',[4]]])PA(id,sex,eras,['priest'],{status:'clergy'});
/* ---- rulers, nobles and court ---- */
for(const[id,sex,roles,eras]of[['patriarch_m','M',['chief','noble'],[2,3]],['noble_m','M',['noble'],[4]],['noble_f','F',['noble'],[4]],['king_m','M',['ruler'],[4]],['queen_f','F',['ruler'],[4]],
  ['king2_m','M',['ruler'],[4]],['queen2_f','F',['ruler'],[4]],['king3_m','M',['ruler'],[3,4]],['queenmother_f','F',['ruler','noble'],[4]],['prince_m','M',['heir','noble'],[4]],['princess_f','F',['heir','noble'],[4]],
  ['lord_m','M',['noble'],[3,4]],['lady_f','F',['noble'],[3,4]],['courtier_m','M',['noble'],[4]],['lady2_f','F',['noble'],[4]],['lord2_m','M',['noble'],[4]],['lady3_f','F',['noble'],[4]],
  ['baron_m','M',['noble'],[3,4]],['duchess_f','F',['noble'],[4]],['chancellor_m','M',['administrator'],[4]],['scholar_m','M',['scholar'],[4]],['treasurer_m','M',['administrator'],[4]],
  ['envoy_m','M',['diplomat'],[3,4]],['steward_m','M',['administrator'],[3,4]],['herald_m','M',['diplomat'],[4]],['handmaid_f','F',['servant'],[3,4]]])
  PA(id,sex,eras,roles,{status:'elite'});
/* ---- soldiers ---- */
for(const[id,eras,roles]of[['guard_m',[3,4],['guard']],['soldier_m',[3,4],['soldier']],['militia_m',[3],['soldier','guard']],['militia2_m',[3],['soldier']],['spearman_m',[3],['soldier']],
  ['spearman2_m',[3,4],['soldier']],['halberdier_m',[4],['soldier','guard']],['halberdier2_m',[4],['soldier','guard']],['archer_m',[3,4],['archer']],['crossbowman_m',[4],['archer']],
  ['archer2_m',[3,4],['archer']],['pavisier_m',[4],['archer']],['longbowman_m',[4],['archer']],['javelin_m',[3],['soldier']],['sergeant_m',[4],['soldier','officer']],['swordsman_m',[4],['soldier']],
  ['swordsman2_m',[4],['soldier']],['spearman3_m',[4],['soldier','guard']],['axeman_m',[3,4],['soldier']],['hammerman_m',[4],['soldier']],['knight_m',[4],['knight']],['knight2_m',[4],['knight']],
  ['goldknight_m',[4],['knight','champion']],['darkknight_m',[4],['knight']],['paladin_m',[4],['knight']],['knight3_m',[4],['knight']],['champion_m',[4],['champion','guard']],
  ['marshal_m',[4],['officer']],['royalguard_m',[4],['guard']]])PA(id,'M',eras,roles,{status:'military'});

/* ---- buildings: category, eras, material ---- */
const BA=(cat,eras,mat,ids)=>{for(const id of ids)DV.buildArt[id]={id,cat,eras,mat}};
BA('shelter',[1],'natural',['cave_stone','cave_sand','cave_snow','cave_shelter']);BA('shelter',[1],'hide',['hide_tent','hide_yurt']);BA('shelter',[1,2],'earth',['earth_lodge','mud_hut','sod_cabin']);BA('shelter',[1,2],'wood',['wattle_roundhut','stilt_hut']);
BA('house',[2],'wood',['timber_house','log_house','cottage']);BA('hall',[2],'wood',['longhouse','chief_hall','meeting_hall']);
BA('storage',[2,3],'wood',['storehouse','granary','barn','barn2','haystack','wood_shed','smokehouse']);BA('farm',[2,3,4],'earth',['garden_plot']);BA('pen',[2,3,4],'wood',['animal_pen','stable']);
BA('sacred',[1,2],'stone',['totem_circle','standing_stones','ritual_fire']);BA('well',[2,3,4],'stone',['well','well2']);BA('tower',[2,3],'wood',['lookout','watchtower','tower_timber']);
BA('house',[3],'wood',['thatch_house','thatch_house2','timber_house2']);BA('hall',[3],'stone',['village_hall','stone_hall']);BA('house',[3],'stone',['stone_cottage']);
BA('workshop',[3,4],'stone',['smithy']);BA('mill',[3,4],'wood',['watermill']);BA('workshop',[3,4],'wood',['carpentry','laundry','bakery','tannery','cooperage']);BA('market',[3,4],'wood',['market_stall']);
BA('wall',[2,3],'wood',['palisade','palisade_braced','log_wall','palisade_gate','palisade_gate2','palisade_walk','skull_rack']);BA('fence',[2,3,4],'wood',['rail_fence','rail_fence_corner','wattle_fence','brush_fence','buck_fence','gate_fence']);
BA('wall',[3,4],'stone',['stone_wall','stone_wall2','stone_wall_corner','stone_gate']);BA('wall',[2,3],'earth',['cob_wall','mud_wall','earth_rampart','wattle_rampart','rampart_gate','cheval','barricade','boundary_posts']);
BA('temple',[3,4],'stone',['chapel','shrine','parish_church']);BA('inn',[3,4],'wood',['inn','inn_court']);
BA('house',[4],'stone',['town_house','stone_house','tall_house','burgher_house','merchant_house','corner_house','manor_house','stair_house','gable_house','courtyard_house','brick_house','tudor_house','turret_house','garden_house','balcony_house','mansion','walled_house','hall_house']);
BA('workshop',[4],'stone',['guild_house','arcade_house','kiln_house']);BA('townhall',[4],'stone',['clock_hall','clock_tower']);
BA('tower',[4],'stone',['tower_lookout','tower_round','tower_spire','beacon_tower','bell_tower','tower_crane','tower_round2','tower_square','tower_conic','tower_hoist','tower_beacon2','tower_stair','bell_keep']);
BA('gate',[4],'stone',['gatehouse','water_gate','gate_twin','gate_drawbridge','gate_portcullis','bastion']);
BA('castle',[3,4],'stone',['keep_square','keep_small','manor_fort','motte_bailey','keep_tall','fortified_manor','hill_fort','water_keep']);
BA('castle',[4],'stone',['castle_front','castle_square','castle_walled','castle_concentric','castle_royal','castle_inner','castle_octagon','cathedral_castle','castle_great','castle_fairy','castle_timbered','castle_quad','castle_court','rock_castle','palace']);

/* pick a person sprite for a role, era, sex and dress (stable for one person thanks to the seed) */
function civArt(role,era,sex,dress,seed){
  const all=Object.values(DV.civArt).filter(a=>a.eras.includes(era)&&(a.sex===sex||!a.sex));
  let c=all.filter(a=>a.roles.includes(role));if(!c.length)c=all;
  const d=c.filter(a=>a.dress===dress);if(d.length&&(seed%5)<4)c=d;       // culture's dress first, some variety kept
  return c[Math.abs(seed)%c.length].id;
}

;
