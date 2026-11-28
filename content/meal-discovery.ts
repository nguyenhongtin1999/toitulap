/** Editorial entry points. Cooking steps, prices and portions stay in the recipe catalogue. */
export const MEAL_STARTER_PICKS = [
 {recipeId:'com-trung',cue:'Món tủ đầu tiên',note:'Tập một món xào quen, rồi ghép cùng cơm và rau.',sticker:'VÀO BẾP THÔI!',tone:'peach',image:'/meal-discovery/rice-egg-v1.webp',alt:'Ảnh minh hoạ cơm, trứng chín sốt cà chua và rau chín'},
 {recipeId:'dauhu',cue:'Đổi vị một chút',note:'Làm sốt cà chua, thêm đậu hũ — có ngay ý tưởng cho bữa cơm.',sticker:'ĐỔI MOOD',tone:'mint',image:'/meal-discovery/tofu-tomato-v1.webp',alt:'Ảnh minh hoạ đậu hũ sốt cà chua cùng cơm và rau chín'},
 {recipeId:'yenmach-sua-chua',cue:'Một tô sáng gọn',note:'Trộn sữa chua, chuối và yến mạch loại dùng trực tiếp.',sticker:'BẾP NGHỈ PHÉP',tone:'lilac',image:'/meal-discovery/yogurt-banana-v1.webp',alt:'Ảnh minh hoạ tô sữa chua với yến mạch và chuối'},
] as const;

/** Keep collection IDs stable for links from Hôm nay, widgets and the assistant. */
export const MEAL_COLLECTION_ART = {
 morning:{tone:'peach',sticker:'SÁNG VẪN CHILL',label:'KHỞI ĐỘNG NGÀY MỚI',art:'photo'},
 budget:{tone:'yellow',sticker:'≤25K / NGƯỜI',label:'CHI VỪA VÍ, ĂN VỪA Ý',art:'photo'},
 onepot:{tone:'mint',sticker:'TEAM ÍT RỬA CHÉN',label:'NẤU GỌN, DỌN CŨNG GỌN',art:'cutout'},
 noheat:{tone:'lilac',sticker:'BẾP NGHỈ PHÉP',label:'KHÔNG CẦN BẬT BẾP',art:'cutout'},
 plant:{tone:'pink',sticker:'ĐẬU & RAU LÊN SÓNG',label:'THỬ MỘT VỊ KHÁC',art:'photo'},
} as const;
