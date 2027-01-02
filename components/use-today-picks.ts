'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { daysBetween, pickClock, pickQuestions, pickSky, placeCity, type PickClock, type PickQuestion, type PickSettings, type QuestionId } from '../lib/today-picks';
import { chosenIn, picksBookKey, readPicksBook, recentPicks, setChosen, setHidden, type PicksBook } from '../lib/today-picks-book';
import { loadWidgetWeather } from '../lib/widget-weather.mjs';
import type { DayRhythm } from '../lib/day-rhythm-types';
import { useWeatherCity } from './weather-city';

type Reading = Awaited<ReturnType<typeof loadWidgetWeather>>;
const read = (owner: string): PicksBook => { try { return readPicksBook(localStorage.getItem(picksBookKey(owner))); } catch { return readPicksBook(null); } };

/** Khung giờ đang xem, các câu kèm gợi ý, thứ đã chọn và danh sách ẩn của đúng người đang dùng. */
export function useTodayPicks({ owner, now, rhythm, preview, cityFallback, remember }: { owner: string; now: number; rhythm: DayRhythm; preview: string | null; cityFallback?: string; /** Tắt “Dùng lịch sử” trong hồ sơ thì không xem lại những ngày trước. */ remember: boolean }) {
  const [cityId] = useWeatherCity(cityFallback), [reading, setReading] = useState<Reading | null>(null), [stored, setStored] = useState(() => ({ owner, book: read(owner) }));
  const book = stored.owner === owner ? stored.book : read(owner), minute = Math.floor(now / 60000), hour = Math.floor(now / 3600000);
  const clock: PickClock = useMemo(() => pickClock(minute * 60000, rhythm, preview), [minute, rhythm, preview]);
  useEffect(() => { const controller = new AbortController(); loadWidgetWeather(cityId, { signal: controller.signal }).then(value => { if (!controller.signal.aborted) setReading(value); }, () => { /* chưa có dự báo thì gợi ý không nhắc tới trời */ }); return () => controller.abort(); }, [cityId, hour]);
  const update = useCallback((change: (book: PicksBook) => PicksBook) => { const next = change(read(owner)); setStored({ owner, book: next }); try { localStorage.setItem(picksBookKey(owner), JSON.stringify(next)); } catch { /* máy không cho ghi: lựa chọn vẫn đúng tới khi rời trang */ } }, [owner]);
  const sky = useMemo(() => pickSky(reading?.cityId === cityId ? reading : null, clock.day), [reading, cityId, clock.day]), hiddenKey = book.hidden.join(' ');
  // eslint-disable-next-line react-hooks/exhaustive-deps -- không theo book: chọn thêm trong ngày không được làm thứ tự nhảy chỗ
  const settings: PickSettings = useMemo(() => ({ city: placeCity(cityId), sky, hidden: new Set(hiddenKey ? hiddenKey.split(' ') : []), recent: remember ? recentPicks(book, clock.day) : new Map() }), [cityId, sky, hiddenKey, remember, clock.day, owner]);
  // Thứ tự gợi ý chỉ tính lại khi đổi khung, đổi ngày, đổi trời hoặc mỗi mười phút, để danh sách không tự xáo khi đang đọc.
  const beat = Math.floor(minute / 10);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- clock là đối tượng mới mỗi phút nên chỉ so những phần làm gợi ý đổi
  const questions: PickQuestion[] = useMemo(() => pickQuestions(clock, settings), [clock.day, clock.slot, clock.plan, clock.plain, clock.live, beat, settings]);
  const chosen = chosenIn(book, clock.day, clock.slot);
  return {
    clock, settings, questions, chosen, hidden: book.hidden,
    choose: (id: QuestionId, pick: string | null) => { const before = chosen[id] ?? null; update(old => setChosen(old, clock.day, clock.slot, id, pick)); return () => update(old => setChosen(old, clock.day, clock.slot, id, before)); },
    hide: (pick: string) => { update(old => setHidden(old, pick, true)); return () => update(old => setHidden(old, pick, false)); },
    showAgain: (pick?: string) => update(old => pick ? setHidden(old, pick, false) : { ...old, hidden: [] }),
    /** Hôm qua, hoặc mấy hôm trước, đã chọn thứ này. */ ago: (pick: string) => settings.recent.get(pick) ?? null,
  };
}
export type TodayPicksState = ReturnType<typeof useTodayPicks>;
export { daysBetween };
