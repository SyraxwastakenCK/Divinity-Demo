/* ---- src/ui/panel.js ---- */
'use strict';
/* ===== Interface: toolbar tabs, tool/law panels and speed buttons, all generated from the DV registries ===== */
const rs=()=>String(Math.random()*1e6|0).padStart(6,'0'),cfg={size:864,type:'continents',seed:rs(),wildlife:true,humans:false},pn=$('#pn');
const seg=(o,cur,cb)=>{const w=el('div','seg');o.forEach(([v,t])=>{const b=el('button',v===cur?'on':'',t);b.onclick=()=>{cb(v);[...w.children].forEach(c=>c.classList.remove('on'));b.classList.add('on')};w.append(b)});return w};
/* a control and its name, kept together */
const lab=(t,e,c)=>{const w=el(e.tagName==='INPUT'?'label':'div','lab '+(c||''),'<span class="lb">'+t+'</span>');w.append(e);return w};
const curTab=()=>DV.tabs.find(t=>t.id===tab);

/* what is chosen here for the next world. The world that is played keeps its own cfg: it used to be written over by a touch on a size, and
   the next save then called a world of 432 cells one of 864 and could not be opened again */
let nextWorld=null;DV.on('worldReset',()=>{nextWorld=null});
function panel(){
  pn.innerHTML='';const d=curTab();
  if(d.sealed){pn.append(el('div','dim',d.sealed));return}
  if(d.render)d.render(pn);                                   // custom tab content (e.g. Life), followed by its tools
  if(d.kind==='creation'){const C=nextWorld||(nextWorld={size:cfg.size,type:cfg.type,seed:cfg.seed,wildlife:cfg.wildlife});
    const sd=el('input');sd.type='text';sd.value=C.seed;sd.oninput=()=>C.seed=sd.value;
    const dc=el('button','chip',Art.icon('star')+'Random seed'),go=el('button','gold',Art.icon('Creation')+' Generate world');dc.onclick=()=>{C.seed=rs();sd.value=C.seed};go.onclick=()=>{Object.assign(cfg,C);build()};
    const sw=el('button','chip',Art.icon('chest')+'Worlds: save / load');sw.onclick=()=>SaveUI.toggle();
    const wl=el('button','chip'+(C.wildlife?' on':''),Art.icon('paw')+'Wildlife');wl.title='Populate new worlds with wild animals';wl.onclick=()=>{C.wildlife=!C.wildlife;wl.classList.toggle('on')};
    pn.append(seg([[648,'Small'],[864,'Medium'],[1080,'Large']],C.size,v=>C.size=v),wl,seg([['islands','Islands'],['continents','Continents'],['pangaea','Pangaea']],C.type,v=>C.type=v),lab('Seed',sd),dc,go,sw);return}
  if(d.kind==='laws'){
    for(const l of DV.laws){
      if(l.type==='range'){const s=el('input');s.type='range';s.min=l.min;s.max=l.max;s.value=laws[l.id]/(l.scale||1);
        s.onchange=()=>{laws[l.id]=s.value*(l.scale||1);if(l.onChange)l.onChange(laws[l.id])};pn.append(lab(l.label,s,'lawr'))}
      else if(l.type==='choice'){const sg=el('div','seg');l.options.forEach((n,k)=>{const b=el('button',+laws[l.id]===k?'on':'',n);b.onclick=()=>{laws[l.id]=k;for(const c of sg.children)c.classList.remove('on');b.classList.add('on');if(l.onChange)l.onChange(k)};sg.append(b)});pn.append(lab(l.label,sg,'lawr'))}
      else{const b=el('button','chip law'+(laws[l.id]?' on':''),Art.icon(Look.LAW[l.id]||'scale')+'<span>'+l.label+'</span><i class="sw"></i>');b.setAttribute('role','switch');b.setAttribute('aria-checked',!!laws[l.id]);b.onclick=()=>{laws[l.id]=laws[l.id]?0:1;b.classList.toggle('on');b.setAttribute('aria-checked',!!laws[l.id]);if(l.onChange)l.onChange(laws[l.id])};pn.append(b)}
    }
    return}
  for(const t of d.tools){const b=Look.tile(Look.TOOL[t.id]||'star',t.label,(tool?tool.id:'hand')===t.id);b.title=t.label+': '+(t.hint||'');b.onclick=()=>{tool=t.inspect?null:t;panel();cv.style.cursor=tool?'crosshair':'grab'};pn.append(b)}
  if(tool){if(!tool.noBrush){const s=el('input');s.type='range';s.min=1;s.max=6;s.value=brush;s.oninput=()=>{brush=+s.value;if(tool.onBrush)tool.onBrush()};pn.append(el('span','lb',tool.brushLabel||'Brush'),s)}pn.append(el('div','dim',tool.hint||''))}
  else pn.append(el('div','dim',DV.INSPECT_HINT));
}
function tabs(){const t=$('#tabs');t.innerHTML='';DV.tabs.forEach(d=>{const b=el('button',d.id===tab?'on':'',d.id);b.onclick=()=>{tab=d.id;tool=null;cv.style.cursor='grab';tabs();panel()};t.append(b)})}
function spd(){const s=$('#sp');s.innerHTML='';[[0,'❙❙'],[1,'1x'],[2,'2x'],[5,'5x'],[10,'10x'],[20,'20x'],[50,'50x']].forEach(([v,t])=>{const b=el('button',v===speed?'on':'',t);b.onclick=()=>{speed=v;spd()};s.append(b)})}

;
