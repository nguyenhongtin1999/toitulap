"use client";

import { useState, type CSSProperties } from "react";
import { ChevronUp, ListMusic, Music2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { useMusic } from "./music-provider";
import type { MusicTrack } from "../lib/music-library";
import { IslandWindow } from "./island-window";

function stamp(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export function IslandMusic({ music, track, expanded, onToggle }: {
  music: ReturnType<typeof useMusic>;
  track: MusicTrack;
  expanded: boolean;
  onToggle: () => void;
}) {
  const [queueOpen, setQueueOpen] = useState(false);
  const queue = music.activeCollection
    ? music.activeCollection.trackIds.map((id) => music.tracks.find((item) => item.id === id)).filter((item) => item !== undefined)
    : music.tracks;
  const progress = music.duration ? Math.min(100, (music.time / music.duration) * 100) : 0;

  return <div className={"dynamic-island island-music island-tone-yellow oco-panel" + (expanded ? " expanded music-expanded" : "") + (queueOpen && expanded ? " music-queue-open" : "")} role="region" aria-label="Dynamic Island · Máy phát nhạc">
    <IslandWindow scene="music" />
    <button type="button" className="island-primary" onClick={() => { if (expanded) setQueueOpen(false); onToggle(); }} aria-expanded={expanded} aria-controls={expanded ? "island-music-panel" : undefined} aria-label={(expanded ? "Thu gọn máy phát nhạc" : "Mở máy phát nhạc") + ": " + track.title}>
      {expanded ? <span className="island-music-head">
        <span className="island-music-meta"><small>{music.playing ? "ĐANG PHÁT" : "ĐÃ TẠM DỪNG"}{music.activeCollection ? " · " + music.activeCollection.name : ""}</small><strong title={track.title}>{track.title}</strong><span title={track.artist}>{track.artist}</span></span>
        <ChevronUp className="island-music-chevron" size={15} aria-hidden="true" />
      </span> : <span className="island-music-compact"><span className="island-music-title">{track.title}</span><span className="island-music-bars active" aria-hidden="true"><i /><i /><i /><i /></span></span>}
    </button>
    {expanded && <div className="island-music-panel" id="island-music-panel">
      <div className="island-music-seek">
        <input type="range" min={0} max={Math.max(music.duration, 1)} step="0.1" value={Math.min(music.time, Math.max(music.duration, 1))} disabled={!music.duration} onChange={(event) => music.seek(Number(event.target.value))} aria-label="Tua bài hát trong Dynamic Island" style={{ "--music-fill": progress + "%" } as CSSProperties} />
        <span><small>{stamp(music.time)}</small><small>{stamp(music.duration)}</small></span>
      </div>
      <div className="island-music-controls" role="group" aria-label="Điều khiển nhạc trong Dynamic Island">
        <button type="button" className={music.shuffle ? "selected" : ""} onClick={music.toggleShuffle} aria-label={music.shuffle ? "Tắt phát ngẫu nhiên" : "Bật phát ngẫu nhiên"} aria-pressed={music.shuffle}><Shuffle size={18} /></button>
        <button type="button" onClick={music.previous} aria-label="Bài trước"><SkipBack size={21} fill="currentColor" /></button>
        <button type="button" className="island-music-play" onClick={music.togglePlay} aria-label={music.playing ? "Tạm dừng nhạc" : "Tiếp tục phát nhạc"}>{music.playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}</button>
        <button type="button" onClick={music.next} aria-label="Bài tiếp theo"><SkipForward size={21} fill="currentColor" /></button>
        <button type="button" className={music.repeat === "off" ? "" : "selected"} onClick={music.cycleRepeat} aria-label={music.repeat === "one" ? "Lặp một bài" : music.repeat === "all" ? "Lặp danh sách" : "Không lặp"}>{music.repeat === "one" ? <Repeat1 size={18} /> : <Repeat size={18} />}</button>
      </div>
      <div className="island-music-bottom">
        <div className="island-music-volume"><button type="button" onClick={music.toggleMute} aria-label={music.muted ? "Bật âm thanh" : "Tắt âm thanh"}>{music.muted || music.volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}</button><input type="range" min={0} max={1} step=".01" value={music.volume} onChange={(event) => music.setVolume(Number(event.target.value))} aria-label="Âm lượng nhạc trong Dynamic Island" style={{ "--music-fill": music.volume * 100 + "%" } as CSSProperties} /></div>
        <button type="button" className={"island-music-queue-toggle" + (queueOpen ? " active" : "")} onClick={() => setQueueOpen((value) => !value)} aria-expanded={queueOpen} aria-controls={queueOpen ? "island-music-queue" : undefined}><ListMusic size={17} /><span>Danh sách · {queue.length}</span></button>
      </div>
      {queueOpen && <div className="island-music-queue" id="island-music-queue"><span>{music.activeCollection ? (music.activeCollection.type === "album" ? "ALBUM · " : "PLAYLIST · ") + music.activeCollection.name : "BÀI HÁT CỦA BẠN"}</span><div>{queue.map((item, index) => <button type="button" key={item.id} className={item.id === track.id ? "current" : ""} onClick={() => music.playTrack(item.id, music.activeCollection?.id)} aria-label={"Phát " + item.title}><small>{item.id === track.id && music.playing ? <Music2 size={14} /> : String(index + 1).padStart(2, "0")}</small><span><strong>{item.title}</strong><em>{item.artist}</em></span></button>)}</div></div>}
    </div>}
  </div>;
}
