// Thin, circular lenses. SI constants from the rest of the lab.
// Distances in Mpc, projected angles in arcseconds. See Hogg (1999),
// Narayan & Bartelmann (1996), Bartelmann (1996) eqs. 2.8–2.10.
import {G,C,MSUN,AU} from './physics.js?v=fullaudit2';
const arc=648000/Math.PI, Mpc=AU*arc*1e6;
const H0=70, E=z=>Math.sqrt(.3*(1+z)**3+.7);
function chi(z){
 const n=256,d=z/n;
 let sum=0;
 for(let i=0;i<=n;i++)sum+=(i===0||i===n?1:i%2?4:2)/E(i*d);
 return C/1000/H0*sum*d/3;
}
export function geometry(zl=.35,zs=2){
 if(!(zl>0&&zs>zl))throw new RangeError('0 < z_l < z_s');
 const l=chi(zl),s=chi(zs);
 const Dl=l/(1+zl),Ds=s/(1+zs),Dls=(s-l)/(1+zs);
 const critical=C*C/(4*Math.PI*G*MSUN)*Mpc*Ds/(Dl*Dls);
 const density=3*(H0*1000*E(zl))**2*Mpc/(8*Math.PI*G*MSUN);
 return {Dl,Ds,Dls,critical,density};
}
export const distances=geometry();
// g(x) is the dimensionless projected mass. The central expansion prevents
// cancellation between two logarithms for a small Einstein radius.
export function projected(x){
 if(x===0)return 0;
 if(x<.003){
  const L=Math.log(2/x);
  return x*x*(.5*L-.25+x*x*(.375*L-7/32));
 }
 if(x===1)return 1-Math.LN2;
 return Math.log(x/2)+(x<1?Math.acosh(1/x)/Math.sqrt(1-x*x):Math.acos(1/x)/Math.sqrt(x*x-1));
}
function bisect(lo,hi,f){
 for(let i=0;i<65;i++){
  const m=(lo+hi)/2;
  if(f(m)<0)lo=m;else hi=m;
 }
 return (lo+hi)/2;
}
export function lensModel(kind,mass,concentration=4,d=distances){
 const {Dl,Ds,Dls,density,critical}=d;
 if(kind==='bh'){
  const e2=4*G*MSUN*mass/(C*C*Mpc)*Dls/(Dl*Ds)*arc*arc;
  return {einstein:Math.sqrt(e2),beta:r=>r===0?-Infinity:r-e2/r};
 }
 const c=concentration;
 const r200=Math.cbrt(3*mass/(4*Math.PI*200*density));
 const rs=r200/c,ts=rs/Dl*arc;
 const rho=mass/(4*Math.PI*rs**3*(Math.log1p(c)-c/(1+c)));
 const k=rho*rs/critical;
 // Signed radial source coordinate. A negative sign flips the image
 // across the centre. This is the projected, untruncated NFW profile.
 const beta=r=>r===0?0:r-4*k*ts*projected(r/ts)/(r/ts);
 const einstein=bisect(0,ts*5,beta);
 return {einstein,beta,r200,rs,ts,k};
}
export function outerImage(model,extent){
 let hi=2*(extent+model.einstein);
 while(model.beta(hi)<extent)hi*=2;
 return bisect(model.einstein,hi,r=>model.beta(r)-extent);
}
