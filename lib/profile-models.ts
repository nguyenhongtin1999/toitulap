/** Decorative miniatures are separate from the guided models in the source pages. */
export type ProfileModelId='fridge'|'washer'|'kitchen'|'wardrobe'|'suitcase';
export type ProfileModelCategory='all'|'food'|'care'|'travel';
export type ProfileModelDestination={app:'meal'|'laundry'|'clothing'|'pack';model:ProfileModelId};
export const PROFILE_MODEL_CATEGORIES:{id:ProfileModelCategory;name:string}[]=[
  {id:'all',name:'Tất cả'},{id:'food',name:'Ăn uống'},{id:'care',name:'Chăm đồ'},{id:'travel',name:'Di chuyển'},
];
export const PROFILE_MODELS:{id:ProfileModelId;name:string;description:string;category:Exclude<ProfileModelCategory,'all'>;tone:string}[]=[
  {id:'fridge',name:'Tủ lạnh mini',description:'Một góc xanh mát.',category:'food',tone:'sky'},
  {id:'washer',name:'Máy giặt',description:'Chút mint cho góc nhà.',category:'care',tone:'lilac'},
  {id:'kitchen',name:'Bếp nhỏ',description:'Căn bếp của những ngày vui.',category:'food',tone:'sage'},
  {id:'wardrobe',name:'Tủ quần áo',description:'Gu riêng trong chiếc tủ nhỏ.',category:'care',tone:'peach'},
  {id:'suitcase',name:'Vali kéo',description:'Một góc dành cho những chuyến đi.',category:'travel',tone:'sand'},
];
export const PROFILE_MODEL_GUIDE_APP:Record<ProfileModelId,ProfileModelDestination['app']>={fridge:'meal',kitchen:'meal',washer:'laundry',wardrobe:'clothing',suitcase:'pack'};
