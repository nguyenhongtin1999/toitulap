"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAccount } from "./account-provider";
import { deleteCollection, deleteMusic, listCollections, listMusic, musicDetails, saveCollections, saveMusic, type MusicCollection, type MusicTrack } from "../lib/music-library";

export type RepeatMode = "off" | "all" | "one";
type MusicContextValue = {
  tracks: MusicTrack[];
  collections: MusicCollection[];
  activeCollection: MusicCollection | null;
  current: MusicTrack | null;
  playing: boolean;
  time: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  loading: boolean;
  importing: boolean;
  error: string;
  addFiles: (files: FileList | null) => Promise<void>;
  removeTrack: (id: string) => Promise<void>;
  playTrack: (id: string, collectionId?: string) => void;
  playCollection: (id: string) => void;
  createCollection: (type: MusicCollection["type"], name: string) => Promise<string | null>;
  renameCollection: (id: string, name: string) => Promise<boolean>;
  removeCollection: (id: string) => Promise<boolean>;
  toggleCollectionTrack: (collectionId: string, trackId: string) => Promise<boolean>;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  clearError: () => void;
};

const MusicContext = createContext<MusicContextValue | null>(null);
export function useMusic() {
  const value = useContext(MusicContext);
  if (!value) throw new Error("MusicProvider is required");
  return value;
}

/** Trình phát trống cho trang xem thử ở Quản trị nội dung: không mở thư viện nhạc trên máy, không phát gì. */
export function SilentMusic({ children }: { children: ReactNode }) {
  const none = () => {}, no = async () => false;
  return <MusicContext.Provider value={{
    tracks: [], collections: [], activeCollection: null, current: null, playing: false, time: 0, duration: 0, volume: 1, muted: false, shuffle: false, repeat: "off", loading: false, importing: false, error: "",
    addFiles: async () => {}, removeTrack: async () => {}, playTrack: none, playCollection: none, createCollection: async () => null, renameCollection: no, removeCollection: no, toggleCollectionTrack: no, togglePlay: none, next: none, previous: none, seek: none, setVolume: none,
    toggleMute: none, toggleShuffle: none, cycleRepeat: none, clearError: none,
  }}>{children}</MusicContext.Provider>;
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const account = useAccount();
  const owner = account.isMember ? `member:${account.session.account?.id}` : "guest";
  const audioRef = useRef<HTMLAudioElement>(null);
  const urlRef = useRef("");
  const tracksRef = useRef<MusicTrack[]>([]);
  const collectionsRef = useRef<MusicCollection[]>([]);
  const activeCollectionIdRef = useRef("");
  const currentIdRef = useRef("");
  const historyRef = useRef<string[]>([]);
  const memoryIdsRef = useRef<Set<string>>(new Set());
  const shuffleRef = useRef(false);
  const repeatRef = useRef<RepeatMode>("off");
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [collections, setCollections] = useState<MusicCollection[]>([]);
  const [activeCollectionId, setActiveCollectionId] = useState("");
  const [currentId, setCurrentId] = useState("");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, updateVolume] = useState(.75);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const current = tracks.find((track) => track.id === currentId) ?? null;
  const activeCollection = collections.find((collection) => collection.id === activeCollectionId) ?? null;

  tracksRef.current = tracks;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;

  const attachTrack = useCallback((track: MusicTrack, preload = true) => {
    const audio = audioRef.current;
    if (!audio) return false;
    let nextUrl = "";
    try {
      nextUrl = URL.createObjectURL(track.blob);
      audio.pause();
      audio.preload = preload ? "metadata" : "none";
      audio.src = nextUrl;
      if (preload) audio.load();
    } catch {
      if (nextUrl) URL.revokeObjectURL(nextUrl);
      setPlaying(false);
      setError("Chưa mở được tệp nhạc này. Bạn có thể chọn bài khác hoặc thêm lại tệp.");
      return false;
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = nextUrl;
    currentIdRef.current = track.id;
    setCurrentId(track.id);
    setTime(0);
    setDuration(0);
    setPlaying(false);
    setError("");
    return true;
  }, []);

  const requestPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const failed = () => {
      setPlaying(false);
      setError("Chưa phát được bài này. Hãy chạm Phát lần nữa hoặc thử tệp khác.");
    };
    try { void audio.play()?.catch(failed); } catch { failed(); }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setHydrated(false);
    memoryIdsRef.current.clear();
    try {
      const saved = JSON.parse(localStorage.getItem(`ttl-music-preferences:${owner}`) || "{}");
      if (typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 1) updateVolume(saved.volume);
      if (typeof saved.muted === "boolean") setMuted(saved.muted);
      if (typeof saved.shuffle === "boolean") setShuffle(saved.shuffle);
      if (["off", "all", "one"].includes(saved.repeat)) setRepeat(saved.repeat);
    } catch { /* Browser storage may be unavailable; audio still works. */ }
    void Promise.all([listMusic(owner), listCollections(owner)]).then(([savedTracks, savedCollections]) => {
      if (!active) return;
      tracksRef.current = savedTracks;
      setTracks(savedTracks);
      collectionsRef.current = savedCollections;
      setCollections(savedCollections);
      let selected = "";
      try { selected = JSON.parse(localStorage.getItem(`ttl-music-preferences:${owner}`) || "{}").currentId || ""; } catch { /* Use first track. */ }
      const track = savedTracks.find((item) => item.id === selected) ?? savedTracks[0];
      // Restoring the library must not decode a possibly large file during startup.
      // A direct tap on Play lets the browser load audio when it is actually needed.
      if (track) attachTrack(track, false);
      setLoading(false);
      setHydrated(true);
    }).catch(() => {
      if (!active) return;
      setError("Chưa mở được thư viện nhạc trên thiết bị này.");
      setLoading(false);
      setHydrated(true);
    });
    return () => { active = false; audioRef.current?.pause(); if (urlRef.current) URL.revokeObjectURL(urlRef.current); };
  }, [owner, attachTrack]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(`ttl-music-preferences:${owner}`, JSON.stringify({ currentId, volume, muted, shuffle, repeat })); } catch { /* Playback does not depend on preferences. */ }
  }, [owner, hydrated, currentId, volume, muted, shuffle, repeat]);

  const playTrack = useCallback((id: string, collectionId = "") => {
    const track = tracksRef.current.find((item) => item.id === id);
    if (!track) return;
    activeCollectionIdRef.current = collectionId;
    setActiveCollectionId(collectionId);
    if (currentIdRef.current !== id && currentIdRef.current) historyRef.current.push(currentIdRef.current);
    if (historyRef.current.length > 100) historyRef.current.shift();
    if ((currentIdRef.current !== id || !audioRef.current?.src) && !attachTrack(track)) return;
    requestPlay();
  }, [attachTrack, requestPlay]);

  const playCollection = useCallback((id: string) => {
    const collection = collectionsRef.current.find((item) => item.id === id);
    const firstId = collection?.trackIds.find((trackId) => tracksRef.current.some((track) => track.id === trackId));
    if (firstId) playTrack(firstId, id);
  }, [playTrack]);

  const updateCollections = useCallback((updated: MusicCollection[]) => {
    collectionsRef.current = updated;
    setCollections(updated);
  }, []);

  const createCollection = useCallback(async (type: MusicCollection["type"], rawName: string) => {
    const name = rawName.trim().slice(0, 60);
    if (!name) { setError("Hãy đặt tên cho bộ sưu tập."); return null; }
    if (collectionsRef.current.some((item) => item.type === type && item.name.toLocaleLowerCase("vi") === name.toLocaleLowerCase("vi"))) {
      setError("Tên này đã có trong thư viện. Hãy chọn tên khác."); return null;
    }
    const collection: MusicCollection = { id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, owner, type, name, trackIds: [], createdAt: Date.now() };
    try {
      await saveCollections([collection]);
      updateCollections([...collectionsRef.current, collection]);
      setError("");
      return collection.id;
    } catch { setError("Chưa lưu được bộ sưu tập. Hãy kiểm tra dung lượng trình duyệt."); return null; }
  }, [owner, updateCollections]);

  const renameCollection = useCallback(async (id: string, rawName: string) => {
    const original = collectionsRef.current.find((item) => item.id === id);
    const name = rawName.trim().slice(0, 60);
    if (!original || !name) { setError("Hãy nhập tên hợp lệ."); return false; }
    if (collectionsRef.current.some((item) => item.id !== id && item.type === original.type && item.name.toLocaleLowerCase("vi") === name.toLocaleLowerCase("vi"))) {
      setError("Tên này đã có trong thư viện. Hãy chọn tên khác."); return false;
    }
    try {
      await saveCollections([{ ...original, name }]);
      updateCollections(collectionsRef.current.map((item) => item.id === id ? { ...item, name } : item));
      setError(""); return true;
    } catch { setError("Chưa đổi được tên bộ sưu tập."); return false; }
  }, [updateCollections]);

  const removeCollection = useCallback(async (id: string) => {
    try {
      await deleteCollection(id);
      updateCollections(collectionsRef.current.filter((item) => item.id !== id));
      if (activeCollectionIdRef.current === id) { activeCollectionIdRef.current = ""; setActiveCollectionId(""); }
      setError(""); return true;
    } catch { setError("Chưa xóa được bộ sưu tập."); return false; }
  }, [updateCollections]);

  const toggleCollectionTrack = useCallback(async (collectionId: string, trackId: string) => {
    const collection = collectionsRef.current.find((item) => item.id === collectionId);
    if (!collection || !tracksRef.current.some((track) => track.id === trackId)) return false;
    const includes = collection.trackIds.includes(trackId);
    const updated = collectionsRef.current.map((item) => {
      if (item.id === collectionId) return { ...item, trackIds: includes ? item.trackIds.filter((id) => id !== trackId) : [...item.trackIds, trackId] };
      if (!includes && collection.type === "album" && item.type === "album" && item.trackIds.includes(trackId)) return { ...item, trackIds: item.trackIds.filter((id) => id !== trackId) };
      return item;
    });
    try {
      await saveCollections(updated.filter((item, index) => item !== collectionsRef.current[index]));
      updateCollections(updated);
      if (activeCollectionIdRef.current && !updated.find((item) => item.id === activeCollectionIdRef.current)?.trackIds.includes(currentIdRef.current)) {
        activeCollectionIdRef.current = "";
        setActiveCollectionId("");
      }
      setError(""); return true;
    } catch { setError("Chưa cập nhật được bài hát trong bộ sưu tập."); return false; }
  }, [updateCollections]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) { audio.pause(); return; }
    if (!audio.src && tracksRef.current[0] && !attachTrack(tracksRef.current[0])) return;
    if (audio.src) requestPlay();
  }, [attachTrack, requestPlay]);

  const advance = useCallback((fromEnd: boolean) => {
    const collection = collectionsRef.current.find((item) => item.id === activeCollectionIdRef.current);
    let list = collection ? collection.trackIds.map((id) => tracksRef.current.find((track) => track.id === id)).filter((track): track is MusicTrack => Boolean(track)) : tracksRef.current;
    if (!list.length && collection) { activeCollectionIdRef.current = ""; setActiveCollectionId(""); list = tracksRef.current; }
    if (!list.length) return;
    const index = list.findIndex((item) => item.id === currentIdRef.current);
    let nextIndex: number;
    if (shuffleRef.current && list.length > 1) {
      nextIndex = Math.floor(Math.random() * (list.length - 1));
      if (nextIndex >= index && index >= 0) nextIndex++;
    } else {
      nextIndex = index + 1;
      if (nextIndex >= list.length) {
        if (fromEnd && repeatRef.current === "off") { setPlaying(false); return; }
        nextIndex = 0;
      }
    }
    if (currentIdRef.current && list[nextIndex].id !== currentIdRef.current) historyRef.current.push(currentIdRef.current);
    if (historyRef.current.length > 100) historyRef.current.shift();
    if (!attachTrack(list[nextIndex])) return;
    requestPlay();
  }, [attachTrack, requestPlay]);

  const previous = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) { audio.currentTime = 0; setTime(0); return; }
    const collection = collectionsRef.current.find((item) => item.id === activeCollectionIdRef.current);
    let list = collection ? collection.trackIds.map((id) => tracksRef.current.find((track) => track.id === id)).filter((track): track is MusicTrack => Boolean(track)) : tracksRef.current;
    if (!list.length && collection) { activeCollectionIdRef.current = ""; setActiveCollectionId(""); list = tracksRef.current; }
    if (!list.length) return;
    const remembered = historyRef.current.pop();
    const index = list.findIndex((item) => item.id === currentIdRef.current);
    const track = list.find((item) => item.id === remembered) ?? list[(index - 1 + list.length) % list.length];
    if (!attachTrack(track)) return;
    requestPlay();
  }, [attachTrack, requestPlay]);

  const addFiles = useCallback(async (files: FileList | null) => {
    if (!files?.length) return;
    const picked = Array.from(files);
    const valid = picked.filter((file) => (file.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg|oga|flac|webm|opus)$/i.test(file.name)) && file.size > 0 && file.size <= 150 * 1024 * 1024);
    if (!valid.length) { setError("Chọn tệp âm thanh hợp lệ, tối đa 150 MB mỗi bài."); return; }
    setImporting(true);
    setError("");
    const added: MusicTrack[] = valid.map((file, index) => ({ id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${index}-${Math.random()}`, owner, ...musicDetails(file.name), blob: file, addedAt: Date.now() + index }));
    try {
      await saveMusic(added);
      const updated = [...tracksRef.current, ...added];
      tracksRef.current = updated;
      setTracks(updated);
      if (!currentIdRef.current) attachTrack(added[0]);
      if (valid.length !== picked.length) setError("Một số tệp không phải âm thanh hoặc vượt quá 150 MB đã được bỏ qua.");
    } catch {
      for (const track of added) memoryIdsRef.current.add(track.id);
      const updated = [...tracksRef.current, ...added];
      tracksRef.current = updated;
      setTracks(updated);
      if (!currentIdRef.current) attachTrack(added[0]);
      setError("Vẫn có thể phát nhạc trong phiên này, nhưng trình duyệt chưa lưu được tệp. Hãy kiểm tra dung lượng thiết bị.");
    } finally { setImporting(false); }
  }, [owner, attachTrack]);

  const removeTrack = useCallback(async (id: string) => {
    try {
      const memoryOnly = memoryIdsRef.current.has(id);
      if (!memoryOnly) await deleteMusic(id);
      const changedCollections = collectionsRef.current.filter((item) => item.trackIds.includes(id)).map((item) => ({ ...item, trackIds: item.trackIds.filter((trackId) => trackId !== id) }));
      if (memoryOnly && changedCollections.length) await saveCollections(changedCollections);
      memoryIdsRef.current.delete(id);
      const updated = tracksRef.current.filter((item) => item.id !== id);
      tracksRef.current = updated;
      setTracks(updated);
      updateCollections(collectionsRef.current.map((item) => item.trackIds.includes(id) ? { ...item, trackIds: item.trackIds.filter((trackId) => trackId !== id) } : item));
      historyRef.current = historyRef.current.filter((item) => item !== id);
      if (currentIdRef.current === id) {
        const audio = audioRef.current;
        audio?.pause();
        audio?.removeAttribute("src");
        audio?.load();
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = "";
        currentIdRef.current = "";
        setCurrentId("");
        setTime(0);
        setDuration(0);
        setPlaying(false);
        const collection = collectionsRef.current.find((item) => item.id === activeCollectionIdRef.current);
        const next = collection?.trackIds.map((trackId) => updated.find((track) => track.id === trackId)).find((track) => track !== undefined);
        if (!next && collection) { activeCollectionIdRef.current = ""; setActiveCollectionId(""); }
        if (next ?? updated[0]) attachTrack((next ?? updated[0])!);
      }
    } catch { setError("Chưa xóa được bài hát. Vui lòng thử lại."); }
  }, [attachTrack, updateCollections]);

  const seek = (seconds: number) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.duration)) { audio.currentTime = Math.max(0, Math.min(seconds, audio.duration)); setTime(audio.currentTime); }
  };
  const setVolume = (value: number) => { updateVolume(value); if (value > 0) setMuted(false); };
  const cycleRepeat = () => setRepeat((value) => value === "off" ? "all" : value === "all" ? "one" : "off");

  useEffect(() => {
    let session: MediaSession | undefined;
    try { session = navigator.mediaSession; } catch { return; }
    if (!session) return;
    // Media Session support is partial in some browsers / embedded views.
    // Lock-screen integration must never prevent the application from loading.
    try {
      if (!current) session.metadata = null;
      else if (typeof MediaMetadata === "function") session.metadata = new MediaMetadata({ title: current.title, artist: current.artist, album: activeCollection?.type === "album" ? activeCollection.name : "Tôi Tự Lập" });
    } catch { /* Playback still works without lock-screen metadata. */ }
    try { session.playbackState = playing ? "playing" : current ? "paused" : "none"; } catch { /* Optional native integration. */ }
    const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", requestPlay], ["pause", () => audioRef.current?.pause()], ["previoustrack", previous], ["nexttrack", () => advance(false)],
      ["seekto", (details) => { if (typeof details.seekTime === "number") seek(details.seekTime); }],
    ];
    for (const [action, handler] of actions) { try { session.setActionHandler(action, handler); } catch { /* Not supported on every browser. */ } }
    return () => { for (const [action] of actions) { try { session.setActionHandler(action, null); } catch { /* Ignore unsupported actions. */ } } };
  }, [current, activeCollection, playing, requestPlay, previous, advance]);

  return <MusicContext.Provider value={{
    tracks, collections, activeCollection, current, playing, time, duration, volume, muted, shuffle, repeat, loading, importing, error,
    addFiles, removeTrack, playTrack, playCollection, createCollection, renameCollection, removeCollection, toggleCollectionTrack, togglePlay, next: () => advance(false), previous, seek, setVolume,
    toggleMute: () => setMuted((value) => !value), toggleShuffle: () => setShuffle((value) => !value),
    cycleRepeat, clearError: () => setError(""),
  }}>
    {children}
    <audio ref={audioRef} preload="metadata" onLoadedMetadata={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
      onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => {
        if (repeatRef.current === "one") { if (audioRef.current) audioRef.current.currentTime = 0; requestPlay(); }
        else advance(true);
      }} onError={() => { if (audioRef.current?.getAttribute("src")) setError("Tệp này không phát được trên trình duyệt hiện tại."); }} />
  </MusicContext.Provider>;
}
