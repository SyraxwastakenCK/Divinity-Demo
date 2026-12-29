/* ---- src/render/ruins_art.js ---- */
'use strict';
/* Old ruins in the world (sim/ruins.js): the picture of the building itself, broken down as far as its condition says, bleached, with rubble before it,
   and the plants of its land growing over it, more every decade. */
const RuinArt={
  O:new WeakMap(),
  GREEN:{desert:['desert_shrub','desert_shrub2','bush_dry'],steppe:['grass_dry','bush_dry','grass_tall'],savanna:['grass_dry','grass_tall','bush_dry'],tundra:['moss_patch','grass_short'],snow:['moss_patch'],taiga:['fern','moss_mound','grass_tall'],forest:['ivy_mound','fern_large','creeper','bramble'],wetland:['fern_large','creeper','ivy_mound','grass_tall'],mountain:['grass_short','moss_patch'],beach:['pampas','grass_dry'],oasis:['creeper','grass_lush','bush_leafy'],grass:['ivy_mound','bramble','grass_tall','bush_round']},
  obj(r,s){let o=this.O.get(r);if(!o){o={kind:r.k,skin:r.sk,x:r.x,y:r.y,mir:r.mr||0,big:r.bg,sz:r.sz,done:1,tribe:0,id:Math.round(r.x*97+r.y*31),rem:r,site:s};this.O.set(r,o)}return o},
  collect(vis,x0,x1,y0,y1){if(Ruins.off)return;if(!Ruins.V){const V=Ruins.V=[];for(const s of Sites.L)if(s.rn)for(const r of s.rn)V.push(this.obj(r,s))}for(const o of Ruins.V)if(o.x>x0-2&&o.x<x1+2&&o.y>y0-1&&o.y<y1+3){o.bld=1;BuildArt.place(o);vis.push(o)}},
  ti(id){const M=this.T||(this.T={});if(M[id]==null)M[id]=DV.trees.findIndex(d=>d.id===id);return M[id]},
  draw(g,o,pc){const r=o.rem,A=BuildArt,sk=Skins.of(o),M=A.img[sk],D=CIV_SPRITES[sk];if(!M||!D)return;const[w,h]=A.size(o,pc);if(w<3)return;let l=M.length-1;while(l>0&&M[l].height<h)l--;const im=o.mir?A.mirror(M[l]):M[l],x=o.sx-w/2,y=o.sy-h*D.ay,c=cl(r.c),gr=Ruins.green(r),q=Math.round(gr*3)/3;g.setTransform(1,0,0,1,0,0);
    const F=A.filtered(im,r.h==='fire'?'brightness(.5) sepia(.4) saturate(.7)':'grayscale('+(.45-q*.15).toFixed(2)+') sepia('+(.12+q*.2).toFixed(2)+') hue-rotate('+Math.round(q*28)+'deg) brightness('+(.86-q*.08).toFixed(2)+')'),n=18,R=i=>((Math.sin(i*12.9898+(o.id%997)*78.233)*43758.5453)%1+1)%1,H=.2+.62*c,
      top=i=>{const u=i/n,k=Math.min(1,Math.min(Math.abs(u-.13),Math.abs(u-.86),Math.abs(u-(.38+R(77)*.24)))*6.5);return y+h*(1-H*(1-k*(.28+R(i>>2)*.34))-(R((i>>1)+40)>.7?.035:0)-R(i)*.03)};
    g.save();g.beginPath();g.moveTo(x,y+h);for(let i=0;i<=n;i++){const X=x+w*i/n,Y=top(i);g.lineTo(X,Y);if(i<n)g.lineTo(X+w/n*(.35+R(i+9)*.5),Y+(R(i+60)-.5)*h*.02)}g.lineTo(x+w,y+h);g.closePath();g.clip();g.drawImage(F,x,y,w,h);g.restore();
    /* the rest of it lies before the walls */
    if(w>9)for(let k=0,m=w>40?4:2;k<m;k++){const ti=this.ti(r.m==='wood'?k%3===2?'rock_small':'deadwood':k%2?'rock_small2':'rock_small');if(ti<0)continue;const u=(R(k+20)*2-1)*.42;Trees.drawTree(g,{d:ti,v:Math.floor(R(k+40)*8),s:(.55+R(k+30)*.5)*Settle.wide(o)/3*(1.25-c*.5),f:R(k+60)>.5?1:-1,cs:1,sn:0,x:r.x,y:r.y,u:R(k)},o.sx+u*w,o.sy-(1-Math.abs(u)*2)*w*.02-Math.abs(u)*w*.2,pc,0)}g.setTransform(1,0,0,1,0,0);
    /* and what grows there */
    const G=this.GREEN[Ruins.hab(r.x,r.y)]||this.GREEN.grass,N=Math.round(gr*(w>40?6:3));for(let k=0;k<N;k++){const ti=this.ti(G[Math.floor(R(k+5)*G.length)]);if(ti<0)continue;const u=R(k*3+11)*2-1,v=.35+R(k*7+3)*.65,sx=o.sx+u*w*.4*(1.15-v*.4),sy=o.sy-w*.21*(1-v)+ (1-Math.abs(u))*w*.03;Trees.drawTree(g,{d:ti,v:Math.floor(R(k+50)*8),s:(.8+R(k+70)*.6)*(o.big||1)*.95,f:R(k+90)>.5?1:-1,cs:1,sn:0,x:r.x,y:r.y,u:R(k)},sx,sy,pc,0)}g.setTransform(1,0,0,1,0,0);
    A.drawn.push([o,x/dpr,(y+h*(1-H))/dpr,(x+w)/dpr,o.sy/dpr])},
};
{const C=BuildArt.collect;BuildArt.collect=function(vis,x0,x1,y0,y1){C.apply(this,arguments);RuinArt.collect(vis,x0,x1,y0,y1)};const D=BuildArt.draw;BuildArt.draw=function(g,b,pc){if(b.rem)return RuinArt.draw(g,b,pc);return D.apply(this,arguments)}}
