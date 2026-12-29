/* ---- src/content/military_units.js ---- */
'use strict';
/* ===== Phase 6.1: what armies are made of (data only; the behaviour is in src/sim/military.js) =====
   GEAR   everything a soldier can carry. make: what it is made of (from the people's own stores); metal: made at the
          forge by the smith, of the best metal the people know (its quality follows); tech, era: when it can be made;
          att, def: what it adds in a fight, times its quality; rng: reach in steps; wear: how fast it wears out.
   UNITS  the kinds of unit. req: without it nobody can serve in the unit; want: issued when there is any; form: how they
          stand; w: how common the kind is by age (0 = not yet); tend: which tendency of a people makes it more common;
          spr: the drawn people of each age. siege kinds are engines: no corps is raised for them, besiegers build them (siege_data.js).
   CORPS  the bodies of an army: who serves (part of the time, or for life), in which ages, how large, and in what kinds.
   Adding a unit: one line in UNITS, and its id in the corps that raise it. */
const GEAR={
  spear:{name:'spears',one:'spear',era:1,make:{wood:.5,stone:.4},metal:{metal:.3,wood:.5},att:.16,wear:1},
  bow:{name:'bows',one:'bow',era:1,tech:'bow',make:{wood:.8},att:.14,rng:5,wear:1},
  arrows:{name:'quivers of arrows',one:'quiver of arrows',era:1,tech:'bow',make:{wood:.3,stone:.2},att:.08,wear:5},
  shield:{name:'shields',one:'shield',era:2,make:{wood:1.2},def:.2,wear:1.3},
  leather:{name:'leather coats',one:'leather coat',era:2,make:{hides:1.4},def:.12,wear:.7},
  sword:{name:'swords',one:'sword',era:2,tech:'bronze',metal:{metal:.8,wood:.2},att:.32,wear:.5},
  crossbow:{name:'crossbows',one:'crossbow',era:4,tech:'carpentry',metal:{metal:.4,wood:1},att:.34,rng:5.5,wear:.8},
  mail:{name:'mail shirts',one:'mail shirt',era:3,tech:'ironworking',metal:{metal:1.5},def:.3,wear:.35},
  plate:{name:'suits of plate',one:'suit of plate',era:4,tech:'guilds',metal:{metal:2.6,hides:.4},def:.44,wear:.3},
  horse:{name:'war horses',one:'war horse',era:3,tech:'riding',herd:1,att:.3,def:.05,wear:0},
};
const UNITS={
  /* infantry */
  militia:{name:'Militia',names:{1:'Warriors',2:'Militia',3:'Militia',4:'Militia'},one:'militiaman',cls:'infantry',req:[],want:['spear'],form:'mob',spd:1,w:[0,3,2.2,.9,.4],
    spr:{1:['tribe_wolf_m','tribe_bear_m','tribe_brute_m','tribe_hammer_m'],2:['tribe_wolf_m','tribe_brute_m','tribe_hammer_m','tribe_antler_m'],3:['militia2_m','militia_m'],4:['militia_m','militia2_m']}},
  spearman:{name:'Spearmen',one:'spearman',cls:'infantry',req:['spear'],want:['shield','leather'],form:'line',spd:1,w:[0,0,1.4,2.2,1.2],tend:{hill:.3,foe:.9},
    spr:{2:['tribe_wolf_m'],3:['spearman_m','spearman2_m','javelin_m'],4:['spearman2_m','spearman3_m']}},
  swordsman:{name:'Swordsmen',one:'swordsman',cls:'infantry',req:['sword'],want:['shield','mail'],form:'line',spd:1,w:[0,0,.5,1.2,1.6],tend:{sea:.5,rich:.3,martial:.5},
    spr:{2:['tribe_brute_m'],3:['militia_m','soldier_m'],4:['swordsman_m','swordsman2_m']}},
  shield:{name:'Shield infantry',one:'shieldbearer',cls:'infantry',req:['shield','spear'],want:['leather','mail'],form:'shieldwall',spd:.95,w:[0,0,0,1.6,1],tend:{hill:.5,foe:.4,shot:.9},
    spr:{3:['spearman_m','soldier_m'],4:['soldier_m','swordsman2_m']}},
  heavy:{name:'Heavy infantry',one:'heavy footman',cls:'infantry',req:['mail'],want:['sword','plate'],form:'line',spd:.88,w:[0,0,0,.5,1.4],tend:{hill:.6,rich:.4,martial:.5},
    spr:{3:['axeman_m'],4:['halberdier_m','halberdier2_m','hammerman_m','axeman_m']}},
  /* ranged */
  archer:{name:'Archers',one:'archer',cls:'ranged',req:['bow'],want:['arrows'],form:'loose',spd:1,w:[0,1,1.3,1.4,.7],tend:{wood:.9},
    spr:{1:['tribe_antler_m'],2:['tribe_antler_m'],3:['archer_m','archer2_m'],4:['archer2_m','archer_m']},sprF:['tribe_huntress_f','tribe_leopard_f']},
  longbow:{name:'Longbowmen',one:'longbowman',cls:'ranged',req:['bow'],want:['arrows','leather'],form:'loose',spd:1,w:[0,0,0,.6,1.3],tend:{wood:1.1},drill:.4,
    spr:{3:['archer_m'],4:['longbowman_m']}},
  crossbow:{name:'Crossbowmen',one:'crossbowman',cls:'ranged',req:['crossbow'],want:['arrows','leather'],form:'loose',spd:.95,w:[0,0,0,0,1.1],tend:{rich:.6},
    spr:{4:['crossbowman_m','pavisier_m']}},
  /* cavalry */
  lightcav:{name:'Light horsemen',one:'horseman',cls:'cavalry',req:['horse','spear'],want:['shield','leather'],form:'wedge',spd:1.45,w:[0,0,0,1.1,1],tend:{plain:1.2,herd:.7},
    spr:{3:['spearman_m','spearman2_m'],4:['spearman2_m','spearman3_m']}},
  heavycav:{name:'Knights',one:'knight',cls:'cavalry',req:['horse','sword','mail'],want:['plate','shield'],form:'wedge',spd:1.3,w:[0,0,0,0,1.5],tend:{plain:.7,rich:.6,martial:.4},
    spr:{4:['knight_m','knight2_m','knight3_m','darkknight_m','paladin_m']}},
  horsearcher:{name:'Mounted archers',one:'mounted archer',cls:'cavalry',req:['horse','bow'],want:['arrows'],form:'loose',spd:1.5,w:[0,0,0,.5,.5],tend:{plain:1.6,herd:.9},
    spr:{3:['archer2_m','archer_m'],4:['archer2_m']}},
  /* special */
  scout:{name:'Scouts',one:'scout',cls:'special',req:[],want:['bow','arrows','spear'],form:'loose',spd:1.15,w:[0,.5,.6,.5,.5],tend:{wood:.4,plain:.3},max:4,
    spr:{1:['tribe_scout_m'],2:['tribe_scout_m'],3:['hunter_m'],4:['hunter2_m']}},
  guard:{name:'Royal guard',one:'guardsman',cls:'special',req:['spear'],want:['sword','mail','shield','plate'],form:'shieldwall',spd:1,w:[0,0,0,1,1],
    spr:{3:['guard_m','halberdier_m'],4:['royalguard_m','guard_m']}},
  elite:{name:'Elite guard',one:'champion',cls:'special',req:['sword','mail'],want:['plate','shield'],form:'shieldwall',spd:1,w:[0,0,0,0,1],drill:.6,xp:.45,
    spr:{4:['champion_m','goldknight_m']}},
  /* siege: age, crew and stuff of the engines; the rest is in siege_data.js */
  ram:{name:'Battering rams',one:'battering ram',cls:'siege',era:3,crew:6,make:{wood:14,hides:4},later:'6.4'},
  tower:{name:'Siege towers',one:'siege tower',cls:'siege',era:4,crew:8,make:{wood:30,hides:8},later:'6.4'},
  catapult:{name:'Catapults',one:'catapult',cls:'siege',era:3,crew:4,make:{wood:16,metal:2},later:'6.4'},
  ballista:{name:'Ballistas',one:'ballista',cls:'siege',era:3,crew:3,make:{wood:10,metal:3},later:'6.4'},
  trebuchet:{name:'Trebuchets',one:'trebuchet',cls:'siege',era:4,crew:6,make:{wood:28,metal:4,stone:4},later:'6.4'},
};
const CORPS={
  warband:{name:'war band',full:0,era:[1,1],size:8,kinds:['militia','archer','scout'],lead:'war leader'},
  militia:{name:'militia',full:0,era:[2,2],size:9,kinds:['militia','spearman','archer','swordsman','scout'],lead:'militia captain'},
  levy:{name:'levy',full:0,era:[3,4],size:12,kinds:['militia','spearman','shield','archer','longbow','scout','lightcav'],lead:'captain of the levy'},
  guard:{name:'household guard',full:1,era:[3,4],size:6,kinds:['guard'],lead:'captain of the guard'},
  garrison:{name:'garrison',full:1,era:[3,4],size:6,kinds:['spearman','shield','archer','crossbow'],lead:'warden'},
  regular:{name:'standing company',full:1,era:[3,4],size:10,kinds:['swordsman','spearman','shield','heavy','longbow','crossbow','lightcav','heavycav','horsearcher'],lead:'captain'},
  elite:{name:'elite company',full:1,era:[4,4],size:6,kinds:['elite'],lead:'captain'},
};
const FORMS={mob:{name:'a loose crowd',ord:0},line:{name:'in a line',ord:.06},shieldwall:{name:'in a wall of shields',ord:.09},loose:{name:'in open order',ord:.03},wedge:{name:'in a wedge',ord:.07}};
const RANKS=['recruit','soldier','veteran','file leader','captain','warden','general','marshal'];
/* what a people's land and history incline its army to; only leanings, never a fixed list */
const TENDS={hill:{name:'hill folk',text:'steady foot soldiers of the hills'},wood:{name:'people of the woods',text:'archers and ambushers of the forest'},plain:{name:'people of the plains',text:'riders of the open country'},sea:{name:'people of the coast',text:'swordsmen who fight from boats'},
  martial:{name:'a warlike people',text:'a people who honour the warrior'},herd:{name:'a people of the horse',text:'riders raised among their own herds'},foe:{name:'neighbours of riders',text:'spears held close against the riders of their neighbours'},shot:{name:'neighbours of archers',text:'shields against the arrows of their neighbours'},
  rich:{name:'a rich people',text:'well-armed men paid from a full treasury'},war:{name:'a hardened people',text:'a people taught by war'}};

;
/* how a way of ruling shows in the army: towns hire crossbows, crowns raise knights, generals drill heavy foot */
const GOV_ARMS={free_town:{crossbow:1.7,shield:1.3,heavycav:.5},merchant_republic:{crossbow:1.9,swordsman:1.3,heavycav:.5},republic:{shield:1.4,swordsman:1.3},kingdom:{heavycav:1.5,longbow:1.2},lordship:{heavycav:1.3,lightcav:1.2},
  empire:{heavy:1.4,heavycav:1.2},military:{heavy:1.6,swordsman:1.3},theocracy:{spearman:1.3,shield:1.2},council:{archer:1.2,spearman:1.2},chiefdom:{swordsman:1.2}}/* what an army can be sent to do (Phase 6.2, sim/command.js): the share of the able who go, the most of the untrained who may be called
   along, and which arms suit it (w); guard: the household guard may go too */
const ARMY_AIMS={
  town:{name:'attack on a town',part:.5,levy:.42,w:{infantry:1.1,ranged:1.1,cavalry:.9,special:.8}},
  place:{name:'taking of a place',part:.26,levy:.2,w:{infantry:1.25,ranged:1.1,cavalry:.8,special:.9}},
  harry:{name:'raid on the land',part:.18,levy:.14,w:{infantry:.7,ranged:1.2,cavalry:2.2,special:1.7}},
  meet:{name:'meeting in the field',part:.5,levy:.42,guard:1,w:{infantry:1.2,ranged:1,cavalry:1.3,special:.8}},
  join:{name:'help for an ally',part:.22,levy:.12,w:{infantry:1.1,ranged:1.1,cavalry:1.2,special:.7}},
  relief:{name:'relief of a town',part:.32,levy:.2,guard:1,w:{infantry:1,ranged:1,cavalry:1.5,special:.8}},
};

;
