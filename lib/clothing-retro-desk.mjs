import {CLOTHING_MATERIAL_FINISHES} from './clothing-color-desk.mjs';
import {clothingVolumeCursor} from './clothing-volumes.mjs';
import {validTaskDate} from './task-records.mjs';

export const CLOTHING_RETRO_FINISHES=[...CLOTHING_MATERIAL_FINISHES,
 {id:'butter',label:'Vàng bơ',shell:'#ffe194',edge:'#b88f40',liner:'#f7c9df'},
 {id:'cobalt',label:'Cobalt',shell:'#acc1ff',edge:'#4a63ae',liner:'#e9efc4'}
];
export const clothingRetroFinish=id=>CLOTHING_RETRO_FINISHES.find(finish=>finish.id===id)||CLOTHING_RETRO_FINISHES[0];
export const CLOTHING_TAPE_NOTES={
 'Tất cả':'Giữ một món quen. Thử đổi một chi tiết để tìm gu của mình.',
 'Tối giản':'Chọn ít màu nền, thêm một điểm nhấn nhỏ ở giày hoặc túi.',
 'Thanh lịch':'Một món có phom gọn giúp bộ đồ rõ nét, vẫn dễ mặc cả ngày.',
 'Denim':'Thử denim cùng màu sáng hoặc một sắc trầm để đổi cảm giác.',
 'Sporty':'Ưu tiên độ thoải mái và các lớp dễ thêm, dễ cởi khi di chuyển.',
 'Preppy':'Áo có cổ, phần dưới gọn và một chi tiết màu tạo nét vui.',
 'Mềm mại':'Màu nhẹ và đường nét mềm có thể đi cùng một món tương phản.',
 'Utility':'Giữ món tiện dùng, chọn một điểm nhấn để bộ đồ có nét riêng.'
};

/** Counts respect search, occasion and pins; changing style never resets those filters.
 * @param {import('../content/clothing-catalog').ClothingLook[]} looks
 * @param {import('../content/clothing-catalog').ClothingLook[]} visible
 * @param {string} selected
 * @param {number} step
 */
export function clothingCassetteChannel(looks,visible,selected,step=0){
 const pool=looks.filter(look=>visible.some(item=>item.id===look.id));
 const channels=['Tất cả',...new Set(looks.map(look=>look.style))].map(style=>({id:style,count:style==='Tất cả'?pool.length:pool.filter(look=>look.style===style).length}));
 const available=channels.filter(channel=>channel.count>0),current=channels.find(channel=>channel.id===selected)||channels[0];
 const cursor=step&&available.length?clothingVolumeCursor(available,current.id,available.some(channel=>channel.id===current.id)?step:0):null;
 const picked=cursor?channels.find(channel=>channel.id===cursor.id)||current:current;
 return {channels,current:picked,canStep:available.length>1,preview:pool.find(look=>picked.id==='Tất cả'||look.style===picked.id)||null};
}

export const CLOTHING_CASSETTE_GEOMETRY=Object.freeze({width:272,height:178,depth:12,reelRadius:23,reelDepth:5,reelSegments:20,reelZ:10});
export function clothingCassetteReelMesh(){
 const {reelRadius:radius,reelDepth:depth,reelSegments:segments}=CLOTHING_CASSETTE_GEOMETRY;
 return {radius,depth,half:depth/2,apothem:radius*Math.cos(Math.PI/segments),edgeWidth:2*radius*Math.sin(Math.PI/segments)+.15,edges:Array.from({length:segments},(_,index)=>({angle:index*360/segments}))};
}

/** Calendar dates come only from explicit saved plans, never the device clock.
 * @param {import('./clothing-types').ClothingBoard[]} boards
 */
export function clothingCalendarGroups(boards){
 const days=[...new Set(boards.filter(board=>validTaskDate(board.day)).map(board=>board.day))].sort();
 return days.map(day=>{const [year,month,date]=day.split('-'),weekday=new Date(day+'T00:00:00Z').getUTCDay();return {id:day,year,month,date,weekday:['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'][weekday],boards:boards.filter(board=>board.day===day)};});
}

/** Positive number-block rotations expose the top without swinging through the wood cradle. */
export const CLOTHING_DATE_BLOCK_GEOMETRY=Object.freeze({width:69,height:80,depth:38,baseTop:123,baseWidth:226,baseLength:96,baseDepth:14,baseTilt:90,blockTop:84,blockZ:8,settleAngle:18});
