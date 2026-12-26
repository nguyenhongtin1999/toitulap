import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ClothingWorkspace} from '../components/clothing-workspace';
import {CLOTHING_APPS,CLOTHING_LOOKS,CLOTHING_PIECES,CLOTHING_PALETTES,CLOTHING_PREPARE,type ClothingView} from '../content/clothing-catalog';
import {effectiveClothing,recommendClothing} from '../lib/clothing-os.mjs';
import {OutfitCanvas} from '../components/clothing-art';
import {ClothingItemEditor} from '../components/clothing-item-editor';
import {ClothingLookDetail,ClothingGuideDetail,ClothingSceneHeading,ClothingContextPicker,ClothingMixPicker,ClothingMoodboard,ClothingCollections,ClothingRemixActions,ClothingSavedCard,ClothingSamePieceStory,ClothingPaletteLab} from '../components/clothing-ui';
import {CLOTHING_GUIDES} from '../content/clothing-catalog';
import {emptyClothing as blankClothing} from '../lib/clothing-records.mjs';
import {chooseWearer,wearerLooks,wearerPalettes,wearerPieces} from '../lib/clothing-wearer.mjs';
import {fixture} from './clothing-ui-fixture';
import type {ClothingState} from '../lib/clothing-types';
import {CLOTHING_STICKERS,ClothingSticker,ClothingStickerPicker,ClothingPinSparkles,type ClothingStickerId} from '../components/clothing-stickers';
import {ClothingStyleRail} from '../components/clothing-styles';
import {ClothingClosetOverview,ClothingWardrobeCard,ClothingEmptyWardrobe,ClothingSavedOverview,ClothingSavedSchedule,ClothingSavedEmpty,ClothingGuideCards,ClothingGuideFeature} from '../components/clothing-sections';
import {ClothingDayBrief,ClothingOccasionShortlist,ClothingSelfCheckList,ClothingDepartureOutfit,ClothingCareQueue,ClothingCareNotes} from '../components/clothing-dayflow';
import {ClothingFabricLabel,ClothingDiscoveryDesk,ClothingCompareTray,ClothingCompareDetail,ClothingRewearDetail,ClothingAlbumFilters} from '../components/clothing-discovery';
import {ClothingPhysicalSurface,ClothingSwatchBookView,ClothingOutfitMemoView} from '../components/clothing-materials';
import {ClothingSolidCard,ClothingAlbumBinderView,ClothingWardrobeHangerView} from '../components/clothing-volumes';
import {ClothingContextWalletView,ClothingWalletVolume,ClothingReadyCaseVolume,ClothingReadyCaseView} from '../components/clothing-departure';
import {CLOTHING_WEATHER} from '../lib/clothing-records.mjs';
import {CLOTHING_OCCASIONS,CLOTHING_CARE} from '../content/clothing-catalog';
const noop=()=>{};
const render=(view:ClothingView,isDark=false)=>renderToStaticMarkup(<div className="iphone-shell" data-theme={isDark?'dark':'light'}><ClothingWorkspace view={view} isDark={isDark} onViewChange={noop} onAppearance={noop} onOpen={noop} onExitGuardChange={noop} onLiveChange={noop}/></div>);
// Chưa chọn bên thì mọi mục đều chỉ hỏi một câu, chưa bày món nào.
const NAM=wearerLooks('nam') as typeof CLOTHING_LOOKS,TU_NAM=wearerPieces(CLOTHING_PIECES,'nam') as typeof CLOTHING_PIECES;
const pick=(who:'nam'|'nu')=>{const state=blankClothing() as ClothingState;return {...state,...chooseWearer(state,who,CLOTHING_PIECES)} as ClothingState;},emptyClothing=()=>pick('nam');
for(const view of ['home',...CLOTHING_APPS.map(a=>a.id)] as ClothingView[]){const ask=render(view);assert.match(ask,/Bạn mặc đồ nam<br\/>hay đồ nữ\?/,view);assert.equal((ask.match(/<button/g)||[]).length,2,view);assert.equal((ask.match(/<img/g)||[]).length,2,view);assert.doesNotMatch(ask,/cl-stage|data-piece-id/,view);}
let screens=0,buttons=0;
for(const who of ['nu','nam'] as const){fixture.values.clothing=pick(who);
for(const view of ['home',...CLOTHING_APPS.map(a=>a.id)] as ClothingView[])for(const dark of [false,true]){
 const html=render(view,dark);screens++;assert.match(html,/data-save-group="clothing"/);
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){
  assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length,'Every rendered control has an accessible name: '+view);buttons++;
 }
 // Ảnh món đồ nằm trong nút đã có tên nên để alt rỗng; ảnh người mặc mẫu và ảnh đứng một mình phải có lời tả.
 for(const image of html.matchAll(/<img\b([^>]*)>/g)){assert.match(image[1],/alt="[^"]*"/,'Every image declares its text alternative');if(/\/wear-/.test(image[1]))assert.match(image[1],/alt="[^"]+"/,'Images of people have meaningful alternative text');}
 assert.doesNotMatch(html,/undefined|NaN|Lorem ipsum|placeholder image|LOOKBOOK · CẢM HỨNG 2026/);
 if(who==='nam'&&!['guides','care'].includes(view)){assert.doesNotMatch(html,/[Vv]áy|gót thấp/,view);assert.doesNotMatch(html,/wear-(soft|office)/,view);}if(who==='nu')assert.doesNotMatch(html,/wear-(clean|denim)/,view);
}}
const home=render('home'),homeText=home.replace(/<[^>]*>/g,'').replace(/\u00a0/g,' ');
for(const name of ['Denim dạo phố','Lớp denim, nền sáng, túi canvas.','Đổi túi','Mặc bộ này','Đi đâu hôm nay?','Đi học','Đi làm','Trong tủ chưa có món nào','Thêm món đầu tiên','Cũng hợp để đi chơi','Xem hết','Đang xem đồ nam','Đổi sang đồ nữ','Góc khác của trang','Đi đâu','Tông màu','Lookbook','Mặc lại','So sánh','Chăm đồ','Chuẩn bị','Cẩm nang','không phải ảnh sản phẩm hay thử đồ trên người bạn'])assert.ok(homeText.includes(name),name);
assert.match(home,/class="cl-stage cl-now" data-tone="sun" data-figure="wear"/);assert.match(home,/clothing-assets\/cut\/wear-denim\.webp/);assert.match(home,/aria-label="Xem bộ khác"/);
assert.ok(home.indexOf('Đi đâu hôm nay?')<home.indexOf('cl-stage cl-now'),'Đi đâu nằm trên cùng của trang chính');
for(const piece of effectiveClothing(CLOTHING_LOOKS[2].selection,CLOTHING_PIECES))assert.match(home,new RegExp('class="cl-spot"[^>]*aria-label="Đổi [^"]*: '+piece.name+'"'),'Every worn piece can be tapped: '+piece.name);
assert.match(home,/aria-label="Tìm outfit và cẩm nang"/);assert.match(home,/aria-label="Chuyển hướng trang Mặc gì"/);assert.doesNotMatch(home,/clothing-bold-hero|clothing-style-rail|clothing-sticker-picker|clothing-physical-surface/);
const lookbook=render('looks');assert.match(lookbook,/Bộ này có hợp bạn\?/);assert.equal((lookbook.match(/class="cl-card-open"/g)||[]).length,NAM.length);assert.ok(lookbook.includes('aria-label="Bộ 1 trên '+NAM.length+'"'));assert.match(lookbook,/Chưa ưng bộ nào/);
const mix=render('mix');assert.match(mix,/class="cl-stage cl-board" data-tone="grass"/);assert.match(mix,/Dán thêm từ tủ đồ/);assert.match(mix,/Chỉ lấy đồ sẵn sàng trong tủ/);assert.match(mix,/Lưu bảng này/);assert.match(mix,/Vuốt hàng/);assert.match(mix,/aria-label="Quay lại một bước" disabled/);
assert.equal((mix.match(/<button[^>]*aria-label="Chọn /g)||[]).length,TU_NAM.filter(piece=>piece.slot==='top').length);
assert.equal((mix.match(/class="cl-placed-body"/g)||[]).length,effectiveClothing(emptyClothing().selection,CLOTHING_PIECES).length,'The board carries exactly the pieces in the outfit');
assert.match(render('care'),/wardrobe-care wc-hub/);assert.match(render('care'),/Đúng món. Đúng việc./);
const occasion=render('occasion'),answers=recommendClothing(NAM,CLOTHING_PIECES,{occasion:fixture.values.clothing.occasion});assert.match(occasion,/không phải dự báo/);assert.equal((occasion.match(/<select/g)||[]).length,3,'The sentence has three real selects');for(const label of ['Chọn dịp mặc','Chọn điều kiện nơi đến','Chọn gu'])assert.ok(occasion.includes('aria-label="'+label+'"'));
assert.ok(occasion.includes(answers.length+' bộ hợp với câu này'));assert.match(render('prepare'),/Đang xem bộ mẫu/);assert.equal((render('prepare').match(/type="checkbox"/g)||[]).length,CLOTHING_PREPARE.length);
const closet=render('capsule');assert.match(closet,/Tủ còn trống/);assert.match(closet,/Tôi có món này/);assert.match(closet,/Mẫu tham khảo/);assert.equal((closet.match(/data-piece-id="/g)||[]).length,TU_NAM.filter(piece=>piece.slot==='top').length);assert.match(closet,/Nơi cất đồ/);assert.match(closet,/Tủ 3D để tập sắp xếp/);assert.doesNotMatch(closet,/wardrobe-figure/,'The 3D closet loads only when opened');
const blank=render('saved');assert.match(blank,/Bảy ngày tới mặc gì/);assert.match(blank,/Chưa chọn bộ nào/);assert.equal((blank.match(/class="cl-day-add"/g)||[]).length,6);assert.match(blank,/Phối bộ đầu tiên/);
const state=emptyClothing() as ClothingState;state.name='Bộ của mình';state.mixEntered=true;state.wardrobe={'tee-white':'ready','shirt-blue':'laundry'};state.boards=[{id:'mine',name:'Bộ cho thứ Hai',note:'Mang áo mỏng',occasion:'Đi làm',selection:NAM.find(look=>look.id==='nam-office')!.selection,day:'2026-10-19'}];state.checks.prepare=[...CLOTHING_PREPARE];fixture.values.clothing=state;
const kept=render('saved');assert.match(kept,/Bộ cho thứ Hai/);assert.match(kept,/19\/10\/2026/);assert.match(kept,/Chọn ngày mặc cho Bộ cho thứ Hai/);assert.match(kept,/Xóa bản phối Bộ cho thứ Hai/);assert.match(render('prepare'),/6 trên 6/);assert.match(render('prepare'),/Bắt đầu lượt mới/);assert.match(render('prepare'),/Soạn đồ nhanh/);
const reading=render('guides');assert.equal((reading.match(/aria-label="Xem hướng dẫn /g)||[]).length,CLOTHING_GUIDES.length);assert.ok(reading.includes(CLOTHING_GUIDES.length+' bài'));
for(const look of CLOTHING_LOOKS){const html=renderToStaticMarkup(<OutfitCanvas selection={look.selection}/>);const parts=effectiveClothing(look.selection,CLOTHING_PIECES);for(const p of parts)assert.ok(html.includes(p.name));assert.match(html,/is-reference/);assert.ok(html.includes(look.editorialImage||look.image));assert.doesNotMatch(html,/clothing-canvas-piece /);}
const customSelection={...CLOTHING_LOOKS[0].selection,shoes:'loafer-black'},customArt=renderToStaticMarkup(<OutfitCanvas selection={customSelection}/>);assert.doesNotMatch(customArt,/is-reference/);assert.equal((customArt.match(/class="clothing-canvas-piece /g)||[]).length,effectiveClothing(customSelection,CLOTHING_PIECES).length);
const own={id:'own-my-shirt',slot:'top' as const,name:'Áo thật của mình',color:'Màu tự chọn',hex:'#345bdd',note:'Đồ của mình',image:'data:image/jpeg;base64,/9j/AA=='};
state.personal=[own];state.wardrobe[own.id]='ready';state.wardrobe['trouser-navy']='ready';state.wardrobe['sneaker-white']='ready';state.selection={...state.selection,top:own.id};
assert.match(render('capsule'),/Áo thật của mình/);assert.match(render('capsule'),/Sửa món/);assert.match(render('mix'),/data:image\/jpeg/);
const ownHome=render('home');assert.match(ownHome,/class="cl-resume"/);assert.match(ownHome,/data:image\/jpeg/);assert.match(ownHome,/Đang phối dở/);assert.match(ownHome,/Có sẵn \d\/\d món/);assert.doesNotMatch(ownHome,/Trong tủ chưa có món nào/);
const palette=render('palette');assert.match(palette,/class="cl-stage cl-bands"/);assert.equal((palette.match(/class="cl-chips is-colors"[^]*?<\/div>/)![0].match(/aria-pressed=/g)||[]).length,wearerPalettes('nam').length);assert.equal((palette.match(/class="cl-band"/g)||[]).length,5);assert.match(palette,/không tự đổi màu món đồ/);
assert.match(render('care'),/wc-garments/);assert.match(render('care'),/Thiết bị của bạn/);assert.match(render('care'),/Nhãn/);assert.match(render('guides'),/Mặc lại vẫn có cách mới/);
const detailParts=effectiveClothing(CLOTHING_LOOKS[0].selection,CLOTHING_PIECES),events:string[]=[];
const detailProps={look:CLOTHING_LOOKS[0],pieces:detailParts,wardrobe:{},pinned:false,onBack:()=>events.push('back'),onPin:()=>events.push('pin'),onUse:()=>events.push('use'),onPiece:(piece:{id:string})=>events.push(piece.id)};
const detailHtml=renderToStaticMarkup(<ClothingLookDetail {...detailProps}/>);assert.match(detailHtml,/Bộ phối/);assert.match(detailHtml,/Ghép từ những món này/);assert.match(detailHtml,/clothing-look-detail/);assert.doesNotMatch(detailHtml,/life-dialog|role="dialog"/);assert.deepEqual(events,[]);
const controls=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(controls):[...(element.type==='button'?[element]:[]),...controls(element.props?.children),...controls(element.props?.action)];
const detailControls=controls(ClothingLookDetail(detailProps));detailControls.find(control=>control.props.className==='clothing-primary clothing-full').props.onClick();assert.deepEqual(events,['use']);
for(const piece of detailParts)detailControls.find(control=>control.props['aria-label']==='Đánh dấu sẵn sàng: '+piece.name).props.onClick();assert.deepEqual(events,['use',...detailParts.map((piece:{id:string})=>piece.id)]);
controls(ClothingSceneHeading({title:'Chi tiết',note:'',onBack:detailProps.onBack}))[0].props.onClick();assert.equal(events.at(-1),'back');
for(const guide of CLOTHING_GUIDES){let opened=0;const props={guide,onBack:noop,onUse:()=>opened++},html=renderToStaticMarkup(<ClothingGuideDetail {...props}/>);for(const step of guide.steps)assert.ok(html.includes(step));assert.doesNotMatch(html,/role="dialog"/);assert.equal(opened,0);controls(ClothingGuideDetail(props)).find(control=>control.props.className==='clothing-primary clothing-full').props.onClick();assert.equal(opened,1);}
const editing=renderToStaticMarkup(<ClothingItemEditor initial={own} state="ready" fixedCategory synchronizing onAdd={()=>true}/>);assert.match(editing,/Lưu món đồ kèm ảnh/);assert.match(editing,/gửi ảnh này lên tài khoản/);assert.match(editing,/select disabled/);
const contextEvents:string[]=[];
const contextProps={occasion:'Đi học' as const,weather:'Nóng' as const,onOccasion:(value:string)=>contextEvents.push(value),onWeather:(value:string)=>contextEvents.push(value)};
const contextControls=controls(ClothingContextPicker(contextProps));assert.equal(contextControls.filter(c=>c.props['aria-pressed']).length,2);
for(const button of contextControls)button.props.onClick();
assert.deepEqual(contextEvents.slice(0,6),['Đi học','Đi làm','Đi chơi','Hẹn gặp','Dự tiệc','Di chuyển']);assert.ok(contextEvents.includes('Nóng'));assert.ok(contextEvents.includes('Có thể mưa'));
const pickerEvents:string[]=[],selection={...CLOTHING_LOOKS[0].selection};
const pickerProps={selection,catalog:CLOTHING_PIECES,wardrobe:{'tee-white':'ready' as const,'shirt-blue':'laundry' as const},locked:['top' as const],activeSlot:'top' as const,dress:false,onlyOwned:false,onSlot:(slot:string)=>pickerEvents.push('slot:'+slot),onSelect:(slot:string,id:string)=>pickerEvents.push(slot+':'+id),onLock:(slot:string)=>pickerEvents.push('lock:'+slot)};
const pickerControls=controls(ClothingMixPicker(pickerProps));
pickerControls.find(c=>c.props['aria-label']==='Bỏ giữ áo / váy liền')?.props.onClick();
const selectable=pickerControls.filter(c=>c.props['aria-label']?.startsWith('Chọn '));assert.equal(selectable.length,CLOTHING_PIECES.filter(p=>p.slot==='top').length);
for(const button of selectable)button.props.onClick();assert.ok(pickerEvents.includes('top:tee-white'));assert.deepEqual(selection,CLOTHING_LOOKS[0].selection);
const ownedPicker=renderToStaticMarkup(<ClothingMixPicker {...pickerProps} onlyOwned/>);assert.match(ownedPicker,/Chọn áo thun trắng/i);assert.doesNotMatch(ownedPicker,/aria-label="Chọn sơ mi xanh/);
const dressPicker=controls(ClothingMixPicker({...pickerProps,selection:CLOTHING_LOOKS.find(l=>l.id==='soft')!.selection,dress:true}));assert.equal(dressPicker.find(c=>c.props.children?.[1]?.props?.children==='Quần / váy')?.props.disabled,true);
const noShoes=renderToStaticMarkup(<ClothingMixPicker {...pickerProps} activeSlot="shoes" onlyOwned/>);assert.match(noShoes,/Chưa có món sẵn sàng/);
const boardEvents:string[]=[],boardProps={board:state.boards[0],catalog:CLOTHING_PIECES,onOpen:()=>boardEvents.push('open'),onDelete:()=>boardEvents.push('delete'),onPlan:()=>boardEvents.push('plan')};
const boardControls=controls(ClothingSavedCard(boardProps));boardControls.find(c=>c.props.className==='clothing-board-cover').props.onClick();boardControls.find(c=>c.props.className==='clothing-plan-tag').props.onClick();boardControls.find(c=>c.props['aria-label']==='Xóa bản phối '+boardProps.board.name).props.onClick();assert.deepEqual(boardEvents,['open','plan','delete']);
const collectionEvents:string[]=[];const collectionControls=controls(ClothingCollections({looks:CLOTHING_LOOKS,onOpen:occasion=>collectionEvents.push(occasion)}));assert.equal(collectionControls.length,3);
for(const button of collectionControls){assert.match(button.props['aria-label'],/Mở /);button.props.onClick();}assert.deepEqual(collectionEvents,['Đi học','Đi làm','Đi chơi']);
const collectionMarkup=renderToStaticMarkup(<ClothingCollections looks={CLOTHING_LOOKS} onOpen={noop}/>);for(const occasion of collectionEvents)assert.ok(collectionMarkup.includes(CLOTHING_LOOKS.filter(l=>l.occasions.includes(occasion as any)).length+' bộ tham khảo'));
const moodEvents:string[]=[],moodProps={featured:CLOTHING_LOOKS[2],alternatives:[CLOTHING_LOOKS[0],CLOTHING_LOOKS[1]],index:0,total:3,pinned:false,stickerId:'gu-rieng' as ClothingStickerId,still:false,onOpen:(look:any)=>moodEvents.push('open:'+look.id),onUse:(look:any)=>moodEvents.push('use:'+look.id),onPick:(look:any)=>moodEvents.push('pick:'+look.id),onPin:()=>moodEvents.push('pin'),onStickerPick:(id:ClothingStickerId)=>moodEvents.push('sticker:'+id),onMotionToggle:()=>moodEvents.push('motion')};
const moodControls=controls(ClothingMoodboard(moodProps));moodControls.find(c=>c.props.className==='clothing-moodboard-photo').props.onClick();moodControls.find(c=>c.props.className==='clothing-primary').props.onClick();moodControls.find(c=>c.props['aria-label']==='Chọn cảm hứng '+CLOTHING_LOOKS[1].title).props.onClick();moodControls.find(c=>c.props.className==='clothing-pin').props.onClick();assert.deepEqual(moodEvents,['open:denim','use:denim','pick:office','pin']);
assert.equal(controls(ClothingMoodboard({...moodProps,alternatives:[],total:1})).find(c=>c.props.className==='clothing-moodboard-next').props.disabled,true);
assert.equal(controls(ClothingMoodboard({...moodProps,alternatives:[],total:1})).find(c=>c.props.className==='clothing-moodboard-prev').props.disabled,true);
moodControls.find(c=>c.props.className==='clothing-moodboard-prev').props.onClick();moodControls.find(c=>c.props.className==='clothing-moodboard-next').props.onClick();assert.deepEqual(moodEvents.slice(-2),['pick:office','pick:clean']);
const storyEvents:string[]=[],sharedShirt=CLOTHING_PIECES.find(piece=>piece.id==='tee-white')!,storyLooks=CLOTHING_LOOKS.filter(look=>['denim','utility'].includes(look.id)),storyBefore=JSON.stringify(storyLooks);
const storyProps={looks:storyLooks,piece:sharedShirt,onOpen:(look:any)=>storyEvents.push('open:'+look.id),onUse:(look:any)=>storyEvents.push('use:'+look.id)},storyControls=controls(ClothingSamePieceStory(storyProps));
assert.equal(storyControls.length,5);for(const button of storyControls)button.props.onClick();assert.deepEqual(storyEvents,['open:denim','use:denim','open:utility','use:utility','open:denim']);assert.equal(JSON.stringify(storyLooks),storyBefore);
assert.equal(ClothingSamePieceStory({...storyProps,looks:[CLOTHING_LOOKS[1],storyLooks[0]]}),null);assert.equal(ClothingSamePieceStory({...storyProps,looks:storyLooks.slice(0,1)}),null);
const paletteEvents:string[]=[],paletteBefore=JSON.stringify(CLOTHING_PALETTES);
for(const entry of CLOTHING_PALETTES){
 const props={palettes:CLOTHING_PALETTES,selectedId:entry.id,looks:CLOTHING_LOOKS,onSelect:(id:string)=>paletteEvents.push('select:'+id),onLook:(look:any)=>paletteEvents.push('look:'+look.id)},html=renderToStaticMarkup(<ClothingPaletteLab {...props}/>),items=controls(ClothingPaletteLab(props)),matching=CLOTHING_LOOKS.filter(look=>entry.looks.includes(look.id));
 assert.equal(items.filter(button=>button.props['aria-pressed']).length,1);assert.equal(items.filter(button=>button.props.className==='clothing-palette-option').length,CLOTHING_PALETTES.length);assert.equal(items.length,CLOTHING_PALETTES.length+matching.length);
 for(const [label,hex] of entry.colors){assert.ok(html.includes(label));assert.ok(html.includes(hex.toUpperCase()));}
 assert.deepEqual(items.filter(button=>button.props['aria-label']?.startsWith('Xem outfit ')).map(button=>button.props['aria-label']),matching.map(look=>'Xem outfit '+look.title));
 for(const button of items)button.props.onClick();assert.deepEqual(paletteEvents.splice(0),[...CLOTHING_PALETTES.map(item=>'select:'+item.id),...matching.map(look=>'look:'+look.id)]);
}
assert.equal(JSON.stringify(CLOTHING_PALETTES),paletteBefore);assert.match(renderToStaticMarkup(<ClothingPaletteLab palettes={[]} selectedId="missing" looks={CLOTHING_LOOKS} onSelect={noop} onLook={noop}/>),/Chưa có bảng màu/);
const fallbackPalette=controls(ClothingPaletteLab({palettes:CLOTHING_PALETTES,selectedId:'missing',looks:CLOTHING_LOOKS,onSelect:noop,onLook:noop}));assert.equal(fallbackPalette.find(button=>button.props['aria-pressed']).props['aria-label'],CLOTHING_PALETTES[0].title);
const stickerEvents:string[]=[],stickerSnapshot=JSON.stringify(state);
assert.equal(new Set(CLOTHING_STICKERS.map(sticker=>sticker.id)).size,12);assert.deepEqual(CLOTHING_STICKERS.slice(0,4).map(sticker=>sticker.id),['gu-rieng','remix','choi-mau','mac-lai']);
for(const sticker of CLOTHING_STICKERS){
 const html=renderToStaticMarkup(<ClothingSticker id={sticker.id}/>);assert.ok(html.includes('data-sticker="'+sticker.id+'"'));assert.match(html,/aria-hidden="true"/);assert.doesNotMatch(html,/<button|<input|<img|foreignObject/);for(const line of sticker.lines)assert.ok(html.includes(line));
 const picker=ClothingStickerPicker({selectedId:sticker.id,still:false,onPick:id=>stickerEvents.push(id),onMotionToggle:()=>stickerEvents.push('motion')}),items=controls(picker),options=items.filter(button=>button.props['aria-label'].startsWith('Chọn sticker '));
 assert.equal(options.length,12);assert.equal(options.filter(button=>button.props['aria-pressed']).length,1);assert.equal(options.find(button=>button.props['aria-pressed']).props['aria-label'],'Chọn sticker '+sticker.label);
 for(const button of options)button.props.onClick();items.find(button=>button.props['aria-label']==='Cho phép hiệu ứng chuyển động').props.onClick();assert.deepEqual(stickerEvents.splice(0),[...CLOTHING_STICKERS.map(item=>item.id),'motion']);
 const boardHtml=renderToStaticMarkup(<ClothingMoodboard {...moodProps} stickerId={sticker.id}/>);assert.match(boardHtml,/clothing-assets\/denim-cover-v194.webp/);assert.match(boardHtml,/Phối bộ này/);assert.ok(boardHtml.includes('data-sticker="'+sticker.id+'"'));
}
for(const still of [false,true]){const items=controls(ClothingStickerPicker({selectedId:'gu-rieng',still,onPick:noop,onMotionToggle:noop}));assert.equal(items.find(button=>button.props['aria-label']==='Cho phép hiệu ứng chuyển động').props['aria-pressed'],!still);}
assert.equal(JSON.stringify(state),stickerSnapshot,'Choosing a decorative sticker never changes outfit data');
assert.equal((renderToStaticMarkup(<ClothingPinSparkles/>).match(/<i /g)||[]).length,6);
state.still=true;assert.match(render('home'),/clothing-os clothing-still/);assert.match(render('mix'),/clothing-os clothing-still/);assert.match(render('palette'),/clothing-os clothing-still/);state.still=false;
const styleEvents:string[]=[],allStyles=['Tất cả',...new Set(CLOTHING_LOOKS.map(look=>look.style))],styleSnapshot=JSON.stringify(CLOTHING_LOOKS);
for(const selected of allStyles){const items=controls(ClothingStyleRail({looks:CLOTHING_LOOKS,selected,onSelect:style=>styleEvents.push(style)}));assert.equal(items.length,allStyles.length);assert.equal(items.filter(button=>button.props['aria-pressed']).length,1);for(const [index,button] of items.entries()){const style=allStyles[index],count=style==='Tất cả'?CLOTHING_LOOKS.length:CLOTHING_LOOKS.filter(look=>look.style===style).length;assert.equal(button.props['aria-label'],'Chọn gu '+style+' · '+count+' bộ tham khảo');button.props.onClick();}assert.deepEqual(styleEvents.splice(0),allStyles);}
assert.equal(JSON.stringify(CLOTHING_LOOKS),styleSnapshot);assert.equal(controls(ClothingStyleRail({looks:[],selected:'Tất cả',onSelect:noop}))[0].props['aria-label'],'Chọn gu Tất cả · 0 bộ tham khảo');
const unknownStyle=renderToStaticMarkup(<ClothingStyleRail looks={[{...CLOTHING_LOOKS[0],style:'Gu mới'}]} selected="Gu mới" onSelect={noop}/>);assert.match(unknownStyle,/Chọn gu Gu mới · 1 bộ tham khảo/);assert.match(unknownStyle,/data-sticker="gu-rieng"/);assert.doesNotMatch(unknownStyle,/undefined|NaN/);
const remixEvents:string[]=[],remixProps={locked:['bag' as const],selection:state.selection,catalog:[...CLOTHING_PIECES,own],onRemix:(slot:string)=>remixEvents.push(slot)},remixControls=controls(ClothingRemixActions(remixProps));assert.equal(remixControls.find(c=>c.props['aria-label'].startsWith('Thử đổi túi')).props.disabled,true);for(const button of remixControls.filter(c=>!c.props.disabled))button.props.onClick();assert.deepEqual(remixEvents,['shoes','layer']);
for(const look of CLOTHING_LOOKS){const html=renderToStaticMarkup(<ClothingRemixActions {...remixProps} selection={look.selection}/>);for(const slot of ['shoes','bag','layer'] as const){const piece=CLOTHING_PIECES.find(piece=>piece.id===look.selection[slot])!;assert.ok(html.includes(piece.kind==='none'?'Chưa thêm':piece.name));}assert.match(html,/Đang giữ/);}
const personalBag={...own,id:'own-tote',slot:'bag' as const,name:'Túi thật của mình'},ownRemix=renderToStaticMarkup(<ClothingRemixActions {...remixProps} selection={{...state.selection,bag:personalBag.id}} catalog={[...CLOTHING_PIECES,personalBag]}/>);assert.match(ownRemix,/Túi thật của mình/);assert.match(ownRemix,/data:image\/jpeg/);
const sectionEvents:string[]=[],sectionSnapshot=JSON.stringify(state),nodes=(element:any):any[]=>!element||typeof element!=='object'?[]:Array.isArray(element)?element.flatMap(nodes):[element,...nodes(element.props?.children)];
const overview=controls(ClothingClosetOverview({ready:3,laundry:2,combinations:8,onFilter:filter=>sectionEvents.push(filter)}));assert.equal(overview.length,2);for(const button of overview)button.props.onClick();assert.deepEqual(sectionEvents.splice(0),['Sẵn sàng','Đang giặt']);for(const button of controls(ClothingClosetOverview({ready:0,laundry:0,combinations:0,onFilter:noop})))assert.equal(button.props.disabled,true);
for(const garmentState of ['unrecorded','ready','laundry'] as const){const props={piece:own,state:garmentState,personal:true,onState:(value:string)=>sectionEvents.push(value),onEdit:()=>sectionEvents.push('edit'),onRemove:()=>sectionEvents.push('remove')},element=ClothingWardrobeCard(props),select=nodes(element).find(node=>node.type==='select');assert.equal(select.props.value,garmentState);select.props.onChange({target:{value:'laundry'}});for(const button of controls(element))button.props.onClick();assert.deepEqual(sectionEvents.splice(0),['laundry','edit','edit','remove']);const html=renderToStaticMarkup(<ClothingWardrobeCard {...props}/>);assert.match(html,/CỦA BẠN/);assert.match(html,/data:image\/jpeg/);assert.ok(html.includes(own.name));}
assert.equal(controls(ClothingWardrobeCard({piece:CLOTHING_PIECES[0],state:'unrecorded',onState:noop})).length,0,'A reference piece never gets personal edit/delete actions');
controls(ClothingEmptyWardrobe({onAdd:()=>sectionEvents.push('add')}))[0].props.onClick();assert.deepEqual(sectionEvents.splice(0),['add']);
for(const mode of ['boards','pins'] as const){const element=ClothingSavedEmpty({mode,onExplore:()=>sectionEvents.push(mode)});assert.equal(controls(element).length,1);controls(element)[0].props.onClick();}assert.deepEqual(sectionEvents.splice(0),['boards','pins']);assert.match(renderToStaticMarkup(<ClothingSavedOverview boards={0} pins={0}/>),/>0<\/strong>/);
const scheduleBoards=[{...state.boards[0],id:'later',day:'2026-12-23',name:'Cuối năm'},{...state.boards[0],id:'no-day',day:''},{...state.boards[0],id:'earlier',day:'2026-10-19',name:'Đến lớp'}],scheduleSnapshot=JSON.stringify(scheduleBoards),dateControls=controls(ClothingSavedSchedule({boards:scheduleBoards,onOpen:board=>sectionEvents.push(board.id)}));assert.equal(dateControls.length,2);for(const button of dateControls)button.props.onClick();assert.deepEqual(sectionEvents.splice(0),['earlier','later']);assert.equal(JSON.stringify(scheduleBoards),scheduleSnapshot);assert.equal(ClothingSavedSchedule({boards:[],onOpen:noop}),null);assert.equal(ClothingSavedSchedule({boards:[scheduleBoards[1]],onOpen:noop}),null);
for(const tiles of [false,true]){const items=controls(ClothingGuideCards({guides:CLOTHING_GUIDES,tiles,onOpen:guide=>sectionEvents.push(guide.id)}));assert.equal(items.length,CLOTHING_GUIDES.length);for(const button of items)button.props.onClick();assert.deepEqual(sectionEvents.splice(0),CLOTHING_GUIDES.map(guide=>guide.id));const html=renderToStaticMarkup(<ClothingGuideCards guides={CLOTHING_GUIDES} tiles={tiles} onOpen={noop}/>);for(const guide of CLOTHING_GUIDES){assert.ok(html.includes(guide.title));if(tiles)assert.ok(html.includes(guide.steps.length+' bước'));}}
const featureControls=controls(ClothingGuideFeature({guide:CLOTHING_GUIDES[0],onOpen:guide=>sectionEvents.push(guide.id)}));assert.equal(featureControls.length,1);assert.equal(featureControls[0].props['aria-label'],'Xem bài nổi bật '+CLOTHING_GUIDES[0].title);featureControls[0].props.onClick();assert.deepEqual(sectionEvents.splice(0),[CLOTHING_GUIDES[0].id]);assert.equal(JSON.stringify(state),sectionSnapshot,'New presentation interactions do not mutate persisted clothing records');
const dayflowEvents:string[]=[],flowCatalog=[...CLOTHING_PIECES,own],flowBefore=JSON.stringify(state);
for(const context of CLOTHING_OCCASIONS){
 const html=renderToStaticMarkup(<ClothingDayBrief occasion={context.id} weather="Có thể mưa" day="2026-10-19"/>);assert.ok(html.includes(context.id));assert.ok(html.includes(context.note));assert.match(html,/19\/10\/2026/);assert.match(html,/Có thể mưa/);assert.doesNotMatch(html,/Hôm nay|dự báo|NaN/);
 const boards=CLOTHING_OCCASIONS.map((item,index)=>({...state.boards[0],id:'occasion-'+index,occasion:item.id})),before=JSON.stringify(boards);
 const element=ClothingOccasionShortlist({boards,occasion:context.id,catalog:flowCatalog,onOpen:board=>dayflowEvents.push(board.id),onExplore:()=>dayflowEvents.push('explore')}),items=controls(element);
 assert.equal(items.length,2);for(const button of items)button.props.onClick();assert.deepEqual(dayflowEvents.splice(0),['occasion-'+CLOTHING_OCCASIONS.indexOf(context),'explore']);assert.equal(JSON.stringify(boards),before);
}
assert.match(renderToStaticMarkup(<ClothingDayBrief occasion="Đi chơi" weather="Chưa chọn" day=""/>),/Bạn chưa chọn/);
const noShortlist=ClothingOccasionShortlist({boards:state.boards,occasion:'Dự tiệc',catalog:flowCatalog,onOpen:noop,onExplore:()=>dayflowEvents.push('explore')});assert.equal(controls(noShortlist).length,1);assert.match(renderToStaticMarkup(noShortlist),/Chưa lưu bộ cho dự tiệc/);
for(const checked of [[],CLOTHING_PREPARE.slice(0,2),CLOTHING_PREPARE]){
 const element=ClothingSelfCheckList({items:CLOTHING_PREPARE,checked,onToggle:item=>dayflowEvents.push(item),onReset:()=>dayflowEvents.push('reset')}),inputs=nodes(element).filter(node=>node.type==='input'),progress=nodes(element).find(node=>node.type==='progress');
 assert.equal(progress.props.value,checked.length);assert.equal(inputs.length,6);assert.equal(inputs.filter(node=>node.props.checked).length,checked.length);
 for(const input of inputs)input.props.onChange();controls(element)[0].props.onClick();assert.deepEqual(dayflowEvents.splice(0),[...CLOTHING_PREPARE,'reset']);
 const html=renderToStaticMarkup(element);assert.equal(html.includes('Bạn đã đánh dấu đủ'),checked.length===6);
}
const occasionChecks=ClothingSelfCheckList({occasion:true,items:CLOTHING_OCCASIONS[0].checks,checked:[],onToggle:noop,onReset:noop,onPrepare:()=>dayflowEvents.push('prepare')});controls(occasionChecks).find(button=>button.props.className==='clothing-secondary').props.onClick();assert.deepEqual(dayflowEvents.splice(0),['prepare']);
const departureWardrobe={[own.id]:'laundry' as const,'sneaker-white':'ready' as const},departureProps={selection:state.selection,catalog:flowCatalog,wardrobe:departureWardrobe,mixEntered:true,name:'Đi cà phê',occasion:'Hẹn gặp' as const,day:'2026-10-19',onMix:()=>dayflowEvents.push('mix'),onReplace:(slot:string)=>dayflowEvents.push('replace:'+slot),onCare:(piece:any)=>dayflowEvents.push('care:'+piece.id)};
const departure=ClothingDepartureOutfit(departureProps),departureMarkup=renderToStaticMarkup(departure),departurePieces=effectiveClothing(state.selection,flowCatalog);
assert.match(departureMarkup,/data:image\/jpeg/);assert.match(departureMarkup,/1 món trong bộ/);assert.match(departureMarkup,/Chưa ghi/);for(const piece of departurePieces)assert.ok(departureMarkup.includes(piece.name));
for(const button of controls(departure))button.props.onClick();assert.deepEqual(dayflowEvents.splice(0),[...departurePieces.flatMap((piece:any)=>departureWardrobe[piece.id as keyof typeof departureWardrobe]==='laundry'?['care:'+piece.id,'replace:'+piece.slot]:['replace:'+piece.slot]),'mix']);
const dressDeparture=renderToStaticMarkup(<ClothingDepartureOutfit {...departureProps} selection={CLOTHING_LOOKS[5].selection}/>);assert.doesNotMatch(dressDeparture,/Không dùng phần dưới riêng/);assert.match(dressDeparture,/Váy liền xanh nhạt/);
const careBase={catalog:flowCatalog,selection:state.selection,wardrobe:{},mixEntered:true,scope:'outfit' as const,selectedId:own.id,onScope:(scope:string)=>dayflowEvents.push('scope:'+scope),onPick:(id:string)=>dayflowEvents.push('pick:'+id),onState:(piece:any,expected:string,next:string)=>dayflowEvents.push(piece.id+':'+expected+':'+next),onCloset:()=>dayflowEvents.push('closet'),onGuide:()=>dayflowEvents.push('guide')};
for(const garmentState of ['unrecorded','ready','laundry'] as const){
 const props={...careBase,wardrobe:garmentState==='unrecorded'?{}:{[own.id]:garmentState}},element=ClothingCareQueue(props),items=controls(element),html=renderToStaticMarkup(element);
 assert.match(html,/data:image\/jpeg/);assert.ok(html.includes(own.name));assert.equal(items.filter(button=>button.props.className==='clothing-care-item').length,departurePieces.length);
 for(const button of items.filter(button=>button.props.className==='clothing-care-item'))button.props.onClick();assert.deepEqual(dayflowEvents.splice(0),departurePieces.map((piece:any)=>'pick:'+piece.id));
 items.find(button=>button.props['aria-label']==='Đọc nhãn chăm sóc cho '+own.name).props.onClick();
 for(const button of items.filter(button=>button.props.className==='clothing-primary clothing-full'||button.props.className==='clothing-secondary clothing-full'))button.props.onClick();
 assert.deepEqual(dayflowEvents.splice(0),['guide',...(garmentState==='unrecorded'?['ready','laundry']:garmentState==='ready'?['laundry']:['ready']).map(next=>own.id+':'+garmentState+':'+next)]);
}
const careOnlyLaundry=ClothingCareQueue({...careBase,scope:'laundry',selectedId:'missing',wardrobe:{'shirt-blue':'laundry','tee-white':'ready'}}),careLaundryButtons=controls(careOnlyLaundry).filter(button=>button.props.className==='clothing-care-item');assert.equal(careLaundryButtons.length,1);assert.equal(careLaundryButtons[0].props['aria-label'],'Chăm Sơ mi xanh nhạt');assert.equal(careLaundryButtons[0].props['aria-pressed'],true);
const careEmpty=ClothingCareQueue({...careBase,scope:'laundry'});assert.match(renderToStaticMarkup(careEmpty),/Chưa có món được ghi đang giặt/);controls(careEmpty).find(button=>button.props.className==='clothing-secondary').props.onClick();assert.deepEqual(dayflowEvents.splice(0),['closet']);
for(const group of CLOTHING_CARE){const html=renderToStaticMarkup(<ClothingCareNotes {...group}/>);for(const step of group.steps)assert.ok(html.includes(step));assert.match(html,/data-sticker="doc-nhan"/);}
assert.equal(JSON.stringify(state),flowBefore,'New workflow callbacks leave records immutable');
const discoveryEvents:string[]=[],discoverySnapshot=JSON.stringify(state);
const deskButtons=controls(ClothingDiscoveryDesk({onCompare:()=>discoveryEvents.push('compare'),onRewear:()=>discoveryEvents.push('rewear')}));assert.equal(deskButtons.length,2);for(const button of deskButtons)button.props.onClick();assert.deepEqual(discoveryEvents.splice(0),['compare','rewear']);
assert.match(render('looks'),/clothing-compare-tray/);assert.equal((render('looks').match(/aria-label="Thêm vào so sánh: /g)||[]).length,NAM.length);assert.match(render('capsule'),/Tìm cách mặc lại một món/);state.boards.push({...state.boards[0],id:'second',name:'Bộ thứ hai',day:''});assert.match(render('saved'),/Tìm bản phối đã lưu/);state.boards.pop();assert.doesNotMatch(render('saved'),/Tìm bản phối đã lưu/,'One outfit needs no search');
const pair=[CLOTHING_LOOKS[2],CLOTHING_LOOKS[7]],comparisonProps={looks:pair,catalog:flowCatalog,wardrobe:{'tee-white':'ready' as const,'denim-indigo':'laundry' as const},onBack:()=>discoveryEvents.push('back'),onUse:(look:any)=>discoveryEvents.push('use:'+look.id)};
for(const selected of [[],pair.slice(0,1),pair]){const element=ClothingCompareTray({looks:selected,onRemove:id=>discoveryEvents.push('remove:'+id),onOpen:()=>discoveryEvents.push('open')}),items=controls(element);assert.equal(items.find(button=>button.props['aria-label']==='So sánh hai outfit đã chọn').props.disabled,selected.length!==2);for(const button of items.filter(button=>!button.props.disabled))button.props.onClick();assert.deepEqual(discoveryEvents.splice(0),[...(selected.length===2?['open']:[]),...selected.map(look=>'remove:'+look.id)]);}
const comparisonMarkup=renderToStaticMarkup(<ClothingCompareDetail {...comparisonProps}/>);assert.match(comparisonMarkup,/<table/);assert.match(comparisonMarkup,/scope="row"/);assert.match(comparisonMarkup,/Có 1 món giống nhau/);assert.match(comparisonMarkup,/1\/5 sẵn sàng/);assert.match(comparisonMarkup,/1 đang giặt/);assert.doesNotMatch(comparisonMarkup,/life-dialog|role="dialog"/);
for(const button of controls(ClothingCompareDetail(comparisonProps)))button.props.onClick();assert.deepEqual(discoveryEvents.splice(0),pair.map(look=>'use:'+look.id));
const rewearBase={catalog:flowCatalog,wardrobe:{[own.id]:'ready' as const},boards:[{...state.boards[0],selection:{...state.selection,top:own.id}}],slot:'top' as const,selectedId:own.id,tab:'boards' as const,onlyOwned:false,onBack:()=>discoveryEvents.push('back'),onSlot:(slot:string)=>discoveryEvents.push('slot:'+slot),onPick:(id:string)=>discoveryEvents.push('pick:'+id),onTab:(tab:string)=>discoveryEvents.push('tab:'+tab),onUsePiece:(piece:any)=>discoveryEvents.push('hold:'+piece.id),onUseLook:(look:any)=>discoveryEvents.push('use:'+look.id),onOpenBoard:(board:any)=>discoveryEvents.push('board:'+board.id),onCare:(piece:any)=>discoveryEvents.push('care:'+piece.id)};
const personalRewear=ClothingRewearDetail(rewearBase),rewearMarkup=renderToStaticMarkup(personalRewear);assert.match(rewearMarkup,/data:image\/jpeg/);assert.match(rewearMarkup,/Áo thật của mình/);assert.match(rewearMarkup,/Mở bộ mặc lại/);assert.doesNotMatch(rewearMarkup,/life-dialog|role="dialog"|Xóa bản phối|Chọn ngày mặc cho/);
const rewearButtons=controls(personalRewear);for(const button of rewearButtons)button.props.onClick();assert.deepEqual(discoveryEvents.splice(0),[...['top','bottom','layer','shoes','bag'].map(slot=>'slot:'+slot),'tab:looks','tab:boards','hold:'+own.id,'board:'+state.boards[0].id]);
const rewearSelect=nodes(personalRewear).find(node=>node.type==='select');assert.equal(rewearSelect.props.value,own.id);rewearSelect.props.onChange({target:{value:'tee-white'}});assert.deepEqual(discoveryEvents.splice(0),['pick:tee-white']);
const referenceRewear=ClothingRewearDetail({...rewearBase,selectedId:'tee-white',tab:'looks'}),referenceButtons=controls(referenceRewear).filter(button=>button.props['aria-label']?.startsWith('Thử cách mặc lại '));const withTee=CLOTHING_LOOKS.filter(look=>look.selection.top==='tee-white').map(look=>'use:'+look.id);assert.equal(referenceButtons.length,withTee.length);for(const button of referenceButtons)button.props.onClick();assert.deepEqual(discoveryEvents.splice(0),withTee);
const unavailableRewear=ClothingRewearDetail({...rewearBase,wardrobe:{[own.id]:'laundry'},onlyOwned:true});assert.equal(controls(unavailableRewear).find(button=>button.props.className==='clothing-primary clothing-full').props.disabled,true);controls(unavailableRewear).find(button=>button.props['aria-label']==='Chăm món đang chọn: '+own.name).props.onClick();assert.deepEqual(discoveryEvents.splice(0),['care:'+own.id]);
assert.match(renderToStaticMarkup(<ClothingRewearDetail {...rewearBase} selectedId={own.id} tab="looks"/>),/Chưa có bộ tham khảo dùng món này/);assert.match(renderToStaticMarkup(<ClothingRewearDetail {...rewearBase} boards={[]}/>),/Chưa có bộ đã lưu dùng món này/);
assert.doesNotMatch(renderToStaticMarkup(<ClothingRewearDetail {...rewearBase} slot="bottom" selectedId="bottom-none"/>),/<option[^>]*value="bottom-none"/);
assert.match(renderToStaticMarkup(<ClothingCompareDetail {...comparisonProps} looks={[]}/>),/Chọn hai bộ/);
for(const tone of ['ink','lilac','lime'] as const){const label=renderToStaticMarkup(<ClothingFabricLabel tone={tone}>REWEAR</ClothingFabricLabel>);assert.match(label,/REWEAR/);assert.doesNotMatch(label,/clothing-sticker|<button|<img/);}
const albumProps={query:'ca phe',occasion:'Đi chơi',sort:'planned' as const,count:1,total:3,onQuery:(value:string)=>discoveryEvents.push('query:'+value),onOccasion:(value:string)=>discoveryEvents.push('occasion:'+value),onSort:(value:string)=>discoveryEvents.push('sort:'+value),onReset:()=>discoveryEvents.push('reset')},album=ClothingAlbumFilters(albumProps),albumNodes=nodes(album);
albumNodes.find(node=>node.type==='input').props.onChange({target:{value:'thứ Hai'}});albumNodes.find(node=>node.type==='select').props.onChange({target:{value:'name'}});for(const button of controls(album))button.props.onClick();assert.deepEqual(discoveryEvents.splice(0),['query:thứ Hai','sort:name',...['Tất cả',...CLOTHING_OCCASIONS.map(item=>item.id)].map(value=>'occasion:'+value),'reset']);
assert.equal(JSON.stringify(state),discoverySnapshot,'Discovery previews never mutate wardrobe records');
for(const dark of [false,true])for(const element of [<ClothingCompareDetail {...comparisonProps}/>,<ClothingRewearDetail {...rewearBase}/>,<ClothingRewearDetail {...rewearBase} selectedId="tee-white" tab="looks"/>]){
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="clothing-os">{element}</div></div>);screens++;
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length);buttons++;}
 for(const image of html.matchAll(/<img\b([^>]*)>/g))assert.match(image[1],/alt="[^"]+"/);
 assert.doesNotMatch(html,/undefined|NaN|Lorem ipsum/);
}
const materialEvents:string[]=[],materialSnapshot=JSON.stringify(state);
assert.doesNotMatch(render('palette'),/clothing-physical-surface/);
const physicalMood=nodes(ClothingMoodboard({...moodProps,onPick:look=>materialEvents.push(look.id)})).find(node=>node.type===ClothingPhysicalSurface);physicalMood.props.swipe('next');physicalMood.props.swipe('previous');assert.deepEqual(materialEvents.splice(0),['clean','office']);
assert.equal(nodes(ClothingMoodboard({...moodProps,total:1,alternatives:[]})).find(node=>node.type===ClothingPhysicalSurface).props.swipe,undefined);
for(const spread of [false,true])for(const entry of CLOTHING_PALETTES){
 const element=ClothingSwatchBookView({palettes:CLOTHING_PALETTES,selectedId:entry.id,spread,onToggle:()=>materialEvents.push('toggle')}),html=renderToStaticMarkup(element),buttons=controls(element);
 assert.equal(buttons.length,1);assert.equal(buttons[0].props['aria-pressed'],spread);buttons[0].props.onClick();assert.deepEqual(materialEvents.splice(0),['toggle']);
 assert.equal((html.match(/<div class="clothing-swatch-leaf(?: is-selected)?"/g)||[]).length,CLOTHING_PALETTES.length);assert.match(html,/aria-hidden="true"/);assert.ok(html.includes(entry.title));for(const [,hex] of entry.colors)assert.ok(html.toLowerCase().includes(hex.toLowerCase()));
}
assert.equal(ClothingSwatchBookView({palettes:[],selectedId:'missing',spread:false,onToggle:noop}),null);
for(const folded of [false,true]){
 const value='Mang áo mỏng. Đổi đôi giày quen.',element=ClothingOutfitMemoView({value,folded,onFold:()=>materialEvents.push('fold'),onChange:value=>materialEvents.push(value)}),elements=nodes(element),input=elements.find(node=>node.type==='textarea'),page=elements.find(node=>node.props?.className==='clothing-memo-page');
 assert.equal(input.props.value,value);assert.equal(input.props.maxLength,500);assert.equal(page.props.hidden,folded);assert.equal(controls(element)[0].props['aria-expanded'],!folded);
 controls(element)[0].props.onClick();input.props.onChange({target:{value:'Ghi chú của mình'}});assert.deepEqual(materialEvents.splice(0),['fold','Ghi chú của mình']);assert.match(renderToStaticMarkup(element),/Bản đang phối/);
}
assert.equal(JSON.stringify(state),materialSnapshot,'Material previews and folds never change persisted outfits on their own');
const volumeEvents:string[]=[],volumeSnapshot=JSON.stringify(state),volumeBoards=[state.boards[0],{...state.boards[0],id:'other-board',name:state.boards[0].name,day:'',note:''}],volumeBase={boards:volumeBoards,catalog:[...CLOTHING_PIECES,own],activeId:'other-board',open:true,flipped:false,still:false,onCover:()=>volumeEvents.push('cover'),onFlip:()=>volumeEvents.push('flip'),onPrevious:()=>volumeEvents.push('prev'),onNext:()=>volumeEvents.push('next'),onPick:(id:string)=>volumeEvents.push('pick:'+id),onOpen:(board:{id:string})=>volumeEvents.push('open:'+board.id),onPlan:(board:{id:string})=>volumeEvents.push('plan:'+board.id),onRemove:(board:{id:string})=>volumeEvents.push('remove:'+board.id)};
const volumeAlbum=ClothingAlbumBinderView(volumeBase);
for(const button of controls(volumeAlbum))button.props.onClick();
assert.deepEqual(volumeEvents.splice(0),['cover','prev','flip','next','open:other-board','plan:other-board','remove:other-board'],'Duplicate names still act on the exact board ID');
const volumeSelect=nodes(volumeAlbum).find(node=>node.type==='select');assert.equal(volumeSelect.props.value,'other-board');volumeSelect.props.onChange({target:{value:state.boards[0].id}});assert.deepEqual(volumeEvents.splice(0),['pick:'+state.boards[0].id]);
for(const open of [false,true])for(const flipped of [false,true]){
 const element=ClothingAlbumBinderView({...volumeBase,open,flipped}),page=nodes(element).find(node=>node.props?.className==='clothing-binder-page'),html=renderToStaticMarkup(element);
 assert.equal(page.props.inert,!open);assert.equal(page.props['aria-hidden'],!open);assert.equal(controls(element).find(button=>button.props['aria-label']?.startsWith('Lật ')).props.disabled,!open);
 assert.match(html,/Chưa chọn ngày/);assert.match(html,/Chưa có ghi chú/);assert.match(html,/clothing-solid-edge edge-right/);assert.match(html,/clothing-solid-edge edge-bottom/);
}
for(const button of controls(ClothingAlbumBinderView({...volumeBase,boards:[volumeBoards[0]]})).filter(button=>/^Xem bộ đã lưu/.test(button.props['aria-label']||'')))assert.equal(button.props.disabled,true);
assert.equal(ClothingAlbumBinderView({...volumeBase,boards:[]}),null);
for(const flipped of [false,true]){
 const solid=ClothingSolidCard({front:'Ảnh mặt trước',back:'Ghi chú mặt sau',flipped}),faces=nodes(solid).filter(node=>/clothing-solid-face/.test(node.props?.className||''));
 assert.equal(faces[0].props.inert,flipped);assert.equal(faces[0].props['aria-hidden'],flipped);assert.equal(faces[1].props.inert,!flipped);assert.equal(faces[1].props['aria-hidden'],!flipped);
}
const volumePieces=[own,{...CLOTHING_PIECES[0],name:own.name}],hangerBase={pieces:volumePieces,wardrobe:state.wardrobe,selectedId:own.id,flipped:false,still:false,onFlip:()=>volumeEvents.push('flip'),onPick:(id:string)=>volumeEvents.push('pick:'+id),onInspect:(piece:{id:string})=>volumeEvents.push('inspect:'+piece.id),onEdit:(piece:{id:string})=>volumeEvents.push('edit:'+piece.id)};
const hangerElement=ClothingWardrobeHangerView(hangerBase);for(const button of controls(hangerElement))button.props.onClick();assert.deepEqual(volumeEvents.splice(0),['flip','inspect:'+own.id,'edit:'+own.id]);
const hangerSelect=nodes(hangerElement).find(node=>node.type==='select');assert.equal(hangerSelect.props.value,own.id);hangerSelect.props.onChange({target:{value:volumePieces[1].id}});assert.deepEqual(volumeEvents.splice(0),['pick:'+volumePieces[1].id]);
const hangingMaterial=nodes(hangerElement).find(node=>node.type===ClothingPhysicalSurface);assert.equal(hangingMaterial.props.material,'metal');assert.equal(hangingMaterial.props.drag,true);assert.equal(hangingMaterial.props.swipe,undefined);
assert.match(renderToStaticMarkup(hangerElement),/ĐỒ BẠN ĐÃ THÊM/);assert.match(renderToStaticMarkup(hangerElement),/data:image\/jpeg/);
const referenceHanger=ClothingWardrobeHangerView({...hangerBase,selectedId:volumePieces[1].id,wardrobe:{}});assert.equal(controls(referenceHanger).length,2);controls(referenceHanger).find(button=>button.props.className==='clothing-primary').props.onClick();assert.deepEqual(volumeEvents.splice(0),['inspect:'+volumePieces[1].id]);assert.match(renderToStaticMarkup(referenceHanger),/Chưa ghi/);assert.match(renderToStaticMarkup(referenceHanger),/MẪU ĐỂ GHI NHANH/);
assert.equal(ClothingWardrobeHangerView({...hangerBase,pieces:[]}),null);assert.equal(JSON.stringify(state),volumeSnapshot,'Opening volumes and choosing a preview never writes a wardrobe or outfit record');
for(const dark of [false,true])for(const element of [<ClothingAlbumBinderView {...volumeBase} open={false}/>,<ClothingAlbumBinderView {...volumeBase}/>,<ClothingAlbumBinderView {...volumeBase} flipped/>,<ClothingWardrobeHangerView {...hangerBase}/>,<ClothingWardrobeHangerView {...hangerBase} flipped/>,<ClothingWardrobeHangerView {...hangerBase} selectedId={volumePieces[1].id} wardrobe={{}}/>]){
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="clothing-os">{element}</div></div>);screens++;
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length);buttons++;}
 for(const image of html.matchAll(/<img\b([^>]*)>/g))assert.match(image[1],/alt="[^"]+"/);
 assert.doesNotMatch(html,/undefined|NaN|Lorem ipsum/);
}
const departureObjectEvents:string[]=[],departureObjectSnapshot=JSON.stringify(state),walletBase={occasion:'Đi học' as const,weather:'Chưa chọn' as const,open:true,still:false,onToggle:()=>departureObjectEvents.push('fold'),onOccasion:(value:string)=>departureObjectEvents.push('occasion:'+value),onWeather:(value:string)=>departureObjectEvents.push('weather:'+value)};
assert.equal((render('prepare').match(/type="checkbox"[^>]*checked/g)||[]).length,CLOTHING_PREPARE.length);
for(const context of CLOTHING_OCCASIONS)for(const open of [false,true]){
 const element=ClothingContextWalletView({...walletBase,occasion:context.id,open}),items=controls(element),html=renderToStaticMarkup(element);
 assert.equal(items.length,1+CLOTHING_OCCASIONS.length+CLOTHING_WEATHER.length);
 assert.equal(items[0].props['aria-expanded'],open);assert.equal(items.filter(button=>button.props['aria-pressed']).length,2);
 for(const button of items)button.props.onClick();assert.deepEqual(departureObjectEvents.splice(0),['fold',...CLOTHING_OCCASIONS.map(item=>'occasion:'+item.id),...CLOTHING_WEATHER.map(value=>'weather:'+value)]);
 assert.ok(html.includes(context.checks[0]));assert.match(html,/clothing-wallet-pocket/);assert.match(html,/clothing-wallet-flap/);assert.match(html,/clothing-solid-edge edge-left/);assert.match(html,/clothing-wallet-scene(?: is-open)?"[^>]*aria-hidden="true"/);assert.match(html,/Điều kiện do bạn chọn/);
 assert.match(html,/Chọn dịp\. Chọn gu\./);assert.doesNotMatch(html,/Sáu kế hoạch|GO WITH YOUR GU|TTL \/ NEXT STOP/);
 const volume=ClothingWalletVolume({occasion:context.id,open,still:true})!,layers=nodes(volume),slot=layers.find(node=>node.props?.className==='clothing-wallet-card-slot'),cards=nodes(slot).filter(node=>/clothing-wallet-card wallet-tone-/.test(node.props?.className||''));
 assert.equal(cards.length,6);assert.equal(cards.filter(node=>node.props['data-wallet-selected']).length,1);assert.equal(volume.props.still,true);assert.equal(volume.props.resetKey,context.id);
 const selected=cards.find(node=>node.props['data-wallet-selected']);assert.equal(selected.props.style['--wallet-order'],20);for(const card of cards.filter(node=>!node.props['data-wallet-selected']))assert.ok(card.props.style['--wallet-order']<selected.props.style['--wallet-order']);
 const scene=layers.find(node=>/^clothing-wallet-scene/.test(node.props?.className||'')),style=scene.props.style,snapSize=parseFloat(style['--wallet-snap-size']),pocketCenter=parseFloat(style['--wallet-mouth'])+parseFloat(style['--wallet-snap-inset'])+snapSize/2,flapCenter=parseFloat(style['--wallet-flap-top'])+parseFloat(style['--wallet-flap-height'])-parseFloat(style['--wallet-flap-snap-inset'])-snapSize/2;
 assert.equal(pocketCenter,flapCenter,'Both halves of the centered clasp meet when the flap closes');assert.equal(snapSize,12);
}
assert.equal(ClothingContextWalletView({...walletBase,occasion:'không có' as any}),null);
const readyCaseBase={items:CLOTHING_PREPARE,checked:[],open:true,still:false,onToggle:()=>departureObjectEvents.push('lid'),onNext:()=>departureObjectEvents.push('next'),onCheck:(item:string)=>departureObjectEvents.push('check:'+item),onReset:()=>departureObjectEvents.push('reset')};
for(const checked of [[],CLOTHING_PREPARE.slice(0,2),CLOTHING_PREPARE])for(const open of [false,true]){
 const wrapper=ClothingReadyCaseView({...readyCaseBase,checked,open})!,element=ClothingSelfCheckList(wrapper.props),elements=nodes(element),items=controls(element),inputs=elements.filter(node=>node.type==='input'),html=renderToStaticMarkup(element);
 assert.equal(inputs.length,CLOTHING_PREPARE.length);assert.equal(inputs.filter(input=>input.props.checked).length,checked.length);
 assert.equal(items.length,3);assert.equal(items[0].props['aria-expanded'],open);assert.equal(items[1].props.disabled,checked.length===CLOTHING_PREPARE.length);
 for(const button of items.filter(button=>!button.props.disabled))button.props.onClick();for(const input of inputs)input.props.onChange();assert.deepEqual(departureObjectEvents.splice(0),['lid',...(checked.length===CLOTHING_PREPARE.length?[]:['next']),'reset',...CLOTHING_PREPARE.map(item=>'check:'+item)]);
 const volume=ClothingReadyCaseVolume({items:CLOTHING_PREPARE,checked,open,still:true}),cells=nodes(volume).filter(node=>/clothing-ready-case-cell/.test(node.props?.className||''));assert.equal(cells.length,6);assert.equal(cells.filter(node=>node.props.className.includes('is-checked')).length,checked.length);assert.equal(volume.props.still,true);assert.equal(volume.props.material,'metal');
 assert.match(html,/clothing-ready-case-lid/);assert.match(html,/clothing-ready-case-hinge hinge-left/);assert.match(html,/clothing-ready-case-scene"[^>]*aria-hidden="true"/);assert.match(html,/data-sticker="ready"/);
 assert.ok(html.includes(checked.length+' / '+CLOTHING_PREPARE.length+' MỤC ĐÃ KIỂM TRA'));assert.doesNotMatch(html,/\bOF\b/);
 const scene=nodes(volume).find(node=>node.props?.className==='clothing-ready-case-scene');assert.ok(Number.parseFloat(scene.props.style['--case-open-angle'])>90);
 const lid=nodes(volume).find(node=>node.props?.className==='clothing-ready-case-lid');assert.ok(nodes(lid).some(node=>node.props?.className==='clothing-ready-case-lid-catch'),'The upper clasp moves with the lid');
}
assert.equal(ClothingReadyCaseView({...readyCaseBase,items:[]}),null);assert.equal(JSON.stringify(state),departureObjectSnapshot,'Folding a wallet, opening a case and requesting next never update records');
for(const dark of [false,true])for(const element of [...CLOTHING_OCCASIONS.flatMap(context=>[<ClothingContextWalletView {...walletBase} occasion={context.id}/>,<ClothingContextWalletView {...walletBase} occasion={context.id} open={false}/>]),...[[],CLOTHING_PREPARE.slice(0,2),CLOTHING_PREPARE].flatMap(checked=>[<ClothingReadyCaseView {...readyCaseBase} checked={checked}/>,<ClothingReadyCaseView {...readyCaseBase} checked={checked} open={false}/>])]){
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}><div className="clothing-os">{element}</div></div>);screens++;
 for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){assert.ok(/aria-label=/.test(match[1])||match[2].replace(/<[^>]*>/g,'').trim().length);buttons++;}
 assert.doesNotMatch(html,/undefined|NaN|Lorem ipsum/);
}
fixture.conflicts={clothing:{}};const conflict=render('mix');assert.match(conflict,/Chọn bản Mặc gì/);assert.doesNotMatch(conflict,/Lưu bản phối|Lưu bảng này/);
fixture.conflicts={};fixture.ready=false;assert.match(render('home'),/Đang mở Mặc gì/);assert.doesNotMatch(render('home'),/class="cl-home"/);
console.log(JSON.stringify({screens,buttons,artworks:CLOTHING_LOOKS.length,loaded_and_conflicted_states:true,browser_layout_tested:false}));
