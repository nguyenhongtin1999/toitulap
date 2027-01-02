'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flame, Heart, Maximize2, Moon, Pause, Play, Plus, Quote, Shuffle, SkipForward, Square, Trash2, Waves, Wind, X } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { createCalmMixer } from '../lib/calm-mixer.mjs';
import { CalmSceneCanvas, SCENE_LABELS, type Scene } from './calm-scene-canvas';
import { calmRunOf } from '../lib/calm-program';
import { FEELING_LABELS, comma, lowMoodToday, mixDetail, moodEntryOf, moodTodayChange, programSummary } from '../lib/wellbeing-more';
import { localDay } from '../lib/task-board';
import { CALM_SOUNDS, MOOD_FEELINGS, type CalmCorner, type CalmLog, type MoodEntry } from '../lib/life-spaces';
import { BREATH_PATTERNS, CALM_QUOTES, CALM_SOUND_LABELS, GUIDED_PRESETS, KIND_LABELS, MEDITATIONS, MOOD_LEVELS, PEACE_LABELS, breathAt, breathPattern, calmLogChange, calmLogs, calmSettingsChange, calmTrends, calmWeek, cornerChange, corners, customQuotes, detailLabel, fmtClock, fmtMinutes, guidedSteps, meditation, meditationAt, meditationSeconds, quoteChange, stepSeconds, type BreathKey, type GuidedStep } from '../lib/calm';

type Tab = 'breath' | 'meditation' | 'guided' | 'corner' | 'trends';
const TABS: [Tab, string][] = [['breath', 'Thở'], ['meditation', 'Thiền dẫn'], ['guided', 'Phiên chủ đích'], ['corner', 'Âm thanh & góc riêng'], ['trends', 'Xu hướng']];
type Sound = CalmCorner['sound'];
type Pending = { kind: CalmLog['kind']; detail: string; seconds: number };
type Mix = { layers: { preset: Sound; level: number }[]; pad: number | null };
type SoundPick = { sound: Sound; volume: number; minutes: number; breath: BreathKey; sound2: Sound | null; level2: number; pad: boolean; padLevel: number };
const single = (s: Sound): Mix => ({ layers: [{ preset: s, level: 1 }], pad: null });
const mixOf = (p: SoundPick): Mix => ({ layers: [{ preset: p.sound, level: 1 }, ...(p.sound2 && p.sound2 !== p.sound ? [{ preset: p.sound2, level: p.level2 / 100 }] : [])], pad: p.pad ? p.padLevel / 100 : null });
const mixName = (c: { sound: Sound; sound2?: Sound | null; pad?: boolean }) => [CALM_SOUND_LABELS[c.sound], c.sound2 ? CALM_SOUND_LABELS[c.sound2] : '', c.pad ? 'đệm nhạc' : ''].filter(Boolean).join(' + ');
// Mở Bình Yên thẳng vào một phiên chủ đích (vd. Cò gợi ý Buông bỏ khi lòng đang nặng).
const opening: { preset: string | null; sound: string | null } = { preset: null, sound: null };
export const openPeacePreset = (preset: string) => { opening.preset = preset; };
/** Mở thẳng phần âm thanh, chọn sẵn một tiếng nền (mưa, sóng, lửa…); người dùng bấm mới phát. */
export const openPeaceSound = (sound: string) => { opening.sound = sound; };
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

// Đồng hồ phiên: cộng dồn theo performance.now nên tạm dừng/tiếp tục không lệch.
function SceneChips({ value, onPick }: { value: 'auto' | Scene; onPick: (v: 'auto' | Scene) => void }) {
  const list: ['auto' | Scene, string][] = [['auto', 'Theo âm thanh'], ...(Object.entries(SCENE_LABELS) as [Scene, string][])];
  return <div className="mood-chips peace-scene-chips" role="group" aria-label="Chọn cảnh">{list.map(([k, l]) => <button type="button" key={k} aria-pressed={value === k} onClick={() => onPick(k)}>{l}</button>)}</div>;
}

function useClock(onTick: { current: ((elapsed: number) => void) | null }) {
  const [elapsed, setElapsed] = useState(0), [running, setRunning] = useState(false);
  const base = useRef(0), from = useRef<number | null>(null);
  const read = useCallback(() => base.current + (from.current !== null ? (performance.now() - from.current) / 1000 : 0), []);
  useEffect(() => { if (!running) return; const t = setInterval(() => { const e = read(); setElapsed(e); onTick.current?.(e); }, 200); return () => clearInterval(t); }, [running, read, onTick]);
  const start = useCallback(() => { if (from.current === null) from.current = performance.now(); setRunning(true); }, []);
  const pause = useCallback(() => { if (from.current !== null) { base.current += (performance.now() - from.current) / 1000; from.current = null; } setElapsed(base.current); setRunning(false); }, []);
  const reset = useCallback(() => { from.current = null; base.current = 0; setElapsed(0); setRunning(false); }, []);
  return { elapsed, running, start, pause, reset, read };
}
// Âm thanh tổng hợp: tối đa hai lớp và một lớp đệm nhạc, chung một bộ trộn. Rời trang thì tắt.
function useSound() {
  const engine = useRef<ReturnType<typeof createCalmMixer> | null>(null), [error, setError] = useState(''), [playing, setPlaying] = useState(false);
  useEffect(() => () => { engine.current?.dispose(); engine.current = null; }, []);
  const play = useCallback(async (mix: Mix, volume: number) => {
    try { engine.current ??= createCalmMixer(); const ok = await engine.current.start(mix, volume); setPlaying(ok); setError(ok ? '' : 'Trình duyệt chưa cho phát âm thanh. Chạm lại để thử.'); }
    catch (e) { setPlaying(false); setError(e instanceof Error ? e.message : 'Không phát được âm thanh trên thiết bị này.'); }
  }, []);
  const stop = useCallback(() => { engine.current?.stop(); setPlaying(false); }, []);
  const volume = useCallback((v: number) => engine.current?.setMaster(v), []);
  const level = useCallback((slot: 0 | 1 | 'pad', v: number) => engine.current?.setLevel(slot, v), []);
  const fadeOut = useCallback((after: number, over: number) => engine.current?.fadeOut(after, over), []);
  return { play, stop, volume, level, fadeOut, error, playing };
}

function BreathOrb({ pattern, elapsed, running }: { pattern: string; elapsed: number; running: boolean }) {
  const b = breathAt(pattern, elapsed);
  return <div className="peace-orb" data-running={running || undefined}><i style={{ transform: `scale(${running ? b.scale : 1})` }} /><strong>{running || elapsed > 0 ? b.phase : 'Sẵn sàng'}</strong><span>{running || elapsed > 0 ? `${b.left} giây · vòng ${b.round}` : breathPattern(pattern).label}</span></div>;
}

export function PeaceCorner({ onHelp }: { onHelp?: () => void } = {}) {
  const mood = useLifeSpace('mood');
  const today = localDay();
  const [tab, setTab] = useState<Tab>(() => opening.preset ? 'guided' : opening.sound ? 'corner' : 'breath');
  const [moodBefore, setMoodBefore] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState<Pending | null>(null);
  const [goalEdit, setGoalEdit] = useState<number | null | undefined>(undefined);
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate());
  const [quoteEdit, setQuoteEdit] = useState<string | null>(null);
  // Thở & thiền
  const mainTick = useRef<((elapsed: number) => void) | null>(null), sceneTick = useRef<((elapsed: number) => void) | null>(null);
  const main = useClock(mainTick);
  const [pattern, setPattern] = useState<BreathKey>('even');
  const [script, setScript] = useState<string>(MEDITATIONS[0].key);
  const [activity, setActivity] = useState<'breath' | 'meditation' | 'guided' | null>(null);
  // Phiên chủ đích
  const [preset, setPreset] = useState<string>(() => { const p = opening.preset; opening.preset = null; return p && GUIDED_PRESETS.some(x => x.key === p) ? p : GUIDED_PRESETS[0].key; });
  const [sleepMin, setSleepMin] = useState(15);
  const [steps, setSteps] = useState<GuidedStep[]>([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [stepStart, setStepStart] = useState(0);
  const [release, setRelease] = useState(''), [floating, setFloating] = useState(false);
  // Âm thanh & góc riêng
  const scene = useClock(sceneTick);
  const sound = useSound();
  const [pick, setPick] = useState<SoundPick>(() => { const asked = opening.sound as Sound | null; opening.sound = null; return { sound: asked && CALM_SOUNDS.includes(asked) ? asked : 'rain', volume: 40, minutes: 15, breath: 'even', sound2: null, level2: 60, pad: false, padLevel: 60 }; });
  const [sceneMeta, setSceneMeta] = useState<{ sound: Sound; minutes: number; name: string; detail: string; label: string } | null>(null);
  // Cảnh có thể chọn riêng (vd. nghe mưa mà nhìn rừng); "Theo âm thanh" thì đi theo lớp âm chính.
  const [sceneKey, setSceneKey] = useState<'auto' | Scene>('auto'), [full, setFull] = useState(false);
  useEffect(() => { if (!full) return; const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [full]);
  const [cornerForm, setCornerForm] = useState<{ id: string | null; name: string; error: string } | null>(null);

  const items = mood.items;
  const week = useMemo(() => calmWeek(items, today), [items, today]);
  const trends = useMemo(() => calmTrends(items, today), [items, today]);
  const recent = useMemo(() => calmLogs(items).slice(0, 8), [items]);
  const quotes = useMemo(() => [...CALM_QUOTES, ...customQuotes(items).map(q => q.text)], [items]);
  const myQuotes = useMemo(() => customQuotes(items), [items]);
  const myCorners = useMemo(() => corners(items), [items]);
  const todayMood = moodEntryOf(items, today), heavy = lowMoodToday(items, today, moodBefore);
  const program = useMemo(() => programSummary(calmRunOf(items), items, today), [items, today]);

  const log = useCallback((p: Pending, peaceAfter: number | null) => {
    const r = mood.apply([calmLogChange(today, { kind: p.kind, seconds: Math.round(p.seconds), moodBefore, peaceAfter, detail: p.detail })]);
    setMessage(r.ok ? `Đã ghi ${fmtMinutes(Math.round(p.seconds))} ${KIND_LABELS[p.kind].toLowerCase()}${peaceAfter ? ` · ${PEACE_LABELS[peaceAfter].toLowerCase()}` : ''}.` : r.reason);
    setRating(null);
  }, [mood, today, moodBefore]);
  const finish = useCallback((p: Pending, ask = true) => {
    if (p.seconds < 10) { setMessage('Phiên ngắn quá nên chưa ghi lại.'); return; }
    if (ask) setRating(p); else log(p, null);
  }, [log]);

  // ---- thở / thiền
  const stopMain = useCallback((ask = true) => {
    const seconds = main.read(); main.reset();
    const kind = activity; setActivity(null);
    if (kind === 'breath') finish({ kind: 'breath', detail: pattern, seconds }, ask);
    if (kind === 'meditation') finish({ kind: 'meditation', detail: script, seconds }, ask);
  }, [main, activity, pattern, script, finish]);
  const med = activity === 'meditation' ? meditationAt(script, main.elapsed) : null;

  // ---- phiên chủ đích
  const busy = activity !== null;
  const step = activity === 'guided' ? steps[stepIdx] ?? null : null;
  const stepElapsed = main.elapsed - stepStart;
  const startStep = useCallback((list: GuidedStep[], idx: number, at: number) => {
    setStepIdx(idx); setStepStart(at); setRelease(''); setFloating(false);
    const st = list[idx];
    if (!st) return;
    if (st.type === 'scene') void sound.play(single(st.sound), 0.45);
    else if (st.type === 'sleep') { void sound.play(single(st.sound), 0.4).then(() => sound.fadeOut(st.seconds * 0.6, st.seconds * 0.4)); }
    else sound.stop();
  }, [sound]);
  const endGuided = useCallback((ask: boolean) => {
    const seconds = main.read(); main.reset(); sound.stop(); setActivity(null); setSteps([]);
    finish({ kind: 'guided', detail: preset, seconds }, ask);
  }, [main, sound, preset, finish]);
  const nextStep = useCallback(() => {
    if (stepIdx + 1 >= steps.length) { endGuided(steps[stepIdx]?.type !== 'sleep'); return; }
    startStep(steps, stepIdx + 1, main.read());
  }, [stepIdx, steps, endGuided, startStep, main]);
  const startGuided = () => {
    if (scene.running || sceneMeta) stopScene(false);
    const list = guidedSteps(preset, sleepMin); setSteps(list); setActivity('guided'); main.reset(); main.start(); startStep(list, 0, 0);
  };

  // ---- âm thanh / góc riêng (phiên "scene")
  const stopScene = (ask = true) => {
    const seconds = scene.read(), meta = sceneMeta; scene.reset(); sound.stop(); setSceneMeta(null); setFull(false);
    if (meta) finish({ kind: 'scene', detail: meta.detail, seconds }, ask);
  };
  const startScene = (p: SoundPick, name: string) => {
    if (activity === 'guided') endGuided(false);
    void sound.play(mixOf(p), p.volume / 100); scene.reset(); scene.start(); setSceneMeta({ sound: p.sound, minutes: p.minutes, name, detail: mixDetail(p.sound, p.sound2, p.pad), label: mixName(p) });
  };
  // Đổi lớp âm khi đang phát: phát lại bản trộn mới, giữ nguyên đồng hồ phiên.
  const remix = (p: SoundPick) => {
    setPick(p);
    if (!sceneMeta) return;
    void sound.play(mixOf(p), p.volume / 100); setSceneMeta({ ...sceneMeta, sound: p.sound, detail: mixDetail(p.sound, p.sound2, p.pad), label: mixName(p) });
  };
  const saveFeeling = (feeling: MoodEntry['feeling']) => {
    const r = mood.apply([moodTodayChange(today, { feeling, energy: todayMood?.energy ?? null, note: todayMood?.note ?? '' })]);
    setMessage(r.ok ? `Đã ghi tâm trạng hôm nay: ${FEELING_LABELS[feeling]}.` : r.reason);
  };
  const openRelease = () => { if (busy) return; setTab('guided'); setPreset('buong-bo'); };
  // Hết giờ thì tự chuyển bước / tự kết thúc, kiểm tra ngay trong nhịp đồng hồ.
  useEffect(() => {
    mainTick.current = e => {
      if (activity === 'meditation' && e >= meditationSeconds(script)) stopMain();
      const st = activity === 'guided' ? steps[stepIdx] : null;
      if (st && st.type !== 'release' && e - stepStart >= stepSeconds(st)) nextStep();
    };
    sceneTick.current = e => { if (sceneMeta && e >= sceneMeta.minutes * 60) stopScene(); };
  });
  // Tắt âm khi rời trang, trừ bước ru ngủ (âm tự nhỏ dần và tắt theo lịch).
  useEffect(() => {
    const hide = () => { if (!document.hidden || step?.type === 'sleep') return; if (sceneMeta) stopScene(false); if (activity) { main.pause(); sound.stop(); } };
    document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide);
  });

  const quote = quotes[quoteIdx % quotes.length];
  if (!mood.ready) return <p role="status">Đang mở…</p>;
  return <div className={'peace-corner' + (step?.type === 'sleep' ? ' is-sleep' : '')}>
    <section className="mood-card peace-checkin">
      <h3>Ngay lúc này, bạn đang cảm thấy…</h3>
      <div className="peace-faces" role="group" aria-label="Cảm xúc trước phiên">{MOOD_LEVELS.map(m => <button type="button" key={m.value} aria-pressed={moodBefore === m.value} onClick={() => setMoodBefore(moodBefore === m.value ? null : m.value)}><span aria-hidden="true">{m.face}</span><small>{m.label}</small></button>)}</div>
      <p className="mood-meta">Không bắt buộc. Chọn thì app so được cảm xúc trước và mức bình yên sau mỗi phiên.</p>
      {(moodBefore !== null || todayMood) && <div className="peace-feeling">
        <p className="mood-meta">{todayMood ? `Tâm trạng hôm nay đang ghi: ${FEELING_LABELS[todayMood.feeling]}. Chạm tên khác để đổi.` : 'Gọi tên cảm xúc này để ghi luôn vào Tâm trạng hôm nay:'}</p>
        <div className="mood-chips" role="group" aria-label="Ghi vào tâm trạng hôm nay">{MOOD_FEELINGS.map(f => <button type="button" key={f} aria-pressed={todayMood?.feeling === f} onClick={() => saveFeeling(f)}>{FEELING_LABELS[f]}</button>)}</div>
      </div>}
    </section>

    {heavy.low && !heavy.released && !busy && <section className="mood-card peace-release-hint"><Heart size={20} aria-hidden="true" /><div><strong>Lòng đang nặng một chút?</strong><p>Phiên Buông bỏ vài phút: nghe mưa, viết ra điều đang đè nặng rồi thả trôi, khép lại bằng hơi thở 4-7-8. Chữ bạn viết không được lưu.</p><button type="button" className="mood-primary" onClick={openRelease}><Play size={16} />Thử Buông bỏ</button>{onHelp && <button type="button" className="mood-inline-action peace-help-link" onClick={onHelp}>Lòng nặng quá hoặc thấy không an toàn? Xem số cần gọi</button>}</div></section>}

    <section className="mood-card peace-week">
      <div className="peace-week-head"><div><span className="mood-kicker">TUẦN NÀY</span><strong>{week.minutes} phút bình yên</strong><small>{week.sessions} phiên{week.goal ? ` · mục tiêu ${week.goal} phút` : ''}{week.streak > 1 ? ` · ${week.streak} tuần liền đạt` : ''}</small></div><button type="button" className="life-text-button" onClick={() => setGoalEdit(week.goal)}>{week.goal ? 'Đổi mục tiêu' : 'Đặt mục tiêu'}</button></div>
      {week.goal && <i className="ledger-bar" data-limit aria-hidden="true"><b style={{ width: week.pct + '%' }} /></i>}
      {week.met && <p className="mood-meta">Đã đạt mục tiêu tuần. Phần còn lại của tuần cứ thong thả.</p>}
    </section>

    <section className="mood-card peace-quote"><Quote size={18} aria-hidden="true" /><p>{quote}</p><div className="peace-quote-actions"><button type="button" className="life-text-button" onClick={() => setQuoteIdx(quoteIdx + 1)}><Shuffle size={14} aria-hidden="true" />Câu khác</button><button type="button" className="life-text-button" onClick={() => setQuoteEdit('')}><Plus size={14} aria-hidden="true" />Câu của bạn{myQuotes.length ? ` · ${myQuotes.length}` : ''}</button></div></section>

    {sceneMeta && <section className="mood-card peace-playing"><Waves size={18} aria-hidden="true" /><span><strong>{sceneMeta.name}</strong><small>{sceneMeta.label} · còn {fmtClock(sceneMeta.minutes * 60 - scene.elapsed)}</small></span><button type="button" className="mood-secondary" onClick={() => stopScene()}><Square size={15} aria-hidden="true" />Dừng</button></section>}

    <div className="commit-tabs records-tabs peace-tabs" role="tablist" aria-label="Góc Bình Yên">{TABS.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>

    {tab === 'breath' && <section className="mood-card peace-panel" aria-label="Hơi thở thư giãn">
      <h3>Hơi thở thư giãn</h3>
      <div className="mood-chips">{BREATH_PATTERNS.map(p => <button type="button" key={p.key} disabled={busy} aria-pressed={pattern === p.key} onClick={() => setPattern(p.key)}>{p.label}</button>)}</div>
      <p className="mood-meta">{breathPattern(pattern).hint}. Thấy chóng mặt thì dừng và thở bình thường.</p>
      {breathPattern(pattern).phases.some(ph => ph.label === 'Giữ') && <p className="peace-breath-caution" role="note">Bài này có phần giữ hơi. Nếu chóng mặt, khó chịu hoặc khó thở, bỏ phần giữ và thở tự nhiên. Không tập khi đang lái xe hay ở dưới nước. Đây là bài thư giãn, không phải phương pháp điều trị.</p>}
      <BreathOrb pattern={pattern} elapsed={activity === 'breath' ? main.elapsed : 0} running={activity === 'breath' && main.running} />
      <div className="mood-actions">{activity === 'breath' ? <><button type="button" className="mood-secondary" onClick={() => (main.running ? main.pause() : main.start())}>{main.running ? <Pause size={16} /> : <Play size={16} />}{main.running ? 'Tạm dừng' : 'Tiếp tục'}</button><button type="button" className="mood-primary" onClick={() => stopMain()}><Square size={16} />Xong · {fmtClock(main.elapsed)}</button></>
        : <button type="button" className="mood-primary" disabled={busy} onClick={() => { setActivity('breath'); main.reset(); main.start(); }}><Wind size={16} />Bắt đầu thở</button>}</div>
    </section>}

    {tab === 'meditation' && <section className="mood-card peace-panel" aria-label="Thiền dẫn bằng chữ">
      <h3>Thiền dẫn bằng chữ</h3>
      <div className="mood-chips">{MEDITATIONS.map(m => <button type="button" key={m.key} disabled={busy} aria-pressed={script === m.key} onClick={() => setScript(m.key)}>{m.label}</button>)}</div>
      <p className="mood-meta">{meditation(script).hint} · khoảng {Math.round(meditationSeconds(script) / 60)} phút. Câu tự chuyển, cứ đọc chậm.</p>
      {med ? <div className="peace-script"><i className="ledger-bar" aria-hidden="true"><b style={{ width: Math.min(100, main.elapsed / meditationSeconds(script) * 100) + '%' }} /></i><p key={med.index}>{med.text}</p><small>Đoạn {med.index + 1}/{meditation(script).paras.length}</small></div>
        : <p className="peace-script-idle">“{meditation(script).paras[0].text}”</p>}
      <div className="mood-actions">{activity === 'meditation' ? <><button type="button" className="mood-secondary" onClick={() => (main.running ? main.pause() : main.start())}>{main.running ? <Pause size={16} /> : <Play size={16} />}{main.running ? 'Tạm dừng' : 'Tiếp tục'}</button><button type="button" className="mood-primary" onClick={() => stopMain()}><Square size={16} />Kết thúc</button></>
        : <button type="button" className="mood-primary" disabled={busy} onClick={() => { setActivity('meditation'); main.reset(); main.start(); }}><Play size={16} />Bắt đầu</button>}</div>
    </section>}

    {tab === 'guided' && <section className="mood-card peace-panel" aria-label="Phiên theo chủ đích">
      <h3>Phiên theo chủ đích</h3>
      {activity !== 'guided' ? <>
        <ul className="peace-presets">{GUIDED_PRESETS.map(p => <li key={p.key}><button type="button" aria-pressed={preset === p.key} disabled={busy} onClick={() => setPreset(p.key)}>{p.key === 'ngu-ngon' ? <Moon size={18} aria-hidden="true" /> : p.key === 'sau-ngay-dai' ? <Flame size={18} aria-hidden="true" /> : p.key === 'buong-bo' ? <Heart size={18} aria-hidden="true" /> : <Wind size={18} aria-hidden="true" />}<span><strong>{p.label}</strong><small>{p.hint}</small></span></button></li>)}</ul>
        {preset === 'ngu-ngon' && <div className="mood-chips" aria-label="Thời gian ru ngủ">{[10, 15, 20, 30].map(m => <button type="button" key={m} aria-pressed={sleepMin === m} onClick={() => setSleepMin(m)}>Ru ngủ {m} phút</button>)}</div>}
        <ol className="peace-steps">{guidedSteps(preset, sleepMin).map((s, i) => <li key={i}>{s.label}<small>{s.type === 'release' ? 'tự chuyển khi bạn xong' : fmtMinutes(stepSeconds(s))}</small></li>)}</ol>
        <div className="mood-actions"><button type="button" className="mood-primary" disabled={busy} onClick={startGuided}><Play size={16} />Bắt đầu phiên</button></div>
      </> : step && <>
        <ol className="peace-steps is-live">{steps.map((s, i) => <li key={i} data-state={i < stepIdx ? 'done' : i === stepIdx ? 'now' : undefined}>{s.label}</li>)}</ol>
        {step.type === 'breath' && <BreathOrb pattern={step.pattern} elapsed={stepElapsed} running={main.running} />}
        {(step.type === 'scene' || step.type === 'sleep') && <CalmSceneCanvas scene={step.sound} withCo label={`Cảnh ${CALM_SOUND_LABELS[step.sound].toLowerCase()}`} />}
        {(step.type === 'scene' || step.type === 'sleep') && <div className="peace-scene-live"><Waves size={22} aria-hidden="true" /><strong>{CALM_SOUND_LABELS[step.sound]}</strong><span>{step.type === 'sleep' ? 'Âm nhỏ dần rồi tự tắt, không chuông báo. Cứ ngủ đi.' : 'Chỉ nghe thôi, không cần làm gì.'}</span><small>còn {fmtClock(stepSeconds(step) - stepElapsed)}</small></div>}
        {step.type === 'release' && <div className="peace-release">
          <p className="mood-meta">Viết ra điều đang nặng lòng rồi thả trôi. Chữ ở đây <b>không được lưu</b> ở bất cứ đâu.</p>
          <textarea aria-label="Điều nặng lòng" rows={4} maxLength={1000} value={release} data-floating={floating || undefined} onChange={e => setRelease(e.target.value)} placeholder="Điều mình muốn buông xuống là…" />
          <div className="mood-actions"><button type="button" className="mood-secondary" disabled={!release.trim() || floating} onClick={() => { setFloating(true); setTimeout(() => { setRelease(''); setFloating(false); setMessage('Đã thả trôi. Không có gì được lưu lại.'); }, 1400); }}>Thả trôi</button><button type="button" className="mood-primary" onClick={nextStep}>Bước tiếp</button></div>
        </div>}
        <div className="mood-actions">{step.type !== 'sleep' && <button type="button" className="mood-secondary" onClick={() => { if (main.running) { main.pause(); if (step.type === 'scene') sound.stop(); } else { main.start(); if (step.type === 'scene') void sound.play(single(step.sound), 0.45); } }}>{main.running ? <Pause size={16} /> : <Play size={16} />}{main.running ? 'Tạm dừng' : 'Tiếp tục'}</button>}{step.type !== 'release' && <button type="button" className="mood-secondary" onClick={nextStep}><SkipForward size={16} />Bỏ qua bước</button>}<button type="button" className="mood-primary" onClick={() => endGuided(step.type !== 'sleep')}><Square size={16} />Dừng phiên</button></div>
      </>}
    </section>}

    {tab === 'corner' && <section className="mood-card peace-panel" aria-label="Âm thanh và góc riêng">
      <h3>Âm thanh thư giãn</h3>
      {sceneMeta && <>
        <CalmSceneCanvas scene={sceneKey === 'auto' ? sceneMeta.sound : sceneKey} withCo label={`Cảnh ${(sceneKey === 'auto' ? sceneMeta.label : SCENE_LABELS[sceneKey]).toLowerCase()} đang phát`} />
        <div className="peace-scene-tools"><SceneChips value={sceneKey} onPick={setSceneKey} /><button type="button" className="mood-secondary" onClick={() => setFull(true)}><Maximize2 size={16} aria-hidden="true" />Toàn cảnh</button></div>
      </>}
      <p className="peace-layer">Lớp chính</p>
      <div className="mood-chips" role="group" aria-label="Lớp âm chính">{CALM_SOUNDS.map(s => <button type="button" key={s} aria-pressed={pick.sound === s} onClick={() => remix({ ...pick, sound: s, sound2: pick.sound2 === s ? null : pick.sound2 })}>{CALM_SOUND_LABELS[s]}</button>)}</div>
      <label>Âm lượng chung {pick.volume}%<input type="range" min={5} max={100} step={5} value={pick.volume} onChange={e => { const v = Number(e.target.value); setPick({ ...pick, volume: v }); if (sceneMeta) sound.volume(v / 100); }} /></label>
      <p className="peace-layer">Lớp thứ hai · tuỳ chọn</p>
      <div className="mood-chips" role="group" aria-label="Lớp âm thứ hai"><button type="button" aria-pressed={!pick.sound2} onClick={() => remix({ ...pick, sound2: null })}>Không</button>{CALM_SOUNDS.filter(s => s !== pick.sound).map(s => <button type="button" key={s} aria-pressed={pick.sound2 === s} onClick={() => remix({ ...pick, sound2: s })}>{CALM_SOUND_LABELS[s]}</button>)}</div>
      {pick.sound2 && <label>Độ lớn lớp hai {pick.level2}%<input type="range" min={10} max={100} step={5} value={pick.level2} onChange={e => { const v = Number(e.target.value); setPick({ ...pick, level2: v }); if (sceneMeta) sound.level(1, v / 100); }} /></label>}
      <label className="peace-switch"><input type="checkbox" checked={pick.pad} onChange={e => remix({ ...pick, pad: e.target.checked })} /><span><strong>Đệm nhạc dịu</strong><small>Một hợp âm êm, phồng xẹp chậm như hơi thở</small></span></label>
      {pick.pad && <label>Độ lớn đệm {pick.padLevel}%<input type="range" min={10} max={100} step={5} value={pick.padLevel} onChange={e => { const v = Number(e.target.value); setPick({ ...pick, padLevel: v }); if (sceneMeta) sound.level('pad', v / 100); }} /></label>}
      <div className="mood-chips" aria-label="Hẹn giờ tắt">{[5, 15, 30, 60].map(m => <button type="button" key={m} aria-pressed={pick.minutes === m} onClick={() => setPick({ ...pick, minutes: m })}>{m} phút</button>)}</div>
      <div className="mood-actions">{sceneMeta ? <button type="button" className="mood-primary" onClick={() => stopScene()}><Square size={16} />Dừng</button> : <button type="button" className="mood-primary" disabled={activity === 'guided'} onClick={() => startScene(pick, mixName(pick))}><Play size={16} />Phát</button>}<button type="button" className="mood-secondary" onClick={() => setCornerForm({ id: null, name: '', error: '' })}><Plus size={16} />Lưu thành góc riêng</button></div>
      {sound.error && <p className="habits-error" role="alert">{sound.error}</p>}
      <p className="mood-meta">Âm thanh tổng hợp trên máy, không phải bản thu. Tự tắt khi hết giờ hoặc khi bạn rời trang.</p>
      <h3 className="peace-subhead">Góc riêng của tôi</h3>
      {myCorners.length ? <ul className="peace-corners">{myCorners.map(({ id, c }) => <li key={id}><button type="button" className="peace-corner-open" disabled={activity === 'guided'} onClick={() => { const p: SoundPick = { sound: c.sound, volume: c.volume, minutes: c.minutes, breath: c.breath, sound2: c.sound2 ?? null, level2: 60, pad: !!c.pad, padLevel: 60 }; setPattern(c.breath); setPick(p); startScene(p, c.name); setMessage(`Đã mở góc “${c.name}”. Bài thở đã chọn sẵn: ${breathPattern(c.breath).label}.`); }}><strong>{c.name}</strong><small>{mixName(c)} {c.volume}% · {c.minutes} phút · {breathPattern(c.breath).label}</small></button><button type="button" className="coach-dismiss" aria-label={`Xoá góc ${c.name}`} onClick={() => { const r = mood.apply([{ id, deleted: true }]); setMessage(r.ok ? 'Đã xoá góc.' : r.reason); }}><Trash2 size={15} /></button></li>)}</ul>
        : <p className="mood-meta">Lưu một tổ hợp âm thanh, âm lượng, hẹn giờ và bài thở để lần sau mở bằng một chạm.</p>}
    </section>}

    {tab === 'trends' && <section className="mood-card peace-panel" aria-label="Xu hướng bình yên">
      <h3>Xu hướng bình yên</h3>
      {program && <div className="records-card peace-program-sum"><h4>Hành trình 7 ngày{program.finished ? ' · đã đi hết' : ''}</h4>
        <dl className="peace-sum-grid"><div><dt>Đã xong</dt><dd>{program.completed}/7 ngày</dd></div><div><dt>Đã đi</dt><dd>{program.spanDays} ngày</dd></div><div><dt>Phút bình yên</dt><dd>{program.minutes}</dd></div><div><dt>Yên sau phiên</dt><dd>{program.peace !== null ? `${comma(program.peace)}/5` : 'Chưa chấm'}</dd></div></dl>
        <p className="mood-meta">{program.finished ? `Từ ${short(program.startDate)} đến ${short(program.finishedAt!)}` : `Bắt đầu ${short(program.startDate)}${program.currentDay ? `, đang chờ ngày ${program.currentDay}` : ''}${program.behind ? ` (chậm ${program.behind} ngày, cứ thong thả)` : ''}`}. Trong khoảng đó bạn có {program.sessions} phiên Bình Yên.{program.completedRuns ? ` Đã đi hết hành trình ${program.completedRuns} lần.` : ''}</p>
        {program.days.length > 0 && <details className="life-details"><summary>Đọc lại {program.days.length} câu trả lời</summary><ol className="peace-program-days">{program.days.map(d => <li key={d.day}><span><b>Ngày {d.day} · {d.theme}</b>{d.completedDate && <small>{short(d.completedDate)}</small>}</span><p>{d.answer}</p></li>)}</ol></details>}
      </div>}
      {trends.total ? <>
        <ol className="peace-weeks" aria-label="Phút bình yên 8 tuần gần nhất">{trends.weeks.map((w, i) => { const top = Math.max(...trends.weeks.map(x => x.minutes), week.goal ?? 0, 1); return <li key={w.monday} data-now={i === 7 || undefined}><i><b style={{ height: Math.round(w.minutes / top * 100) + '%' }} /></i><small>{short(w.monday)}</small><em>{w.minutes}</em></li>; })}</ol>
        <p className="mood-meta">Tổng {trends.total} phiên, {trends.totalMinutes} phút.{trends.paired >= 3 && trends.before !== null && trends.after !== null ? ` Trước phiên, cảm xúc trung bình ${String(trends.before).replace('.', ',')}/5; sau phiên, mức bình yên ${String(trends.after).replace('.', ',')}/5 (${trends.paired} phiên có chấm cả hai).` : ''}</p>
        <ul className="records-plain money-break">{trends.byKind.map(k => <li key={k.kind}><span>{k.label} · {k.count} phiên</span><b>{k.minutes} phút{k.peace !== null ? ` · yên ${String(k.peace).replace('.', ',')}/5` : ''}</b></li>)}</ul>
        {trends.top && <p className="mood-meta">Bạn hay chọn nhất: {detailLabel({ kind: recent.find(r => r.data.detail === trends.top!.key)?.data.kind ?? 'breath', detail: trends.top.key, seconds: 0, moodBefore: null, peaceAfter: null })} ({trends.top.count} lần).</p>}
        <h3 className="peace-subhead">Những lần ghé gần đây</h3>
        <ul className="peace-recent">{recent.map(r => <li key={r.id}><span>{short(r.day!)}</span><span>{detailLabel(r.data)}<small>{KIND_LABELS[r.data.kind]} · {fmtMinutes(r.data.seconds)}</small></span><b>{r.data.peaceAfter ? PEACE_LABELS[r.data.peaceAfter] : '—'}</b></li>)}</ul>
      </> : <p className="mood-meta">Chưa có phiên nào. Xong mỗi phiên thở, thiền, phiên chủ đích hay âm thanh, app ghi thời lượng và mức bình yên bạn chấm.</p>}
      <p className="mood-meta">Chỉ lưu loại phiên, thời lượng, cảm xúc trước và mức bình yên sau. Điều bạn thả trôi không bao giờ được lưu.</p>
    </section>}

    {message && <p className="mood-feedback" role="status">{message}</p>}

    {rating && <LifeDialog title="Bạn thấy bình yên đến đâu?" onClose={() => log(rating, null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => log(rating, null)}>Bỏ qua, vẫn ghi phiên</button></div>}>
      <p className="life-caption">{KIND_LABELS[rating.kind]} · {fmtMinutes(Math.round(rating.seconds))}</p>
      <div className="peace-rating">{[1, 2, 3, 4, 5].map(v => <button type="button" key={v} onClick={() => log(rating, v)}><b>{v}</b><small>{PEACE_LABELS[v]}</small></button>)}</div>
    </LifeDialog>}
    {goalEdit !== undefined && <LifeDialog title="Mục tiêu phút bình yên mỗi tuần" onClose={() => setGoalEdit(undefined)} className="habits-sheet" footer={<div className="life-actions">{week.goal && <button type="button" className="life-secondary" onClick={() => { const r = mood.apply([calmSettingsChange({ weekGoal: null })]); setMessage(r.ok ? 'Đã bỏ mục tiêu tuần.' : r.reason); setGoalEdit(undefined); }}>Bỏ mục tiêu</button>}<button type="button" className="life-primary" disabled={!goalEdit} onClick={() => { const r = mood.apply([calmSettingsChange({ weekGoal: goalEdit! })]); setMessage(r.ok ? `Mục tiêu: ${goalEdit} phút mỗi tuần.` : r.reason); setGoalEdit(undefined); }}>Lưu</button></div>}>
      <div className="life-chips">{[30, 60, 90, 120, 150, 210].map(m => <button type="button" key={m} aria-pressed={goalEdit === m} className={goalEdit === m ? 'selected' : ''} onClick={() => setGoalEdit(m)}>{m} phút</button>)}</div>
      <p className="life-caption">Khoảng 10 phút mỗi ngày là 70 phút một tuần. Tuần bắt đầu từ thứ Hai.</p>
    </LifeDialog>}
    {quoteEdit !== null && <LifeDialog title="Câu chữ của bạn" onClose={() => setQuoteEdit(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-primary" disabled={!quoteEdit.trim() || myQuotes.length >= 60} onClick={() => { const r = mood.apply([quoteChange(quoteEdit)]); setMessage(r.ok ? 'Đã thêm câu.' : r.reason); if (r.ok) { setQuoteEdit(''); setQuoteIdx(CALM_QUOTES.length + myQuotes.length); } }}>Thêm</button></div>}>
      <label>Một câu giúp bạn dịu lại<textarea rows={3} maxLength={200} value={quoteEdit} onChange={e => setQuoteEdit(e.target.value)} placeholder="Từng bước một là đủ." /></label>
      {myQuotes.length > 0 && <ul className="peace-quotes">{myQuotes.map(q => <li key={q.id}><span>{q.text}</span><button type="button" className="coach-dismiss" aria-label="Xoá câu này" onClick={() => mood.apply([{ id: q.id, deleted: true }])}><Trash2 size={14} /></button></li>)}</ul>}
    </LifeDialog>}
    {cornerForm && <LifeDialog title="Lưu góc riêng" onClose={() => setCornerForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-primary" onClick={() => { const name = cornerForm.name.trim(); if (!name) { setCornerForm({ ...cornerForm, error: 'Đặt tên cho góc.' }); return; } if (myCorners.length >= 6) { setCornerForm({ ...cornerForm, error: 'Tối đa 6 góc riêng.' }); return; } const r = mood.apply([cornerChange(null, { name, sound: pick.sound, volume: pick.volume, breath: pick.breath, minutes: pick.minutes, ...(pick.sound2 ? { sound2: pick.sound2 } : {}), ...(pick.pad ? { pad: true as const } : {}) })]); if (r.ok) { setMessage(`Đã lưu góc “${name}”.`); setCornerForm(null); } else setCornerForm({ ...cornerForm, error: r.reason }); }}>Lưu</button></div>}>
      <label>Tên góc<input maxLength={40} value={cornerForm.name} placeholder="Trước khi ngủ, giờ nghỉ trưa…" onChange={e => setCornerForm({ ...cornerForm, name: e.target.value, error: '' })} /></label>
      <p className="life-caption">{CALM_SOUND_LABELS[pick.sound]} {pick.volume}% · {pick.minutes} phút</p>
      <fieldset className="life-scale"><legend>Bài thở đi kèm</legend><div className="life-chips">{BREATH_PATTERNS.map(p => <button type="button" key={p.key} aria-pressed={pick.breath === p.key} className={pick.breath === p.key ? 'selected' : ''} onClick={() => setPick({ ...pick, breath: p.key })}>{p.label}</button>)}</div></fieldset>
      {cornerForm.error && <p className="habits-error" role="alert">{cornerForm.error}</p>}
    </LifeDialog>}
    {full && sceneMeta && typeof document !== 'undefined' && createPortal(<div className="peace-full" role="dialog" aria-modal="true" aria-label="Toàn cảnh Bình Yên">
      <CalmSceneCanvas scene={sceneKey === 'auto' ? sceneMeta.sound : sceneKey} withCo big label={`Cảnh ${(sceneKey === 'auto' ? sceneMeta.label : SCENE_LABELS[sceneKey]).toLowerCase()}`} />
      <div className="peace-full-top"><span><strong>{sceneMeta.name}</strong><small>{sceneMeta.label} · còn {fmtClock(sceneMeta.minutes * 60 - scene.elapsed)}</small></span><button type="button" aria-label="Đóng toàn cảnh" onClick={() => setFull(false)}><X size={20} aria-hidden="true" /></button></div>
      <div className="peace-full-bottom"><SceneChips value={sceneKey} onPick={setSceneKey} /><button type="button" className="peace-full-stop" onClick={() => stopScene()}><Square size={15} aria-hidden="true" />Kết thúc phiên</button></div>
    </div>, document.body)}
    {step?.type === 'sleep' && typeof document !== 'undefined' && createPortal(<button type="button" className="peace-sleep-veil" onClick={() => endGuided(false)}><Moon size={22} aria-hidden="true" /><span>Chạm để dừng</span><small>còn {fmtClock(stepSeconds(step) - stepElapsed)}</small></button>, document.body)}
  </div>;
}
