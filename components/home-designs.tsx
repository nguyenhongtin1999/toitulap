// Kho mẫu cho phần trên của Màn hình chính, giữ lại để dùng sau (Quản trị nội dung, mục Màn hình chính). App chưa dùng mẫu nào ở đây.
// Mỗi mẫu vẽ trên khung 414 × 896 điểm và chỉ thay lời chào cùng khung thẻ, từ mép trên tới điểm 352. Đảo động, lưới công cụ, thanh trang và thanh dưới giữ nguyên.
// Mẫu nhận dữ liệu và thao tác từ nơi dùng, không tự đọc dữ liệu của app. Kiểu nằm trong app/home-designs.css, lớp chung là .hmd, lớp riêng là .hmd962, .hmd964, ...
import { useId, useState, type ComponentType, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, History, Zap, type LucideIcon } from "lucide-react";

/** Một việc. title là tên đủ, brief là bản gọn, short cho chỗ hẹp nhất. time là giờ hẹn, hoặc thời gian cần khi có soft. */
export type HomeTask = {
  title: string; brief: string; short: string; time: string; soft?: boolean;
  /** Giờ hẹn viết đủ, ví dụ "Chiều nay, 17:00", và còn bao lâu nữa. */
  when: string; wait?: string;
  /** Hình nói đúng việc đó: bản nhỏ, và bản nét cao cho chỗ vẽ to. */
  art: string; artLarge: string;
};
export type HomeDay = { short: string; day: number; marked?: boolean };
/** Một buổi trong ngày: tên, một hai dòng chữ và hình của việc trong buổi đó. */
export type HomePart = { name: string; lines: readonly string[]; art?: string };
/** Một trong mười thẻ của Màn hình chính. */
export type HomeCard = { name: string; art: string; Icon: LucideIcon };
/** Ba trang giấy của mẫu Bìa ba ngăn: hôm nay, ngày mai, tuần này. */
export type HomeSheet = readonly { title: string; time?: string }[];
export type HomeDesignData = {
  /** Lời chào tách thành hai phần để xuống dòng đẹp, ví dụ "Chào" và "buổi sáng". */
  hello: readonly [string, string];
  /** Giờ trong ngày, có phần lẻ: nắng dâng và bầu trời đổi theo số này. */
  hour: number;
  today: { weekday: string; short: string; day: number; month: number; year: number };
  /** Bảy ngày, hôm nay ở giữa. */
  week: readonly HomeDay[];
  count: number;
  /** Hai việc nên thấy trước: việc sắp tới và một gợi ý. */
  tasks: readonly [HomeTask, HomeTask];
  parts: readonly [HomePart, HomePart, HomePart];
  sheets: readonly [HomeSheet, HomeSheet, HomeSheet];
  cards: readonly HomeCard[];
  /** Thẻ đang xem, tính từ 0. */
  card: number;
  avatar: ReactNode;
  onQuickView: () => void; onRecent: () => void; onProfile: () => void;
  onTask: (index: number) => void; onSheet: (sheet: number, index: number) => void; onDay: () => void; onCard: (index: number) => void;
};
type Props = { data: HomeDesignData };
export type HomeDesign = {
  id: string; name: string; note: string;
  Top: ComponentType<Props>;
  /** Nền cả trang khi không chỉ là màu; màu nền nằm trong .hmd-ground của từng mẫu. */
  Ground?: ComponentType<Props>;
  /** Mẫu có riêng bản buổi tối: tên và lời tả của bản đó. */
  evening?: { name: string; note: string };
};
/** Khung vẽ của mọi mẫu, đúng cỡ màn hình điện thoại. */
export const HOME_SIZE = { width: 414, height: 896 };
/** Buổi tối, tính từ sáu giờ chiều tới năm giờ sáng. */
export const isEvening = (hour: number) => hour >= 18 || hour < 5;

/* ---- Đồ dùng chung */
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const round = (value: number) => Number(value.toFixed(1));
/** Tên riêng cho mặt cắt và màu chuyển, để vẽ nhiều mẫu trên một trang không lẫn nhau. */
const useKey = () => `hmd${useId().replace(/\W/g, "")}`;
type Point = readonly [number, number];
/** Đường cong mềm đi qua các điểm. Có floor thì khép kín xuống tới đó. */
function curve(points: readonly Point[], floor?: number) {
  const all = [points[0], ...points, points[points.length - 1]]; let line = `M${points[0].join(" ")}`;
  for (let i = 1; i < all.length - 2; i++) {
    const [before, from, to, after] = all.slice(i - 1, i + 3);
    line += `C${round(from[0] + (to[0] - before[0]) / 6)} ${round(from[1] + (to[1] - before[1]) / 6)} ${round(to[0] - (after[0] - from[0]) / 6)} ${round(to[1] - (after[1] - from[1]) / 6)} ${to.join(" ")}`;
  }
  return floor === undefined ? line : `${line}V${floor}H${points[0][0]}Z`;
}
/** Mặt nước đều nhịp: level là mực giữa, lift là độ cao con sóng, length là một nhịp. */
function swell(width: number, level: number, lift: number, length: number, shift: number, floor: number) {
  const half = length / 2, start = shift - length; let line = `M${start} ${round(level)}`;
  for (let i = 0; i < (width + 2 * length) / half + 2; i++) {
    const x = start + i * half, y = round(level + (i % 2 ? lift : -lift));
    line += `C${round(x + half * .3642)} ${y} ${round(x + half * .6358)} ${y} ${round(x + half)} ${round(level)}`;
  }
  return `${line}V${floor}H${start}Z`;
}
/** Mép dưới của phần nền màu, lượn nhẹ rồi nhường chỗ cho lưới công cụ. */
const SHORE: readonly Point[] = [[-10, 344], [110, 350], [230, 344], [330, 350], [430, 345]];
function Art({ src, size }: { src: string; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang mẫu không cần bộ xử lý ảnh
  return <img className="hmd-art" src={src} width={size} height={size} alt="" loading="lazy" decoding="async" draggable={false}/>;
}
const Scene = ({ width = 414, height = 352, className = "", children }: { width?: number; height?: number; className?: string; children: ReactNode }) => <svg className={`hmd-scene ${className}`.trim()} viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">{children}</svg>;
const greeting = ({ hello }: HomeDesignData) => hello.join(" ");
const DateLine = ({ data: { today } }: Props) => <p className="hmd-date">{today.weekday}, {today.day} tháng {today.month}</p>;
/** Đầu trang: lời chào bên trái, ba nút sẵn có của Màn hình chính bên phải. */
const Head = ({ data, children }: Props & { children?: ReactNode }) => <header className="hmd-head">
  <div>{children ?? <><DateLine data={data}/><h1>{greeting(data)}</h1></>}</div>
  <nav className="hmd-keys" aria-label="Lối tắt màn hình chính">
    <button type="button" aria-label="Mở Xem nhanh" onClick={data.onQuickView}><Zap size={20} strokeWidth={1.9} aria-hidden="true"/></button>
    <button type="button" aria-label="Hoạt động gần đây" onClick={data.onRecent}><History size={20} strokeWidth={1.9} aria-hidden="true"/></button>
    <button type="button" aria-label="Mở trang cá nhân của tôi" onClick={data.onProfile}><span className="hmd-avatar">{data.avatar}</span></button>
  </nav>
</header>;
/** Lật mười thẻ: hai mũi tên và mười dấu. */
function Pager({ data: { cards, card, onCard } }: Props) {
  const total = cards.length, turn = (step: number) => onCard((card + step + total) % total);
  return <div className="hmd-pager" role="group" aria-label={`Thẻ ${card + 1} trên ${total}`}>
    <button type="button" aria-label="Thẻ trước" onClick={() => turn(-1)}><ChevronLeft size={18} strokeWidth={2.4} aria-hidden="true"/></button>
    <span aria-hidden="true">{cards.map(({ name }, index) => <i key={name} data-on={index === card || undefined}/>)}</span>
    <button type="button" aria-label="Thẻ tiếp theo" onClick={() => turn(1)}><ChevronRight size={18} strokeWidth={2.4} aria-hidden="true"/></button>
  </div>;
}
/** Một dòng việc có hình, tên và giờ. */
const TaskRow = ({ data, index }: Props & { index: 0 | 1 }) => {
  const task = data.tasks[index];
  return <button type="button" className="hmd-row" onClick={() => data.onTask(index)}><Art src={task.art} size={46}/><strong>{task.title}</strong><em data-soft={task.soft || undefined}>{task.time}</em></button>;
};

/* ---- 962 Ngày đầy nắng. Số ngày là khuôn chữ như màn hình khởi động; mực nắng trong khuôn lên theo giờ, chín giờ tối thì đầy. */
function Sunny({ data }: Props) {
  const key = useKey(), { today, tasks: [next, tip] } = data, level = 121 - 75 * (.26 + .74 * clamp((data.hour - 5) / 16));
  return <>
    <Head data={data}><h1>{greeting(data)}</h1><p className="hmd-date">Hôm nay có {data.count} việc</p></Head>
    <section className="hmd-card" aria-label="Hôm nay">
      <button type="button" className="hmd-day" aria-label={`${today.weekday}, ${today.day} tháng ${today.month}. Mở Lịch nhỏ`} onClick={data.onDay}><Scene width={146} height={174}>
        <clipPath id={key}><text x="70" y="121" textAnchor="middle" fontSize="104" fontWeight="900" letterSpacing="-6" transform="skewX(-9) translate(16 0)">{today.day}</text></clipPath>
        <g clipPath={`url(#${key})`}><rect width="146" height="174" fill="#edb300"/><path fill="#ffa733" d={swell(146, level - 6, 4.6, 74, 10, 200)}/><path fill="#15181f" d={swell(146, level, 4.6, 74, 24, 200)}/></g>
        <circle cx="58" cy="112" r="2.6" fill="#ffd02a" opacity=".6"/><circle cx="101" cy="118" r="2" fill="#ffd02a" opacity=".6"/>
        <text x="73" y="29" textAnchor="middle" fontSize="16.5" fontWeight="700" letterSpacing="-.2" fill="#15181f">{today.weekday}</text>
        <text x="73" y="156" textAnchor="middle" fontSize="15" fontWeight="620" letterSpacing="-.1" fill="#4d3b00">Tháng {today.month}</text>
      </Scene></button>
      <div className="hmd-side">
        <button type="button" onClick={() => data.onTask(0)}><em>{next.time}</em><strong>{next.title}</strong></button>
        <button type="button" onClick={() => data.onTask(1)}><em>Gợi ý, {tip.time}</em><strong>{tip.title}</strong></button>
        <Pager data={data}/>
      </div>
    </section>
  </>;
}

/* ---- 964 Tuần trên con sóng. Bảy ngày nằm trên một nhịp sóng, hôm nay ở đỉnh. */
const crest = (x: number) => 104 - 24 * Math.cos((x - 193) / 386 * 2 * Math.PI);
const CREST: readonly Point[] = Array.from({ length: 15 }, (_, i) => [i * 30 - 14, round(crest(i * 30 - 14))] as const);
function WeekWave({ data }: Props) {
  const { today, week, tasks: [next] } = data;
  return <>
    <Head data={data}><p className="hmd-date">Tháng {today.month}, năm {today.year}</p><h1>{greeting(data)}</h1></Head>
    <section className="hmd-card" aria-label="Tuần này">
      <button type="button" className="hmd-week" aria-label={`Hôm nay ${today.weekday}, ${today.day} tháng ${today.month}. Mở Lịch nhỏ`} onClick={data.onDay}><Scene width={386} height={200}>
        <rect width="386" height="200" fill="#fff"/><path fill="#ffc71a" opacity=".45" d={curve(CREST.map(([x, y]) => [x, round(y - 9)] as const), 220)}/><path fill="#ffa733" d={curve(CREST, 220)}/>
        {week.map(({ short, day, marked }, index) => {
          const x = round(30 + index * 54.3), y = crest(x);
          if (index === 3) return <g key={day}><circle cx={x} cy={round(y - 22)} r="42" fill="#ffc71a" opacity=".28"/><circle cx={x} cy={round(y - 22)} r="34" fill="#ffc71a"/>
            <text x={x} y={round(y - 34)} textAnchor="middle" fontSize="14" fontWeight="700" fill="#15181f">{short}</text><text x={x} y={round(y - 9)} textAnchor="middle" fontSize="29" fontWeight="820" letterSpacing="-1.2" fill="#15181f">{day}</text></g>;
          return <g key={day}><text x={x} y={round(y - 37)} textAnchor="middle" fontSize="14" fontWeight="600" fill="#6a5a2c">{short}</text><text x={x} y={round(y - 15)} textAnchor="middle" fontSize="21" fontWeight="720" letterSpacing="-.6" fill="#15181f">{day}</text>
            {marked && <circle cx={x} cy={round(y)} r="5" fill="#fff" stroke="#15181f" strokeWidth="2.4"/>}</g>;
        })}
      </Scene></button>
      <button type="button" className="hmd-next" onClick={() => data.onTask(0)}><strong>{next.title}</strong><span>{next.time}</span><i><ChevronRight size={19} strokeWidth={2.6} aria-hidden="true"/></i></button>
      <Pager data={data}/>
    </section>
  </>;
}

/* ---- 965 Ba khối màu. Giữ nền trang hiện tại: ảnh nhỏ của nền mặc định trên Màn hình chính. */
function Wallpaper() {
  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang mẫu không cần bộ xử lý ảnh
  return <img src="/home-designs/ground-v1.webp" width={HOME_SIZE.width} height={HOME_SIZE.height} alt="" loading="lazy" decoding="async" draggable={false}/>;
}
function ThreeBlocks({ data }: Props) {
  const [next, tip] = data.tasks;
  return <>
    <Head data={data}/>
    <section className="hmd-blocks" aria-label="Hôm nay">
      <button type="button" onClick={() => data.onTask(0)}><strong>{next.time}</strong><span>{next.title}</span><Art src={next.art} size={100}/></button>
      <button type="button" onClick={data.onDay}><strong>{data.count} việc</strong><span>hôm nay</span><Art src="/growth-art/goals-v1.webp" size={64}/></button>
      <button type="button" onClick={() => data.onTask(1)}><strong>{tip.short}</strong><span>{tip.time}</span><Art src={tip.art} size={66}/></button>
    </section>
    <Pager data={data}/>
  </>;
}

/* ---- 966 Bình minh. Bầu trời đổi theo giờ: ban ngày có mặt trời cười, tối có trăng ngủ và sao. */
const FAR: readonly Point[] = [[-10, 190], [70, 183], [170, 194], [260, 201], [345, 190], [430, 180]], NEAR: readonly Point[] = [[-10, 236], [90, 252], [210, 240], [330, 254], [430, 232]], FIELD: readonly Point[] = [[-10, 312], [100, 330], [220, 340], [330, 330], [430, 310]];
/** Sao: ngang, dọc, bán kính, độ rõ. */
const STARS = [[137, 33, 1, .49], [221, 69, 1, .9], [93, 22, 2.3, .48], [44, 79, 1, .92], [259, 106, 1, .74], [166, 172, 1, .73], [61, 78, 1, .74], [231, 123, 1, .74], [262, 71, 1, .73], [254, 91, 2.3, .84], [193, 163, 1.8, .6], [324, 125, 1.3, .49], [127, 91, 1.8, .81], [123, 173, 1, .71], [74, 65, 2.3, .66], [391, 21, 1.8, .62], [147, 91, 2.3, .48],
  [45, 53, 1, .48], [287, 117, 2.3, .59], [162, 120, 1, .92], [149, 111, 2.3, .48], [314, 30, 1.3, .65], [373, 91, 1.3, .67], [227, 156, 2.3, .88], [119, 78, 1.8, .79], [159, 47, 1, .54], [100, 47, 2.3, .87], [81, 55, 1.3, .66], [155, 103, 1.3, .8], [213, 112, 1, .68], [355, 168, 2.3, .65], [165, 89, 2.3, .48], [35, 43, 1.3, .5], [247, 25, 1.3, .72]] as const;
const SPARKS = [[214, 96, .9], [236, 150, .62], [150, 60, .55]] as const;
function Sky({ data }: Props) {
  const night = isEvening(data.hour);
  return <Scene height={896}>
    {night && <>{STARS.map(([x, y, r, opacity]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" opacity={opacity}/>)}
      {SPARKS.map(([x, y, size]) => <path key={x} transform={`translate(${x} ${y}) scale(${size})`} fill="#ffe28a" d="M0-9C1.4-3 3-1.4 9 0C3 1.4 1.4 3 0 9C-1.4 3-3 1.4-9 0C-3-1.4-1.4-3 0-9Z"/>)}</>}
    <circle cx="309" cy="186" r="106" fill="#fff" opacity={night ? .06 : .26}/><circle cx="309" cy="186" r="87" fill="#fff" opacity={night ? .07 : .3}/><circle cx="309" cy="186" r="67" fill={night ? "#ffe9ad" : "#ffc71a"}/>
    {night
      ? <><g fill="#f4d283"><circle cx="268" cy="150" r="7"/><circle cx="352" cy="182" r="5"/><circle cx="334" cy="134" r="4"/></g><path fill="none" stroke="#3a3566" strokeWidth="4.4" strokeLinecap="round" d="M281 156q7 6 14 0M323 156q7 6 14 0M297 172q12 9 24 0"/></>
      : <><path fill="none" stroke="#15181f" strokeWidth="4.6" strokeLinecap="round" d="M288 152v7M330 152v7M294 169q15 14 30 0"/><g fill="#ff9d3b" opacity=".55"><circle cx="277" cy="170" r="7.5"/><circle cx="341" cy="170" r="7.5"/></g></>}
    <path fill={night ? "#5b6fd0" : "#ffa733"} d={curve(FAR, 420)}/><path fill={night ? "#8b9be8" : "#ffbf5e"} d={curve(NEAR, 420)}/><path fill="#fffaf1" d={curve(FIELD, 900)}/>
  </Scene>;
}
const Sunrise = ({ data }: Props) => <>
  <Head data={data}><h1>{data.hello[0]}<br/>{data.hello[1]}</h1></Head>
  <DateLine data={data}/>
  <section className="hmd-card" aria-label="Việc gần nhất"><TaskRow data={data} index={0}/><TaskRow data={data} index={1}/><Pager data={data}/></section>
</>;

/* ---- 970 Bìa ba ngăn. Bấm nhãn nào thì tờ giấy của nhãn đó lên trước, bìa đổi theo màu nhãn. */
const FOLDERS = [{ label: "Hôm nay", left: 0, right: 137, colour: "#ffc71a" }, { label: "Ngày mai", left: 118, right: 262, colour: "#ffd3ad" }, { label: "Tuần này", left: 250, right: 386, colour: "#cfe0ff" }] as const;
/** Phần nhãn không bị nhãn khác che, theo trang đang mở: chữ nằm giữa phần đó và cũng là chỗ bấm. */
const SEEN = [[[0, 137], [143, 262], [262, 386]], [[0, 112], [118, 262], [268, 386]], [[0, 118], [118, 244], [250, 386]]] as const;
/** Bìa phía trước: nhãn nhô lên, hai bên nhãn lượn xuống thân bìa. Nhãn sát mép thì thẳng xuống. */
function folder(left: number, right: number) {
  const start = left ? `M0 67A24 24 0 0 1 24 43H${left - 23}A18 18 0 0 0 ${left - 6} 31L${left} 15A22 22 0 0 1 ${left + 21} 0` : "M0 26A26 26 0 0 1 26 0";
  const end = right < 386 ? `H${right - 21}A22 22 0 0 1 ${right} 15L${right + 6} 31A18 18 0 0 0 ${right + 23} 43H362A24 24 0 0 1 386 67` : "H360A26 26 0 0 1 386 26";
  return `${start}${end}V172A28 28 0 0 1 358 200H28A28 28 0 0 1 0 172Z`;
}
/** Hai nhãn nằm phía sau: chỉ thấy phần nhãn. */
const flap = (left: number, right: number) => `M${left} 60V18A18 18 0 0 1 ${left + 18} 0H${right - 18}A18 18 0 0 1 ${right} 18V60Z`;
function Folder({ data }: Props) {
  const [open, setOpen] = useState(0), front = FOLDERS[open], sheet = data.sheets[open];
  return <>
    <Head data={data}/>
    <section className="hmd-folder" aria-label="Việc cần làm">
      <Scene width={386} height={200}>{FOLDERS.map(({ left, right, colour }, index) => index === open ? null : <path key={left} d={flap(left, right)} fill={colour}/>).reverse()}<path d={folder(front.left, front.right)} fill={front.colour}/></Scene>
      <div className="hmd-tabs" role="group" aria-label="Chọn trang">{FOLDERS.map(({ label }, index) => { const [left, right] = SEEN[open][index]; return <button key={label} type="button" aria-pressed={index === open} style={{ left, width: right - left }} onClick={() => setOpen(index)}>{label}</button>; })}</div>
      <div className="hmd-sheet">{sheet.map(({ title, time }, index) => <button key={title} type="button" onClick={() => data.onSheet(open, index)}><i aria-hidden="true"/><strong>{title}</strong>{time && <em>{time}</em>}</button>)}</div>
      <Pager data={data}/>
    </section>
  </>;
}

/* ---- 974 Sáng, chiều, tối. Ba khung nhìn vào cùng một dãy đồi, mỗi khung một buổi. */
const PART_WIDTH = 123.4, PART_STEP = 131.4;
const HILLS: readonly Point[] = [[-20, 150], [50, 136], [122, 152], [196, 138], [270, 150], [340, 132], [410, 146]], SLOPES: readonly Point[] = [[-20, 176], [60, 166], [150, 178], [230, 166], [310, 178], [410, 164]];
const PART_COLOURS = [["#ffbf4d", "#ffa733"], ["#ff9420", "#f07f10"], ["#3a4892", "#2a3576"]] as const;
const PART_STARS = [[76, 128, 1.9, .97], [89, 136, 1, .92], [93, 105, 1, .95], [19, 116, 1, .69], [17, 105, 1.9, .61], [37, 136, 1.4, .58], [95, 100, 1.9, .72], [21, 139, 1, .6], [30, 139, 1, .64], [114, 119, 1.9, .81], [26, 139, 1, .98], [106, 108, 1.4, .71], [111, 106, 1.4, .65], [74, 94, 1.9, .85], [13, 110, 1.4, .74], [41, 116, 1.9, .59]] as const;
const PART_LIGHTS = [
  <g key="sun"><circle cx="62" cy="134" r="56" fill="#fff" opacity=".3"/><circle cx="62" cy="134" r="45" fill="#fff" opacity=".3"/><circle cx="62" cy="134" r="34" fill="#ffb81a"/><path fill="none" stroke="#15181f" strokeWidth="3" strokeLinecap="round" d="M51 116v4M73 116v4M54 126q8 7 16 0"/></g>,
  null,
  <g key="moon">{PART_STARS.map(([x, y, r, opacity]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" opacity={opacity}/>)}<path fill="#ffe28a" d="M104 20a17 17 0 1 0 8 27a14 14 0 0 1-8-27z"/></g>,
];
const DayParts = ({ data }: Props) => <>
  <Head data={data}/>
  <section className="hmd-parts" aria-label="Sáng, chiều, tối">{data.parts.map(({ name, lines, art }, index) => {
    const [hill, slope] = PART_COLOURS[index], shift = `translate(${round(-index * PART_STEP)} 0)`;
    return <button key={name} type="button" onClick={data.onDay}>
      <Scene width={PART_WIDTH} height={192}>{PART_LIGHTS[index]}<g transform={shift}><path fill={hill} d={curve(HILLS, 210)}/><path fill={slope} d={curve(SLOPES, 210)}/></g></Scene>
      <strong>{name}</strong><span>{lines.map(line => <b key={line}>{line}</b>)}</span>{art && <Art src={art} size={index < 2 ? 82 : 80}/>}
    </button>;
  })}</section>
  <Pager data={data}/>
</>;

/* ---- 978 Thư sáng. Lá thư ngắn của Cò Vàng nằm trong phong bì, có con tem ghi ngày. */
const TEETH: readonly Point[] = [...Array.from({ length: 8 }, (_, i) => [[2 + i * 8, 0], [2 + i * 8, 72]] as const).flat(), ...Array.from({ length: 9 }, (_, i) => [[0, 4 + i * 8], [60, 4 + i * 8]] as const).flat()];
/** "Nộp tiền nhà" thành "Nhớ nộp" và "tiền nhà nhé!": xuống dòng sau động từ cho hai dòng cân nhau. */
function letterLines(title: string) {
  const [verb, ...rest] = title.split(" ");
  return [`Nhớ ${verb.toLocaleLowerCase("vi")}`, `${rest.join(" ")} nhé!`.trim()] as const;
}
function MorningLetter({ data }: Props) {
  const key = useKey(), { today, tasks: [next] } = data, [first, second] = letterLines(next.title);
  return <>
    <Head data={data}/>
    <section className="hmd-letter" aria-label="Thư của Cò Vàng">
      <Scene><path d="M20 216L44 200H370L394 216V326H20Z" fill="#ef9a14"/></Scene>
      <Scene className="hmd-paper"><path d="M42 146A20 20 0 0 1 62 126H352A20 20 0 0 1 372 146V330H42Z" fill="#fff"/></Scene>
      <Scene><g transform="translate(296 140)"><rect width="60" height="72" fill="#ffa733"/>{TEETH.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#fff"/>)}<circle cx="30" cy="31" r="22" fill="#ffd23f"/><image href="/tro-ly-icon-v1.webp" x="5" y="3" width="50" height="50"/>
        <rect x="3" y="51" width="54" height="18" fill="#ffa733"/><text x="30" y="65.5" textAnchor="middle" fontSize="14" fontWeight="760" letterSpacing="-.3" fill="#15181f">{today.day}.{today.month}</text></g></Scene>
      <Scene className="hmd-paper"><defs><linearGradient id={key} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd540"/><stop offset="1" stopColor="#ffc107"/></linearGradient></defs>
        <path d="M14 222Q14 212 23 217L188 291Q207 299 226 291L391 217Q400 212 400 222V318A28 28 0 0 1 372 346H42A28 28 0 0 1 14 318Z" fill={`url(#${key})`}/><path d="M22 338L150 276M392 338L264 276" stroke="#eeab00" strokeWidth="2" strokeLinecap="round" opacity=".75"/></Scene>
      <button type="button" className="hmd-words" onClick={() => data.onTask(0)}><em>{next.when}</em><strong>{first}<br/>{second}</strong></button>
    </section>
    <Pager data={data}/>
  </>;
}

/* ---- 980 Mảng nghiêng. Bốn mảng màu nghiêng theo nét chữ của logo, tràn ra hai mép. Mảng nghiêng, chữ đứng thẳng. */
const Slanted = ({ data }: Props) => {
  const { today, tasks: [next, tip] } = data;
  return <>
    <Head data={data}/>
    <section className="hmd-slants" aria-label="Hôm nay">
      <button type="button" onClick={() => data.onTask(0)}><strong>{next.time}</strong><span>{next.title}</span><Art src={next.artLarge} size={112}/></button>
      <button type="button" onClick={data.onDay}><strong>{today.day}</strong><span>tháng {today.month}</span></button>
      <button type="button" onClick={data.onDay}><strong>{data.count} việc</strong><span>hôm nay</span></button>
      <button type="button" onClick={() => data.onTask(1)}><strong>{tip.brief}</strong><span>{tip.time}</span><Art src={tip.artLarge} size={66}/></button>
    </section>
    <Pager data={data}/>
  </>;
};

/* ---- 982 Hàng ô tròn. Hàng ô vuốt ngang được, ô đang xem viền cam và có mũi nhọn nối xuống thẻ vàng. */
const TINTS = ["#ffc71a", "#d5f0dc", "#e6defc", "#ffe3cc", "#ffe0d6", "#dbe7ff", "#fff0b8", "#d5f0dc", "#ffe0ea", "#ffe3cc"];
const Circles = ({ data }: Props) => {
  const [next] = data.tasks;
  return <>
    <Head data={data}/>
    <div className="hmd-circles" role="group" aria-label="Mười thẻ">{data.cards.map(({ name, art }, index) => <button key={name} type="button" aria-pressed={index === data.card} onClick={() => data.onCard(index)}><i style={{ background: TINTS[index % TINTS.length] }}><Art src={art} size={46}/></i><span>{name}</span>{index === data.card && <svg className="hmd-notch" viewBox="0 0 26 12" width="26" height="12" aria-hidden="true"><path d="M0 12C6 12 8 9 10.5 4Q13-1 15.5 4C18 9 20 12 26 12Z" fill="#ffd640"/></svg>}</button>)}</div>
    <section className="hmd-card" aria-label={data.cards[data.card].name}>
      <button type="button" className="hmd-next" onClick={() => data.onTask(0)}><em>{next.when}</em><strong>{next.title}</strong>{next.wait && <span>{next.wait}</span>}</button><Art src={next.artLarge} size={128}/>
    </section>
  </>;
};

/* ---- 986 Phố nhà ống. Mười căn nhà vẽ phẳng, nhìn thẳng; biển hiệu là biểu tượng của thẻ. Căn đang xem sơn vàng, cao hơn và sáng đèn. */
const STREET = { left: 14, step: 38.6, width: 36.2, floor: 324 };
const HEIGHTS = [98, 88, 106, 80, 100, 86, 110, 82, 102, 90], PAINTS = ["#f6d98a", "#ffab93", "#9fdcbf", "#a8c8ff", "#cdbfff", "#ffcb98", "#9ad6dc", "#ffbacb", "#f3d896", "#b5dd9b"], ROOFS = [0, 1, 3, 2, 0, 1, 3, 2, 1, 0];
const ACTIVE_HEIGHT = 132, ACTIVE_PAINT = "#ffc71a";
/** Mái: 0 mái bằng, 1 mái dốc, 2 mái vòm, 3 mái bằng có bồn nước. */
function Roof({ kind, x, y, paint }: { kind: number; x: number; y: number; paint: string }) {
  const { width } = STREET, end = round(x + width), middle = round(x + width / 2), base = round(y + 1);
  if (kind === 1) { const d = `M${round(x - 2)} ${base}L${middle} ${round(y - 15)}L${round(end + 2)} ${base}Z`; return <><path d={d} fill={paint}/><path d={d} fill="#15181f" opacity=".16"/></>; }
  if (kind === 2) { const d = `M${round(x + 3)} ${base}V${round(y - 3)}A${width / 2 - 3} ${width / 2 - 6} 0 0 1 ${round(end - 3)} ${round(y - 3)}V${base}Z`; return <><path d={d} fill={paint}/><path d={d} fill="#fff" opacity=".28"/></>; }
  if (kind === 3) { const d = `M${round(x + 4)} ${base}v-6h${width - 8}v6z`; return <><path d={d} fill={paint}/><path d={d} fill="#15181f" opacity=".12"/><rect x={round(end - 19)} y={round(y - 15)} width="13" height="10" rx="3" fill="#dfe6f2"/><path d={`M${round(end - 16)} ${round(y - 5)}v2M${round(end - 9)} ${round(y - 5)}v2`} stroke="#9aa5b8" strokeWidth="2"/></>; }
  const slab = { x: round(x - 1.5), y: round(y - 5), width: width + 3, height: 8, rx: 2.5 };
  return <><rect {...slab} fill={paint}/><rect {...slab} fill="#15181f" opacity=".13"/></>;
}
function House({ index, active, Icon }: { index: number; active: boolean; Icon: LucideIcon }) {
  const { left, step, width, floor } = STREET, x = round(left + index * step + 1.2), height = active ? ACTIVE_HEIGHT : HEIGHTS[index % HEIGHTS.length], paint = active ? ACTIVE_PAINT : PAINTS[index % PAINTS.length], y = floor - height, middle = round(x + width / 2);
  const storeys = Array.from({ length: Math.max(0, Math.ceil((height - 91) / 24)) }, (_, i) => y + 45 + i * 24);
  return <g>
    <Roof kind={ROOFS[index % ROOFS.length]} x={x} y={y} paint={paint}/><rect x={x} y={y} width={width} height={height} fill={paint}/>
    <rect x={round(middle - 14)} y={y + 9} width="28" height="28" rx="9" fill="#fff"/><Icon x={round(middle - 9)} y={y + 14} width={18} height={18} strokeWidth={2.2} color="#15181f"/>
    {storeys.map(top => <g key={top}><rect x={round(x + 6)} y={top} width={width - 12} height="13" rx="3" fill={active ? "#fff6cf" : "#fff"} opacity={active ? 1 : .8}/><path d={`M${middle} ${top}v13`} stroke={paint} strokeWidth="2.2"/><rect x={round(x + 4)} y={top + 14} width={width - 8} height="3" rx="1.5" fill="#15181f" opacity=".2"/></g>)}
    <path d={`M${round(x + 3)} ${floor - 27}h${width - 6}l2.5 7h-${width - 1}z`} fill="#fff" opacity=".85"/><rect x={round(middle - 8)} y={floor - 19} width="16" height="19" rx="2.5" fill={active ? "#15181f" : "#fff"} opacity={active ? 1 : .8}/>
  </g>;
}
const Street = ({ data }: Props) => {
  const { cards, card, tasks: [next] } = data, { left, step, floor } = STREET, middle = (index: number) => left + index * step + step / 2;
  return <>
    <Head data={data}/>
    <section className="hmd-bubble" aria-label={cards[card].name}>
      <button type="button" className="hmd-next" onClick={() => data.onTask(0)}><strong>{next.title}</strong><span>{next.when}</span></button><Art src={next.artLarge} size={60}/>
      <svg className="hmd-tail" style={{ left: clamp(middle(card) - 27, 7, 353) }} viewBox="0 0 26 13" width="26" height="13" aria-hidden="true"><path d="M0 0H26C20 0 18 3 15.5 8.5Q13 13.5 10.5 8.5C8 3 6 0 0 0Z" fill="#fff"/></svg>
    </section>
    <Scene>
      <path fill="#ffe3a0" d={curve([[-10, 250], [70, 232], [150, 248], [240, 226], [330, 246], [430, 230]], 340)}/>
      {cards.map(({ name, Icon }, index) => <House key={name} index={index} active={index === card} Icon={Icon}/>)}
      <path fill="#ffdf94" d={`M-10 ${floor}H430V349H-10Z`}/><path fill="#fffaf1" d={curve(SHORE, 352)}/><rect y={floor} width="414" height="5" fill="#e9c677"/>
      {cards.map(({ name }, index) => { const wide = index === card ? 20 : 6; return <rect key={name} x={round(middle(index) - wide / 2)} y={floor + 12} width={wide} height="6" rx="3" fill="#15181f" opacity={index === card ? 1 : .25}/>; })}
    </Scene>
    <div className="hmd-doors" role="group" aria-label="Mười thẻ">{cards.map(({ name }, index) => <button key={name} type="button" aria-label={name} aria-pressed={index === card} onClick={() => data.onCard(index)}/>)}</div>
  </>;
};

/* ---- 988 Mái hiên. Mái bạt sọc, bảng ghi hôm nay có gì, quầy cam để lật thẻ, Cò Vàng đứng quầy. */
const STRIPES = 9;
function Awning({ data }: Props) {
  const key = useKey(), [next, tip] = data.tasks, top = (i: number) => round(32 + i * 350 / STRIPES), foot = (i: number) => round(8 + i * 398 / STRIPES), scallop = round(398 / STRIPES / 2);
  return <>
    <Head data={data}/>
    <section className="hmd-shop" aria-label="Hôm nay có">
      <Scene>
        <defs><linearGradient id={`${key}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b4300" stopOpacity=".2"/><stop offset="1" stopColor="#6b4300" stopOpacity="0"/></linearGradient><linearGradient id={`${key}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".3"/><stop offset="1" stopColor="#6b4300" stopOpacity=".1"/></linearGradient></defs>
        <path d="M24 150H390V318A26 26 0 0 1 364 344H50A26 26 0 0 1 24 318Z" fill="#fff"/><path d="M24 296H390V318A26 26 0 0 1 364 344H50A26 26 0 0 1 24 318Z" fill="#ffa733"/><rect x="16" y="290" width="382" height="10" rx="5" fill="#ffbf66"/><rect x="24" y="158" width="366" height="34" fill={`url(#${key}a)`}/>
        {Array.from({ length: STRIPES }, (_, i) => <path key={i} d={`M${top(i)} 118L${top(i + 1)} 118L${foot(i + 1)} 158A${scallop} 15 0 0 1 ${foot(i)} 158Z`} fill={i % 2 ? "#fff" : "#ffc71a"}/>)}
        <path d="M32 118H382L406 158H8Z" fill={`url(#${key}b)`}/><rect x="28" y="113" width="358" height="8" rx="4" fill="#e99a12"/>
      </Scene>
      <i className="hmd-keeper"><Art src="/onboarding/co-vang-welcome-v167.webp" size={128}/></i>
      <p>Hôm nay có</p>
      <button type="button" onClick={() => data.onTask(0)}><strong>{next.title}</strong><i aria-hidden="true"/><em>{next.time}</em></button>
      <button type="button" onClick={() => data.onTask(1)}><strong>{tip.brief}</strong><i aria-hidden="true"/><em>{tip.time}</em></button>
    </section>
    <Pager data={data}/>
  </>;
}

/* ---- 989 Ô ăn quan. Mười ô dân là mười thẻ; hai ô quan ghi ngày và số việc hôm nay. */
const PEBBLES = [[60, 220, 7, 5.5, "#ffd640"], [47, 227, 5, 4, "#ffa733"], [59, 307, 6, 5, "#ffa733"], [72, 312, 4.5, 3.8, "#ffd640"], [354, 220, 6.5, 5, "#ffa733"], [367, 228, 5, 4, "#ffd640"], [355, 308, 7, 5.5, "#ffd640"], [368, 300, 4.5, 3.8, "#ffa733"]] as const;
const Mancala = ({ data }: Props) => {
  const { today, cards, card, count, tasks: [next] } = data, quan = { textAnchor: "middle", fill: "#15181f" } as const;
  return <>
    <Head data={data}/>
    <button type="button" className="hmd-next" onClick={() => data.onTask(0)}><Art src={next.artLarge} size={60}/><span><strong>{next.title}</strong><em>{next.when}</em></span></button>
    <div className="hmd-board">
      <Scene><rect x="14" y="186" width="386" height="156" rx="78" fill="#ffb03a"/><path d="M80 193H92A71 71 0 0 0 92 335H80ZM334 193H322A71 71 0 0 1 322 335H334Z" fill="#fff"/>
        {PEBBLES.map(([x, y, rx, ry, fill]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry={ry} fill={fill}/>)}
        <text x="54" y="262" {...quan} fontSize="30" fontWeight="820" letterSpacing="-1.6">{today.day}</text><text x="54" y="284" {...quan} fill="#5f4a0c" fontSize="15.5" fontWeight="680" letterSpacing="-.31">{today.short}</text>
        <text x="360" y="262" {...quan} fontSize="30" fontWeight="820" letterSpacing="-.6">{count}</text><text x="360" y="283" {...quan} fill="#5f4a0c" fontSize="14.5" fontWeight="660" letterSpacing="-.29">việc</text></Scene>
      <div className="hmd-pits" role="group" aria-label="Mười thẻ">{cards.map(({ name, art }, index) => <button key={name} type="button" aria-label={name} aria-pressed={index === card} onClick={() => data.onCard(index)}><Art src={art} size={39}/></button>)}</div>
    </div>
  </>;
};

/** Các mẫu trong kho, theo số. */
export const HOME_DESIGNS: readonly HomeDesign[] = [
  { id: "962", name: "Ngày đầy nắng", note: "Số ngày là khuôn chữ của màn hình khởi động: nắng dâng dần theo giờ, tới tối thì đầy.", Top: Sunny },
  { id: "964", name: "Tuần trên con sóng", note: "Bảy ngày nằm trên con sóng cam, hôm nay là mặt trời ở đỉnh sóng.", Top: WeekWave },
  { id: "965", name: "Ba khối màu", note: "Mỗi điều một khối màu có hình: việc sắp tới, việc hôm nay, một gợi ý. Nền trang giữ như hiện tại.", Top: ThreeBlocks, Ground: Wallpaper },
  { id: "966", name: "Bình minh", note: "Buổi sáng có mặt trời cười ló lên sau thẻ, trời vàng nối tiếp màn hình khởi động.", Top: Sunrise, Ground: Sky,
    evening: { name: "Bình minh, vào buổi tối", note: "Cùng mẫu khi trời tối: trăng ngủ, trời sao, lời chào và việc đổi theo buổi." } },
  { id: "970", name: "Bìa ba ngăn", note: "Ba nhãn bìa Hôm nay, Ngày mai, Tuần này. Bấm nhãn nào là đổi sang trang giấy đó.", Top: Folder },
  { id: "974", name: "Sáng, chiều, tối", note: "Ba khung ghép thành bức tranh cả ngày, việc nằm đúng buổi của nó.", Top: DayParts },
  { id: "978", name: "Thư sáng", note: "Mỗi sáng một lá thư ngắn của Cò Vàng, đọc là biết việc trong ngày.", Top: MorningLetter },
  { id: "980", name: "Mảng nghiêng", note: "Các ô màu nghiêng như nét chữ của logo, chạy tràn hai mép.", Top: Slanted },
  { id: "982", name: "Hàng ô tròn", note: "Mười thẻ thành một hàng ô tròn có tên, bấm thẳng vào thẻ cần xem.", Top: Circles },
  { id: "986", name: "Phố nhà ống", note: "Mười căn nhà là mười thẻ. Căn đang xem cao hơn và sáng đèn.", Top: Street },
  { id: "988", name: "Mái hiên", note: "Như quán quen đầu ngõ: dưới mái hiên là bảng ghi hôm nay có gì.", Top: Awning },
  { id: "989", name: "Ô ăn quan", note: "Bàn ô ăn quan có đúng mười ô cho mười thẻ, bấm ô nào xem thẻ đó.", Top: Mancala },
];

/** Nền và phần trên của một mẫu. Nơi dùng đặt phần còn lại của Màn hình chính vào children. */
export function HomeDesignPage({ design: { id, Top, Ground }, data, children }: Props & { design: HomeDesign; children?: ReactNode }) {
  return <div className={`hmd hmd${id}`} data-evening={isEvening(data.hour) || undefined}>
    <div className="hmd-ground" aria-hidden="true">{Ground && <Ground data={data}/>}</div>
    <div className="hmd-top"><Top data={data}/></div>
    {children}
  </div>;
}
