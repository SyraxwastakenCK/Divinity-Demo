/* ---- src/sim/doings.js ---- */
'use strict';
/* ===== What people do, and why: a place to add to it =====
   people.js decides what a person does by need: water, food, warmth, sleep, then work. The systems after it (minds,
   leisure, plots, outlaws, curses...) add their own doings here instead of writing into that one long list:
     Doings.add(state,{name, commit, work(p,t,dt), why(p,t), sit})   a new activity
     Doings.drive(f)   f(p,t,c) asked first, before the body's needs; returns true when it has decided (a prisoner, a
                       madman, someone the god leads by the hand)
     Doings.idea(f)    f(p,t,c) asked when the body has what it needs and work has not begun; returns true when taken up
     Doings.wild(f)    f(p,c) for people without a tribe */
const DOINGS={};
const Doings={
  drives:[],ideas:[],wilds:[],
  /* 'gray wolf' -> 'gray wolves' */
  many(n){n=String(n).toLowerCase();if(/(deer|sheep|bison|fish|boar|moose|elk|swine|salmon|trout|caribou|reindeer)$/.test(n))return n;const o={goose:'geese',mouse:'mice',ox:'oxen',wolf:'wolves',calf:'calves'};for(const k in o)if(n===k||n.endsWith(' '+k))return n.slice(0,-k.length)+o[k];return/[^aeiou]y$/.test(n)?n.slice(0,-1)+'ies':/(s|x|z|ch|sh)$/.test(n)?n+'es':n+'s'},
  add(st,o){DOINGS[st]=o;FOLK_STATE[st]=o.name;COMMIT[st]=o.commit||0;return o},
  drive(f){this.drives.push(f)},idea(f){this.ideas.push(f)},wild(f){this.wilds.push(f)},
  /* nobody's servant at the moment: not in a war, on a road, at sea, in a cell... */
  free(p){return!!p&&!p.dead&&!p.war&&!p.trade&&!p.ship&&!p.trip&&!p.away&&!p.refuge&&!p.crew&&!p.pilgrim&&!p.brk&&!p.jail&&!p.posse&&!p.led&&!p.risen&&!p.trap&&p.role!=='infant'&&p.state!=='carried'},
  pick(A){return A[Math.floor(Math.random()*A.length)]},
  /* one of a list by weight f(x) */
  weigh(A,f){let s=0;const w=A.map(x=>{const v=Math.max(0,f(x));s+=v;return v});if(!s)return null;let r=Math.random()*s;for(let i=0;i<A.length;i++){r-=w[i];if(r<=0)return A[i]}return A[A.length-1]},
  /* dry standing room near a place */
  spot(x,y,r0,r1){for(let k=0;k<18;k++){const a=Math.random()*6.283,r=r0+Math.random()*Math.max(.01,r1-r0),X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r*.8;if(Folk.ok(X,Y)&&!(Eco.Wet&&Eco.Wet[(Y|0)*W.N+(X|0)]))return[X,Y]}return null},
  has(t,k){return Settle.of(t).find(b=>b.kind===k&&b.done&&!b.abandoned&&!b.gone)},
  lasting(t){return!!t&&!t.moving&&(t.camp.kind==='village'||t.camp.kind==='permanent')},
  nearest(x,y,f){let b=null,d=1e9;for(const t of Folk.tribes.values()){if(f&&!f(t))continue;const q=Math.hypot(t.camp.x-x,t.camp.y-y);if(q<d){d=q;b=t}}return b&&{t:b,d}},
  he(p){return p.sex==='F'?'she':'he'},his(p){return p.sex==='F'?'her':'his'},him(p){return p.sex==='F'?'her':'him'},
  /* a tale worth telling once a while: keeps the chronicle from repeating itself */
  say(t,key,every,txt,kind){const S=t.saidAt||(t.saidAt={});if(W.time-(S[key]||-1e9)<every)return false;S[key]=W.time;Folk.event(t,txt,kind||'life');return true},
};
{const D=Folk.decide;Folk.decide=function(p){if(p.war)return;const t=this.tribes.get(p.tribe);
   if(!p.dead&&p.role!=='infant'&&this.ctx){const c=this.lctx(this.idx(p));for(const f of Doings.drives)if(f(p,t,c))return}return D.call(this,p)};
 const G=Folk.wander;Folk.wander=function(p){if(!p.dead&&p.role!=='infant'&&this.ctx){const c=this.lctx(this.idx(p));for(const f of Doings.wilds)if(f(p,c))return}return G.call(this,p)};
 const P=Psyche.decide;Psyche.decide=function(p,t,c){if(P.call(this,p,t,c))return true;if(Doings.free(p)&&p.age>=5)for(const f of Doings.ideas)if(f(p,t,c))return true;return false};
 const K=Folk.work;Folk.work=function(p,dt){const d=DOINGS[p.state];if(d){if(d.work)d.work(p,this.tribes.get(p.tribe)||null,dt);else if(p.stT>(d.commit||8))this.done(p);return}return K.call(this,p,dt)};
 const Y=Psyche.why;Psyche.why=function(p){const d=DOINGS[p.state];if(d&&d.why&&!p.war){const s=d.why(p,Folk.tribes.get(p.tribe));if(s)return s}return Y.call(this,p)}}
/* the drawing learns which of them are done sitting */
DV.on('worldReset',()=>{if(typeof SIT_STATES!=='undefined')for(const k in DOINGS)if(DOINGS[k].sit)SIT_STATES[k]=1});

;
/* the builders of a wide wall stay out there (fort.js) */
Doings.drive((p,t,c)=>p.gangT&&t?Fort.gang(p,t,c):false);

{const S=Folk.set,OTHER=/^(harvest|tendField|sow|till|gather|sticks|pots|delve|court|tryst|sing|ball|dice|market|fletch|drill|chop|quarry|play|chat|rite|cook)$/;
 Folk.set=function(p,st){if(p.gangT>W.time&&OTHER.test(st)&&p.hunger<.6&&!p.war&&(p.state==='build'||p.state==='idle'||p.state==='sleep')){const t=this.tribes.get(p.tribe);if(t&&t.camp&&t.fort&&!t.fort.done&&(p.state==='build'||Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>8))return}
  return S.apply(this,arguments)}}
