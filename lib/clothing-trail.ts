/**
 * Đường đi trong “Mặc gì”. Trang mở sau nằm đè lên trang trước, nên nút trở về trên thanh tiêu đề
 * chỉ có một việc: gỡ trang trên cùng, trang bên dưới hiện lại đúng chỗ đang đọc.
 * Chỉ nhớ trang nào và đứng ở đâu; đồ, ảnh và bản đang ghi dở vẫn nằm ở bản ghi của chúng.
 */
export type TrailStep={/** Số thứ tự lần mở, cũng là khoá của lớp trang. */n:number;view:string;detail:string|null;/** Đang cuộn tới đâu lúc rời trang. */top:number;/** Ô tìm đang mở trên trang này. */panel:'search'|null};

/** Nhớ nhiều nhất chừng này trang; dài hơn thì bỏ bớt trang cũ ở giữa, trang đầu tiên luôn còn. */
export const TRAIL_LIMIT=24;
/** Chừng này trang gần nhất nằm sẵn bên dưới: quay về là thấy ngay, còn nguyên từng hàng đang kéo và từng lựa chọn. */
export const TRAIL_ALIVE=6;
/** Bốn mục ở thanh dưới. Mỗi mục là một gốc, những trang mở từ đó đi theo mục đó. */
export const TRAIL_TABS=['home','mix','capsule','saved'] as const;

const isTab=(step:TrailStep)=>!step.detail&&(TRAIL_TABS as readonly string[]).includes(step.view);
const trim=<P extends TrailStep>(trail:P[]):P[]=>trail.length>TRAIL_LIMIT?[trail[0],...trail.slice(trail.length-TRAIL_LIMIT+1)]:trail;
const leave=<P extends TrailStep>(trail:readonly P[],left:Partial<P>):P[]=>[...trail.slice(0,-1),{...trail[trail.length-1],...left}];

/** Mở một trang lên trên trang đang xem. `left` là chỗ đang đứng của trang đang xem. */
export const openTrail=<P extends TrailStep>(trail:readonly P[],next:P,left:Partial<P>={}):P[]=>trim([...leave(trail,left),next]);

/** Sửa trang đang xem mà không mở trang mới: đổi dáng, đổi kiểu tóc, đổi nhóm đồ. */
export const amendTrail=<P extends TrailStep>(trail:readonly P[],change:Partial<P>):P[]=>leave(trail,change);

/** Còn trang nào bên dưới để trở về không. */
export const trailDepth=(trail:readonly TrailStep[])=>trail.length-1;

/**
 * Trở về một trang. `change` sửa luôn trang vừa hiện lại, ví dụ mở đúng món vừa thêm.
 * Trang đầu tiên mở thẳng từ nơi khác thì trang con lùi về mục của nó, mục thì lùi về trang chính.
 */
export function backTrail<P extends TrailStep>(trail:readonly P[],home:P,change:Partial<P>={}):P[]{
 if(trail.length>1)return leave(trail.slice(0,-1),change);
 const only=trail[0];
 if(only.detail)return [{...home,view:only.view,...change}];
 return only.view==='home'?[...trail]:[{...home,...change}];
}

/**
 * Bấm một mục ở thanh dưới. Trang chính là gốc nên về thẳng đó, những trang đang mở chồng lên thì đóng lại.
 * Mục khác đã mở thì về đúng chỗ đang xem dở của mục đó, và nút trở về dẫn lại nơi vừa rời đi.
 */
export function dockTrail<P extends TrailStep>(trail:readonly P[],view:string,fresh:P,left:Partial<P>={}):P[]{
 const all=leave(trail,left);
 if(view==='home'){const home=all.find(step=>step.view==='home'&&!step.detail);return [home?{...home,panel:null}:fresh];}
 let at=all.length-1;while(at>=0&&!(all[at].view===view&&!all[at].detail))at--;
 if(at<0)return trim([...all,fresh]);
 let end=at+1;while(end<all.length&&!isTab(all[end]))end++;
 return [...all.slice(0,at),...all.slice(end),{...all[at],panel:null}];
}
