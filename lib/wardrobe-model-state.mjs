/** The existing clothing record is the sole inventory. Opening a door never writes it. */
export const WARDROBE_PAGE_SIZE=3;
export const WARDROBE_HOME=Object.freeze({yaw:Math.PI*1.57,pitch:.18,zoom:1,panX:0,panY:0,panZ:0});
const demoIds=['shirt-blue','tee-cream','dress-blue','trouser-navy','sneaker-white','bag-burgundy','canvas-cream'];
export const wardrobeModelLongSleeves=item=>item.kind==='knit'||item.kind==='jacket'||item.id==='shirt-blue'||/tay dài/i.test(item.name);
export function wardrobeModelKind(piece){
 if(piece.kind==='dress')return 'dress';if(piece.kind==='skirt'||piece.id?.startsWith('skirt'))return 'skirt';
 if(piece.slot==='shoes')return 'shoes';if(piece.slot==='bag')return 'bag';if(piece.slot==='bottom')return 'trousers';
 if(piece.slot==='layer')return /vest|gile/i.test(piece.id+' '+piece.name)?'vest':'jacket';
 return /shirt|sơ mi/i.test(piece.id+' '+piece.name)?'shirt':'tee';
}
export function wardrobeModelItems(catalog,wardrobe={}){
 const recorded=catalog.filter(p=>p.kind!=='none'&&['ready','laundry'].includes(wardrobe[p.id]));
 const demo=!recorded.length;
 const source=demo?demoIds.flatMap(id=>{const p=catalog.find(p=>p.id===id);return p?[p]:[];}):recorded;
 return {demo,items:source.map(p=>({...p,kind:wardrobeModelKind(p),state:demo?'ready':wardrobe[p.id],demo})),ready:recorded.filter(p=>wardrobe[p.id]==='ready').length,laundry:recorded.filter(p=>wardrobe[p.id]==='laundry').length};
}
export function wardrobeModelPage(items,state='ready',page=0){
 const all=items.filter(p=>p.state===state),pages=Math.max(1,Math.ceil(all.length/WARDROBE_PAGE_SIZE)),at=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));
 return {all,page:at,pages,items:all.slice(at*WARDROBE_PAGE_SIZE,(at+1)*WARDROBE_PAGE_SIZE)};
}
/** A bounded preview for each real compartment; the selected item is always included. */
export function wardrobeModelDisplay(items,selectedId=''){
 const zone=p=>p.demo&&['rail','drawer','shelf'].includes(p.practiceZone)?p.practiceZone:p.state==='laundry'?'basket':['top','layer'].includes(p.slot)?'rail':p.slot==='bottom'?'drawer':'shelf';
 return ['rail','drawer','shelf','basket'].flatMap(name=>{const all=items.filter(p=>zone(p)===name),preview=all.slice(0,3),selected=all.find(p=>p.id===selectedId);if(selected&&!preview.includes(selected))preview[preview.length-1]=selected;return preview.map((p,index)=>({...p,zone:name,index}));});
}
