import {mountScene,sceneHTML} from './ray-view.js?v=1';
import {rayWords} from './ray-words.js?v=1';
import {distances,lensModel,outerImage} from './cosmic-physics.js?v=1';
import {renderSky,frameFor} from './cosmic-image.js?v=1';
import {words} from './cosmic-text.js?v=1';
const refs=[
 ['Schneider, Ehlers & Falco (1992) · Gravitational Lenses','https://doi.org/10.1007/978-3-662-03758-4'],
 ['Narayan & Bartelmann (1996) · Lectures on Gravitational Lensing, §§ 2–3','https://arxiv.org/abs/astro-ph/9606001'],
 ['Hogg (1999) · Distance Measures in Cosmology, §§ 4–6','https://arxiv.org/abs/astro-ph/9905116'],
 ['Navarro, Frenk & White (1997) · ApJ 490, 493','https://arxiv.org/abs/astro-ph/9611107'],
 ['Bartelmann (1996) · A&A 313, 697, Eqs. 2.8–2.10','https://arxiv.org/abs/astro-ph/9602053'],
 ['Umetsu et al. (2016) · CLASH, ApJ 821, 116','https://arxiv.org/abs/1507.04385'],
 ['Kormendy & Ho (2013) · ARA&A 51, 511','https://arxiv.org/abs/1304.7762'],
 ['Bozza (2002) · Phys. Rev. D 66, 103001','https://arxiv.org/abs/gr-qc/0208075'],
 ['Bartelmann (2010) · Gravitational Lensing, §§ 1–2','https://arxiv.org/abs/1010.3829'],
 ['Merten et al. (2015) · CLASH, ApJ 806, 4','https://arxiv.org/abs/1404.1376']
];
function cite(...indices){
 return '<span class="cx-refs">'+indices.map(n=>{
  const [title,url]=refs[n-1];
  return `<a target="_blank" rel="noopener" title="${title}" href="${url}">[${n}]</a>`;
 }).join(' ')+'</span>';
}
const defaults={kind:'halo',halo:8,bh:10,concentration:4,x:.94,y:0,size:1.05,guide:false,same:false};
const limits={halo:[1,20,.05],bh:[6,10,.01],concentration:[2.5,6,.05],x:[-2,2,.01],y:[-2,2,.01],size:[.2,2,.01]};
const clip=(k,v)=>Math.max(limits[k][0],Math.min(limits[k][1],v));
const mass=p=>p.kind==='halo'?p.halo*1e14:10**p.bh;
function read(){
 const query=new URLSearchParams(location.search),p={...defaults};
 if(query.get('cl_kind')==='bh')p.kind='bh';
 for(const k of Object.keys(limits))if(query.has('cl_'+k)&&Number.isFinite(+query.get('cl_'+k)))p[k]=clip(k,+query.get('cl_'+k));
 for(const k of ['guide','same'])p[k]=query.get('cl_'+k)==='1';
 return p;
}
function pair(t,interactive){
 return `<div class="cx-pair"><figure><figcaption>${t.before}</figcaption><canvas data-sky="left" ${interactive?'tabindex="0" aria-describedby="cxMove"':''} role="img" aria-label="${t.before}"></canvas></figure><figure><figcaption>${t.after}</figcaption><canvas data-sky="right" role="img" aria-label="${t.after}"></canvas></figure></div>`;
}
function paint(host,p,model,frame,res){
 for(const side of ['left','right'])renderSky(host.querySelector('[data-sky="'+side+'"]'),frame[side],p,side==='right'?model:null,res,true);
}
export function explainLens(host,lang){
 const t=words(lang),p={...defaults,lang},m=lensModel('halo',mass(p));
 host.innerHTML=`<h3>${t.intro}</h3><p>${t.simple} ${cite(1,2)}</p><p>${t.bridge} ${cite(5,8)}</p>
 ${pair(t,false)}<p class="cx-small">M<sub>200c</sub> = 8 × 10¹⁴ M☉ · c<sub>200c</sub> = 4. ${t.fit}</p>
 <a class="cx-next" href="?experiment=cosmic&amp;lang=${lang}">${t.next} →</a>`;
 paint(host,p,m,frameFor(p,m),530);
}
function notation(text){
 return text.replaceAll('ρₛ','ρ<sub>s</sub>').replaceAll('c₂₀₀c','c<sub>200c</sub>').replace(/([βαθ])⃗/gu,'<span class="cx-vec">$1</span>').replaceAll('θᴇ','θ<sub>E</sub>').replaceAll('M₂D','M<sub>2D</sub>').replaceAll('Dₗ','D<sub>l</sub>').replaceAll('r₂₀₀c','r<sub>200c</sub>').replaceAll('rₛ','r<sub>s</sub>');
}
const fraction=(n,d)=>`<span class="cx-frac"><span>${n}</span><span>${d}</span></span>`;
function theory(t,fmt,v){
 const {Dl,Ds,Dls}=distances;
 return `<article id="cosmicTheory" class="cx-prose">
 <h2>${t.story}</h2><p>${t.rays} ${cite(1,2)}</p><p>${t.scale} ${cite(1,2,8)}</p>
 <h3>${v.why}</h3><p>${v.explain} ${cite(1,2)}</p><p>${v.model} ${cite(2,9)}</p>
 <h3>${t.why}</h3><p>${notation(t.ring)} ${cite(2)}</p>
 <h3>${t.flux}</h3><p>${t.brightness} ${cite(1,2)}</p>
 <h3>${t.difference}</h3><p>${notation(t.compare)} ${cite(4,5,6,7)}</p>
 <details><summary>${t.models}</summary>
 <div class="cx-equation">${notation('β⃗ = θ⃗ − α⃗(θ⃗)')}</div>
 <div class="cx-eq">α(θ) = ${fraction('4G M<sub>2D</sub>(&lt; D<sub>l</sub> θ)','c² D<sub>l</sub> θ')} ${fraction('D<sub>ls</sub>','D<sub>s</sub>')}</div>
 <p>${notation(t.equation)} ${cite(1,2)}</p>
 <p>${v.detail.replace('M(&lt;r)b/r³',fraction('M(&lt;r)b','r³'))} ${cite(2,4,9)}</p>
 <p>${t.geometry} ${cite(3)}</p>
 <p class="cx-data">H₀ = 70 km s⁻¹ Mpc⁻¹ · Ωₘ = ${fmt(.3)} · ΩΛ = ${fmt(.7)}<br>
 z<sub>l</sub> = ${fmt(.35)} · z<sub>s</sub> = 2<br>D<sub>l</sub> = ${fmt(Dl,1)} Mpc · D<sub>s</sub> = ${fmt(Ds,1)} Mpc · D<sub>ls</sub> = ${fmt(Dls,1)} Mpc</p>
 <p>${notation(t.density)} ${cite(2,4,5)}</p>
 <h3>${t.bh} ${cite(2)}</h3>
 <div class="cx-eq"><span>θ<sub>E</sub> = </span><span class="cx-radical"><span>√</span><span>${fraction('4GM D<sub>ls</sub>','c² D<sub>l</sub> D<sub>s</sub>')}</span></span></div>
 <h3>${t.halo} ${cite(4,5)}</h3>
 <div class="cx-eq">ρ(r) = ${fraction('ρ<sub>s</sub>','u (1 + u)²')} <span>u = ${fraction('r','r<sub>s</sub>')}</span><span>c<sub>200c</sub> = ${fraction('r<sub>200c</sub>','r<sub>s</sub>')}</span></div>
 <p>${notation(t.symbols)} ${cite(2,4)}</p><p>${t.range} ${cite(6,7,10)}</p><p>${t.limits} ${cite(1,5,8)}</p>
 </details>
 <details><summary>${t.refs}</summary><ol>${refs.map(([title,url])=>`<li><a href="${url}" target="_blank" rel="noopener">${title}</a></li>`).join('')}</ol></details>
 </article>`;
}
export function cosmicLabel(key,lang){
 const t=words(lang);
 return ({lens_Msun:t.mass+' (M☉)',einstein_arcsec:t.radius+' (″)',source_x_arcsec:'βₓ (″)',source_y_arcsec:'βᵧ (″)',source_radius_arcsec:t.size+' (″)',halo_c200:t.concentration,model:t.lensType})[key];
}
export function mountCosmic(host,lang,record){
 const p=read();
 let scene,v=rayWords(lang),t=words(lang),frame,model,animation=0,refine=0,drag=null;
 const $=s=>host.querySelector(s);
 const fmt=(v,n=2)=>v.toLocaleString(lang,{maximumFractionDigits:n});
 function syncURL(){
  const url=new URL(location.href);
  for(const [k,v] of Object.entries(defaults)){
   const value=p[k];
   if(value===v)url.searchParams.delete('cl_'+k);
   else url.searchParams.set('cl_'+k,typeof value==='number'?Number(value.toFixed(3)):value===true?1:value);
  }
  if(location.href!==url.href)history.replaceState(null,'',url);
 }
 function slider(key,title){
  const [min,max,step]=limits[key];
  return `<label class="cx-range" data-range="${key}"><span>${title} <output></output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${p[key]}" data-control="${key}"></label>`;
 }
 function build(){
  scene?.destroy();v=rayWords(lang);
  host.innerHTML=`<section class="cx-panel">
  <div class="cx-switch" role="group" aria-label="${t.kind}"><button data-kind="bh">${t.bh}</button><button data-kind="halo">${t.halo}</button></div>
  <p class="cx-hint"></p>
  <p class="cx-small" data-brand-managed>${({uk:'Знайди яскравий вузлик галактики ліворуч. Скільки разів він з’являється праворуч? Запусти рух світла. Промені з однієї точки можуть дійти до спостерігача різними шляхами. У 3D вигин збільшено, різницю часу приходу не показано.',en:'Find a bright knot on the left. How many copies appear on the right? Start the light animation. Rays from one spot can take different paths to the observer. The 3D view exaggerates bending and omits arrival-time delays.',it:'Trova un nodo luminoso a sinistra. Quante volte compare a destra? Avvia la luce. I raggi dallo stesso punto possono raggiungerci per vie diverse. In 3D la deviazione è amplificata e i ritardi non sono mostrati.',es:'Busca un nudo brillante a la izquierda. ¿Cuántas veces aparece a la derecha? Anima la luz. Los rayos de un punto pueden llegar por distintos caminos. La vista 3D exagera la desviación y omite los retardos.'})[lang]}</p><div class="rv-grid">${sceneHTML(lang)}<div class="rv-group"><strong id="cxScaleKey" data-brand-managed></strong>${pair(t,true)}</div></div>
  <p class="cx-small rv-text" id="rvExplanation"></p>
  <div class="rv-help">${v.rotate} ${v.note}</div>
  <div class="cx-actions"><button data-act="align">${t.align}</button><button data-act="run">${v.align}</button><button data-act="compare">${v.compare}</button>
  <label><input type="checkbox" data-control="same">${t.same}</label><label><input type="checkbox" data-control="guide">${t.guide}</label></div>
  <p class="cx-small" id="cxMove">${t.move} <span></span></p>
  <div class="cx-controls">
  ${slider('bh',t.mass)}${slider('halo',t.mass)}
  ${slider('x',t.offset+' · x')}${slider('y',t.offset+' · y ↓')}
  ${slider('size',t.size)}${slider('concentration',t.concentration)}
  </div>
  <div class="cx-results"><div>${t.radius}<b id="cxE"></b></div><div>${t.field}<b id="cxF"></b></div><div>${t.separation}<b id="cxB"></b></div></div>
  <p class="cx-small" id="cxWarning" hidden>${t.tiny}</p>
  <div class="cx-actions"><button data-act="record">＋ ${t.save}</button><button data-act="copy">${t.copy}</button><button data-act="reset">${t.reset}</button></div>
  </section>${theory(t,fmt,v)}<a class="cx-prev" href="?experiment=lens&amp;lang=${lang}">← ${t.previous}</a>`;
  scene=mountScene($('.cx-panel'),lang,stopTransit);
  draw();
 }
 function draw(fast=false){
  p.lang=lang;
  const halo=p.kind==='halo',m=mass(p);
  model=lensModel(p.kind,m,p.concentration);
  const radius=model.einstein;
  // Lock both fields during a transit so the camera cannot mimic lensing.
  frame=drag?.frame??(animation?frameFor({...p,x:1.6,y:0},model):frameFor(p,model));
  const width=$('[data-sky="right"]').getBoundingClientRect().width||430;
  const res=fast?320:Math.min(1000,2*Math.ceil(Math.max(540,width*devicePixelRatio)/2));
  paint(host,p,model,frame,res);
  scene.update(p,model,frame);
  for(const b of host.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',b.dataset.kind===p.kind);
  const hint=$('.cx-hint');
  if(hint.dataset.kind!==p.kind){
   hint.dataset.kind=p.kind;
   hint.innerHTML=notation(halo?t.halohint:t.bhhint).replace('M₂₀₀c','M<sub>200c</sub>')+' '+(halo?cite(4,6):cite(2,7));
  }
  $('#cxScaleKey').textContent=(Math.abs(frame.left-frame.right)<1e-8?{uk:'Однаковий кутовий масштаб',en:'Same angular scale',it:'Stessa scala angolare',es:'Misma escala angular'}:{uk:'Різні кутові масштаби',en:'Different angular scales',it:'Scale angolari diverse',es:'Escalas angulares distintas'})[lang];
  $('#cxMove span').textContent=p.same?t.matched:t.fit;
  for(const el of host.querySelectorAll('[data-control]')){
   const k=el.dataset.control;
   if(el.type==='checkbox'){el.checked=p[k];continue}
   const label=el.closest('label');
   label.hidden=k==='bh'?halo:(k==='halo'||k==='concentration')&&!halo;
   if(label.hidden)continue;
   const value=k==='bh'||k==='halo'?fmt(m/10**Math.floor(Math.log10(m)))+' × 10'+String(Math.floor(Math.log10(m))).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d])+' M☉':fmt(p[k])+(k==='concentration'?'':'″');
   el.value=p[k];el.setAttribute('aria-valuetext',value);label.querySelector('output').textContent=value;
  }
  $('#cxE').textContent=fmt(radius,5)+'″';
  $('#cxF').textContent=fmt(frame.right,2)+'″';
  $('#cxB').textContent=fmt(Math.hypot(p.x,p.y),3)+'″';
  $('#cxWarning').hidden=radius*width/frame.right>=2;
  clearTimeout(refine);
  if(!fast)syncURL();
  else if(!animation&&!drag)refine=setTimeout(()=>draw(),120);
 }
 function pause(){scene?.pause();stopTransit()}
 function stopTransit(){
  if(!animation)return;
  cancelAnimationFrame(animation);animation=0;
  $('[data-act="run"]').textContent=v.align;
  draw();
 }
 function run(){
  if(animation){stopTransit();return}
  scene.pause();
  const start=performance.now(),angle=Math.asin(Math.max(-1,Math.min(1,p.x/1.6)));
  let last=0;
  function tick(now){
   if(now-last>44){
    p.x=Math.round(160*Math.sin((now-start)*.43/1000+angle))/100;p.y=0;
    draw(true);last=now;
   }
   animation=requestAnimationFrame(tick);
  }
  $('[data-act="run"]').textContent=v.stop;
  animation=requestAnimationFrame(tick);
 }
 host.onclick=async e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const a=btn.dataset.act;
  if(a==='run'){run();return}
  stopTransit();
  if(a==='compare'){
   const expanded=$('.cx-panel').classList.toggle('rv-expanded');
   btn.textContent=expanded?v.return:v.compare;
   if(expanded)scene.pause();
   scene.refresh();
   $('.rv-grid').scrollIntoView({block:'nearest'});
   return;
  }
  if(btn.dataset.kind)p.kind=btn.dataset.kind;
  if(a==='align')p.x=p.y=0;
  if(a==='reset'){Object.assign(p,defaults);scene.reset()}
  draw();
  if(a==='record'){
   const params={model:p.kind,lens_Msun:mass(p),source_x_arcsec:p.x,source_y_arcsec:p.y,source_radius_arcsec:p.size};
   if(p.kind==='halo')params.halo_c200=p.concentration;
   record({...params,einstein_arcsec:model.einstein},params);
  }
  if(a==='copy'){
   try{await navigator.clipboard.writeText(location.href);btn.textContent=t.copied;setTimeout(()=>btn.textContent=t.copy,2100)}
   catch{window.prompt(t.copy,location.href)}
  }
 };
 host.oninput=e=>{
  const el=e.target,k=el.dataset.control;if(!k)return;
  const value=el.type==='checkbox'?el.checked:Number(el.value);
  stopTransit();p[k]=value;draw(el.type==='range');
 };
 host.onpointerdown=e=>{
  if(e.target.dataset.sky!=='left'||!e.isPrimary)return;
  stopTransit();
  e.target.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:p.x,py:p.y,frame,scale:frame.left/e.target.getBoundingClientRect().width};
 };
 host.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  for(const k of ['x','y'])p[k]=clip(k,Math.round(100*(drag['p'+k]+(e[k==='x'?'clientX':'clientY']-drag[k])*drag.scale))/100);
  draw(true);
 };
 host.onlostpointercapture=host.onpointercancel=host.onpointerup=()=>{if(drag){drag=null;draw()}};
 host.onkeydown=e=>{
  if(e.target.dataset.sky!=='left'||!e.key.startsWith('Arrow'))return;
  stopTransit();e.preventDefault();
  const k=['ArrowUp','ArrowDown'].includes(e.key)?'y':'x';
  p[k]=clip(k,Math.round(100*p[k]+(['ArrowUp','ArrowLeft'].includes(e.key)?-5:5))/100);draw(true);
 };
 build();
 return {pause,setLanguage(value){pause();lang=value;t=words(lang);build()},destroy(){
  scene.destroy();cancelAnimationFrame(animation);clearTimeout(refine);
  for(const k of ['click','input','pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','keydown'])host['on'+k]=null;
  host.replaceChildren();
 }};
}
