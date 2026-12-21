import {mountCosmic,explainLens,cosmicLabel} from './cosmic-lab.js?v=labreview1';
import {words as cosmicWords} from './cosmic-text.js?v=1';
let cosmicController=null;
import {mountExperimentPreviews} from './experiment-previews.js?v=lenses1';
import {orbitVelocityHelp} from './orbit-velocity-help.js?v=labreview1';
import {dayWord, scientificNumber, journalLabel, unitLabel} from './uk-display.js?v=editorial1';
import {mountTransfer} from './transfer-lab.js?v=labreview1';
import {transferText} from './transfer-text.js?v=energy';
import {mountSatellite} from './satellite-lab.js?v=labreview1';
import {mountProjectile} from './projectile.js?v=labreview1';
import {translate,getLanguage,getLocale,setLanguage,localizeDOM,initLocalization} from './locales.js?v=labreview1';
import {binaryGridReference} from './binary-grid.js?v=palette2';
import {geometryLearning} from './geometry-learning.js?v=lenses1';
import {drawSurfaceLocal} from './surface-scene.js?v=labreview1';
import {AnimationLoop} from './animation-loop.js?v=palette2';
import {introduction} from './introduction.js?v=links1';
import {schwarzReference,lensReference} from './black-hole-guide.js?v=uk-copy1';
import {G,C,AU,DAY,MSUN,earth,planets,clockBodies,surface,jump,clock,clockAtHeight,clockReference,Binary,Schwarzschild,traceRay,rg,rs,rk4,norm,sampleRay,stepSurfaceFall} from './physics.js?v=fullaudit2';
import {experiments,defaultParams,clockHeights,ui,tr} from './config.js?v=lenses1';
import {theory,sources} from './theory.js?v=labreview1';
import {Scene} from './scene.js?v=labreview1';
import {schwarzField,weakField,orbitPlane} from './geometry.js?v=palette2';
import {drawSchwarzGeometry,drawBinaryGeometry} from './geometry-scene.js?v=black-sphere1';
import {dashboardHTML,updateClockHands} from './clock-dashboard.js?v=labreview1';
import {drawCube} from './cube-scene.js?v=black-sphere1';
import {cubeProbeValues} from './cube-physics.js?v=fullaudit2';
import {startDiskRender} from './disk-task.js?v=palette2';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let projectileController=null,satelliteController=null,transferController=null;
let geometryReference=null,pageMode='home',pageSection='newton',clockDashboardKey='';
const cube={mode:'deform',gain:8,density:4,probeVisible:false,reference:false,cutaway:false,body:'ton',point:[.7,.3,.2]};
let lang=getLanguage()==='uk'?'uk':'en',current='binary',p=defaultParams(current),view='scene',model=null,running=false,time=0,done=false,reason='',surfaceY=[0,0],history=[],ray=null,otherRays=[],clockOverrides={},clockHeightOverrides={},renderController=null,renderJob=0,renderStats=null,renderedKey='',diskTimer,toastTimer,records=[];
const numberFormats=new Map();
const T=k=>translate(tr(ui[k]??k,lang)),name=id=>id==='cosmic'?cosmicWords(getLanguage()).title:tr(experiments[id]?.name??id,lang),nf=(n,d=3)=>Number.isFinite(n)?numberFormat(d).format(n):'—';
function numberFormat(d){const key=getLanguage()+':'+d;if(!numberFormats.has(key))numberFormats.set(key,new Intl.NumberFormat(getLocale(),{maximumFractionDigits:d}));return numberFormats.get(key);}
function sci(n,d=3){if(!Number.isFinite(n))return'—';if(n===0)return'0';if(Math.abs(n)>=1e5||Math.abs(n)<.001)return scientificNumber(n,d,getLocale());return nf(n,d);}
function seconds(n){if(!Number.isFinite(n))return'—';if(n!==0&&Math.abs(n)<1e-6)return sci(n*1e9)+' '+unitLabel('ns',lang);if(Math.abs(n)<.001&&n!==0)return sci(n*1e6)+' '+unitLabel('μs',lang);if(Math.abs(n)<1&&n!==0)return nf(n*1000)+' '+unitLabel('ms',lang);if(Math.abs(n)>=DAY*365.25)return nf(n/(DAY*365.25))+(lang==='uk'?' років':' yr');if(Math.abs(n)>=DAY)return nf(n/DAY)+' '+dayWord(n/DAY,lang,3);return nf(n)+(lang==='uk'?' с':' s');}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3800);}
try{const saved=JSON.parse(localStorage.getItem('gravity-notebook-v1')||'[]');if(Array.isArray(saved))records=saved.filter(r=>r&&experiments[r.experiment]&&r.values&&typeof r.id==='string').slice(-10000);lang=getLanguage()==='uk'?'uk':'en';}catch{}
function updateRecordCount(){
 const badge=$('recordCount');
 badge.textContent=records.length||'';
 badge.hidden=records.length===0;
}
function saveRecords(){try{localStorage.setItem('gravity-notebook-v1',JSON.stringify(records));}catch{toast(lang==='uk'?'Не вдалося зберегти локально. Експортуй CSV.':'Local storage unavailable. Export CSV.');}updateRecordCount();}
const scene=new Scene($('scene'),()=>{if(model||current==='surface'||current==='jump'||current==='clocks'||ray)draw();});
function labels(){document.documentElement.lang=getLanguage();document.title=translate(lang==='uk'?'Гравітація у просторі-часі':'Gravity Lab · Exploring spacetime');document.querySelectorAll('[data-i18n]').forEach(el=>el.innerHTML=T(el.dataset.i18n));document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===getLanguage())));$('scene').setAttribute('aria-label',lang==='uk'?'3D-модель гравітації. Перетягни для обертання; стрілки клавіатури також керують камерою.':'3D gravity model. Drag to rotate; arrow keys also control the camera.');$('diskCanvas').setAttribute('aria-label',lang==='uk'?'Акреційний диск: чисельне трасування геодезичних Шварцшильда':'Accretion disk: numerical Schwarzschild ray tracing');$('zoomIn').setAttribute('aria-label',lang==='uk'?'Збільшити':'Zoom in');$('zoomOut').setAttribute('aria-label',lang==='uk'?'Зменшити':'Zoom out');$('resetBtn').title=T('reset');$('stepBtn').title=T('step');$('cameraReset').setAttribute('aria-label',T('reset'));$('playBtn').setAttribute('aria-label',running?T('pause'):T('start'));nav();
 const inCosmic=current==='cosmic'&&pageMode==='lab';
 $('cosmicHost').hidden=!inCosmic;
 $('lensIntro').hidden=current!=='lens';
 if(current==='lens')explainLens($('lensIntro'),getLanguage());
 if(inCosmic){
  hideTransfer();hideSatellite();hideProjectile();
  $('standardExperiment').hidden=true;$('status').hidden=true;
  const t=cosmicWords(getLanguage());
  $('labTitle').textContent=t.title;$('modelBadge').textContent=t.badge;$('labSubtitle').textContent=t.tag;
  if(cosmicController)cosmicController.setLanguage(getLanguage());
  else cosmicController=mountCosmic($('cosmicHost'),getLanguage(),(values,params)=>record(values,'cosmic',params));
  return;
 }
 if(cosmicController){cosmicController.destroy();cosmicController=null}
 if(current==='transfer'&&pageMode==='lab'){hideSatellite();hideProjectile();showTransfer();return;}hideTransfer();if(current==='satellite'&&pageMode==='lab'){hideProjectile();showSatellite();return;}hideSatellite();if(current==='projectile'&&pageMode==='lab'){showProjectile();return;}hideProjectile();controls();viewTabs();staticContent();$('cubeBody').innerHTML=clockBodies.map(b=>`<option value="${b.id}">${b[lang]}</option>`).join('');$('cubeBody').value=cube.body;update();}

function showTransfer(){
 $('standardExperiment').hidden=true;$('transferHost').hidden=false;$('status').hidden=true;
 const index=['uk','en','it','es'].indexOf(getLanguage());
 $('modelBadge').textContent=transferText.badge[index];
 $('labTitle').textContent=transferText.title[index];
 $('labSubtitle').textContent=transferText.subtitle[index];
 if(transferController){transferController.setLanguage(getLanguage());return;}
 transferController=mountTransfer($('transferHost'),{
  language:getLanguage(),onRecord(values,params){record(values,'transfer',params);},onJournal:openNotebook,
 });
}
function hideTransfer(){
 if(transferController){transferController.destroy();transferController=null;}
 $('transferHost').hidden=true;
}
function showSatellite(){
 $('standardExperiment').hidden=true;$('satelliteHost').hidden=false;$('status').hidden=true;
 const exp=experiments.satellite;
 $('modelBadge').textContent=tr(exp.badge,lang);$('labTitle').textContent=name('satellite');$('labSubtitle').textContent=tr(exp.tag,lang);
 if(satelliteController){satelliteController.setLanguage(getLanguage());return;}
 satelliteController=mountSatellite($('satelliteHost'),{
  language:getLanguage(),query:new URLSearchParams(location.search),
  onRecord(values,params){record(values,'satellite',params);},onJournal:openNotebook,
  onChange(params){const url=new URL(location.href);url.searchParams.delete('sat_drag');for(const [key,value] of Object.entries(params))url.searchParams.set('sat_'+key,value);if(url.href!==location.href)globalThis.history.replaceState(null,'',url);}
 });
}
function hideSatellite(){
 if(satelliteController){satelliteController.destroy();satelliteController=null;}
 $('satelliteHost').hidden=true;
}
function showProjectile(){
 $('standardExperiment').hidden=true;$('projectileHost').hidden=false;
 $('modelBadge').textContent=tr(experiments.projectile.badge,lang);
 $('labTitle').textContent=translate(tr(experiments.projectile.name,lang));
 $('labSubtitle').textContent=translate(tr(experiments.projectile.tag,lang));
 $('status').hidden=true;
 if(projectileController){projectileController.setLanguage(getLanguage());return;}
 const query=new URLSearchParams(location.search),params={};
 for(const key of ['angle','m','v','F','dt','h','g','impulse'])if(query.has('launch_'+key))params[key]=query.get('launch_'+key);
 projectileController=mountProjectile($('projectileHost'),{
  language:getLanguage(),params,
  records:records.filter(r=>r.experiment==='projectile').map(r=>r.values),
  onRecord(rows,params,note){record(rows,'projectile',params,true);if(note)records.slice(-rows.length).forEach(r=>r.note=note);saveRecords();toast(T('recorded'));},
  onExport:exportCSV,onJournal:openNotebook,
  onChange(params){const url=new URL(location.href);for(const [key,value] of Object.entries(params))url.searchParams.set('launch_'+key,value);globalThis.history.replaceState(null,'',url);}
 });
}
function hideProjectile(){
 if(projectileController){projectileController.destroy();projectileController=null;}
 $('projectileHost').hidden=true;$('standardExperiment').hidden=false;$('status').hidden=false;
}
const navigationLabels={
 uk:['Навігація розділу','Теорія','Досліди','Журнал'],
 en:['Section navigation','Theory','Experiments','Journal'],
 it:['Navigazione della sezione','Teoria','Esperimenti','Diario'],
 es:['Navegación de la sección','Teoría','Experimentos','Cuaderno']
};
let disposeExperimentPreviews;
function pageNavigation(){
 const home=pageMode==='home',section=pageMode==='section',lab=pageMode==='lab';
 const [navigation,theoryLabel,experimentsLabel,journalLabel]=navigationLabels[getLanguage()]||navigationLabels.en;
 $('labNav').setAttribute('aria-label',navigation);
 $('theoryLink').textContent=theoryLabel;
 $('experimentsLink').textContent=experimentsLabel;
 $('journalLabel').textContent=journalLabel;
 const homeUrl='?lang='+getLanguage();
 const theoryAnchor={cosmic:'#cosmicTheory',lens:'#lensIntro',transfer:'#transferTheory',satellite:'#satelliteTheory',projectile:'#projectileTheory'};
 $('theoryLink').href=lab?(theoryAnchor[current]||'#theory'):(home?'':homeUrl)+'#homeTheory';
 $('experimentsLink').href=(home?'':homeUrl)+'#physicsTabs';
 if(home){
  $('heroExperimentCount').textContent=String(Object.keys(experiments).length).padStart(2,'0');
  $('homeTheory').innerHTML=introduction(lang);
 }
 $('homePage').hidden=!home;$('physicsTabs').hidden=lab;$('lab').hidden=!lab;$('pageBreadcrumbs').hidden=home;$('backSection').hidden=!lab;
 $('skipLink').href=home?'#homePage':section?'#physicsTabs':'#lab';
 $('homeBrand').href=$('backHome').href=homeUrl;
 $('backSection').href=homeUrl+'#physicsTabs';
 disposeExperimentPreviews?.();
 disposeExperimentPreviews=null;
 if(!lab){
  const language=getLanguage();
  const grid=$('experimentCards');
  const numbered=Object.entries(experiments).map(([id,experiment],index)=>({id,experiment,number:String(index+1).padStart(2,'0')}));
  const cards=section?numbered.filter(item=>item.experiment.category===pageSection):numbered;
  $('catalogTitle').hidden=section;
  $('catalogTitle').textContent=translate(lang==='uk'?'Від пояснення — до досліду':'From explanation to experiment');
  $('sectionTitle').hidden=!section;
  $('sectionRange').hidden=!section;
  $('physicsTabs').setAttribute('aria-labelledby',section?'sectionTitle':'catalogTitle');
  if(section){
   $('sectionTitle').textContent=T(pageSection);
   $('sectionRange').textContent=cards[0].number+'–'+cards.at(-1).number+' · '+T('experiments');
  }
  grid.dataset.category=section?pageSection:'all';
  const cardHeading=section?'h2':'h3';
  grid.innerHTML=cards.map(({id,experiment,number})=>`<a class="experiment-card" href="?experiment=${id}&amp;lang=${language}">
    <canvas class="experiment-preview" data-preview="${id}" width="720" height="348" aria-hidden="true"></canvas>
    <div class="experiment-card-copy">
     <span class="experiment-number">${number}</span>
     <${cardHeading}>${name(id)}</${cardHeading}><p>${id==='cosmic'?cosmicWords(getLanguage()).tag:tr(experiment.tag,lang)}</p>
     <span class="experiment-open">${T('openSimulation')}</span>
    </div>
   </a>`).join('');
  disposeExperimentPreviews=mountExperimentPreviews(grid,$('catalogMotion'),language);
 }
}
function nav(){pageNavigation();const active=experiments[current].category;for(const group of ['newton','gr'])$(group+'Nav').hidden=group!==active;for(const group of ['newton','gr'])$(group+'Nav').innerHTML=Object.entries(experiments).filter(([,v])=>v.category===group).map(([id,v])=>`<button class="experiment-button ${id===current?'active':''}" data-exp="${id}" aria-current="${id===current?'page':'false'}"><span>${String(Object.keys(experiments).indexOf(id)+1).padStart(2,'0')}</span><span><strong>${name(id)}</strong><small>${id==='cosmic'?cosmicWords(getLanguage()).tag:tr(v.tag,lang)}</small></span></button>`).join('');}
function parameterUnit(q,value){
 return q.units==='day'?dayWord(value,lang,0):unitLabel(q.units,lang);
}
// All three orbit previews use the same physical scale, initial radius and integration time.
const orbitSketches=new Map();
function orbitSketch(speed){
 if(!orbitSketches.has(speed)){
   const orbit=new Schwarzschild({r0:12,speed,inc:0,radial:0});
   let d='M54 30';
   for(let i=1;i<=3400&&!orbit.done;i++){
     orbit.step(.1);
     if(i%10===0){const [x,y]=orbit.position();d+='L'+(30+2*x).toFixed(2)+' '+(30-2*y).toFixed(2);}
   }
   orbitSketches.set(speed,'<svg viewBox="0 0 60 60" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="30" cy="30" r="4" fill="#020610" stroke="#839ab3"/><circle cx="54" cy="30" r="2.6" fill="#0c1420" stroke="#ffd98a" stroke-width="1.5"/></svg>');
 }
 return orbitSketches.get(speed);
}
// Face-on relative orbit. Integrate a separate copy so the example never advances the learner's clock.
let pnExample;
function precessionSketch(){
 if(pnExample)return pnExample;
 const orbit=new Binary({...defaultParams('pn'),inc:0},true),marks=[];
 const points=[];
 let before=orbit.y;
 const radial=([x,y,z,u,v,w])=>x*u+y*v+z*w;
 for(let i=0;i<3200&&!orbit.done;i++){
   if(i%4===0)points.push(orbit.y);
   orbit.step();
   if(radial(before)<0&&radial(orbit.y)>=0){
     const a=radial(before)/(radial(before)-radial(orbit.y));
     marks.push(before.map((v,j)=>v+a*(orbit.y[j]-v)));
     if(marks.length===2)break;
   }
   before=orbit.y;
 }
 const xy=([x,y])=>[(95+100*x).toFixed(2),(92-100*y).toFixed(2)];
 const lines=marks.map((m,i)=>{
   const [x,y]=xy(m);
   return '<path d="M95 92L'+x+' '+y+'" stroke="#ffdf90" stroke-dasharray="3 2"/><circle cx="'+x+'" cy="'+y+'" r="2.1" fill="#ffdf90"/><text x="'+(Number(x)-7)+'" y="'+(Number(y)+(i?15:-7))+'" fill="#ffdf90" font-size="13" text-anchor="end">'+(i+1)+'</text>';
 }).join('');
 pnExample='<svg viewBox="0 0 214 184" aria-hidden="true"><polyline points="'+points.map(xy).join(' ')+'" fill="none" stroke="#b9daff" stroke-width="1.3"/><circle cx="95" cy="92" r="3.1" fill="#ecf58a"/>'+lines+'</svg>';
 return pnExample;
}
function quickSet(){
 const box=document.createElement('div');
 box.className='lab-quick';box.dataset.brandManaged='';
 const add=(names,values)=>{
  const b=document.createElement('button');b.type='button';b.textContent=names[getLanguage()];
  b.onclick=()=>{Object.assign(p,values);controls();reset();};
  box.append(b);
 };
 if(current==='pn'){
   add({uk:'Два зближення · відносна орбіта',en:'Two close approaches · relative orbit',it:'Due passaggi ravvicinati · orbita relativa',es:'Dos acercamientos · órbita relativa'},defaultParams('pn'));
   const example=box.lastElementChild;
   example.className='pn-example';example.insertAdjacentHTML('afterbegin',precessionSketch());
   example.insertAdjacentHTML('beforeend','<br>250 r<sub>g</sub> · '+(.85).toLocaleString(getLocale())+' v<sub>K</sub>');
 }
 if(current==='binary')add({uk:'Рівні маси, колові орбіти',en:'Equal masses, circular orbits',it:'Masse uguali, orbite circolari',es:'Masas iguales, órbitas circulares'},{m1:1,m2:1,distance:1,speed:1,inc:0});
 if(current==='schwarzschild'){
   box.classList.add('orbit-presets');
   const legend=document.createElement('div');
   legend.innerHTML='r₀ = 12 r<sub>g</sub> · v<sub>r</sub> = 0';
   box.append(legend);
   for(const speed of [1,.95,.90]){
    const label='f = '+speed.toLocaleString(getLocale(),{minimumFractionDigits:2});
    add({uk:label,en:label,it:label,es:label},{r0:12,speed,radial:0});
    box.lastElementChild.insertAdjacentHTML('afterbegin',orbitSketch(speed));
    box.lastElementChild.setAttribute('aria-pressed',String(p.r0===12&&p.radial===0&&p.speed===speed));
   }
 }
 if(box.childElementCount)$('params').prepend(box);
}
function controls(){
 $('params').innerHTML=experiments[current].params.filter(q=>!q.gridOnly||['cube','geometry'].includes(view)).filter(q=>!q.disk||view==='disk').filter(q=>current!=='clocks'||(q.key!=='ratio'||p.mode==='scaled')&&(q.key!=='distance'||p.mode==='absolute')&&(q.key!=='heightPreset'||p.mode==='height')).map(q=>{
 let input;if(q.type==='select'||q.type==='planet'){const opts=q.type==='planet'?planets.map(b=>[b.id,b.uk,b.en]):q.options;input=`<select id="p-${q.key}" data-key="${q.key}">${opts.map(o=>`<option value="${o[0]}" ${String(p[q.key])===o[0]?'selected':''}>${o[lang==='uk'?1:2]}</option>`).join('')}</select>`;}else input=`<input id="p-${q.key}" data-key="${q.key}" type="${q.type}" min="${q.min}" max="${q.max}" step="${q.step}" value="${p[q.key]}" aria-valuetext="${nf(p[q.key],6)} ${parameterUnit(q,p[q.key])}">${q.type==='range'?`<div class="extents"><span>${nf(q.min,6)} ${parameterUnit(q,q.min)}</span><span>${nf(q.max,6)} ${parameterUnit(q,q.max)}</span></div>`:''}`;
 const hint=current==='schwarzschild'?orbitVelocityHelp[getLanguage()]?.[q.key]:null;
 if(hint)input=input.replace('<input ',`<input aria-describedby="hint-${q.key}" `);
 return `<div class="parameter"><div class="param-head"><label for="p-${q.key}">${tr(q.labels,lang)}</label><output id="o-${q.key}">${q.type==='range'?nf(p[q.key],3)+' '+parameterUnit(q,p[q.key]):unitLabel(q.units,lang)}</output></div>${input}${hint?`<p id="hint-${q.key}" class="small muted">${hint}</p>`:''}</div>`;
 }).join('');quickSet();$('renderBtn').hidden=view!=='disk';$('seriesBtn').title=T(current==='clocks'&&p.mode==='height'?'heightSeriesNote':'seriesNote');
}
const jumpViewLabels={
 uk:['Стрибки · 2D','Порівняння вертикальних стрибків на восьми планетах'],
 en:['Jumps · 2D','Comparison of vertical jumps on eight planets'],
 it:['Salti · 2D','Confronto dei salti verticali su otto pianeti'],
 es:['Saltos · 2D','Comparación de saltos verticales en ocho planetas'],
};
function viewTabs(){if(current==='cosmic'||current==='projectile')return;const views=current==='lens'?['cube','geometry','scene','worldline']:current==='schwarzschild'?['cube','geometry','scene','worldline','disk']:current==='pn'?['cube','geometry','scene','worldline']:current==='clocks'?['geometry']:['scene'];if(!views.includes(view))view=views[0];const jumpView=jumpViewLabels[getLanguage()]??jumpViewLabels.en;$('diskInfo').hidden=view!=='disk';$('viewTabs').innerHTML=views.map(v=>`<button data-view="${v}" class="${view===v?'active':''}" aria-pressed="${view===v}">${current==='clocks'?(lang==='uk'?'Порівняння часу · 2D':'Time comparison · 2D'):current==='jump'&&v==='scene'?jumpView[0]:current==='surface'&&v==='scene'?T('surfaceLocal'):T(v)}</button>`).join('');$('viewTabs').hidden=views.length===1&&current!=='clocks';$('sceneTopLabel').hidden=$('sceneBottomLabel').hidden=view==='worldline';
$('scene').dataset.view=view;$('scene').dataset.experiment=current;if(current==='jump')$('scene').setAttribute('aria-label',view==='scene'?jumpView[1]:T('worldline'));$('scene').hidden=view==='disk';$('diskCanvas').hidden=view!=='disk';$('renderBtn').hidden=view!=='disk';$('cameraReset').parentElement.hidden=view==='disk'||view==='worldline'||current==='clocks';$('sceneWrap').hidden=current==='clocks';
 if(['clocks','jump'].includes(current)){
    $('sceneTopLabel').hidden=$('sceneBottomLabel').hidden=$('cameraReset').parentElement.hidden=true;
 }
 $('localReadout').hidden=current!=='surface';$('clockDashboard').hidden=current!=='clocks';$('clockDashboard').setAttribute('aria-label',lang==='uk'?'Порівняння годинників':'Clock comparison');}
function staticContent(){const e=experiments[current];$('modelBadge').textContent=tr(e.badge,lang);$('labTitle').textContent=name(current);$('labSubtitle').textContent=tr(e.tag,lang);$('theoryContent').innerHTML=theory(current,lang,getLanguage());$('sourceList').innerHTML=`<ul>${sources.map(([label,url])=>`<li><a href="${url}" target="_blank" rel="noopener">${label}</a></li>`).join('')}</ul><p>${lang==='uk'?'Прийнято M(Sgr A*) = 4,297 × 10⁶ M☉; для TON 618 — історичну модельно-залежну оцінку log₁₀(M/M☉) = 10,82. TON 618 не позначається як доведено найбільша чорна діра. Планетні радіуси — середні, обертання не враховане.':'Adopted M(Sgr A*) = 4.297 × 10⁶ M☉; for TON 618, the historical model-dependent estimate log₁₀(M/M☉) = 10.82. TON 618 is not labelled definitively the largest black hole. Planet radii are mean radii; rotation is excluded.'}</p>`;
 const steps={surface:[['Порівняй людину й автомобіль на тій самій висоті. Чому сила змінюється, а g — ні?','Compare a person and a car at the same height. Why does force change while g does not?'],['Задай висоту 100 м і ввімкни вільне падіння. Порівняй силу тяжіння, реакцію опори й прискорення.','Set 100 m height and choose free fall. Compare gravity, support force and acceleration.'],['Запиши серію за висотою та побудуй графік g(r). Перевір закон 1/r².','Record a height series, plot g(r), and verify the inverse-square law.']],binary:[['Задай рівні маси та колову швидкість. Перевір положення барицентра.','Set equal masses and circular speed. Check the barycentre.'],['Подвій відстань за незмінних мас. Порівняй силу та період.','Double separation at fixed masses. Compare force and period.'],['Зменш швидкість до 0,8 колової; поверни орбітальну площину. Запиши (x, y, z, t).','Reduce speed to 0.8 circular; tilt the orbital plane. Record (x, y, z, t).']],jump:[['Залиши масу 50 кг та земний стрибок 0,5 м. Передбач найвищий стрибок.','Keep mass at 50 kg and the reference Earth jump at 0.5 m. Predict the highest jump.'],['Порівняй рух і час польоту. Зміни масу, зберігши ту саму початкову швидкість.','Compare flight height and duration. Change mass while retaining launch speed.'],['Запиши серію для восьми планет і побудуй h(g). Вручну перевір h = v₀²/(2g).','Record all eight planets and plot h(g). Check h = v₀²/(2g) by hand.']],pn:[['Почни з r₀ = 250r_g та v₀ = 0,85v_circ. Порівняй кольорову й сіру орбіти.','Start at r₀ = 250r_g and v₀ = 0.85v_circ. Compare coloured and grey orbits.'],['Збільш r₀: чи слабшає релятивістська прецесія? Стеж за параметром 1PN.','Increase r₀: does relativistic precession weaken? Watch the 1PN parameter.'],['Зміни співвідношення мас. Порівняй релятивістський центр мас і центроїд мас спокою.','Change the mass ratio. Compare the relativistic CM with the rest-mass centroid.']],schwarzschild:[['Задай r₀ = 10r_g, поперечну швидкість 1 та радіальну 0. Перевір колову орбіту.','Set r₀ = 10r_g, transverse speed 1 and radial speed 0. Verify a circular orbit.'],['Зменш поперечну швидкість. Спостерігай прецесію або падіння; порівняй t і τ.','Reduce transverse speed. Observe precession or infall; compare t and τ.'],['Зміни масу чорної діри за того самого r/r_g. Порівняй фізичні довжини, часи й кривину.','Change black-hole mass at fixed r/r_g. Compare physical lengths, times and curvature.']],lens:[['Змінюй прицільний параметр b та простеж, як світло огинає чорну діру.','Vary the impact parameter b and follow light bending around the black hole.'],['Порівняй b = 5r_g та b = 7r_g: який промінь захоплюється, а який виходить назовні?','Compare b = 5r_g and b = 7r_g: which ray is captured and which escapes?'],['Запиши серію та побудуй кут відхилення залежно від b. Порівняй із наближенням 4r_g/b.','Record a series and plot deflection against b. Compare with the approximation 4r_g/b.']],clocks:[['Обери висоти 100, 200 і 500 км. Для планет і Сонця це висота над поверхнею, для чорних дір — над горизонтом. Порівняй темп і відставання за добу.','Select 100, 200 and 500 km. For planets and the Sun, height starts at the surface; for black holes, at the horizon. Compare rates and one-day deficits.'],['Порівняй висоти 1, 5, 10, 100 і 1000 а. о. Натисни «Записати серію», щоб зберегти всі 32 результати; у журналі обери «Висота, м» і «Відставання, с» для осей графіка.','Compare heights of 1, 5, 10, 100 and 1000 AU. Select “Record a series” to save all 32 results; choose height_m and lost_s for the plot axes in the notebook.'],['Зміни висоту окремого годинника в таблиці. Додатково порівняй режими однакового радіуса від центра та однакового r/r_s. Експортуй журнал у CSV.','Edit an individual clock height in the table. Also compare equal centre-based radius and equal r/r_s modes. Export the notebook as CSV.']]};$('procedure').innerHTML=steps[current].map(s=>`<li>${tr(s,lang)}</li>`).join('');
}
function select(id,values=null){cancelDisk();pageMode='lab';current=id;scene.zoom=1;globalThis.history?.replaceState(null,'','?experiment='+id+'&lang='+getLanguage());p={...defaultParams(id),...(values||{})};clockOverrides={};clockHeightOverrides={};view=id==='clocks'?'geometry':id==='pn'?'scene':experiments[id].category==='gr'?'cube':'scene';cube.mode='deform';cube.gain=id==='pn'?400:8;cube.density=id==='pn'?7:4;cube.reference=id==='pn';$('cubeDensity').value=cube.density;$('cubeReference').checked=cube.reference;cube.probeVisible=false;scene.yaw=view==='cube'?-.25:-.35;scene.pitch=view==='cube'?.28:.65;geometryReference=null;renderedKey='';reset();labels();}
function reset(){if(current==='cosmic'){ray=null;otherRays=[]}if(['projectile','satellite','transfer','cosmic'].includes(current)){pausePlayback(false);time=0;done=false;model=null;return;}cancelDisk();pausePlayback(false);time=0;done=false;reason='';history=[];renderStats=null;if(current==='binary'||current==='pn')model=new Binary(p,current==='pn');else if(current==='schwarzschild')model=new Schwarzschild(p);else model=null;if(current==='schwarzschild')geometryReference=schwarzReference(p.mass,p.r0,p.geometryScaleMode,geometryReference);else if(current==='lens')geometryReference=lensReference(p.mass,p.geometryScaleMode,geometryReference);else if(current==='pn'||!geometryReference)fitGeometry();surfaceY=[p.height||0,0];if(current==='surface'&&p.support==='fall'&&p.height===0){done=true;reason='groundStart';}if(current==='lens'){ray=traceRay(p.impact);otherRays=[-12,-9,-6,3.8,5,5.4,9,12].map(b=>{if(b>=0)return traceRay(b);const r=traceRay(-b);r.path=r.path.map(x=>[x[0],-x[1],x[2]]);return r;});}recordHistory();configureTimeline();syncPlay();update();if(view==='disk')requestDisk();}
function maxTime(){if(current==='binary'||current==='pn')return 60;if(current==='schwarzschild')return 1500;if(current==='jump')return Math.max(...planets.map(b=>jump(b,p.mass,p.earthHeight).flight_s))*1.05;if(current==='surface')return p.support==='fall'?Math.max(2,Math.sqrt(2*p.height/earth.g)*1.3):20;if(current==='clocks')return 30;return 1;}
function modelTime(){return model?(current==='schwarzschild'?model.tau:model.t):time;}
function configureTimeline(){$('timeline').max=maxTime();$('timeline').step=maxTime()/300;}
function recordHistory(){if(current==='surface')history.push({t:time,x:0,z:surfaceY[0]+earth.radius,h:surfaceY[0]});if(current==='jump'){const b=planets.find(b=>b.id===p.planet),j=jump(b,p.mass,p.earthHeight);history.push({t:time,x:Math.max(0,j.v0_ms*time-.5*j.g_ms2*time*time),z:0});}if(history.length>1600)history.shift();}
function advance(amount,budgetMs=Infinity){
 const deadline=performance.now()+budgetMs;
 if(model){const end=modelTime()+amount;let n=0;while(modelTime()<end&&!model.done&&n++<30000&&(n===1||performance.now()<deadline)){model.step(Math.min(current==='schwarzschild'?.15:.006,end-modelTime()));}done=model.done;reason=model.reason;}
 else {const end=Math.min(maxTime(),time+amount);if(current==='surface'&&p.support==='fall'){while(time<end&&!done&&performance.now()<deadline){const h=Math.min(.02,end-time);const contact=stepSurfaceFall(surfaceY,h);surfaceY=contact.state;time+=contact.dt;if(contact.impact){done=true;reason='impact';}}}else time=end;recordHistory();if(time>=maxTime()-1e-8)done=true;}
 if(modelTime()>=maxTime())done=true;if(done)pausePlayback();
}
function syncPlay(){$('playBtn').disabled=current==='surface'&&p.support==='fall'&&p.height===0;$('playIcon').textContent=running?'Ⅱ':done?'↺':'▶';$('playText').textContent=running?T('pause'):done?T('restart'):modelTime()>0?T('resume'):T('start');$('status').textContent=running?T('running'):done?T('complete'):modelTime()>0?T('paused'):T('ready');$('playBtn').setAttribute('aria-pressed',String(running));$('playBtn').setAttribute('aria-label',running?T('pause'):done?T('restart'):modelTime()>0?T('resume'):T('start'));$('stepBtn').disabled=running||done;if($('playBtn').disabled){$('playIcon').textContent='▶';$('playText').textContent=T('heightRequired');$('playBtn').setAttribute('aria-label',T('heightRequired'));$('status').textContent=T('heightRequired');}}
function heightPreset(){return clockHeights.find(h=>h.id===p.heightPreset)||clockHeights[0];}
function clockRows(){return clockBodies.map(body=>{
 const row=p.mode==='height'?clockAtHeight(body,clockHeightOverrides[body.id]??(clockOverrides[body.id]!==undefined?clockOverrides[body.id]-clockReference(body):heightPreset().height_m),p.duration*DAY,p.observerType):clock(body,clockOverrides[body.id]??(p.mode==='scaled'?p.ratio*rs(body.mass):p.distance*AU),p.duration*DAY,p.observerType);
 return {...row,label:body[lang],color:body.color};
});}

function geometryValues(){if(view==='cube')return cubeValues();if(view!=='geometry'||!geometryReference)return {};const base={grid_unit_m:geometryReference.unit,grid_outer_m:geometryReference.unit*geometryReference.outer};if(current==='pn'){const probe=[0,-.6*geometryReference.outer*geometryReference.unit,0],bodies=model.positions().map((v,i)=>({mass:(i?p.m2:p.m1)*MSUN,position:orbitPlane(v,p.inc,p.node).map(x=>x*model.length)})),f=weakField(probe,bodies);return{...base,probe_orbital_x_m:probe[0],probe_orbital_y_m:probe[1],probe_valid:f.valid,probe_u_c2:f.u,...(f.valid?{probe_rate:f.rate,probe_spatial_factor:f.spatialFactor}:{})};}if(current==='schwarzschild'){const f=schwarzField(p.mass*MSUN,model.y[0]*model.length);return{...base,static_rate_at_orbit:f.rate,radial_stretch_at_orbit:f.radialStretch};}return base;}
function diskValues(){return view==='disk'?{disk_inclination_deg:p.inclination,disk_observer_rg:p.observer,disk_outer_rg:p.outer,disk_observer_m:p.observer*rg(p.mass*MSUN),disk_outer_m:p.outer*rg(p.mass*MSUN),disk_exposure:p.exposure,disk_zoom:p.zoom,...(renderStats?{image_width:renderStats.width,image_null_residual:renderStats.maxError,image_rays:renderStats.rays}:{})}:{};}
function snapshot(){if(current==='projectile'||current==='cosmic')return{};if(current==='pn'&&model)geometryReference=binaryGridReference(model,geometryReference);if(model)return {...model.snapshot(),...(current==='schwarzschild'?{grid_scale_mode:p.geometryScaleMode}:{}),...geometryValues(),...diskValues()};if(current==='surface')return {...surface(p.mass,surfaceY[0]),time_s:time,x_m:0,y_m:0,z_m:earth.radius+surfaceY[0],speed_ms:Math.abs(surfaceY[1]),support_N:p.support==='supported'?surface(p.mass,surfaceY[0]).force_N:0,net_acceleration_ms2:p.support==='supported'?0:surface(p.mass,surfaceY[0]).g_ms2};if(current==='jump'){const j=jump(planets.find(b=>b.id===p.planet),p.mass,p.earthHeight);return{...j,time_s:time,x_m:0,y_m:0,z_m:Math.max(0,j.v0_ms*time-.5*j.g_ms2*time*time)};}if(current==='lens'){const sample=sampleRay(ray,time),pos=sample.position,l=rg(p.mass*MSUN);return{grid_scale_mode:p.geometryScaleMode,...geometryValues(),time_s:sample.time_rg*l/C,proper_s:0,mass_solar:p.mass,impact_rg:p.impact,impact_m:p.impact*l,closest_rg:ray.closest_rg,closest_m:ray.closest_rg*l,deflection_rad:ray.deflection_rad,deflection_deg:ray.deflection_rad===null?null:ray.deflection_rad*180/Math.PI,weak_deflection_rad:4/p.impact,ray_status:ray.status,null_constraint_error:ray.constraint_error,x_m:pos[0]*l,y_m:pos[1]*l,z_m:pos[2]*l,affine_progress:time};}return clockRows().map(row=>view==='cube'&&row.body===cube.body?{...row,...cubeValues()}:row);}
function cubeSetup(){
 let spec,unit,extent,objects=[],tracks=[],selectedPoint=null,title='';
 if(current==='pn'){
  unit=geometryReference.unit;extent=geometryReference.outer*.65;
  const positions=model.positions().map(v=>v.map(x=>x*model.length/unit));
  spec={kind:'pn',bodies:positions.map((position,i)=>({position,rg:rg((i?p.m2:p.m1)*MSUN)/unit}))};
  objects=positions.map((position,i)=>({position,label:'m'+(i+1),color:i?'#b3a1e0':'#BDC71E',size:9}));
  tracks=[0,1].map(i=>({points:model.history.map(h=>h.positions[i].map(x=>x*model.length/unit)),color:i?'#b3a1e0':'#BDC71E'}));
 }else if(current==='clocks'){
  const rows=clockRows(),body=clockBodies.find(b=>b.id===cube.body),row=rows.find(r=>r.body===cube.body);
  unit=AU;extent=Math.max(...rows.map(r=>Math.max(r.radius_m,r.rs_m,clockBodies.find(b=>b.id===r.body).radius)))*1.15/unit;
  spec={kind:'schwarzschild',rs:rs(body.mass)/unit,bodyRadius:body.radius/unit};title=body[lang];
  if(row.valid)objects=[{position:[row.radius_m/unit,0,0],label:lang==='uk'?'Годинник':'Clock',color:row.color,size:5}];
 }else{
  unit=geometryReference.unit;extent=geometryReference.outer*.65;const factor=rg(p.mass*MSUN)/unit;
  spec={kind:'schwarzschild',rs:2*factor};
  if(current==='schwarzschild'){
   tracks=[{points:model.history.map(h=>h.position.map(x=>x*factor)),color:'#BDC71E',width:2}];
   objects=[{position:model.position().map(x=>x*factor),label:lang==='uk'?'Пробне тіло':'Test body',color:'#BDC71E',size:5}];
  }else{
   tracks=[...otherRays.map(r=>({points:r.path.map(v=>v.map(x=>x*factor)),color:'#94b9df60',width:1})),{points:ray.path.map(v=>v.map(x=>x*factor)),color:'#f3d58e',width:2.2}];
   selectedPoint=sampleRay(ray,time).position.map(x=>x*factor);
  }
 }
 return {spec,unit,extent,objects,tracks,selectedPoint,title,probe:cube.point.map(x=>x*extent)};
}
function cubeValues(){
 const {spec,unit,extent,probe}=cubeSetup();return {cube_display_mode:cube.mode,cube_visual_gain:cube.gain,cube_half_extent_m:extent*unit,cube_grid_unit_m:unit,...cubeProbeValues(probe,spec,unit)};
}
function cubeReadout(){
 const {spec,unit,extent,probe}=cubeSetup(),v=cubeProbeValues(probe,spec,unit);$('cubeBodyWrap').hidden=true;$('cubeProbeVisible').checked=cube.probeVisible;$('cubeMode').value=cube.mode;$('cubeGainWrap').hidden=cube.mode!=='deform';
 for(let i=0;i<3;i++){$('cube'+'XYZ'[i]+'Value').textContent=nf(probe[i],3)+' '+(lang==='uk'?'од.':'units');}
 $('cubeReadout').innerHTML=v.cube_probe_valid?
  [metric(T('cubeRate'),nf(v.cube_probe_static_rate,9),'dτ/dt'),...['x','y','z'].map(a=>metric(T('cubeLength')+' '+a,nf(v['cube_length_'+a+'_factor'],6))),metric(T('cubeVolume'),nf(v.cube_volume_factor,6))].join(''):`<p>${T('cubeUnavailable')}</p>`;
}
function fitGeometry(){if(current==='pn'){geometryReference=binaryGridReference(model);return;}if(current==='lens'){geometryReference=lensReference(p.mass);return;}if(current==='schwarzschild'){geometryReference=schwarzReference(p.mass,p.r0);return;}geometryReference={unit:current==='pn'?model.length:rg((p.mass||4297000)*MSUN),outer:current==='pn'?2:current==='lens'?45:Math.max(24,(p.r0||12)*1.45)};}
function draw(s=snapshot()){if(current==='cosmic'||current==='projectile')return;if(current==='clocks'){const key=JSON.stringify([getLanguage(),p.duration,s]);if(key!==clockDashboardKey){const panel=$('clockDashboard');
 panel.innerHTML=dashboardHTML(s,lang,p.duration*DAY);
 const brief=document.createElement('button');brief.className='clock-brief';brief.type='button';brief.dataset.brandManaged='';
 const briefLabel=()=>{
   const active=panel.hasAttribute('data-brief');
   brief.setAttribute('aria-pressed',String(active));
   brief.textContent=(active?{uk:'Усі чотири годинники',en:'All four clocks',it:'Tutti e quattro gli orologi',es:'Los cuatro relojes'}:{uk:'Порівняти Землю й Сонце',en:'Compare Earth and Sun',it:'Confronta Terra e Sole',es:'Compara la Tierra y el Sol'})[getLanguage()];
 };
 brief.onclick=()=>{panel.toggleAttribute('data-brief');briefLabel()};briefLabel();
 panel.querySelector('.clock-card-grid').before(brief);clockDashboardKey=key;}updateClockHands(s,time,$);return;}if(view==='disk')return;if(view==='cube'){const comparison=drawCube(scene,{...cubeSetup(),options:cube},lang);
 if(comparison){
  const value=Number(comparison.deviation_m/1000).toPrecision(3),percent=Number(comparison.width_percent).toPrecision(3);
  $('geodesicComparison').textContent=(lang==='uk'?'Максимальне поперечне відхилення у координатах: ':'Maximum transverse coordinate deviation: ')+value+' km ('+percent+(lang==='uk'?'% ширини куба). ':'% of cube width). ')+(comparison.screen_pixels<2?(lang==='uk'?'У цьому ракурсі розходження менше 2 пікселів: лінії майже збігаються. Пунктир накладено зверху, щоб його було видно. ':'In this view the separation is below 2 pixels: the lines nearly coincide. The dashed line is drawn on top to remain visible. '):'')+(lang==='uk'?'Без підсилення. Це координатне порівняння повної виділеної лінії в кубі, не власна відстань і не інваріант кривини.':'No amplification. This compares the full selected curve inside the cube in coordinates, not proper distance or invariant curvature.');
 }else $('geodesicComparison').textContent=lang==='uk'?'Для цього масштабу немає доступної виділеної геодезичної. Натисни «Підібрати масштаб».':'No highlighted geodesic is available at this scale. Select Fit scale.';return;}if(view==='geometry'||view==='embedding'){if(current==='pn')drawBinaryGeometry(scene,model,geometryReference,lang);else drawSchwarzGeometry(scene,{mass:p.mass,...geometryReference,model:current==='schwarzschild'?model:null,ray:current==='lens'?ray:null,others:otherRays,fraction:time},lang);return;}if(view==='worldline'){
 if(current==='binary'||current==='pn')scene.drawWorldline(model.history.map(h=>({t:h.t,x:h.positions[0][0]})),model.length,model.time,lang);else if(current==='schwarzschild')scene.drawWorldline(model.history.map(h=>({t:h.t,x:h.position[0]})),model.length,model.time,lang);else if(current==='lens'){const sample=sampleRay(ray,time),points=ray.path.map((v,i)=>({t:ray.pathTimes[i],x:v[0],a:ray.pathAffine[i]})).filter(v=>v.a<=sample.affine);points.push({t:sample.time_rg,x:sample.position[0]});scene.drawWorldline(points,rg(p.mass*MSUN),rg(p.mass*MSUN)/C,lang);}else scene.drawWorldline(history.map(h=>({t:h.t,x:current==='surface'?h.h:h.x})),1,1,lang,current==='surface'?'h':'z');return;
 }if(current==='surface')drawSurfaceLocal(scene,p,s,lang);if(current==='binary'||current==='pn')scene.drawBinary(model,lang);if(current==='schwarzschild')scene.drawSchwarz(model,view==='embedding',lang);if(current==='lens')scene.drawLens(ray,otherRays,time,lang);if(current==='jump')scene.drawJump(p,time,lang);}
function surfaceReadout(){
 $('surfaceGuide').hidden=current!=='surface';
 if(current!=='surface')return;
 $('surfaceState').textContent=T(p.support==='supported'?'surfaceSupported':p.height===0?'groundStart':done?'impact':running||time>0?'surfaceInFlight':'surfaceFall');
}

function blackHoleReadout(){
 $('blackHoleGuide').hidden=current!=='schwarzschild';$('lensScaleGuide').hidden=current!=='lens';$('bhScaleWarning').hidden=true;$('lensScaleWarning').hidden=true;
 if(!['schwarzschild','lens'].includes(current))return;
 const l=rg(p.mass*MSUN),gridView=['cube','geometry'].includes(view),size=geometryReference.outer*(view==='cube'?.65:1),horizonFraction=2*l/(geometryReference.unit*size),isLens=current==='lens';
 const readout=$(isLens?'lensScaleReadout':'bhScaleReadout'),warning=$(isLens?'lensScaleWarning':'bhScaleWarning');
 readout.textContent=`M = ${sci(p.mass)} M☉ · r_g = ${sci(l/1000)} km · r_s = ${sci(2*l/1000)} km · ${isLens?'b = '+sci(p.impact*l/1000):'r₀ = '+sci(p.r0*l/1000)} km · t_g = ${seconds(l/C)}`;
 if(gridView){readout.textContent+=lang==='uk'?` · 1 од. сітки = ${sci(geometryReference.unit/1000)} km`:` · 1 grid unit = ${sci(geometryReference.unit/1000)} km`;
  if(p.geometryScaleMode==='fixed'&&(horizonFraction<.01||horizonFraction>=1)){warning.hidden=false;warning.textContent=T(horizonFraction<.01?'bhScaleTiny':'bhScaleLarge');}
 }
}
function metric(label,value,unit='',hint=''){return `<div class="metric"><label>${label}</label><strong>${value} <span style="font-size:11px">${unitLabel(unit,lang)}</span></strong><small>${hint||'&nbsp;'}</small></div>`;}
let learningKey='';
function updateLearning(){$('geodesicComparison').hidden=view!=='cube'||cube.mode!=='geodesic';const key=[current,view,cube.mode,lang].join(':');if(key===learningKey)return;learningKey=key;const html=geometryLearning(current,view,cube.mode,lang);$('geometryLearning').hidden=!html;$('geometryLearning').innerHTML=html;}
function update(){if(['projectile','satellite','transfer','cosmic'].includes(current))return;updateLearning();if((current==='binary'||current==='pn'||current==='schwarzschild')&&!model)return;if(current==='lens'&&!ray)return;const s=snapshot();blackHoleReadout();surfaceReadout();draw(s);syncPlay();$('timeline').value=modelTime();$('timelineValue').textContent=current==='lens'?nf(modelTime()*100,1)+'%':nf(modelTime(),2)+(current==='schwarzschild'?' τ/t_g':['binary','pn'].includes(current)?' t/t₀':' '+unitLabel('s',lang));$('timeline').labels[0].textContent=T(current==='lens'?'lensProgress':'timeScrub');$('sceneTopLabel').textContent=view==='disk'?`SCHWARZSCHILD / a = 0 / i = ${nf(p.inclination)}°`:current==='pn'?(lang==='uk'?'1PN / ГАРМОНІЧНІ КООРДИНАТИ':'1PN / HARMONIC COORDINATES'):current==='schwarzschild'?'r_s = 2r_g / ISCO = 6r_g':current==='lens'?(lang==='uk'?'НУЛЬОВІ ГЕОДЕЗИЧНІ / bcrit = 3√3 r_g':'NULL GEODESICS / bcrit = 3√3 r_g'):(lang==='uk'?'3D + ЧАС / СІ':'3D + TIME / SI');if(current==='surface')$('sceneTopLabel').textContent=T('surfaceLocalLabel');$('sceneBottomLabel').textContent=view==='disk'?T('lightCaption'):view==='worldline'?T('coordinatesNote'):T('drag');
 let note='';if(reason&&reason!=='complete')note=T(reason)+' ';note+=view==='cube'?(cube.mode==='deform'?'':T('cubeScope'))+(current==='pn'?' '+T('cubePN'):''):view==='geometry'?(current==='pn'?T('geometryPN'):current==='clocks'?T('geometryClocks'):T('geometrySchwarz')):view==='disk'?T('lightCaption'):view==='embedding'?T('embedNote'):current==='surface'?T('surfaceLocalNote'):current==='jump'?T('jumpGas'):current==='clocks'?T('clockNote'):current==='lens'?(lang==='uk'?'Вакуумне лінзування. Просторові координати — схема нульових геодезичних.':'Vacuum lensing. Spatial coordinates depict null geodesics.'):(current==='pn'||current==='schwarzschild')?T('grVectors'):T('vectors');$('sceneNote').textContent=note;$('geometryInfo').hidden=!['cube','geometry','embedding'].includes(view);$('cubeTools').hidden=view!=='cube';if(view==='cube')cubeReadout();$('fitGeometry').hidden=current==='clocks';$('geometryText').textContent=current==='clocks'?T(view==='cube'?'cubeClocks':'geometryClocks'):['schwarzschild','lens'].includes(current)?T(p.geometryScaleMode==='fixed'?'bhFixedScale':'bhRelativeScale'):current==='pn'?(lang==='uk'?'Масштаб автоматично підбирається після зміни умов. Сітка охоплює обидва тіла й за потреби розширюється під час руху. Читай актуальну шкалу; положення P задано відносно розміру куба.':'The scale refits when setup changes. The grid encloses both bodies and expands during motion when needed. Read the current scale; P is positioned relative to cube size.'):T('geometryScale');if(view==='cube')$('sceneTopLabel').textContent='3D · (x, y, z) · '+T(cube.mode==='deform'?'cubeDeform':'cubeGeodesic');if(view==='geometry')$('sceneTopLabel').textContent=current==='pn'?'1PN · U/c²':current==='clocks'?T('geometryComparison'):'SCHWARZSCHILD · t = const';
 let items=[];if(current==='surface'){items=[metric('g',sci(s.g_ms2),'m/s²'),metric(lang==='uk'?'Сила тяжіння F':'Gravitational force F',sci(s.force_N),'N'),metric(lang==='uk'?'Реакція опори N':'Support force N',sci(s.support_N),'N'),metric(lang==='uk'?'Зміщення центра мас':'Centre-of-mass shift',sci(s.barycenter_shift_m),'m')];}
 if(current==='binary'||current==='pn'){items=[metric(current==='pn'?'GM / (rc²)':lang==='uk'?'Модулі сил F₁ = F₂':'Force magnitudes F₁ = F₂',current==='pn'?sci(G*model.M/(s.radius_m*C*C)):sci(s.force_N),current==='pn'?'':'N'),metric(lang==='uk'?'Відстань між центрами':'Centre-to-centre separation',current==='pn'?nf(s.radius_m/rg(model.M)):nf(s.radius_m/AU),current==='pn'?'r_g':'AU'),metric(lang==='uk'?'Відносна швидкість':'Relative speed',nf(s.speed_ms/1000),'km/s'),metric(({uk:'Зміна енергії відносно початкової',en:'Relative change in energy since the start',it:'Variazione relativa dell’energia iniziale',es:'Variación relativa de la energía desde el inicio'})[getLanguage()],sci(s.energy_residual*100),'%',({uk:'0 % означає, що енергія не змінилася.',en:'0% means the energy has not changed.',it:'0% indica che l’energia è rimasta costante.',es:'El 0 % indica que la energía no ha cambiado.'})[getLanguage()]+' · '+(current==='pn'?(lang==='uk'?'Відсікання 1PN + інтегрування':'1PN truncation + integration'):(lang==='uk'?'Інтегрування RK4':'RK4 integration')))];}
 if(current==='jump'){items=[metric('g',nf(s.g_ms2),'m/s²'),metric(lang==='uk'?'Максимальна висота':'Maximum height',nf(s.height_m),'m'),metric(lang==='uk'?'Час польоту':'Flight time',nf(s.flight_s),'s'),metric(lang==='uk'?'Вага на опорі':'Supported weight',nf(s.weight_N),'N',T('massNotWeight'))];}
 if(current==='schwarzschild'){items=[metric('r / r_g',nf(s.r_rg)),metric('dτ / dt',nf(s.rate,6)),metric('v_local / c',nf(s.speed_c,4)),metric(lang==='uk'?'Нев’язка норми':'Normalization residual',sci(s.constraint_error*100),'%')];}
 if(current==='lens'){items=[metric('b / r_g',nf(s.impact_rg)),metric('r_min / r_g',nf(s.closest_rg)),metric(lang==='uk'?'Кут вихідного променя':'Outgoing-ray angle',s.deflection_rad===null?(lang==='uk'?'Захоплено':'Captured'):nf(s.deflection_deg),s.deflection_rad===null?'':'°'),metric('r_g',sci(rg(p.mass*MSUN)/1000),'km')];}
 if(current==='clocks'){const valid=s.filter(r=>r.valid);items=[metric(lang==='uk'?'Порівнюємо тіл':'Objects compared',String(s.length)),metric(lang==='uk'?'Допустимих годинників':'Valid clocks',String(valid.length)),metric(lang==='uk'?'Еталонний інтервал':'Reference interval',nf(p.duration),dayWord(p.duration,lang,3)),metric(lang==='uk'?'Тип спостерігача':'Observer',p.observerType==='static'?(lang==='uk'?'Нерухомий':'Static'):(lang==='uk'?'Орбітальний':'Orbiting'))];}
 $('metrics').innerHTML=items.join('');
 if(Array.isArray(s))$('eventStrip').innerHTML=`<span>T = <b>${seconds(p.duration*DAY)}</b></span><span>${p.mode==='height'?'h: '+tr(heightPreset().labels,lang):'r: '+(p.mode==='absolute'?nf(p.distance)+' AU':nf(p.ratio)+' r_s')}${Object.keys(clockOverrides).length||Object.keys(clockHeightOverrides).length?' · '+(lang==='uk'?'окремі значення в таблиці':'individual values in table'):''}</span><span>${T('clockNote')}</span>`;
 else if(current==='surface')$('eventStrip').innerHTML=`<span>h₀ = <b>${nf(p.height)} m</b></span><span>h = <b>${nf(s.height_m)} m</b></span><span>|v| = <b>${nf(s.speed_ms)} m/s</b></span><span>t = <b>${nf(s.time_s)} s</b></span>`;else $('eventStrip').innerHTML=[s.time_s!==undefined?`<span>t = <b>${seconds(s.time_s)}</b></span>`:current==='lens'?`<span>λ: <b>${nf(time*100,0)}%</b></span>`:'',s.proper_s!==undefined?`<span>τ = <b>${seconds(s.proper_s)}</b></span>`:'',...['x','y','z'].map(k=>`<span>${k} = <b>${sci(s[k+'_m'])} m</b></span>`)].join('');worked(s);if(['jump','clocks'].includes(current))renderComparison(s);else $('comparison').hidden=true;
}
function worked(s){let lines=[];const L=(a,b)=>lang==='uk'?a:b;
 if(current==='surface')lines=[`r = R⊕ + h = ${sci(s.radius_m)} m`,`g = GM⊕/r² = ${sci(s.g_ms2)} m/s²`,`F = mg = ${sci(p.mass)} × ${sci(s.g_ms2)} = ${sci(s.force_N)} N`,`ΔR_CM = m(R⊕ + h)/(M⊕ + m) = ${sci(s.barycenter_shift_m)} m`,L(`Напрям угору вважаємо додатним. На опорі N = F і a_{z} = 0. У вільному падінні N = 0 і a_{z} = −g.`,`Upward is positive. Supported: N = F, a_{z} = 0. Free fall: N = 0, a_{z} = −g.`)];
 if(current==='binary'||current==='pn')lines=[`M = ${nf(p.m1+p.m2)} M☉ = ${sci(model.M)} kg`,`r₀ = ${sci(model.length)} m; t₀ = √(r₀³/GM) = ${seconds(model.time)}`,`r = ${sci(s.radius_m)} m; v_rel = ${sci(s.speed_ms)} m/s`,current==='binary'?`F = Gm₁m₂/r² = ${sci(s.force_N)} N`:`ν = ${nf(model.nu,6)}; max[GM/(rc²), v²/c²] = ${sci(s.pn_parameter)}`,`E/μ = ${sci(s.energy_specific_Jkg)} J/kg`,current==='binary'?`R_CM = (m₁r₁ + m₂r₂)/M = (0, 0, 0)`:`x(rest-mass centroid) = ${sci(s.barycenter_x_m)} m; CM(1PN) = 0`,L('Координати та параметри записуються в CSV у зазначених одиницях.','Coordinates and parameters are recorded in CSV with explicit units.')];
 if(current==='jump')lines=[`g⊕ = ${nf(earth.g,6)} m/s²; h⊕ = ${nf(p.earthHeight)} m`,`v₀ = √(2g⊕h⊕) = ${nf(s.v0_ms,6)} m/s`,`K₀ = mv₀²/2 = ${nf(s.energy_J)} J; P_weight = mg = ${nf(s.weight_N)} N`,`h ≈ v₀²/(2g) = ${nf(s.height_m,6)} m; t_flight ≈ 2v₀/g = ${nf(s.flight_s,6)} s`,`h_exact = Rv₀²/(2GM/R − v₀²) = ${nf(s.exact_height_m,8)} m`,L('Анімація використовує сталу g. Точна висота наведена для перевірки наближення h ≪ R.','Animation uses constant g. Exact height checks the approximation h ≪ R.')];
 if(current==='schwarzschild')lines=[`r_g = GM/c² = ${sci(model.length)} m; t_g = GM/c³ = ${seconds(model.time)}`,`R = ${nf(s.r_rg,5)}; ε = ${nf(model.E,8)}; ℓ = ${nf(model.L,8)}`,`t = ${seconds(s.time_s)}; τ = ${seconds(s.proper_s)}`,`dτ/dt = (1 − 2/R)/ε = ${nf(s.rate,8)}`,`K = 48r_g²/r⁶ = ${sci(s.curvature_m4)} m⁻⁴`];
 if(current==='lens')lines=[`r_g = ${sci(rg(p.mass*MSUN))} m; b = ${nf(p.impact)}r_g = ${sci(s.impact_m)} m`,`bcrit = 3√3r_g ≈ ${nf(3*Math.sqrt(3),6)}r_g; r_photon = 3r_g; r_ISCO = 6r_g`,`α_weak ≈ 4r_g/b = ${nf(s.weak_deflection_rad,6)} rad`,L('Кут у метриках розраховано між скінченними зовнішніми точками; для сильної дефлексії можливі оберти, а кут подано в межах −180…180°.','The metric angle uses finite outer endpoints; strongly bent rays can wind around, while the angle is reported within −180…180°.'),`max |p² − 1 − 2L²/R³| = ${sci(s.null_constraint_error)}`];
 if(current==='clocks'){const row=s.find(r=>r.body==='ton'&&r.valid)||s.find(r=>r.valid);lines=row?[`h = ${sci(row.height_m)} m (${T(row.height_reference==='surface'?'heightSurface':'heightHorizon')}); r = ${row.height_reference==='surface'?'R':'r_s'} + h = ${sci(row.reference_radius_m)} + ${sci(row.height_m)} m`,`${row.label}: M = ${sci(row.mass_kg/MSUN)} M☉; r = ${sci(row.radius_m/AU)} AU`,`r_s = 2GM/c² = ${sci(row.rs_m/AU)} AU; r/r_s = ${nf(row.r_over_rs,6)}`,`dτ/dt = ${nf(row.rate,10)}; 1 − dτ/dt = ${sci(row.rate_deficit)}`,`T = ${seconds(row.reference_s)}; Δt_lost = ${seconds(row.lost_s)}`,`a_hover = ${sci(row.hover_acceleration_ms2)} m/s²; K = ${sci(row.curvature_m4)} m⁻⁴`]:[L('У вибраних точках немає допустимого годинника для цієї зовнішньої моделі. Збільш радіус.','No clock is valid in the selected exterior model. Increase the radius.')];}
 if(view==='disk')lines.push(`i = ${nf(p.inclination)}°; R_obs = ${nf(p.observer)}r_g; R_out = ${nf(p.outer)}r_g`,renderStats?`${renderStats.width} px · ${nf(renderStats.rays,0)} rays · max |null residual| = ${sci(renderStats.maxError)}`:T('rendering'),T('diskScaleNote'));
 $('worked').innerHTML=lines.map(l=>`<p>${esc(l)}</p>`).join('');
}
function renderComparison(s){$('comparison').hidden=false;if(current==='jump'){$('comparison').innerHTML=`<h3>${lang==='uk'?'Однакова початкова швидкість на восьми планетах':'Same initial speed on eight planets'}</h3><div class="table-scroll"><table><thead><tr><th>${T('object')}</th><th>g (${unitLabel('m/s²',lang)})</th><th>h (${unitLabel('m',lang)})</th><th>t (${unitLabel('s',lang)})</th><th>mg (${unitLabel('N',lang)})</th></tr></thead><tbody>${planets.map(b=>{const j=jump(b,p.mass,p.earthHeight);return`<tr><td><span class="body-dot" style="background:${b.color}"></span>${b[lang]}</td><td>${nf(j.g_ms2)}</td><td>${nf(j.height_m)}</td><td>${nf(j.flight_s)}</td><td>${nf(j.weight_N)}</td></tr>`}).join('')}</tbody></table></div><p class="comparison-note" data-brand-managed>${({uk:'Для g використовуємо масу й середній радіус планети, без поправки на обертання. Для Марса отримуємо 3,73 м/с². У моделі марсіанської атмосфери прийнято 3,71 м/с².',en:'We calculate g from mass and mean radius, ignoring rotation. For Mars this gives 3.73 m/s². The Mars atmosphere model uses 3.71 m/s².',it:'Calcoliamo g dalla massa e dal raggio medio, trascurando la rotazione. Per Marte otteniamo 3,73 m/s². Il modello atmosferico marziano usa 3,71 m/s².',es:'Calculamos g a partir de la masa y el radio medio, sin incluir la rotación. Para Marte da 3,73 m/s². El modelo de la atmósfera marciana usa 3,71 m/s².'})[getLanguage()]}</p><p class="comparison-note">${T('jumpGas')}</p>`;return;}
 if(document.activeElement?.dataset.clockBody)return;
 const heights=p.mode==='height',preset=heightPreset(),unit=heights?tr(preset.units,lang):unitLabel('AU',lang),unitM=heights?preset.unit_m:AU;
 $('comparison').innerHTML=`<h3>${lang==='uk'?'Параметри годинників і точні значення':'Clock parameters and precise values'}</h3>${heights?`<p class="comparison-note">${T('heightNote')}</p>`:''}<button class="secondary" id="equalRadii">${T(heights?'equalHeight':'equalRadius')}</button><div class="table-scroll"><table><thead><tr><th>${T('object')}</th><th>${heights?'h':'r'} (${unit})</th>${heights?`<th>r (${unitLabel('AU',lang)})</th>`:''}<th>r / r_s</th><th>${T('rate')}</th><th>${T('delay')}</th></tr></thead><tbody>${s.map(row=>`<tr class="${row.valid?'':'invalid-row'}"><td><span class="body-dot" style="background:${row.color}"></span>${row.label}${heights?`<small class="clock-origin">${T(row.height_reference==='surface'?'heightSurface':'heightHorizon')}</small>`:''}</td><td><input data-clock-body="${row.body}" type="number" min="0" step="any" value="${(heights?row.height_m:row.radius_m)/unitM}" aria-label="${esc(row.label)} ${heights?'h':'r'} (${unit})"></td>${heights?`<td>${sci(row.radius_m/AU,6)}</td>`:''}${row.valid?`<td>${sci(row.r_over_rs)}</td><td>${nf(row.rate,9)}</td><td>${seconds(row.lost_s)}</td>`:`<td colspan="3">${T(row.reason)}</td>`}</tr>`).join('')}</tbody></table></div><p class="comparison-note">${T('clockNote')} ${lang==='uk'?'Якщо темп округлюється до 1, дивись точно обчислене відставання.':'If the rate rounds to 1, inspect the accurately calculated deficit.'}</p>${heights?`<p class="comparison-note">${T('heightSeriesNote')}</p>`:''}`;
}
function cancelDisk(){clearTimeout(diskTimer);renderJob++;if(renderController){renderController.abort();renderController=null;}$('renderProgress').hidden=true;}
async function requestDisk(){
 if(current!=='schwarzschild'||view!=='disk')return;
 const d={inclination:p.inclination,observer:p.observer,outer:p.outer,zoom:p.zoom,exposure:p.exposure,width:Number(p.quality),map:p.map};
 d.height=Math.round(d.width*.625);const key=JSON.stringify(d);if(key===renderedKey&&renderStats)return;
 cancelDisk();const controller=new AbortController();renderController=controller;const job=++renderJob;
 $('renderProgress').hidden=false;$('renderProgress').textContent=T('rendering')+' 0%';
 try{
  const data=await startDiskRender({...d,job},{signal:controller.signal,onProgress:progress=>{if(job===renderJob)$('renderProgress').textContent=T('rendering')+' '+Math.round(progress*100)+'%';},onFallback:error=>console.warn('Gravity Lab: using cooperative ray tracing.',error.message)});
  if(job!==renderJob||controller.signal.aborted)return;
  const canvas=$('diskCanvas');canvas.width=data.width;canvas.height=data.height;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height),0,0);
  renderStats={width:data.width,maxError:data.maxError,hits:data.hits,rays:data.rays,limits:data.limits};renderedKey=key;$('renderProgress').hidden=true;worked(snapshot());
 }catch(error){if(error.name!=='AbortError'&&job===renderJob){console.error('Gravity Lab ray tracing:',error);$('renderProgress').textContent=lang==='uk'?'Не вдалося завершити розрахунок. Натисни «Перерахувати зображення».':'The calculation could not finish. Select “Render image” to retry.';}}
 finally{if(renderController===controller)renderController=null;}
}
function record(values=snapshot(),experiment=current,params=p,silent=false){const rows=Array.isArray(values)?values:[values];for(const value of rows){const clean=Object.fromEntries(Object.entries(value).filter(([,v])=>typeof v==='number'||typeof v==='string'||typeof v==='boolean'||v===null));records.push({id:globalThis.crypto.randomUUID?.()??Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),date:new Date().toISOString(),experiment,params:{...params},values:clean,note:''});}records=records.slice(-10000);saveRecords();if(!silent)toast(T('recorded'));}
function series(){pausePlayback();if(current==='surface')for(let i=0;i<16;i++){const h=i*earth.radius/15;record({...surface(p.mass,h),time_s:0},current,{...p,height:h},true);}if(current==='jump')for(const planet of planets)record({...jump(planet,p.mass,p.earthHeight),time_s:0},current,{...p,planet:planet.id},true);if(current==='binary'||current==='pn')for(let i=0;i<16;i++){const pp={...p,...(current==='binary'?{distance:.1*10**(i/15*2)}:{separation:100*10**(i/15*1.3)})};record(new Binary(pp,current==='pn').snapshot(),current,pp,true);}if(current==='schwarzschild')for(let i=0;i<16;i++){const pp={...p,r0:6+i*2,speed:1,radial:0};record(new Schwarzschild(pp).snapshot(),current,pp,true);}if(current==='lens')for(let i=0;i<20;i++){const b=4+i*.4,r=traceRay(b),l=rg(p.mass*MSUN);record({mass_solar:p.mass,impact_rg:b,impact_m:b*l,closest_rg:r.closest_rg,deflection_rad:r.deflection_rad,ray_status:r.status,null_constraint_error:r.constraint_error},current,{...p,impact:b},true);}if(current==='clocks'&&p.mode==='height'){for(const body of clockBodies)for(const h of clockHeights)record(clockAtHeight(body,h.height_m,p.duration*DAY,p.observerType),current,{...p,heightPreset:h.id,body:body.id},true);}else if(current==='clocks')for(const body of clockBodies)for(let i=0;i<14;i++){const r=p.mode==='absolute'?p.distance*AU*.1*10**(i/13*2):rs(body.mass)*1.01*10**(i/13*3);record(clock(body,r,p.duration*DAY,p.observerType),current,{...p,body:body.id},true);}toast(T('seriesRecorded'));}
function openNotebook(){projectileController?.pause();satelliteController?.pause();transferController?.pause();cosmicController?.pause();pausePlayback();renderNotebook();$('notebook').showModal();}
function renderNotebook(){const previous=$('chartFilter').value;setOptions($('chartFilter'),Object.keys(experiments).map(id=>[id,name(id)]),experiments[previous]?previous:current);updateAxes();renderEntries();$('exportBtn').disabled=!records.length;$('clearBtn').disabled=!records.length;}
function setOptions(el,opts,value){el.innerHTML=opts.map(([v,l])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`).join('');if(!opts.some(o=>o[0]===value)&&opts.length)el.value=opts[0][0];}
function filtered(){return records.filter(r=>r.experiment===$('chartFilter').value);}
function updateAxes(){const rows=filtered(),keys=[...new Set(rows.flatMap(r=>Object.keys(r.values).filter(k=>typeof r.values[k]==='number'&&Number.isFinite(r.values[k]))))];const preferred={transfer:['departure_mjkg','transfer_time_d'],satellite:['drag_multiplier','orbit_turns'],surface:['radius_m','g_ms2'],binary:['radius_m','force_N'],jump:['g_ms2','height_m'],pn:['radius_m','energy_residual'],schwarzschild:['radius_m','rate'],lens:['impact_rg','deflection_rad'],projectile:['x_m','y_m'],clocks:[p.mode==='height'?'height_m':'radius_m','lost_s']}[$('chartFilter').value];setOptions($('chartX'),keys.map(k=>[k,measurementLabel(k)]),keys.includes($('chartX').value)?$('chartX').value:preferred?.[0]);setOptions($('chartY'),keys.map(k=>[k,measurementLabel(k)]),keys.includes($('chartY').value)?$('chartY').value:preferred?.[1]);chart();}
function chart(){const kx=$('chartX').value,ky=$('chartY').value,lx=$('logX').checked,ly=$('logY').checked;const rows=filtered().filter(r=>typeof r.values[kx]==='number'&&typeof r.values[ky]==='number'&&Number.isFinite(r.values[kx])&&Number.isFinite(r.values[ky])&&(!lx||r.values[kx]>0)&&(!ly||r.values[ky]>0));if(!rows.length){$('journalChart').innerHTML=`<text x="420" y="145" fill="#8da4bc" font-size="13" text-anchor="middle">${T('noneNumeric')}</text>`;return;}const x=r=>lx?Math.log10(r.values[kx]):r.values[kx],y=r=>ly?Math.log10(r.values[ky]):r.values[ky];let xmin=Math.min(...rows.map(x)),xmax=Math.max(...rows.map(x)),ymin=Math.min(...rows.map(y)),ymax=Math.max(...rows.map(y));if(xmin===xmax){const pad=Math.abs(xmin)*.1||1;xmin-=pad;xmax+=pad;}if(ymin===ymax){const pad=Math.abs(ymin)*.1||1;ymin-=pad;ymax+=pad;}const X=v=>90+(v-xmin)/(xmax-xmin)*710,Y=v=>250-(v-ymin)/(ymax-ymin)*220;let svg='';for(let i=0;i<5;i++){const xx=xmin+(xmax-xmin)*i/4,yy=ymin+(ymax-ymin)*i/4;svg+=`<line x1="90" y1="${Y(yy)}" x2="800" y2="${Y(yy)}" stroke="#25394e"/><text x="81" y="${Y(yy)+4}" fill="#7f99b1" font-size="9" text-anchor="end">${esc(sci(ly?10**yy:yy,2))}</text><text x="${X(xx)}" y="270" fill="#7f99b1" font-size="9" text-anchor="middle">${esc(sci(lx?10**xx:xx,2))}</text>`;}svg+=`<text x="8" y="16" fill="#bbcdbe" font-size="10">${esc(journalLabel(ky,lang))}${ly?' (log)':''}</text><text x="445" y="294" fill="#bbcdbe" font-size="10" text-anchor="middle">${esc(journalLabel(kx,lang))}${lx?' (log)':''}</text>`;for(const r of rows){const color=clockBodies.find(b=>b.id===r.values.body)?.color||planets.find(b=>b.id===r.values.planet)?.color||'#BDC71E';svg+=`<circle cx="${X(x(r))}" cy="${Y(y(r))}" r="4" fill="${color}" opacity=".8" tabindex="0" data-record="${r.id}"><title>${esc((r.values.body||r.values.planet||name(r.experiment))+': '+kx+' = '+sci(r.values[kx])+', '+ky+' = '+sci(r.values[ky]))}</title></circle>`;}$('journalChart').innerHTML=svg;$('chartReadout').textContent=rows.length+' '+(lang==='uk'?'точок · наведи на точку для деталей':'points · hover for details');}
function measurementLabel(key){
 const special=cosmicLabel(key,getLanguage());if(special)return special;
 const spec={
  transfer_time_d:['flight','days'],transfer_delta_v_kms:['delta','kms'],
  launch_distance_au:['launchDistance','au'],arrival_distance_au:['separation','au'],
  arrival_speed_kms:['arrival','kms'],parking_burn_kms:['parkingBurn','kms'],
  departure_mjkg:['specificWork','mjkg'],departure_gj:['totalWork','gj'],
 };
 if(!spec[key])return journalLabel(key,lang);
 const index=['uk','en','it','es'].indexOf(getLanguage());
 return spec[key].map(part=>transferText[part][index]).join(', ');
}
function parameterLabel(experiment,key){
 if(experiment==='cosmic')return cosmicLabel(key,getLanguage())??key;
 if(experiment==='transfer'){
  const index=['uk','en','it','es'].indexOf(getLanguage());
  if(transferText[key])return transferText[key][index]+(key==='phase'?', °':key==='speed'?', '+transferText.kms[index]:key==='mass'?', '+transferText.kg[index]:'');
 }
 const parameter=experiments[experiment].params.find(item=>item.key===key);
 if(!parameter)return journalLabel(key,lang);
 const unit=unitLabel(parameter.units,lang);
 return tr(parameter.labels,lang)+(unit?', '+unit:'');
}
function entryValue(r,k,v){
 if(r.experiment==='cosmic'&&k==='model'&&['bh','halo'].includes(v))return cosmicWords(getLanguage())[v];
 return typeof v==='number'?sci(v,k==='einstein_arcsec'?5:3):esc(v);
}
function renderEntries(){$('entries').innerHTML=records.length?[...records].reverse().slice(0,150).map(r=>`<article class="journal-entry"><header><h4>${name(r.experiment)}${r.values.body?' · '+esc(r.values.body):r.values.planet?' · '+esc(r.values.planet):''}</h4><button data-delete="${esc(r.id)}">${T('delete')}</button></header><div class="entry-meta">${new Date(r.date).toLocaleString(getLocale())}</div><div class="entry-values">${Object.entries(r.values).filter(([,v])=>v!==null&&v!==undefined).map(([k,v])=>`<span>${esc(measurementLabel(k))}: <b>${entryValue(r,k,v)}</b></span>`).join('')}</div><details><summary class="small muted">${T('parameters')}</summary><div class="entry-values">${Object.entries(r.params).map(([k,v])=>`<span>${esc(parameterLabel(r.experiment,k))}: ${entryValue(r,k,v)}</span>`).join('')}</div></details><textarea data-note="${esc(r.id)}" maxlength="3000" placeholder="${T('notes')}" aria-label="${T('notes')}">${esc(r.note)}</textarea></article>`).join(''):`<p class="empty">${T('noRecords')}</p>`;}
function csvCell(v){let s=String(v??'');if(/^[=+@\t\r]/.test(s)||(/^\-/.test(s)&&!Number.isFinite(Number(s))))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function exportCSV(){const keys=[...new Set(records.flatMap(r=>Object.keys(r.values)))],head=['id','date','experiment','params_json','note',...keys],rows=records.map(r=>[r.id,r.date,r.experiment,JSON.stringify(r.params),r.note,...keys.map(k=>r.values[k]??'')]);const content='\uFEFF'+[head,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='gravity-lab-measurements.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);}
function parseCSV(text){const rows=[];let row=[],cell='',quoted=false;text=text.replace(/^\uFEFF/,'');for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v!==''))rows.push(row);row=[];cell='';}else cell+=c;}row.push(cell);if(row.some(v=>v!==''))rows.push(row);return rows;}
async function importCSV(file){if(!file)return;if(file.size>5e6){toast('CSV < 5 MB');return;}try{const rows=parseCSV(await file.text()),head=rows.shift();if(!['experiment','params_json','date'].every(k=>head.includes(k)))throw Error();let count=0;for(const cells of rows.slice(0,1000)){const o=Object.fromEntries(head.map((k,i)=>[k,cells[i]??'']));if(!experiments[o.experiment])continue;const values={};for(const k of head){if(['id','date','experiment','params_json','note'].includes(k)||o[k]==='')continue;values[k]=o[k]==='true'?true:o[k]==='false'?false:Number.isFinite(Number(o[k]))?Number(o[k]):o[k];}records.push({id:globalThis.crypto.randomUUID?.()??Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),date:o.date,experiment:o.experiment,params:JSON.parse(o.params_json),note:o.note,values});count++;}records=records.slice(-10000);saveRecords();renderNotebook();toast((lang==='uk'?'Імпортовано: ':'Imported: ')+count);}catch{toast(lang==='uk'?'Не вдалося прочитати CSV цієї лабораторії.':'Could not read this laboratory’s CSV format.');}}
function share(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('experiment',current);u.searchParams.set('lang',getLanguage());u.searchParams.set('view',view);if(view==='cube'){u.searchParams.set('cube_probe_visible',Number(cube.probeVisible));u.searchParams.set('cube_mode',cube.mode);u.searchParams.set('cube_point',cube.point.join(','));u.searchParams.set('cube_density',cube.density);u.searchParams.set('cube_reference',Number(cube.reference));u.searchParams.set('cube_cutaway',Number(cube.cutaway));if(current!=='clocks'){u.searchParams.set('grid_unit',geometryReference.unit);u.searchParams.set('grid_outer',geometryReference.outer);}}if(['schwarzschild','lens'].includes(current)&&p.geometryScaleMode==='fixed'){u.searchParams.set('grid_unit',geometryReference.unit);u.searchParams.set('grid_outer',geometryReference.outer);}for(const [k,v] of Object.entries(p))u.searchParams.set(k,v);if(current==='clocks'){for(const [id,r] of Object.entries(clockOverrides))u.searchParams.set('r_'+id,r/AU);for(const [id,h] of Object.entries(clockHeightOverrides))u.searchParams.set('h_'+id,h);}$('shareUrl').value=u.href;pausePlayback();$('shareDialog').showModal();}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{setLanguage(b.dataset.lang);lang=getLanguage()==='uk'?'uk':'en';labels();localizeDOM();if($('notebook').open)renderNotebook();}));
for(const id of ['newtonNav','grNav'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-exp]');if(b)select(b.dataset.exp);});
$('params').addEventListener('input',e=>{const el=e.target;if(el.type==='range'){changeParam(el);return;}if(current==='surface'&&el.dataset.key==='height'&&el.value!==''&&Number.isFinite(Number(el.value))&&Number(el.value)>=0&&Number(el.value)<=100000)changeParam(el);});$('params').addEventListener('change',e=>{if(e.target.type==='range')return;changeParam(e.target);});
function changeParam(el){const key=el.dataset.key;if(!key)return;const q=experiments[current].params.find(x=>x.key===key);let value=['select','planet'].includes(q.type)?el.value:Number(el.value);if(typeof value==='number'&&(!Number.isFinite(value)||value<q.min||value>q.max)){el.setCustomValidity(T('invalid'));el.reportValidity();return;}el.setCustomValidity('');p[key]=value;
 if(current==='schwarzschild')document.querySelectorAll('.orbit-presets button').forEach((b,i)=>b.setAttribute('aria-pressed',String(p.r0===12&&p.radial===0&&p.speed===[1,.95,.9][i])));
 if(q.type==='range')el.setAttribute('aria-valuetext',nf(value,6)+' '+parameterUnit(q,value));if(['schwarzschild','lens'].includes(current)&&key==='geometryScaleMode'){if(value==='relative')fitGeometry();update();return;}if(q.disk){if(q.type==='range')$('o-'+key).textContent=nf(value,3)+' '+parameterUnit(q,value);renderStats=null;cancelDisk();update();$('renderProgress').hidden=false;$('renderProgress').textContent=T('rendering');diskTimer=setTimeout(requestDisk,180);return;}if(key==='object')p.mass={person:50,car:1500,house:1e6,block:2}[value];if(current==='clocks'&&['mode','distance','ratio','heightPreset'].includes(key)){clockOverrides={};clockHeightOverrides={};}if(['object','mode'].includes(key))controls();else if(q.type==='range')$('o-'+key).textContent=nf(value,3)+' '+parameterUnit(q,value);reset();}
for(const [id,key] of [['cubeProbeVisible','probeVisible'],['cubeMode','mode'],['cubeDensity','density'],['cubeReference','reference'],['cubeCutaway','cutaway'],['cubeBody','body']])$(id).addEventListener('change',e=>{cube[key]=key==='density'?Number(e.target.value):['body','mode'].includes(key)?e.target.value:e.target.checked;update();});

for(let i=0;i<3;i++)$('cube'+'XYZ'[i]).addEventListener('input',e=>{cube.point[i]=Number(e.target.value);cube.probeVisible=true;update();});
$('viewTabs').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(!b)return;view=b.dataset.view;if(view==='cube'){scene.yaw=-.25;scene.pitch=.28;}if(view!=='disk')cancelDisk();viewTabs();controls();update();if(view==='disk')requestDisk();});
let suppressPlayClick=false;
$('playBtn').addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 suppressPlayClick=running;
 if(running)pausePlayback();
});
$('playBtn').addEventListener('pointercancel',()=>{suppressPlayClick=false;});
$('playBtn').addEventListener('keydown',e=>{
 if(e.key!==' '&&e.key!=='Enter')return;
 e.preventDefault();suppressPlayClick=false;
 if(!e.repeat)togglePlayback();
});
$('playBtn').addEventListener('click',()=>{
 if(suppressPlayClick){suppressPlayClick=false;return;}
 togglePlayback();
});$('resetBtn').addEventListener('click',reset);$('stepBtn').addEventListener('click',()=>{advance(current==='schwarzschild'?1:current==='lens'?.01:.05);update();});$('captureBtn').addEventListener('click',()=>record());$('seriesBtn').addEventListener('click',series);$('shareBtn').addEventListener('click',share);$('renderBtn').addEventListener('click',()=>{renderedKey='';requestDisk();});$('diskPresets').addEventListener('click',e=>{const b=e.target.closest('[data-disk-angle]');if(!b)return;p.inclination=Number(b.dataset.diskAngle);renderStats=null;controls();update();requestDisk();});$('fitGeometry').addEventListener('click',()=>{fitGeometry();scene.zoom=1;update();});$('cameraReset').addEventListener('click',()=>{if(view==='cube'){scene.yaw=-.25;scene.pitch=.28;scene.zoom=1;draw();}else scene.reset();});$('zoomIn').addEventListener('click',()=>{scene.zoom=Math.min(4,scene.zoom*1.2);draw();});$('zoomOut').addEventListener('click',()=>{scene.zoom=Math.max(.3,scene.zoom/1.2);draw();});
$('timeline').addEventListener('input',e=>{const target=Number(e.target.value);pausePlayback(false);if(target<modelTime()){if(model)model=current==='schwarzschild'?new Schwarzschild(p):new Binary(p,current==='pn');else{time=0;surfaceY=[p.height||0,0];history=[];}done=false;reason='';}advance(Math.max(0,target-modelTime()));update();});
$('comparison').addEventListener('change',e=>{const id=e.target.dataset.clockBody;if(id){const value=Number(e.target.value);if(Number.isFinite(value)&&(p.mode==='height'?value>=0:value>0)){if(p.mode==='height')clockHeightOverrides[id]=value*heightPreset().unit_m;else clockOverrides[id]=value*AU;e.target.blur();update();}}});$('comparison').addEventListener('click',e=>{if(e.target.id==='equalRadii'){clockOverrides={};clockHeightOverrides={};update();}});
$('journalBtn').addEventListener('click',openNotebook);$('exportBtn').addEventListener('click',exportCSV);$('importBtn').addEventListener('click',()=>$('importFile').click());$('importFile').addEventListener('change',e=>{importCSV(e.target.files[0]);e.target.value='';});$('clearBtn').addEventListener('click',()=>{if(confirm(T('clearConfirm'))){records=[];saveRecords();renderNotebook();}});$('entries').addEventListener('click',e=>{const b=e.target.closest('[data-delete]');if(b){records=records.filter(r=>r.id!==b.dataset.delete);saveRecords();renderNotebook();}});$('entries').addEventListener('input',e=>{const r=records.find(r=>r.id===e.target.dataset.note);if(r){r.note=e.target.value;saveRecords();}});$('chartFilter').addEventListener('change',updateAxes);for(const id of ['chartX','chartY','logX','logY'])$(id).addEventListener('change',chart);
for(const event of ['pointerover','focusin'])$('journalChart').addEventListener(event,e=>{const r=records.find(r=>r.id===e.target.dataset.record);if(r)$('chartReadout').textContent=(r.values.body||r.values.planet||name(r.experiment))+': '+$('chartX').value+' = '+sci(r.values[$('chartX').value])+', '+$('chartY').value+' = '+sci(r.values[$('chartY').value]);});
document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));$('copyBtn').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('shareUrl').value);$('shareDialog').close();toast(T('copied'));}catch{$('shareUrl').select();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pausePlayback();satelliteController?.pause();transferController?.pause();cosmicController?.pause();}});
const playback=new AnimationLoop(dt=>{
 if(!running)return;
 const rate=current==='schwarzschild'?25:current==='binary'||current==='pn'?.6:current==='lens'?.1:1;
 // Cap integration work per frame without enlarging the physics time step.
 // Advance and paint together: the paused model matches the last shown frame.
 advance(dt*rate*Number($('speed').value),4);
 update();
});
function pausePlayback(refresh=true){running=false;playback.stop();if(refresh)syncPlay();}
function togglePlayback(){
 if(current==='surface'&&p.support==='fall'&&p.height===0)return;
 if(running){pausePlayback();return;}
 if(done)reset();
 running=true;syncPlay();playback.start();
}

const query=new URLSearchParams(location.search);pageMode=experiments[query.get('experiment')]?'lab':['newton','gr'].includes(query.get('section'))?'section':'home';pageSection=query.get('section')==='gr'?'gr':'newton';if(['uk','en'].includes(query.get('lang')))lang=query.get('lang');if(experiments[query.get('experiment')])current=query.get('experiment');p=defaultParams(current);for(const q of experiments[current].params){if(!query.has(q.key))continue;const v=query.get(q.key);if(['select','planet'].includes(q.type)){const valid=q.type==='planet'?planets.map(b=>b.id):q.options.map(o=>o[0]);if(valid.includes(v))p[q.key]=v;}else if(Number.isFinite(Number(v))&&Number(v)>=q.min&&Number(v)<=q.max)p[q.key]=Number(v);}
if(current==='clocks')for(const b of clockBodies){const r=Number(query.get('r_'+b.id));if(Number.isFinite(r)&&r>0)clockOverrides[b.id]=r*AU;const h=Number(query.get('h_'+b.id));if(query.has('h_'+b.id)&&Number.isFinite(h)&&h>=0)clockHeightOverrides[b.id]=h;}view=current==='clocks'?'geometry':current==='pn'?'scene':experiments[current].category==='gr'?'cube':'scene';cube.gain=current==='pn'?400:8;cube.density=current==='pn'?7:4;if(['cube','geometry','scene','worldline','disk'].includes(query.get('view')))view=query.get('view');if(['deform','geodesic'].includes(query.get('cube_mode')))cube.mode=query.get('cube_mode');if(clockBodies.some(b=>b.id===query.get('cube_body')))cube.body=query.get('cube_body');if(query.has('cube_point')){const v=query.get('cube_point').split(',').map(Number);if(v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=.9))cube.point=v;}if([3,4,5,7].includes(Number(query.get('cube_density'))))cube.density=Number(query.get('cube_density'));cube.probeVisible=query.get('cube_probe_visible')==='1';cube.reference=query.has('cube_reference')?query.get('cube_reference')==='1':current==='pn';cube.cutaway=query.get('cube_cutaway')==='1';$('cubeDensity').value=cube.density;$('cubeReference').checked=cube.reference;$('cubeCutaway').checked=cube.cutaway;for(let i=0;i<3;i++)$('cube'+'XYZ'[i]).value=cube.point[i];if(query.has('grid_unit')&&query.has('grid_outer')){const unit=Number(query.get('grid_unit')),outer=Number(query.get('grid_outer'));if(Number.isFinite(unit)&&unit>0&&unit<1e30&&Number.isFinite(outer)&&outer>0&&outer<1e6)geometryReference={unit,outer};}viewTabs();if(view==='cube'){scene.yaw=-.25;scene.pitch=.28;}reset();labels();updateRecordCount();

initLocalization();
