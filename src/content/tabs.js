/* ---- src/content/tabs.js ---- */
'use strict';
/* Toolbar categories, in display order. A tab with `sealed` shows that message instead of controls (systems that don't exist yet).
   kind:'creation' = world generator panel, kind:'laws' = World Laws panel, otherwise the tab lists its tools. */
DV.addTab({id:'Creation',kind:'creation'});
DV.addTab({id:'Terrain'});
DV.addTab({id:'Nature'});
DV.addTab({id:'Life',sealed:'Creatures and ecosystems awaken in Phase 2. This tab is sealed for now.'});
DV.addTab({id:'Civilizations',sealed:'Peoples, villages and kingdoms arrive in a later phase. Sealed for now.'});
DV.addTab({id:'Divine Powers',sealed:'Miracles and disasters are not unlocked yet. Sealed for now.'});
DV.addTab({id:'World Laws',kind:'laws'});

;
