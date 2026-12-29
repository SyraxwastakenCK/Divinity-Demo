/* ---- src/sim/strongholds.js ---- */
'use strict';
/* ===== Towers and forts in the open country are not made of air =====
   Until now only neglect and enemies brought them down. Now an earthquake shakes them, a whirlwind tears at them, a falling star
   breaks them, a wild fire takes the wooden ones, a landslide buries them and a giant walks through them. The harm goes off
   s.cond, which the men of the watch mend with timber from their town (Infra.keep); at nothing the place is a ruin.
   The player can also show a people such a place in a dream (Plans, group Order): their soldiers build it if they have any. */
Object.assign(Infra,{
  near(x,y,r){return Strategic.list.filter(s=>s.made&&s.post&&(s.post.x-x)**2+(s.post.y-y)**2<=(r+s.post.foot*.3)**2)},
  firm(s){const o=s.post,P=INFRA_WORKS[s.k][o.lv];return!!(P&&P.cost.stone)},
  harm(s,v,how,R){if(!s||!s.post||!(v>0)||!Strategic.list.includes(s))return;const t=Folk.tribes.get(s.by),was=s.cond==null?1:s.cond;if(s.post.prog<1){s.post.prog=Math.max(.02,s.post.prog-v);return}s.cond=was-v;this.stats.harmed=(this.stats.harmed||0)+1;
    const W1={quake:['shook','fell in the earthquake'],wind:['tore at','was torn apart by the whirlwind'],star:['broke','was crushed by the falling star'],fire:['burned at','burned down'],slide:['buried half of','was buried by the hillside'],giant:['trampled','was trampled by the giant']}[how]||['damaged','was destroyed'];
    if(s.cond<=0){this.stats.ruined++;for(const p of this.men(s))if(Math.random()<.35)Disaster.hurt(p,.3+Math.random()*.6,'buried in the ruins of a tower',R);if(t)Folk.event(t,Strategic.title(s).replace(/^the/,'The')+' of the '+t.name+' '+W1[1]+'.','war');this.remove(s,how==='fire'?1:0);return}
    if(t&&was>.6&&s.cond<=.6&&!(s.toldH>W.time-YEAR)){s.toldH=W.time;Military.note(t,({quake:'The earth',wind:'The whirlwind',star:'The falling star',fire:'Fire',slide:'The hillside',giant:'A giant'}[how]||'Something')+' '+W1[0]+' '+Strategic.title(s)+'; the men of the watch are mending it.')}},
  weatherAt:0,
  weather(){/* twice a second or so: fire and whirlwinds that are there now */
    if(Disaster.burn.size)for(const s of Strategic.list){if(!s.made||!s.post||this.firm(s))continue;const i=Disaster.idx(s.post.x,s.post.y);if(Disaster.burn.has(i)||Disaster.hotNear(i))this.harm(s,.035,'fire',null)}
    if(typeof Tempests!=='undefined')for(const T of Tempests.twist)for(const s of this.near(T.x,T.y,1.1)){if(s.twist===T.id)continue;s.twist=T.id;this.harm(s,(.35+.3*(T.s||1))*(this.firm(s)?.45:1),'wind',null)}},
  /* a tower or fort seen in a dream */
  dream(k,x,y){const n=Doings.nearest(x,y);if(!n||n.d>32)return'No people lives near enough.';const t=n.t,nm='The '+t.name;if(!t.mil||(t.era||1)<INFRA_WORKS[k][1].era||!this.can(t,k,1))return nm+' cannot build this yet.';if(Military.soldiers(t).length<4)return nm+' have too few soldiers to build and man it (4 needed).';
    if(this.sites(t).some(s=>!this.up(s)))return nm+' are building one already.';if(Strategic.list.some(s=>s.made&&Math.hypot(s.x-x,s.y-y)<6))return'Another one stands too near.';if(!this.pays(t,INFRA_WORKS[k][1]))return nm+' have no stone for it.';
    const s=this.spot(x,y,INFRA_WORKS[k][1].foot,2.2,t);if(!s||!Way.joined(t.camp.x,t.camp.y,s[0],s[1]))return'It does not fit there: choose free, dry, level ground they can walk to.';if(Divine.energy<3)return'Not enough divine energy (3 needed).';Divine.energy-=3;const o=this.begin(t,k,1,s[0],s[1],null,null);o.dreamt=1;return null}
});
Plans.SITES={site_tower:['tower','Watchtower in the country'],site_fort:['fort','Fort in the country']};Plans.LIST.Order.push(['site_tower',2],['site_fort',3]);
Plans.title=k=>Plans.SITES[k]?Plans.SITES[k][1]:SHELTER[k]?SHELTER[k].name:'';
{const P0=Plans.place;Plans.place=function(k,x,y){return this.SITES[k]?Infra.dream(this.SITES[k][0],x,y):P0.apply(this,arguments)};
 const Q0=Disaster.quake;Disaster.quake=function(x,y,r,I,R){const v=Q0.apply(this,arguments);for(const s of Infra.near(x,y,r)){const d=Math.hypot(s.post.x-x,s.post.y-y)/r;Infra.harm(s,I*.35*(1-d*.7)*(Infra.firm(s)?1:.6)*(.6+Math.random()*.8),'quake',R)}return v};
 if(Disaster.crater){const C0=Disaster.crater;Disaster.crater=function(x,y,r,R){const v=C0.apply(this,arguments);for(const s of Infra.near(x,y,r*2)){const d=Math.hypot(s.post.x-x,s.post.y-y);Infra.harm(s,d<r*1.2?1.1:.5,'star',R)}return v}}
 const T0=Titans.crush;Titans.crush=function(T,at){const v=T0.apply(this,arguments),P=at||T;for(const s of Infra.near(P.x,P.y,1))if(!(s.trod>W.time)){s.trod=W.time+2;Infra.harm(s,Infra.firm(s)?.3:.6,'giant',null)}return v};
 const L=WORLD_EVENTS&&WORLD_EVENTS.landslide;if(L){const B0=L.begin;L.begin=function(E){const v=B0.apply(this,arguments);for(const[x,y]of E.data.path||[])for(const s of Infra.near(x,y,1)){if(s.slid===E.id)continue;s.slid=E.id;Infra.harm(s,.4+Math.random()*.5,'slide',E)}return v}}
 let A=0;DV.on('worldReset',()=>{A=0});DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;A+=sd;if(A<.6)return;A=0;Infra.weather()})}

;
