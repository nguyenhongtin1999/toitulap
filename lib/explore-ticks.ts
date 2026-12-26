// Khám phá · Dấu đã đánh trong các danh sách (đi xem phòng, 12 món để sẵn…). Chỉ nằm trên máy này, không gửi lên máy chủ.
const KEY='ttl-explore-ticks';
type Saved={day?:string;items:string[]};
const load=():Record<string,Saved>=>{try{const value=JSON.parse(localStorage.getItem(KEY)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}};
/** `day`: ngày hoặc năm của danh sách; sang ngày mới, năm mới thì dấu cũ không còn tính. */
export function readTicks(name:string,day=''):readonly string[]{
 const saved=load()[name];
 return saved&&Array.isArray(saved.items)&&(saved.day||'')===day?saved.items.filter(item=>typeof item==='string'):[];
}
export function writeTicks(name:string,items:readonly string[],day=''){
 try{const all=load();if(items.length)all[name]={...(day?{day}:{}),items:[...items]};else delete all[name];localStorage.setItem(KEY,JSON.stringify(all));}catch{/* Máy hết chỗ hoặc chặn lưu: dấu chỉ còn tới khi đóng bảng. */}
}
