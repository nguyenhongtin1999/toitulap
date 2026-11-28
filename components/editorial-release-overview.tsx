import { ArrowUpRight, ChevronDown, FilePenLine, Globe, RotateCcw, Smartphone, WashingMachine } from "lucide-react";
import type { ReactNode } from "react";
import {
  cardImagePath, type EditorialAdmin, type EditorialCard, type EditorialEntry, type LaundryEditorialNativeStatus,
} from "../lib/laundry-editorial";
import { editorialEntryDifferences, editorialReviewFields, nativeReleaseRelation, type EditorialReviewField } from "../lib/editorial-release-review";

export const dateText = (value: number) => new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
}).format(value);
export const versionLabel = (revision: number) => revision === 0 ? "Bản có sẵn" : "Bản " + revision;

function Channel({ icon, name, status, detail, tone, announce }: {
  icon: ReactNode; name: string; status: string; detail: string; tone: string; announce?: boolean;
}) {
  return <div className="ce-channel" data-tone={tone}>
    <span className="ce-channel-icon" aria-hidden="true">{icon}</span>
    <div className="ce-channel-copy" aria-live={announce ? "polite" : undefined} aria-atomic={announce || undefined}>
      <span>{name}</span><strong>{status}</strong><small>{detail}</small>
    </div>
  </div>;
}

export function EditorialReleaseOverview({ studio, unsaved, native, supportsNative, surface, checking, busy, onCheck, onSend }: {
  studio: EditorialAdmin; unsaved: boolean; native: LaundryEditorialNativeStatus | null; surface: string;
  supportsNative: boolean; checking: boolean; busy: boolean; onCheck: () => void; onSend: () => void;
}) {
  const { draft, live, authenticator } = studio;
  const configured = studio.nativeConfigured && native?.state !== "not-configured";
  const current = configured && !checking && native?.state === "ready" ? native : null;
  const relation = current && nativeReleaseRelation(live, current.snapshot);
  const canSend = configured && !checking && native !== null && !busy && authenticator === "enabled" &&
    live.revision > 0 && relation !== "in-sync" && relation !== "ahead" && relation !== "different";
  const nativeTitle = !configured ? "Chưa cấu hình" : checking || !native ? "Đang kiểm tra…"
    : !current ? "Chưa xác minh được"
    : relation === "ahead" || relation === "different" ? "Khác bản web"
    : relation === "behind" ? "Có bản web mới"
    : relation === "bundled" ? "Bản có sẵn" : "Cùng bản với web";
  const nativeDetail = current
    ? (relation === "bundled" ? current.snapshot.entry.label : versionLabel(current.snapshot.revision) + " · " + current.snapshot.entry.label)
    : !configured ? "Chưa có cấu hình kho đọc." : checking || !native ? "Đang đọc kho nội dung." : "Thử kiểm tra lại kho đọc.";
  const help = !configured ? "Gửi đến bản cài cần kết nối với kho đọc riêng."
    : relation === "ahead" ? "Kho bản cài báo phiên bản mới hơn web. Kiểm tra lịch sử trước khi gửi."
    : relation === "different" ? "Cùng số phiên bản nhưng nội dung khác nhau. Kiểm tra lại trước khi gửi."
    : relation === "in-sync" ? "Kho đã nhận đúng bản đang hiển thị trên web."
    : live.revision === 0 ? "Xuất bản một bản trên web trước khi gửi đến bản cài."
    : authenticator !== "enabled" ? "Liên kết ứng dụng xác thực ở bên dưới để gửi."
    : native?.state === "unavailable" ? "Chưa đọc được kho. Bạn có thể kiểm tra lại trước khi gửi."
    : "Chỉ khi bạn chọn gửi, bản đang hiển thị trên web mới được đưa đến kho bản cài.";

  return <section className="ce-card ce-release" aria-labelledby="ce-release-title">
    <header className="ce-card-head">
      <div><p className="ce-kicker">{supportsNative ? "NHÁP · WEB · BẢN CÀI" : "NHÁP · WEB"}</p><h2 id="ce-release-title">Theo dõi xuất bản</h2></div>
    </header>
    <div className="ce-release-grid" data-web-only={!supportsNative || undefined}>
      <Channel icon={<FilePenLine size={19}/>} name="Bản nháp" tone="draft"
        status={unsaved ? "Chưa lưu thay đổi" : draft ? "Đã lưu" : "Chưa có bản nháp"}
        detail={draft?.updatedAt ? "Lưu lúc " + dateText(draft.updatedAt) : "Chỉ bạn thấy phần đang soạn."}/>
      <Channel icon={<Globe size={19}/>} name="Đang hiện trên web" tone="web"
        status={versionLabel(live.revision)} detail={live.entry.label}/>
      {supportsNative && <Channel icon={<Smartphone size={19}/>} name="Kho bản cài" announce
        tone={relation === "in-sync" || relation === "bundled" ? "synced" : "native"}
        status={nativeTitle} detail={nativeDetail}/>}
    </div>
    {supportsNative ? <footer className="ce-release-foot">
      <div>
        <p className="ce-muted">{help}</p>
        {current && <p className="ce-checked">Kiểm tra kho lúc {dateText(current.checkedAt)}.</p>}
      </div>
      <div className="ce-release-actions">
        {configured && <button className="ce-secondary" type="button" disabled={checking || native === null || busy} onClick={onCheck}>
          <RotateCcw size={16}/> Kiểm tra lại
        </button>}
        <button className="ce-secondary ce-send" type="button" disabled={!canSend} onClick={onSend}>Gửi đến bản cài <ArrowUpRight size={16}/></button>
      </div>
    </footer> : <p className="ce-web-note ce-muted">Bản nháp chỉ bạn thấy. Khi xuất bản, thay đổi sẽ hiện trong {surface} trên web.</p>}
  </section>;
}

export function reviewFieldLabel(card: EditorialCard, field: EditorialReviewField) {
  if (card.area !== "laundry" && field === "position") return "Vị trí trong nhóm";
  if (card.area === "apps" && field === "label") return "Tên hiển thị";
  return editorialReviewFields[field];
}

function ReviewValue({ card, field, entry }: { card: EditorialCard; field: EditorialReviewField; entry: EditorialEntry }) {
  if (field === "imageId") return <span className="ce-review-image">
    {entry.imageId ? <img src={cardImagePath(card, entry.imageId, true)} alt="" loading="lazy"/>
      : <span><WashingMachine size={17} aria-hidden="true"/></span>}
    {entry.imageId ? "Ảnh đã chọn" : "Biểu tượng mặc định"}
  </span>;
  if (field === "position") return <>Vị trí {entry.position + 1}</>;
  if (field === "keywords") return <>{entry.keywords.join(", ") || "Không có từ khóa bổ sung"}</>;
  return <>{entry[field] || "Dùng mô tả có sẵn"}</>;
}

export function EditorialChangeReview({ card, web, editing }: { card: EditorialCard; web: EditorialEntry; editing: EditorialEntry | null }) {
  if (!editing) return <p className="ce-muted">Kiểm tra các trường đang nhập để so sánh với bản web.</p>;
  const fields = editorialEntryDifferences(web, editing);
  if (!fields.length) return <p className="ce-muted">Nội dung đang chỉnh giống với bản web.</p>;
  return <details className="ce-review">
    <summary><span><strong>So sánh với bản web</strong><small>{fields.length} mục thay đổi</small></span><ChevronDown size={17} aria-hidden="true"/></summary>
    <dl>{fields.map(field => <div key={field}>
      <dt>{reviewFieldLabel(card, field)}</dt>
      <dd><div><small>Đang hiện trên web</small><ReviewValue card={card} field={field} entry={web}/></div>
        <div><small>Đang chỉnh</small><ReviewValue card={card} field={field} entry={editing}/></div></dd>
    </div>)}</dl>
  </details>;
}
