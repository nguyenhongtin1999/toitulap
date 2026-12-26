// Khám phá · Phép tính nhỏ cho video và podcast: giờ của từng đoạn, nhóm theo số phút, và cách xếp thẻ cho kín hàng.
import type {Moment} from '../content/explore-media.ts';

/** “2:12” hay “1:02:12” ra số giây. */
export const secondsOf=(at:string)=>at.split(':').reduce((sum,part)=>sum*60+Number(part),0);
/** Giờ đọc thành lời cho trình đọc màn hình: “2 phút 12 giây”. */
export const spokenTime=(at:string)=>{const total=secondsOf(at),minutes=Math.floor(total/60),rest=total%60;return [minutes&&minutes+' phút',rest&&rest+' giây'].filter(Boolean).join(' ')||'đầu video';};
/** “10 phút”, con số không rời chữ đi kèm khi xuống dòng. */
export const lasting=(minutes:number)=>minutes+'\u00a0phút';
/** Đoạn đang phát ở giây `now`; -1 khi chưa tới đoạn đầu tiên. */
export const momentAt=(moments:readonly Moment[],now:number)=>moments.reduce((found,[at],index)=>now+.5>=secondsOf(at)?index:found,-1);

export type MediaSpan={name:string;/** Số phút dài nhất của nhóm. */upTo:number;note:string};
/** Chọn video theo số phút đang rảnh, chọn podcast theo việc đang làm tay. Nhóm nào cũng có món (tests/explore-media.test.mjs). */
export const MEDIA_SPANS:Record<'watch'|'listen',{ask:string;/** Câu dưới các nút khi chưa lọc. */all:string;unit:string;spans:readonly MediaSpan[]}>={
 watch:{ask:'Bạn rảnh mấy phút?',all:'Video dài có sẵn mục lục, bấm là nhảy tới đoạn cần.',unit:'video',spans:[{name:'10 phút',upTo:10,note:'xem một lèo là hết'},{name:'20 phút',upTo:20,note:'từ 11 tới 20 phút'},{name:'Dài hơn',upTo:Infinity,note:'trên 20 phút, nên nhảy tới đoạn cần'}]},
 listen:{ask:'Nghe trong lúc làm gì?',all:'Chọn việc đang làm để có tập vừa đủ dài.',unit:'tập',spans:[{name:'Rửa chén',upTo:15,note:'dài tới 15 phút'},{name:'Đi bộ',upTo:25,note:'từ 16 tới 25 phút'},{name:'Dọn nhà',upTo:Infinity,note:'trên 25 phút'}]},
};
export const spanOf=(kind:'watch'|'listen',minutes:number)=>MEDIA_SPANS[kind].spans.findIndex(span=>minutes<=span.upTo);
/** Thẻ nào nằm hết bề ngang, để số thẻ nửa hàng còn lại luôn chẵn và không hàng nào hụt một ô. */
export const isWide=(index:number,count:number)=>count%2===1?index===0:count>=6&&(index===0||index===5);
