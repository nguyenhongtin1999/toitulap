// Khám phá · Nhãn dính mép trái ở đầu trang của mỗi túi, bản “Túi mù”. Phần vẽ là BagTag trong components/explore-bags.tsx.
export type TagIcon='lock'|'soon'|'saved'|'tet'|'friends';
type Lines=readonly [string]|readonly [string,string];
/** Một con số lớn rồi chữ xếp hai dòng. Túi chưa có gì để đếm thì con số nhường chỗ cho một hình nhỏ. */
export type TagParts={count:number;lines:Lines}|{icon:TagIcon;lines:Lines};
/** Cả nhãn thành một câu: “66 bài viết ngắn”. Dùng cho dòng nhỏ dưới túi trên kệ và cho trình đọc màn hình. */
export const tagText=(tag:TagParts)=>['count' in tag&&tag.count,...tag.lines].filter(part=>part!==false).join(' ');
