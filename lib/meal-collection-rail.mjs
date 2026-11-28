/** Resolve real card positions, including fractional pixels and elastic phone scrolling.
 * @param {{scrollLeft?:number,scrollWidth?:number,clientWidth?:number,starts?:number[]}} [options]
 */
export function mealCollectionRailState({scrollLeft=0,scrollWidth=0,clientWidth=0,starts=[]}={}){
 const finite=value=>Number.isFinite(value)?value:0;
 const max=Math.max(0,finite(scrollWidth)-Math.max(0,finite(clientWidth)));
 const left=Math.min(max,Math.max(0,finite(scrollLeft)));
 const targets=starts.map(value=>Math.min(max,Math.max(0,finite(value))));
 let active=0;
 const scrolling=targets.length>1&&max>2;
 if(scrolling){
  active=targets.reduce((best,target,index)=>Math.abs(target-left)<Math.abs(targets[best]-left)?index:best,0);
  if(left>=max-2)active=targets.length-1;
 }
 return {active,canPrevious:scrolling&&left>2,canNext:scrolling&&left<max-2,targets};
}
