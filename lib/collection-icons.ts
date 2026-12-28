import {HOME_APP_NAME} from './app-names.mjs';
import {Bird,BusFront,CalendarDays,Compass,CookingPot,FileText,Heart,HeartPulse,House,ListTodo,Luggage,MessageCircle,PawPrint,ShieldAlert,Shirt,ShoppingBag,Smile,Sparkles,Sun,Timer,UserRound,WalletCards,type LucideIcon} from 'lucide-react';

// Match the glyphs of the app's page buttons; persisted IDs stay stable.
export const COLLECTION_ICON_OPTIONS:Record<string,{label:string;Icon:LucideIcon}>={
  house:{label:HOME_APP_NAME,Icon:House},cooking:{label:'Ăn uống',Icon:CookingPot},bag:{label:'Mua sắm',Icon:ShoppingBag},trip:{label:'Chuyến đi',Icon:Luggage},heart:{label:'Trái tim',Icon:Heart},sparkles:{label:'Điều mới',Icon:Sparkles},
  today:{label:'Hôm nay',Icon:Sun},tasks:{label:'Việc',Icon:ListTodo},coach:{label:'Trợ lý',Icon:Bird},explore:{label:'Khám phá',Icon:Compass},profile:{label:'Tôi',Icon:UserRound},incident:{label:'Sự Cố',Icon:ShieldAlert},money:{label:'Ví tự lập',Icon:WalletCards},clothing:{label:'Mặc gì',Icon:Shirt},transport:{label:'Đi lại',Icon:BusFront},mood:{label:'Tâm trạng',Icon:Smile},health:{label:'Sức khoẻ',Icon:HeartPulse},message:{label:'Soạn lời',Icon:MessageCircle},documents:{label:'Giấy tờ',Icon:FileText},focus:{label:'Đồng hồ',Icon:Timer},calendar:{label:'Lịch nhỏ',Icon:CalendarDays},pets:{label:'Thú cưng',Icon:PawPrint},
};
