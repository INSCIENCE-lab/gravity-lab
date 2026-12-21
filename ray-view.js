import {plane,trace} from './ray-paths.js?v=1';
import {rayWords} from './ray-words.js?v=1';
const {cos,sin,hypot,PI,abs,min,max}=Math;
const tau=2*PI;
const clamp=(a,x,b)=>max(a,min(b,x));
export function sceneHTML(lang){
 const t=rayWords(lang);
 return `<section class="rv" aria-labelledby="rvTitle">
 <div class="rv-top"><strong id="rvTitle">${t.title}</strong><div class="rv-views">
 ${['oblique','side','axis'].map(k=>`<button data-camera="${k}">${t[k]}</button>`).join('')}</div></div>
 <canvas class="rv-space" tabindex="0" role="img" aria-label="${t.title} ${t.rotate}" aria-describedby="rvExplanation"></canvas>
 <div class="rv-line"><button data-ray="play"></button><button data-ray="rewind" title="${t.replay}" aria-label="${t.replay}">↺</button>
 <input type="range" step=".1" min="0" max="100" aria-label="${t.progress}"><output></output></div>
 <div class="rv-checks">${['straight','thin','marks'].map(k=>`<label><input type="checkbox" data-ray="${k}" ${k==='thin'?'':'checked'}>${t[k]}</label>`).join('')}</div>
 </section>`;
}
function cloud(){
 let seed=413792;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const stars=Array.from({length:340},()=>[r(),r(),.2+r()**4*1,r()]);
 const halo=Array.from({length:105},()=>{
  const u=2*r()-1,v=Math.sqrt(1-u*u),a=r()*tau,d=.28*r()**.72;
  return [d*u,d*v*cos(a),d*v*sin(a),.13+.87*r(),a];
 });
 const disk=Array.from({length:3200},()=>{
  const d=r()**1.19,angle=PI*(r()>.5)+3.1*Math.log(.09+d)+(r()+r()-1)*(.55+d*.6);
  const y=d*cos(angle),z=d*sin(angle);
  return [.15*(.28*y-.65*z+.1*r()-.05),.15*(.8*y-.52*z),.15*(.5*y+.76*z),r()**3,d];
 });
 return {stars,halo,disk};
}
function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function poly(c,pts,color,w=1){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
}
function sample(pts,progress){
 let i=1;
 while(i<pts.length-1&&(pts[i][0]+1)/2<progress)i++;
 const a=pts[i-1],b=pts[i],k=(2*progress-1-a[0])/(b[0]-a[0]);
 return a.map((x,j)=>x+(b[j]-x)*k);
}
const lensX=2*plane-1;
function paintBackground(c,w,h,project,sz,p,geo,scene,t,thin,straight,axis){
 const {stars,halo,disk}=scene;
 const origin=project(lensX,0,0),src=project(...geo.start),obs=project(1,0,0);
 c.fillStyle='#040915';c.fillRect(0,0,w,h);
 glow(c,w*.52,h*.48,w*.59,'#1930664d');
 for(const [x,y,r,a] of stars){c.globalAlpha=.13+.53*a;dot(c,w*x,h*y,r,'#b6d4fc')}
 c.globalAlpha=1;
 c.setLineDash([2,6]);poly(c,[project(-1,0,0),obs],'#8397bf65');
 if(straight){c.setLineDash([6,5]);poly(c,[src,obs],'#edeffaac',1.3)}
 c.setLineDash([]);
 if(thin){
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>project(lensX,.49*u,.49*v));
  poly(c,corners,'#82d6ff9e');c.fillStyle='#4da6ea20';c.fill();
  for(let k=-4;k<=4;k++){
   poly(c,[project(lensX,.098*k,-.49),project(lensX,.098*k,.49)],'#75daf82b');
   poly(c,[project(lensX,-.49,.098*k),project(lensX,.49,.098*k)],'#75daf82b');
  }
 }
 const g=geo.aligned&&thin?geo.ring:0;
 if(g){
  const ring=Array.from({length:97},(_,i)=>project(lensX,g*cos(i*tau/96),g*sin(i*tau/96)));
  c.setLineDash([3,5]);poly(c,ring,'#ffdf82ab',1.1);c.setLineDash([]);
 }
 c.globalCompositeOperation='lighter';
 if(!axis){
  glow(c,...src.slice(0,2),sz*.2,'#428dff53');
  for(const [dx,dy,dz,l,d] of disk){
   const [x,y]=project(geo.start[0]+dx,geo.start[1]+dy,geo.start[2]+dz);
   c.globalAlpha=(.15+l*.65)*(1-.5*d);dot(c,x,y,max(.35,sz*(.0019+.004*l)),d<.23?'#ffcf9b':l>.95?'#d592dd':'#6899ff');
  }
  c.globalAlpha=1;glow(c,src[0],src[1],sz*.042,'#ffdeac');dot(c,src[0],src[1],2.3,'#fff9f2');
 }
 const [x,y]=origin,unit=max(100,sz);
 if(p.kind==='halo'){
  const r=sz*(.275+.034*Math.log(p.halo));
  glow(c,x,y,r*1.24,'#386cff44');glow(c,x,y,r*.59,'#6c4cb854');
  for(const [a,b,d,l,t] of halo){
   const factor=4/p.concentration;
   const [X,Y]=project(lensX+a*factor,b*factor,d*factor);
   c.save();c.translate(X,Y);c.rotate(t);c.scale(1,.36+.5*l);
   glow(c,0,0,unit*(.008+.034*l*l),l>.5?'#deb88788':'#6583eea8');
   dot(c,0,0,.45+1.05*l,'#e6d6bf');c.restore();
  }
  glow(c,x,y,.058*unit,'#e7bd8480');dot(c,x,y,1.6,'#fff9e9');
 }else{
  // At a large offset the secondary image can pass much closer to the
  // axis than the size of an illustrative icon. Reduce the icon too.
  const d=min(...geo.rays.map(ray=>hypot(ray.x,ray.y)))*geo.stretch*(1-plane)*sz;
  const r=min(14,.038*unit,max(.55,.5*d));
  glow(c,x,y,max(9,r*2.5),'#ffa34cb7');c.globalCompositeOperation='source-over';
  if(r<5){
   c.strokeStyle='#e9bf86b5';c.lineWidth=1.2;c.setLineDash([3,4]);
   c.beginPath();c.arc(x,y,12,0,tau);c.stroke();c.setLineDash([]);
  }
  dot(c,x,y,r+min(1.2,r*.45),'#fcce81');dot(c,x,y,r,'#010209');
 }
 c.globalCompositeOperation='source-over';
 if(!axis){
  c.save();c.translate(obs[0],obs[1]);c.rotate(Math.atan2(obs[1]-y,obs[0]-x));const f=clamp(.48,sz/300,1.05);c.scale(f,f);
  const barrel=c.createLinearGradient(0,-12,0,12);
  ['#7187aa','#e2edff','#415d8d','#2b405b','#819ebe'].forEach((cc,i)=>barrel.addColorStop(i/4,cc));
  c.fillStyle=barrel;c.fillRect(0,-11,26,22);c.fillRect(26,-6,9,12);
  c.fillStyle='#223455';c.fillRect(4,-11,2,22);c.fillRect(22,-11,3,22);
  c.beginPath();c.ellipse(0,0,4.8,11,0,0,tau);c.fillStyle='#305384';c.fill();c.strokeStyle='#bdf4ff';c.lineWidth=1.4;c.stroke();c.restore();
  glow(c,obs[0],obs[1],11,'#55cdff');dot(c,obs[0],obs[1],2,'white');
 }
 // Keep the names readable even in end-on views.
 const label=(text,point,bottom,color)=>{
  const fs=w<385?11:13;c.font='500 '+fs+'px NAMU, sans-serif';
  const width=c.measureText(text).width+14;
  const y=bottom?h-21:21,x=clamp(width/2+4,point[0],w-width/2-4);
  if(abs(y-point[1])>40){
   const sign=bottom?-1:1;
   poly(c,[[x,y+sign*14],[point[0],point[1]-sign*18]],color+'52');
  }
  c.fillStyle='#0b172cec';c.beginPath();c.roundRect(x-width/2,y-12,width,24,7);c.fill();
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+1);
 };
 if(!axis&&abs(obs[0]-src[0])>128){label(t.source,src,false,'#c3dfff');label(t.observer,obs,false,'#ace8ff')}
 label(t[p.kind],origin,true,'#e3ccff');
}
// Rotate the three spatial coordinates, then orthographically project.
// The axial view deliberately hides the foreground telescope.
export function mountScene(panel,lang,onPause){
 const root=panel.querySelector('.rv'),$=s=>root.querySelector(s),t=rayWords(lang);
 const canvas=$('canvas'),c=canvas.getContext('2d'),layer=document.createElement('canvas');
 const slider=$('[type=range]'),play=$('[data-ray=play]'),check=k=>$('[data-ray="'+k+'"]').checked;
 const particles=cloud(),media=matchMedia('(prefers-reduced-motion: reduce)');
 let running=!media.matches,visible=false,progress=media.matches ? .68 : 0,last=0,raf=0;
 let spin=1.3,yaw=.38,tilt=-.17,mode='oblique',gesture=null,geo,p,m,frame,project,scale,w,h,ratio,dirty=true;
 function angle(){
  if(mode==='side')spin=PI/2-Math.atan2(p.y,p.x);
  const a=cos(yaw),b=sin(yaw),d=cos(tilt),e=sin(tilt),r=cos(spin),s=sin(spin);
  
  const zoom=mode==='axis'?1.35:1;
  scale=min(w*.381,h*.69)*zoom;
  project=(x,u,v)=>{
   const y=r*u-s*v,z=s*u+r*v,depth=x*b-y*a;
   return [w*.5+scale*(x*a+y*b),h*.5+scale*(z*d+depth*e),depth*d-z*e];
  };
  if(mode!=='axis'){
   const pts=[geo.start,geo.end,[lensX,0,0],...geo.rays.flatMap(ray=>ray.points.filter((_,i)=>i%7===0))];
   let f=1;
   for(const pt of pts){
    const [X,Y]=project(...pt);
    f=min(f,(w*.5-18)/max(1,abs(X-w*.5)),(h*.5-37)/max(1,abs(Y-h*.5)));
   }
   scale*=f;
  }
 }
 function still(){
  dirty=false;angle();
  const base=layer.getContext('2d');base.setTransform(ratio,0,0,ratio,0,0);
  paintBackground(base,w,h,project,scale,p,geo,particles,t,check('thin'),check('straight'),mode==='axis'||abs(yaw)>1.39);
  for(const ray of geo.rays){
   const pts=ray.points.map(x=>project(...x));
   poly(base,pts,ray.color+'20',5);poly(base,pts,ray.color+(geo.aligned?'8c':'b0'),1.4);
  }
 }
 function draw(){
  if(!geo||!w||!h||!visible)return;
  if(dirty)still();
  c.setTransform(1,0,0,1,0,0);c.drawImage(layer,0,0);
  c.setTransform(ratio,0,0,ratio,0,0);
  for(const {points,color} of geo.rays){
   const cur=min(1,progress);
   const [x,y]=project(...sample(points,cur));
   const trail=[...Array(18)].map((_,i)=>project(...sample(points,max(0,cur-(17-i)*.006))));
   const g=c.createLinearGradient(...trail[0].slice(0,2),x+.01,y+.01);
   g.addColorStop(0,color+'00');g.addColorStop(1,color);poly(c,trail,g,2.6);
   glow(c,x,y,13,color+'d0');dot(c,x,y,3.1,color);dot(c,x,y,1.8,'#ffffff');
  }
  slider.value=min(progress,1)*100;$('output').textContent=Math.round(min(1,progress)*100)+'%';
 }
 function tick(time){
  raf=0;if(!visible||!running)return;
  if(last)progress+=min(100,time-last)/6000;
  if(progress>1.075)progress=0;
  last=time;draw();raf=requestAnimationFrame(tick);
 }
 function state(){
  cancelAnimationFrame(raf);raf=0;last=0;
  play.textContent=running?'Ⅱ '+t.pause:'▶ '+t.play;
  if(visible&&running)raf=requestAnimationFrame(tick);
 }
 function pause(){running=false;state()}
 function mark(){
  for(const mark of panel.querySelectorAll('.rv-pins'))mark.remove();
  if(!check('marks')||!geo||panel.classList.contains('rv-expanded'))return;
  for(const side of ['left','right']){
   const pins=document.createElement('div');pins.className='rv-pins';pins.setAttribute('aria-hidden','true');
   panel.querySelector('[data-sky="'+side+'"]').parentElement.append(pins);
   const compact=geo.aligned&&m.einstein/frame.right*panel.querySelector('[data-sky="right"]').clientWidth<20;
   const data=side==='left'?[{x:p.x,y:p.y,color:'#fff'}]:compact?[]:geo.rays;
   for(const r of data){
    const pin=document.createElement('i');
    pin.style.cssText='left:'+(50+100*r.x/frame[side])+'%;top:'+(50+100*r.y/frame[side])+'%;color:'+r.color;
    pins.append(pin);
   }
  }
 }
 function refresh(){
  if(!m)return;
  geo=trace(m,p,check('thin'));dirty=true;
  const n=geo.rays.length;
  const txt=geo.aligned?t.ring:n===1?t.one:t.count+' · '+n+'. '+t.many+' '+t.small;
  const el=panel.querySelector('#rvExplanation');
  const message=txt+(p.kind==='bh'?' '+t.bhScale:'');
  if(message!==el.textContent)el.textContent=message;
  mark();draw();
 }
 function camera(k){
  mode=k;
  if(k==='oblique'){yaw=.38;spin=1.3;tilt=-.17}
  if(k==='axis'){yaw=PI/2;spin=0;tilt=0}
  if(k==='side'){yaw=0;tilt=0}
  root.querySelectorAll('[data-camera]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.camera===mode));
  dirty=true;draw();
 }
 root.onclick=e=>{
  e.stopPropagation();const el=e.target.closest('button');if(!el)return;
  if(el.dataset.camera)camera(el.dataset.camera);
  if(el===play){onPause();running=!running;if(progress>=1)progress=0;state();draw()}
  if(el.dataset.ray==='rewind'){onPause();progress=0;state();draw()}
 };
 root.oninput=e=>{
  e.stopPropagation();
  if(e.target===slider){onPause();pause();progress=+slider.value/100;draw()}
  else refresh();
 };
 canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);gesture=[e.clientX,e.clientY,yaw,spin];
 };
 canvas.onpointermove=e=>{
  if(!gesture||!e.isPrimary)return;
  yaw=clamp(-1.55,gesture[2]+(e.clientX-gesture[0])*4/w,1.55);
  spin=gesture[3]-(e.clientY-gesture[1])*5/h;
  camera('free');
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>gesture=null;
 canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow')&&e.key!=='Home')return;
  e.preventDefault();if(e.key==='Home')return camera('oblique');
  yaw=clamp(-1.55,yaw+(e.key==='ArrowRight' ? .12 : e.key==='ArrowLeft'?-.12:0),1.55);
  spin+=e.key==='ArrowDown'?-.15:e.key==='ArrowUp' ? .15 : 0;camera('free');
 };
 const ro=new ResizeObserver(()=>{
  w=canvas.clientWidth;h=canvas.clientHeight;ratio=min(2,devicePixelRatio||1);
  if(!w||!h)return;
  canvas.width=layer.width=Math.round(w*ratio);canvas.height=layer.height=Math.round(h*ratio);
  dirty=true;mark();draw();
 });
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;state();draw()});
 const reduced=()=>{if(media.matches)pause()};
 media.addEventListener('change',reduced);
 ro.observe(canvas);io.observe(canvas);camera('oblique');state();
 return {pause,refresh,update(params,model,fields){p=params;m=model;frame=fields;refresh()},
  reset(){progress=0;camera('oblique');for(const el of root.querySelectorAll('[type=checkbox]'))el.checked=el.defaultChecked;running=!media.matches;state()},
  destroy(){cancelAnimationFrame(raf);io.disconnect();ro.disconnect();media.removeEventListener('change',reduced)}};
}
