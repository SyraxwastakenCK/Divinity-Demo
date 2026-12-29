/* ---- src/ui/save_ui.js ---- */
'use strict';
/* ===== The shelf of worlds: save, load, keep as a file (src/sim/savegame.js) ===== */
DV.addLaw({id:'autosave',label:'Autosave',type:'toggle',value:1});
const SaveUI={
  open(){let d=$('#saves');if(!d){d=el('div','g');d.id='saves';document.body.append(d)}d.hidden=false;this.render()},
  close(){const d=$('#saves');if(d)d.hidden=true},
  toggle(){const d=$('#saves');d&&!d.hidden?this.close():this.open()},
  note(t,bad){let n=$('#svn');if(!n){n=el('div','');n.id='svn';document.body.append(n)}n.textContent=t;n.className=bad?'bad on':'on';clearTimeout(this.nt);this.nt=setTimeout(()=>n.className='',bad?5000:2200)},
  ago(t){const m=(Date.now()-t)/6e4;return m<1?'just now':m<60?Math.round(m)+' min ago':m<1440?Math.round(m/60)+' h ago':new Date(t).toLocaleDateString()},
  async run(f,ok){if(this.wait)return;this.wait=1;try{const r=await f();if(ok)this.note(typeof ok==='function'?ok(r):ok);return r}catch(e){console.warn(e);this.note(e&&e.name==='QuotaExceededError'?'There is no room left in this browser. Delete an old world or save to a file.':'That did not work: '+(e&&e.message||e),1)}finally{this.wait=0}},
  async render(){const d=$('#saves');if(!d||d.hidden)return;d.innerHTML='';const h=el('div','svh','<b>Worlds</b>'),x=el('button','chip','Close');x.onclick=()=>this.close();h.append(x);d.append(h);
    const now=W&&Folk.cells,row=el('div','row');const inp=el('input');inp.type='text';inp.maxLength=40;inp.placeholder='Name of this world';inp.value=this.name||'';inp.oninput=()=>this.name=inp.value;
    const sv=el('button','gold','Save world'),fl=el('button','chip','Save to a file'),op=el('button','chip','Open a file'),fi=el('input');fi.type='file';fi.accept='.json,application/json';fi.style.display='none';
    sv.onclick=()=>this.run(()=>SaveGame.save(this.name||('World '+cfg.seed+', '+Folk.when())),m=>m?'Saved ('+(m.size/1048576).toFixed(1)+' MB)':'').then(()=>this.render());
    fl.onclick=()=>this.run(()=>SaveGame.file(),n=>n?'World kept as '+n:'Not saved');op.onclick=()=>fi.click();fi.onchange=()=>fi.files[0]&&this.run(()=>SaveGame.enter(fi.files[0]),'World opened').then(()=>this.close());row.append(inp,sv,fl,op,fi);d.append(row);
    const box=el('div','svl');d.append(box);const L=await SaveGame.list();if(!L){box.append(el('div','dim','This browser does not let the game keep worlds here. Use "Save to a file" instead.'));return}
    if(!L.length)box.append(el('div','dim','No worlds kept yet. The game also saves by itself every five minutes of play.'));
    for(const m of L){const c=el('div','svc'),i=m.info||{};if(m.thumb){const im=el('img');im.src=m.thumb;im.alt='';c.append(im)}
      const t=el('div','svt');const b=el('b');b.textContent=m.name;t.append(b,el('span','dim',i.when+' &middot; '+i.people+' people, '+i.tribes+' tribes, '+i.animals+' animals<br>'+this.ago(m.at)+' &middot; '+(m.size/1048576).toFixed(1)+' MB'));c.append(t);
      const a=el('div','sva'),lo=el('button','chip','Load'),de=el('button','chip','Delete');lo.onclick=()=>this.run(()=>SaveGame.load(m.id),'Welcome back').then(()=>this.close());
      de.onclick=()=>{if(de.dataset.s){this.run(()=>SaveGame.remove(m.id)).then(()=>this.render())}else{de.dataset.s=1;de.textContent='Sure?';setTimeout(()=>{de.dataset.s='';de.textContent='Delete'},2500)}};a.append(lo,de);c.append(a);box.append(c)}},
};

;
