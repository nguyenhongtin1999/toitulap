/** Read-only cursor: IDs survive sorting and never point at a different saved record. */
export function clothingVolumeCursor(items,id,delta=0){
 if(!items.length)return {id:'',index:-1,count:0};
 const found=items.findIndex(item=>item.id===id),start=found<0?0:found,step=Number.isFinite(delta)?Math.sign(delta):0;
 const index=(start+step+items.length)%items.length;
 return {id:items[index].id,index,count:items.length};
}

export function clothingVolumeDate(day){return day?day.split('-').reverse().join('/'):'Chưa chọn ngày';}
