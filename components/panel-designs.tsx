// Danh sách mẫu panel giữ ở Quản trị nội dung, mục Panel. Mẫu nào cũng có ba panel: ghi khoản chi, thêm khoản sắp chi, chuyển trang.
// Lấy một mẫu cho trang khác: nhập thẳng tệp của mẫu (ví dụ components/panel-ticket.tsx), đặt panel trong một khung có lớp .pnl-host nằm trên lớp phủ, truyền dữ liệu thật và thao tác thật. Kiểu dữ liệu ở components/panel-kit.tsx.
// Gắn lớp phủ thẳng vào .iphone-shell như LifeDialog, đừng để trong .life-app hay .life-editor: kiểu ô nhập của trang con sẽ đè lên ô nhập của mẫu. Giao diện tối tự theo data-theme của .iphone-shell.
import type { ComponentType } from "react";
import { CardBill, CardPages, CardSpend } from "./panel-card";
import { ColumnsBill, ColumnsPages, ColumnsSpend } from "./panel-columns";
import { FigureBill, FigurePages, FigureSpend } from "./panel-figure";
import { FlapsBill, FlapsPages, FlapsSpend } from "./panel-flaps";
import { KeypadBill, KeypadPages, KeypadSpend } from "./panel-keypad";
import type { BillProps, PagesProps, SpendProps } from "./panel-kit";
import { PhotosBill, PhotosPages, PhotosSpend } from "./panel-photos";
import { ReceiptBill, ReceiptPages, ReceiptSpend } from "./panel-receipt";
import { RingBill, RingPages, RingSpend } from "./panel-ring";
import { ShelfBill, ShelfPages, ShelfSpend } from "./panel-shelf";
import { SwipeBill, SwipePages, SwipeSpend } from "./panel-swipe";
import { TicketBill, TicketPages, TicketSpend } from "./panel-ticket";
import { TilesBill, TilesPages, TilesSpend } from "./panel-tiles";
import { WheelBill, WheelPages, WheelSpend } from "./panel-wheel";
import { WordsBill, WordsPages, WordsSpend } from "./panel-words";

/** uses: trang nào trong app có thể dùng ý tưởng này. veil: lớp phủ sau panel, blur là làm mờ trang phía sau, deep là tối và mờ hơn vì panel không có nền riêng. rise: phần hình nhô khỏi mép trên của panel, tính bằng điểm. */
export type PanelDesign = { id: string; name: string; note: string; uses: string; veil?: "blur" | "deep"; rise?: number; Spend: ComponentType<SpendProps>; Bill: ComponentType<BillProps>; Pages: ComponentType<PagesProps> };
export const PANEL_DESIGNS: readonly PanelDesign[] = [
  { id: "156", name: "Tấm vé", note: "Cuống vé ghi số tiền, thân vé ghi chi tiết, phần xé ở chân để lưu.", uses: "Lịch, Đi lại, Giữ liên lạc: cuộc hẹn, vé xe, lời mời", veil: "blur", Spend: TicketSpend, Bill: TicketBill, Pages: TicketPages },
  { id: "157", name: "Bàn phím số", note: "Phím bấm lớn nằm sẵn trong panel, ghi một khoản bằng một ngón tay.", uses: "Sức khoẻ, Học & mục tiêu: chỗ cần nhập nhanh một con số", Spend: KeypadSpend, Bill: KeypadBill, Pages: KeypadPages },
  { id: "158", name: "Ô ghép", note: "Mỗi thông tin nằm trong một ô riêng, nhìn một lần là thấy đủ.", uses: "Giấy tờ, Thú cưng, Chuyển phòng: nhiều thông tin ngắn", Spend: TilesSpend, Bill: TilesBill, Pages: TilesPages },
  { id: "159", name: "Hình nổi", note: "Hình 3D nhô khỏi mép panel, cả panel đổi màu theo danh mục.", uses: "Mặc gì, Ăn uống: chọn một món có hình", rise: 102, Spend: FigureSpend, Bill: FigureBill, Pages: FigurePages },
  { id: "160", name: "Biên lai", note: "Khoản chi hiện như tờ biên lai, đọc từ trên xuống là đủ.", uses: "Cần mua, Điểm Tự Lập: danh sách dài, bảng tổng kết", veil: "blur", Spend: ReceiptSpend, Bill: ReceiptBill, Pages: ReceiptPages },
  { id: "164", name: "Thẻ tiền", note: "Gõ tới đâu, thông tin in lên thẻ tới đó; đổi danh mục là đổi mặt thẻ.", uses: "Giấy tờ, Tôi: giấy tờ tuỳ thân, thẻ thành viên", Spend: CardSpend, Bill: CardBill, Pages: CardPages },
  { id: "166", name: "Vòng quay", note: "Cuộn ba vòng như lúc đặt báo thức, dừng ở đâu là chọn ở đó.", uses: "Lịch, Focus, Thói quen: chọn giờ, chọn ngày, đặt lời nhắc", Spend: WheelSpend, Bill: WheelBill, Pages: WheelPages },
  { id: "170", name: "Kệ đồ", note: "Mỗi danh mục là một món trên kệ, món được chọn đeo thẻ giá.", uses: "Soạn đồ, Nhà ở, Mặc gì: đồ mang đi, đồ trong bếp, tủ đồ", Spend: ShelfSpend, Bill: ShelfBill, Pages: ShelfPages },
  { id: "171", name: "Vuốt thẻ", note: "Mỗi khoản là một thẻ lớn: vuốt phải để ghi, vuốt trái để bỏ qua.", uses: "Ăn uống, Mặc gì, Đừng mua vội: giữ hay bỏ từng món", veil: "deep", Spend: SwipeSpend, Bill: SwipeBill, Pages: SwipePages },
  { id: "172", name: "Vòng hạn mức", note: "Danh mục xoay quanh vòng, giữa vòng là số tiền và hạn mức còn lại.", uses: "Thói quen, Học & mục tiêu: xem còn cách mức đã đặt bao xa", Spend: RingSpend, Bill: RingBill, Pages: RingPages },
  { id: "183", name: "Cột hôm nay", note: "Kéo cột hôm nay lên xuống, so ngay với sáu ngày trước.", uses: "Sức khoẻ, Thói quen: so hôm nay với mấy ngày trước", Spend: ColumnsSpend, Bill: ColumnsBill, Pages: ColumnsPages },
  { id: "187", name: "Bảng giờ bay", note: "Số lật như bảng ở sân bay: chạm nửa trên tăng, nửa dưới giảm.", uses: "Đi lại, Lịch: giờ xe, lịch trình cả tuần", Spend: FlapsSpend, Bill: FlapsBill, Pages: FlapsPages },
  { id: "191", name: "Ảnh lấy liền", note: "Mỗi khoản là một tấm ảnh, tên và số tiền ghi ngay dưới ảnh.", uses: "Ký ức & bài học, Ăn uống: ghi lại bằng ảnh", Spend: PhotosSpend, Bill: PhotosBill, Pages: PhotosPages },
  { id: "195", name: "Chữ lớn", note: "Danh mục là những dòng chữ rất to, dòng được chọn tô vàng.", uses: "Tâm trạng, Việc: ít lựa chọn, đọc thật nhanh", Spend: WordsSpend, Bill: WordsBill, Pages: WordsPages },
];
