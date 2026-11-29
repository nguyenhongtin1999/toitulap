// Góc Bình Yên 7 ngày (ported from the package's calm program). A day opens on its real date,
// days are done in order, a missed day can still be done later, and nothing is done ahead.
import type { CalmRun, LifeChange } from './life-spaces.ts';
export type { CalmRun } from './life-spaces.ts';
import { addDays } from './health-records.ts';

export type CalmTool = 'relax' | 'atmosphere' | 'release' | 'friends' | 'step';
export type CalmDayContent = { day: number; theme: string; intro: string; activity: string; tool: CalmTool; question: string };
// Intros and questions come from the package; the activities point to this app's own mood tools.
export const CALM_DAYS: CalmDayContent[] = [
  { day: 1, theme: 'Buông bỏ', intro: 'Ngày đầu tiên, mình học cách đặt xuống. Không cần buông hết mọi thứ cùng lúc, chỉ cần nhận ra điều gì đang làm lòng mình nặng nhất, nhìn nó một lúc, rồi nhẹ nhàng thả nó trôi đi như cách cơn mưa cuốn bụi khỏi mặt lá.', activity: 'Viết điều đang nặng lòng trong Xả lòng, không cần gửi cho ai. Xong thì thở chậm vài phút ở Thả lỏng.', tool: 'release', question: 'Hôm nay, bạn sẵn sàng buông xuống điều gì, dù chỉ một chút thôi?' },
  { day: 2, theme: 'Biết ơn', intro: 'Biết ơn không cần những điều lớn lao. Một ly nước ấm, một tin nhắn hỏi thăm, một buổi sáng không vội. Khi để ý, những điều nhỏ bé tử tế vẫn đang ở quanh mình mỗi ngày, chỉ là mình ít khi dừng lại để nhìn thấy chúng.', activity: 'Thả lỏng 3 phút với nhịp 5 giây vào, 5 giây ra. Mỗi nhịp thở vào, nghĩ về một điều nhỏ bạn đang có.', tool: 'relax', question: 'Ba điều nhỏ bé trong hôm nay khiến bạn thấy biết ơn là gì?' },
  { day: 3, theme: 'Tha thứ', intro: 'Tha thứ không phải là nói rằng chuyện đã qua là đúng, cũng không phải quên hết. Tha thứ là thôi mang theo cục đá đó mỗi ngày, đặt nó xuống vì đôi tay của chính mình cần được nhẹ cho những điều đang tới.', activity: 'Thả lỏng 5 phút theo nhịp tự nhiên. Lần lượt thả lỏng vai, hàm và bàn tay, như đặt từng gánh nặng xuống.', tool: 'relax', question: 'Có điều gì, với người khác hay với chính mình, bạn muốn nhẹ nhàng tha thứ hôm nay?' },
  { day: 4, theme: 'Yêu bản thân', intro: 'Mình thường tử tế với người khác dễ hơn với chính mình. Hôm nay, thử đối xử với bản thân như với một người bạn thân: không trách móc vì những điều chưa làm được, và ghi nhận những điều mình đã cố gắng tới giờ.', activity: 'Mở Không khí, chọn âm thanh bạn thấy êm nhất và ngồi yên vài phút, chỉ dành cho mình.', tool: 'atmosphere', question: 'Hôm nay bạn muốn nói một điều tử tế nào với chính mình?' },
  { day: 5, theme: 'Tĩnh lặng', intro: 'Giữa một ngày đầy tiếng ồn và thông báo, tĩnh lặng là món quà hiếm. Không cần trốn đi đâu xa, chỉ cần vài phút không lướt, không vội trả lời, để nghe xem khi mọi thứ yên xuống, lòng mình thật sự đang muốn gì.', activity: 'Thả lỏng 3 phút với nhịp 4 giây. Đếm thầm từng hơi thở từ 1 tới 10 rồi bắt đầu lại.', tool: 'relax', question: 'Khi thật sự tĩnh lặng, bạn nghe thấy lòng mình đang muốn nói điều gì?' },
  { day: 6, theme: 'Kết nối', intro: 'Bình yên không chỉ là chuyện của một mình. Một lời hỏi thăm, một cuộc gọi ngắn với người thân, một tin nhắn gửi đi không nhân dịp gì: những sợi dây nhỏ ấy giữ cho lòng mình ấm và đỡ chông chênh hơn nhiều.', activity: 'Mở Cùng bạn và chọn một lời nhắn ngắn cho một người bạn muốn hỏi thăm. Gửi hay không là do bạn.', tool: 'friends', question: 'Có ai bạn muốn kết nối lại không? Bạn sẽ nhắn cho họ điều gì đầu tiên?' },
  { day: 7, theme: 'Bắt đầu mới', intro: 'Ngày cuối của hành trình, và là ngày đầu của những ngày sau đó. Bắt đầu mới không cần hoành tráng: một điều thật nhỏ, làm đều mỗi ngày, cũng đủ đổi hướng cả một quãng đường dài. Cảm ơn bạn đã đi hết 7 ngày này.', activity: 'Thả lỏng 1 phút, rồi mở Một bước và chọn một việc vừa sức cho ngày mai.', tool: 'step', question: 'Từ ngày mai, một điều thật nhỏ bạn muốn bắt đầu cho chính mình là gì?' },
];

const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
export type CalmDayStatus = 'done' | 'open' | 'waiting' | 'locked';
export function calmState(run: CalmRun | null, today: string) {
  if (!run) return { started: false as const };
  const unlockedDay = Math.min(7, Math.max(1, diff(run.startDate, today) + 1));
  const nextDay = CALM_DAYS.find(d => !run.days[String(d.day)])?.day ?? null;
  const days = CALM_DAYS.map(content => {
    const done = run.days[String(content.day)] ?? null;
    const status: CalmDayStatus = done ? 'done' : content.day > unlockedDay ? 'locked' : content.day === nextDay ? 'open' : 'waiting';
    return { ...content, status, answer: done?.answer ?? '', completedDate: done?.completedDate ?? null, opensOn: addDays(run.startDate, content.day - 1) };
  });
  return { started: true as const, run, unlockedDay, nextDay, finished: run.finishedAt !== null, completed: days.filter(d => d.status === 'done').length, days, behind: nextDay !== null && nextDay < unlockedDay ? unlockedDay - nextDay : 0 };
}
export const calmStart = (today: string, previous: CalmRun | null): CalmRun => ({ startDate: today, days: {}, finishedAt: null, completedRuns: previous?.completedRuns ?? 0, totalAnswers: previous?.totalAnswers ?? 0 });
export function calmComplete(run: CalmRun, day: number, answer: string, today: string): { ok: true; run: CalmRun; finished: boolean } | { ok: false; reason: string } {
  const text = answer.trim().slice(0, 600), key = String(day);
  if (!text) return { ok: false, reason: 'Viết vài dòng cho câu hỏi của ngày này trước khi hoàn thành nhé.' };
  const existing = run.days[key];
  if (existing) return { ok: true, run: { ...run, days: { ...run.days, [key]: { answer: text, completedDate: existing.completedDate } } }, finished: false };
  if (run.finishedAt) return { ok: false, reason: 'Hành trình đã hoàn thành rồi.' };
  const state = calmState(run, today);
  if (!state.started || state.nextDay !== day) return { ok: false, reason: 'Mình đi từng ngày theo thứ tự nhé, hãy hoàn thành ngày đang chờ trước.' };
  if (day > state.unlockedDay) return { ok: false, reason: 'Ngày này chưa mở. Mỗi ngày hành trình mở thêm một ngày, mai quay lại nhé.' };
  const finished = day === 7;
  return { ok: true, finished, run: { ...run, days: { ...run.days, [key]: { answer: text, completedDate: today } }, totalAnswers: run.totalAnswers + 1, finishedAt: finished ? today : null, completedRuns: run.completedRuns + (finished ? 1 : 0) } };
}
export const calmChange = (run: CalmRun): LifeChange => ({ id: 'cm-run', kind: 'calm', day: null, data: run as unknown as Record<string, unknown> });
export const calmRunOf = (items: readonly { id: string; kind: string; data: Record<string, unknown> }[]) => (items.find(i => i.kind === 'calm')?.data as unknown as CalmRun | undefined) ?? null;
