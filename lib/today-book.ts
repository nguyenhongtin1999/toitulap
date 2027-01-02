// Các phần của Sổ ghi hôm nay. Mở thẳng một phần bằng quickView cùng tên, ví dụ Lộ trình 30 ngày mở phần Viết buổi tối.
export const BOOK_PARTS = ['brief', 'log', 'water', 'meals', 'habits', 'chores', 'evening', 'blocks'] as const;
export type BookPart = typeof BOOK_PARTS[number];
export const isBookPart = (value: unknown): value is BookPart => (BOOK_PARTS as readonly unknown[]).includes(value);
