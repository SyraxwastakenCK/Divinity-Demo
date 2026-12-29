/* The language of the game (src/ui/lang.js, docs/UI.md).   node tests/lang.js */
const L=require('./lib.js');let bad=0,n=0;const ok=(c,m,x)=>{n++;if(!c)bad++;console.log((c?'PASS ':'FAIL ')+m+(x!==undefined&&!c?'  '+JSON.stringify(x).slice(0,700):''))};
(async()=>{const o=await L.open({vp:{width:390,height:844},touch:true}),p=o.p;await L.world(p,{size:112,seed:'7',wildlife:true,humans:true});await L.years(p,1);
  const ev=(f,a)=>p.evaluate(f,a),wait=ms=>p.waitForTimeout(ms);await ev(()=>{Settings.v.saga='off';Settings.v.watch='none';Saga.cue=()=>false;speed=0;spd();HUD.queue=[]});
  const page=()=>ev(()=>[...document.querySelectorAll('#dock,#hud,#hud2,#alm,#hum,#trb')].filter(e=>e.offsetWidth).map(e=>e.innerText).join('\n'));
  let r=await ev(()=>({c:Dil.cur,l:document.documentElement.lang,s:!!window.DV_LANG_tr}));ok(r.c==='en'&&!r.s,'English unless something else is asked for, and nothing more is fetched',r);
  await ev(()=>{PeopleUI.open(Folk.list.find(q=>q.age>16&&q.tribe));Almanac.open('peoples')});await wait(300);const en=await page();
  /* what the world itself holds must not change */
  const mind=()=>ev(()=>JSON.stringify([[...Folk.tribes.values()].flatMap(t=>t.history.map(h=>h.text)).slice(-60),[...Folk.tribes.values()].map(t=>[t.name,t.camp&&t.camp.name,t.history.slice(-8)]),Folk.list.slice(0,40).map(p=>[p.name,p.life&&p.life.slice(-3)])]));const m0=await mind();
  const t0=Date.now();r=await ev(async()=>({ok:await Dil.set('tr',1),l:document.documentElement.lang,k:localStorage.getItem('divinity.lang'),d:Dil.D&&Dil.D.size}));ok(r.ok&&r.l==='tr'&&r.k==='tr'&&r.d>9000,'Turkish is fetched, shown and remembered',r);console.log('     changed in',Date.now()-t0,'ms');
  await wait(200);const tr=await page();ok(/Almanak/.test(tr)&&!/Almanac/.test(tr)&&tr!==en,'the page is in Turkish',tr.slice(0,300));
  ok(await mind()===m0,'the world and its chronicle stay as they were');
  /* every page of the almanac, without an error */
  const e0=o.errs.length;for(const k of await ev(()=>ALM_PAGES.map(x=>x[0]))){await ev(k=>Almanac.open(k),k);await wait(30)}ok(o.errs.length===e0,'every page of the almanac opens',o.errs.slice(e0,e0+2));
  r=await ev(()=>[...document.querySelectorAll('.alnav button,#alm nav button,#alm [role=tab]')].map(b=>b.textContent));const E=await ev(()=>ALM_PAGES.map(x=>x[1]).filter(s=>Dil.t(s)===s));ok(!E.length,'every page has a Turkish name',E);
  r=await ev(()=>ROLE_NAME&&Object.values(ROLE_NAME).filter(s=>Dil.t(s)===s));ok(!r.length,'so has every calling',r);
  r=await ev(()=>Object.values(Plans.LIST).flat().map(b=>b[0].replace(/_/g,' ')).filter(s=>s&&Dil.t(s)===s));ok(!r.length,'and every building',r);
  r=await ev(()=>Object.entries(SAGA).flatMap(([k,q])=>[q.n,...(q.v||[]).flat()]).filter(s=>typeof s==='string'&&Dil.t(s)===s));ok(!r.length,'the narrator\'s written lines are all in Turkish',r);
  /* the endings */
  const T=[['3 huts were left behind.','Geride 3 kulübe kaldı.'],['Vurvin Khusheve of Friltrumach 27','Friltrumachlı Vurvin Khusheve 27'],['13%','%13'],['The Oa Osan of Slemach moved to Fatos, because the land around Ulan was exhausted.','Slemachlı Oa Osan Fatos\'a göçtü, çünkü Ulan çevresindeki toprak tüken'],['Famine at Osan. It followed hard winter.','Osan yerinde açlık. Öncesinde: çetin kış.']];
  for(const[a,b]of T){r=await ev(a=>Dil.t(a),a);ok(b.endsWith('.')||!/tüken$/.test(b)?r===b||/kulübe/.test(b)&&/3 kulübe/.test(r):r.startsWith(b),'“'+a+'”',r)}
  r=await ev(()=>{const w=['Osan','Fatos','Ulan','Lori','Kemür'],k=['i','in','e','de','den','le','li'];return w.map(x=>k.map(e=>Dil.end(x,e,1)).join(' '))});
  ok(r[0]==="Osan'ı Osan'ın Osan'a Osan'da Osan'dan Osan'la Osanlı"&&r[1]==="Fatos'u Fatos'un Fatos'a Fatos'ta Fatos'tan Fatos'la Fatoslu"&&r[3]==="Lori'yi Lori'nin Lori'ye Lori'de Lori'den Lori'yle Lorili"&&/Kemür'ü Kemür'ün/.test(r[4]),'endings follow the sound of the name',r);
  /* what changes while it is shown */
  r=await ev(async()=>{const d=document.createElement('div');document.body.append(d);d.innerHTML='<b>Food</b> <span title="Close">Close</span>';await new Promise(r=>setTimeout(r,60));const a=d.textContent;d.firstChild.textContent='Water';await new Promise(r=>setTimeout(r,60));const b=d.textContent,c=Dil.src(d),t=d.lastChild.title;d.remove();return{a,b,c,t}});ok(/Yiyecek/.test(r.a)&&/Kapat/.test(r.a)&&/Su/.test(r.b)&&/Water/.test(r.c)&&r.t==='Kapat','new words are put into Turkish as they come, and the first ones are kept beside them',r);
  /* the Holy Book: translated before it is set into leaves, the first letter and the living pen too */
  r=await ev(async()=>{const S=Scripture;S.read();const B=S.one(),T=B.flatMap(c=>[c.t,c.am,...(c.ps||[]),...c.V.flatMap(v=>[v.x,S.com(v)])]).filter(Boolean),bad=T.filter(x=>!Dil.go(x,0)[1]);return{n:T.length,bad}});ok(r.n>9&&r.bad.length<=r.n*.01,'the verses of the Holy Book are in Turkish',r);console.log('     '+r.n+' texts, '+r.bad.length+' without words');
  r=await ev(async()=>{BookUI.open();const c=BookUI.M[0],v=c.V[0],w=Dil.t(v.x);BookUI.go({k:'ch',id:c.k});await new Promise(r=>setTimeout(r,700));const p=BookUI.t.querySelector('.vs'),q=p.cloneNode(true);q.querySelectorAll('.vn,.cm,sup,.rf').forEach(x=>x.remove());const n=BookUI.n;await new Promise(r=>setTimeout(r,200));BookUI.lay();const h=document.createElement('div');h.innerHTML=BookUI.verse(v,1,1);h.querySelectorAll('.vn,.cm,sup,.rf').forEach(x=>x.remove());
    BookUI.sq='yaratıl';BookUI.go({k:'find'});await new Promise(r=>setTimeout(r,700));const a=BookUI.t.textContent;BookUI.sq='creation';BookUI.found();const b=BookUI.t.querySelectorAll('.tr,.nl').length;BookUI.sq='';BookUI.close();const sq=s=>s.replace(/\s+/g,'');return{w:sq(w),x:sq(q.textContent),ink:sq(h.textContent),n,m:BookUI.n,a:a.slice(0,200),b}});
  ok(r.x===r.w&&r.ink===r.w,'the first verse and the pen write in Turkish',r);ok(/Yaratıl|yaratıl/.test(r.a)&&!/Nothing|hiçbir şey yazılmadı/.test(r.a),'the Book is searched by Turkish words',r);
  r=await ev(()=>[['hundred and twenty-first',0],['twenty-one',1]].map(([s,c])=>c?Dil.go(s,1)[0]:Dil.go(s,1)[0]));ok(r[0]==='yüz yirmi birinci'&&r[1]==='yirmi bir','numbers written as words',r);
  r=await ev(()=>Scripture.whole('And the hands of the Osan were blessed, and were blessed, and were not idle; it took four from among them from among them.'));ok(r==='And the hands of the Osan were blessed, and were not idle; it took four from among them.','a verse that was told twice into itself is made whole',r);
  /* nothing leaves the screen of a phone */
  await ev(()=>Almanac.close());for(const k of['make','settings']){await ev(k=>Menu.show&&Menu.show(),k);await ev(k=>Menu.go(k),k);await wait(250);r=await ev(()=>[...document.querySelectorAll('#menu button,#menu h1,#menu h2,#menu label')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.right>innerWidth+1}).map(e=>e.textContent));ok(!r.length,'menu page '+k+' fits a phone',r)}
  await ev(()=>Menu.hide());
  /* it does not slow the game */
  r=await ev(async()=>{const t=performance.now();let i=0;for(const c of [...Folk.tribes.values()].flatMap(t=>t.history).slice(-400)){Dil.C.delete(c.text);Dil.t(c.text||'');i++}return{i,ms:(performance.now()-t)/Math.max(1,i)}});ok(r.ms<4,'a sentence takes less than 4 ms the first time',r);console.log('     '+r.ms.toFixed(2)+' ms a sentence, '+r.i);
  /* and back */
  await ev(()=>{Almanac.open('peoples')});await wait(100);r=await ev(async()=>{await Dil.set('en',1);await new Promise(r=>setTimeout(r,150));const s=[...document.querySelectorAll('#dock,#alm,#hud')].map(e=>e.innerText).join('\n');return{t:/[ğşıİ]/.test(s),a:/Almanac/.test(s),k:localStorage.getItem('divinity.lang'),s:(s.match(/.*[ğşıİ].*/)||[''])[0]}});ok(!r.t&&r.a&&r.k==='en','English comes back whole',r);
  ok(!o.errs.length,'no errors on the page',o.errs.slice(0,3));console.log(n-bad+'/'+n);await o.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.stack.slice(0,600));process.exit(1)});
