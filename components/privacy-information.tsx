import {PRIVACY_DATA,PRIVACY_LIMITS,PRIVACY_PUBLICATION} from '../content/privacy-catalog';
export function PrivacyInformation({standalone=false}:{standalone?:boolean}){
 return <article className={'privacy-information'+(standalone?' is-standalone':'')}>
  <header><span>THÔNG TIN DỮ LIỆU · {PRIVACY_PUBLICATION.reviewedAt}</span><h1>Quyền riêng tư của bạn</h1><p>Biết điều gì được giữ lại, ở đâu và cách bạn quản lý.</p></header>
  <aside className="privacy-publication-state"><strong>Bản thông tin hiện tại · đang hoàn thiện hồ sơ phát hành</strong><p>Chủ thể vận hành, kênh liên hệ và thời hạn lưu giữ hạ tầng còn cần được xác nhận. Trang này chưa thay thế chính sách phát hành đã hoàn tất.</p></aside>
  <nav aria-label="Mục thông tin riêng tư">{PRIVACY_DATA.map(row=><a key={row.id} href={'#privacy-'+row.id}>{row.name}</a>)}</nav>
  {PRIVACY_DATA.map(row=><section key={row.id} id={'privacy-'+row.id}><h2>{row.name}</h2><dl><dt>Dữ liệu</dt><dd>{row.data}</dd><dt>Mục đích</dt><dd>{row.use}</dd><dt>Nơi lưu / xử lý</dt><dd>{row.place}</dd><dt>Bạn có thể làm gì?</dt><dd>{row.control}</dd></dl></section>)}
  <section><h2>Lưu giữ và xoá dữ liệu</h2>{PRIVACY_LIMITS.map(text=><p key={text}>{text}</p>)}<a className="privacy-action" href="/xoa-tai-khoan">Cách xoá tài khoản & dữ liệu →</a></section>
  <section><h2>Nguồn chính sách dịch vụ</h2><p>Nhà cung cấp xử lý dữ liệu theo vai trò và dịch vụ thực tế được bật. Việc nêu nguồn không có nghĩa nhà cung cấp bảo trợ ứng dụng.</p><ul><li><a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer">Firebase / Google</a></li><li><a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare</a></li><li><a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener noreferrer">OpenAI — khi bạn chọn dùng phân tích AI</a></li></ul></section>
 </article>;
}
