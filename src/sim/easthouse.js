/* ---- src/sim/easthouse.js ---- */
'use strict';
/* ===== The towns of the east =====
   Sixty-four buildings of the peoples of the east, drawn by the player of this world (nine sheets, cut by tools/easthouse/cut.py into dist/assets_29.js):
   round houses under deep thatch, stilt stores, spirit gates and stone circles of the first ages; the rammed earth, storeyed and courtyard houses, halls, gate towers and
   barracks of antiquity; grey tiles, tea houses, temples and pagodas of the Early Medieval age; town houses, moon gates, inns, kilns and mills of the Medieval one.
     who     every people whose village stands in the east of the world, and those whose village lies near one of these (t.arch=1); in the west they build in the manner of the west.
             The east is what lies to the right of the middle of the dry land on the map (Tongue.mid). It is decided where a people settles, and again when it moves (t.archAt).
             The speech of the east (tongues_east.js) is at home there too, but a people that speaks another tongue builds like its neighbours
     what    the kind of a building (what it costs, how many sleep in it, what is done there) stays what it is; only its face is the east's
     where   everywhere but in the desert: there the desert's own rule holds (deserthouse.js)
   HOMES: the faces of a kind of house. WORK: [Stone Age, Late Stone Age, antiquity, Early Medieval, Medieval and later], '' keeps the old picture, one name stands to the right
   until the next. A house that is taken over keeps its face; workshops and halls follow their age one by one (right). */
Object.assign(CIV_SPRITES,{as_pit_brush:{k:'b',w:366,h:301,ax:.5,ay:.96,fs:1.00,door:[0.71,0.82],light:[[0.71,0.76,1]],big:1.1},
 as_pit_frame:{k:'b',w:344,h:298,ax:.5,ay:.96,fs:1.00,door:[0.72,0.83],light:[[0.72,0.77,1]]},
 as_pit_oval:{k:'b',w:341,h:258,ax:.5,ay:.96,fs:1.00,door:[0.73,0.79],light:[[0.73,0.72,1]]},
 as_pit_wicker:{k:'b',w:335,h:283,ax:.5,ay:.96,fs:1.00,door:[0.71,0.82],light:[[0.71,0.75,1]],big:1.05},
 as_pit_stone:{k:'b',w:329,h:287,ax:.5,ay:.96,fs:0.99,door:[0.76,0.84],light:[[0.76,0.77,1]]},
 as_pit_porch:{k:'b',w:360,h:299,ax:.5,ay:.96,fs:1.00,door:[0.77,0.79],light:[[0.77,0.73,1]],big:1.05},
 as_pit_fish:{k:'b',w:356,h:298,ax:.5,ay:.96,fs:1.00,door:[0.70,0.84],light:[[0.70,0.78,1]],big:1.05},
 as_pit_brick:{k:'b',w:335,h:275,ax:.5,ay:.96,fs:1.00,door:[0.28,0.82],light:[[0.28,0.75,1]]},
 as_store_stilt:{k:'b',w:306,h:370,ax:.5,ay:.96,fs:0.84,door:[0.67,0.63],light:[[0.67,0.58,1]]},
 as_kiln_old:{k:'b',chim:1,w:335,h:268,ax:.5,ay:.96,fs:1.00,door:[0.62,0.70],smoke:[[0.47,0.04,0.9]],light:[[0.60,0.65,1.2]]},
 as_fishrack:{k:'b',w:342,h:329,ax:.5,ay:.96,fs:0.95,door:[0.55,0.89],light:[[0.55,0.84,1]]},
 as_pigpen:{k:'b',w:358,h:236,ax:.5,ay:.96,fs:1.00,door:[0.76,0.74],light:[[0.76,0.66,1]]},
 as_altar:{k:'b',w:388,h:316,ax:.5,ay:.96,fs:1.00,door:[0.47,0.86],light:[[0.47,0.80,1]]},
 as_gate:{k:'b',w:337,h:374,ax:.5,ay:.96,fs:1.35,door:[0.52,0.83],light:[[0.52,0.78,1]]},
 as_chief:{k:'b',w:580,h:427,ax:.5,ay:.96,fs:1.00,door:[0.66,0.69],light:[[0.65,0.93,0.8]]},
 as_h_mud:{k:'b',w:347,h:302,ax:.5,ay:.96,fs:0.99,door:[0.68,0.79],light:[[0.68,0.73,1]]},
 as_h_yard:{k:'b',w:410,h:272,ax:.5,ay:.96,fs:1.00,door:[0.42,0.49],light:[[0.42,0.42,1]],big:1.2},
 as_h_storey:{k:'b',w:355,h:365,ax:.5,ay:.96,fs:0.91,door:[0.62,0.86],light:[[0.62,0.81,1]]},
 as_h_farm:{k:'b',w:372,h:329,ax:.5,ay:.96,fs:0.99,door:[0.66,0.66],light:[[0.66,0.61,1]]},
 as_h_shop:{k:'b',w:321,h:345,ax:.5,ay:.96,fs:0.90,door:[0.63,0.83],light:[[0.63,0.77,1]]},
 as_h_tower:{k:'b',w:441,h:359,ax:.5,ay:.96,fs:1.00,door:[0.43,0.58],light:[[0.43,0.53,1]],big:1.2},
 as_h_raised:{k:'b',w:337,h:365,ax:.5,ay:.96,fs:0.89,door:[0.59,0.66],light:[[0.59,0.61,1]]},
 as_h_tile:{k:'b',w:328,h:272,ax:.5,ay:.96,fs:1.00,door:[0.60,0.80],light:[[0.60,0.73,1]]},
 as_smithy:{k:'b',w:391,h:325,ax:.5,ay:.96,fs:1.00,door:[0.50,0.60],smoke:[[0.76,0.24,1]],light:[[0.73,0.50,1.3]]},
 as_kiln:{k:'b',chim:1,w:381,h:307,ax:.5,ay:.96,fs:1.00,door:[0.49,0.54],smoke:[[0.29,0.22,1]],light:[[0.45,0.51,1.3]]},
 as_silk:{k:'b',w:382,h:337,ax:.5,ay:.96,fs:0.99,door:[0.43,0.63],light:[[0.43,0.58,1]]},
 as_granary:{k:'b',w:388,h:368,ax:.5,ay:.96,fs:0.95,door:[0.55,0.81],light:[[0.55,0.76,1]]},
 as_mill:{k:'b',w:503,h:420,ax:.5,ay:.96,fs:1.00,door:[0.80,0.61],light:[[0.80,0.56,1]]},
 as_market:{k:'b',w:521,h:392,ax:.5,ay:.96,fs:1.00,door:[0.66,0.46],light:[[0.66,0.41,1]]},
 as_inn:{k:'b',w:519,h:429,ax:.5,ay:.96,fs:1.00,door:[0.58,0.60],light:[[0.58,0.56,1]]},
 as_hall:{k:'b',w:550,h:408,ax:.5,ay:.96,fs:1.00,door:[0.57,0.57],light:[[0.50,0.88,0.8]]},
 as_temple_old:{k:'b',w:535,h:362,ax:.5,ay:.96,fs:1.00,door:[0.58,0.46],light:[[0.58,0.41,1]]},
 as_que:{k:'b',w:431,h:432,ax:.5,ay:.96,fs:0.93,door:[0.36,0.77],light:[[0.36,0.73,1]]},
 as_barracks:{k:'b',w:700,h:399,ax:.5,ay:.96,fs:1.00,door:[0.80,0.43],light:[[0.59,0.31,0.8]]},
 as_armoury:{k:'b',w:663,h:422,ax:.5,ay:.96,fs:1.00,door:[0.47,0.57],light:[[0.47,0.52,1]]},
 at_noble:{k:'b',w:392,h:339,ax:.5,ay:.96,fs:1.00,door:[0.60,0.72],light:[[0.60,0.66,1]]},
 at_town:{k:'b',w:336,h:313,ax:.5,ay:.96,fs:0.96,door:[0.65,0.77],light:[[0.65,0.71,1]]},
 at_fence:{k:'b',w:369,h:314,ax:.5,ay:.96,fs:1.00,door:[0.54,0.67],light:[[0.54,0.61,1]],big:1.1},
 at_shop:{k:'b',w:350,h:304,ax:.5,ay:.96,fs:0.99,door:[0.29,0.83],light:[[0.29,0.77,1]]},
 at_veranda:{k:'b',w:406,h:334,ax:.5,ay:.96,fs:1.00,door:[0.67,0.69],light:[[0.67,0.63,1]],big:1.05},
 at_court:{k:'b',w:402,h:293,ax:.5,ay:.96,fs:1.00,door:[0.44,0.51],light:[[0.44,0.44,1]],big:1.2},
 at_storey:{k:'b',w:321,h:330,ax:.5,ay:.96,fs:0.91,door:[0.67,0.86],light:[[0.67,0.80,1]]},
 at_small:{k:'b',w:336,h:273,ax:.5,ay:.96,fs:1.00,door:[0.52,0.70],light:[[0.52,0.63,1]],big:1.1},
 at_tea:{k:'b',w:429,h:384,ax:.5,ay:.96,fs:0.98,door:[0.63,0.76],light:[[0.63,0.72,1]]},
 at_paper:{k:'b',w:549,h:345,ax:.5,ay:.96,fs:1.00,door:[0.48,0.65],light:[[0.48,0.60,1]]},
 at_smithy:{k:'b',w:456,h:332,ax:.5,ay:.96,fs:1.00,door:[0.49,0.80],smoke:[[0.70,0.21,1]],light:[[0.67,0.55,1.3]]},
 at_temple:{k:'b',w:482,h:401,ax:.5,ay:.96,fs:1.00,door:[0.61,0.70],light:[[0.61,0.65,1]]},
 at_pagoda:{k:'b',w:280,h:449,ax:.5,ay:.96,fs:0.73,door:[0.66,0.84],light:[[0.66,0.79,1]]},
 at_office:{k:'b',w:598,h:409,ax:.5,ay:.96,fs:1.00,door:[0.49,0.62],light:[[0.49,0.58,1]]},
 am_shop:{k:'b',w:329,h:363,ax:.5,ay:.96,fs:0.88,door:[0.66,0.83],light:[[0.66,0.78,1]]},
 am_moon:{k:'b',w:425,h:307,ax:.5,ay:.96,fs:1.00,door:[0.45,0.55],light:[[0.45,0.49,1]],big:1.2},
 am_samurai:{k:'b',w:452,h:322,ax:.5,ay:.96,fs:1.00,door:[0.48,0.57],light:[[0.48,0.51,1]],big:1.2},
 am_machiya:{k:'b',w:339,h:310,ax:.5,ay:.96,fs:0.97,door:[0.24,0.78],light:[[0.24,0.72,1]]},
 am_stone:{k:'b',w:364,h:324,ax:.5,ay:.96,fs:0.98,door:[0.69,0.77],light:[[0.69,0.72,1]]},
 am_garden:{k:'b',w:432,h:321,ax:.5,ay:.96,fs:1.00,door:[0.57,0.49],light:[[0.57,0.43,1]],big:1.2},
 am_storey:{k:'b',w:368,h:336,ax:.5,ay:.96,fs:0.97,door:[0.66,0.79],light:[[0.66,0.73,1]]},
 am_walled:{k:'b',w:370,h:286,ax:.5,ay:.96,fs:1.00,door:[0.56,0.71],light:[[0.56,0.64,1]],big:1.12},
 am_smithy:{k:'b',w:373,h:286,ax:.5,ay:.96,fs:1.00,door:[0.54,0.71],smoke:[[0.70,0.05,1]],light:[[0.67,0.51,1.3]]},
 am_kiln:{k:'b',chim:1,w:407,h:308,ax:.5,ay:.96,fs:1.00,door:[0.33,0.78],smoke:[[0.71,0.02,1.1]],light:[[0.33,0.72,1]]},
 am_brewery:{k:'b',chim:1,w:393,h:311,ax:.5,ay:.96,fs:1.00,door:[0.47,0.84],smoke:[[0.68,0.09,0.7]],light:[[0.47,0.78,1]]},
 am_inn:{k:'b',w:342,h:323,ax:.5,ay:.96,fs:0.95,door:[0.70,0.83],light:[[0.70,0.77,1]]},
 am_market:{k:'b',w:502,h:355,ax:.5,ay:.96,fs:1.00,door:[0.76,0.79],light:[[0.76,0.73,1]]},
 am_store:{k:'b',w:515,h:360,ax:.5,ay:.96,fs:1.00,door:[0.61,0.62],light:[[0.61,0.57,1]]},
 am_mill:{k:'b',w:478,h:348,ax:.5,ay:.96,fs:1.00,door:[0.40,0.68],light:[[0.40,0.62,1]]}});
const EAST_ART=Object.keys(CIV_SPRITES).filter(k=>/^(as|at|am)_/.test(k)&&CIV_SPRITES[k].k==='b').filter(k=>{if(window.TREE_ASSETS&&TREE_ASSETS['b_'+k])return true;delete CIV_SPRITES[k];return false});
for(const k of EAST_ART)if(!SKIN_ART.includes(k))SKIN_ART.push(k);
const East={
  off:0,
  HOMES:(()=>{const pit='as_pit_brush as_pit_frame as_pit_oval as_pit_wicker as_pit_stone as_pit_porch as_pit_fish as_pit_brick',H={
    wattle_roundhut:'as_pit_brush as_pit_wicker as_pit_frame',mud_hut:'as_pit_oval as_pit_brick as_pit_stone',earth_lodge:'as_pit_oval as_pit_stone as_pit_porch as_pit_brush',stilt_hut:'as_pit_fish as_pit_frame',
    pit_dwelling:pit,hide_longhouse:pit,log_house:pit,stilt_house:'as_pit_fish as_pit_frame as_pit_wicker',daub_house:pit,thatch_lodge:pit,round_mud_hut:pit,two_storey_hut:pit,hut_compound:pit,timber_house:pit,cottage:pit,
    shack:'as_pit_oval as_pit_wicker',turf_hut:'as_pit_oval as_pit_stone',
    ant_farmhouse:'as_h_mud as_h_farm as_h_tile as_h_raised',ant_storey:'as_h_storey as_h_shop as_h_raised',ant_court:'as_h_yard as_h_tower as_h_farm',
    thatch_house:'at_small at_fence at_town',thatch_house2:'at_fence at_small at_storey',timber_house2:'at_storey at_shop at_veranda',stone_cottage:'at_town at_court at_storey',
    town_house:'am_machiya am_walled am_storey',stone_house:'am_stone am_walled',tall_house:'am_storey am_shop am_machiya',burgher_house:'am_moon am_samurai am_stone',gable_house:'am_machiya am_storey',tudor_house:'am_storey am_machiya am_walled',
    corner_house:'am_shop am_machiya',brick_house:'am_stone am_walled',merchant_house:'am_shop',arcade_house:'am_shop',courtyard_house:'am_moon am_garden',hall_house:'am_samurai am_garden',
    mansion:'am_samurai am_garden',turret_house:'am_storey am_shop',garden_house:'am_garden am_walled',balcony_house:'am_shop am_storey',stair_house:'am_machiya am_storey'};
    for(const k in H)H[k]=H[k].split(' ').filter(s=>EAST_ART.includes(s));return H})(),
  WORK:{chief_lodge:'as_chief . . at_noble',priest_house:'as_pit_porch . as_h_tile at_veranda am_garden',farmstead:'as_pit_brush . as_h_farm at_small am_walled',
    village_hall:'as_chief . as_hall at_office',council_lodge:'as_chief . as_hall at_office',chapter_hall:'as_chief . as_temple_old at_office',clock_hall:'as_hall . . at_office',stone_guildhall:'as_inn . . am_storey',guild_house:'as_inn . . am_storey',
    manor_house:'as_hall . . at_noble',great_hall:'as_hall . . at_noble',fortified_manor:'as_armoury',keep_square:'as_que',castle_walled:'as_que',castle_royal:'as_que',treasury:'as_granary . . . am_store',bank_house:'am_store',
    temple_court:'as_temple_old . . at_temple',parish_church:'as_temple_old . . at_temple',chapel:'as_temple_old . . at_pagoda',shrine:'as_temple_old',bell_tower:'at_pagoda',clock_tower:'at_pagoda',
    library:'at_paper',printing_house:'at_paper',university:'at_office',school_house:'at_office',theatre:'at_tea',observatory:'at_pagoda',infirmary:'at_veranda',hospital:'at_veranda',gaol:'as_armoury',
    kiln_house:'as_kiln_old . as_kiln . am_kiln',smithy:'as_smithy . . at_smithy am_smithy',tannery:'as_silk',wash_house:'as_silk',carpentry:'as_h_shop . . at_small am_machiya',workshop_hut:'as_pit_frame . as_h_shop at_paper',bakery:'at_tea . . . am_brewery',cooperage:'am_brewery',
    watermill:'as_mill . . . am_mill',mill_house:'as_granary',granary:'as_store_stilt . as_granary',wicker_granary:'as_store_stilt . as_granary',raised_granary:'as_granary . . . am_store',timber_warehouse:'as_granary . . . am_store',army_granary:'as_granary',
    smokehouse:'as_fishrack',animal_pen:'as_pigpen',coop:'as_pigpen',barn_corral:'as_pigpen',stable_stone:'as_pigpen',
    bazaar:'as_market . . . am_market',trading_post:'as_market . . . am_market',inn:'as_inn . . . am_inn',inn_court:'as_inn . . . am_inn',alehouse:'as_inn . . at_tea am_brewery',
    soldiers_hall:'as_barracks',stone_barracks:'as_barracks',arsenal:'as_armoury',armory_yard:'as_armoury',watchtower_prim:'. . as_que',
    standing_stones:'as_altar',stone_circle_bones:'as_altar',totem_circle:'as_altar',dolmen_offering:'as_altar',sacred_totem_shrine:'as_altar',rope_obelisk:'as_gate',totem_faces:'as_gate',totem_faces_tall:'as_gate',mask_pole:'as_gate'},
  OURS:/^(as|at|am)_/,
  drawn(){return EAST_ART.length>50},
  /* does a village here belong to the east? its own place, or one of the east near by */
  NEAR:.1,
  side(t){const c=t.camp;if(!c)return 0;const e=(a)=>Tongue.side(a.x,a.y)>=Tongue.mid();if(e(c))return 1;const R=W.N*this.NEAR;for(const o of Folk.tribes.values())if(o!==t&&!o.gone&&o.camp&&e(o.camp)&&Math.hypot(o.camp.x-c.x,o.camp.y-c.y)<R&&!Skins.desert(o))return 1;return 0},
  /* settled, or settled anew: where does it belong? a young village at the border may still follow a neighbour that came after it */
  place(t){const c=t.camp;if(!c)return;const q=t.archAt;if(q&&t.arch!==undefined&&Math.hypot(q[0]-c.x,q[1]-c.y)<4&&(t.arch||t.members.size>30))return;t.arch=this.side(t);t.archAt=[+c.x.toFixed(1),+c.y.toFixed(1)]},
  is(t){if(this.off||!t||!t.camp||!this.drawn())return false;if(!t.archAt||Math.abs(t.archAt[0]-t.camp.x)+Math.abs(t.archAt[1]-t.camp.y)>4)this.place(t);return t.arch===1&&!Skins.desert(t)},
  /* is there room for a yard with its wall? (the wider pictures) */
  room(b,s,M){const z=(CIV_SPRITES[s]||{}).big||1;if(z<1.15)return true;const d=Settle.def(b),w=d.foot*z;return!M.some(o=>o!==b&&!o.gone&&o.kind!=='field'&&Math.hypot(o.x-b.x,(o.y-b.y)*1.15)<(w+Settle.wide(o))*.46)},
  home(b,t){const L=this.HOMES[b.kind],M=Settle.of(t),c={},near=new Set();for(const o of M)if(o!==b&&o.skin&&this.HOMES[o.kind]){c[o.skin]=(c[o.skin]||0)+1;if(Math.hypot(o.x-b.x,o.y-b.y)<6.5)near.add(o.skin)}
    const n=L.length,h=(b.id*5+(t.id||0)*3)%n,v=k=>(c[k]||0)+(near.has(k)?1.5:0);return L.filter(s=>this.room(b,s,M)).map(s=>[s,v(s),(L.indexOf(s)+h)%n]).sort((p,q)=>p[1]-q[1]||p[2]-q[2])[0]?.[0]||L[L.length-1]},
  work(k,t){const L=this.W||(this.W=Object.fromEntries(Object.entries(this.WORK).map(([k,v])=>{const a=v.split(' '),o=[];for(let i=0;i<5;i++)o.push(a[i]&&a[i]!=='.'?a[i]:i?o[i-1]:'');return[k,o]})));const a=L[k];if(!a)return'';const s=Antiquity.stage(t);return a[s===2.5?2:s<2?0:s<3?1:s<4?3:4]},
  skin(b,t,was){if(this.HOMES[b.kind]&&this.HOMES[b.kind].length)return b.skin&&this.HOMES[b.kind].includes(b.skin)?b.skin:this.home(b,t);const s=this.work(b.kind,t);return s&&CIV_SPRITES[s]?s:was},
  /* workshops and halls follow their age: one in a while, not all in one night (all: a world that is opened) */
  right(t,all){if(!this.is(t))return 0;let n=0;for(const b of Settle.of(t)){if(b.gone||b.item||b.abandoned||!SHELTER[b.kind]||SHELTER[b.kind].natural||b.kind==='noble_house')continue;const h=this.HOMES[b.kind],w=!h&&this.work(b.kind,t);if(h?!h.length||this.OURS.test(b.skin||'')||!all&&!b.done:!w||w===b.skin||!b.done&&!all)continue;
      const s=this.skin(b,t,b.skin);if(s&&s!==b.skin&&CIV_SPRITES[s]){b.skin=s;n++;if(!all)return 1}}return n},
  D:-1e9,
  tick(){for(const t of Folk.tribes.values())if(!t.gone&&!t.moving&&t.camp)this.place(t);for(const t of Folk.tribes.values())if(!t.gone&&!t.moving&&this.is(t)&&Math.random()<1/18)this.right(t,0)},
};
Antiquity.homes=t=>East.is(t);
{const P=Skins.pick;Skins.pick=function(b){const r=P.apply(this,arguments),t=b&&Folk.tribes.get(b.tribe);return t&&East.is(t)?East.skin(b,t,r):t&&/^ant_/.test(b.kind)&&Skins.desert(t)?P.call(this,Object.assign({},b,{kind:'cottage'})):r};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);East.D=W.time;try{if(East.drawn()&&!East.off)for(const t of Folk.tribes.values())if(!t.gone&&t.camp){East.place(t);East.right(t,1)}}catch(e){console.error('the east: '+(e.stack||e))}return r}}
DV.on('worldReset',()=>{East.D=-1e9});
DV.on('simStep',()=>{if(!W||!Folk.tribes||W.time-East.D<DAY&&W.time>=East.D)return;East.D=W.time;try{East.tick()}catch(e){console.error('the east: '+(e.stack||e))}});
