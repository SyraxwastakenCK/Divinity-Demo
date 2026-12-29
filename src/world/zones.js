/* ---- src/world/zones.js ---- */
'use strict';
/* ===== Vegetation zones =====
   classifyCell() decides, for one land cell, which zone it belongs to and how densely trees grow there (0..1).
   Tree types claim zones by name in src/content/trees.js (zones:{forest:5, ...}), so to add a new kind of woodland:
     1. return a new zone name from classifyCell() when your climate/noise condition is met
     2. give trees weights for that name
     3. (optional) give it a display name in ZONE_LABEL
   Climate used here is the *baseline* (no seasonal swing), so forests do not flicker with the seasons. */
const ZONE_LABEL={dead:'Dying woodland',oasis:'Oasis palm grove',palmcoast:'Palm coast',grass:'Meadow',savanna:'Savanna',forest:'Woodland',ancient:'Ancient forest',spring:'Blossom grove',autumn:'Autumn forest',cold:'Boreal forest',frost:'Frozen woods'};

/* F = share of woodland in the surrounding 5x5 cells (0..1); makes forest edges thin out and grass near forest grow groves. */
function classifyBase(i,x,y,F){
  const{H,T,M,sea,mtn}=W,b0=bioAt(i,0),b=BIO_BASE[b0];   /* steppe, savanna, taiga and polar ice: see planet.js */
  if(b<2||b===7||b===8)return null;                       // water, beach, volcanic waste, snowcap: no trees
  const t=T[i],m=M[i],h=H[i],hn=(h-sea)/(mtn-sea),nz=Veg.nz,
    grove=sm(cl((nz.g(x/6,y/6,3)-.5)/.2)),                // clumps: 0 outside groves, 1 inside
    glade=sm(cl((nz.c(x/9,y/9,3)-.64)/.12)),              // clearings inside woods
    dv=cl(.4+1.2*nz.d(x/16,y/16,3),.55,1.1),                     // sparse woods <-> dense woods
    ef=1-.85*sm(cl((hn-.55)/.45));                        // thin out toward the tree line
  /* an oasis: nothing grows on the pool and its painted shore (the oasis picture), date palms crowd the ring round it */
  const oz=oasisNear(x+.5,y+.5);if(oz){if(oz.d<oz.o.rs+1)return null;if(oz.d<oz.o.rg)return['oasis',.05+.32*sm(1-(oz.d-oz.o.rs-1)/(oz.o.rg-oz.o.rs-1))*(.5+grove)]}
  if(b===6){ if((h-mtn)/(1-mtn)>.2||t<.12)return null; return['cold',.05+.2*grove] }   // only the lowest mountain slopes
  if(b===5)return[t<.16?'frost':'cold',(.05+.2*grove)*(.4+t)];                             // tundra
  if((b===2||b===4)&&t>.74&&W.H[i]<sea+.05){let c=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const a=x+dx,q=y+dy;if(a>=0&&q>=0&&a<W.N&&q<W.N&&bioAt(q*W.N+a,0)===1)c++}
    if(c)return['palmcoast',.02+.12*grove]}                                                    // hot coasts: palms behind the beach
  if(b===4)return m>.18?['savanna',.02+.05*grove]:null;                                    // desert fringe: lone acacias
  let zone;
  if(b0===9)return[t<.4?'cold':grove>.5&&t>.6?'savanna':'grass',.004+.05*grove*grove*(m>.36?1.6:.6)+.25*F*F];      /* the steppe: grass to the horizon, a copse where the ground is damp */
  if(t<.4||b0===12)zone=t<.22?'frost':'cold';
  else if(b0===10||b===2&&m<.45&&t>.62)zone='savanna';
  else if(b===3&&m>.55&&nz.a(x/34,y/34,3)>.62)zone='ancient';
  else if(t<.72&&nz.s1(x/28,y/28,3)>.61)zone='autumn';
  else if(nz.s2(x/28,y/28,3)>.62)zone='spring';
  else zone=b===3?'forest':'grass';
  let d;
  if(zone==='savanna')d=.04+.1*grove;
  else if(b===3)d=(zone==='ancient'?.55:.8)*dv*(1-.92*glade)*(.35+.65*F);
  else d=((.015+.6*grove)*dv+.3*F)*(zone==='frost'||zone==='cold'?.8:1);                 // grass: groves + fringe around woods
  return[zone,cl(d*ef)];
}

/* the oasis whose ground (pool, levelled shore, palm ring) a point lies on: {o, d} or null (W.oases from the generator) */
function oasisNear(px,py){const L=W.oases;if(!L||!L.length)return null;let best=null;
  for(const o of L){const d=Math.hypot(px-o.x,py-o.y);if(d<o.rg&&(!best||d<best.d))best={o,d}}return best}

/* The desert's edge: life does not start at a line. Within DEAD_R cells of the desert the woods and groves thin out and
   more and more of their trees are dead (bleached, broken, fallen), so the land greens gradually away from the sand.
   Veg.DD = walking distance (cells) to the nearest desert cell, worked out by Veg.desertDist(). */
const DEAD_R=18;
function classifyCell(i,x,y,F){
  const r=classifyBase(i,x,y,F);if(!r||r[0]==='oasis'||r[0]==='palmcoast')return r;
  const dd=Veg.DD?Veg.DD[i]:255;if(dd>=DEAD_R)return r;
  const v=dd/DEAD_R,pd=1-sm(cl(v*1.15));                                    /* share of dead trees: all at the sand, none far off */
  if(Veg.rnd(x,y,555)<pd)return['dead',r[1]*(.3+.5*v)+.012];
  return[r[0],r[1]*(.35+.65*sm(v))];                                        /* the living trees are fewer near the desert */
}

;
