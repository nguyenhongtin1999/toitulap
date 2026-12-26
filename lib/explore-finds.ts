// Khám phá · Hình dạng của một món trong túi: mỗi món là vài khối ghép lại (tính thử, lật thẻ, danh sách, tin nhắn mẫu…).
// Nội dung ở content/explore-finds.ts, phần vẽ ở components/explore-finds.tsx.
import type {CalcId} from './explore-calcs.ts';
import type {CombineId} from './explore-combines.ts';

export type FlipCard={say:string;/** Số thứ tự của câu trả lời đúng trong `answers`. */right:number;why:string;/** Người gửi, khi thẻ là một tin nhắn. */from?:string};
export type FindChoice={name:string;head:string;text?:string;steps?:readonly string[]};
export type FindBlock=
 |{type:'calc';calc:CalcId}
 |{type:'combine';combine:CombineId}
 |{type:'flip';answers:readonly string[];cards:readonly FlipCard[]}
 |{type:'tick';title:string;groups:readonly {name?:string;items:readonly string[]}[];/** Tự xoá dấu khi sang ngày mới. */daily?:boolean;/** Tự xoá dấu khi sang năm mới. */yearly?:boolean;/** Có nút chép cả danh sách, mở đầu bằng dòng này. */copy?:string;/** Lời hiện theo số việc đã đánh dấu: chưa có, có một ít, đủ cả. */says?:readonly [string,string,string]}
 |{type:'timer';steps:readonly {name:string;text:string;seconds:number}[];done:string}
 |{type:'breath';rounds:number;done:string}
 |{type:'count';steps:readonly {name:string;hint:string}[];done:string}
 |{type:'pairs';title?:string;heads:readonly [string,string];rows:readonly (readonly [string,string])[];/** Cột trái là điều nên tránh, cột phải là điều nên làm. */versus?:boolean}
 |{type:'danger';rows:readonly {a:string;b:string;out:string;text:string}[]}
 |{type:'messages';title?:string;tones:readonly string[];cases:readonly {name:string;texts:readonly string[]}[]}
 |{type:'choose';ask:string;options:readonly FindChoice[]}
 |{type:'tally';sides:readonly [string,string];asks:readonly {ask:string;/** Câu trả lời nghiêng về bên thứ nhất, rồi bên thứ hai. */answers:readonly [string,string]}[];ends:readonly [string,string]}
 |{type:'bars';title:string;rows:readonly {name:string;show:string;part:number}[]}
 |{type:'facts';title?:string;rows:readonly {big:string;name:string;text?:string;tel?:string}[]}
 |{type:'asks';title:string;copy:string;rows:readonly (readonly [string,string])[]}
 |{type:'list';title:string;items:readonly string[]}
 |{type:'text';title?:string;text:string};
export type FindCover=
 |{kind:'big';big:string;say:string}
 /** Con số lớn lấy từ chính phép tính của món đó, với các số cho sẵn. */
 |{kind:'sum';say:string}
 |{kind:'quote';say:string;chips:readonly string[]}
 |{kind:'rows';rows:readonly string[];done:number}
 |{kind:'chat';lines:readonly [string,string]}
 |{kind:'pills';pills:readonly string[]}
 |{kind:'swap';from:string;to:string}
 |{kind:'nums';nums:readonly string[]};
export type FindLook='strong'|'page'|'paper'|'ink';
export type Find={/** Hình thay cho ảnh trong danh mục, khi ảnh đó là ảnh chụp. */art?:string;cover:FindCover;look:FindLook;/** Thẻ nằm hết bề ngang. */wide?:boolean;blocks:readonly FindBlock[];sources?:readonly (readonly [string,string])[];/** Bài liên quan trong Thư viện. */read?:string};

/** Cách gọi một món theo khối đầu tiên của nó: nhãn trên thẻ, tên khi xé trúng, động từ trên nút. */
const FORMS:Record<FindBlock['type'],{use:string;found:string;now:string}>={
 calc:{use:'Tính thử',found:'một phép tính nhỏ',now:'Tính ngay'},
 combine:{use:'Ghép thử',found:'một bộ ghép',now:'Ghép ngay'},
 flip:{use:'Lật thẻ',found:'một bộ thẻ lật',now:'Lật ngay'},
 tick:{use:'Đánh dấu',found:'một danh sách',now:'Xem ngay'},
 timer:{use:'Làm theo giờ',found:'một bài làm theo giờ',now:'Làm ngay'},
 breath:{use:'Thở theo',found:'một phút để thở',now:'Thở ngay'},
 count:{use:'Đếm theo',found:'một bài đếm',now:'Đếm ngay'},
 pairs:{use:'So từng cặp',found:'một bảng đối chiếu',now:'Xem ngay'},
 danger:{use:'Phải biết',found:'một điều phải biết',now:'Xem ngay'},
 messages:{use:'Tin mẫu',found:'một bộ tin nhắn mẫu',now:'Chép ngay'},
 choose:{use:'Chọn thử',found:'một câu hỏi nhỏ',now:'Chọn ngay'},
 tally:{use:'Trả lời thử',found:'năm câu hỏi nhanh',now:'Trả lời ngay'},
 bars:{use:'Đọc nhanh',found:'một bài đọc',now:'Đọc ngay'},
 facts:{use:'Tra nhanh',found:'một thẻ tra nhanh',now:'Tra ngay'},
 asks:{use:'Câu hỏi mẫu',found:'một bộ câu hỏi',now:'Xem ngay'},
 list:{use:'Đọc nhanh',found:'một bài đọc',now:'Đọc ngay'},
 text:{use:'Đọc nhanh',found:'một bài đọc',now:'Đọc ngay'},
};
/** Hai chữ cuối của tên đi cùng nhau, để không có dòng nào chỉ còn một chữ. */
export const tidy=(title:string)=>{const words=title.split(' ');return words.length>3?words.slice(0,-1).join(' ')+'\u00a0'+words.at(-1):title;};
export const formOf=(find:Find|undefined)=>FORMS[find?.blocks[0]?.type||'text'];
