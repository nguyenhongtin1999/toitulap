export const CLOTHING_WALLET_GEOMETRY={slotTop:22,slotHeight:276,cardTop:10,cardHeight:176,mouth:184,bottom:305,flapTop:117,flapHeight:99,snapSize:12,snapInset:13};

/** The lid lifts toward the viewer; its underside always clears the 18 px rim. */
export const CLOTHING_READY_CASE_GEOMETRY={width:238,height:174,hingeY:126,hingeZ:22,depth:18,lidThickness:6,openAngle:112};

/** Cards stay inside their compartment; selected paper overlaps the pocket mouth. */
export function clothingWalletCardPose(index,selected,open){
 const safe=value=>Number.isFinite(value)?Math.max(0,Math.min(5,Math.trunc(value))):0;
 const relative=(safe(index)-safe(selected)+6)%6,offset=relative>3?relative-6:relative,active=offset===0;
 return {x:open?offset*6:offset,y:open?(active?0:32+Math.abs(offset)*3):96+Math.abs(offset)*2,roll:open?offset*1.5:offset*.5,z:active?8:4-Math.abs(offset),order:active?20:10-Math.abs(offset)};
}

/** Unknown or old check labels cannot make this preparation list complete. */
export function clothingNextPreparation(items,checked){
 const index=items.findIndex(item=>!checked.includes(item));
 return index<0?null:{index,item:items[index]};
}
