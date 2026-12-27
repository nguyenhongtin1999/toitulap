import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {CLOTHING_LOOKS as ALL_LOOKS,CLOTHING_PIECES,CLOTHING_PALETTES} from '../content/clothing-catalog';
import {ClothingBoldHero,ClothingBoldHeroView,ClothingBoldQuick} from '../components/clothing-bold';
import {ClothingSampleBenchView} from '../components/clothing-sample-bench';
import {OutfitCanvas} from '../components/clothing-art';
import {effectiveClothing} from '../lib/clothing-os.mjs';

const noop=()=>{},events:string[]=[],nodes=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(nodes):[element,...nodes(element.props?.children),...nodes(element.props?.front),...nodes(element.props?.back)];
const controls=(element:any)=>nodes(element).filter(node=>node.type==='button');
// Bìa kiểu cũ chỉ bày những bộ có ảnh chụp cả bộ; bộ mẫu ghép từ từng món thì không vào đây.
const CLOTHING_LOOKS=ALL_LOOKS.filter(look=>look.image);
const featured=CLOTHING_LOOKS[2],alternatives=[...CLOTHING_LOOKS.slice(3),...CLOTHING_LOOKS.slice(0,2)];
const props={look:featured,alternatives,index:2,total:CLOTHING_LOOKS.length,looks:CLOTHING_LOOKS,catalog:CLOTHING_PIECES,pinned:false,stickerId:'gu-rieng' as const,still:false,onOpen:(look:any)=>events.push('open:'+look.id),onUse:(look:any)=>{assert.deepEqual(look.selection,featured.selection);events.push('use:'+look.id);},onPick:(look:any)=>events.push('pick:'+look.id),onPin:()=>events.push('pin'),onStickerPick:noop,onMotionToggle:noop};
const before=JSON.stringify({looks:CLOTHING_LOOKS,pieces:CLOTHING_PIECES});
const hero=ClothingBoldHeroView({...props,face:'wear',onFace:face=>events.push('face:'+face)}),buttons=controls(hero);
assert.equal(events.length,0);
buttons.find(button=>button.props.children?.[0]==='Phối bộ này')!.props.onClick();
buttons.find(button=>button.props['aria-label']==='Xem bộ '+featured.title)!.props.onClick();
buttons.find(button=>button.props['aria-label']==='Ghim outfit '+featured.title)!.props.onClick();
buttons.find(button=>button.props['aria-label']==='Xem bộ cảm hứng tiếp theo')!.props.onClick();
buttons.find(button=>button.props['aria-label']==='Xem bộ cảm hứng trước')!.props.onClick();
buttons.find(button=>button.props['aria-label']==='Xem ảnh các món của bộ')!.props.onClick();
assert.deepEqual(events.splice(0),['use:denim','open:denim','pin','pick:'+alternatives[0].id,'pick:'+alternatives.at(-1)!.id,'face:pieces']);
const previews=buttons.filter(button=>(button.props['aria-label']||'').startsWith('Chọn cảm hứng '));
assert.equal(previews.length,CLOTHING_LOOKS.length,'The strip exposes the entire current pool.');
assert.deepEqual(previews.map(button=>button.props['aria-label']),CLOTHING_LOOKS.map(look=>'Chọn cảm hứng '+look.title),'Thumbnail order stays stable when the selected look changes.');
for(const button of previews)button.props.onClick();
assert.deepEqual(events.splice(0),CLOTHING_LOOKS.map(look=>'pick:'+look.id),'Each small image selects its actual outfit.');
for(const look of CLOTHING_LOOKS)for(const face of ['wear','pieces'] as const)for(const still of [false,true]){
 const variant=ClothingBoldHeroView({...props,look,face,still,onFace:noop}),html=renderToStaticMarkup(variant);
 assert.ok(html.includes(face==='wear'&&look.wearImage?look.wearImage:look.editorialImage||look.image));
 assert.ok(html.includes(look.title));
 const strip=controls(variant).filter(button=>(button.props['aria-label']||'').startsWith('Chọn cảm hứng '));
 assert.equal(strip.filter(button=>button.props['aria-pressed']).length,1,'Exactly one thumbnail is selected.');
 assert.equal(strip.find(button=>button.props['aria-pressed'])!.props['aria-label'],'Chọn cảm hứng '+look.title,'The selected thumbnail follows the main image.');
 if(!look.wearImage)assert.doesNotMatch(html,/class="clothing-bold-face"/);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g))assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim());
 for(const image of html.matchAll(/<img\b([^>]*)>/g))assert.match(image[1],/alt="[^"]+"/);
 assert.doesNotMatch(html,/undefined|NaN/);
}
const single=ClothingBoldHeroView({...props,total:1,alternatives:[],face:'pieces',onFace:noop});
assert.equal(controls(single).filter(button=>/Xem bộ cảm hứng/.test(button.props['aria-label']||'')).filter(button=>button.props.disabled).length,2);
assert.equal(controls(single).filter(button=>(button.props['aria-label']||'').startsWith('Chọn cảm hứng ')).length,0,'A single look does not produce filler thumbnails.');
const filtered=ClothingBoldHeroView({...props,look:CLOTHING_LOOKS[1],alternatives:[CLOTHING_LOOKS[6]],total:2,face:'wear',onFace:noop});
assert.deepEqual(controls(filtered).filter(button=>(button.props['aria-label']||'').startsWith('Chọn cảm hứng ')).map(button=>button.props['aria-label']),[CLOTHING_LOOKS[1],CLOTHING_LOOKS[6]].map(look=>'Chọn cảm hứng '+look.title),'Filtering a style keeps only that pool in the strip.');
assert.match(renderToStaticMarkup(<ClothingBoldHero {...props}/>),/denim-wear-v189/);
const quick=ClothingBoldQuick({looks:8,palettes:10,boards:0,onOpen:destination=>events.push(destination)});
for(const button of controls(quick))button.props.onClick();assert.deepEqual(events.splice(0),['palette','rewear','cassette','calendar']);assert.match(renderToStaticMarkup(quick),/Lưu một bộ để chọn ngày/);
for(const palette of CLOTHING_PALETTES){const html=renderToStaticMarkup(<ClothingBoldQuick looks={CLOTHING_LOOKS.length} palettes={CLOTHING_PALETTES.length} boards={0} palette={palette} onOpen={noop}/>);assert.ok(html.includes(palette.title));for(const [,hex] of palette.colors.slice(0,3))assert.ok(html.toLowerCase().includes(hex.toLowerCase()),'The palette card follows the active palette.');}
assert.equal(JSON.stringify({looks:CLOTHING_LOOKS,pieces:CLOTHING_PIECES}),before,'Rendering and browsing do not change the catalog.');

const selection={...CLOTHING_LOOKS[0].selection};
const bench={selection,catalog:CLOTHING_PIECES,locked:[],wardrobe:{},onlyOwned:false,still:false,message:'',quick:<div>Ngẫu nhiên</div>,onApply:()=>{throw new Error('Save view must not apply a candidate');},onUnlock:noop,onCloset:noop,slot:'shoes' as const,pickedId:'loafer-black',showCurrent:false,finish:'blue',onSlot:noop,onPick:noop,onStep:noop,onFace:noop,onFinish:noop};
const save=ClothingSampleBenchView({...bench,mode:'save',composed:true}),saved=renderToStaticMarkup(save);
assert.match(saved,/BẢN HIỆN TẠI/);assert.match(saved,/Lưu bộ sử dụng các món đã áp dụng/);assert.doesNotMatch(saved,/BẢN THỬ|Loafer đen|Ngẫu nhiên|Áp dụng đúng món này|clothing-sample-candidate/);
assert.equal(controls(save).filter(button=>(button.props['aria-label']||'').startsWith('Áp dụng')).length,0);
assert.deepEqual(selection,CLOTHING_LOOKS[0].selection);
const composedBefore=renderToStaticMarkup(<OutfitCanvas selection={selection} composed/>),composedAfter=renderToStaticMarkup(<OutfitCanvas selection={{...selection,shoes:'loafer-black'}} composed/>);
for(const html of [composedBefore,composedAfter]){assert.doesNotMatch(html,/is-reference/);assert.match(html,/clothing-canvas-piece slot-top/);assert.match(html,/clothing-canvas-piece slot-shoes/);}
for(const piece of effectiveClothing(selection,CLOTHING_PIECES).filter((piece:any)=>piece.slot!=='shoes')){assert.ok(composedBefore.includes(piece.name));assert.ok(composedAfter.includes(piece.name));}
console.log('32 hero variants, exact callbacks, four live routes, save/current isolation and consistent composed previews passed.');
