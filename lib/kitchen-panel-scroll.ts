/** Reveal a section without moving the phone shell or the page behind a dialog. */
export function revealKitchenSection(section:HTMLElement|null){
 const scroller=section?.closest<HTMLElement>('.life-editor-scroll-body');
 if(!section||!scroller)return;
 const bounds=scroller.getBoundingClientRect(),scale=bounds.height/scroller.clientHeight||1;
 scroller.scrollTo({top:scroller.scrollTop+(section.getBoundingClientRect().top-bounds.top)/scale-16,behavior:'auto'});
}
