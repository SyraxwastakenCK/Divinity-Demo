/* Flowing movement of animals and people (src/render/smooth.js). node tests/smooth.js part [seed]
   a: every animal of the game in every movement, painted on a canvas of its own: how many different pictures, no jumps, feet keep to the ground, no error
   p: the people: legs, robes, breathing, gestures      s: pictures (SHOT=folder) */
const L=require('./lib.js');const part=process.argv[2]||'a',seed=process.argv[3]||'21',SH=process.env.SHOT||'';let bad=0,n=0;const T=(name,ok,x)=>{n++;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+' '+name+(x!==undefined?'  ['+JSON.stringify(x).slice(0,900)+']':''))};
(async()=>{const o=await L.open({dpr:part==='s'?2:1,vp:part==='s'?{width:1200,height:760}:{width:520,height:340}}),p=o.p;p.setDefaultTimeout(0);try{
 await L.world(p,{size:128,type:'pangaea',seed,wildlife:true,humans:true,opt:{tribes:3}});await p.evaluate(()=>{speed=0;W.time=Math.floor(W.time/DAY)*DAY+DAY*.35;
  /* a stage: one creature, painted by hand, the clock moved by a thirtieth of a second */
  window.ST={g:el('canvas').getContext('2d',{willReadFrequently:true}),near:f=>new Promise(r=>setTimeout(r,f))};ST.g.canvas.width=360;ST.g.canvas.height=300;
  ST.beast=(id,sx,age)=>{const a=Eco.list.find(q=>q.sp.id===id&&q.ani===1)||Eco.list.find(q=>q.ani===1);const b=Object.assign(Object.create(Object.getPrototypeOf(a)),a,{id:9e6+Math.random()*1e5|0,sp:SPECIES[id],spId:id,sex:sx||'M',ph:1.3,age:age!=null?age:SPECIES[id].mature*2,hp:1,x:40,y:40,face:-1,vm:0,run2:0,state:'idle',lunge:0,hit:0,alt:0,wade:0,anim:0,g:Object.assign({},a.g,{size:1}),hid:0,holy:0,myth:'',nestId:0});delete b._sm;delete b._an;b.breed='';if(b.sp.breeds)b.breed=Object.keys(b.sp.breeds)[0];return b};
  ST.paint=(q,pc)=>{const g=ST.g;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,360,300);q.sx=180;q.sy=240;(q.spr?PeopleArt:Animals).draw(g,q,pc)};
  ST.pix=()=>{const D=ST.g.getImageData(0,0,360,300).data,o=new Uint8Array(90*75);for(let y=0;y<75;y++)for(let x=0;x<90;x++){const i=(y*4*360+x*4)*4;o[y*90+x]=(D[i]+D[i+1]+D[i+2])/3*D[i+3]/255}return o};
  ST.dif=(a,b)=>{let s=0,m=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);s+=d;if(d>24)m++}return s/a.length}});
 if(part==='a'){
  const r=await p.evaluate(async HALF=>{const R={},v0=vt,ids=Object.keys(SPECIES).filter((id,i)=>i%2===Number(HALF)&&(ANIMAL_SPRITES[id]||SPECIES[id].anims||ANIMAL_ANIMS[id])&&!SPECIES[id].aqua&&!SPECIES[id].made);
   const mv={idle:q=>{},walk:q=>{q.vm=1;q.x+=.02*q.sp.h;q.anim+=.02*4.5;q.v=.6*q.sp.h},run:q=>{q.vm=1;q.run2=1;q.x+=.075*q.sp.h;q.anim+=.075*4.5;q.v=2.25*q.sp.h},eat:q=>{q.state='graze'},drink:q=>{q.state='drink'},sleep:q=>{q.state='sleep'}};
   for(const id of ids){const pc=130/SPECIES[id].h,S={};for(const m in mv){const q=ST.beast(id);if(q.sp.fly&&m==='run')continue;const set=()=>{q.vm=0;q.run2=0;q.state=m==='walk'||m==='run'?'wander':'idle'};
      /* let the pictures come */set();mv[m](q);for(let k=0;k<40;k++){vt+=1/30;ST.paint(q,pc);if(k%6===5)await ST.near(25)}
      let P=null,ch=0,mx=0,sum=0;for(let i=0;i<45;i++){vt+=1/30;set();mv[m](q);ST.paint(q,pc);const a=ST.pix();if(P){const d=ST.dif(P,a);if(d>.004)ch++;if(d>mx){mx=d;S.w=S.w||{};S.w[m]=[i,q._sm&&q._sm.k,q._sm&&q._sm.p&&q._sm.p.k]}sum+=d}P=a}
      let ink=0;for(const v of P)if(v>8)ink++;S[m]=[ch,+mx.toFixed(2),+(sum/44).toFixed(2),ink,(q._sm&&q._sm.k||'').slice(0,1)]}R[id]=S}
   vt=v0;return R},process.env.HALF||0);
  for(const id in r)console.log(id.padEnd(16),Object.entries(r[id]).filter(e=>e[0]!=='w').map(([m,v])=>m+' '+v.join('/')).join('   '));
  const E=Object.entries(r).flatMap(([id,S])=>Object.entries(S).filter(e=>e[0]!=='w').map(([m,v])=>[id,m,...v,JSON.stringify(S.w&&S.w[m])]));
  T('every animal is there in every movement',E.every(e=>e[5]>60),E.filter(e=>e[5]<=60));
  T('walking and running show a new picture at nearly every moment',E.filter(e=>e[1]==='walk'||e[1]==='run').every(e=>e[2]>=20),E.filter(e=>(e[1]==='walk'||e[1]==='run')&&e[2]<20).map(e=>e.slice(0,3)));
  T('standing, grazing, drinking and sleeping live too',E.filter(e=>e[1]!=='walk'&&e[1]!=='run').every(e=>e[2]>=12),E.filter(e=>e[1]!=='walk'&&e[1]!=='run'&&e[2]<12).map(e=>e.slice(0,3)));
  const LIM=e=>e[0]==='camel'&&e[1]==='eat'?8/* the long neck goes down in one movement: the one known exception */:Math.max(3.4,e[4]*5);
  T('nothing jumps: no change is far greater than the usual one',E.every(e=>e[3]<LIM(e)),E.filter(e=>e[3]>=LIM(e)).map(e=>[...e.slice(0,5),e[7]]));
 }
 if(part==='p'){
  const r=await p.evaluate(async()=>{const R={},v0=vt;const p0=Folk.list.find(q=>q.age>18),ids=Object.keys(CIV_SPRITES).filter(k=>CIV_SPRITES[k].k==='p');let slow=0;
   const mv={idle:q=>{q.state='idle'},walk:q=>{q.moving=1;q.x+=.022;q.anim+=.022*7},run:q=>{q.moving=1;q.run=1;q.x+=.055;q.anim+=.055*7},sleep:q=>{q.state='sleep'}};
   for(const id of ids){const S={};for(const m in mv){const q=Object.assign(Object.create(Object.getPrototypeOf(p0)),p0,{id:8e6+Math.random()*1e5|0,spr:id,age:30,x:40,y:40,face:1,ph:1.3,moving:0,run:0,state:'idle',lunge:0,hit:0,wade:0,carry:0,kids:[],trade:null,anim:0,nb:0,rg:0,slv:null,sol:null,war:null});delete q._sm;delete q._an;delete q._ge;
      const paint=PeopleArt.draw;const set=()=>{q.moving=0;q.run=0;q.state='idle'};for(let k=0;k<(id.startsWith('tribe')||id.startsWith('desert')?36:6);k++){vt+=1/30;set();mv[m](q);ST.paint(q,110);if(k%6===5)await ST.near(20)}
      let P=null,ch=0,mx=0,sum=0;for(let i=0;i<30;i++){vt+=1/30;set();mv[m](q);ST.paint(q,110);const a=ST.pix();if(P){const d=ST.dif(P,a);if(d>.004)ch++;mx=Math.max(mx,d);sum+=d}P=a}let ink=0;for(const v of P)if(v>8)ink++;S[m]=[ch,+mx.toFixed(2),+(sum/29).toFixed(2),ink]}R[id]=S}
   vt=v0;return R});
  const E=Object.entries(r).flatMap(([id,S])=>Object.entries(S).map(([m,v])=>[id,m,...v]));console.log(E.slice(0,12).map(e=>e.join(' ')).join('\n'));
  T('everyone is there in every movement',E.every(e=>e[5]>110),E.filter(e=>e[5]<=110));T('walking and running flow',E.filter(e=>/walk|run/.test(e[1])).every(e=>e[2]>=20),E.filter(e=>/walk|run/.test(e[1])&&e[2]<20).map(e=>e.slice(0,3)));
  T('standing people breathe',E.filter(e=>e[1]==='idle').every(e=>e[2]>=12),E.filter(e=>e[1]==='idle'&&e[2]<12).map(e=>e.slice(0,3)));T('nothing jumps',E.every(e=>e[3]<Math.max(3.4,e[4]*5)),E.filter(e=>e[3]>=Math.max(3.4,e[4]*5)).map(e=>e.slice(0,5)));
 }
 if(part==='c'){console.log((await p.evaluate(async()=>{const q=ST.beast('camel'),pc=130/q.sp.h,o=[];let P=null;for(let i=0;i<230;i++){vt+=1/30;q.state='graze';ST.paint(q,pc);if(i%6===5)await ST.near(25);const a=ST.pix(),d=P?ST.dif(P,a):0;P=a;const M=q._sm||{};o.push([i,M.k,M.f,q._an&&q._an.seq,q._an&&q._an.rev,M.p&&M.p.k,d.toFixed(2)].join(' '))}return o})).filter((x,i,a)=>+x.split(' ').pop()>1.5||a[i+1]&&+a[i+1].split(' ').pop()>1.5).join('\n'))}
 if(part==='legs'){await p.setViewportSize({width:1900,height:1150});await p.evaluate(async()=>{speed=0;const c=el('canvas');c.id='show';c.width=1900;c.height=1150;c.style.cssText='position:fixed;left:0;top:0;width:1900px;height:1150px;z-index:99999;background:#a9c79a';document.body.append(c);const g=c.getContext('2d');g.fillStyle='#a9c79a';g.fillRect(0,0,1900,1150);g.font='9px sans-serif';g.fillStyle='#000';let i=0;for(const k in PEOPLE_RIG){if(PEOPLE_RIG[k][0]!==1)continue;const M=PeopleArt.spr[k];if(!M)continue;SoftPeople.bake('~'+k+'_walk',k,'walk');const A=SoftPeople.A['~'+k+'_walk'],s=Sheets.S['~'+k+'_walk'].L[0];const X=(i%15)*126,Y=(i/15|0)*188;for(const [j,f] of [[0,0],[1,5]])g.drawImage(s,f%4*A.w,(f/4|0)*A.h,A.w,A.h,X+j*62-(A.w-62)/2,Y+14,A.w,A.h);g.fillText(k,X+4,Y+10);i++}});await p.screenshot({path:SH+'/legs.png'})}
 if(part==='t'){   /* a living town: what a picture costs, how much is held, a photograph */
  await p.setViewportSize({width:1200,height:760});const r=await p.evaluate(async()=>{const t=[...Folk.tribes.values()].sort((a,b)=>b.members.size-a.members.size)[0];for(let i=0;i<90;i++)Folk.spawn(t,i%2?'M':'F',18+i%40,{x:t.x+(i%10)-5,y:t.y+(i/10|0)-4});t.era=3;for(const q of Folk.member(t)){q.inside=0;q.sprRole="";Folk.dress(q,t)}const q0=Folk.member(t).sort((a,b)=>b.id-a.id)[0];cam.tx=cam.x=q0.x*W.K;cam.ty=cam.y=q0.y*W.K;cam.tz=cam.z=50/W.K;speed=1;await new Promise(r=>setTimeout(r,9000));const c=()=>{let a=0,n=0;const D=PeopleArt.draw;for(let i=0;i<1;i++){const x=performance.now();for(const q of Folk.member(t)){if(q.sx==null)continue;PeopleArt.draw(ctx,q,W.K*cam.z*dpr);n++}a+=performance.now()-x}return[a,n]};const a=[];for(let i=0;i<20;i++){vt+=.03;a.push(c());await new Promise(r=>setTimeout(r,30))}for(let i=0;i<3;i++){Sheets.tT=0;Sheets.tend();await new Promise(r=>setTimeout(r,400))}Saga.close&&Saga.close();return{re:Object.values(Sheets.S).filter(s=>s.L&&!s.L[0]).length,ms:a.map(x=>x[0]).sort((x,y)=>x-y)[10],n:a[0][1],px:Sheets.px/1e6,sheets:Object.keys(Sheets.S).length,soft:Object.keys(Sheets.S).filter(k=>k[0]==='~').length}});console.log(JSON.stringify(r));await p.screenshot({path:(SH||'.')+'/town.png'})}
 if(part==='s'){
  await p.evaluate(async()=>{const c=el('canvas');c.id='show';c.width=2400;c.height=1520;c.style.cssText='position:fixed;left:0;top:0;width:1200px;height:760px;z-index:99999;background:#bcc4b4';document.body.append(c);window.SHG=c.getContext('2d')});
  const go=async(name,list,ph)=>{await p.evaluate(async([list,ph])=>{const g=SHG;for(let r=0;r<16;r++){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,2400,1520);let i=0;const p0=Folk.list.find(q=>q.age>18);window.SW=[];
     for(const [id,m] of list){for(let k=0;k<8;k++){const pp=!!CIV_SPRITES[id],q=pp?Object.assign(Object.create(Object.getPrototypeOf(p0)),p0,{id:8e6+k,spr:id,age:30,x:40,y:40,face:1,ph:1.3,kids:[],trade:null,carry:0,wade:0,lunge:0,hit:0,nb:0,rg:0,slv:null,sol:null,war:null}):ST.beast(id);
        delete q._sm;delete q._an;delete q._ge;const mv=m==='walk'||m==='run';q.moving=q.vm=mv?1:0;q.run=q.run2=m==='run'?1:0;q.state=mv?'wander':m;const S=Smooth.state(q);S.ph=k/8;S.x=q.x;S.y=q.y;q.anim=k*2;q.sx=150+k*300;q.sy=170+(i*190);(pp?PeopleArt:Animals).draw(g,q,pp?125:150/q.sp.h)}i++}
     await ST.near(r<12?60:350);vt+=.3}},[list,ph]);await p.screenshot({path:SH+'/'+name+'.png'})};
  await go('people1',[['farmer_m','walk'],['farmer_m','run'],['knight_m','walk'],['villager_f','walk'],['king_m','walk'],['spearman_m','run'],['hunter_f','walk']]);
  await go('people2',[['tribe_wolf_m','walk'],['tribe_wolf_m','idle'],['peasant_m','idle'],['noble_f','walk'],['monk_m','run'],['militia_m','walk'],['merchant_m','walk']]);
  await go('people3',[['spearman_m','walk'],['guard_m','walk'],['king2_m','walk'],['wanderer_m','walk'],['blacksmith_m','walk'],['militia_m','run'],['villager_f','walk']]);
  await go('beasts1',[['cow','walk'],['horse_spotted','run'],['sheep','graze'],['pig','walk'],['rabbit','run'],['brown_bear','walk'],['deer','walk']].filter(x=>1));
 }
 T('no errors',!o.errs.length,o.errs.slice(0,4));
}catch(e){console.log('ERROR',e);bad++}finally{await o.close()}console.log(bad?'FAILED '+bad:'ALL '+n+' PASSED');process.exit(bad?1:0)})();
