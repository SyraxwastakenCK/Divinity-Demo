/* ---- src/sim/culture.js ---- */
'use strict';
/* ===== Culture that grows out of a tribe's life (towards Phase 3.5) =====
   Nothing cultural is handed to a tribe at founding. Each piece appears when the tribe's own history gives it a reason:
     banner      once the band has held together for a while, it raises a banner whose sign comes from its name and land
     totem       the animal the tribe lives with most (hunts, fights off, herds) becomes its totem after a year; the
                 carvers raise a pole for it when there is a shaman or an elder to bless it
     torches     a camp of six or more lights torches at night
     ritual site a shaman with a following builds a fire circle; rituals at dusk move there and fevers heal faster
     burial      after adults have died at a lasting camp, the dead are laid in a burial mound (belief in the ancestors)
     trophies    a tribe of great hunters hangs skulls and horns on a rack
     sacred tree a tribe of the forest hangs ribbons and offerings on an old tree
     stones      a long-settled tribe raises a carved stone, and later a stone circle for the sky
     festivals   farmers burn a straw effigy at harvest, herders weave a wicker stag, villages raise a ribbon pole
     lodge       the shaman's domed lodge where the sick are tended
     watchtower  after beasts have attacked, a lookout is raised and wild animals keep away from the camp
   The camp itself shows what the tribe owns and does: hide frames when there are hides, firewood, baskets of food and
   grain, a grinding stone, a roasting spit after a hunt, a drum by the ritual fire, tools by the toolmaker. */
const CULTURE_SHELTER={
  banner:{cat:'culture',cap:0,cost:{wood:1,hides:.5},work:5,foot:1.05,ring:[2.2,3.2],fn:'The tribe\'s banner: its sign, raised where the camp meets the open land.'},
  item_torches:{name:'Torches',cat:'culture',cap:0,cost:{wood:1},work:3,foot:.85,light:1,ring:[1.8,2.8],fn:'Pitch torches that light the camp at night.'},
  totem_bear_wolf:{name:'Bear and wolf totem',cat:'culture',cap:0,cost:{wood:4},work:20,foot:1.1,ring:[1.7,2.6],fn:'The carved spirits of the bear and the wolf watch over the camp.'},
  totem_eagle_wings:{name:'Eagle totem',cat:'culture',cap:0,cost:{wood:4},work:20,foot:1.4,ring:[1.7,2.6],fn:'The eagle spreads its wings over the camp: the tribe of the sky.'},
  totem_bison:{name:'Bison totem',cat:'culture',cap:0,cost:{wood:4,hides:1},work:20,foot:1.1,ring:[1.7,2.6],fn:'The great bison, giver of meat and hides, carved in wood.'},
  totem_bear_antler:{name:'Stag-bear totem',cat:'culture',cap:0,cost:{wood:4},work:20,foot:1.1,ring:[1.7,2.6],fn:'The beast with the antlers of the stag: spirit of the deer hunters.'},
  totem_eagle:{name:'Eagle and serpent totem',cat:'culture',cap:0,cost:{wood:4},work:22,foot:1.3,ring:[1.7,2.6],fn:'Eagle, serpent and wolf: the tribe\'s spirits stacked on one pole.'},
  totem_faces:{name:'Ancestor totem',cat:'culture',cap:0,cost:{wood:4,hides:.5},work:20,foot:1.1,ring:[1.7,2.6],fn:'The faces of the first ancestors, one above the other.'},
  totem_faces_tall:{name:'Spirit pole',cat:'culture',cap:0,cost:{wood:4},work:20,foot:1,ring:[1.7,2.6],fn:'A tall pole of fierce spirit faces that keep harm away.'},
  ritual_fire_circle:{name:'Ritual fire circle',cat:'culture',cap:0,cost:{wood:3,stone:2},work:18,foot:2,ring:[3.2,5],fn:'Carved posts around a sacred fire: the shaman leads the rituals here and the sick recover faster.'},
  ritual_circle_drums:{name:'Drum circle',cat:'culture',cap:0,cost:{wood:3,hides:1},work:18,foot:2,ring:[3.2,5],fn:'Drums and carved posts around a sacred fire: the shaman leads the rituals here and the sick recover faster.'},
  burial_mound:{name:'Burial mound',cat:'culture',cap:0,cost:{stone:2},work:16,foot:2.1,ring:[5,8],fn:'Where the dead are laid to rest: the tribe honours its ancestors.'},
  bone_rack:{name:'Trophy rack',cat:'culture',cap:0,cost:{wood:2},work:8,foot:1.3,ring:[2.4,3.6],fn:'Skulls, horns and teeth of the great hunts.'},
  skull_shelf_torches:{name:'Skull shrine',cat:'culture',cap:0,cost:{wood:2},work:10,foot:1.3,light:1,ring:[2.4,3.6],fn:'The skulls of the great beasts, honoured with fire.'},
  ribbon_tree:{name:'Offering tree',cat:'culture',cap:0,cost:{hides:.5},work:6,foot:1.6,ring:[3.5,5.5],fn:'An old tree hung with ribbons and gifts for the spirits of the forest.'},
  spirit_tree_face:{name:'Spirit tree',cat:'culture',cap:0,cost:{wood:1},work:12,foot:1.7,light:1,ring:[3.5,5.5],fn:'A face carved into an ancient tree, with a fire burning in its hollow.'},
  carved_menhir:{name:'Carved stone',cat:'culture',cap:0,cost:{stone:4},work:20,foot:1.2,ring:[3,5],fn:'A standing stone carved with the tribe\'s signs.'},
  sun_menhir:{name:'Sun stone',cat:'culture',cap:0,cost:{stone:4},work:20,foot:1.2,ring:[3,5],fn:'A standing stone carved with the sun.'},
  stone_circle_bones:{name:'Stone circle',cat:'culture',cap:0,cost:{stone:8},work:40,foot:2.1,light:1,ring:[4,6.5],fn:'A ring of standing stones lit by torches: the tribe watches the sky and the seasons here.'},
  straw_effigy:{name:'Harvest effigy',cat:'culture',cap:0,cost:{thatch:2},work:6,foot:1,ring:[3,5],fn:'A straw figure made from the harvest, for the spirits of the fields.'},
  wicker_stag:{name:'Wicker stag',cat:'culture',cap:0,cost:{thatch:2,wood:1},work:10,foot:1.3,ring:[3,5],fn:'A stag woven from willow and grass, for the spirits of the herd.'},
  feather_maypole:{name:'Festival pole',cat:'culture',cap:0,cost:{wood:2,hides:.5},work:8,foot:1.8,ring:[3,5],fn:'A pole hung with feathers and streamers: the village dances here at its festivals.'},
  sweat_lodge:{name:'Shaman\'s lodge',cat:'culture',cap:0,cost:{wood:3,hides:2},work:20,foot:1.7,ring:[3,4.5],fn:'The shaman\'s domed lodge: the sick are cared for here and recover faster.'},
  mask_rack:{name:'Mask rack',cat:'culture',cap:0,cost:{wood:2},work:8,foot:1.3,ring:[2.6,4],fn:'The painted masks of the rituals.'},
  watchtower_prim:{name:'Lookout tower',cat:'tower',cap:0,cost:{wood:6},work:25,foot:1.4,ring:[3,5],fn:'A lookout on stilts: beasts are seen from far away and keep clear of the camp.'},
  /* village buildings (Late Primitive) */
  daub_house:{name:'Daub house',cat:'shelter',cap:6,warm:.85,cost:{wood:5,thatch:3},work:42,foot:2.1,fn:'Wattle and daub walls under thatch: a village family house.'},
  thatch_lodge:{name:'Thatched lodge',cat:'shelter',cap:7,warm:.9,cost:{wood:7,thatch:3},work:46,foot:2.2,fn:'A long thatched lodge for an extended family.'},
  two_storey_hut:{name:'Two-storey house',cat:'shelter',cap:7,warm:.85,cost:{wood:8,thatch:3},work:50,foot:2.2,fn:'Living room above, store below: a well-off village family\'s house.'},
  stilt_house:{name:'Stilt house',cat:'shelter',cap:6,warm:.8,cost:{wood:7,thatch:3},work:44,foot:2,fn:'A house raised on stilts above wet ground.'},
  round_mud_hut:{name:'Round house',cat:'shelter',cap:5,warm:.85,cost:{wood:3,thatch:3},work:36,foot:1.9,fn:'A thick-walled round house with a thatched cone roof.'},
  hut_compound:{name:'Family compound',cat:'shelter',cap:8,warm:.85,cost:{wood:6,thatch:4},work:52,foot:2.2,fn:'Three round huts in one fenced yard: a whole family together.'},
  hide_longhouse:{name:'Hide longhouse',cat:'shelter',cap:8,warm:.95,cost:{wood:6,hides:4},work:48,foot:2.3,fn:'A long frame covered in hides and turf: warm through the northern winter.'},
  pit_dwelling:{name:'Pit house',cat:'shelter',cap:6,warm:1,cost:{wood:5},work:44,foot:2.2,fn:'Dug deep into the ground and roofed with earth: the warmest house in the cold.'},
  chief_lodge:{name:'Chief\'s lodge',cat:'shelter',cap:6,warm:.9,cost:{wood:9,thatch:4,hides:2},work:56,foot:2.3,fn:'The chief\'s great house, horned skulls over the door: the village gathers here.'},
  wicker_granary:{name:'Wicker granary',cat:'storage',cap:0,cost:{wood:4,thatch:3,stone:3},work:30,foot:1.6,fn:'A woven grain bin on a stone base: grain stays dry and out of reach of mice. Grain spoils four times slower.'},
  hay_shelter:{name:'Hay shelter',cat:'storage',cap:0,cost:{wood:3,thatch:2},work:18,foot:2,fn:'Dry hay under a roof: winter fodder for the herd goes twice as far.'},
  workshop_hut:{name:'Workshop',cat:'workshop',cap:0,cost:{wood:5,thatch:2,stone:2},work:30,foot:2,fn:'The toolmaker\'s workshop: tools are made half again as fast.'},
  tool_shelter:{name:'Woodshed',cat:'storage',cap:0,cost:{wood:4,thatch:2},work:22,foot:2,fn:'Axes and the woodpile under one roof: woodcutters work faster.'},
};
const BANNERS={bear:'banner_fur',brown_bear:'banner_fur',black_bear:'banner_fur',wolf:'banner_fur_red',arctic_wolf:'banner_fur_red',deer:'banner_antler_red',bison:'banner_bison_skull',cow:'banner_bull',boar:'banner_horn',goat:'banner_horn',sheep:'banner_woven',
  sun:'banner_sun',moon:'banner_spiral',star:'banner_rune',storm:'banner_spear_red',fire:'banner_red_bone',spring:'banner_leaf',river:'banner_fish',lake:'banner_fish',sea:'banner_fish',forest:'banner_leaf',mountain:'banner_rune',snow:'banner_owl',grass:'banner_hand',hill:'banner_diamond'};
const TOTEMS={bear:'totem_bear_wolf',brown_bear:'totem_bear_wolf',black_bear:'totem_bear_wolf',wolf:'totem_bear_wolf',arctic_wolf:'totem_bear_wolf',deer:'totem_bear_antler',bison:'totem_bison',cow:'totem_bison',eagle:'totem_eagle_wings',sky:'totem_eagle'};
const CAMP_ITEMS={item_hide_frame:{foot:.75},item_firewood:{foot:.65},item_fruit_basket:{foot:.5},item_grain_basket:{foot:.55},item_mortar:{foot:.5},item_spit_fire:{foot:.8},item_drum:{foot:.5},item_bone_tools:{foot:.55},
  item_fur_pile:{foot:.6},item_mat:{foot:.6},item_horn_stand:{foot:.6},item_smudge_bowl:{foot:.45},item_clay_pot:{foot:.45},prop_log_stack:{foot:.8},prop_chopping_stump:{foot:.55},prop_sacks:{foot:.6},prop_hay_cart:{foot:.9},prop_stone_trough:{foot:.75},prop_handcart:{foot:.85},prop_anvil:{foot:.55},item_amphora:{foot:.45},prop_laundry:{foot:.8}};
for(const k in CULTURE_SHELTER)if(k!=='banner')SHELTER[k]=CULTURE_SHELTER[k];
/* every banner design is a culture object of its own (the sprite says which sign the tribe chose) */
for(const b of new Set(Object.values(BANNERS)))SHELTER[b]=Object.assign({},CULTURE_SHELTER.banner,{name:'Tribal banner'});

const Culture={
  /* the totem: the animal the tribe has lived with most */
  totem(t){if(t.culture.totem||W.time-t.founded<YEAR)return;const sc={};
    for(const[k,v]of Object.entries(t.stats.kills||{}))sc[k]=(sc[k]||0)+v*(SPECIES[k]?SPECIES[k].mass:1);
    for(const[k,v]of Object.entries(t.stats.defended||{}))sc[k]=(sc[k]||0)+v*8;
    if(typeof Herd!=='undefined')for(const a of Herd.of(t))sc[a.spId]=(sc[a.spId]||0)+3;
    let best=Object.keys(sc).sort((a,b)=>sc[b]-sc[a])[0];if(!best||sc[best]<4)best=/sun|storm|star|moon/.test(t.meaning||'')?'sky':t.camp.feature==='mountain'?'eagle':null;if(!best)return;
    const key=best.includes('bear')?'bear':best.includes('wolf')?'wolf':best;t.culture.totem=key;
    const nm=key==='sky'?'the sky':key==='eagle'?'the eagle':'the '+(SPECIES[best]?SPECIES[best].name.toLowerCase():key);
    Folk.event(t,'The '+t.name+' took '+nm+' as their totem: '+(key==='sky'||key==='eagle'?'they see themselves as the people of the high places.':'its spirit is now their own.'),'culture')},
  banner(t){const tot=t.culture.totem,m=(t.meaning||'').match(/sun|moon|star|storm|fire|spring|river|lake|sea|forest|mountain|snow/);
    return BANNERS[tot]||(m&&BANNERS[m[0]])||BANNERS[t.camp.feature]||'banner_spiral'},
  has(mine,k){return mine.some(b=>b.kind===k||(Array.isArray(k)&&k.includes(b.kind)))},
  /* what the tribe's culture asks for next (Settle.need asks after shelter and food) */
  need(t,ppl,mine){
    const age=W.time-t.founded,held=W.time-t.camp.since,perm=t.camp.kind==='permanent'||t.camp.kind==='village',vil=t.camp.kind==='village',r=t.res,sham=Folk.byId.get(t.shaman);
    const lasting=perm||t.camp.kind==='cave'||held>YEAR*.6;
    this.totem(t);
    if(age>DAY*3&&held>DAY*1.5&&!mine.some(b=>b.kind.startsWith('banner_')))return{kind:this.banner(t),why:'the tribe wants its sign raised over the camp'};
    if(ppl.length>=6&&held>DAY*2&&!this.has(mine,'item_torches'))return{kind:'item_torches',why:'the nights are long and dark'};
    if((t.herdLost>=2||t.stats.defended&&Object.values(t.stats.defended).reduce((a,b)=>a+b,0)>=3)&&lasting&&!this.has(mine,'watchtower_prim'))return{kind:'watchtower_prim',why:'beasts keep coming to the camp'};
    if(t.culture.totem&&lasting&&(sham||ppl.some(p=>p.role==='elder'))){const tk=TOTEMS[t.culture.totem]||(t.culture.totem==='sky'?'totem_eagle':['totem_faces','totem_faces_tall'][t.id%2]);if(!mine.some(b=>/^totem_/.test(b.kind)))return{kind:tk,why:'the totem spirit should watch over the camp'}}
    if(sham&&ppl.length>=8&&lasting&&age>YEAR*1.2&&!this.has(mine,['ritual_fire_circle','ritual_circle_drums']))return{kind:t.id%2?'ritual_fire_circle':'ritual_circle_drums',why:sham.name+' the shaman needs a place for the rituals'};
    {const fn=typeof Faith!=='undefined'?Faith.need(t,ppl,mine):null;if(fn)return fn}   /* the gods' shrines and temples (faith.js) */
    if((t.buried||0)+(t.deadHere||0)>=2&&perm&&!this.has(mine,'burial_mound'))return{kind:'burial_mound',why:'the dead must be laid to rest together'};
    const big=Object.entries(t.stats.kills||{}).reduce((a,[k,v])=>a+(SPECIES[k]&&SPECIES[k].mass>=3?v:0),0);
    if(big>=8&&lasting&&!this.has(mine,['bone_rack','skull_shelf_torches']))return{kind:big>=16?'skull_shelf_torches':'bone_rack',why:'the great hunts should be remembered'};
    if(sham&&perm&&age>YEAR*2&&!this.has(mine,'sweat_lodge'))return{kind:'sweat_lodge',why:'the shaman needs a lodge for the sick'};
    if(lasting&&age>YEAR*1.5&&(t.camp.feature==='forest'||HAB[Env.hk[Eco.idx(t.camp)]]==='forest')&&!this.has(mine,['ribbon_tree','spirit_tree_face']))return{kind:age>YEAR*3?'spirit_tree_face':'ribbon_tree',why:'the spirits of the forest want gifts'};
    if(t.harvests>=2&&!this.has(mine,'straw_effigy'))return{kind:'straw_effigy',why:'the harvest festival needs its straw figure'};
    if(typeof Herd!=='undefined'&&Herd.of(t).length>=5&&!this.has(mine,'wicker_stag'))return{kind:'wicker_stag',why:'the herd spirits are honoured at the spring festival'};
    if(sham&&perm&&age>YEAR*2.5&&(t.rituals||0)>=12&&!this.has(mine,'mask_rack'))return{kind:'mask_rack',why:'the ritual masks need a place'};
    if(perm&&age>YEAR*3&&r.stone>=2&&!this.has(mine,['carved_menhir','sun_menhir']))return{kind:t.culture.totem==='sky'||/sun/.test(t.meaning||'')?'sun_menhir':'carved_menhir',why:'the tribe wants its signs carved in stone'};
    if(vil&&age>YEAR*4&&!this.has(mine,'feather_maypole'))return{kind:'feather_maypole',why:'the village wants a place to dance at its festivals'};
    if(perm&&age>YEAR*6&&this.has(mine,['carved_menhir','sun_menhir'])&&!this.has(mine,'stone_circle_bones'))return{kind:'stone_circle_bones',why:'the elders want to follow the sun and the seasons'};
    return null},
  /* a person dies: at a lasting camp the dead are buried */
  died(p,t){if(!t||p.age<14)return;t.deadHere=(t.deadHere||0)+1;const m=Settle.of(t).find(b=>b.kind==='burial_mound'&&b.done);
    if(m){t.buried=(t.buried||0)+1;if(t.buried===1)Folk.event(t,p.name+' was the first to be laid to rest in the burial mound: the '+t.name+' honour their ancestors.','culture')}},
  ritualSpot(t){const b=Settle.of(t).find(b=>(b.kind==='ritual_fire_circle'||b.kind==='ritual_circle_drums')&&b.done);return b?[b.x+.9,b.y-.4]:null},
  healing(t){return(typeof Sanctum!=='undefined'?Sanctum.heal(t):1)*(Settle.of(t).some(b=>b.done&&(b.kind==='sweat_lodge'||b.kind==='ritual_fire_circle'||b.kind==='ritual_circle_drums'))?1.35:1)*(Tech.has(t,'herbs')?1.4:1)*(typeof Faith!=='undefined'?Faith.mod(t,'heal'):1)},
  /* the things lying about the camp, from what the tribe owns and does */
  items(t,ppl){this.homeItems(t);const r=t.res||{},want=[];const role=k=>ppl.some(p=>p.role===k);
    if(r.hides>=2)want.push('item_hide_frame');if(r.wood>=2)want.push(r.wood>=8?'prop_log_stack':'item_firewood');if(t.store>ppl.length*1.5)want.push('item_fruit_basket');
    if(r.grain>=2)want.push('item_grain_basket');if(t.knows&&t.knows.farming)want.push('item_mortar');if(t.carcassAt&&W.time-t.carcassAt<DAY*1.5||t.stats.meat>10)want.push('item_spit_fire');
    if(t.shaman)want.push('item_drum');if(role('toolmaker'))want.push('item_bone_tools');if(role('woodcutter'))want.push('prop_chopping_stump');if(r.hides>=5)want.push('item_fur_pile');
    if(t.culture.totem&&Settle.of(t).some(b=>/^totem_/.test(b.kind)))want.push('item_horn_stand');if(t.shaman&&(t.rituals||0)>3)want.push('item_smudge_bowl');if(t.culture.wool)want.push('item_mat');
    if(r.grain>=12)want.push('prop_sacks');if(Tech.has(t,'wheel'))want.push('prop_handcart');if(Settle.of(t).some(b=>b.kind==='smithy'&&b.done))want.push('prop_anvil');if((r.pots||0)>=2)want.push('item_amphora');if(typeof Herd!=='undefined'&&Herd.of(t).length>=3)want.push('prop_stone_trough');if(t.camp.kind==='village')want.push('prop_laundry');
    const P=t.items||(t.items={});for(const k of Object.keys(P))if(!want.includes(k))delete P[k];
    for(const k of want){if(P[k])continue;const s=this.itemSpot(t,P,CAMP_ITEMS[k].foot);if(s)P[k]={kind:k,x:s[0],y:s[1],item:1,t:t.id}}},
  /* the clutter of a lived-in home: pots, baskets and the firewood pile by the door, the cooking fire of a settled camp */
  homeItems(t){if(t.homeAt!=null&&W.time-t.homeAt<DAY)return;t.homeAt=W.time;const r=t.res||{},out=[],vil=t.camp.kind==='village',settled=W.time-t.camp.since>YEAR;
    const pool=['item_clay_pot','item_firewood'];if((r.grain||0)>1)pool.push('item_grain_basket');if((r.hide||0)>1)pool.push('item_hide_frame');if(vil)pool.push('prop_jugs','prop_sacks');if((r.fruit||0)>1)pool.push('item_fruit_basket');
    for(const b of Settle.of(t)){const d=SHELTER[b.kind];if(!b.done||d.cat!=='shelter'||d.noble||d.portable&&!settled)continue;const[dx,dy]=Settle.door(b),n=d.natural?2:1+(b.x*13+b.y*7|0)%2;
      for(let k=0;k<n;k++){const side=k%2?1:-1,kind=pool[(b.x*31+b.y*17+k*5|0)%pool.length],foot=(CAMP_ITEMS[kind]||{foot:.5}).foot,x=dx+side*(Settle.wide(b)*(d.natural?.3:.42)+.25),y=dy+.15+k*.08;
        if(!Folk.ok(x,y)||Eco.Wet[Eco.idx({x,y})])continue;let bad=false;for(const q of Settle.list)if(q!==b&&Math.hypot(q.x-x,(q.y-y)*1.4)<SHELTER[q.kind].foot*.5+foot*.4){bad=true;break}
        if(!bad)out.push({kind,x,y,foot,item:1,flip:side>0,t:t.id})}}
    if(settled||vil){const c=t.camp,L=Layout.orient(t),[ux,uy]=Layout.U(L.wood);out.push({kind:'prop_cookfire',x:c.x+ux*1.5+uy*.6,y:c.y+uy*1.5-ux*.6+.1,foot:.8,item:1,t:t.id})}
    t.homeItems=out},
  itemSpot(t,P,foot){const c=t.camp,L=typeof Layout!=='undefined'?Layout.orient(t):null;for(let k=0;k<40;k++){const a=L&&k<30?L.wood+(Math.random()-.5)*2.6:Math.random()*6.283,   /* the working side of the camp */r=1.2+Math.random()*1.7,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.7;if(!Folk.ok(x,y))continue;
    let bad=false;for(const b of Settle.list)if(Math.hypot(b.x-x,(b.y-y)*1.4)<SHELTER[b.kind].foot*.55+foot*.5){bad=true;break}if(bad)continue;
    for(const q of Object.values(P))if(Math.hypot(q.x-x,q.y-y)<.75){bad=true;break}if(!bad)return[x,y]}return null},
};

;
