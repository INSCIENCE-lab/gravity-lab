// Axially symmetric, single lens in flat FLRW. See Narayan & Bartelmann
// (1996), §2, and Bartelmann (2010), §§1–2. Angles are in arcseconds.
import {distances,outerImage} from './cosmic-physics.js?v=1';
const {abs,max,cos,sin,PI,hypot}=Math;
const q=1-distances.Dls/distances.Ds; // comoving lens distance / source distance
export const plane=1-q;              // light travels source -> observer
const colors=['#ffda77','#5ae4ff','#eea2ff'];
function zero(a,b,f){
 const sign=f(a)<0;
 for(let i=0;i<64;i++){
  const m=(a+b)/2;
  if((f(m)<0)===sign)a=m;else b=m;
 }
 return (a+b)/2;
}
// On the opposite side of an NFW lens the radial caustic bounds the
// two inner roots. Search the minimum before bracketing either root.
export function solveImages(m,s){
 const e=m.einstein;
 if(!s)return [e];
 if(!m.ts){
  const positive=(s+hypot(s,2*e))/2;
  return [positive,-e*e/positive];
 }
 const result=[outerImage(m,s)];
 let a=0,b=e;
 for(let i=0;i<58;i++){
  const lo=(2*a+b)/3,hi=(a+2*b)/3;
  if(m.beta(lo)<m.beta(hi))b=hi;else a=lo;
 }
 const critical=(a+b)/2,f=r=>m.beta(r)+s;
 const tol=1e-10*max(e,s);
 if(f(critical)<-tol)result.push(-zero(critical,e,f),-zero(0,critical,f));
 else if(abs(f(critical))<=tol)result.push(-critical);
 return result;
}
// In the local weak field the transverse force is proportional to
// M(<r) b/r³. With z=b sinh(u), the impulse per du is M(<r)/cosh²(u).
// Use a bounded, enlarged depth coordinate in the illustration ONLY.
// Symmetric unit weights preserve both rays' asymptotes, their net turn
// and the exact source & observer positions. No time-delay calculation.
function bendProfile(x){
 let mass=0;
 const weights=[];
 for(let i=-90;i<=90;i++){
  const u=i/6,c=Math.cosh(u),r=x*c;
  const M=x===0?1:Math.log1p(r)-r/(1+r);
  const w=M/(c*c),z=plane+.203*Math.tanh(u/3.25);
  mass+=w;weights.push([z,w]);
 }
 const profile=[[0,0]];
 let sum=0,first=0;
 for(const [z,w] of weights){
  sum+=w;first+=z*w;
  profile.push([z,(z*sum-first)/mass]);
 }
 profile.push([1,q]);
 return profile;
}
export function trace(m,p,thin=false){
 const s=hypot(p.x,p.y),angle=Math.atan2(p.y,p.x),roots=solveImages(m,s);
 const aligned=s===0, n=aligned?12:roots.length;
 // Adaptive transverse magnification keeps microarcsecond features
 // visible. A soft scale still lets the cone grow with lens mass.
 const extent=max(s,q*roots[0]),pivot=m.ts?1.1:.03;
 const stretch=.50/extent*(extent/(extent+pivot))**.34;
 const start=[-1,p.x*stretch,p.y*stretch],end=[1,0,0];
 const rays=[],profiles=new Map();
 for(let i=0;i<n;i++){
  const a=aligned?i*2*PI/n:angle,theta=aligned?m.einstein:roots[i];
  const x=theta*cos(a),y=theta*sin(a);
  const bend=m.ts?abs(theta)/m.ts:0;
  if(!profiles.has(bend))profiles.set(bend,thin?[[0,0],[plane,0],[1,q]]:bendProfile(bend));
  // An exaggerated bend must never shift an inner path to the wrong
  // side of the lens. Contract only its displayed depth, preserving the
  // integral and both asymptotes, even at extreme source offsets.
  const span=theta<0?Math.min(1,.36*plane*q*abs(theta)/(.203*(s-theta))):1;
  const points=profiles.get(bend).map(([t,F])=>{
   if(t>0&&t<1){t=plane+span*(t-plane);F*=span}
   const A=1-t/plane+F/plane,B=(t-F/q)/plane;
   return [2*t-1,stretch*(A*p.x+q*B*x),stretch*(A*p.y+q*B*y)];
  });
  points[0]=start;points[points.length-1]=end;
  rays.push({x,y,color:aligned?colors[0]:colors[i],points});
 }
 return {rays,start,end,aligned,stretch,ring:q*m.einstein*stretch};
}
