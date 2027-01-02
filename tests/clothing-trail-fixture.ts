/**
 * Dựng phần khung bên ngoài cho những bài thử cả trang “Mặc gì”.
 * Trang bị che vẫn nằm trong cây, nên bài thử chỉ nhìn và bấm vào trang đang xem, như người dùng;
 * nút trở về nằm trên thanh tiêu đề của app, ngoài trang, nên được dựng ở đây.
 */
export const BACK='Trở về trang trước';
export function trailFrame(given:unknown){
 const document=given as Document,all=document.querySelectorAll.bind(document) as (selector:string)=>NodeListOf<Element>,seen=(selector:string)=>[...all(selector)].filter(node=>!node.closest('[data-under]'));
 Object.assign(document,{querySelectorAll:seen,querySelector:(selector:string)=>seen(selector)[0]||null});
 Object.defineProperty(document.body,'textContent',{configurable:true,get(){const copy=document.body.cloneNode(true) as HTMLElement;for(const node of copy.querySelectorAll('[data-under]'))node.remove();return copy.textContent;}});
 const button=document.createElement('button');button.setAttribute('aria-label',BACK);let back:(()=>void)|null=null,deep=false;button.addEventListener('click',()=>back?.());Object.assign(button,{__reactProps$khung:{}});
 return {
  /** Truyền thẳng cho ClothingWorkspace. */
  onBackChange:(next:(()=>void)|null,more=false)=>{back=next;deep=more;if(next)all('.mini-app-screen')[0].prepend(button);else button.remove();},
  /** Còn trang nào nằm bên dưới không. */
  deep:()=>!!back&&deep,
  /** Số trang đang nằm sẵn bên dưới trang đang xem. */
  under:()=>all('[data-under]').length
 };
}
