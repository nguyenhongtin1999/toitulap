// Tờ lịch 3D ở đầu trang Thói quen: mỗi viên trên lịch là một thói quen, xong việc nào thì viên đó sáng màu của nó.
// Tờ lịch là một ảnh dựng sẵn nhìn hơi nghiêng, nên vị trí viên phải đi qua đúng phép chiếu của ảnh (đo lúc dựng hình).

const VIEW = [0.219066, 0.003275, 0.452091, 0.000462, -0.232112, 0.511566, -0.013993, -0.00372] as const;
const SHIFT = [-0.00341, 0.00089] as const;
const DISC = 0.14474; // bề rộng một viên so với bề rộng ảnh
/** Tờ lịch có chỗ cho 12 viên; nhiều thói quen hơn thì 12 viên sáng theo tỉ lệ đã làm. */
export const CALENDAR_SPOTS = 12;
const ROWS: readonly (readonly number[])[] = [[], [1], [2], [3], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [3, 3, 3], [4, 3, 3], [4, 4, 3], [4, 4, 4]];

export type CalendarSpot = { left: number; top: number; width: number };

function project(x: number, z: number) {
  const [a, b, c, d, e, f, g, h] = VIEW, m = g * x + h * z + 1;
  return [((a * x + b * z + c) / m + SHIFT[0]) * 100, ((d * x + e * z + f) / m + SHIFT[1]) * 100] as const;
}
const near = (value: number) => Math.round(value * 100) / 100;

/** Chỗ đặt từng viên, tính theo % của ảnh: càng ít viên thì viên càng to. */
export function calendarSpots(count: number): CalendarSpot[] {
  const rows = ROWS[Math.max(0, Math.min(CALENDAR_SPOTS, count))]!, wide = Math.max(1, ...rows), three = rows.length === 3;
  const step = [0, 0, .84, .68, .53][wide]! * (three && wide === 3 ? .91 : 1);
  const size = three ? wide === 3 ? .8 : .78 : [0, 1.45, 1.3, 1.12, .92][wide]!;
  const lines = three ? [.13, -.35, -.83] : rows.length === 2 ? [.01, -.71] : [-.34];
  return rows.flatMap((cells, row) => Array.from({ length: cells }, (_, i) => {
    const [left, top] = project((i - (cells - 1) / 2) * step, lines[row]!);
    return { left: near(left), top: near(top), width: near(DISC * size * 100) };
  }));
}

export type CalendarDisc<T extends string> = CalendarSpot & { id: string; tone: T; on: boolean };
/** Viên của từng thói quen. Quá 12 thói quen thì 12 viên chung màu xanh, sáng theo tỉ lệ; chỉ sáng hết khi đã xong hết. */
export function calendarDiscs<T extends string>(habits: readonly { id: string; tone: T; done: boolean }[], shared: T): CalendarDisc<T>[] {
  const spots = calendarSpots(habits.length);
  if (habits.length <= CALENDAR_SPOTS) return habits.map((habit, i) => ({ ...spots[i]!, id: habit.id, tone: habit.tone, on: habit.done }));
  const lit = Math.floor(habits.filter(habit => habit.done).length / habits.length * CALENDAR_SPOTS);
  return spots.map((spot, i) => ({ ...spot, id: `cho-${i}`, tone: shared, on: i < lit }));
}
