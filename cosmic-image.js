import {lensModel,outerImage} from './cosmic-physics.js?v=1';
const {sin,cos,exp,sqrt,log,hypot,PI}=Math;
const N=896;
let source;
// A synthetic surface-brightness map, shared by the two views. The knots,
// spiral arms and dust lanes identify the same locations in repeated images.
// No photograph or measured light distribution is implied.
function galaxy(){
 if(source)return source;
 const a=new Float32Array(N*N*3);
 let seed=9021;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const turn=r=>2.9*log(.15+r)+.48;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=(i+.5)*2/N-1,y=(j+.5)*2/N-1;
  const u=.82*x-.57*y,v=(.57*x+.82*y)/.69,r=hypot(u,v);
  if(r>=1)continue;
  const t=Math.atan2(v,u),f=t-turn(r)+.16*sin(4*t+13*r)+.08*cos(7*t+25*r);
  const fade=Math.min(1,6*(1-r)),q=fade*exp(-3.9*r)*(.59+.77*rand());
  const arms=exp(-8*sin(f)**2)+.22*exp(-12*sin(f+.93)**2);
  const dust=1-.75*exp(-21*sin(f+.31)**2)*Math.min(1,r*11);
  const blue=arms*q*2.7*(1-exp(-r*16))*(1+.28*sin(130*r+3*t)+.23*sin(8*t+64*r));
  const core=5*exp(-r*21)+22*exp(-r*r*1500);
  const k=(j*N+i)*3;
  a[k]=(core+q*.43+blue*.29)*dust;
  a[k+1]=(core*.73+q*.52+blue*.93)*dust;
  a[k+2]=(core*.39+q*.95+blue*2)*dust;
 }
 for(let m=0;m<9800;m++){
  const r=.06+rand()*.89,t=turn(r)+(rand()<.5?PI:0)+(rand()+rand()-1)*(rand()<.77?.62:3.2);
  const u=r*cos(t),v=.69*r*sin(t),x0=N/2*(1+.82*u+.57*v),y0=N/2*(1-.57*u+.82*v);
  const w=.48+rand()**6*4,lum=(.025+rand()**5*3)*(1-r),col=rand()<.13?[1.6,.25,.54]:[.48,.87,1.8];
  for(let y=Math.max(0,Math.floor(y0-3*w));y<Math.min(N,y0+3*w);y++)
   for(let x=Math.max(0,Math.floor(x0-3*w));x<Math.min(N,x0+3*w);x++){
    const strength=lum*exp(-((x-x0)**2+(y-y0)**2)/(w*w));
    const k=(y*N+x)*3;
    for(let b=0;b<3;b++)a[k+b]+=strength*col[b];
   }
 }
 source=new Uint8ClampedArray(a.length);
 for(let i=0;i<a.length;i++)source[i]=249*(a[i]/(.47+a[i]))**.58;
 return source;
}
export function frameFor(p,model){
 const extent=hypot(p.x,p.y)+p.size;
 const right=2.35*outerImage(model,extent);
 return {left:p.same?right:2.35*extent,right};
}
// Each pixel points back into the original sky. Cache the radial deflection
// as a one-dimensional lookup table for smooth interactive dragging.
export function renderSky(canvas,field,p,model=null,res=512,marks=false){
 const tex=galaxy(),c=canvas.getContext('2d');
 if(canvas.width!==res||canvas.height!==res)canvas.width=canvas.height=res;
 const im=c.createImageData(res,res),pixels=im.data;
 const step=field/res,dp=step/8,table=new Float64Array(6*res+3);
 if(model){
  for(let i=1;i<table.length;i++)table[i]=model.beta(i*dp)/(i*dp);
  table[0]=table[1];
 }
 const scale=N/(2*p.size),mid=res*.5;
 for(let j=0,k=0;j<res;j++)for(let i=0;i<res;i++,k+=4){
  const X=i+.5-mid,Y=j+.5-mid,d2=X*X+Y*Y;
  let factor=1;
  if(model){
   const d=8*sqrt(d2),b=d|0;
   factor=table[b]+(d-b)*(table[b+1]-table[b]);
  }
  const u=(X*step*factor-p.x)*scale+N/2-.5;
  const v=(Y*step*factor-p.y)*scale+N/2-.5;
  const glow=Math.max(0,1-2.8*d2/(res*res));
  pixels[k]=4+glow*4;pixels[k+1]=9+glow*5;pixels[k+2]=20+glow*11;pixels[k+3]=255;
  if(u<0||u>=N-1||v<0||v>=N-1)continue;
  const x=u|0,y=v|0,f=u-x,g=v-y;
  for(let z=0,z0=(y*N+x)*3;z<3;z++,z0++)
   pixels[k+z]+=(tex[z0]*(1-f)+tex[z0+3]*f)*(1-g)+(tex[z0+N*3]*(1-f)+tex[z0+N*3+3]*f)*g;
 }
 c.putImageData(im,0,0);
 if(!marks)return;
 c.save();c.scale(res/400,res/400);
 c.strokeStyle='#e6f6ffbc';c.lineWidth=1.35;
 c.beginPath();for(const a of [-1,1]){c.moveTo(200+a*5,200);c.lineTo(200+a*12,200);c.moveTo(200,200+a*5);c.lineTo(200,200+a*12)}c.stroke();
 if(model&&p.guide){
  c.strokeStyle='#e2ee64de';c.setLineDash([5,5]);c.beginPath();c.arc(200,200,400*model.einstein/field,0,2*PI);c.stroke();c.setLineDash([]);
 }
 const target=field*.23,unit=10**Math.floor(Math.log10(target)),value=unit*[5,2,1].find(v=>unit*v<=target);
 const length=value/field*400;
 c.beginPath();c.moveTo(21,369);c.lineTo(21,376);c.lineTo(21+length,376);c.lineTo(21+length,369);c.stroke();
 c.fillStyle='#ecf6ff';c.font='500 17px NAMU, sans-serif';
 c.fillText(value.toLocaleString(p.lang,{maximumSignificantDigits:2})+'″',21,361);c.restore();
}
export function cosmicPreview(){
 const model=lensModel('halo',8e14,4),canvas=document.createElement('canvas');
 let last=-1;
 return (c,t)=>{
  const frame=Math.floor(t*144);
  if(last!==frame){
   renderSky(canvas,26,{x:1.3*sin(2*PI*t),y:.08,size:1.25},model,244);
   last=frame;
  }
  c.drawImage(canvas,90,-3,180,180);
 };
}
