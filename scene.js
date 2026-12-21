import {drawPlanetIllustration} from './planet-illustrations.js?v=1';
import {translate,getLanguage} from './locales.js?v=labreview1';
import {norm,scale,unit,add,rotateOrbit,earth,planets,jump,flamm,rg,C,sampleRay} from './physics.js?v=fullaudit2';
// Tangential launch at unit separation. For a bound Newtonian
// orbit r_max = a(1+e). Near escape, bound the frame by the
// parabolic radial-speed limit over the 60-unit simulation.
function binaryFrame(model,positions){
 const {m1,m2,speed}=model.p;
 const share=Math.max(m1,m2)/(m1+m2);
 const apo=speed<Math.SQRT2 ? Math.min((1+90*Math.SQRT2)**(2/3),speed**2/(2-speed**2)) : 1;
 return Math.max(1.35,share*apo*1.09,...positions.map(p=>norm(p)*1.09));
}
export class Scene {
 // Keep the trail in frame when a pair approaches again.
 frameFor(model,size){
  if(this.frameModel!==model){this.frameModel=model;this.frameSize=0;}
  return this.frameSize=Math.max(this.frameSize,size);
 }
 constructor(canvas,redraw){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.yaw=-.35;this.pitch=.65;this.zoom=1;this.redraw=redraw;this.dragging=false;this.stars=Array.from({length:100},(_,i)=>[(Math.sin(i*127.1)*43758.5453)%1,(Math.sin(i*71.3+1)*9182.17)%1,.3+(i%4)*.2]);new ResizeObserver(()=>{this.resize();redraw();}).observe(canvas.parentElement);canvas.addEventListener('pointerdown',e=>{this.dragging=true;this.last=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(this.dragging){this.yaw+=(e.clientX-this.last[0])*.008;this.pitch=Math.max(-1.4,Math.min(1.4,this.pitch+(e.clientY-this.last[1])*.006));this.last=[e.clientX,e.clientY];redraw();}});canvas.addEventListener('pointerup',()=>this.dragging=false);canvas.addEventListener('pointercancel',()=>this.dragging=false);canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=Math.max(.3,Math.min(4,this.zoom*Math.exp(-e.deltaY*.001)));redraw();},{passive:false});canvas.addEventListener('keydown',e=>{if(canvas.dataset.experiment==='jump'&&canvas.dataset.view==='scene')return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')this.yaw-=.1;if(e.key==='ArrowRight')this.yaw+=.1;if(e.key==='ArrowUp')this.pitch=Math.min(1.4,this.pitch+.1);if(e.key==='ArrowDown')this.pitch=Math.max(-1.4,this.pitch-.1);if(e.key==='+')this.zoom=Math.min(4,this.zoom*1.1);if(e.key==='-')this.zoom=Math.max(.3,this.zoom/1.1);redraw();}});this.resize();}
 resize(){const rect=this.canvas.parentElement.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);this.W=rect.width||800;this.H=rect.height||500;this.canvas.width=Math.round(this.W*d);this.canvas.height=Math.round(this.H*d);this.ctx.setTransform(d,0,0,d,0,0);}
 reset(){this.yaw=-.35;this.pitch=.65;this.zoom=1;this.redraw();}
 clear(extent=1.8){const c=this.ctx;c.clearRect(0,0,this.W,this.H);c.fillStyle='#080e1c';c.fillRect(0,0,this.W,this.H);for(const [x,y,r] of this.stars){c.fillStyle='#788ba633';c.beginPath();c.arc(Math.abs(x)*this.W,Math.abs(y)*this.H,r,0,Math.PI*2);c.fill();}this.S=Math.min(this.W*.36,this.H*.37)/extent*this.zoom;this.cx=this.W*.5;this.cy=this.H*.53;}
 project(v){const [x,y,z]=v,a=x*Math.cos(this.yaw)-y*Math.sin(this.yaw),b=x*Math.sin(this.yaw)+y*Math.cos(this.yaw);return[this.cx+a*this.S,this.cy+(b*Math.sin(this.pitch)-z*Math.cos(this.pitch))*this.S,b*Math.cos(this.pitch)+z*Math.sin(this.pitch)];}
 text(text,x,y,color='#839ab3',size=10,align='left'){const c=this.ctx;c.fillStyle=color;c.font=`${Math.max(size,this.W>=640?16:14)}px NAMU, sans-serif`;c.textAlign=align;const label=translate(text), width=c.measureText(label).width;
 const offset=align==='center'?width/2:align==='right'?width:0;
 if(x>=0&&x<=this.W)x=Math.max(4+offset,Math.min(x,this.W-width+offset-4));
 if(this.canvas.dataset.view==='cube'&&y>63&&y<this.H-119){
  c.save();c.fillStyle='#080e1ced';c.fillRect(x-offset-3,y-15,width+6,20);c.restore();
 }
 c.fillText(label,x,y,this.W-8);}
 label(text,p,color='#839ab3',dy=-15){const q=this.project(p);this.text(text,q[0]+10,q[1]+dy,color,10);}
 line(a,b,color='#334763',width=1,dashed=false){const c=this.ctx,A=this.project(a),B=this.project(b);c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dashed?[3,5]:[]);c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);c.stroke();c.setLineDash([]);}
 path(points,color='#BDC71E',width=1.5){if(points.length<2)return;const c=this.ctx;c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(let i=0;i<points.length;i++){const p=this.project(points[i]);if(i===0)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);}c.stroke();}
 arrow(a,b,color='#e5b66f'){this.line(a,b,color,1.5);const p=this.project(a),q=this.project(b),ang=Math.atan2(q[1]-p[1],q[0]-p[0]),c=this.ctx;c.fillStyle=color;c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q[0]-8*Math.cos(ang-.4),q[1]-8*Math.sin(ang-.4));c.lineTo(q[0]-8*Math.cos(ang+.4),q[1]-8*Math.sin(ang+.4));c.closePath();c.fill();}
 sphere(p,r,color,glow=false){const q=this.project(p),c=this.ctx;if(glow){const g=c.createRadialGradient(q[0],q[1],r*.6,q[0],q[1],r*2.5);g.addColorStop(0,color+'55');g.addColorStop(1,color+'00');c.fillStyle=g;c.beginPath();c.arc(q[0],q[1],r*2.5,0,Math.PI*2);c.fill();}const g=c.createRadialGradient(q[0]-r*.32,q[1]-r*.36,r*.05,q[0]+r*.1,q[1]+r*.1,r*1.2);g.addColorStop(0,color);g.addColorStop(.6,color);g.addColorStop(1,'#090d18');c.fillStyle=g;c.beginPath();c.arc(q[0],q[1],r,0,Math.PI*2);c.fill();}
 blackHole(position,radius){const [x,y]=this.project(position),c=this.ctx;c.save();c.beginPath();c.arc(x,y,radius*this.S,0,Math.PI*2);c.fillStyle='#000';c.fill();c.strokeStyle='#74869a';c.lineWidth=1;c.stroke();c.restore();}
 grid(extent=1.5,z=0){for(let a=-extent;a<=extent+.001;a+=extent/4){this.line([a,-extent,z],[a,extent,z],'#21334b66');this.line([-extent,a,z],[extent,a,z],'#21334b66');}this.arrow([0,0,0],[extent,0,0],'#765a59');this.arrow([0,0,0],[0,extent,0],'#697137');this.arrow([0,0,0],[0,0,extent*.7],'#4d6589');this.label('x',[extent,0,0],'#af8281',4);this.label('y',[0,extent,0],'#909A58',4);this.label('z',[0,0,extent*.7],'#7799c6',2);}
 barycenter(p=[0,0,0],text='CM'){const q=this.project(p),c=this.ctx;c.strokeStyle='#f0db9d';c.lineWidth=1.2;c.beginPath();c.arc(q[0],q[1],4,0,Math.PI*2);c.moveTo(q[0]-8,q[1]);c.lineTo(q[0]+8,q[1]);c.moveTo(q[0],q[1]-8);c.lineTo(q[0],q[1]+8);c.stroke();if(this.W<580){
   c.beginPath();c.moveTo(q[0],q[1]+8);c.lineTo(this.W/2,this.H-44);c.stroke();
   this.text(text,this.W/2,this.H-24,'#d9c990',10,'center');
 }else this.text(text,q[0]+10,q[1]+25,'#d9c990',9);}
 surfaceObject(type,[x,y]){const c=this.ctx;c.save();c.translate(x,y);c.strokeStyle='#BDC71E';c.fillStyle='#BDC71E';c.lineWidth=2;c.lineJoin='round';
 if(type==='person'){c.beginPath();c.arc(0,-23,4,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(0,-19);c.lineTo(0,-7);c.lineTo(-6,0);c.moveTo(0,-7);c.lineTo(6,0);c.moveTo(-8,-12);c.lineTo(0,-16);c.lineTo(8,-12);c.stroke();}
 else if(type==='car'){c.beginPath();c.moveTo(-17,-5);c.lineTo(-17,-13);c.lineTo(-9,-14);c.lineTo(-5,-21);c.lineTo(8,-21);c.lineTo(13,-14);c.lineTo(19,-12);c.lineTo(19,-5);c.closePath();c.stroke();for(const a of [-10,12]){c.beginPath();c.arc(a,-4,4,0,Math.PI*2);c.fill();}}
 else if(type==='house'){c.strokeRect(-13,-20,26,20);c.beginPath();c.moveTo(-18,-20);c.lineTo(0,-34);c.lineTo(18,-20);c.stroke();c.strokeRect(-4,-11,8,11);c.fillRect(-9,-17,4,4);c.fillRect(5,-17,4,4);}
 else{c.strokeRect(-13,-17,24,17);c.beginPath();c.moveTo(-13,-17);c.lineTo(-5,-23);c.lineTo(19,-23);c.lineTo(19,-6);c.lineTo(11,0);c.moveTo(11,-17);c.lineTo(19,-23);c.stroke();}c.restore();}
 drawBinary(model,lang){const s=model.snapshot(),extent=this.frameFor(model,binaryFrame(model,s.positions));this.clear(extent);this.grid(extent*.9);if(model.pn){const pts=s.positions,eps=model.eps;for(let x=-1.4;x<1.5;x+=.16)for(let y=-1.4;y<1.5;y+=.16){const world=rotateOrbit([x,y,0],model.p.inc),r1=norm(world.map((v,i)=>v-pts[0][i])),r2=norm(world.map((v,i)=>v-pts[1][i]));if(Math.min(r1,r2)<.1)continue;const pot=eps*(model.p.m1/(model.p.m1+model.p.m2)/r1+model.p.m2/(model.p.m1+model.p.m2)/r2),q=this.project(world);this.ctx.fillStyle=`rgba(128,202,202,${Math.min(.4,pot*8)})`;this.ctx.fillRect(q[0]-1,q[1]-1,2,2);}}
 const colors=['#BDC71E','#b3a1e0'];for(let i=0;i<2;i++){this.path(model.history.map(h=>h.positions[i]),colors[i]+'b0',1.6);if(model.pn)this.path(model.history.map(h=>h.reference[i]),'#64718a55',1);}
 const order=[0,1].sort((i,j)=>this.project(s.positions[i])[2]-this.project(s.positions[j])[2]);for(const i of order){const a=s.positions[i],b=s.positions[1-i],m=i?model.p.m2:model.p.m1;this.sphere(a,Math.max(6,Math.min(22,8*Math.cbrt(m))),colors[i],true);const target=add(a,scale(unit(b.map((v,j)=>v-a[j])),extent*.28));if(!model.pn)this.arrow(a,target,'#eead77');else if(i===0){const acc=rotateOrbit(model.derivative(model.y).slice(3),model.p.inc,model.p.node);this.arrow(a,add(a,scale(unit(acc),extent*.28)),'#83c8c9');this.text('aᵣₑₗ',12,this.H-62,'#83c8c9',11);}const label=`m${i+1} = ${m} M☉`;
 if(this.W<580){
   const q=this.project(a),x=this.W*(i?.74:.26),y=27;
   const c=this.ctx;c.strokeStyle=colors[i];c.lineWidth=1;c.beginPath();c.moveTo(x,y+7);c.lineTo(q[0],q[1]-9);c.stroke();
   this.text(label,x,y,colors[i],11,'center');
 }else this.label(label,a,colors[i],-20);}
 if(model.pn){
   // Mark actual local minima of the relative separation in the integration history.
   const hist=model.history,sep=h=>norm(h.positions[0].map((v,i)=>v-h.positions[1][i]));
   let found=0;
   for(let j=hist.length-2;j>0&&found<2;j--){
     const d=sep(hist[j]);
     if(d<sep(hist[j-1])&&d<=sep(hist[j+1])){
       const point=hist[j].positions[0];this.line([0,0,0],point,'#f6d886',1,true);
       this.sphere(point,4,'#f6d886',true);found++;
     }
   }
 }
 this.barycenter([0,0,0],model.pn?'CM (1PN)':lang==='uk'?'Центр мас':'Barycentre');if(model.pn)this.text(lang==='uk'?'Сіра орбіта: ньютонівська контрольна модель':'Grey orbit: Newtonian reference',18,this.H-40,'#657d99',9);
 }
 drawSchwarz(model,embedding,lang){const r=model.y[0],extent=this.frameFor(model,Math.max(18,r*1.15));this.clear(extent);if(embedding){const max=extent;for(let R=2.1;R<max;R+=1){const points=Array.from({length:91},(_,j)=>{const a=j/90*Math.PI*2;return[R*Math.cos(a),R*Math.sin(a),-flamm(R)]});this.path(points,'#3e787b55',.7);}for(let a=0;a<Math.PI*2;a+=Math.PI/12){const points=[];for(let R=2.05;R<=max;R+=.4)points.push([R*Math.cos(a),R*Math.sin(a),-flamm(R)]);this.path(points,'#5c7b8255',.7);}const path=model.history.map(h=>{const R=norm(h.position),phi=h.phi;return[R*Math.cos(phi),R*Math.sin(phi),-flamm(R)]});this.path(path,'#BDC71E',1.4);this.sphere(path.at(-1),5,'#BDC71E',true);this.label('r = 2r_g',[2,0,0],'#c3a98c');}
 else {this.grid(extent*.85);for(const [R,col,label] of [[3,'#d5a88c55',lang==='uk'?'Фотонна сфера: 3r_g':'Photon sphere: 3r_g'],[6,'#5b9f9c88','ISCO: 6r_g']]){const pts=Array.from({length:101},(_,j)=>[R*Math.cos(j/100*Math.PI*2),R*Math.sin(j/100*Math.PI*2),0]);this.path(pts,col,1);const photo={uk:'Фотонна сфера',en:'Photon sphere',it:'Sfera fotonica',es:'Esfera de fotones'}[getLanguage()];
 this.text((R===3?photo:'ISCO')+' · '+R+' r_g',12,R===3?this.H-30:this.H-10,col.slice(0,7),11);}this.path(model.history.map(h=>h.position),'#BDC71E',1.5);
 const start=this.project([model.p.r0,0,0]),c=this.ctx;
 c.beginPath();c.arc(start[0],start[1],9,0,2*Math.PI);c.strokeStyle='#ffd98a';c.lineWidth=2;c.stroke();this.blackHole([0,0,0],2);this.sphere(model.position(),5,'#BDC71E',true);const body={uk:'Пробне тіло',en:'Test body',it:'Corpo di prova',es:'Cuerpo de prueba'}[getLanguage()];
 const horizon={uk:'Горизонт',en:'Horizon',it:'Orizzonte',es:'Horizonte'}[getLanguage()];
 const q=this.project(model.position());
 c.beginPath();c.moveTo(this.W-52,29);c.lineTo(q[0],q[1]-6);c.strokeStyle='#BDC71E88';c.lineWidth=1;c.stroke();
 this.text(body,this.W-12,22,'#BDC71E',11,'right');
 this.text(horizon+' · 2 r_g',12,this.H-50,'#baae9a',11);}
 }
 drawLens(ray,others,fraction,lang){this.clear(26);this.grid(25);
 const b=ray.impact_rg;
 // Incoming asymptote, impact parameter and actual path to the smallest sampled radius.
 this.line([-24,b,0],[10,b,0],'#91bccb',1,true);
 this.arrow([-17,b,0],[-10,b,0],'#9de9ff');
 this.line([0,0,0],[0,b,0],'#9de9ff',2,true);
 this.label('b',[0,b,0],'#9de9ff',-8);
 if(ray.status==='escaped'){
   const near=ray.path.reduce((a,v)=>norm(v)<norm(a)?v:a);
   this.line([0,0,0],near,'#ff9f86',2,true);
   this.label('rₘᵢₙ',near,'#ffc5a1',19);
 }for(const r of others)this.path(r.path.filter(p=>norm(p)<60),'#3c788b66',1);this.path(ray.path.filter(p=>norm(p)<60),'#dfc685',2);this.blackHole([0,0,0],2);const pt=sampleRay(ray,fraction).position;if(norm(pt)<80)this.sphere(pt,4,'#f7e4ac',true);const pts=Array.from({length:101},(_,j)=>[3*Math.cos(j/100*2*Math.PI),3*Math.sin(j/100*2*Math.PI),0]);this.path(pts,'#b6847e77',1);this.text(lang==='uk'?'Нульові геодезичні · вакуум · r у r_g':'Null geodesics · vacuum · r in r_g',18,this.H-40,'#778fa6',9);}
 drawJump(p,t,lang){
  this.clear(2);
  const c=this.ctx;
  const results=planets.map(planet=>jump(planet,p.mass,p.earthHeight));
  const maxH=Math.max(...results.map(result=>result.height_m),Number.EPSILON);
  const columns=this.W<760?4:8;
  const rows=Math.ceil(planets.length/columns);
  const step=(this.W-24)/columns;
  const rowHeight=(this.H-58)/rows;
  // A common visual diameter keeps the jump heights comparable across planets.
  const radius=Math.max(10,Math.min(31,step*.27,rowHeight*.14));
  const baseOffset=rowHeight-2*radius-25;
  const scale=Math.max(1,baseOffset-40)/maxH;

  for(let i=0;i<planets.length;i++){
   const planet=planets[i], result=results[i];
   const x=12+step*(i%columns+.5);
   const base=8+Math.floor(i/columns)*rowHeight+baseOffset;
   const altitude=Math.max(0,result.v0_ms*t-.5*result.g_ms2*t*t);
   const peakY=base-result.height_m*scale;
   const feetY=base-altitude*scale;
   const cy=base+radius+4;
   drawPlanetIllustration(c,planet.id,x,cy,radius);

   c.strokeStyle=planet.color+'55';c.lineWidth=1;
   c.setLineDash([2,4]);c.beginPath();c.moveTo(x,base);c.lineTo(x,peakY);c.stroke();c.setLineDash([]);
   c.strokeStyle=planet.color+'9c';c.beginPath();c.moveTo(x-10,base);c.lineTo(x+10,base);c.stroke();
   c.fillStyle=planet.color;c.beginPath();c.arc(x,feetY-15,4,0,Math.PI*2);c.fill();
   c.strokeStyle=planet.color;c.lineWidth=1.5;c.beginPath();
   c.moveTo(x,feetY-11);c.lineTo(x,feetY-6);c.lineTo(x-4,feetY);
   c.moveTo(x,feetY-6);c.lineTo(x+4,feetY);
   c.moveTo(x-5,feetY-9);c.lineTo(x+5,feetY-9);c.stroke();

   this.text(planet[lang],x,cy+radius+16,planet.color,step<68?10:12,'center');
   this.text(result.height_m.toFixed(2)+' m',x,peakY-22,'#a9bacd',step<68?9:10,'center');
  }
  this.text(lang==='uk'?'Однакові v₀ та шкала висоти.':'Same v₀ and height scale.',18,this.H-28,'#a4bad1',9);
  this.text(lang==='uk'?'Атмосфери не враховано.':'No atmospheric effects.',18,this.H-9,'#a4bad1',9);
 }
 drawClocks(rows,elapsed,lang){this.clear(2);const c=this.ctx,width=this.W/rows.length,cy=this.H*.43,r=Math.min(43,width*.32);for(let i=0;i<rows.length;i++){const row=rows[i],x=width*(i+.5);c.strokeStyle=row.valid?'#557276':'#593d3c';c.lineWidth=1;c.beginPath();c.arc(x,cy,r,0,Math.PI*2);c.stroke();for(let a=0;a<12;a++){const angle=a*Math.PI/6;c.strokeStyle='#385068';c.beginPath();c.moveTo(x+Math.sin(angle)*(r-4),cy-Math.cos(angle)*(r-4));c.lineTo(x+Math.sin(angle)*r,cy-Math.cos(angle)*r);c.stroke();}if(row.valid){const a=elapsed*row.rate*2*Math.PI/10;c.strokeStyle='#E2E7AE';c.lineWidth=2;c.beginPath();c.moveTo(x,cy);c.lineTo(x+Math.sin(a)*(r-8),cy-Math.cos(a)*(r-8));c.stroke();c.fillStyle='#E2E7AE';c.beginPath();c.arc(x,cy,3,0,Math.PI*2);c.fill();}else this.text('—',x,cy+6,'#b88674',20,'center');this.text(row.label,x,cy+r+27,row.color,Math.min(11,width/9),'center');this.text(row.valid?row.rate.toFixed(6):lang==='uk'?'Недоступно':'Unavailable',x,cy+r+47,'#7f98af',10,'center');}this.text(lang==='uk'?'Оберт стрілки: 10 с у демонстрації; фізичні значення в таблиці.':'Dial turn: 10 s in the animation; physical values in the table.',18,this.H-40,'#778fa6',9);}
 drawWorldline(points,lengthScale,timeScale,lang,axis='x'){this.clear(2);const c=this.ctx,L=65,R=this.W-30,T=40,B=this.H-55,ts=points.map(p=>p.t*timeScale),xs=points.map(p=>p.x*lengthScale),tmax=Math.max(1e-30,...ts),xmin=Math.min(0,...xs),xmax=Math.max(0,...xs),range=Math.max(1e-30,xmax-xmin);const X=x=>L+(x-xmin)/range*(R-L),Y=t=>B-t/tmax*(B-T);c.strokeStyle='#3b516a';c.beginPath();c.moveTo(L,T);c.lineTo(L,B);c.lineTo(R,B);c.stroke();c.strokeStyle='#BDC71E';c.lineWidth=1.8;c.beginPath();points.forEach((p,i)=>{const x=X(xs[i]),y=Y(ts[i]);if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();if(points.length){c.fillStyle='#BDC71E';c.beginPath();c.arc(X(xs.at(-1)),Y(ts.at(-1)),4,0,2*Math.PI);c.fill();}
this.text('ct',24,35,'#b4c6ce',12);this.text(axis,R+8,B+18,'#b4c6ce',12);this.text((C*Math.max(0,...ts)).toExponential(2)+' m',L+7,T+8,'#8297ad',9);this.text(xmin.toExponential(2)+' m',L,B+18,'#8297ad',8);this.text(xmax.toExponential(2)+' m',R,B+18,'#8297ad',8,'right');this.text(lang==='uk'?'Різні масштаби осей ct та x':'Independent ct and x scales',16,this.H-12,'#adc2d8',12);}
}
