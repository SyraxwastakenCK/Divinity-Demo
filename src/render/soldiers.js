/* ---- src/render/soldiers.js ---- */
'use strict';
/* ===== How soldiers are drawn (Phase 6.1) =====
   Soldiers are the drawn people of the game (people.js) in the dress of their kind (military.js dress). Here is what
   comes on top: a rider sits on the saddled horse of the animal set, whose walk carries both; a unit that drills or
   marches has its standard beside its commander, in the colour of its people; and a watch at a pass has a small fire with
   the people's pennant beside it. The place of a drill is the training ground (settlement pictures). */
const SoldierArt={
  G:new Map(),
  ghost(p){let h=this.G.get(p.id);if(!h){if(this.G.size>400)this.G.clear();h={sp:SPECIES.horse_saddled,spId:'horse_saddled',id:-9e6-p.id,g:{size:1.2},age:9,ph:p.ph||0,state:'idle',stT:9,hp:1,lunge:0,hit:0,anim:0,sex:'M'};this.G.set(p.id,h)}
    h.x=p.x;h.y=p.y;h.sx=p.sx;h.sy=p.sy;h.dk=p.dk;h.face=-p.face;h.vm=h.moving=p.moving;h.run2=p.run;h.wade=p.wade;h.anim=p.anim*1.15;return h},
  rider(g,p,pc){const own=typeof DesertSoldiers!=='undefined'&&DesertSoldiers.on?DesertSoldiers.seat(p):null,M=own?own.M:PeopleArt.spr[p.spr],D=own?own.D:CIV_SPRITES[p.spr];if(!M||!D)return false;const h=this.ghost(p);Animals.drawOne(g,h,pc);if(Animals.drawn.length&&Animals.drawn[Animals.drawn.length-1][0]===h)Animals.drawn.pop();
    const HH=beastH(h.sp)*1.095*pc*ANIMAL_SCALE,H=HUMAN.h*pc*ANIMAL_SCALE*.94,flip=p.face>0?1:-1,bob=p.moving?Math.abs(Math.sin(p.anim*.62))*HH*.035:Math.sin(vt*2+p.ph)*HH*.004;let l=M.length-1;while(l>0&&M[l].height<H)l--;const im=M[l],k=H/im.height/(D.k||1);
    /* the seat of the saddle on the horse, the hip of the man on it; his near leg hangs in the stirrup */
    const sx=p.sx+flip*HH*.085,sy=p.sy-HH*.645-bob,ax=D.ax*im.width,hip=im.height*.63,lean=(p.run?-.12:-.03)*flip+(p.lunge>0?-flip*.2*Math.sin(p.lunge/.35*Math.PI):0);
    g.setTransform(k*flip*.62,0,0,k*.62,sx-flip*HH*.03,sy);g.rotate(-.16);{const lx=D.leg?D.leg[0]*im.width:ax*.42,lw=D.leg?D.leg[1]*im.width:ax*.72;g.drawImage(im,lx,hip,lw,im.height-hip,-lw/2,-im.height*.02,lw,im.height-hip)}
    const c=Math.cos(lean),s=Math.sin(lean);g.setTransform(k*flip*c,k*flip*s,-k*s,k*c,sx,sy);g.drawImage(im,0,0,im.width,hip+im.height*.03,-ax,-hip,im.width,hip+im.height*.03);g.setTransform(1,0,0,1,0,0);
    if(Folk.sel===p.id){g.strokeStyle=Folk.tribes.get(p.tribe)?.color||'#e6bb62';g.lineWidth=Math.max(1.5,H*.025);g.beginPath();g.ellipse(p.sx,p.sy,HH*.5,HH*.15,0,0,6.283);g.stroke()}
    const w=im.width*k;PeopleArt.drawn.push([p,(sx-w/2)/dpr,(sy-H*.63)/dpr,(sx+w/2)/dpr,p.sy/dpr]);return true},
  /* the standard: a pole with a swallow-tailed cloth, held beside the commander */
  standard(g,p,t,pc){const H=HUMAN.h*pc*ANIMAL_SCALE;if(H<9)return;const f=p.face>0?1:-1,x=p.sx+f*H*.3,y=p.sy-(p.sol&&p.sol.mt?H*.4:0),top=y-H*1.55,w=H*.42,h=H*.4,wv=Math.sin(vt*3.1+p.id)*H*.03;
    g.setTransform(1,0,0,1,0,0);g.lineCap='round';g.strokeStyle='#2c1d10';g.lineWidth=Math.max(1.6,H*.04);g.beginPath();g.moveTo(x,y);g.lineTo(x,top);g.stroke();g.strokeStyle='#8a6236';g.lineWidth=Math.max(1,H*.022);g.beginPath();g.moveTo(x,y);g.lineTo(x,top);g.stroke();
    g.fillStyle=t.color;g.strokeStyle='rgba(20,14,8,.75)';g.lineWidth=Math.max(.8,H*.014);g.beginPath();g.moveTo(x,top+H*.03);g.quadraticCurveTo(x+f*w*.5,top+H*.03+wv,x+f*w,top+H*.05-wv);g.lineTo(x+f*w*.78,top+H*.05+h*.48);g.lineTo(x+f*w,top+H*.05+h-wv);g.quadraticCurveTo(x+f*w*.5,top+h+wv,x,top+h);g.closePath();g.fill();g.stroke();
    g.strokeStyle='rgba(255,244,214,.55)';g.lineWidth=Math.max(.7,H*.018);g.beginPath();g.moveTo(x+f*w*.1,top+h*.5+H*.015);g.lineTo(x+f*w*.7,top+h*.5+H*.02);g.stroke();g.fillStyle='#e8c874';g.beginPath();g.arc(x,top-H*.01,Math.max(1,H*.028),0,6.283);g.fill()},
  flags(p){const t=Folk.tribes.get(p.tribe),u=t&&Military.unit(t,p.sol.u);if(!u||u.cmd!==p.id||u.S.length<3)return null;return p.war&&p.war.side!=='hide'||p.state==='drill'?t:null},
  /* the watch fires: gathered with everything else that is sorted by depth */
  collect(vis,x0,x1,y0,y1){if(!Folk.tribes||typeof Strategic==='undefined')return;for(const t of Folk.tribes.values()){const M=t.mil;if(!M||!M.posts||!M.posts.length)continue;for(const o of M.posts){const s=Strategic.get(o.s);if(!s||s.road||s.x<x0||s.x>x1||s.y<y0||s.y>y1)continue;const n=Military.atPost(t,s).some(p=>p.sol.out.at);if(!n)continue;
        const f=s._post||(s._post={fire:1,t:null});if(!f.t||f.t.id!==t.id)f.t={id:t.id,color:t.color,fuel:.4,flag:0,camp:{x:s.x,y:s.y,since:W.time+1e9}};f.x=s.x+(s.made&&s.post?s.post.foot*.42:0);f.y=s.y+(s.made&&s.post?s.post.foot*.5:0);f.t.color=t.color;Animals.screen(f);vis.push(f)}}},
};
{const D0=PeopleArt.draw;PeopleArt.draw=function(g,p,pc){if(p.sol&&!p.fire&&!p.body){const t=SoldierArt.flags(p);if(t)SoldierArt.standard(g,p,t,pc);if(p.sol.mt&&p.state!=='sleep'&&SoldierArt.rider(g,p,pc))return}return D0.apply(this,arguments)};
 const C0=PeopleArt.collect;PeopleArt.collect=function(vis,x0,x1,y0,y1){C0.apply(this,arguments);SoldierArt.collect(vis,x0,x1,y0,y1)};
 const A0=Animals.drawOne;Animals.drawOne=function(g,a,pc){if(a.rider&&a.ani!==2)return;return A0.apply(this,arguments)}}

;
