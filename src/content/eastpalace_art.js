/* ---- src/content/eastpalace_art.js ---- */
/* Written by tools/eastpalace/cut.py from the three sheets of the player of this world: two palaces and five houses of nobles of the east (dist/assets_36.js).
   door: the gate, yard: the ground before it, light: lamps and fires at night [x, y, how big], all in parts of the picture (Nobles.yard, Settle.door, buildings.js). */
Object.assign(CIV_SPRITES,{palace_han:{k:'b',w:940,h:760,ax:.5,ay:.965,door:[0.233,0.798],yard:[0.151,0.927],light:[[0.310,0.218,0.7],[0.667,0.209,0.7],[0.272,0.338,0.7],[0.706,0.331,0.7],[0.485,0.319,0.8],[0.751,0.458,0.6],[0.793,0.483,0.6],[0.847,0.482,0.6]]},
 palace_han_great:{k:'b',w:1200,h:933,ax:.5,ay:.965,door:[0.246,0.816],yard:[0.101,0.938],light:[[0.186,0.744,0.9],[0.289,0.798,0.9],[0.712,0.787,0.9],[0.764,0.809,0.7],[0.802,0.733,0.9],[0.830,0.760,0.7],[0.389,0.136,0.6],[0.609,0.136,0.6],[0.370,0.197,0.6],[0.629,0.197,0.6],[0.499,0.192,0.6]]},
 manor_a:{k:'b',w:660,h:524,ax:.5,ay:.965,door:[0.774,0.811],yard:[0.839,0.949],light:[[0.624,0.852,0.9],[0.897,0.687,0.9]],big:1.16},
 manor_b:{k:'b',w:660,h:471,ax:.5,ay:.965,door:[0.744,0.773],yard:[0.827,0.872],light:[[0.744,0.740,0.7]],big:1.16},
 manor_c:{k:'b',w:660,h:537,ax:.5,ay:.965,door:[0.751,0.793],yard:[0.830,0.925],light:[[0.754,0.763,0.7]],big:1.16},
 manor_d:{k:'b',w:700,h:519,ax:.5,ay:.965,door:[0.742,0.759],yard:[0.822,0.881],light:[[0.742,0.710,0.7]],big:1.16},
 manor_e:{k:'b',w:690,h:532,ax:.5,ay:.965,door:[0.752,0.777],yard:[0.844,0.872],light:[[0.752,0.738,0.7],[0.266,0.748,0.7]],big:1.16}});
for(const k of['palace_han','palace_han_great','manor_a','manor_b','manor_c','manor_d','manor_e'])if(!(window.TREE_ASSETS&&TREE_ASSETS['b_'+k]))delete CIV_SPRITES[k];
const MANORS=['manor_a','manor_b','manor_c','manor_d','manor_e'].filter(k=>CIV_SPRITES[k]);
;
