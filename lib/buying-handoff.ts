import {BUYING_DISHES} from '../content/today-buying.ts';
import {foldText} from './everyday-math.mjs';
import type {ShopItem} from './everyday';

export type BuyingLaunch={dishId:string;owner:string;nonce:number};
/** A local editor draft. This function never writes, marks bought or creates a task. */
export function buyingShoppingDraft(launch:BuyingLaunch|null|undefined,owner:string,items:readonly ShopItem[],newId:()=>string):ShopItem|null{
 if(!launch||launch.owner!==owner||!Number.isInteger(launch.nonce)||launch.nonce<1)return null;
 const dish=BUYING_DISHES.find(row=>row.id===launch.dishId);if(!dish)return null;
 const existing=items.find(item=>!item.deletedAt&&!item.bought&&foldText(item.title.trim())===foldText(dish.title));
 if(existing)return {...existing};
 return {id:newId(),title:dish.title,quantity:1,unit:'phần',price:'',need:'now',bought:false,source:'Gợi ý món · Hôm nay'};
}
