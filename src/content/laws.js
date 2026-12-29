/* ---- src/content/laws.js ---- */
'use strict';
/* World laws. type:'toggle' (value 1/0) or type:'range' (slider; the stored law value is slider*scale).
   Simulation code reads them as laws.<id>. onChange(v) runs when the player changes one. */
DV.addLaw({id:'clouds',label:'Clouds',type:'toggle',value:1});
DV.addLaw({id:'ambient',label:'Ambient life',type:'toggle',value:1});   // birds, butterflies, falling leaves, fish, fireflies (src/render/ambient.js)
DV.addLaw({id:'dn',label:'Day and night',type:'toggle',value:1});
DV.addLaw({id:'seas',label:'Seasons',type:'toggle',value:1,onChange(v){if(!v&&W.so){W.so=0;refresh()}}});
DV.addLaw({id:'eco',label:'Living ecosystems',type:'toggle',value:1});
DV.addLaw({id:'weather',label:'Weather',type:'toggle',value:1});
DV.addLaw({id:'events',label:'World events',type:'toggle',value:1});   // droughts, floods, quakes, eclipses... arising from the world itself (src/sim/events.js)
DV.addLaw({id:'later',label:'Ages after the Middle Ages',type:'toggle',value:0});   /* off: history ends with the Medieval age (Phase 8); worlds that have already gone further keep their ages (sim/society.js) */
DV.addLaw({id:'off',label:'Sea level',type:'range',min:-10,max:10,value:0,scale:.01,onChange(v){W.sea=W.sea0+v;refresh();DV.emit('terrainChanged',0,0,W.N-1,W.N-1)}});

;
