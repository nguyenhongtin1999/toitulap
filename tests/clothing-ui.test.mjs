import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import postcss from 'postcss';
test('all clothing screens render loaded, empty and conflicted data in both themes',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-ui-test-',runtime));
 try{
  const outfile=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-ui-smoke.tsx',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',alias:{'next/image':new URL('../node_modules/vinext/dist/shims/image.js',import.meta.url).pathname},jsx:'automatic',logLevel:'warning',plugins:[{name:'clothing-loaded-state',setup(builder){builder.onResolve({filter:/^\.\/(life-workspace|account-provider)$/},()=>({path:new URL('./clothing-ui-fixture.tsx',import.meta.url).pathname}));}}]});
  const result=await promisify(execFile)(process.execPath,[outfile],{cwd:new URL('../',import.meta.url),maxBuffer:2*1024*1024});console.log(result.stdout.trim());
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('clothing styles are scoped, readable at narrow widths and retain touch and motion accommodations',async()=>{
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8');const sheet=postcss.parse(css);let declarations=0;sheet.walkDecls(()=>declarations++);assert.ok(declarations>500);
 for(const key of ['.clothing-moodboard','.clothing-cover-preview-strip','.clothing-home-intro','.clothing-context-disclosure','.clothing-collection-rail','.clothing-remix-card','.clothing-board-album','.clothing-plan-form','.clothing-occasion-tiles','.clothing-condition-line','.clothing-slot-strip','.clothing-pick-grid','.clothing-resume','.clothing-palette-lab','.clothing-palette-selector','.clothing-palette-spectrum','.clothing-care-queue','.clothing-day-pass','.clothing-departure-outfit','.clothing-self-check','.clothing-look-detail','.clothing-guide-cover','.clothing-rewear-story','.clothing-item-form','.clothing-outfit-canvas','.clothing-wardrobe-grid','.clothing-dock'])assert.ok(css.includes(key),key);
 assert.match(css,/@container clothing \(width < 325px\)/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/focus-visible/);assert.match(css,/clothing-pin \{[^}]*width:44px;height:44px/);assert.match(css,/padding-bottom:148px/);
 const contrast=(fg,bg)=>{const luminance=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};const a=luminance(fg),b=luminance(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
 for(const [ink,background] of [['#202227','#ffd51e'],['#202227','#ffe272'],['#5f6064','#efeee9'],['#111318','#eee8fa'],['#111318','#fcf1ce'],['#f4f6ff','#343040'],['#f4f6ff','#2b3b34'],['#f4f6ff','#3d3829'],['#667245','#f2f4e8'],['#d7e4aa','#303628'],['#202227','#ddd1fc'],['#202227','#dbe6ad'],['#ffffff','#345bdd'],['#202227','#f6d4ce'],['#ffffff','#202227'],['#202227','#d3ed6d'],['#202227','#f0dbef'],['#4b4633','#ffd51e']])assert.ok(contrast(ink,background)>=4.5,ink+' on '+background);
 for(const background of ['#f7b5d6','#bde8df','#bedcff'])assert.ok(contrast('#202227',background)>=4.5,'New sticker text on '+background);
 assert.doesNotMatch(css,/clothing-home-v189|clothing-home-v190|clothing-home-hero|clothing-feature-look|clothing-wardrobe-invite|clothing-editorial-copy|clothing-brandline/);
 assert.match(css,/clothing-outfit-canvas\.is-reference/);assert.match(css,/clothing-upload-area>label:focus-within/);
 const component=await readFile(new URL('../components/clothing-workspace.tsx',import.meta.url),'utf8');assert.match(component,/activeOwner\.current===owner/);assert.match(component,/focus\(\{preventScroll:true\}\)/);assert.doesNotMatch(component,/panel==='look'|panel==='guide'/);assert.match(component,/undoMix\.owner!==owner/);assert.match(component,/setScheduleBoard\(null\)/);assert.match(component,/setClothingBoardDay\(os\.boards/);
 assert.match(css,/clothing-solid-card \{[^}]*transform-style:preserve-3d/);assert.match(css,/clothing-solid-face\.back \{[^}]*rotateY\(180deg\) translateZ/);assert.match(css,/clothing-binder-cover \{[^}]*transform-origin:0 50%/);assert.match(css,/clothing-hanging-surface>\.clothing-physical-body \{[^}]*transform-origin:50% -42px/);assert.match(css,/can-drag>\.clothing-physical-body \{touch-action:pan-y/);
 assert.match(component,/element\.dataset\.pieceId===piece\.id/);assert.match(component,/ClothingWardrobeHanger key=\{owner\}/);assert.match(component,/ClothingAlbumBinder key=\{owner\}/);assert.match(component,/setSavedLayout\('book'\)/);
 assert.match(css,/clothing-wallet-flap \{[^}]*transform-origin:50% 0/);assert.match(css,/clothing-ready-case-lid \{[^}]*transform-origin:50% 0/);assert.match(css,/clothing-ready-case-edge\.case-edge-left \{[^}]*translateZ\(var\(--case-half-depth\)\) rotateY\(-90deg\)/);assert.match(css,/clothing-wallet-choices>button \{[^}]*min-height:46px/);
 assert.match(css,/clothing-wallet-scene \{[^}]*transform-style:flat/);assert.match(css,/clothing-wallet-card-slot \{[^}]*z-index:2[^}]*overflow:hidden/);assert.match(css,/clothing-wallet-pocket \{[^}]*z-index:3/);assert.match(css,/clothing-wallet-scene\.is-open \.clothing-wallet-flap \{z-index:1/);assert.match(css,/clothing-wallet-flap \{[^}]*z-index:4/);
 assert.match(component,/ClothingContextWallet key=\{owner\}/);assert.match(component,/ClothingReadyCase key=\{owner\}/);
 const departure=await readFile(new URL('../components/clothing-departure.tsx',import.meta.url),'utf8');assert.match(departure,/input\.focus\(\{preventScroll:true\}\)/);assert.match(departure,/prefers-reduced-motion: reduce/);assert.doesNotMatch(departure,/setInterval|setTimeout|localStorage|sessionStorage|fetch\(/);
});
test('sticker decoration cannot intercept actions and finite motion honors both user and system preferences',async()=>{
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'),sheet=postcss.parse(css),rules=[];sheet.walkRules(rule=>rules.push(rule));
 const property=(rule,name)=>rule.nodes?.find(node=>node.type==='decl'&&node.prop===name);
 const sticker=rules.find(rule=>rule.selector==='.clothing-sticker');assert.equal(property(sticker,'pointer-events')?.value,'none');assert.equal(property(sticker,'user-select')?.value,'none');
 assert.equal(property(rules.find(rule=>rule.selector==='.clothing-pin-sparkles'),'pointer-events')?.value,'none');
 const names=[];sheet.walkAtRules('keyframes',rule=>names.push(rule.params));for(const name of ['clothing-sticker-arrive','clothing-photo-reveal','clothing-surface-reveal','clothing-pin-press','clothing-pin-burst','clothing-ticket-select','clothing-item-select','clothing-check-select'])assert.ok(names.includes(name));
 sheet.walkDecls('animation',decl=>{assert.doesNotMatch(decl.value,/infinite/);const duration=decl.value.match(/(?:^|\s)(\d*\.?\d+)s(?:\s|$)/);if(duration)assert.ok(Number(duration[1])<=.5,decl.value);});
 const stopped=rules.find(rule=>rule.selector==='.clothing-still *,.clothing-still *::before,.clothing-still *::after');for(const name of ['animation','transition']){assert.equal(property(stopped,name)?.value,'none');assert.equal(property(stopped,name)?.important,true);}
 let systemStops=false;sheet.walkAtRules('media',media=>{if(media.params==='(prefers-reduced-motion:reduce)')media.walkRules(rule=>{if(rule.selector==='.clothing-os *,.clothing-os *::before,.clothing-os *::after')systemStops=property(rule,'animation')?.value==='none'&&property(rule,'transition')?.value==='none';});});assert.ok(systemStops);
 assert.match(css,/hover:hover\) and \(prefers-reduced-motion:no-preference/);assert.match(css,/clothing-os:not\(\.clothing-still\)/);
 const component=await readFile(new URL('../components/clothing-workspace.tsx',import.meta.url),'utf8');assert.match(component,/onStickerPick=\{setStickerId\}/);assert.match(component,/setStickerId\('gu-rieng'\)/);assert.match(component,/onMotionToggle=\{\(\)=>patch\(\{still:!os\.still\}\)\}/);
 const presentation=await readFile(new URL('../components/clothing-stickers.tsx',import.meta.url),'utf8');assert.doesNotMatch(presentation,/setInterval|setTimeout|fetch\(|localStorage|sessionStorage|foreignObject/);
 for(const selector of ['.clothing-style-rail','.clothing-style-ticket','.clothing-remix-art','.clothing-remix-piece-name','.clothing-remix-state'])assert.ok(css.includes(selector));assert.match(css,/clothing-style-ticket \{[^}]*min-height:79px/);assert.match(css,/clothing-remix-actions>button \{[^}]*min-width:0/);assert.doesNotMatch(css,/clothing-mood-chips/);
 for(const selector of ['.clothing-closet-passport','.clothing-wardrobe-tag-card','.clothing-illustrated-empty','.clothing-date-rail','.clothing-date-ticket','.clothing-saved-passport','.clothing-guide-feature','.clothing-guide-tiles'])assert.ok(css.includes(selector));assert.match(css,/clothing-wardrobe-tag-card select \{[^}]*font-size:1rem;min-height:44px/);assert.match(component,/!guideQuery\.trim\(\)&&guideCategory==='Tất cả'/);assert.match(component,/focusWardrobeState/);
});
test('wallet clasps are centered and only the soft flap loses stray rectangular edge planes',async()=>{
 const css=await readFile(new URL('../app/clothing-os.css',import.meta.url),'utf8'),rules=[];postcss.parse(css).walkRules(rule=>rules.push(rule));
 const value=(selector,name)=>rules.find(rule=>rule.selector===selector)?.nodes.find(node=>node.type==='decl'&&node.prop===name)?.value;
 assert.equal(value('.clothing-wallet-snap','left'),'50%');assert.equal(value('.clothing-wallet-snap','right'),'auto');assert.equal(value('.clothing-wallet-snap','transform'),'translateX(-50%)');
 assert.equal(value('.clothing-wallet-snap','width'),'var(--wallet-snap-size)');assert.equal(value('.clothing-wallet-snap','height'),'var(--wallet-snap-size)');assert.equal(value('.clothing-wallet-flap .clothing-wallet-snap','bottom'),'var(--wallet-flap-snap-inset)');
 assert.equal(value('.clothing-wallet-flap .clothing-solid-edge','display'),'none');assert.equal(value('.clothing-solid-edge','display'),'block','Paper, pocket, album and metal case keep their volume edges');
 assert.ok(!rules.some(rule=>rule.selector==='.clothing-wallet-pocket .clothing-wallet-snap'),'No right-aligned override remains');
});
