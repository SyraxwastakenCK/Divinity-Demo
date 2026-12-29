'use strict';
/* ===== Phase 6.4: what a siege is made of (data only; the behaviour is in src/sim/siege.js) =====
   SIEGE_ENGINES  what besiegers build before a town. The age, the crew and the stuff of the rams, towers, catapults and trebuchets
                  are those described with the units (content/military_units.js). tech: all of it must be known; work: days of one
                  man's work; way: how it opens the town (gate, over, throw; cover: it keeps the defenders down); hp: what it can take; spd: how it is moved;
                  thr: {range, every (seconds between shots), dmg (to a stretch of wall), hit}; ease: how much of the worth of a wall is
                  left to the defenders when it is used (1 = all of it).
   SIEGE_WAYS     the ways into a town, and what is left of the wall's worth on each.
   FORT_WORKS     what a finished wall can still be given in a time of danger (fort.js improve): the gate is where it is built in.
   Adding an engine: one line here, its picture in src/render/siege_art.js. */
const SIEGE_ENGINES={
  ladder:{name:'Scaling ladders',one:'a set of ladders',era:2,tech:[],crew:3,make:{wood:5},work:1,way:'over',hp:.6,spd:1,up:3,climb:2.6,open:.3,ease:.86},
  ram:{tech:['wheel'],one:'a battering ram',work:3.2,way:'gate',hp:1.4,spd:.66,every:1.7,dmg:.15,cover:.45,ease:.5},
  catapult:{tech:['carpentry','ironworking'],one:'a catapult',work:5,way:'throw',hp:1,thr:{range:7,every:3.2,dmg:.24,hit:.6},ease:.32},
  tower:{tech:['carpentry','wheel'],one:'a siege tower',work:9,way:'over',hp:1.8,spd:.46,up:2,climb:1.3,open:.13,cover:.35,ease:.5},
  /* a great crossbow on wheels: it does nothing to a wall, but nobody stands up on it unpunished. bolt: {range, every, hit, dmg}; ease: by how much
     the worth of the wall falls while it shoots */
  ballista:{tech:['carpentry','ironworking'],one:'a ballista',work:3.4,way:'cover',hp:.8,bolt:{range:9,every:4.2,hit:.42,dmg:.75},ease:.87},
  trebuchet:{tech:['carpentry','engineering'],one:'a trebuchet',work:8.5,way:'throw',hp:1.2,thr:{range:9,every:5.2,dmg:.56,hit:.66},ease:.32},
};
for(const k in SIEGE_ENGINES){const U=UNITS[k];if(U&&U.cls==='siege'){const E=SIEGE_ENGINES[k];E.name=U.name;E.era=U.era;E.crew=U.crew;E.make=U.make;delete U.later;U.engine=1}}
const SIEGE_WAYS={
  hand:{name:'axes and beams at the gate',f:1},ladder:{name:'ladders against the wall',f:.86},ram:{name:'a ram at the gate',f:.5},tower:{name:'a siege tower at the wall',f:.5},
  breach:{name:'the breach in the wall',f:.32},open:{name:'the broken gate',f:.38},
};
const SIEGE_FALLS={
  storm:{name:'taken over the wall',say:'The $A climbed the wall of $T'},breach:{name:'stormed through the breach',say:'The $A stormed through the breach into $T'},
  gate:{name:'taken through the broken gate',say:'The $A broke through the gate of $T'},open:{name:'taken in the open',say:'The $A took $T'},
  hunger:{name:'starved out',say:'Hunger gave $T to the $A',mild:1},terms:{name:'given up on terms',say:'$T opened its gate to the $A on terms',mild:1},
  treason:{name:'betrayed',say:'Someone inside opened a postern of $T to the $A by night',mild:0},
};
const FORT_WORKS={
  iron:{name:'an iron-bound gate',era:2,tech:'ironworking',make:{metal:3,wood:4},done:'The gate of $ was bound with iron.'},
  pitch:{name:'pots of pitch over the gate',era:2,make:{pots:3,wood:5},done:'Pots of pitch and heaps of stones were laid ready over the gate of $.'},
  hoard:{name:'wooden galleries on the wall',era:3,tech:'carpentry',make:{wood:14},done:'Wooden galleries were hung along the wall of $, for those who shoot and throw from it.'},
};
