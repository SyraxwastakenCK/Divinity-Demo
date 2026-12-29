'use strict';
/* ===== Phase 6.3: how bodies of men stand and fight (data only; the behaviour is in src/sim/battle.js) =====
   BATTLE_FORMS   ways to stand. files: how many stand side by side (share of the men, at least min); gap, deep: steps between
                  files and ranks; att, def: what it is worth in the press; shot: how much arrows hurt it; cav: how much a charge
                  of riders hurts it; flank: how much worse a blow from the side is; keep: how well it holds together on bad
                  ground; spd: pace; rush: its own charge; need: arms most of them must carry; fam: how well they must know it.
   BATTLE_PLANS   what a leader can mean to do with a day of battle.
   BATTLE_SKIES   what the weather does: shot (bows), charge, tire (weariness), coh (order), see (how far they see), mor (spirits).
   BATTLE_GROUND  what the ground under a body of men does. charge, spd, coh, shot (cover against arrows), tire. */
const BATTLE_FORMS={
  mob:{name:'a loose crowd',files:.6,min:3,gap:.62,deep:.6,att:1,def:.9,shot:1,cav:1.3,flank:1.12,keep:.15,spd:1.05,rush:1.1,fam:0},
  line:{name:'a line',files:.5,min:3,gap:.6,deep:.65,att:1.09,def:1.13,shot:1,cav:1,flank:1.42,keep:.5,spd:1,rush:1,fam:.1},
  shieldwall:{name:'a wall of shields',files:.5,min:3,gap:.46,deep:.55,att:.93,def:1.27,shot:.5,cav:.82,flank:1.55,keep:.75,spd:.72,rush:.7,fam:.25,need:'shield'},
  deep:{name:'a deep column',files:.28,min:2,gap:.56,deep:.6,att:1.17,def:1,shot:1.3,cav:.92,flank:1.42,keep:.62,spd:1,rush:1.2,fam:.35,push:1.5},
  ring:{name:'a ring of spears',files:0,min:3,gap:.5,deep:.6,att:.78,def:1.16,shot:1.45,cav:.42,flank:1,keep:.92,spd:.35,rush:.2,fam:.4,need:'spear'},
  loose:{name:'open order',files:.7,min:3,gap:1,deep:.9,att:.86,def:.9,shot:.58,cav:1.55,flank:1.1,keep:.1,spd:1.1,rush:.8,fam:0},
  wedge:{name:'a wedge',files:.4,min:2,gap:.95,deep:1,att:1.12,def:.96,shot:1,cav:1,flank:1.32,keep:.5,spd:1.12,rush:1.4,fam:.15},
};
const BATTLE_PLANS={
  rush:{name:'fall on them at once',doing:'rushing at the enemy'},
  push:{name:'press forward in line',doing:'pressing forward'},
  hold:{name:'stand and let them come',doing:'standing their ground'},
  envelop:{name:'hold the middle and take them in the flank',doing:'reaching round the enemy'},
  shoot:{name:'wear them down with arrows first',doing:'shooting from afar'},
  retreat:{name:'leave the field in good order',doing:'falling back'},
};
const BATTLE_SKIES={
  clear:{name:'a clear sky'},cloudy:{name:'a grey sky'},
  rain:{name:'rain',shot:.52,charge:.7,tire:1.12,coh:.95,why:'wet bowstrings and deep mud'},
  storm:{name:'a storm',shot:.28,charge:.55,tire:1.25,coh:.86,see:6,mor:-.03,why:'no arrow flew straight in the storm'},
  snow:{name:'snow',shot:.55,charge:.7,tire:1.35,coh:.93,see:7,why:'the snow wore them out'},
  heatwave:{name:'great heat',tire:1.7,why:'men in mail fell from the heat'},drought:{name:'dry heat',tire:1.35},
  fog:{name:'thick fog',shot:.35,charge:.7,coh:.85,see:3.4,mor:-.03,why:'nobody saw the enemy until he was there'},
  sand:{name:'flying sand',shot:.25,charge:.6,tire:1.4,coh:.8,see:3,mor:-.04,why:'the sand blinded both'},
  night:{name:'darkness',shot:.45,charge:.6,coh:.82,see:4.5,why:'it was fought in the dark'},
};
const BATTLE_GROUND={
  open:{name:'open ground',charge:1,spd:1,coh:1,shot:1,tire:1},
  wood:{name:'woods',charge:.1,spd:.8,coh:.62,shot:.52,tire:1.1},
  marsh:{name:'marsh',charge:.15,spd:.6,coh:.66,shot:1,tire:1.4},
  water:{name:'a ford',charge:.05,spd:.55,coh:.6,shot:1.1,tire:1.35},
  rough:{name:'broken ground',charge:.4,spd:.8,coh:.78,shot:.85,tire:1.2},
  sand:{name:'deep sand',charge:.7,spd:.86,coh:.92,shot:1,tire:1.3},
  street:{name:'among the houses',charge:.35,spd:.95,coh:.75,shot:.75,tire:1},
};
