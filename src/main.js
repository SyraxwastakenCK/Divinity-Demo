/* ---- src/main.js ---- */
'use strict';
/* ===== Startup. Builds a world: generate terrain -> bake terrain -> grow vegetation -> bake tree chunks. ===== */
function showError(msg){const l=$('#load');l.style.display='flex';l.style.fontSize='14px';l.style.letterSpacing='.04em';l.style.padding='24px';l.style.textAlign='center';l.textContent=msg}
function build(){
  $('#load').style.display='flex';
  setTimeout(()=>{try{
    cfg.gen=cfg.oldLand||3;W=Gen.make({...cfg});Hydro.build(false);if(cfg.gen>=2)Land.rivers();Gen.oases();Hydro.build(true);Gen.checkOases();   /* rivers first, then the oases away from them, then the water again */setup();Veg.generate();W.veg=Veg;Trees.prebake();
    Env.init();Eco.reset();DV.emit('worldReset',W);LifeUI.close();if(cfg.wildlife)Eco.populate();          // Phase 2: living ecosystem
    Folk.reset();Settle.reset();PeopleUI.close();if(cfg.humans)Folk.populate();                  // Phase 3: people
    for(const l of DV.laws)if(l.type==='range')laws[l.id]=l.value*(l.scale||1);
    hov=sel=null;dr=null;
    cam.x=cam.tx=cam.y=cam.ty=W.S/2;cam.z=cam.tz=Math.min(vw/(W.S*2*ISO_C),vh/(W.S*ISO_C))*.95;   /* the whole map diamond fits */
    $('#sdl').textContent='Seed '+cfg.seed+', '+W.N+' x '+W.N;$('#inf').textContent='Tap or hover the world to inspect it.';
    $('#load').style.display='none';panel();DV.emit('worldBuilt',W);
  }catch(e){console.error(e);showError('Could not build the world: '+e.message)}},60);
}
DV.start=async function(){BlackBox.begin();await Dil.set(Dil.want());   /* the language of the player (ui/lang.js); without its file the game stays English */
  try{await Lean.assets();await TreeSprites.load();await Animals.load();await PeopleArt.load();await BuildArt.load();await GroundTex.load()}catch(e){showError(e.message+'. Check that the assets folder sits next to index.html.');return}
  LifeUI.init();PeopleUI.init();HistoryUI.init();HUD.init();Look.init();tabs();spd();panel();Settings.apply('quality');Menu.init();Look.watch($('#menu'));requestAnimationFrame(frame);if(/[?&]nomenu/.test(location.search))return;
  /* the very first visit begins before the menu, in the dark (ui/cinema.js) */
  if(Cinema.can()&&!Cinema.seen()&&Cinema.hurt()<2){const S=await SaveGame.list();if(!S||!S.length){Cinema.threshold();return}}Menu.show();
};

DV.start();
