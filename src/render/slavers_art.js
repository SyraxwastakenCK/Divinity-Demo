/* ---- src/render/slavers_art.js ---- */
'use strict';
/* ===== The slave master, the chain and the unfree =====
   Drawn by the player of this world (sixteen sheets); tools/slaveart/ made 40 movements of them (dist/assets_14.js, numbers in
   src/content/slavers_art.js). How they live is in src/sim/slavers.js.
   - The unfree (thralls of a people, and those on the road) wear their own pictures: they walk, stand, sit, eat, sleep, dig, hammer,
     lean on the pick and wipe their brow, as they really do in the simulation. Children keep the pictures of children, without a chain.
   - The master rides, gets off and on, holds the chain from the saddle, cracks the whip in the air, eats and sleeps by his fire.
   - The chain is alive: it runs from hand to hand between those who are really on it, sags between them and lies on the ground at night.
   Until the pictures are there (or without assets_14.js) everybody is drawn as before. */
const SlaveArt={
  A:SLAVE_ANIMS,Z:new WeakMap(),H:new Map(),hv:-1,U:HUMAN.h/200,on:!!(window.TREE_ASSETS&&TREE_ASSETS.beast_slm_walk),
  SIT:/^(chat|play|warm|sit|teach|tavern|rite|feast|vigil|mourn|chained|held|slcamp|storytell|sing|rest)$/,
  DIG:/^(dig|mine|mineGold|quarry|digClay|till|pan|sow|gather|harvest|tendField|reeds|bury)$/,HAM:/^(build|chop|craft|smith|carve|repair|mend)$/,
  /* which set of pictures: '' = the old ones */
  set(p){if(!this.on||p.fire||p.body||p.dead)return'';if(p.slv){const S=Slavers.get(p.slv);return S?(S.up||S.an&&S.an.k!=='whip')&&!p.ship?'smh':'smf':''}if((p.thrall||p.chain)&&p.age>=14&&!(p.sol&&p.war))return p.sex==='F'?'slf':'slm';return''},
  want(p,s){const st=p.state,A=this.A[s];
    if(s==='smh'){const S=Slavers.get(p.slv);if(S.an&&S.an.k!=='whip')return S.an.k;const c=S.C.length?'lead_':'ride_';return c+(p.moving?p.run?'run':'walk':'idle')}
    if(s==='smf'){const S=Slavers.get(p.slv);if(S.an&&S.an.k==='whip')return'whip';if(st==='sleep')return'sleep';if(p.moving)return p.run?'run':'walk';if(st==='slhold')return'pull';if(S.eat&&S.st==='camp')return'eat';return((vt/13|0)+p.id)%3===1?'idle2':'idle'}
    if(st==='sleep')return p.id%2?'sleep2':'sleep';if(p.moving)return'walk';if(p.chain){const S=Slavers.get(p.chain.s);if(S&&S.st==='camp'&&!S.up)return S.eat&&S.fed?'eat':['sit','sit2','sit3'][p.id%3];if(st==='held')return'sit2';return S&&S.st==='deal'&&p.id%3===0?'sit3':'idle'}
    if(st==='eat')return'eat';if(st==='slrest')return p.rk?'wipe':'lean';
    if(st==='build'){const b=p.fortW?null:p.inside?null:Settle.byId.get((Folk.tribes.get(p.tribe)||{}).project);return b&&b.prog<.25?'dig':'hammer'}
    if(this.DIG.test(st))return'dig';if(this.HAM.test(st))return'hammer';if(this.SIT.test(st)&&!p.wade)return['sit','sit2','sit3'][p.id%3];return'idle'},
  frame(Z,Q,p){if(!Q.fps||Q.go)return Math.floor(Z.ph*Q.n)%Q.n;const L=Q.o,n=L?L.length:Q.n;let f;if(Q.once){const S=p.slv&&Slavers.get(p.slv),a=S&&S.an;f=a?Math.min(n-1,Math.max(0,Math.floor((W.time-a.at)/a.T*n))):n-1}else f=((Math.floor((vt-Z.t)*Q.fps*(speed>1?Math.min(2.2,.7+speed*.3):1)+(p.id%7)*3)%n)+n)%n;return L?L[f]:f},
  SZ:{smfeat:.77,smfsleep:.9},   /* two of his pictures were drawn larger than the others */
  key(s,q){return'beast_'+s+'_'+q},
  /* the wrists, a hand with the end of the chain, or the foot on the ground: in pixels of the picture from where one stands */
  grip(s,q,Q,f){if(Q.hand)return Q.hand[f]||Q.hand[0];if(s==='smf')return q==='pull'?[38,-112]:[30,-104];if(/^sleep/.test(q))return[-34,-6];if(/^(sit|eat)/.test(q))return[20,-8];return[27,-119]},
  paint(g,p,pc,s){const q0=this.want(p,s),A=this.A[s];let Z=this.Z.get(p);if(!Z||Z.s!==s){Z={s,q:q0,t:vt,ph:p.ph?p.ph%1:0,x:p.x,y:p.y,lt:vt,fl:p.face>0?-1:1};this.Z.set(p,Z)}
    if(!Sheets.has(this.key(s,q0))){Sheets.need(this.key(s,q0));if(!Sheets.has(this.key(s,Z.q)))return false}else if(q0!==Z.q){Z.p=/^(mount|dismount)$/.test(q0)||/walk|run/.test(q0)&&/walk|run/.test(Z.q)?null:{q:Z.q,f:Z.f||0,t:vt};Z.q=q0;Z.t=vt}
    const q=Z.q,Q=A[q],Lk=s[1]==='l'&&SlaveLook.on?SlaveLook.of(p):null,k=pc*this.U*ANIMAL_SCALE*(s[2]==='h'||s[1]==='m'?1:PeopleArt.scale(p)*(Lk?Lk.h:1)),H=200*k,X=p.sx,Y=p.sy,dt=Math.min(.1,Math.max(0,vt-Z.lt));Z.lt=vt;if(H<4)return false;Sheets.need(this.key(s,q));
    {const mx=(p.x-Z.x-(p.y-Z.y))*ISO_C,my=(p.x-Z.x+p.y-Z.y)*ISO_C/2,m=Math.hypot(mx,my*1.5);if(Q.go&&m<4)Z.ph=(Z.ph+Math.min(dt*(p.run||p.state==='bolt'?3.6:3.1),m/(Q.go*1.1*k/(pc*ANIMAL_SCALE))))%1;Z.x=p.x;Z.y=p.y}
    const face=p.face>0?-1:1;Z.fl+=Math.max(-dt*9,Math.min(dt*9,face-Z.fl));const fx=(Z.fl<0?-1:1)*(.34+.66*Math.abs(Z.fl)),f=Z.f=this.frame(Z,Q,p),low=/^(sleep|sit|eat)/.test(q),hit=p.hit>0?Math.sin(vt*70)*H*.012*p.hit/.35:0;
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
    if(!p.wade){const[sw,sh,ox]=Light.shadowBox((s==='smh'?1.05:low?.62:.42)*H,0);g.globalAlpha=Light.alpha*.9;g.drawImage(TreeSprites.shadow,X-sw/2+ox,Y-sh*.3,sw,sh*.5);g.globalAlpha=1}
    if(Folk.sel===p.id){const t=Folk.tribes.get(p.tribe);g.strokeStyle=t?t.color:'#e6bb62';g.lineWidth=Math.max(1.5,H*.025);g.beginPath();g.ellipse(X,Y,H*(s==='smh'?.52:.24),H*(s==='smh'?.15:.08),0,0,6.283);g.stroke()}
    if(p.wade){g.save();g.beginPath();g.rect(X-H*2,Y-H*2,H*4,H*(s==='smh'?1.85:1.8));g.clip()}
    const oy=p.wade?H*.14:0,put=(q,f,al,T)=>{const Q=A[q];g.setTransform(fx*(Lk?Lk.w:1),0,0,1,X+hit,Y+oy);if(T)g.transform(T[0],0,0,T[1],T[2]*k,0);const r=Lk&&SlaveLook.put(g,s,q,Q,f,k,al,Lk)||Sheets.put(g,this.key(s,q),Q,f,k*(this.SZ[s+q]||1),al,0);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;return r};
    const u=Z.p?(vt-Z.p.t)/.18:1;if(u<1&&Sheets.has(this.key(s,Z.p.q))){put(Z.p.q,Z.p.f,1);put(q,f,Math.max(.05,u))}else{Z.p=null;Between.draw(p,s,q,f,Q,H,put)}if(p.wade)g.restore();
    if(p.carry>0&&s[1]==='l')PeopleArt.bundle(g,p,X+fx*H*.12,Y-H*.55,H);
    /* the pick strikes: chips fly */
    if(Q.hit!=null&&f===Q.hit&&Z.hf!==f&&pc>16&&speed<=3&&laws.fx!==0&&s[1]==='l'&&typeof FX!=='undefined'){const o=q==='dig'?.42:.5,sx=fx>0?1:-1;for(let i=0;i<3;i++)FX.hot(p.x+sx*o*.7+(Math.random()-.5)*.1,p.y-sx*o*.7+(Math.random()-.5)*.1,q==='dig'?.05:.55,{vh:.5+Math.random()*.7,vx:(Math.random()-.5)*.5,vy:(Math.random()-.5)*.5,g:-2.6,life:.35+Math.random()*.3,r:.018,col:q==='dig'?'#a88a62':'#d9c9a4',streak:0})}Z.hf=f;
    const w=H*(s==='smh'?.62:low?.34:.22),h=s==='smh'?H*1.45:low?H*.62:H;PeopleArt.drawn.push([p,(X-w)/dpr,(Y-h)/dpr,(X+w)/dpr,Y/dpr]);
    /* the chain to those before and behind, as soon as both are drawn */
    const S=Slavers.of(p);if(S&&S.C.length&&!p.ship){const G=this.grip(s,q,Q,f);this.link(g,S,p,X+fx*G[0]*k,Y+oy+G[1]*k,pc,/^(sleep|sit|eat)/.test(q)&&s[1]==='l')}return true},
  link(g,S,p,x,y,pc,low){if(this.hv!==vt){this.hv=vt;this.H.clear()}this.H.set(p.id,[x,y,low]);if(pc<7)return;
    const L=S.C.filter(i=>{const q=Folk.byId.get(i);return q&&q.chain&&!q.chain.run&&q.age>=14});const camp=S.st==='camp'&&!S.up;let i=p.slv?-1:L.indexOf(p.id);if(i<0&&!p.slv)return;
    for(const j of[i-1,i+1]){if(j<-1||j>=L.length||camp&&j===-1||camp&&i===-1||S.esc&&(i===-1||j===-1)&&!(S.esc.got&&p.slv))continue;const o=j===-1?S.p:L[j],B=this.H.get(o);if(!B)continue;this.draw(g,x,y,B[0],B[1],low&&B[2],pc)}},
  draw(g,x0,y0,x1,y1,low,pc){const d=Math.hypot(x1-x0,y1-y0);if(d>pc*5)return;const sag=low?pc*.02:Math.min(pc*.16,pc*.05+d*.09)+Math.sin(vt*2.1+x0*.01)*pc*.012,cx=(x0+x1)/2,cy=(y0+y1)/2+sag*2,w=Math.max(1,pc*.042);g.setTransform(1,0,0,1,0,0);g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(cx,cy,x1,y1);g.strokeStyle='rgba(18,16,18,.92)';g.lineWidth=w;g.stroke();
    if(pc>=12){const l=pc*.034;g.lineCap='butt';g.setLineDash([l,l*.8]);g.strokeStyle='#8d8f96';g.lineWidth=w*.55;g.stroke();g.setLineDash([l*.8,l]);g.lineDashOffset=-l;g.strokeStyle='#4b4a50';g.lineWidth=w*.4;g.stroke();g.setLineDash([]);g.lineDashOffset=0}},
  /* the fire of the night's halt */
  fires(f){for(const S of Slavers.list){if(S.st!=='camp'||S.up||!S.cx||W.time-S.at<2)continue;f(S)}},
  collect(vis,x0,x1,y0,y1){this.fires(S=>{if(S.cx<x0||S.cx>x1||S.cy<y0||S.cy>y1)return;const o=S._f||Object.defineProperty(S,'_f',{value:{fire:1,t:{id:-S.id-900,color:'#8a6a3a',flag:1,camp:{x:0,y:0,since:0}}},enumerable:false,writable:true})._f;o.x=S.cx;o.y=S.cy;o.t.fuel=.42;o.t.camp.x=S.cx;o.t.camp.y=S.cy;o.t.camp.since=W.time+1e9;Animals.screen(o);vis.push(o)})},
  glows(pc){this.fires(S=>{const x=Iso.sx(S.cx,S.cy),y=Iso.sy(S.cx,S.cy)-pc*.25,R=pc*(2.2+.2*Math.sin(vt*9+S.id));if(x<-R||x>cv.width+R||y<-R||y>cv.height+R)return;ctx.drawImage(Light.glowSprite('#ff9a48'),x-R,y-R,R*2,R*2)})},
  /* the crack of the whip */
  crack(p){if(typeof Sound==='undefined'||!Sound.c||Sound.c.state!=='running'||speed>4)return;const X=Iso.sx(p.x,p.y)/cv.width,z=Math.min(1,cam.z*W.K/40);if(X<-.2||X>1.2||z<.2)return;const pan=Math.max(-1,Math.min(1,(X-.5)*1.6)),t=Sound.c.currentTime;Sound.hit({f:5200,to:1500,type:'bandpass',q:.9,d:.07,a:.001,v:.34*z,pan,at:t,hall:1});Sound.hit({f:900,to:2600,type:'bandpass',q:2,d:.16,a:.09,v:.07*z,pan,at:t-.0})},
  tend(){if((this.tT||0)>vt)return;this.tT=vt+.3;for(const S of Slavers.list){const p=Slavers.man(S);if(!p)continue;if(S.an&&S.an.k==='whip'&&S.an!==this.wk&&(W.time-S.an.at)/S.an.T>.36){this.wk=S.an;this.crack(p)}const r=W.K*cam.z*dpr*26;if(!Iso.on(p.x,p.y,r))continue;const c=S.C.length?'lead_':'ride_',N=[['smh',c+'walk'],['smh',c+'idle'],['smh','dismount'],['smh','mount'],['smf','idle'],['smf','walk']];if(S.st==='camp')N.push(['smf','eat'],['smf','sleep']);if(S.esc||S.escT&&S.escT-W.time<20)N.push(['smf','whip'],['smh',c+'run']);if(S.st==='seize')N.push(['smf','pull'],['smh',c+'run']);for(const i of S.C){const q=Folk.byId.get(i);if(q&&q.age>=14){const s=q.sex==='F'?'slf':'slm';N.push([s,'walk'],[s,'idle']);if(S.st==='camp')N.push([s,['sit','sit2','sit3'][q.id%3]],[s,'eat'],[s,q.id%2?'sleep2':'sleep'])}}let n=0;for(const[s,q]of N){const k=this.key(s,q),z=Sheets.S[k];if(z){z.u=rt;if(!z.L&&!z.bad)n++}else if(n<4){Sheets.need(k,1);n++}}}},
};
{const D=PeopleArt.draw;PeopleArt.draw=function(g,p,pc){if(!p.fire&&!p.body&&(p.slv||p.thrall||p.chain)&&!(p.fireT&&vt-p.fireT<1.4)){const s=SlaveArt.set(p);if(s&&SlaveArt.paint(g,p,pc,s))return}return D.apply(this,arguments)};
 const C=PeopleArt.collect;PeopleArt.collect=function(vis,x0,x1,y0,y1){C.apply(this,arguments);SlaveLook.tend();if(Slavers.list.length){SlaveArt.tend();SlaveArt.collect(vis,x0,x1,y0,y1)}};
 const G=PeopleArt.glows;PeopleArt.glows=function(pc){G.apply(this,arguments);if(Slavers.list.length)SlaveArt.glows(pc)}}

;
