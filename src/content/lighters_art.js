/* ---- src/content/lighters_art.js ---- */
/* Written with tools/shipart/lighter.py: the transport ship that goes between the shore and the big ships. */
Object.assign(CIV_SPRITES,{sh_lighter:{k:'b',w:460,h:270,ax:.5,ay:1}});
Object.assign(SEA_ART,{sh_lighter:{u:1.0574,c:[.4838,.975],wl:[[.0609,.952],[.144,.938],[.2606,.963],[.4888,.982],[.7424,.973],[.8692,.908]],lamp:[[.0801,.5756,.6],[.1805,.4633,.6],[.2606,.7398,.5]]}});

/* without assets_13.js the game still runs: the old skiff is rowed instead */
if(!(window.TREE_ASSETS&&TREE_ASSETS.b_sh_lighter)){delete CIV_SPRITES.sh_lighter;delete SEA_ART.sh_lighter}
;
