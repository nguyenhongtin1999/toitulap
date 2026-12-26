'use client';
// Nút Chia sẻ ở một bài Cẩm nang. Cẩm nang nằm trong gói chính của app, còn phần vẽ thẻ chỉ tải khi bấm.
import {useState} from 'react';
import {Share2} from 'lucide-react';
import {useLazyModule} from './lazy-section';
import {guideSticker} from './guide-note';
import {GUIDES,type Guide} from '../content/guides';
import {moduleLoader} from '../lib/module-loader';

const shareLoader=moduleLoader(()=>Promise.all([import('./explore-share'),import('../lib/explore-share')]).then(([{ShareSheet},{guideShare}])=>({ShareSheet,guideShare})));
/** Bài do người quản trị tự thêm chưa có trang riêng để gửi, nên không có nút này. */
export function GuideShareButton({guide}:{guide:Guide&{editorialImage?:string}}){
 const [open,setOpen]=useState(false),{module:share,retry}=useLazyModule(shareLoader,open,false);
 if(!GUIDES.some(item=>item.id===guide.id))return null;
 return <><button type="button" className="life-icon gd-save" aria-label="Chia sẻ hướng dẫn" onClick={()=>{setOpen(true);if(open&&!share)retry();}}><Share2 size={18} aria-hidden="true"/></button>{open&&share&&<share.ShareSheet spec={share.guideShare(guide,guide.editorialImage||guideSticker(guide))} onClose={()=>setOpen(false)}/>}</>;
}
