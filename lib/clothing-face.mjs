// Nhịp của gương mặt người mẫu: chớp mắt thật nhanh, lúc thưa lúc dày; vừa đổi một lựa chọn thì liếc sang rồi nhìn thẳng lại.
// Tệp này chỉ giữ nhịp, không biết gì về hình: mỗi bước gọi `show` với tên khung, tên rỗng là nét mặt thường.

/** Một lần chớp: hé, khép, hé; chưa tới một phần tư giây. */
export const BLINK=[['half',67],['shut',100],['half',67]];
/** Một lần liếc: đảo mắt sang, dừng hơn một giây, đảo về. */
export const GLANCE=[['aside-1',67],['aside-2',67],['aside',1200],['aside-2',67],['aside-1',67]];
/** Chờ bao lâu tới lần chớp sau: từ bốn tới bảy giây, không đều. */
export const restFor=random=>4000+Math.round(random*3000);

/**
 * @param {(frame:string)=>void} show
 * @param {{calm?:()=>boolean,random?:()=>number,later?:(run:()=>void,ms:number)=>any,drop?:(timer:any)=>void}} options `calm`: lúc này nên đứng yên (giảm chuyển động, trang đang ẩn, người mẫu nằm ngoài màn hình)
 */
export function faceLife(show,{calm=()=>false,random=Math.random,later=(run,ms)=>setTimeout(run,ms),drop=timer=>clearTimeout(timer)}={}){
 let timer=null,live=true;
 const wait=(run,ms)=>{drop(timer);timer=later(run,ms);};
 const rest=ms=>wait(()=>{if(calm())rest(restFor(random()));else play(BLINK,0);},ms);
 const play=(steps,at)=>{if(!live)return;if(at===steps.length){show('');rest(restFor(random()));return;}show(steps[at][0]);wait(()=>play(steps,at+1),steps[at][1]);};
 // Lần chớp đầu tới sớm hơn một chút để thấy người mẫu có hồn ngay.
 rest(1600+Math.round(random()*1400));
 return {glance(){if(live&&!calm())play(GLANCE,0);},end(){live=false;drop(timer);show('');}};
}
