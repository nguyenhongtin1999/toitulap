"use client";
// Gói nhẹ hơn, đợt 2: mỗi ứng dụng có gói riêng, không nằm trong gói chính.
// Mở ứng dụng nào thì tải ngay ứng dụng đó. Các ứng dụng khác được tải sẵn lần lượt lúc máy rảnh, để lần mở đầu
// không phải chờ và vẫn mở được nếu mất mạng sau đó; đang bật Tiết kiệm dữ liệu thì chỉ tải khi mở.
// Khung trang Hôm nay, danh sách sự cố và thẻ SOS vẫn nằm trong gói chính để mở được ngay.
import {createElement,useEffect,useState,type ComponentType,type ReactNode} from "react";
import {moduleLoader} from "../lib/module-loader";
import {LazySectionWaiting,saveDataOn,whenIdle} from "../components/lazy-section";
import {warmExploreDesign} from "../lib/explore-design-live";
import {MINI_APP_DIRECTORY} from "../content/mini-app-directory";

// Thứ tự cũng là thứ tự tải sẵn: ứng dụng hay dùng trước.
const SCREENS={
  tasks:moduleLoader(()=>import("../components/task-hub")),
  // Phần gợi ý của trang Hôm nay: nội dung dài nên tải riêng; khung trang và ba thẻ vẫn nằm trong gói chính.
  today:moduleLoader(()=>import("../components/today-picks")),
  // Trang 2 của Màn hình chính. Cùng một gói với phần Bảng tin trong ứng dụng Khám phá.
  homeExplore:moduleLoader(()=>import("../components/home-explore")),
  checklist:moduleLoader(()=>import("../components/home-checklist")),
  money:moduleLoader(()=>import("../components/wallet-workspace")),
  meal:moduleLoader(()=>import("../components/pantry-workspace")),
  notes:moduleLoader(()=>import("../components/task-board")),
  clothing:moduleLoader(()=>import("../components/clothing-workspace")),
  homecare:moduleLoader(()=>import("../components/house-workspace")),
  health:moduleLoader(()=>import("../components/health-workspace")),
  mood:moduleLoader(()=>import("../components/wellbeing-workspace")),
  laundry:moduleLoader(()=>import("../components/laundry-workspace")),
  documents:moduleLoader(()=>import("../components/papers-workspace")),
  shopping:moduleLoader(()=>import("../components/shopping-workspace")),
  habits:moduleLoader(()=>import("../components/habit-workspace")),
  transport:moduleLoader(()=>import("../components/transport-workspace")),
  moving:moduleLoader(()=>import("../components/moving-workspace")),
  pets:moduleLoader(()=>import("../components/pet-workspace")),
  explore:moduleLoader(()=>import("../components/explore-workspace")),
  pausebuy:moduleLoader(()=>import("../components/pause-buy-workspace")),
  roommate:moduleLoader(()=>import("../components/roommate-workspace")),
  lifeTools:moduleLoader(()=>import("../components/life-tools")),
  mentalMath:moduleLoader(()=>import("../components/mental-math")),
  // Đợt 3: thẻ Hôm nay của bốn ứng dụng này nằm ở *-today.tsx, nên màn ứng dụng tải riêng được.
  progress:moduleLoader(()=>import("../components/progress-workspace")),
  reflect:moduleLoader(()=>import("../components/reflect-workspace")),
  growth:moduleLoader(()=>import("../components/growth-workspace")),
  people:moduleLoader(()=>import("../components/people-workspace")),
};
type Screens=typeof SCREENS;
type ScreenModule<K extends keyof Screens>=Awaited<ReturnType<Screens[K]["load"]>>;

export const APP_SCREEN_PREFETCH_ORDER=Object.keys(SCREENS) as (keyof Screens)[];

const appTitle=(appId:string)=>MINI_APP_DIRECTORY.find(app=>app.id===appId)?.shortTitle||"ứng dụng này";

/** Màn của một ứng dụng: vẽ ngay nếu gói đã về, nếu chưa thì hiện “Đang mở …”, tải, rồi vẽ. Dùng y như màn gốc (cùng props). */
function lazyScreen<K extends keyof Screens,C extends (props:never)=>ReactNode>(key:K,pick:(screen:ScreenModule<K>)=>C,appId:string=key):C{
  const loader=SCREENS[key];
  const ready=()=>{const screen=loader.peek() as ScreenModule<K>|null;return screen?pick(screen):null;};
  function LazyAppScreen(props:Parameters<C>[0]){
    const [Screen,setScreen]=useState<C|null>(ready);
    const [failures,setFailures]=useState(0);
    const [attempt,setAttempt]=useState(0);
    useEffect(()=>{
      if(Screen)return;
      let live=true;
      loader.load().then(screen=>{if(live)setScreen(()=>pick(screen as ScreenModule<K>));},()=>{if(live)setFailures(count=>count+1);});
      return()=>{live=false;};
    },[Screen,attempt]);
    if(!Screen)return <LazySectionWaiting name={appTitle(appId)} failures={failures} onRetry={()=>setAttempt(value=>value+1)}/>;
    return createElement(Screen as unknown as ComponentType<object>,props as object);
  }
  LazyAppScreen.displayName=`LazyAppScreen(${key})`;
  return LazyAppScreen as unknown as C;
}

/** Tải sẵn lần lượt các ứng dụng lúc máy rảnh, mỗi lần một gói. Gọi một lần ở trang chính. */
export function usePrefetchAppScreens(){
  useEffect(()=>{
    if(saveDataOn())return;
    let stopped=false,cancel=()=>{};
    const next=(index:number)=>{
      if(stopped||index>=APP_SCREEN_PREFETCH_ORDER.length)return;
      // Mất mạng thì bỏ qua: lần mở ứng dụng đó sẽ tải lại.
      cancel=whenIdle(()=>{SCREENS[APP_SCREEN_PREFETCH_ORDER[index]].load().catch(()=>undefined).finally(()=>next(index+1));});
    };
    next(0);
    const cancelWarm=whenIdle(()=>{void warmExploreDesign();});
    return()=>{stopped=true;cancel();cancelWarm();};
  },[]);
}

export const TaskHub=lazyScreen("tasks",screen=>screen.TaskHub);
export const TodayPicks=lazyScreen("today",screen=>screen.TodayPicks);
export const HomeExplore=lazyScreen("homeExplore",screen=>screen.HomeExplore,"explore");
export const HomeChecklist=lazyScreen("checklist",screen=>screen.HomeChecklist);
export const WalletWorkspace=lazyScreen("money",screen=>screen.WalletWorkspace);
export const PantryWorkspace=lazyScreen("meal",screen=>screen.PantryWorkspace);
export const TaskBoard=lazyScreen("notes",screen=>screen.TaskBoard);
export const ClothingWorkspace=lazyScreen("clothing",screen=>screen.ClothingWorkspace);
export const HouseWorkspace=lazyScreen("homecare",screen=>screen.HouseWorkspace);
export const HealthWorkspace=lazyScreen("health",screen=>screen.HealthWorkspace);
export const MoodWorkspace=lazyScreen("mood",screen=>screen.MoodWorkspace);
export const LaundryWorkspace=lazyScreen("laundry",screen=>screen.LaundryWorkspace);
export const PapersWorkspace=lazyScreen("documents",screen=>screen.PapersWorkspace);
export const ShoppingWorkspace=lazyScreen("shopping",screen=>screen.ShoppingWorkspace);
export const HabitWorkspace=lazyScreen("habits",screen=>screen.HabitWorkspace);
export const TransportWorkspace=lazyScreen("transport",screen=>screen.TransportWorkspace);
export const MovingWorkspace=lazyScreen("moving",screen=>screen.MovingWorkspace);
export const PetWorkspace=lazyScreen("pets",screen=>screen.PetWorkspace);
export const ExploreWorkspace=lazyScreen("explore",screen=>screen.ExploreWorkspace);
export const PauseBuyWorkspace=lazyScreen("pausebuy",screen=>screen.PauseBuyWorkspace);
export const RoommateWorkspace=lazyScreen("roommate",screen=>screen.RoommateWorkspace);
export const PackingWorkspace=lazyScreen("lifeTools",screen=>screen.PackingWorkspace,"pack");
export const WritingWorkspace=lazyScreen("lifeTools",screen=>screen.WritingWorkspace,"message");
export const HomecareWorkspace=lazyScreen("lifeTools",screen=>screen.HomecareWorkspace,"homecare");
export const MentalMath=lazyScreen("mentalMath",screen=>screen.MentalMath);
export const ProgressWorkspace=lazyScreen("progress",screen=>screen.ProgressWorkspace);
export const ReflectWorkspace=lazyScreen("reflect",screen=>screen.ReflectWorkspace);
export const GrowthWorkspace=lazyScreen("growth",screen=>screen.GrowthWorkspace);
export const PeopleWorkspace=lazyScreen("people",screen=>screen.PeopleWorkspace);
