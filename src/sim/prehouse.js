/* ---- src/sim/prehouse.js ---- */
'use strict';
/* ===== The houses of the first ages =====
   Twenty-eight tents, huts and yards of the Stone Ages, drawn by the player of this world (four sheets, cut by tools/prehouse/cut.py into
   dist/assets_28.js): hide tents over poles, domes held by mammoth bones, brushwood, birch bark, clay and thatch, stilts, stacked stone,
   mats, reed, and the first yards with a fence. pr_ are the houses of grass, woods and snow, pd_ those of dry and hot land.
   A house keeps its kind (what it is made of and how many sleep in it); this only gives the kind more than one face. The picture each kind
   had before stays among them. The house least seen in the place is taken, and never the neighbour's. From the Early Medieval age on nobody
   builds like this any more, and what still stands is pulled down over the years (renewal.js). */
Object.assign(CIV_SPRITES,{
pr_ridge:{k:'b',w:419,h:283,ax:.5,ay:.96,fs:1.00,door:[0.5,0.74],light:[[0.5,0.65,1]],big:1.1},
 pr_tusk:{k:'b',w:426,h:286,ax:.5,ay:.96,fs:1.00,door:[0.64,0.8],light:[[0.64,0.71,1]],big:1.08},
 pr_pole:{k:'b',w:394,h:324,ax:.5,ay:.96,fs:1.00,door:[0.62,0.78],light:[[0.62,0.69,1]]},
 pr_cone:{k:'b',w:273,h:281,ax:.5,ay:.96,fs:0.81,door:[0.66,0.84],light:[[0.66,0.75,1]]},
 pr_rib:{k:'b',w:327,h:250,ax:.5,ay:.96,fs:1.00,door:[0.64,0.8],light:[[0.64,0.71,1]]},
 pr_hide:{k:'b',w:328,h:246,ax:.5,ay:.96,fs:1.00,door:[0.2,0.86],light:[[0.2,0.77,1]]},
 pr_bough:{k:'b',w:300,h:213,ax:.5,ay:.96,fs:1.00,door:[0.71,0.8],light:[[0.71,0.71,1]]},
 pr_birch:{k:'b',w:305,h:232,ax:.5,ay:.96,fs:1.00,door:[0.64,0.8],light:[[0.64,0.71,1]]},
 pr_clay:{k:'b',w:283,h:275,ax:.5,ay:.96,fs:0.86,door:[0.69,0.88],light:[[0.69,0.79,1]]},
 pr_stilt:{k:'b',w:273,h:278,ax:.5,ay:.96,fs:0.82,door:[0.76,0.92],light:[[0.76,0.83,1]]},
 pr_mammoth:{k:'b',w:344,h:218,ax:.5,ay:.96,fs:1.00,door:[0.62,0.78],light:[[0.62,0.69,1]],big:1.08},
 pr_awning:{k:'b',w:331,h:247,ax:.5,ay:.96,fs:1.00,door:[0.64,0.78],light:[[0.64,0.69,1]]},
 pr_moss:{k:'b',w:288,h:229,ax:.5,ay:.96,fs:1.00,door:[0.72,0.84],light:[[0.72,0.75,1]]},
 pd_cone:{k:'b',w:273,h:312,ax:.5,ay:.96,fs:0.80,door:[0.72,0.86],light:[[0.72,0.77,1]]},
 pd_stonedome:{k:'b',w:290,h:223,ax:.5,ay:.96,fs:1.00,door:[0.73,0.86],light:[[0.73,0.77,1]]},
 pd_mat:{k:'b',w:357,h:270,ax:.5,ay:.96,fs:1.00,door:[0.55,0.78],light:[[0.55,0.69,1]]},
 pd_wicker:{k:'b',w:323,h:246,ax:.5,ay:.96,fs:1.00,door:[0.77,0.78],light:[[0.77,0.69,1]]},
 pd_stone:{k:'b',w:306,h:240,ax:.5,ay:.96,fs:1.00,door:[0.75,0.8],light:[[0.75,0.71,1]]},
 pd_reed:{k:'b',w:293,h:312,ax:.5,ay:.96,fs:0.80,door:[0.7,0.84],light:[[0.7,0.75,1]]},
 pd_stilt:{k:'b',w:313,h:314,ax:.5,ay:.96,fs:0.83,door:[0.74,0.93],light:[[0.74,0.84,1]]},
 pd_skull:{k:'b',w:325,h:241,ax:.5,ay:.96,fs:1.00,door:[0.74,0.8],light:[[0.74,0.71,1]]},
 pd_hide:{k:'b',w:383,h:253,ax:.5,ay:.96,fs:1.00,door:[0.7,0.78],light:[[0.7,0.69,1]]},
 pd_grass:{k:'b',w:313,h:265,ax:.5,ay:.96,fs:0.98,door:[0.72,0.82],light:[[0.72,0.73,1]]},
 pr_mound:{k:'b',w:527,h:325,ax:.5,ay:.96,fs:1.00,door:[0.43,0.84],light:[[0.43,0.75,1]],big:1.12},
 pr_fence:{k:'b',w:493,h:355,ax:.5,ay:.96,fs:1.00,door:[0.53,0.7],light:[[0.53,0.61,1]],big:1.25},
 pr_earth:{k:'b',w:446,h:317,ax:.5,ay:.96,fs:1.00,door:[0.41,0.87],light:[[0.41,0.78,1]],big:1.08},
 pd_yard:{k:'b',w:433,h:314,ax:.5,ay:.96,fs:1.00,door:[0.56,0.66],light:[[0.56,0.57,1]],big:1.2},
 pr_corner:{k:'b',w:441,h:317,ax:.5,ay:.96,fs:1.00,door:[0.59,0.7],light:[[0.59,0.61,1]],big:1.2}});
/* the faces of a kind: [grass, woods and snow | dry and hot land] */
const PRE_POOL={
  hide_tent:['pr_ridge pr_hide pr_pole pr_cone pr_awning','pd_cone pd_hide pd_mat'],
  hide_yurt:['pr_rib pr_cone pr_pole pr_tusk','pd_cone pd_hide pd_mat'],
  earth_lodge:['pr_tusk pr_mammoth pr_rib pr_moss pr_bough','pd_stonedome pd_skull'],
  wattle_roundhut:['pr_bough pr_moss pr_birch pr_clay pr_rib','pd_wicker pd_grass pd_reed'],
  mud_hut:['pr_clay pr_moss','pd_stonedome pd_stone pd_skull pd_reed pd_grass pd_wicker'],
  stilt_hut:['pr_stilt','pd_stilt'],stilt_house:['pr_stilt','pd_stilt'],
  pit_dwelling:['pr_moss pr_birch pr_tusk pr_mammoth pr_bough','pd_skull pd_stonedome'],
  hide_longhouse:['pr_ridge pr_hide pr_awning','pd_hide pd_mat'],
  log_house:['pr_birch pr_corner','pd_stone'],
  daub_house:['pr_clay pr_fence pr_corner','pd_reed pd_grass pd_yard'],
  thatch_lodge:['pr_fence pr_corner pr_clay','pd_grass pd_reed'],
  round_mud_hut:['pr_clay pr_fence','pd_stonedome pd_reed pd_yard pd_wicker'],
  two_storey_hut:['pr_mound pr_earth','pd_yard pd_stone'],
  hut_compound:['pr_mound pr_earth pr_fence','pd_yard'],
  timber_house:['pr_corner pr_birch','pd_stone pd_yard'],
  cottage:['pr_corner pr_clay','pd_yard pd_grass']};
for(const k in PRE_POOL)PRE_POOL[k]=PRE_POOL[k].map(s=>s.split(' ').filter(q=>window.TREE_ASSETS&&TREE_ASSETS['b_'+q]));
for(const k in CIV_SPRITES)if(/^p[rd]_/.test(k)&&CIV_SPRITES[k].k==='b'){if(!(window.TREE_ASSETS&&TREE_ASSETS['b_'+k]))delete CIV_SPRITES[k];else if(!SKIN_ART.includes(k))SKIN_ART.push(k)}
DesertTown.OURS=new RegExp(DesertTown.OURS.source.replace('dh_|','dh_|pd_|'));
const Pre={
  YARD:/^(pr_fence|pr_corner|pr_mound|pd_yard)$/,
  /* a dry land, though no desert: the houses of the savanna are those of the desert's edge */
  dry(t){const i=Eco.idx(t.camp),h=HAB[Env.hk[i]];return h==='savanna'||h==='desert'||Env.temp(i,true)>.74},
  pick(b,t,was,tight){const P=PRE_POOL[b.kind];if(!P||!t||!t.camp||(t.era||1)>2)return was;const des=Skins.desert(t),dr=des||this.dry(t);let L=P[dr?1:0];if(tight)L=L.filter(k=>!this.YARD.test(k));if(!L.length)return was;
    L=L.slice();if(!des||was)L.push(was||'');   /* the picture it always had */
    const c={},near=new Set(),own=b.kind;for(const o of Settle.of(t))if(o!==b&&SHELTER[o.kind]&&SHELTER[o.kind].cat==='shelter'){const s=o.skin||o.kind;c[s]=(c[s]||0)+1;if(Math.hypot(o.x-b.x,o.y-b.y)<6.5)near.add(s)}
    const n=L.length,h=(b.id*5+(t.id||0)*3)%n,v=k=>{const q=k||own;return(c[q]||0)+(near.has(q)?1.5:0)};return L.map((k,i)=>[k,v(k),(i+h)%n]).sort((p,q)=>p[1]-q[1]||p[2]-q[2])[0][0]||null},
  /* a world saved before these houses came: the homes of its first peoples get their faces once (no yards: the ground is taken) */
  dress(){let n=0;for(const t of Folk.tribes.values())if(!t.pre&&(t.pre=1)&&(t.era||1)<=2&&t.camp)for(const b of Settle.of(t))if(PRE_POOL[b.kind]&&!b.gone){const s=this.pick(b,t,b.skin||null,1);if(s&&s!==b.skin){b.skin=s;n++}}return n},
};
{const P=Skins.pick;Skins.pick=function(b){const r=P.apply(this,arguments);return PRE_POOL[b.kind]?Pre.pick(b,Folk.tribes.get(b.tribe),r):r};
 const A=Settle.add;Settle.add=function(o){const t=o&&o.tribe&&Folk.tribes.get(o.tribe);if(t)t.pre=1;return A.apply(this,arguments)};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);try{Pre.dress()}catch(e){console.error('first houses: '+(e.stack||e))}return r}}
