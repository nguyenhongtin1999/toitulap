"use client";
// Mục Màn hình chính ở Quản trị nội dung: các mẫu cho phần trên của Màn hình chính giữ lại để dùng sau, dựng từ components/home-designs.tsx.
// Hình nhỏ trong danh sách và trang xem đúng cỡ vẽ bằng cùng một thành phần. Việc và ngày giờ là dữ liệu mẫu. Đảo động, lưới công cụ, thanh trang và thanh dưới là ảnh chụp trong suốt của Màn hình chính thật.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Armchair, ArrowLeft, Backpack, Bell, CalendarDays, ChevronLeft, ChevronRight, Gift, House, ListChecks, LockKeyhole, Receipt, Settings2, Soup, Sparkles, Sun, TriangleAlert, Wrench, X } from "lucide-react";
import { SampleAvatar } from "./account-card-library";
import { BrandWordmark } from "./brand-wordmark";
import { HOME_DESIGNS, HOME_SIZE, HomeDesignPage, isEvening, type HomeDesign, type HomeDesignData, type HomeTask } from "./home-designs";
import { EDITORIAL_APP_HOME } from "../lib/editorial-session";
import "../app/home-designs.css";
import "../app/home-library.css";

const noop = () => {};
const RENT: HomeTask = { title: "Nộp tiền nhà", brief: "Nộp tiền nhà", short: "Tiền nhà", time: "17:00", when: "Chiều nay, 17:00", wait: "Còn 9 giờ nữa", art: "/fix-art/t-rent.webp", artLarge: "/incident-art/rent-v1.webp" };
const BAG: HomeTask = { title: "Soạn đồ cho sáng mai", brief: "Soạn đồ cho mai", short: "Soạn đồ", time: "5 phút", soft: true, when: "Cần 5 phút", art: "/packing-art/weekender-v1.webp", artLarge: "/packing-art/weekender-v1.webp" };
const DENTIST: HomeTask = { title: "Khám răng", brief: "Khám răng", short: "Khám răng", time: "mai, 9:00", when: "Mai, 9:00", art: "/fix-art/t-visit.webp", artLarge: "/fix-art/t-visit.webp" };
const MORNING: HomeDesignData = {
  hello: ["Chào", "buổi sáng"], hour: 7.75, count: 2, tasks: [RENT, BAG], card: 0,
  today: { weekday: "Thứ Sáu", short: "T6", day: 25, month: 12, year: 2026 },
  week: [{ short: "T3", day: 22 }, { short: "T4", day: 23 }, { short: "T5", day: 24 }, { short: "T6", day: 25 }, { short: "T7", day: 26, marked: true }, { short: "CN", day: 27, marked: true }, { short: "T2", day: 28 }],
  parts: [{ name: "Sáng", lines: ["Rảnh tay"] }, { name: "Chiều", lines: ["Nộp tiền nhà", "17:00"], art: RENT.artLarge }, { name: "Tối", lines: ["Soạn đồ", "5 phút"], art: BAG.artLarge }],
  sheets: [[{ title: "Nộp tiền nhà", time: "17:00" }, { title: "Mua vé xe Tết" }], [{ title: "Khám răng", time: "9:00" }, { title: "Giặt chăn màn" }], [{ title: "Đi chợ", time: "Thứ Bảy" }, { title: "Gọi về nhà", time: "Chủ Nhật" }]],
  cards: [
    { name: "Lịch", art: "/fix-art/viec-v4.webp", Icon: CalendarDays }, { name: "Ăn gì", art: "/fix-art/an-v4.webp", Icon: Soup }, { name: "Ra ngoài", art: "/fix-art/t-backpack.webp", Icon: Backpack },
    { name: "Góc nhỏ", art: "/fix-art/t-room.webp", Icon: Armchair }, { name: "Sự cố", art: "/fix-art/suco-v4.webp", Icon: TriangleAlert }, { name: "Việc", art: "/fix-art/t-goals.webp", Icon: ListChecks },
    { name: "Gói Pro", art: "/home-promos/pro-spark.webp", Icon: Sparkles }, { name: "Chia tiền", art: "/fix-art/t-shared-bill.webp", Icon: Receipt }, { name: "Tặng quà", art: "/fix-art/t-gift-box.webp", Icon: Gift }, { name: "Sửa đồ", art: "/fix-art/t-repair-kit.webp", Icon: Wrench },
  ],
  avatar: <SampleAvatar/>, onQuickView: noop, onRecent: noop, onProfile: noop, onTask: noop, onSheet: noop, onDay: noop, onCard: noop,
};
const EVENING: HomeDesignData = { ...MORNING, hello: ["Chào", "buổi tối"], hour: 20.5, tasks: [BAG, DENTIST] };

type Sample = { key: string; id: string; name: string; note: string; design: HomeDesign; data: HomeDesignData };
/** Các hình trong mục, theo số. Mẫu có bản buổi tối thì bản đó đứng ngay sau. */
export const HOME_SHELF: readonly Sample[] = HOME_DESIGNS.flatMap((design): Sample[] => {
  const { id, name, note, evening } = design, day = { key: id, id, name, note, design, data: MORNING };
  return evening ? [day, { key: `${id}-toi`, id, ...evening, design, data: EVENING }] : [day];
});

function Picture(props: { className: string; src: string; width: number; height: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang mẫu không cần bộ xử lý ảnh
  return <img {...props} alt="" decoding="async" draggable={false}/>;
}
/** Màn hình chính vẽ trên khung 414 × 896 điểm, thu nhỏ cho vừa bề ngang chỗ chứa. short: chỉ tới hết lưới công cụ. Bên trong chỉ để xem, không bấm được. */
function HomeStage({ sample: { design, data }, short }: { sample: Sample; short?: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const fit = () => node.style.setProperty("--hml-scale", String(node.clientWidth / HOME_SIZE.width));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const night = Boolean(design.evening) && isEvening(data.hour);
  return <div className="hml-stage" data-short={short || undefined} ref={stage}><div className="hml-canvas" inert aria-hidden="true"><HomeDesignPage design={design} data={data}>
    <div className="hml-top" data-night={night || undefined}>
      {night ? <BrandWordmark className="hml-name"/> : <Picture className="hml-logo" src="/toi-tu-lap-logo-v9-light.webp" width={720} height={240}/>}
      <Bell size={20} strokeWidth={1.8}/><Sun size={20} strokeWidth={1.8}/><Settings2 size={20} strokeWidth={1.8}/>
    </div>
    <Picture className="hml-frame" src="/home-designs/frame-v1.webp" {...HOME_SIZE}/>
  </HomeDesignPage></div></div>;
}

/** Xem đúng cỡ như khi mở app trên điện thoại. Chạm vào hình để ẩn hoặc hiện thanh điều khiển. */
function HomeViewer({ index, onIndex, onClose }: { index: number; onIndex: (next: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null), [bar, setBar] = useState(true);
  const sample = HOME_SHELF[index], total = HOME_SHELF.length;
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    title.current?.focus();
  }, []);
  const move = (step: number) => { setBar(true); onIndex((index + step + total) % total); };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") move(-1);
    else if (event.key === "ArrowRight") move(1);
  };
  return <dialog ref={dialog} className="hml-view" aria-labelledby="hml-view-title" aria-describedby="hml-view-count" onClose={onClose} onKeyDown={onKey}>
    <div className="hml-view-scroll" key={sample.key} onClick={() => setBar(shown => !shown)}><HomeStage sample={sample}/></div>
    <div className="hml-bar" data-hidden={bar ? undefined : true} inert={!bar}>
      <button type="button" className="hml-round" aria-label="Mẫu trước" onClick={() => move(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
      <div className="hml-bar-text"><h2 id="hml-view-title" ref={title} tabIndex={-1}>{sample.name}</h2><p id="hml-view-count">Mẫu {sample.id} · {index + 1} trên {total}</p></div>
      <button type="button" className="hml-round" aria-label="Mẫu sau" onClick={() => move(1)}><ChevronRight size={22} aria-hidden="true"/></button>
      <button type="button" className="hml-round" aria-label="Đóng" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button>
    </div>
  </dialog>;
}

export function HomeLibrary({ navigation }: { navigation?: ReactNode }) {
  const [viewing, setViewing] = useState<number | null>(null);
  return <main className="ce-admin hml"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><House size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Màn hình chính</p><h1>Quản trị nội dung</h1>
      <p>Các mẫu cho phần trên của Màn hình chính, giữ ở đây để dùng lại sau. App vẫn dùng Màn hình chính hiện tại, chưa dùng mẫu nào trong kho.</p></section>
    {navigation}
    <p className="ce-muted hml-hint">Chạm một hình để xem đúng cỡ điện thoại. Việc và ngày giờ trong hình là ví dụ; lưới công cụ và thanh dưới giữ như app đang dùng.</p>
    <div className="hml-grid">{HOME_SHELF.map((sample, index) => <section className="hml-item" key={sample.key} aria-labelledby={`hml-${sample.key}`}>
      <div className="hml-shot"><HomeStage sample={sample} short/><button type="button" className="hml-open" aria-label={`Xem đúng cỡ mẫu ${sample.id}, ${sample.name}`} onClick={() => setViewing(index)}/></div>
      <h2 id={`hml-${sample.key}`}><b>{sample.id}</b> {sample.name}</h2>
      <p className="ce-muted">{sample.note}</p>
    </section>)}</div>
  </div>
  {viewing !== null && <HomeViewer index={viewing} onIndex={setViewing} onClose={() => setViewing(null)}/>}
  </main>;
}
