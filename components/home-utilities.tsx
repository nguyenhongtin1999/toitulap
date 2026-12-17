"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AudioLines, BookOpen, CalendarDays, Check, Cloud, CloudDrizzle, CloudLightning, CloudRain, CloudSun, CookingPot, Droplets, Fuel, HeartPulse, Library, Lightbulb, MapPin, Moon, Music2, NotebookPen, Pause, Play, Plus, RefreshCw, Shuffle, SkipBack, SkipForward, Snowflake, Sparkles, Sun, Wind } from "lucide-react";
import { RECIPES, type Recipe } from "../content/meal-catalog";
import { filterRecipes } from "../lib/meal-os.mjs";
import { healthWidgetSummary, nextWidgetRecipe, prioritizeWidgetFuel, weatherName, widgetDay, widgetForecastDays, widgetMealPeriod, widgetMealRecipes } from "../lib/home-widgets.mjs";
import { vietnameseLunarDate } from "../lib/vietnamese-lunar.mjs";
import { WEATHER_CITIES, loadWidgetWeather } from "../lib/widget-weather.mjs";
import type { PersonalTask } from "../lib/task-board";
import { useLife } from "./life-workspace";
import { useWeatherCity } from "./weather-city";
import { LifeDialog } from "./life-dialog";
import { useMusic } from "./music-provider";
import { ControlMusicPlayer } from "./control-music-player";
import { PaperNoteDialog } from './paper-note';
import { emptyPaperNote, paperNoteHasContent } from '../lib/paper-note.mjs';
import type { PaperNote } from '../lib/paper-note-types';

type WeatherData = Awaited<ReturnType<typeof loadWidgetWeather>>;
type FuelData = { effectiveAt: string; prices: { id: string; name: string; price: number }[]; url: string; checkedAt: number | null; source: string; status: "live" | "cached" | "reference"; error?: string };
const CITIES = Object.entries(WEATHER_CITIES).map(([id, city]) => ({ id, name: city.name }));
const VN = "Asia/Ho_Chi_Minh";
const formatTime = (at: number) => new Intl.DateTimeFormat("vi-VN", { timeZone: VN, hour: "2-digit", minute: "2-digit" }).format(at);
const formatDate = (at: string | number, full = false) => new Intl.DateTimeFormat("vi-VN", { timeZone: VN, day: "2-digit", month: "2-digit", ...(full ? { year: "numeric" } as const : {}) }).format(new Date(at));
const dong = (n: number) => new Intl.NumberFormat("vi-VN").format(n);
const musicTime = (n: number) => `${Math.floor(Math.max(0, n) / 60)}:${String(Math.floor(Math.max(0, n) % 60)).padStart(2, "0")}`;
const FOOD_SHUFFLE_FRAMES = [120, 260, 430, 630, 860, 1120, 1420, 1740, 2100, 2490];
type FoodShuffle = { scope: string; poolKey: string; label: string; startedAt: number; previewIds: string[]; finalId: string; single: boolean; calm: boolean };

// Only fetch while this page is visible. A failed refresh keeps the previous reading,
// with an explicit warning, instead of presenting it as newly checked data.
function useWidgetFeed<T>(path: string, active: boolean, loader?: (signal: AbortSignal) => Promise<T>) {
  const [activation, setActivation] = useState({ active, epoch: 0 });
  const [result, setResult] = useState<{ path: string; revision: number; epoch: number; loadedAt: number; data: T | null; error: string }>({ path: "", revision: -1, epoch: -1, loadedAt: 0, data: null, error: "" });
  const [revision, setRevision] = useState(0);
  const fresh = result.path === path && !!result.data && !result.error && Date.now() - result.loadedAt < 600000;
  if (activation.active !== active) setActivation({ active, epoch: activation.epoch + (active && !fresh ? 1 : 0) });
  const epoch = activation.epoch;
  const current = result.path === path && result.revision === revision && result.epoch === epoch;
  const loading = active && !current;
  const refresh = useCallback(() => setRevision(n => n + 1), []);
  useEffect(() => {
    if (!active || current && fresh) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    let cancelled = false;
    const request = loader ? loader(controller.signal) : fetch(path, { signal: controller.signal, credentials: "same-origin", cache: "no-store" }).then(async r => { if (!r.ok) throw new Error("unavailable"); return await r.json() as T; });
    void request.then(data => {
      if (!cancelled) setResult({ path, revision, epoch, loadedAt: Date.now(), data, error: "" });
    }).catch(() => { if (!cancelled) setResult(previous => ({ ...previous, path, revision, epoch, error: "Chưa kết nối được. Hãy thử lại." })); }).finally(() => {
      window.clearTimeout(timeout);
    });
    return () => { cancelled = true; window.clearTimeout(timeout); controller.abort(); };
  }, [path, active, revision, epoch, loader]);
  useEffect(() => {
    if (!active) return;
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 600000);
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    const online = () => refresh();
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", online);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", visible); window.removeEventListener("online", online); };
  }, [active, refresh]);
  return { data: result.data, loading, error: current ? result.error : "", refresh };
}

function WeatherGlyph({ code, isDay, size = 38 }: { code: number; isDay: boolean; size?: number }) {
  const Icon = code >= 95 ? CloudLightning : code >= 71 && code <= 77 || code >= 85 && code <= 86 ? Snowflake : code >= 61 ? CloudRain : code >= 51 ? CloudDrizzle : code >= 45 ? Wind : code === 0 ? isDay ? Sun : Moon : code <= 2 && isDay ? CloudSun : Cloud;
  return <Icon size={size} strokeWidth={1.65} aria-hidden="true" />;
}

export function HomeUtilities({ active, ready, now, ideas, onSaveIdea, onOpen, onMeal, musicLaunch=0 }: {
  active: boolean; ready: boolean; now: Date; ideas: PersonalTask[];
  onSaveIdea: (note: PaperNote) => boolean;
  onOpen: (id: "calendar" | "notes" | "health" | "transport" | "journal") => void;
  onMeal: (view: "water" | "recipes") => void;
  musicLaunch?:number;
}) {
  const life = useLife(), music = useMusic();
  const [panel, setPanel] = useState<"weather" | "idea" | "fuel" | "food" | "music" | "health" | null>(null);
  const handledMusicLaunch=useRef(0);
  useEffect(()=>{if(active&&ready&&musicLaunch>handledMusicLaunch.current){handledMusicLaunch.current=musicLaunch;setPanel("music");}},[active,ready,musicLaunch]);
  // Thành phố đã chọn được nhớ trên máy này và dùng chung với Xem nhanh.
  const [cityId, setCityId] = useWeatherCity(life.values.clothing?.cityId);
  const [draft, setDraft] = useState<PaperNote>(emptyPaperNote);
  const [receipt, setReceipt] = useState("");
  const [recipeChoice, setRecipeChoice] = useState<{ scope: string; id: string } | null>(null);
  const [foodShuffle, setFoodShuffle] = useState<FoodShuffle | null>(null);
  const [shuffleFrame, setShuffleFrame] = useState(0);
  const shuffleLocked = useRef(false);
  const [recipeSeed] = useState(() => Math.random());
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) { setWasActive(active); if (!active) setPanel(null); }
  const fileInput = useRef<HTMLInputElement>(null);
  const today = widgetDay(now), forecastDays = widgetForecastDays(today);
  const lunar = useMemo(() => ready ? vietnameseLunarDate(today) : null, [today, ready]);
  const weatherLoader = useCallback((signal: AbortSignal) => loadWidgetWeather(cityId, { signal }), [cityId, today]);
  const weather = useWidgetFeed<WeatherData>(`/api/widgets/weather?city=${cityId}&day=${today}`, active && ready, weatherLoader);
  const fuel = useWidgetFeed<FuelData>("/api/widgets/fuel", active && ready);
  const w = weather.data?.cityId === cityId ? weather.data : null;
  const city = CITIES.find(c => c.id === cityId)!;
  const weatherOld = !!w && (w.forecastDay !== today || w.status === "cached" || now.getTime() - w.observedAt > 4 * 3600000 || !!weather.error);
  const ideaCount = ideas.filter(i => i.kind === "idea" && !i.deletedAt && !i.archivedAt && !i.promoted).length;
  const dataReady = ready && life.ready;
  const mealPeriod = widgetMealPeriod(now), recipeScope = today + ":" + mealPeriod.id;
  const recipes = useMemo(() => widgetMealRecipes(filterRecipes(RECIPES, life.values.pantry, { today }), mealPeriod.id) as Recipe[], [life.values.pantry, today, mealPeriod.id]);
  const recipePoolKey = recipes.map(r => r.id).join("|");
  const shuffling = !!foodShuffle && foodShuffle.scope === recipeScope && foodShuffle.poolKey === recipePoolKey && active && dataReady;
  const selectedRecipe = dataReady ? (recipeChoice?.scope === recipeScope ? recipes.find(r => r.id === recipeChoice.id) : null) || recipes[Math.min(recipes.length - 1, Math.floor(recipeSeed * recipes.length))] || null : null;
  const recipe = shuffling ? recipes.find(r => r.id === foodShuffle.previewIds[shuffleFrame]) || selectedRecipe : selectedRecipe;
  const displayFuel = prioritizeWidgetFuel(fuel.data?.prices || []);
  const stats = healthWidgetSummary(life.values.pantry, life.values.diary, today);
  const maxWater = Math.max(1, ...stats.days.map((d: { water: number }) => d.water));
  const dayAt = new Date(today + "T12:00:00+07:00");
  const fuelCaption = !fuel.data ? fuel.loading ? "Đang cập nhật…" : "Chưa có dữ liệu" : fuel.error || fuel.data.status !== "live" ? "Bản tham khảo" : "Đã kiểm tra " + formatTime(fuel.data.checkedAt!);
  const open = (id: Parameters<typeof onOpen>[0]) => { setPanel(null); onOpen(id); };
  const meal = (view: "water" | "recipes") => { setPanel(null); onMeal(view); };
  const shuffleRecipe = () => {
    if (shuffleLocked.current || !active || !dataReady || !selectedRecipe) return;
    const finalRecipe = nextWidgetRecipe(recipes, selectedRecipe.id) as Recipe | null;
    if (!finalRecipe) return;
    shuffleLocked.current = true;
    const previewIds = [selectedRecipe.id];
    for (let frame = 0; frame < FOOD_SHUFFLE_FRAMES.length; frame++) previewIds.push((nextWidgetRecipe(recipes, previewIds.at(-1)) as Recipe).id);
    setPanel(null); setReceipt(""); setShuffleFrame(0);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!document.querySelector('[data-reduce-motion="true"]');
    setFoodShuffle({ scope: recipeScope, poolKey: recipePoolKey, label: mealPeriod.label, startedAt: Date.now(), previewIds, finalId: finalRecipe.id, single: recipes.length === 1, calm });
  };
  useEffect(() => {
    if (!active || !dataReady || panel !== null || foodShuffle && (foodShuffle.scope !== recipeScope || foodShuffle.poolKey !== recipePoolKey)) setFoodShuffle(null);
  }, [active, dataReady, panel, recipeScope, recipePoolKey, foodShuffle]);
  useEffect(() => {
    if (!foodShuffle) return;
    const timers = foodShuffle.calm ? [] : FOOD_SHUFFLE_FRAMES.map((delay, frame) => window.setTimeout(() => setShuffleFrame(frame + 1), delay));
    timers.push(window.setTimeout(() => {
      setRecipeChoice({ scope: foodShuffle.scope, id: foodShuffle.finalId });
      setFoodShuffle(null);
      setReceipt(foodShuffle.single ? "Chỉ có một món phù hợp buổi " + foodShuffle.label.toLowerCase() + " và bộ lọc hiện tại." : "Đã chọn món mới cho buổi " + foodShuffle.label.toLowerCase() + ".");
    }, 3000));
    const hidden = () => { if (document.visibilityState === "hidden") setFoodShuffle(null); };
    document.addEventListener("visibilitychange", hidden);
    return () => { timers.forEach(window.clearTimeout); shuffleLocked.current = false; document.removeEventListener("visibilitychange", hidden); };
  }, [foodShuffle]);

  return <div className="utilities-page" data-active={active}>
    <header className="utilities-heading">
      <div><p>Dùng hằng ngày</p><h2>Tiện ích</h2></div>
      <button className="uw-page-refresh" onClick={() => { if (!weather.loading) weather.refresh(); if (!fuel.loading) fuel.refresh(); }} disabled={!ready || weather.loading && fuel.loading} aria-label="Làm mới thời tiết và giá xăng" title="Làm mới dữ liệu"><RefreshCw size={21} strokeWidth={1.8} className={weather.loading || fuel.loading ? "uw-spinning" : ""} /></button>
    </header>
    <div className="utilities-grid" aria-label="Sáu tiện ích hằng ngày">
      <article className="utility-widget utility-calendar-weather" aria-label="Lịch và thời tiết">
        <div className="uw-agenda-top">
          <div className="uw-weather">
            <button className="uw-weather-city" onClick={() => setPanel("weather")} aria-label={"Thời tiết " + city.name + ". Chọn thành phố"}><MapPin size={15} /><span>{city.name}</span></button>
            <button className="uw-weather-reading" onClick={() => setPanel("weather")} aria-label="Xem thời tiết chi tiết">
              <span className="uw-temperature"><strong>{w ? Math.round(w.temperature) : "—"}</strong>{w && <span>℃</span>}</span>
              <span className="uw-weather-glyph">{w ? <WeatherGlyph code={w.code} isDay={w.isDay} size={46} /> : <CloudSun size={46} strokeWidth={1.5} />}</span>
              <b>{w ? weatherName(w.code) : weather.loading ? "Đang cập nhật" : "Chưa có dữ liệu"}</b>
              <small>{w ? "Cao " + Math.round(w.max) + "° · Thấp " + Math.round(w.min) + "°" : "Chạm để thử lại"}</small>
            </button>
            <span className="uw-weather-source">{w ? (weatherOld ? "Bản cũ · " : "") + formatDate(w.observedAt) + " · " + formatTime(w.observedAt) + " · Open-Meteo" : "Open-Meteo"}</span>
          </div>
          <div className="uw-calendar">
            <button className="uw-calendar-date" onClick={() => open("calendar")} aria-label={"Mở Lịch" + (ready ? ". Ngày " + formatDate(dayAt.getTime(), true) : "")}>
              <span>{ready ? "Tháng " + Number(today.slice(5, 7)) : "Tháng"}</span><strong>{ready ? Number(today.slice(-2)) : "—"}</strong><b>{ready ? new Intl.DateTimeFormat("vi-VN", { timeZone: VN, weekday: "long" }).format(dayAt) : "Hôm nay"}</b>
            </button>
            <button className="uw-calendar-lunar" onClick={() => open("calendar")} aria-label={"Mở Lịch" + (lunar ? ". Âm lịch ngày " + lunar.day + " tháng " + lunar.month + (lunar.leap ? " nhuận" : "") + " năm " + lunar.year : ". Âm lịch")}><CalendarDays size={18} aria-hidden="true" /><span><small>Âm lịch</small><b>{lunar ? lunar.day + "/" + lunar.month : "—"}{lunar?.leap && <em>nhuận</em>}</b></span></button>
          </div>
        </div>
        <div className="uw-week" role="list" aria-label="Thời tiết tuần này, từ thứ Hai đến Chủ nhật, nhiệt độ cao nhất mỗi ngày">{forecastDays.map(d => {
          const forecast = w?.forecast.find(f => f.day === d.day);
          const description = (d.day === today ? "Hôm nay, ngày " : "Ngày ") + formatDate(d.day + "T12:00:00+07:00") + (forecast ? ", " + weatherName(forecast.code) + ", cao nhất " + Math.round(forecast.max) + " độ C" : ", chưa có dự báo");
          return <div key={d.day} role="listitem" className={d.day === today ? "today" : ""} aria-label={description} aria-current={d.day === today ? "date" : undefined} title={description}><span>{d.label}</span><div className="uw-forecast-reading"><span className="uw-forecast-glyph">{forecast ? <WeatherGlyph code={forecast.code} isDay size={16} /> : <span aria-hidden="true">—</span>}</span><b>{forecast ? Math.round(forecast.max) + "°" : "—"}</b></div></div>;
        })}</div>
      </article>

      <article className="utility-widget utility-fuel" aria-label="Thông tin giá xăng">
        <div className="uw-topline"><h3><Fuel size={18} /> Giá xăng</h3><button className="uw-icon-button" onClick={fuel.refresh} disabled={fuel.loading || !ready} aria-label="Cập nhật giá xăng"><RefreshCw size={16} className={fuel.loading ? "uw-spinning" : ""} /></button></div>
        <button className="uw-fuel-prices" onClick={() => setPanel("fuel")} aria-label="Xem giá xăng, dầu và nguồn công bố"><span className="uw-fuel-grade">{displayFuel[0]?.name || "E10 RON 95-III"}</span><strong>{displayFuel[0] ? dong(displayFuel[0].price) : "—"}</strong><span className="uw-fuel-unit">đồng / lít</span><span className="uw-fuel-secondary">{displayFuel[1] ? <><b>{displayFuel[1].name}</b><em>{dong(displayFuel[1].price)}đ</em></> : fuel.loading ? "Đang cập nhật…" : "Chạm để thử lại"}</span></button>
        <button className="uw-fuel-footer" onClick={() => setPanel("fuel")}><span>{fuel.data ? "Kỳ " + formatDate(fuel.data.effectiveAt) : "Bộ Công Thương"}</span><small className={fuel.error || fuel.data?.status !== "live" ? "uw-caution" : ""}>{fuelCaption}</small></button>
      </article>

      <article className={"utility-widget utility-food" + (shuffling ? " shuffling" : "")} aria-label={ready ? "Chọn món cho buổi " + mealPeriod.label.toLowerCase() : "Chọn ngẫu nhiên món ăn"} aria-busy={shuffling}>
        <div className="uw-topline"><h3><CookingPot size={18} /> {ready ? mealPeriod.title : "Ăn gì hôm nay?"}</h3></div>
        <button className="uw-food-preview" onClick={() => recipe ? setPanel("food") : meal("recipes")} disabled={!dataReady || shuffling} aria-label={shuffling ? "Đang xào món" : recipe ? "Xem cách nấu " + recipe.title : "Mở món ăn và bộ lọc"}><span className={"uw-food-art food-" + (recipe?.color || "orange")} aria-hidden="true"><span className="uw-food-dish" key={shuffling ? foodShuffle.startedAt + ":" + shuffleFrame : recipe?.id}>{recipe?.image ? <Image src={recipe.image} alt="" width={180} height={120} unoptimized /> : <span>{recipe?.emoji || "🍽️"}</span>}</span>{shuffling && <><Sparkles className="uw-food-sparkle" size={19} /><span className="uw-food-progress" /></>}</span><strong>{recipe?.title || (dataReady ? "Chưa có món phù hợp" : "Đang mở món ăn")}</strong><small>{recipe ? recipe.minutes + " phút · ~" + dong(recipe.cost) + "đ" : "Điều chỉnh bộ lọc"}</small></button>
        <button className="uw-food-shuffle" onClick={shuffleRecipe} disabled={!dataReady || !recipes.length || shuffling} aria-label={shuffling ? "Đang xào món trong 3 giây" : "Đổi món"}><Shuffle size={17} className="uw-food-shuffle-icon" /> {shuffling ? "Đang xào…" : "Đổi món"}</button>
      </article>

      <article className="utility-widget utility-notes" aria-label="Ghi chú ý tưởng">
        <div className="uw-topline"><h3><span className="uw-note-icon"><Lightbulb size={20} /></span> Ý tưởng</h3><button className="uw-note-count" onClick={() => open("notes")} aria-label={"Mở Ghi chú ý tưởng. " + ideaCount + " ghi chú đã lưu"}><span>{ideaCount}</span> ghi chú đã lưu</button></div>
        <button className="uw-note-empty" onClick={() => setPanel("idea")} disabled={!ready}><strong>Giữ lại một ý tưởng.</strong><span>Một câu là đủ để bắt đầu.</span><NotebookPen size={52} strokeWidth={1.3} aria-hidden="true" /></button>
        <div className="uw-notes-bottom"><button className="uw-note-capture" onClick={() => setPanel("idea")} disabled={!ready}><Plus size={17} />{paperNoteHasContent(draft) ? "Viết tiếp" : "Ghi ý tưởng"}</button><button onClick={() => open("notes")}>Ghi chú của tôi</button></div>
      </article>

      <article className="utility-widget utility-music" aria-label="Máy phát nhạc">
        <div className="uw-topline"><h3><Music2 size={18} /> Máy phát nhạc</h3><button className="uw-music-library" onClick={() => setPanel("music")} aria-label="Mở thư viện nhạc"><Library size={18} /><span>Thư viện</span></button></div>
        <div className="uw-music-main">
          <span className={`uw-music-art${music.playing ? " playing" : ""}`} aria-hidden="true"><AudioLines size={37} strokeWidth={1.5} /></span>
          <div className="uw-music-track"><span>{music.playing ? "ĐANG PHÁT" : "NHẠC CỦA BẠN"}</span><strong title={music.current?.title}>{music.current?.title || "Chọn một bài yêu thích"}</strong><small>{music.current?.artist || (music.loading ? "Đang mở thư viện…" : "Nhạc từ thiết bị của bạn")}</small></div>
        </div>
        <input hidden ref={fileInput} type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.webm,.opus" multiple aria-label="Chọn tệp nhạc để nhập" onChange={e => { void music.addFiles(e.target.files); e.target.value = ""; }} />
        <div className="uw-music-progress" data-widget-control><input type="range" min={0} max={Math.max(music.duration, 1)} step={0.1} value={Math.min(music.time, Math.max(music.duration, 1))} disabled={!music.duration} aria-label="Tua bài hát trong Tiện ích" onChange={e => music.seek(Number(e.target.value))} style={{ "--uw-progress": `${music.duration ? music.time / music.duration * 100 : 0}%` } as CSSProperties} /><div><span>{musicTime(music.time)}</span><span>{musicTime(music.duration)}</span></div></div>
        <div className="uw-music-controls" aria-label="Điều khiển máy phát nhạc"><button onClick={music.toggleShuffle} aria-label="Phát ngẫu nhiên nhạc" aria-pressed={music.shuffle} disabled={!music.tracks.length}><Shuffle size={18} /></button><div className="uw-music-transport"><button onClick={music.previous} aria-label="Phát bài trước" disabled={!music.tracks.length}><SkipBack size={21} fill="currentColor" /></button><button className="uw-play" onClick={music.togglePlay} aria-label={music.playing ? "Tạm dừng nhạc" : "Phát nhạc"} disabled={!music.tracks.length}>{music.playing ? <Pause size={23} fill="currentColor" /> : <Play size={23} fill="currentColor" />}</button><button onClick={music.next} aria-label="Phát bài tiếp" disabled={!music.tracks.length}><SkipForward size={21} fill="currentColor" /></button></div><button className="uw-music-add" onClick={() => fileInput.current?.click()} disabled={music.loading || music.importing} aria-label="Thêm nhạc từ thiết bị" title="Thêm nhạc từ thiết bị"><Plus size={17} /><span>Thêm nhạc</span></button></div>
        {(music.error || music.importing) && <p className="uw-music-message" role="status">{music.importing ? "Đang nhập nhạc…" : music.error}</p>}
      </article>

      <article className="utility-widget utility-health" aria-label="Thống kê sức khoẻ">
        <div className="uw-topline"><h3><HeartPulse size={19} /> Sức khoẻ</h3><button className="uw-health-details" onClick={() => setPanel("health")} disabled={!dataReady}>7 ngày</button></div>
        <div className="uw-health-metrics"><button onClick={() => meal("water")}><span className="uw-metric-icon water"><Droplets size={18} /></span><strong>{dataReady && stats.today.water ? dong(stats.today.water) : "—"}<small>ml</small></strong><span>Nước hôm nay</span></button><button onClick={() => meal("recipes")}><span className="uw-metric-icon meals"><CookingPot size={18} /></span><strong>{dataReady && stats.today.meals ? stats.today.meals : "—"}<small>bữa</small></strong><span>Đã ăn hôm nay</span></button><button onClick={() => open("journal")}><span className="uw-metric-icon journal"><BookOpen size={18} /></span><strong>{dataReady ? stats.journalDays : "—"}<small>/7</small></strong><span>Ngày có nhật ký</span></button></div>
        <div className="uw-health-chart"><span>Nước đã ghi · 7 ngày</span><div className="uw-water-bars" role="img" aria-label={dataReady ? "Lượng nước đã ghi bảy ngày: " + stats.days.map((d: { day: string; water: number }) => formatDate(d.day + "T12:00:00+07:00") + ": " + d.water + " ml").join(", ") : "Đang mở dữ liệu bảy ngày"}>{stats.days.map((d: { day: string; water: number }, index: number) => <div key={d.day} className={d.day === today ? "today" : ""}><span><i style={{ height: (dataReady ? Math.max(d.water ? 8 : 0, d.water / maxWater * 100) : 0) + "%" }} /></span><small>{index === 6 ? "Nay" : Number(d.day.slice(-2))}</small></div>)}</div></div>
        <button className="uw-health-link" onClick={() => open("health")}>Mở Sức khoẻ<small>{!dataReady ? "Đang mở dữ liệu" : stats.recordedDays ? "Dữ liệu bạn tự ghi" : "Chưa có bản ghi"}</small></button>
      </article>
    </div>
    <p className="uw-receipt" role="status" aria-live="polite">{receipt}</p>

    {panel === "weather" && <LifeDialog title="Lịch & thời tiết" onClose={() => setPanel(null)}><div className="uw-sheet"><p className="uw-sheet-caption">Chọn thành phố để xem dự báo. Bạn có thể đổi địa điểm bất cứ lúc nào.</p><div className="uw-city-options" aria-label="Chọn thành phố">{CITIES.map(c => <button key={c.id} className={c.id === cityId ? "selected" : ""} aria-pressed={c.id === cityId} onClick={() => setCityId(c.id)}>{c.name}{c.id === cityId && <Check size={16} />}</button>)}</div>{w && <div className="uw-weather-detail"><WeatherGlyph code={w.code} isDay={w.isDay} size={50} /><strong>{Math.round(w.temperature)}°</strong><span>{weatherName(w.code)} · Độ ẩm {w.humidity}%</span><small>Cao {Math.round(w.max)}° · Thấp {Math.round(w.min)}°</small></div>}<p className="uw-sheet-caption" role="status">{weather.error ? "Chưa lấy được bản mới." : weather.loading ? "Đang cập nhật thời tiết…" : w ? `Thời tiết lúc ${formatTime(w.observedAt)}, ${formatDate(w.observedAt, true)}. Kiểm tra nguồn lúc ${formatTime(w.checkedAt)}.` : "Chưa có thời tiết cho địa điểm này."} {weatherOld && "Đang hiển thị lần đọc trước."}</p><p className="uw-sheet-caption">Dự báo từ mô hình Open-Meteo cho khu vực thành phố đã chọn.</p><div className="uw-sheet-actions"><button onClick={weather.refresh} disabled={weather.loading}><RefreshCw size={16} />Thử cập nhật</button><button onClick={() => open("calendar")}><CalendarDays size={16} />Mở Lịch</button></div><a className="uw-source-link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Nguồn Open-Meteo</a></div></LifeDialog>}
    {panel === "idea" && <PaperNoteDialog value={draft} onChange={setDraft} onClose={() => setPanel(null)} onSave={note => ready && onSaveIdea(note)} onSaved={() => { setDraft(emptyPaperNote()); setPanel(null); setReceipt("Đã lưu ý tưởng vào Ghi chú."); }} />}
    {panel === "fuel" && <LifeDialog title="Giá xăng & dầu" onClose={() => setPanel(null)}><div className="uw-sheet">{fuel.data && <><span className="uw-sheet-tag">Kỳ điều hành {formatDate(fuel.data.effectiveAt, true)}</span><div className="uw-fuel-detail">{fuel.data.prices.map(p => <div key={p.id}><span>{p.name}</span><strong>{dong(p.price)} <small>đ/lít</small></strong></div>)}</div><p className="uw-sheet-caption">Có hiệu lực từ 15:00 ngày {formatDate(fuel.data.effectiveAt, true)}. Đây là mức giá tối đa trong thông báo của Bộ Công Thương; giá tại cửa hàng có thể khác.</p></>}<p className="uw-sheet-caption" role="status">{fuel.loading ? "Đang kiểm tra thông báo mới nhất…" : fuel.error || fuel.data?.status !== "live" ? fuel.data?.error || "Chưa kiểm tra được kỳ mới. Bản cũ được giữ lại để tham khảo." : `Đã kiểm tra thông báo lúc ${formatTime(fuel.data.checkedAt!)}, ${formatDate(fuel.data.checkedAt!, true)}.`}</p><div className="uw-sheet-actions"><button onClick={fuel.refresh} disabled={fuel.loading}><RefreshCw size={16} />Cập nhật</button><button onClick={() => open("transport")}>Mở Di chuyển</button></div><a className="uw-source-link" href={fuel.data?.url || "https://moit.gov.vn/tin-tuc/thong-bao"} target="_blank" rel="noreferrer">Thông báo Bộ Công Thương</a></div></LifeDialog>}
    {panel === "food" && recipe && <LifeDialog title={recipe.title} onClose={() => setPanel(null)}><div className="uw-sheet"><p className="uw-sheet-caption">{recipe.minutes} phút · Ước tính {dong(recipe.cost)}đ · {recipe.equipment}</p><p>{recipe.subtitle}</p><h4>Nguyên liệu</h4><div className="uw-ingredients">{recipe.ingredients.map(i => <div key={i.name}><span>{i.name}</span><strong>{i.quantity}</strong></div>)}</div><h4>Cách làm</h4><ol className="uw-recipe-steps">{recipe.steps.map(s => <li key={s}>{s}</li>)}</ol><p className="uw-sheet-caption">{recipe.tip}</p><p className="uw-sheet-caption">Gợi ý cho buổi {mealPeriod.label.toLowerCase()} theo bộ lọc ăn uống bạn đã chọn. Kiểm tra nguyên liệu thực tế trước khi nấu.</p><div className="uw-sheet-actions"><button onClick={shuffleRecipe}><Shuffle size={16} />Đổi món</button><button className="primary" onClick={() => meal("recipes")}>Mở Ăn uống</button></div></div></LifeDialog>}
    {panel === "music" && <LifeDialog title="Âm nhạc của bạn" onClose={() => setPanel(null)}><div className="uw-music-sheet"><ControlMusicPlayer initialLibraryOpen /></div></LifeDialog>}
    {panel === "health" && <LifeDialog title="Sức khoẻ · 7 ngày gần đây" onClose={() => setPanel(null)}><div className="uw-sheet"><p className="uw-sheet-caption">Thống kê từ nước uống, bữa đã ăn và nhật ký bạn ghi trong app.</p><div className="uw-health-totals"><span><strong>{dong(stats.totalWater)} ml</strong>Nước đã ghi</span><span><strong>{stats.totalMeals} bữa</strong>Bữa đã ăn</span><span><strong>{stats.journalDays}/7 ngày</strong>Có nhật ký</span></div><div className="uw-health-table"><div><b>Ngày</b><b>Nước</b><b>Bữa ăn</b><b>Nhật ký</b></div>{stats.days.map((d: { day: string; water: number; meals: number; journal: number }) => <div key={d.day}><span>{formatDate(d.day + "T12:00:00+07:00")}</span><span>{d.water ? dong(d.water) + " ml" : "—"}</span><span>{d.meals || "—"}</span><span>{d.journal ? <Check size={15} aria-label="Có ghi nhật ký" /> : "—"}</span></div>)}</div><p className="uw-sheet-caption">“—” nghĩa là chưa có bản ghi cho ngày đó.</p><div className="uw-sheet-actions"><button onClick={() => meal("water")}><Droplets size={16} />Ghi nước uống</button><button className="primary" onClick={() => open("health")}>Mở Sức khoẻ</button></div></div></LifeDialog>}
  </div>;
}
