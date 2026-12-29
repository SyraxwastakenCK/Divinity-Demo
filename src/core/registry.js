/* ---- src/core/registry.js ---- */
'use strict';
/* ===== DV: the registry every content file plugs into =====
   You never edit the engine to add content. Files listed in src/manifest.js call these functions:
     DV.addTrees([...])        a tree type (see src/content/trees.js)
     DV.addProps([...])        an environment object: plant, rock, ore, pond... (see src/content/props.js)
     DV.addSpecies({...})      an animal species (see src/content/animals.js)
     DV.addTab({...})          a toolbar category
     DV.addTool(tabId,{...})   a brush/click tool inside a tab
     DV.addLaw({...})          a toggle or slider in World Laws
     DV.on(event,fn)           run code on 'frame' (dt), 'tick' (fixed step), 'terrainChanged' (x0,y0,x1,y1), 'worldBuilt' (W)
   docs/EXPANDING.md has a worked example of each. */
const laws={};   // current value of every law, by id (read this from simulation code: laws.clouds, laws.seas, ...)
const DV={
  trees:[],tabs:[],laws:[],hooks:{},
  INSPECT_HINT:'Drag to pan, pinch or scroll to zoom, tap a tile to inspect it.',
  addTrees(list){for(const d of list){if(this.trees.some(t=>t.id===d.id))throw new Error('Duplicate tree id: '+d.id);this.trees.push(d)}},
  addProps(list){for(const d of list){d.prop=1;d.tint=d.tint||'none';d.name=d.name||d.id.replace(/\d+$/,'').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());this.addTrees([d])}},
  species:{},
  addSpecies(def){if(this.species[def.id])throw new Error('Duplicate species id: '+def.id);this.species[def.id]=def;return def},
  addTab(tab){tab.tools=tab.tools||[];this.tabs.push(tab);return tab},
  addTool(tabId,tool){const t=this.tabs.find(t=>t.id===tabId);if(!t)throw new Error('addTool: unknown tab "'+tabId+'"');t.tools.push(tool);return tool},
  addLaw(law){this.laws.push(law);laws[law.id]=law.type==='range'?law.value*(law.scale||1):law.value;return law},
  on(ev,fn){(this.hooks[ev]||(this.hooks[ev]=[])).push(fn)},
  emit(ev,...a){for(const f of this.hooks[ev]||[])f(...a)}
};

;
/* Work done for every people a few times a day. A hundred peoples at once is a picture that stands still, so they are gone
   through one after another over the next few seconds: Turns.go(name, list, span in seconds of the world, what to do). */
const Turns={Q:{},
  go(k,L,span,fn){const o=this.Q[k];if(o)while(o.i<o.L.length)this.one(o);this.Q[k]={L:[...L],i:0,a:0,per:L.length/span,fn}},
  /* in play one after the other, at a direct call (a check, a god's word) all at once */
  each(slow,k,span,fn,L){L=[...(L||Folk.tribes.values())];if(slow)this.go(k,L,span,fn);else for(const t of L)if(!t.gone)fn(t)},
  one(o){const t=o.L[o.i++];if(!t||t.gone||Folk.tribes.get(t.id)!==t)return;try{o.fn(t)}catch(e){console.error(e)}},
  step(sd){for(const k in this.Q){const o=this.Q[k];o.a+=sd*o.per;while(o.a>=1&&o.i<o.L.length){o.a--;this.one(o)}if(o.i>=o.L.length)delete this.Q[k]}},
};
/* Is the game being looked at right now, picture after picture? Then a long reckoning is done a slice at a time (a generator, a few
   thousandths of a second in each picture) while the old result still serves; in fast forward and at a direct call it is done in one go. */
const Slices={
  live(){return !Warp.on&&performance.now()/1000-(DV.rt0||-9)<1.5},
  /* go on with a generator for ms milliseconds; true when it has come to its end */
  /* all of them together may take CAP ms of one picture, however many are at work; now: the picture waits for this one */
  CAP:4.5,used:0,
  go(g,ms,now){const t=performance.now();if(!now){const left=this.CAP-this.used;if(left<.3&&this.live())return false;ms=Math.min(ms,Math.max(.3,left))}
    for(;;){const r=g.next(),d=performance.now()-t;if(r.done){this.out=r.value;this.used+=d;return true}if(d>=ms){this.used+=d;return false}}},
  all(g){let r;do r=g.next();while(!r.done);return r.value},
};
DV.on('worldReset',()=>{Turns.Q={}});
DV.on('simStep',sd=>{Slices.used=0;Turns.step(sd)});

/* One thing of the world drawn. Whatever goes wrong with one of them, the others and the picture stay: it is left out for a while and tried again. */
function Draw1(g,t,pc){if(t._bad&&vt<t._bad&&vt>t._bad-20)return;try{if(t.boat)SeaArt.draw(g,t,pc);else if(t.ani)Animals.draw(g,t,pc);else if(t.hum||t.fire)PeopleArt.draw(g,t,pc);else if(t.bld)BuildArt.draw(g,t,pc);else PeopleArt.draw(g,t,pc)}
  catch(e){t._bad=vt+8;console.error('draw: '+(e.stack||e));try{g.restore();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none'}catch(x){}}}
