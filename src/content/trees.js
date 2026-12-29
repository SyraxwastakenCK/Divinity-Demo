/* ---- src/content/trees.js ---- */
/* Tree registry. One line per tree. Add a PNG to assets/trees/ and an entry here, or run: python3 tools/treetool.py add ...
   h      tree height in world cells (the sprite is scaled to this)
   ax,ay  trunk base inside the PNG, 0..1 (the ground contact point)
   zones  placement weight per vegetation zone: grass savanna forest ancient spring autumn cold frost (see src/world/zones.js)
   tint   leaf | conifer | warm | soft | none  (which colour variants are generated)
   fall / spring  id of the tree this one turns into during autumn / spring
   sway   wind movement multiplier (default 1) */
DV.addTrees([
 {id:'oak',name:'Oak',src:'assets/trees/oak.png',h:2.1,ax:0.501,ay:0.971,tint:'leaf',zones:{grass:6,forest:3,spring:0.6,autumn:0.5},fall:'maple_autumn',spring:'blossom'},
 {id:'oak_great',name:'Great oak',src:'assets/trees/oak_great.png',h:2.9,ax:0.51,ay:0.97,tint:'leaf',zones:{forest:5,spring:1.2,autumn:1,grass:0.4},fall:'maple_autumn',spring:'blossom'},
 {id:'spruce',name:'Spruce',src:'assets/trees/spruce.png',h:2.9,ax:0.511,ay:0.97,tint:'conifer',zones:{cold:4,frost:2},sway:0.55},
 {id:'fir',name:'Fir',src:'assets/trees/fir.png',h:2.5,ax:0.505,ay:0.973,tint:'conifer',zones:{cold:4,frost:2},sway:0.55},
 {id:'maple_autumn',name:'Autumn maple',src:'assets/trees/maple_autumn.png',h:2.1,ax:0.51,ay:0.973,tint:'warm',zones:{autumn:6}},
 {id:'blossom',name:'Blossom tree',src:'assets/trees/blossom.png',h:2.1,ax:0.521,ay:0.969,tint:'soft',zones:{spring:6}},
 {id:'oak_ancient',name:'Ancient oak',src:'assets/trees/oak_ancient.png',h:4.6,ax:0.49,ay:0.973,tint:'leaf',zones:{ancient:6,forest:0.15},sway:0.5},
 {id:'acacia',name:'Acacia',src:'assets/trees/acacia.png',h:2.2,ax:0.528,ay:0.971,tint:'leaf',zones:{savanna:6}},
 {id:'pine_snow',name:'Snow pine',src:'assets/trees/pine_snow.png',h:2.6,ax:0.496,ay:0.973,tint:'none',zones:{frost:6,cold:0.6},sway:0.55},
]);

;
