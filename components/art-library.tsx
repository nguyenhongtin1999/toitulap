"use client";
// Mục Hình minh hoạ ở Quản trị nội dung: kho hình tạo mới trong lúc làm mẫu (lib/art-library.ts), tìm theo tên, mã hoặc số mẫu, xem lớn trên nền tùy chọn và lưu về máy.
// Bản lớn không có viền. Viền trắng vẽ ngay trên máy khi cần, nên một tệp dùng được cho cả hai kiểu, và tệp lưu về là PNG nền trong suốt.
import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, LockKeyhole, Search, Shapes, Sticker, X } from "lucide-react";
import { ART_GROUPS, ART_LIBRARY, artFileName, artLarge, artSmall, searchArt, type ArtGroup, type ArtPiece } from "../lib/art-library";
import { EDITORIAL_APP_HOME } from "../lib/editorial-session";
import "../app/art-library.css";

type Back = "tone" | "white" | "dark";
const BACKS = [{ id: "tone", label: "Nền màu" }, { id: "white", label: "Trắng" }, { id: "dark", label: "Tối" }] as const;
const has = (piece: ArtPiece, mark: ArtPiece["marks"][number]) => piece.marks.includes(mark);
/** Hình có nền trong suốt thì mới đổi nền và thêm viền được. */
const loose = (piece: ArtPiece) => !has(piece, "scene") && !has(piece, "tile");
const toneOf = ({ tone }: ArtPiece) => tone.startsWith("#") ? { "data-tone": "own", style: { backgroundColor: tone } } : { "data-tone": tone || undefined };
/** Dưới hình nhỏ chỉ ghi vài số đầu cho vừa một dòng; xem lớn thì ghi đủ. */
export const madeFor = ({ from }: ArtPiece, show = Infinity) => `Mẫu ${from.length > show + 1 ? `${from.slice(0, show).join(", ")}…` : from.join(", ")}`;
/** Bề rộng viền trắng, bằng 2,1% cạnh dài của hình như ở các mẫu, và khoảng chừa thêm mỗi bên cho viền. */
const edgeOf = (width: number, height: number) => Math.max(width, height) * .021;
const roomOf = (width: number, height: number) => Math.ceil(edgeOf(width, height)) + 2;

/** Viền trắng: in bóng trắng ngà của hình ra chung quanh rồi đặt hình lên trên, nên lỗ hở bên trong vẫn hở. */
async function drawArt(piece: ArtPiece, rim: boolean) {
  const image = new Image();
  image.src = artLarge(piece);
  await image.decode();
  const width = image.naturalWidth, height = image.naturalHeight, edge = rim ? edgeOf(width, height) : 0, room = rim ? roomOf(width, height) : 0;
  const sheet = (wide: number, high: number) => { const canvas = document.createElement("canvas"); canvas.width = wide; canvas.height = high; const pen = canvas.getContext("2d"); if (!pen) throw new Error("canvas"); return { canvas, pen }; };
  const { canvas, pen } = sheet(width + room * 2, height + room * 2);
  if (rim) {
    const shade = sheet(width, height);
    shade.pen.drawImage(image, 0, 0);
    shade.pen.globalCompositeOperation = "source-in";
    shade.pen.fillStyle = "#fffdf7";
    shade.pen.fillRect(0, 0, width, height);
    for (let step = 0; step < 36; step++) pen.drawImage(shade.canvas, room + Math.cos(step * Math.PI / 18) * edge, room + Math.sin(step * Math.PI / 18) * edge);
  }
  pen.drawImage(image, room, room);
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("png");
  return { file: new File([blob], artFileName(piece), { type: "image/png" }), width: canvas.width, height: canvas.height };
}
type Drawn = { key: string; url: string; file: File; width: number; height: number };

function ArtViewer({ pieces, index, back, onIndex, onBack, onClose }: { pieces: readonly ArtPiece[]; index: number; back: Back; onIndex: (next: number) => void; onBack: (next: Back) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null), from = useRef<number | null>(null);
  const piece = pieces[index], total = pieces.length, free = loose(piece), tile = has(piece, "tile");
  const [rims, setRims] = useState<Record<string, boolean>>({}), [drawn, setDrawn] = useState<Drawn | null>(null), [failed, setFailed] = useState(""), [attempt, setAttempt] = useState(0), [said, setSaid] = useState("");
  const rim = free && (rims[piece.code] ?? has(piece, "rim")), key = `${piece.code}|${rim}`, ready = drawn?.key === key ? drawn : null, room = rim ? roomOf(piece.width, piece.height) * 2 : 0;
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    title.current?.focus();
  }, []);
  // Vẽ sẵn ngay khi mở hình: iPhone chỉ cho gửi ảnh trong đúng cú chạm, không chờ vẽ xong được.
  useEffect(() => {
    let live = true, url = "";
    drawArt(piece, rim).then(result => { if (!live) return; url = URL.createObjectURL(result.file); setFailed(""); setDrawn({ key, url, ...result }); }, () => { if (live) setFailed(key); });
    return () => { live = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 400); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key gom đủ hình và viền; attempt là lượt bấm Thử lại
  }, [key, attempt]);
  const go = (step: number) => { setSaid(""); onIndex((index + step + total) % total); };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
  };
  const onLift = (event: PointerEvent) => {
    const start = from.current;
    from.current = null;
    if (start !== null && Math.abs(event.clientX - start) > 48) go(event.clientX < start ? 1 : -1);
  };
  /** Điện thoại mở bảng gửi, ở đó có “Lưu hình ảnh”; máy tính thì tải tệp về. */
  const save = async () => {
    if (!ready) return;
    setSaid("");
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [ready.file] })) {
      try { await navigator.share({ files: [ready.file] }); return; }
      catch (error) { if ((error as Error)?.name === "AbortError") return; }
    }
    const link = document.createElement("a");
    link.href = ready.url;
    link.download = ready.file.name;
    link.click();
    setSaid(`Đã tải ${ready.file.name}`);
  };
  return <dialog ref={dialog} className="arl-view" aria-labelledby="arl-view-title" aria-describedby="arl-view-count" onClose={onClose} onKeyDown={onKey}>
    <div className="arl-room" data-back={free ? back : undefined} {...(free && back !== "tone" ? null : toneOf(piece))} onPointerDown={event => { from.current = event.isPrimary ? event.clientX : null; }} onPointerUp={onLift} onPointerCancel={() => { from.current = null; }}>
      {tile ? <div className="arl-tile" role="img" aria-label={piece.name} style={{ backgroundImage: `url("${artLarge(piece)}")`, backgroundSize: `${piece.width / 2}px ${piece.height / 2}px` }}/>
        // Trong lúc bản lớn chưa vẽ xong thì hiện hình nhỏ đã có sẵn, cùng khung nên không giật.
        // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app hoặc ảnh vừa vẽ trên máy
        : <img className="arl-large" data-scene={has(piece, "scene") || undefined} src={ready?.url ?? (rim === has(piece, "rim") ? artSmall(piece) : artLarge(piece))} width={piece.width + room} height={piece.height + room} alt={piece.name} draggable={false}/>}
      {failed === key && <p className="arl-fail" role="alert">Chưa tải được hình. Kiểm tra mạng rồi thử lại.<button type="button" onClick={() => { setFailed(""); setAttempt(count => count + 1); }}>Thử lại</button></p>}
    </div>
    <div className="arl-bar">
      <div className="arl-bar-row">
        <button type="button" className="arl-round" aria-label="Hình trước" onClick={() => go(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
        <div className="arl-bar-text"><h2 id="arl-view-title" ref={title} tabIndex={-1}>{piece.name}</h2><p id="arl-view-count">Mã {piece.code} · {index + 1} trên {total}</p></div>
        <button type="button" className="arl-round" aria-label="Hình sau" onClick={() => go(1)}><ChevronRight size={22} aria-hidden="true"/></button>
        <button type="button" className="arl-round" aria-label="Đóng" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button>
      </div>
      {free && <div className="arl-picks">
        <div className="arl-pick" role="group" aria-label="Nền xem thử">{BACKS.map(({ id, label }) => <button key={id} type="button" aria-pressed={back === id} onClick={() => onBack(id)}>{label}</button>)}</div>
        <button type="button" className="arl-rim" aria-pressed={rim} onClick={() => { setSaid(""); setRims(now => ({ ...now, [piece.code]: !rim })); }}><Sticker size={17} aria-hidden="true"/> Viền trắng</button>
      </div>}
      <button type="button" className="arl-save" disabled={!ready} onClick={() => void save()}><Download size={19} strokeWidth={2.2} aria-hidden="true"/> {tile ? "Lưu ô chất liệu" : "Lưu hình"}</button>
      <p className="arl-facts" role="status">{said || `${madeFor(piece)}. ${ready ? `PNG ${ready.width} × ${ready.height}${has(piece, "solid") ? "" : ", nền trong suốt"}` : "Đang chuẩn bị tệp"}`}</p>
    </div>
  </dialog>;
}

function ArtCard({ piece, onOpen }: { piece: ArtPiece; onOpen: () => void }) {
  return <li className="arl-item" data-wide={has(piece, "wide") || undefined}>
    <button type="button" className="arl-open" data-full={has(piece, "scene") || has(piece, "tile") || undefined} data-ground={has(piece, "ground") || undefined} {...toneOf(piece)} aria-label={`Xem hình ${piece.code}, ${piece.name}`} onClick={onOpen}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang quản trị không cần bộ xử lý ảnh */}
      <img src={artSmall(piece)} width={piece.width} height={piece.height} alt="" loading="lazy" decoding="async" draggable={false}/>
    </button>
    <h3><b>{piece.code}</b> {piece.name}</h3>
    <p className="ce-muted">{madeFor(piece, 2)}</p>
  </li>;
}

export function ArtLibrary({ navigation }: { navigation?: ReactNode }) {
  const [query, setQuery] = useState(""), [group, setGroup] = useState<ArtGroup | "all">("all"), [back, setBack] = useState<Back>("tone"), [viewing, setViewing] = useState<string | null>(null);
  const asked = useDeferredValue(query), found = useMemo(() => searchArt(asked, group), [asked, group]), counts = useMemo(() => searchArt(asked), [asked]), at = found.findIndex(({ code }) => code === viewing);
  return <main className="ce-admin arl"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><Shapes size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Hình minh hoạ</p><h1>Quản trị nội dung</h1>
      <p>{ART_LIBRARY.length} hình tạo mới trong lúc làm mẫu 278 đến 442, giữ ở đây để dùng lại cho dự án khác. Mỗi hình có một mã, ví dụ H41. Nhắc mã là tìm ra đúng hình.</p></section>
    {navigation}
    <label className="ce-catalog-query arl-find">Tìm hình<span><Search size={18} aria-hidden="true"/><input type="search" maxLength={60} value={query} onChange={event => setQuery(event.target.value)} placeholder="Tên, mã hoặc số mẫu"/></span></label>
    <div className="ce-catalog-statuses arl-groups" role="group" aria-label="Nhóm hình">
      {[{ id: "all", name: "Tất cả" } as const, ...ART_GROUPS].map(({ id, name }) => { const count = id === "all" ? counts.length : counts.filter(piece => piece.group === id).length; return <button key={id} type="button" aria-pressed={group === id} disabled={!count && group !== id} onClick={() => setGroup(id)}>{name}<span>{count}</span></button>; })}
    </div>
    <p className="ce-muted arl-hint">Chạm một hình để xem lớn, đổi nền, bật tắt viền trắng và lưu về máy.</p>
    {ART_GROUPS.map(({ id, name }) => { const pieces = found.filter(piece => piece.group === id); return pieces.length > 0 && <section className="arl-group" key={id} aria-labelledby={`arl-${id}`}>
      <h2 id={`arl-${id}`}>{name} <span>{pieces.length} hình</span></h2>
      <ul className="arl-grid">{pieces.map(piece => <ArtCard key={piece.code} piece={piece} onOpen={() => setViewing(piece.code)}/>)}</ul>
    </section>; })}
    {!found.length && <div className="arl-none" role="status"><p>Không có hình nào khớp “{asked.trim()}”.</p><button type="button" className="ce-secondary" onClick={() => { setQuery(""); setGroup("all"); }}>Xem tất cả hình</button></div>}
  </div>
  {at >= 0 && <ArtViewer pieces={found} index={at} back={back} onIndex={next => setViewing(found[next].code)} onBack={setBack} onClose={() => setViewing(null)}/>}
  </main>;
}
