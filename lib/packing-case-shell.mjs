/** Shared centimetre-scale mould for the real mesh and its SVG fallback. */
export const PACKING_SHELL_FLUTES=Object.freeze([7.2,12.6,18,23.4,28.8]);
const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
export function packingShellHeight(x,y,rear=false){
 const edge=Math.min(x-1.4,34.6-x,y-1.4,47.6-y),crown=.17*smooth(0,3,edge);
 const ends=smooth(5.2,10,y)*smooth(45.2,40,y),ridges=PACKING_SHELL_FLUTES.reduce((v,c)=>v+Math.exp(-Math.pow((x-c)/1.14,2)),0);
 let z=2-crown-.52*ridges*ends;
 if(rear){const sleeve=smooth(3,6,y)*smooth(43,39,y);for(const c of [10.4,25.6])z+=.2*Math.exp(-Math.pow((x-c)/1.3,4))*sleeve;}
 return z;
}
