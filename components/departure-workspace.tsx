"use client";

import { useState } from "react";
import Image from "next/image";
import { Shirt, ShoppingBasket, WashingMachine, type LucideIcon } from "lucide-react";

type LinkedApp = "laundry" | "pack" | "calendar" | "money";
type Props = { onOpen: (app: LinkedApp) => void };
type CheckItem = { title: string; note: string };

const occasions = {
  "Đi học": { note: "Gọn gàng, thoải mái cho một ngày học.", focus: "Kiểm tra yêu cầu trang phục của lớp hoặc trường." },
  "Đi làm": { note: "Sẵn sàng cho lịch làm việc của bạn.", focus: "Chọn trang phục phù hợp nơi làm việc và lịch hẹn." },
  "Đi chơi": { note: "Một bộ đồ hợp nơi đến và hoạt động đã chọn.", focus: "Chọn đồ dễ vận động cho kế hoạch hôm nay." },
} as const;

function PreparationList({ items, context }: { items: CheckItem[]; context: string }) {
  const [checked, setChecked] = useState<string[]>([]);
  const keyFor = (item: CheckItem) => `${context}:${item.title}`;
  const count = items.filter(item => checked.includes(keyFor(item))).length;
  return <section className="departure-checklist" aria-label={`Chuẩn bị ${context}`}>
    <header><div><span>TRƯỚC KHI RA NGOÀI</span><h3>Kiểm tra một lượt</h3></div><strong aria-live="polite">{count}/{items.length}</strong></header>
    <progress max={items.length} value={count} aria-label="Tiến độ chuẩn bị" />
    {items.map(item => <label key={item.title}>
      <input type="checkbox" checked={checked.includes(keyFor(item))} onChange={event => setChecked(previous => event.target.checked ? [...previous, keyFor(item)] : previous.filter(key => key !== keyFor(item)))} />
      <span><strong>{item.title}</strong><small>{item.note}</small></span>
    </label>)}
    {count > 0 && <button className="departure-reset" onClick={() => setChecked(previous => previous.filter(key => !key.startsWith(`${context}:`)))}>Bắt đầu lượt mới</button>}
  </section>;
}

function ToolLink({ Icon, title, note, onClick }: { Icon: LucideIcon; title: string; note: string; onClick: () => void }) {
  return <button className="departure-tool" onClick={onClick}><Icon size={23} aria-hidden="true" /><span><strong>{title}</strong><small>{note}</small></span></button>;
}

export function ClothingWorkspace({ onOpen }: Props) {
  const [occasion, setOccasion] = useState<keyof typeof occasions>("Đi làm");
  const selected = occasions[occasion];
  const items: CheckItem[] = [
    { title: "Phù hợp nơi đến", note: selected.focus },
    { title: "Quần áo sạch và khô", note: "Kiểm tra vết bẩn, nếp gấp và nhãn chăm sóc." },
    { title: "Giày dễ đi", note: "Thử độ vừa vặn và thoải mái trước khi ra ngoài." },
    { title: "Đồ mang theo đã đủ", note: "Chuẩn bị túi và những món cần dùng trong ngày." },
  ];
  return <div className="mini-app-content life-app departure-app clothing-app">
    <section className="clothing-cover">
      <Image unoptimized src="/departure-assets/everyday-outfit.webp" alt="Áo trắng, quần xanh và giày đơn giản để chuẩn bị trang phục hằng ngày" width={900} height={600} />
      <div><span className="departure-kicker"><Shirt size={16} /> MẶC GÌ HÔM NAY</span><h2>Sẵn sàng theo cách của bạn.</h2><p>Bắt đầu từ những món bạn đang có.</p></div>
    </section>
    <section className="departure-context" aria-label="Chọn dịp mặc đồ">
      <h3>Hôm nay bạn đi đâu?</h3>
      <div className="life-chips">{(Object.keys(occasions) as Array<keyof typeof occasions>).map(value => <button key={value} className={occasion === value ? "selected" : ""} aria-pressed={occasion === value} onClick={() => setOccasion(value)}>{value}</button>)}</div>
      <p>{selected.note}</p>
    </section>
    <PreparationList items={items} context={occasion} />
    <section className="departure-tools" aria-label="Công cụ chuẩn bị trang phục">
      <ToolLink Icon={WashingMachine} title="Giặt đồ" note="Chăm sóc đồ trước khi mặc" onClick={() => onOpen("laundry")} />
      <ToolLink Icon={ShoppingBasket} title="Soạn đồ nhanh" note="Chuẩn bị túi cho ngày mới" onClick={() => onOpen("pack")} />
    </section>
  </div>;
}
