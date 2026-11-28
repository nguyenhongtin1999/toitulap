"use client";

import { useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Check, ChevronLeft, Disc3, Library, ListMusic, Music2, Pause, Pencil, Play, Plus, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { useMusic } from "./music-provider";
import type { MusicCollection } from "../lib/music-library";

function stamp(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}
type LibraryTab = "songs" | MusicCollection["type"];

export function ControlMusicPlayer({initialLibraryOpen=false}:{initialLibraryOpen?:boolean}={}) {
  const music = useMusic();
  const input = useRef<HTMLInputElement>(null);
  const [libraryOpen, setLibraryOpen] = useState(initialLibraryOpen);
  const [tab, setTab] = useState<LibraryTab>("songs");
  const [selectedId, setSelectedId] = useState("");
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [editingTracks, setEditingTracks] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const selected = music.collections.find((item) => item.id === selectedId && item.type === tab);
  const selectedTracks = selected?.trackIds.map((id) => music.tracks.find((track) => track.id === id)).filter((track) => track !== undefined) ?? [];
  const repeatLabel = music.repeat === "one" ? "Lặp một bài" : music.repeat === "all" ? "Lặp danh sách" : "Không lặp";

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (tab === "songs") return;
    const id = await music.createCollection(tab, draft);
    if (id) { setSelectedId(id); setDraft(""); setCreating(false); }
  };
  const rename = async (event: FormEvent) => {
    event.preventDefault();
    if (selected && await music.renameCollection(selected.id, draft)) { setRenaming(false); setDraft(""); }
  };
  const changeTab = (next: LibraryTab) => {
    setTab(next); setSelectedId(""); setCreating(false); setRenaming(false); setConfirmDelete(false); setEditingTracks(false); setDraft("");
  };

  return <section className="cc-music cc-glass" aria-label="Máy phát nhạc">
    <div className="cc-music-top">
      <div><Music2 size={16} /><span>MÁY PHÁT NHẠC</span></div>
      <div className="cc-music-actions">
        <button type="button" className="cc-music-add" onClick={() => input.current?.click()} aria-label="Thêm bài hát từ thiết bị" disabled={music.importing || music.loading}><Plus size={16} /><span>Thêm bài</span></button>
        <button type="button" className={"cc-music-library-button " + (libraryOpen ? "open" : "")} onClick={() => setLibraryOpen((value) => !value)} aria-expanded={libraryOpen} aria-controls="cc-music-library"><Library size={16} /><span>Thư viện</span></button>
      </div>
      <input ref={input} className="cc-music-file" type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.webm,.opus" multiple tabIndex={-1} aria-label="Chọn tệp nhạc" onChange={(event) => { void music.addFiles(event.target.files); event.target.value = ""; }} />
    </div>

    <div className="cc-music-record">
      <div className={"cc-music-art " + (music.playing ? "playing" : "")} aria-hidden="true"><span><Music2 size={20} /></span></div>
      <div className="cc-music-caption"><span>{music.activeCollection ? (music.activeCollection.type === "album" ? "ALBUM" : "PLAYLIST") + " · " + music.activeCollection.name : music.playing ? "ĐANG PHÁT" : "NHẠC CỦA BẠN"}</span><strong title={music.current?.title}>{music.current?.title ?? "Chưa có bài hát"}</strong><small title={music.current?.artist}>{music.current?.artist ?? "Thêm nhạc để bắt đầu"}</small></div>
      {music.tracks.length > 0 && <span className="cc-music-track-number">{music.tracks.findIndex((item) => item.id === music.current?.id) + 1}/{music.tracks.length}</span>}
    </div>

    <div className="cc-music-progress">
      <input type="range" min="0" max={Math.max(music.duration, 1)} step="0.1" value={Math.min(music.time, Math.max(music.duration, 1))} disabled={!music.duration} onChange={(event) => music.seek(Number(event.target.value))} aria-label="Tua bài hát" style={{ "--music-progress": (music.duration ? (music.time / music.duration) * 100 : 0) + "%" } as CSSProperties} />
      <div><span>{stamp(music.time)}</span><span>{stamp(music.duration)}</span></div>
    </div>

    <div className="cc-music-controls" role="group" aria-label="Điều khiển nhạc">
      <button type="button" className={music.shuffle ? "selected" : ""} onClick={music.toggleShuffle} aria-label={music.shuffle ? "Tắt phát ngẫu nhiên" : "Bật phát ngẫu nhiên"} aria-pressed={music.shuffle}><Shuffle size={18} /></button>
      <button type="button" onClick={music.previous} disabled={!music.tracks.length} aria-label="Bài trước"><SkipBack size={20} fill="currentColor" /></button>
      <button type="button" className="cc-music-play" onClick={music.togglePlay} disabled={!music.tracks.length} aria-label={music.playing ? "Tạm dừng nhạc" : "Phát nhạc"}>{music.playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button>
      <button type="button" onClick={music.next} disabled={!music.tracks.length} aria-label="Bài tiếp theo"><SkipForward size={20} fill="currentColor" /></button>
      <button type="button" className={music.repeat === "off" ? "" : "selected"} onClick={music.cycleRepeat} aria-label={repeatLabel} title={repeatLabel}>{music.repeat === "one" ? <Repeat1 size={18} /> : <Repeat size={18} />}</button>
    </div>

    {libraryOpen && <div className="cc-music-library" id="cc-music-library">
      <div className="cc-music-library-head"><strong>Thư viện của bạn</strong><div className="cc-music-volume"><button type="button" onClick={music.toggleMute} aria-label={music.muted ? "Bật âm thanh" : "Tắt âm thanh"}>{music.muted || music.volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}</button><input type="range" min="0" max="1" step=".01" value={music.volume} onChange={(event) => music.setVolume(Number(event.target.value))} aria-label="Âm lượng nhạc" style={{ "--music-progress": music.volume * 100 + "%" } as CSSProperties} /></div></div>
      <div className="cc-music-tabs" role="tablist" aria-label="Loại nhạc">
        {([{ id: "songs", label: "Bài hát" }, { id: "playlist", label: "Playlist" }, { id: "album", label: "Album" }] as const).map(({ id, label }) => <button type="button" role="tab" aria-selected={tab === id} key={id} className={tab === id ? "active" : ""} onClick={() => changeTab(id)}>{label}<span>{id === "songs" ? music.tracks.length : music.collections.filter((item) => item.type === id).length}</span></button>)}
      </div>

      {tab === "songs" ? <div className="cc-music-list" role="tabpanel" aria-label="Bài hát">
        {music.tracks.length ? music.tracks.map((track, index) => <div className={track.id === music.current?.id ? "active" : ""} key={track.id}><button type="button" onClick={() => music.playTrack(track.id)} aria-label={"Phát " + track.title}><span className="cc-music-row-icon">{track.id === music.current?.id && music.playing ? <Music2 size={15} /> : String(index + 1).padStart(2, "0")}</span><span><strong>{track.title}</strong><small>{track.artist}</small></span></button><button type="button" className="cc-music-remove" onClick={() => void music.removeTrack(track.id)} aria-label={"Xóa " + track.title + " khỏi thư viện"} title="Xóa bài hát"><Trash2 size={16} /></button></div>) : <p className="cc-music-hint">Chạm “Thêm bài” để nhập nhạc từ thiết bị.</p>}
      </div> : <div role="tabpanel" aria-label={tab === "album" ? "Album" : "Playlist"}>
        {selected ? <>
          <div className="cc-music-collection-head"><button type="button" onClick={() => { setSelectedId(""); setRenaming(false); setEditingTracks(false); setConfirmDelete(false); }} aria-label="Quay lại danh sách"><ChevronLeft size={17} /></button><span>{selected.type === "album" ? <Disc3 size={18} /> : <ListMusic size={18} />}<strong>{selected.name}</strong><small>{selectedTracks.length} bài</small></span></div>
          {renaming ? <form className="cc-music-form" onSubmit={rename}><input aria-label="Tên bộ sưu tập mới" autoFocus maxLength={60} value={draft} onChange={(event) => setDraft(event.target.value)} /><button type="submit">Lưu</button><button type="button" aria-label="Hủy đổi tên" onClick={() => setRenaming(false)}><X size={17} /></button></form> : <div className="cc-music-collection-actions"><button type="button" onClick={() => music.playCollection(selected.id)} disabled={!selectedTracks.length}><Play size={15} fill="currentColor" /> Phát tất cả</button><button type="button" onClick={() => setEditingTracks((value) => !value)} aria-expanded={editingTracks}>{editingTracks ? <Check size={15} /> : <Plus size={15} />} {editingTracks ? "Xong" : "Chọn bài"}</button><button type="button" onClick={() => { setDraft(selected.name); setRenaming(true); }} aria-label="Đổi tên" title="Đổi tên"><Pencil size={16} /></button><button type="button" onClick={() => setConfirmDelete(true)} aria-label="Xóa bộ sưu tập" title="Xóa bộ sưu tập"><Trash2 size={16} /></button></div>}
          {confirmDelete && <div className="cc-music-confirm"><span>Xóa {selected.type === "album" ? "album" : "playlist"} “{selected.name}”? Bài hát vẫn ở thư viện.</span><button type="button" onClick={async () => { if (await music.removeCollection(selected.id)) { setSelectedId(""); setConfirmDelete(false); } }}>Xóa</button><button type="button" onClick={() => setConfirmDelete(false)}>Hủy</button></div>}
          <div className="cc-music-list">{(editingTracks ? music.tracks : selectedTracks).map((track) => {
            const included = selected.trackIds.includes(track.id);
            return <div className={track.id === music.current?.id ? "active" : ""} key={track.id}>{editingTracks ? <button type="button" onClick={() => void music.toggleCollectionTrack(selected.id, track.id)} aria-label={(included ? "Bỏ " : "Thêm ") + track.title + (included ? " khỏi " : " vào ") + selected.name} aria-pressed={included}><span className={"cc-music-check " + (included ? "checked" : "")}>{included && <Check size={13} />}</span><span><strong>{track.title}</strong><small>{track.artist}</small></span></button> : <button type="button" onClick={() => music.playTrack(track.id, selected.id)} aria-label={"Phát " + track.title}><span className="cc-music-row-icon">{track.id === music.current?.id && music.playing ? <Music2 size={15} /> : <Play size={13} />}</span><span><strong>{track.title}</strong><small>{track.artist}</small></span></button>}</div>;
          })}{!(editingTracks ? music.tracks : selectedTracks).length && <p className="cc-music-hint">{editingTracks ? "Thêm bài hát vào thư viện trước." : "Chọn bài để đưa vào bộ sưu tập này."}</p>}</div>
        </> : <>
          <div className="cc-music-collections">{music.collections.filter((item) => item.type === tab).map((item) => <button type="button" key={item.id} onClick={() => setSelectedId(item.id)}><span className="cc-music-collection-art">{tab === "album" ? <Disc3 size={21} /> : <ListMusic size={21} />}</span><span><strong>{item.name}</strong><small>{item.trackIds.filter((id) => music.tracks.some((track) => track.id === id)).length} bài hát</small></span><Play size={15} /></button>)}</div>
          {!creating ? <button type="button" className="cc-music-new" onClick={() => { setCreating(true); setDraft(""); }}><Plus size={17} /> Tạo {tab === "album" ? "album" : "playlist"}</button> : <form className="cc-music-form" onSubmit={create}><input aria-label={"Tên " + (tab === "album" ? "album" : "playlist")} placeholder={tab === "album" ? "Tên album" : "Tên playlist"} autoFocus maxLength={60} value={draft} onChange={(event) => setDraft(event.target.value)} /><button type="submit">Tạo</button><button type="button" aria-label="Hủy tạo" onClick={() => setCreating(false)}><X size={17} /></button></form>}
          {!music.collections.some((item) => item.type === tab) && !creating && <p className="cc-music-hint">Sắp xếp những bài hát yêu thích theo cách của bạn.</p>}
        </>}
      </div>}
      <p className="cc-music-storage">Nhạc và bộ sưu tập được lưu trên trình duyệt này theo tài khoản đang dùng.</p>
    </div>}
    {music.importing && <p className="cc-music-message" role="status">Đang lưu nhạc trên thiết bị…</p>}
    {music.error && <p className="cc-music-message error" role="alert">{music.error}<button type="button" onClick={music.clearError} aria-label="Đóng thông báo">×</button></p>}
  </section>;
}
