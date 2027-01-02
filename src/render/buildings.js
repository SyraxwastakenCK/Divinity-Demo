/* ---- src/render/buildings.js ---- */
'use strict';
/* ===== Drawing settlements: caves, tents, huts and storage =====
   Buildings are the cut-out building sprites (assets/buildings, through the asset registry), grounded on their anchor and
   depth-sorted with trees, animals and people. A building under construction rises from the ground as work goes on,
   inside a frame of poles, with its materials piled beside it; an abandoned one is weathered and fades as it decays.
   At night the doorways of lived-in shelters glow, and smoke rises from huts on cold days. */
const BuildArt={
  img:{},drawn:[],
  async load(){
    const img=src=>Lean.img(src,'Missing building image: '),real=async s=>Lean.real(await img(s));
    const ids=Object.keys(SHELTER).filter(id=>CIV_SPRITES[id]&&!SHELTER[id].proc).concat(typeof CAMP_ITEMS!=='undefined'?Object.keys(CAMP_ITEMS).filter(id=>CIV_SPRITES[id]):[])
      .concat(typeof CROPS!=='undefined'?Object.values(CROPS).flatMap(c=>[c.e,c.p]).concat(['fe_mulch']):[]).concat(typeof FORT_ART!=='undefined'?FORT_ART:[]).concat(typeof FX_ART!=='undefined'?FX_ART:[]).concat(typeof SKIN_ART!=='undefined'?SKIN_ART.concat(Object.values(SKIN_DEFAULT)):[]).concat(['mat_logs','mat_planks','mat_beams','mat_lumber','mat_bricks','mat_adobe','mat_stone','mat_brickpallet','scaf_tier1','scaf_tier2','scaf_tier3','scaf_corner','scaf_hoist','scaf_materials','scaf_wall','scaf_ramp','bowl_fruit','bowl_meat','meteor_fall_0','meteor_fall_1','meteor_fall_2','meteor_fall_3','meteor_fall_4','meteor_fall_5','meteor_hit_0','meteor_hit_1','meteor_hit_2','meteor_hit_3','meteor_hit_4','meteor_hit_5']).concat(['bridge_wood','bridge_wood2','stepping_stones','prop_cookfire','item_clay_pot','prop_jugs']).filter((v,i,a)=>CIV_SPRITES[v]&&a.indexOf(v)===i);
    this.tex={pt:{},br:{}};await Promise.all(['logs','planks','railed','rope_bridge','rope_planks','snowy','sandy'].map(async k=>{try{this.tex.br[k]=await real(asset('tx_br_'+k,'assets/terrain/br_'+k+'.png'))}catch(e){}}));this.tex.ps={};await Promise.all(['track','foot','stone','cobble','flag'].map(async k=>{try{this.tex.ps[k]=await real(asset('tx_ps_'+k,'assets/terrain/ps_'+k+'.png'))}catch(e){}}));try{this.tex.path=await real(asset('tx_path_dirt','assets/terrain/path_dirt.png'));this.tex.pt.S=TreeSprites.mips(await real(asset('tx_pt_S','assets/terrain/pt_S.png')))}catch(e){}   /* path dirt (tools/pathtex.py) and stepping stones (tools/pathtiles.py) */
    await Promise.all(ids.map(async id=>{const im=await img(asset('b_'+id,'assets/buildings/'+id+'.png'));TreeSprites.lazy(this.img,id,()=>TreeSprites.mips(im,null),true)}));
  },
  def(b){return b.foot?b:b.bdef&&b.bdef.foot?b.bdef:SHELTER[b.kind]||CAMP_ITEMS[b.kind]},
  size(b,pc){const d=this.def(b),D=CIV_SPRITES[typeof Skins!=='undefined'?Skins.of(b):b.kind];const w=Settle.wide(b)*pc;return[w,w*D.h/D.w]},
  collect(vis,x0,x1,y0,y1){for(const b of Settle.list)if(!SHELTER[b.kind].proc&&b.x>x0-2&&b.x<x1+2&&b.y>y0-1&&b.y<y1+3){b.bld=1;this.place(b);vis.push(b)}
    for(const t of Folk.tribes.values())for(const L of[t.items&&Object.values(t.items),t.homeItems,t.bridges,t.graves,t.holy&&t.holy.items,t.siteItems,t.fortItems])if(L)for(const q of L)if(q.x>x0-2&&q.x<x1+2&&q.y>y0-1&&q.y<y1+2){q.bld=1;Animals.screen(q);vis.push(q)}
    WarCamp.collect(vis,x0,x1,y0,y1);Strategic.collect(vis,x0,x1,y0,y1);Bazaar.collect(vis,x0,x1,y0,y1)},
  /* a canvas filter on every draw is slow in browsers: the filtered picture is made once and kept */
  filtered(im,f){const M=this.fc||(this.fc=new WeakMap());let m=M.get(im);if(!m){m=new Map();M.set(im,m)}let c=m.get(f);
    if(!c){c=el('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.filter=f;g.drawImage(im,0,0);m.set(f,c);Lean.kin(im,c)}return c},
  /* where a building stands: its footprint centre (Settle.centre). Its sprite's ground diamond (as wide as the sprite,
     half as tall, 2:1) is laid over that centre, and the building sorts by that centre's depth: whoever is nearer the
     camera than the middle of the house is drawn in front of it, whoever is behind it is hidden by it. */
  /* a building a disaster destroyed (disaster.js ruin): burned down, a heap of charred timber (after the embers and smoke of disaster_fx); fallen
     (quake, flood, storm, falling star, lava), the stump of its walls with the rubble of the rest heaped beside it.
     Both weather and fade like any ruin over the years it takes to fall apart (Settle.decay). */
  ruin(g,b,im,x,y,w,h){const age=cl((W.time-b.abandoned)/(YEAR*3)),k=.4;g.globalAlpha=1-age*.6;
    if(!b.burnt){const F=this.filtered(im,'grayscale(.55) brightness(.72)');
      /* broken walls: higher at the corners, fallen in between, a few courses standing here and there */
      const n=22,r=i=>((Math.sin(i*12.9898+(b.id%997)*78.233)*43758.5453)%1+1)%1,top=i=>{const u=Math.abs(i/n-.5)*2,c=Math.min(1,Math.abs(i/n-.16)*7,Math.abs(i/n-.84)*7,Math.abs(i/n-(.42+r(77)*.16))*7);return y+h*(1-(k*.62+(1-c)*(.13+r(i>>2)*.2)+r(i)*.05+(r((i>>1)+40)>.7?.05:0)-u*u*.05))};
      g.save();g.beginPath();g.moveTo(x,y+h);for(let i=0;i<=n;i++){const q=x+w*i/n,t=top(i);g.lineTo(q,t);if(i<n)g.lineTo(q+w/n*(.35+r(i+9)*.5),t+(r(i+60)-.5)*h*.018)}g.lineTo(x+w,y+h);g.closePath();g.clip();g.drawImage(F,x,y,w,h);g.restore()}
    const mk=this.stoneish(b)&&!b.burnt?'mat_stone':'mat_logs',Mm=this.img[mk],Dm=CIV_SPRITES[mk];if(Mm&&Dm){const mw=w*(b.burnt?.62:.55),mh=mw*Dm.h/Dm.w;let l=Mm.length-1;while(l>0&&Mm[l].height<mh)l--;
      const mi=b.burnt?this.filtered(Mm[l],'brightness(.28) sepia(.35) contrast(1.15)'):Mm[l];g.drawImage(mi,b.sx-mw*.5+(b.burnt?0:w*(b.id%2?.14:-.14)),b.sy-mh*.92,mw,mh)}g.globalAlpha=1},
  stoneish(b){return typeof Disaster!=='undefined'?Disaster.stone(b):/stone|brick|adobe|mud/.test(b.kind)},
  place(b){if(b.pier){SeaArt.placePier(b);return}const[cx,cy]=Settle.centre(b);b.sx=Iso.sx(cx,cy);b.sy=Iso.sy(cx,cy)+Settle.wide(b)*W.K*cam.z*dpr/4;b.dk=cx+cy-(this.def(b).flat?Settle.wide(b)*.5:0)},   /* an open yard: the people in it stand in front of it */
  draw(g,b,pc){
    if(b.wall){this.wall(g,b,pc);return}   /* a piece of a village wall (fort.js) */
    if(b.grave){Rites.drawGrave(g,b,pc);return}   /* graves (faith.js) */
    const sk=typeof Skins!=='undefined'?Skins.of(b):b.kind,M=this.img[sk],D=CIV_SPRITES[sk];if(!M||!D)return;   /* the building's look (skins.js) */
    const[w,h]=this.size(b,pc);if(w<3)return;let l=M.length-1;while(l>0&&M[l].height<h)l--;const im=b.mir&&!b.item?this.mirror(M[l]):M[l];   /* mirrored to face the square (Settle.add) */
    const x=b.item?b.sx-w*D.ax:b.sx-w/2,y=b.sy-h*D.ay;g.setTransform(1,0,0,1,0,0);
        if(b.item){if(b.flip){g.setTransform(-1,0,0,1,2*b.sx,0);g.drawImage(im,x,y,w,h);g.setTransform(1,0,0,1,0,0)}else g.drawImage(im,x,y,w,h);return}                                   /* camp items: not buildings, not inspectable */
    if(b.done&&b.kind.startsWith('banner_')){const sk=Math.sin(vt*1.7+b.id)*.05+Math.sin(vt*3.1+b.id*2)*.02;g.setTransform(1,0,-sk,1,sk*b.sy,0);g.drawImage(im,x,y,w,h);g.setTransform(1,0,0,1,0,0);this.drawn.push([b,x/dpr,y/dpr,(x+w)/dpr,b.sy/dpr]);return}   /* banners stir in the wind */
    if(Settle.sel===b.id){g.strokeStyle=Folk.tribes.get(b.tribe)?.color||'#e6bb62';g.lineWidth=Math.max(1.5,pc*.04);g.beginPath();g.ellipse(b.sx,b.sy-h*.04,w*.52,w*.2,0,0,6.283);g.stroke()}
    if(!b.done&&b.pier){SeaArt.pierSite(g,b,im,x,y,w,h,pc);this.drawn.push([b,x/dpr,y/dpr,(x+w)/dpr,b.sy/dpr]);return}
    if(!b.done){this.site(g,b,im,x,y,w,h,pc,D);this.drawn.push([b,x/dpr,y/dpr,(x+w)/dpr,b.sy/dpr]);return}   /* a building site (see site) */
    if(!b.abandoned&&b.dmg>.15){const q=Math.round(b.dmg*5)/5;g.drawImage(this.filtered(im,'sepia('+(q*.5).toFixed(2)+') brightness('+(1-q*.35).toFixed(2)+')'),x,y,w,h);this.hearth(g,b,D,x,y,w,h,pc);this.drawn.push([b,x/dpr,y/dpr,(x+w)/dpr,b.sy/dpr]);return}   /* cracked, scorched or storm-torn (disaster.js) */
    if(b.abandoned&&b.ruinBy&&!(SHELTER[b.kind]&&SHELTER[b.kind].natural)){this.ruin(g,b,im,x,y,w,h);this.drawn.push([b,x/dpr,(y+h*.55)/dpr,(x+w)/dpr,b.sy/dpr]);return}   /* destroyed by a disaster: a ruin, not a house */
    if(b.abandoned){const age=cl((W.time-b.abandoned)/(YEAR*3));g.globalAlpha=1-age*.55;const aq=Math.round(age*10)/10;g.drawImage(this.filtered(im,'grayscale('+(.35+aq*.4).toFixed(2)+') brightness('+(.85-aq*.15).toFixed(2)+')'),x,y,w,h);g.globalAlpha=1}
    else g.drawImage(im,x,y,w,h);
    this.hearth(g,b,D,x,y,w,h,pc);
    /* smoke from lived-in huts and the smokehouse */
    const lived=b.tribe&&(b.res&&b.res.length||b.kind==='smokehouse');
    if(lived&&!SHELTER[b.kind].natural&&(b.kind==='smokehouse'||Env.temp(Eco.idx(b),true)<.4||Folk.ctx&&Folk.ctx.night)){
      for(let k=0;k<3;k++){const u=((vt*.25+k/3+b.id*.17)%1),r=pc*(.06+u*.18);this.smoke(g,'smoke',k+b.id,b.sx+Math.sin(u*4+k+b.id)*pc*.12+w*.05,y+h*.12-u*pc*1.5,r*1.9,.34*Math.min(1,u*6)*(1-u),u*2+k+b.id,u)}g.globalAlpha=1}
    this.drawn.push([b,x/dpr,y/dpr,(x+w)/dpr,b.sy/dpr]);
  },
  /* one ball of smoke: soft, turning as it rises, leaning with the wind */
  smoke(g,tone,k,x,y,r,a,rot,u,own){if(a<.01)return;const w=FX.wind(),l=(w[0]-w[1])*u*u*r*(own?.8:1.6);g.save();g.translate(x+l,y);g.rotate(rot);g.globalAlpha=a;g.drawImage(FX.cloud(tone,k),-r,-r,r*2,r*2);g.restore()},
  /* the smithies: smoke from the chimneys while the forge burns (a thin thread when the fire is only banked), sparks and
     the flicker of the fire. Chimney tops and fires are marked on the pictures (tools/minetool.py) */
  hearth(g,b,D,x,y,w,h,pc){const ind=D.chim&&b.done;if(!(D.smoke||ind)||!b.tribe||!ind&&b.kind!=='smithy'&&!/^yard_/.test(b.skin||'')||pc<7)return;const age=ind?(D.chim==='works'?(Folk.ctx&&Folk.ctx.night&&b.kind==='factory'?99:0):Env.temp(Eco.idx(b),true)<.5?99:1e9):W.time-(b.hot||-1e9),on=age<12;if(age>DAY*.8)return;const fx=u=>x+w*(b.mir?1-u:u);
    for(const s of D.smoke){const n=on?9:3,X=fx(s[0]),Y=y+h*s[1];for(let k=0;k<n;k++){const u=(vt*(on?.2:.11)+k/n+b.id*.17)%1,r=pc*(.09+u*(on?.42:.2))*s[2],dx=(Math.sin(u*5+k*2.1+b.id)*.13+u*u*.75)*pc,c=on?Math.round(86+u*70):176;
      this.smoke(g,on?(k%3?'dark':'soot'):'smoke',k+b.id,X+dx,Y-u*pc*(on?2.5:1.3),r*1.8,(on?.5:.26)*(1-u)*Math.min(1,u*7),u*2.4+k*1.7,u,1)}}g.globalAlpha=1;
    if(on&&D.light){const L=D.light[0],X=fx(L[0]),Y=y+h*L[1],R=pc*(.75+.1*Math.sin(vt*11+b.id)+.06*Math.sin(vt*23));g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.5;g.drawImage(Light.glowSprite('#ff8a30'),X-R,Y-R,R*2,R*2);g.globalAlpha=1;
      if(pc>22)for(let k=0;k<5;k++){const u=(vt*.9+k*.37+b.id*.11)%1;g.fillStyle='rgba(255,'+Math.round(210-u*110)+',90,'+(1-u).toFixed(2)+')';g.fillRect(X+(k-2)*pc*.07*u*2.2,Y+pc*(.05-.55*u+.5*u*u),Math.max(1,pc*.022),Math.max(1,pc*.022))}g.restore()}},
  /* until the pictures of the high walls are there: the pieces of the old kind, as large */
  wallOld(g,b,pc,broken,cut,WS){const O=WALL_SETS[WS.old],k=b.gate||b.gate2?O.gate:O[b.piece]||O[b.pts.length>2?'end':'straight'],r=Object.assign({},b,{set:WS.old,kind:k,gate:0,gate2:0});this.wall(g,cut?Object.assign({},cut,{ref:r}):r,pc,broken)},
  /* a piece of a village wall: drawn so that its foot runs exactly between its joints on the ground (two points for a
     run of wall, three for the corner and the end post, each arm drawn with its own slant), with upright posts kept
     upright: the sheet's own slope is corrected to the isometric grid, and neighbouring pieces meet foot to foot */
  wall(g,b,pc,broken){let cut=null;if(b.ref){cut=b;b=b.ref}let id=b.gate||b.gate2?Fort.frame(b):b.kind;const WS=WALL_SETS[b.set],big=WS&&WS.great&&id.startsWith('wall_b');let M;if(big){const q=Sheets.need('b_'+id);M=q&&q.L;if(!M&&(b.gate||b.gate2)){/* the leaves half open are not there yet: the shut gate, not another wall's */const g0=b.gate?WS.gate:WS.arch,r=Sheets.S['b_'+g0];if(r&&r.L){id=g0;M=r.L}}if(!M){this.wallOld(g,b,pc,broken,cut,WS);return}}else M=this.img[id];const D=CIV_SPRITES[id],F0=WALL_FEET[id];if(!M||!D||!F0)return;if(big&&cut&&b.burnt&&!b.gate)broken=cut.bk?1:2;
    const F=b.mir?F0.map(q=>[1-q[0],q[1]]).reverse():F0,P=b.pts.map(p=>[Iso.sx(p[0],p[1]),Iso.sy(p[0],p[1])]),n=F.length;
    /* its foot lies on the ground as a mason would level it (a mean of the ground a step either way), the same for both pieces at a joint; a tower stands upright on its square */
    const T=b.pts,Ln=Math.max(.01,Math.hypot(T[1][0]-T[0][0],T[1][1]-T[0][1])),lay=(A,ux,uy)=>(Iso.sy(A[0]-ux,A[1]-uy)+2*Iso.sy(A[0],A[1])+Iso.sy(A[0]+ux,A[1]+uy))/4,ux=(T[1][0]-T[0][0])/Ln,uy=(T[1][1]-T[0][1])/Ln,foot=u=>lay([T[0][0]+ux*Ln*u,T[0][1]+uy*Ln*u],ux,uy);
    if(n===2){P[0][1]=foot(0);P[1][1]=foot(1)}else if(b.piece==='post'){const k=W.K*cam.z*dpr,m=(T[0][0]+T[2][0])/2,q=(T[0][1]+T[2][1])/2,l=T.map(p=>Relief.lift(p[0],p[1])),c=(Relief.lift(m,q)+Math.min(...l))/2;P.forEach((p,i)=>{p[1]+=(l[i]-c)*k})}else{P[0][1]=foot(0);const L2=Math.max(.01,Math.hypot(T[2][0]-T[1][0],T[2][1]-T[1][1]));P[2][1]=lay(T[2],(T[2][0]-T[1][0])/L2,(T[2][1]-T[1][1])/L2)}
    const run=n===2&&cut&&!b.tower&&!b.gate&&!b.gate2;
    /* each piece reaches a little past its joints into its neighbours, so no sliver of ground shows between them */
    {const e=big?.012:.07,A=n===2?P[1]:P[1],Z=n===2?P[0]:P[1];const ext=(i,o)=>{const dx=P[i][0]-o[0],dy=P[i][1]-o[1];P[i]=[P[i][0]+dx*e,P[i][1]+dy*e]};
      if(n===2){const p0=P[0].slice(),p1=P[1].slice();ext(0,p1);ext(1,p0)}else{const ap=P[1].slice();ext(0,ap);ext(2,ap)}}
    const wpx=(P[n-1][0]-P[0][0])/Math.max(.05,F[n-1][0]-F[0][0]);if(!(wpx>3))return;   /* the picture's width on screen */
    let l=M.length-1;while(l>0&&(M[l]?M[l].width:9e9)<wpx)l--;if(big&&LEAN){const q=Sheets.S['b_'+id];if(!(q.top<=l))q.top=l;if(!M[l]){q.re=1;l=1}}let im=b.mir?this.mirror(M[l]):M[l];const mw=im.width;
    if(typeof SiegeArt!=='undefined'&&(broken||b.hp!=null))im=SiegeArt.worn(im,broken?(big&&broken===2?3:5):SiegeArt.stage(b),broken===1||big?'':broken||(/wood/.test(b.set)?'wood':''));   /* what stones and rams have done to it (siege_art.js) */
    for(let i=0;i<n-1;i++){if(cut&&cut.arm!==i)continue;let ia=[F[i][0]*mw,F[i][1]*mw],ib=[F[i+1][0]*mw,F[i+1][1]*mw],pa=P[i],pb=P[i+1];const lx=ia[0],hx=ib[0];if(run){const at=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u],a=at(pa,pb,cut.u0),z=at(pa,pb,cut.u1),i0=at(ia,ib,cut.u0),i1=at(ia,ib,cut.u1);a[1]=foot(cut.u0);z[1]=foot(cut.u1);pa=a;pb=z;ia=i0;ib=i1}   /* a slice of a run follows the ground */
      const dx=ib[0]-ia[0];if(Math.abs(dx)<1)continue;
      const sx=(pb[0]-pa[0])/dx,k=((pb[1]-pa[1])-(ib[1]-ia[1])*sx)/dx;g.save();g.setTransform(sx,k,0,sx,pa[0]-ia[0]*sx,pa[1]-ia[1]*sx-ia[0]*k);
      let lo=i===0?-mw:lx,hi=i===n-2?mw*2:hx;
      if(cut){const U0=cut.u0,U1=cut.u1;if(U0>0)lo=lx+(hx-lx)*U0;if(U1<1)hi=lx+(hx-lx)*U1}   /* this slice only */
      if(big&&!b.done&&!b.burnt&&b.prog<1){/* it rises course by course */const fy=x=>ia[1]+(ib[1]-ia[1])*(x-ia[0])/dx-mw*(.04+.66*b.prog);g.beginPath();const st=mw*.045;g.moveTo(lo,mw*4);let j=0;for(let x=lo;x<hi;x+=st,j++){const y=fy(x)+((Math.floor(x/st)*37%5)-2)*mw*.006;g.lineTo(x,y);g.lineTo(Math.min(hi,x+st),y)}g.lineTo(hi,mw*4);g.closePath();g.clip()}
      else if(n>2||cut){g.beginPath();g.rect(lo,-mw,hi-lo,mw*4);g.clip()}
      g.drawImage(im,0,0);g.restore()}},
  /* a mirrored copy of a picture, made once */
  mirror(im){const C=this.mirC||(this.mirC=new WeakMap());let c=C.get(im);if(c)return c;c=el('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.translate(im.width,0);g.scale(-1,1);g.drawImage(im,0,0);C.set(im,c);Lean.kin(im,c);return c},
  /* draw a site sprite with its foot at (x,y), w wide, mirrored if flip */
  spr(g,id,x,y,w,flip){const M=this.img[id],D=CIV_SPRITES[id];if(!M||!D)return;const h=w*D.h/D.w;let l=M.length-1;while(l>0&&M[l].height<h)l--;const im=M[l];
    if(flip){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(im,-w*D.ax,y-h*D.ay,w,h);g.restore()}else g.drawImage(im,x-w*D.ax,y-h*D.ay,w,h)},
  /* the outline of a sprite, row by row (left and right edge of its opaque pixels), for the rough top of a wall going up */
  rows(kind,ay){const C=this.rw||(this.rw={});if(C[kind])return C[kind];const M=this.img[kind];if(M.wait){const q=new Float32Array(2);q[1]=1;return{R:q,T:new Float32Array(1),h:1,w:1,fl:.15,fr:.85}}const im=M[Math.min(M.length-1,2)],c=el('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data,W0=c.width,H0=c.height,R=new Float32Array(H0*2),T=new Float32Array(W0).fill(1);
    for(let y=0;y<H0;y++){let l=-1,r=-1;for(let x=0;x<W0;x++)if(d[(y*W0+x)*4+3]>120){if(l<0)l=x;r=x;if(T[x]===1)T[x]=y/H0}R[y*2]=l<0?-1:l/W0;R[y*2+1]=r/W0}
    /* the footing: the widest extent of the lowest part of the walls */
    let fl=1,fr=0;const a=ay||.85;for(let y=Math.floor((a-.2)*H0);y<=Math.min(H0-1,Math.floor(a*H0));y++){if(y<0||R[y*2]<0)continue;fl=Math.min(fl,R[y*2]);fr=Math.max(fr,R[y*2+1])}
    if(fr<=fl){fl=.15;fr=.85}return C[kind]={R,T,h:H0,w:W0,fl,fr}},
  /* a building site, by stages: the ground is levelled and staked out with rope; the walls rise course by course
     from the footing, their top rough and freshly cut (stone blocks or timbers waiting on it), what is still to come
     only a faint plan; scaffolding of lashed poles stands round it, with ledgers, braces, a plank walk at the working
     height and a ladder; a big building has a wooden crane swinging a load; at the end the scaffold comes down.
     Materials lie in piles beside it and shrink as they are built in. */
  site(g,b,im,x,y,w,h,pc,D){const p=b.prog||0,d=this.def(b),stone=(d.cost&&d.cost.stone||0)>=(d.cost&&d.cost.wood||0),big=d.foot>=4;
    const RW=this.rows(typeof Skins!=='undefined'?Skins.of(b):b.kind,D.ay),gy=b.sy,fl=x+RW.fl*w,fr=x+RW.fr*w,cx0=(fl+fr)/2,hw0=(fr-fl)/2,hw=hw0+pc*.16;
    const built=p<.1?0:sm(cl((p-.1)/.82)),vis=h*D.ay,cut=vis*built+h*(1-D.ay),top=y+h-cut,Hc=Math.max(0,cut-h*(1-D.ay)),scA=p>.92?cl((1-p)/.08):1,lw=Math.max(.8,pc*.032),lift=Math.max(pc*.42,4);
    /* the height of the building at a screen column (from its outline) */
    const sil=px=>{const c=Math.floor((px-x)/w*RW.w);if(c<0||c>=RW.w)return 0;const t=RW.T[c];return t>=1?0:h*(D.ay-t)};
    const Lc=[cx0-hw,gy-hw/2],Fc=[cx0,gy+pc*.08],Rc=[cx0+hw,gy-hw/2],Bc=[cx0,gy-hw],ctr=[cx0,gy-hw/2];
    /* the levelled ground and the stakes and rope of the plan */
    const gh=hw*1.1;g.fillStyle='rgba(126,100,66,'+(.5+.2*(1-built))+')';g.beginPath();g.moveTo(cx0,gy-gh/2-gh/2);g.lineTo(cx0+gh,gy-gh/2);g.lineTo(cx0,gy+gh*.04);g.lineTo(cx0-gh,gy-gh/2);g.closePath();g.fill();
    if(p<.35){g.strokeStyle='rgba(230,214,170,.8)';g.lineWidth=Math.max(.7,pc*.015);g.stroke();g.fillStyle='#5a3e24';for(const[sx,sy]of[[cx0,gy-gh],[cx0+gh,gy-gh/2],[cx0,gy+gh*.04],[cx0-gh,gy-gh/2]])g.fillRect(sx-lw*.6,sy-pc*.22,lw*1.2,pc*.22)}
    /* the plan of what is to come: a faint, pale shape */
    g.globalAlpha=.11*(1-built*.6);g.drawImage(this.filtered(im,'grayscale(1) brightness(1.5)'),x,y,w,h);g.globalAlpha=1;
    const seed=b.id|0,on=built>0&&scA>0&&Hc>lift*.3;
    /* the scaffold (hand-drawn timber frames, tools/siteart.py): a row of equal frames stands along each of the two
       front walls, as many as the wall is long, one tier for low walls, two or three as they rise, the top deck just under
       the top of the work; a great sanctuary has a hoist in the row. Nothing else: no stray frames round the site. */
    const DECK={scaf_tier1:.62,scaf_tier2:.8,scaf_tier3:.86,scaf_hoist:.62},need=Hc+pc*.15,face=hw*1.118;
    let row=null;if(on){let best=1e9;for(const id of["scaf_tier1","scaf_tier2","scaf_tier3"]){const D=CIV_SPRITES[id];if(!D)continue;const wm=need/DECK[id]*D.w/D.h,n=Math.max(1,Math.min(4,Math.round(face*.92/wm))),
      sc=Math.abs(n*wm-face*.92)/face+(wm<pc*.8?1:0)+(n>3?.3:0);if(sc<best){best=sc;row={id,n,w:Math.min(wm,face*.98/n)}}}}
    /* the walls built so far */
    if(cut>0){g.drawImage(im,0,im.height*(1-cut/h),im.width,im.height*cut/h,x,y+h-cut,w,cut);
      const band=Math.min(cut,h*.07);if(built<1&&band>1){g.globalAlpha=.85;g.drawImage(this.filtered(im,'sepia(.55) saturate(.6) brightness(1.18)'),0,im.height*(1-cut/h),im.width,im.height*band/h,x,top,w,band);g.globalAlpha=1;
        const ry=Math.min(RW.h-1,Math.max(0,Math.floor((1-cut/h)*RW.h))),l=RW.R[ry*2],r=RW.R[ry*2+1];if(l>=0&&r>l){const bw=Math.max(2,pc*(stone?.16:.22)),n=Math.floor((r-l)*w/bw);
          for(let k=0;k<n;k++){const bx=x+l*w+k*bw,hgt=((k*7+seed*3)%5)/5;if(hgt<.35)continue;g.fillStyle=stone?((k+seed)%2?'#bcb2a0':'#a99f8c'):((k+seed)%2?'#9a6b40':'#86593a');g.fillRect(bx,top-bw*.45*hgt,bw*.92,bw*.45*hgt+1);g.strokeStyle='rgba(50,40,30,.45)';g.lineWidth=Math.max(.5,pc*.008);g.strokeRect(bx,top-bw*.45*hgt,bw*.92,bw*.45*hgt+1)}}}}
    if(row){g.globalAlpha=scA;const{id,n,w:wm}=row,step=face*.92/n;
      /* left wall (frames mirrored), from its far end to the front corner, then the right wall the same way */
      for(let k=n-1;k>=0;k--){const t=(k+.5)*step/face+.04,px=Fc[0]+(Lc[0]-Fc[0])*t-pc*.08,py=Fc[1]+(Lc[1]-Fc[1])*t+pc*.16;this.spr(g,id,px,py,wm,1)}
      for(let k=n-1;k>=0;k--){const t=(k+.5)*step/face+.04,px=Fc[0]+(Rc[0]-Fc[0])*t+pc*.08,py=Fc[1]+(Rc[1]-Fc[1])*t+pc*.16,hoist=big&&p<.9&&k===Math.floor(n/2);
        this.spr(g,hoist?"scaf_hoist":id,px,py,hoist?wm*1.1:wm,0)}
      g.globalAlpha=1}
    if(built>0&&built<1&&Math.random()<.05&&Iso.on(b.x,b.y,d.foot*pc)&&typeof FX!=='undefined')FX.puff(b.x+(Math.random()-.5)*d.foot*.5,b.y+(Math.random()-.5)*d.foot*.3,cut/pc*.9,{tone:stone?'dust':'sand',r:.12,grow:2.5,life:1.4,a:.35,vh:.15});
    this.pile(g,b,pc,w,d,Lc,Rc,big)},
  /* wood, grass bundles and hides waiting on a building site */
  pile(g,b,pc,w,d,Lc,Rc,big){const got=b.got||{},c=d&&d.cost||{},k=b.kind,rem=1-(b.prog||0)*.65,sz=pc*(big?1.9:1.15)*Math.sqrt(rem);
    /* timber: logs for simple huts, sawn planks for houses, squared beams where stone is laid, a stacked pallet on a great work */
    const wood=got.wood>0||c.wood&&!(b.prog>.97),stone=got.stone>0||c.stone>0,clay=c.clay>0,mud=/mud|daub|adobe|pit_|earth_lodge/.test(k);
    const T=big?'mat_lumber':(c.stone||0)>=(c.wood||0)?'mat_beams':(c.wood||0)>=7||c.stone?'mat_planks':'mat_logs';
    /* masonry: cut stone, fired bricks for town houses, sun-dried mud bricks for mud and daub walls, a brick pallet with a barrow where clay is used */
    const M=clay?'mat_brickpallet':/town_house|tall_house|gable_house|corner_house|burgher/.test(k)?'mat_bricks':mud?'mat_adobe':stone?'mat_stone':null;
    if(M&&(stone||mud||clay)&&this.img[M])this.spr(g,M,Lc[0]-sz*.25,Lc[1]+sz*.45,sz,0);
    if(wood&&this.img[T])this.spr(g,T,Rc[0]+sz*.3,Rc[1]+sz*.42,sz,1);
    const x=Rc[0]+sz*.1,y=Rc[1]+sz*.75;
    const hd=Math.min(4,Math.ceil(got.hides||0));for(let q=0;q<hd;q++){g.fillStyle=q%2?'#9a6a44':'#b07c50';g.beginPath();g.ellipse(x+pc*.05,y+pc*.06-q*pc*.04,pc*.22,pc*.07,0,0,6.283);g.fill()}},
  /* warm light in the doorways of lived-in shelters at night */
  glows(pc){if(!Folk.ctx||!Folk.ctx.night&&!Folk.ctx.storm)return;const K=W.K,z=cam.z;
    for(const t of Folk.tribes.values()){const q=t.items&&t.items.item_spit_fire;if(q){const x=Iso.sx(q.x,q.y),y=Iso.sy(q.x,q.y)-pc*.25,R=pc*1.2;ctx.drawImage(Light.glowSprite('#ff9a3c'),x-R,y-R,R*2,R*2)}}
    for(const b of Settle.list){if(b.done&&SHELTER[b.kind].light&&b.tribe){const [w,h]=this.size(b,pc),x=Iso.sx(b.x,b.y),y=Iso.sy(b.x,b.y)-h*(SHELTER[b.kind].lightY||.8),R=pc*(1.4+.12*Math.sin(vt*9+b.id));ctx.drawImage(Light.glowSprite('#ffa040'),x-R,y-R,R*2,R*2)}
      if(b.done&&b.tribe&&(b.kind==='smithy'||b.kind==='cave_mine'||b.kind==='gold_mine'||b.pier||/^(palace_|yard_)/.test(b.skin||''))){const D=CIV_SPRITES[Skins.of(b)];if(D&&D.light&&!b.shut){this.place(b);const [w,h]=this.size(b,pc),x0=b.sx-w/2,y0=b.sy-h*D.ay,fire=b.kind==='smithy';if(x0<cv.width&&x0+w>0&&y0<cv.height&&y0+h>0)D.light.forEach((l,k)=>{const f=fire&&k===0;if(f&&W.time-(b.hot||-1e9)>DAY*.8)return;const x=x0+w*(b.mir?1-l[0]:l[0]),y=y0+h*l[1],R=pc*(f?1.15:.62)*Math.sqrt(l[2])*(1+.05*Math.sin(vt*(8+k)+b.id));ctx.drawImage(Light.glowSprite(f?'#ff9038':'#ffc870'),x-R,y-R,R*2,R*2)})}}   /* lanterns of the mines, the fire of the forge */
      if(!b.done||!b.tribe||!b.res||!b.res.length||Relief.occ(b.x,b.y)>.4)continue;const d=Settle.door(b),x=Iso.sx(d[0],d[1]),y=Iso.sy(d[0],d[1])-pc*.35,R=pc*(1.1+.08*Math.sin(vt*7+b.id));
      if(x<-R||y<-R||x>cv.width+R||y>cv.height+R)continue;ctx.drawImage(Light.glowSprite('#ffb060'),x-R,y-R,R*2,R*2);
      const a0=ctx.globalAlpha,[w,h]=this.size(b,pc),bx=Iso.sx(b.x,b.y),by=Iso.sy(b.x,b.y);ctx.globalAlpha=a0*.5;ctx.drawImage(Light.glowSprite('#ff9c4a'),bx-w*.85,by-h*.95,w*1.7,h*1.35);ctx.globalAlpha=a0}},   /* the light of the hearth through thatch, doors and shutters, on the walls and the yard */
  pick(x,y){let best=null;for(const d of this.drawn){const[a,x0,y0,x1,y1]=d;const f=a.kind==='field';if(x>=x0&&x<=x1&&y>=y0+(f?0:(y1-y0)*.15)&&y<=y1&&(!best||(best.kind==='field'&&!f)||(f===(best.kind==='field')&&a.y>best.y)))best=a}return best},
  /* fields are ground: tilled soil, furrows and the crop at its stage, a wattle fence once deer have come */
  /* fields from the field sheets: the bare plot, then the crop growing in over it, golden when ripe, straw after harvest */
  fieldSprite(g,b,pc){const C=CROPS[b.crop||'wheat']||CROPS.wheat,E=this.img[C.e],Pl=this.img[C.p];if(!E)return null;
    const D=CIV_SPRITES[C.e],w=(SHELTER.field.foot+1.6)*ISO_C*pc,h=w*D.h/D.w,cx=Iso.sx(b.x,b.y-.8),cy=Iso.sy(b.x,b.y-.8),x=cx-w/2,y=cy-w/4;   /* top face centred on the plot's centre */
    const pick=(M,hh)=>{let l=M.length-1;while(l>0&&M[l].height<hh)l--;return M[l]};g.setTransform(1,0,0,1,0,0);
    const old=b.abandoned?cl((W.time-b.abandoned)/(YEAR*2)):0;
    if(!b.done)return[x,y,w,h];
    const st=b.stage,stub=st==='stubble'&&this.img.fe_mulch;
    g.globalAlpha=1-old*.6;if(C.fenced)g.drawImage(pick(stub?this.img.fe_mulch:E,h),x,y,w,h);   /* the soil itself lies on the ground (fieldsGround); fences stand up */
    if(Pl&&(st==='growing'||st==='ripe')){const gr=st==='ripe'?1:cl(b.grow||0);g.globalAlpha=(.2+.8*Math.min(1,gr*1.25))*(1-old);
      const fl=st==='growing'?(C.grain?'hue-rotate('+Math.round((gr>.8?(1-gr)/.2*55:55)/5)*5+'deg) saturate(.85)':'saturate('+(.6+Math.round(gr*5)/5*.4).toFixed(2)+')'):'';   /* grain stays green until it ripens */
      const pi=pick(Pl,h);g.drawImage(fl?this.filtered(pi,fl):pi,x,y,w,h)}
    g.globalAlpha=1;return[x,y,w,h]},
  /* what the ground picture shows of the buildings: fields (and their state), gardens, bedrolls. A change repaints it. */
  groundKey(){let k=(Folk.tribes&&typeof Sanctum!=='undefined'?Sanctum.key():0);if(typeof Mining!=='undefined')for(const l of Mining.lodes)if(l.k==='gold')k=(k*7+(l.left>0?l.id:0))|0;for(const b of Settle.list){if(!Ground.close(b.x,b.y))continue;if(b.kind==='field')k=(k*31+b.id*7+(b.done?1:Math.floor((b.prog||0)*4)*3)+(b.stage==='stubble'?2:b.stage==='failed'?5:0)+(b.crop||'').length*13+Math.floor((b.abandoned?cl((W.time-b.abandoned)/(YEAR*2)):0)*4)*17)|0;else if(b.done)k=(k*7+b.id)|0}
    if(Folk.tribes)for(const t of Folk.tribes.values())if(Ground.close(t.camp.x,t.camp.y,42))k=(k*13+t.members.size*3+Folk.member(t,p=>!p.home&&p.age>=3).length)|0;return k},
  /* a field's soil lies on the ground itself (Ground's over pass, map space), so on a hillside it follows the slope
     instead of floating over it as a flat card. The sprite's top face (a 2:1 diamond) is unprojected onto the plot. */
  soil(im,x0,y0,fw,fh,mx){const K=W.K,Wi=im.width;ctx.save();ctx.beginPath();ctx.rect((x0-mx)*K,(y0-mx)*K,(fw+mx*2)*K,(fh+mx*2)*K);ctx.clip();
    ctx.transform(fw*K/Wi,-fh*K/Wi,2*fw*K/Wi,2*fh*K/Wi,(x0-fw/2)*K,(y0+fh/2)*K);ctx.drawImage(im,0,0);ctx.restore()},
  mip(M,px){if(!M)return null;let l=M.length-1;while(l>0&&M[l].width<px)l--;return M[l]},
  fieldsGround(){if(!Settle.list.length&&!Folk.tribes)return;const K=W.K,R0=Ground.pass?Ground.R:Iso.view(4),fw=SHELTER.field.foot,fh=1.6,tp=Ground.pass?Ground.tpc:W.K*cam.z*dpr;wt();
    const vis=b=>b.x>R0.x0-4&&b.x<R0.x1+4&&b.y>R0.y0-4&&b.y<R0.y1+4;
    if(typeof Sanctum!=='undefined')Sanctum.ground(vis);
    if(typeof Mining!=='undefined')Mining.ground(vis);
    for(const b of Settle.list){if(b.kind!=='field'||!vis(b))continue;
      const C=CROPS[b.crop||'wheat']||CROPS.wheat,old=b.abandoned?cl((W.time-b.abandoned)/(YEAR*2)):0,M=b.stage==='stubble'&&this.img.fe_mulch?this.img.fe_mulch:this.img[C.e],x0=b.x-fw/2,y0=b.y-fh;
      ctx.globalAlpha=(b.done?1:.3+.7*(b.prog||0))*(1-old*.6);const im=this.mip(M,(fw+fh)*tp*1.2);
      if(im)this.soil(im,x0,y0,fw,fh,.08);else{ctx.fillStyle='#6e4a2c';ctx.fillRect(x0*K,y0*K,fw*K,fh*K)}
      ctx.globalAlpha=1;if(b.done&&b.stage==='failed'){ctx.fillStyle='rgba(90,70,46,.35)';ctx.fillRect(x0*K,y0*K,fw*K,fh*K)}
      if(old>0){ctx.fillStyle='rgba(84,120,56,'+(old*.7)+')';ctx.fillRect(x0*K,y0*K,fw*K,fh*K)}}
    this.gardens(vis,tp);
    /* bedrolls of those without a house, round the hearth */
    if(Folk.tribes)for(const t of Folk.tribes.values()){const c=t.camp;if(!vis(c))continue;let k=0;
      for(const id of t.members){const p=Folk.byId.get(id);if(!p||p.age<3||p.home)continue;const sp=Folk.sleepSpot(p,t),a=Math.atan2(sp[1]-c.y,sp[0]-c.x);
        ctx.save();ctx.translate(sp[0]*K,sp[1]*K);ctx.rotate(a);if(typeof EA!=='undefined'){k++;ctx.drawImage(EA.hide(p.id&3),-.44*K,-.235*K,.88*K,.47*K);ctx.restore();continue}ctx.fillStyle=k++%2?'rgba(120,86,54,.9)':'rgba(146,108,70,.9)';ctx.beginPath();ctx.ellipse(0,0,.34*K,.16*K,0,0,6.283);ctx.fill();
        ctx.strokeStyle='rgba(60,40,24,.55)';ctx.lineWidth=.03*K;ctx.stroke();ctx.fillStyle='rgba(200,180,140,.8)';ctx.beginPath();ctx.ellipse(.24*K,0,.08*K,.11*K,0,0,6.283);ctx.fill();ctx.restore()}}},
  /* a village house has its own garden (the toft) behind it, away from the street: beds of greens inside a wattle fence */
  gardens(vis,tp){const K=W.K,n=Settle.list.length;
    for(const b of Settle.list){const d=SHELTER[b.kind];if(!b.done||!b.tribe||b.abandoned||!d||d.cat!=='shelter'||d.natural||!vis(b))continue;const t=Folk.tribes.get(b.tribe);if(!t||t.camp.kind!=='village'||!t.knows||!t.knows.farming)continue;
      if(b.gdN!==n){b.gdN=n;b.gd=0;const c=t.camp,dx=b.x-c.x,dy=b.y-c.y,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl;
        for(const r of[d.foot*.5+.85,d.foot*.5+1.2])for(const o of[0,.5,-.5]){const gx=b.x+ux*r-uy*o,gy=b.y+uy*r+ux*o;let ok=Folk.ok(gx,gy)&&Folk.ok(gx-.5,gy-.35)&&Folk.ok(gx+.5,gy+.1);
          if(ok)for(const q of Settle.list){if(q===b)continue;const e=SHELTER[q.kind];if(!e)continue;const qf=q.kind==='field';if(Math.abs(q.x-gx)<(qf?e.foot/2:e.foot*.5)+.62&&Math.abs((qf?q.y-.8:q.y)-gy)<(qf?.8:e.foot*.4)+.5){ok=false;break}}
          if(ok){b.gd=[gx,gy];break}}if(!b.gd)continue}
      if(!b.gd)continue;const[gx,gy]=b.gd,w=1.2,h=.95,x0=gx-w/2,y0=gy-h/2,im=this.mip(this.img.fe_rope||this.img.fe_plain,(w+h)*tp*1.2);
      if(im)this.soil(im,x0,y0,w,h,.04);
      const sd=b.id*9.7;for(let r=0;r<4;r++)for(let q=0;q<5;q++){const px=x0+.15+q*.22+(r%2)*.05,py=y0+.15+r*.22,j=Math.sin(sd+r*3.1+q*1.7);ctx.fillStyle=j>.3?'#5f9a3c':j>-.4?'#73ad46':'#4c8034';ctx.beginPath();ctx.arc(px*K,py*K,(.065+j*.015)*K,0,6.283);ctx.fill()}
      ctx.strokeStyle='rgba(96,66,38,.9)';ctx.lineWidth=.05*K;ctx.setLineDash([.08*K,.05*K]);ctx.strokeRect((x0-.04)*K,(y0-.04)*K,(w+.08)*K,(h+.08)*K);ctx.setLineDash([])}},
  fields(pc){if(!Settle.list.length)return;const K=W.K,z=cam.z,S=(x,y)=>[Iso.sx(x,y),Iso.sy(x,y)];ctx.setTransform(1,0,0,1,0,0);
    for(const b of Settle.list){if(b.kind!=='field')continue;const fw=SHELTER.field.foot,fh=1.6,Cs=[S(b.x-fw/2,b.y-fh),S(b.x+fw/2,b.y-fh),S(b.x-fw/2,b.y),S(b.x+fw/2,b.y)],
        PX0=Math.min(...Cs.map(q=>q[0])),PX1=Math.max(...Cs.map(q=>q[0])),PY0=Math.min(...Cs.map(q=>q[1]))-pc*.3,PY1=Math.max(...Cs.map(q=>q[1]));if(PX1<-pc*2||PY1<-pc*2||PX0>cv.width+pc*2||PY0>cv.height+pc*2)continue;   /* the field's projected outline (for picking and culling) */
      let X0=PX0,Y0=PY0,X1=PX1,Y1=PY1;
      if(pc>5&&this.img[(CROPS[b.crop||'wheat']||CROPS.wheat).e]){const r=this.fieldSprite(ctx,b,pc);this.drawn.push([b,X0/dpr,Y0/dpr,X1/dpr,Y1/dpr]);if(Settle.sel===b.id){ctx.strokeStyle=Folk.tribes.get(b.tribe)?.color||'#e6bb62';ctx.lineWidth=Math.max(1.5,pc*.05);ctx.beginPath();ctx.ellipse(r[0]+r[2]/2,r[1]+r[3]*.55,r[2]*.5,r[3]*.4,0,0,6.283);ctx.stroke()}continue}
      this.drawn.push([b,X0/dpr,Y0/dpr,X1/dpr,Y1/dpr]);if(Relief.on||true)continue;wt();X0=(b.x-fw/2)*K;Y0=(b.y-fh)*K;X1=(b.x+fw/2)*K;Y1=b.y*K;const w=X1-X0,h=Y1-Y0,u=K;   /* far away: the plot painted on the ground plane */
      const old=b.abandoned?cl((W.time-b.abandoned)/(YEAR*2)):0;
      ctx.save();ctx.beginPath();ctx.roundRect?ctx.roundRect(X0,Y0,w,h,u*.18):ctx.rect(X0,Y0,w,h);ctx.clip();
      if(b.done){ctx.fillStyle=b.fert>.6?'#6e4a2c':'#7a5634';ctx.fillRect(X0,Y0,w,h)}
      else{ctx.fillStyle='rgba(110,78,48,.8)';const ph=h*(b.prog||0);ctx.fillRect(X0,Y0+h-ph,w,ph)}   /* only the part already dug is bare soil */   /* still being cleared: grass above, tilled soil below */
      const rows=Math.max(3,Math.round(fh/.2)),st=b.stage,g=b.grow||0;
      ctx.strokeStyle='rgba(50,30,16,.55)';ctx.lineWidth=Math.max(1,u*.04);
      for(let r=0;r<rows;r++){const y=Y0+(r+.5)/rows*h;if(!b.done&&y<Y0+h*(1-(b.prog||0)))continue;ctx.beginPath();ctx.moveTo(X0+u*.08,y+u*.03);ctx.lineTo(X1-u*.08,y-u*.03);ctx.stroke()}
      if(b.done&&pc>9){const cols=Math.max(4,Math.round(fw/.17));
        for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=X0+(c+.5+((r%2)*.5))/cols*w,y=Y0+(r+.5)/rows*h,jit=Math.sin(b.id*7+r*3.1+c*1.7);
          if(st==='growing'||st==='ripe'){const ht=u*(.05+.3*Math.min(1,st==='ripe'?1:g))*(.85+.15*jit),ripe=st==='ripe'?1:cl((g-.65)/.35),sw=Math.sin(vt*1.6+x*.02)*u*.02;
            const gr=Math.round(92+(214-92)*ripe),gg=Math.round(150+(178-150)*ripe),gb=Math.round(58+(72-58)*ripe);ctx.strokeStyle='rgb('+gr+','+gg+','+gb+')';ctx.lineWidth=Math.max(1,u*.035);
            ctx.beginPath();ctx.moveTo(x-u*.04,y);ctx.lineTo(x-u*.05+sw,y-ht);ctx.moveTo(x+u*.03,y);ctx.lineTo(x+u*.05+sw,y-ht*.9);ctx.stroke();
            if(ripe>.5){ctx.fillStyle='rgba(236,196,96,'+ripe+')';ctx.beginPath();ctx.ellipse(x-u*.05+sw,y-ht,u*.025,u*.06,.2,0,6.283);ctx.fill()}}
          else if(st==='stubble'){ctx.strokeStyle='#c8b070';ctx.lineWidth=Math.max(1,u*.025);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+u*.01,y-u*.05);ctx.stroke()}
          else if(st==='failed'){if((r+c)%2)continue;ctx.strokeStyle='#7a6440';ctx.lineWidth=Math.max(1,u*.03);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+u*.06,y-u*.08);ctx.stroke()}
          else if(old>0||jit>.86){ctx.fillStyle='rgba(98,140,64,'+(.5+old*.5)+')';ctx.beginPath();ctx.arc(x,y-u*.02,u*(.03+old*.06),0,6.283);ctx.fill()}}}
      else if(b.done&&(st==='growing'||st==='ripe')){ctx.fillStyle=st==='ripe'?'rgba(222,186,84,.85)':'rgba(96,150,62,'+(.3+g*.6)+')';ctx.fillRect(X0,Y0,w,h)}
      if(old>0){ctx.fillStyle='rgba(84,120,56,'+old*.7+')';ctx.fillRect(X0,Y0,w,h)}
      ctx.restore();ctx.setTransform(1,0,0,1,0,0);if(true)continue;
      if(Settle.sel===b.id){ctx.strokeStyle=Folk.tribes.get(b.tribe)?.color||'#e6bb62';ctx.lineWidth=Math.max(1.5,u*.05);ctx.strokeRect(X0-2,Y0-2,w+4,h+4)}
      if(b.fence){ctx.strokeStyle='#6a4a2a';ctx.lineWidth=Math.max(1,u*.05);const posts=Math.max(4,Math.round(fw/.45));ctx.beginPath();
        for(const yy of[Y0,Y1])for(let k=0;k<=posts;k++){const x=X0+k/posts*w;ctx.moveTo(x,yy);ctx.lineTo(x,yy-u*.22)}for(const xx of[X0,X1])for(let k=0;k<=3;k++){const y=Y0+k/3*h;ctx.moveTo(xx,y);ctx.lineTo(xx,y-u*.22)}ctx.stroke();
        ctx.lineWidth=Math.max(1,u*.035);ctx.beginPath();for(const dy of[.08,.16]){ctx.moveTo(X0,Y0-u*dy);ctx.lineTo(X1,Y0-u*dy);ctx.moveTo(X0,Y1-u*dy);ctx.lineTo(X1,Y1-u*dy);ctx.moveTo(X0,Y0-u*dy);ctx.lineTo(X0,Y1-u*dy);ctx.moveTo(X1,Y0-u*dy);ctx.lineTo(X1,Y1-u*dy)}ctx.stroke()}}},
  /* hunting and gathering grounds of the tribe whose panel is open */
  grounds(pc){const t=Folk.tribes&&Folk.tribes.get(PeopleUI.selT);if(!t||!t.areas)return;const K=W.K,z=cam.z;ctx.setTransform(1,0,0,1,0,0);
    for(const[k,col,lab]of[['hunt','rgba(214,120,90,',"Hunting grounds"],['gather','rgba(130,200,110,','Gathering grounds']]){const a=t.areas[k];if(!a||a.n<3)continue;
      const x=Iso.sx(a.x,a.y),y=Iso.sy(a.x,a.y),r=Math.max(2,a.r)*K*z*dpr;
      ctx.setLineDash([pc*.4,pc*.25]);ctx.lineWidth=Math.max(1.5,pc*.06);ctx.strokeStyle=col+'.85)';ctx.fillStyle=col+'.08)';ctx.beginPath();ctx.ellipse(x,y,r,r*.75,0,0,6.283);ctx.fill();ctx.stroke();ctx.setLineDash([]);
      const fs=Math.round(cl(pc*.4,10,14)*dpr);ctx.font=fs+'px DivTitle,Georgia,serif';ctx.textAlign='center';ctx.fillStyle=col+'1)';ctx.fillText(lab,x,y-r*.75-fs*.4)}},
};

;
