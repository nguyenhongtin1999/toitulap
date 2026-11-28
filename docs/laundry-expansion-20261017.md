# Giặt đồ — bốn công cụ mới và tám nhóm đồ

Ngày 17/10/2026. Phát triển từ v301; giữ bìa đang dùng, sáu minh hoạ cũ, header, theme Sáng/Tối và Back từ mép trái.

## Nội dung và thao tác

| Phần mới | Kết quả thực tế |
| --- | --- |
| Giặt chung được không? | So hai món theo loại đồ, màu và nhãn. Chưa rõ nhãn, cấm giặt nước, màu mới hoặc nhóm không hợp thì tách. Muốn cân nhắc ghép phải tự đối chiếu cả nhiệt độ và mức giặt nhẹ trên hai nhãn. |
| Đong nước giặt | Dùng đúng liều ml người dùng đọc trên chai cho mẻ này. Đổi thành nắp đầy và phần ml còn lại chỉ khi biết dung tích đúng nắp. Tính tiền nước giặt / mẻ và số mẻ nguyên chai từ ml và giá thật. Không đổi kg thành lít hoặc tự suy liều từ tải máy. |
| Chăm đúng từng món | Tám nhóm: đồ tập, jean, áo in / đồng phục, khăn tắm, ga / vỏ gối / chăn, áo dài / lụa, len, đồ lót / ren. Mỗi nhóm ba bước ngắn, điều tránh và công cụ tiếp theo. Chặn xem cách giặt nếu chưa rõ nhãn hoặc cấm giặt nước. |
| Phiếu gửi & nhận đồ | Sau khi người dùng xác nhận đã giao: lưu số món, tên tiệm / mã phiếu, ngày hẹn, lời dặn và giá tạm tính. Nhận từng phần; so từng loại để không bỏ sót trường hợp tổng bằng nhau nhưng thiếu áo, dư quần. Soạn lời nhắn cần kiểm tra, xuất phiếu, tạo việc qua bước xác nhận và xoá từng phiếu có xác nhận. |

Việc phân nhóm trong công cụ hai món là quy tắc biên tập thận trọng dựa trên nguồn, không phải máy nhận diện chất liệu hay cam kết giặt chung an toàn. Không tự chọn nhiệt độ hoặc vòng vắt áp dụng cho mọi mã máy. Không dùng mẹo trộn chất tẩy hay đưa mốc giờ khô chắc chắn.

Lựa chọn hai món, liều và nhóm chăm đồ giữ trong lần mở trang, kể cả khi mở tra nhãn rồi quay lại. Back từ kết quả kiểm tra hai món về biểu mẫu; Back từ phiếu đang xem về danh sách. X vẫn đóng toàn bộ công cụ.

## Phiếu và dữ liệu

- Khóa dữ liệu: `ttl-os-laundry-receipts-v1`, đi qua appStorage và ACCOUNT_KEYS hiện có. Khách dùng dữ liệu trình duyệt; tài khoản dùng kho dữ liệu của tài khoản hiện tại. Không tạo kho localStorage riêng có thể lẫn tài khoản.
- Có kiểm tra cấu trúc lúc nhập / khôi phục. Tối đa 20 phiếu, không tự đẩy phiếu cũ ra. Mỗi loại từ 1–99 món lúc giao, 0–99 lúc nhận; không quy đổi thành kg.
- Lưu số đã nhận chưa hoàn tất phiếu. Chốt nhận cần đúng số từng loại và dấu xác nhận tình trạng; đổi số món sẽ bỏ dấu kiểm tra cũ. Không coi tick là máy hay tiệm đã xác minh.
- Phiếu đã lưu là bản ghi cố định của lần giao. Quay lại biểu mẫu vẫn liên kết phiếu cũ, tránh tạo bản trùng do bấm lặp; muốn thêm phiếu khác cần chọn rõ thao tác đó.
- Lỗi lưu hiển thị chưa lưu bền; có thể xuất bản sao và thử lại cùng mã phiếu. Thử nghiệm có trường hợp thiết bị hết dung lượng rồi hồi phục.
- Ngày hẹn là thông tin ghi trong phiếu. Không giả định đã đặt thông báo, đặt dịch vụ, trả tiền hoặc gửi tin cho tiệm.

## Nguồn đối chiếu

- ACI — liều theo đúng nhãn, dùng nắp đo của sản phẩm: https://www.cleaninginstitute.org/cleaning-tips/clothes/laundry-basics
- UNIQLO Việt Nam — nhãn chăm sóc và tách màu: https://www.uniqlo.com/vn/vi/special-feature/sustainability/repair-your-lifewear/product-care-label
- Nike — đồ tập, tách xơ / ma sát, tránh nước xả với đồ hút ẩm: https://www.nike.com/a/take-care-workout-clothes
- Levi’s — denim, lộn trái, nhiệt thấp theo nhãn, tránh phai / co: https://help.levi.com/hc/en-us/articles/15463553339917-Denim-care-and-washing
- VisualPrint — chăm hình in, tránh đặt bàn ủi lên hình: https://visualprint.nl/en/care-instructions/
- ACI — khăn sau dùng cần trải khô: https://www.cleaninginstitute.org/cleaning-tips/clothes/laundry-basics/do-i-need-wash
- Samsung Việt Nam — chăn cần đúng tải và chu trình máy hỗ trợ: https://www.samsung.com/vn/home-appliances/faq-washer/
- UNIQLO — đồ lụa, ưu tiên nhãn trước: https://faq-eu.uniqlo.com/articles/en_US/Knowledge/Silky-Care-Guide-EU
- GINETEX / Woolmark và các nguồn đã có được giữ cho ký hiệu / đồ len.

Các ví dụ áo dài, đồng phục, phòng trọ và giao tiệm là cách biên tập để áp dụng vào ngữ cảnh Việt Nam. Không yêu cầu mua thương hiệu trong nguồn. Nguồn của từng hướng dẫn được mở trong mục Nguồn hướng dẫn của công cụ.

## Minh hoạ

Dùng built-in image_gen qua skill imagegen; không dùng CLI/API fallback. Đã xem cả ba kết quả, chỉ đổi định dạng và giảm kích thước để dùng trên web; giữ alpha và nội dung ảnh. Không dùng ảnh AI vẽ ký hiệu hoặc thông số đong đo chính xác.

| Tệp đã tích hợp | Kích thước | Dung lượng |
| --- | --- | --- |
| /workspace/scratch/6ea60a691da4/ttl-laundry-refinement/public/laundry-art/mix-v3.webp | 720 × 720 | 70.286 byte |
| /workspace/scratch/6ea60a691da4/ttl-laundry-refinement/public/laundry-art/dose-v3.webp | 720 × 720 | 73.428 byte |
| /workspace/scratch/6ea60a691da4/ttl-laundry-refinement/public/laundry-art/care-v3.webp | 720 × 720 | 81.868 byte |

Tổng thêm 225.582 byte. Ảnh tạo mới là vật thể nền trong suốt, phối cobalt, lilac, peach, vàng bơ; không chữ, logo hay nhãn giả. Thẻ mới xếp theo hàng có minh hoạ; hướng dẫn tám nhóm chỉ mở một nhóm mỗi lần. Nền và chữ dùng cùng biến màu Aurora/Glass hiện tại; có nền đặc dự phòng và giảm chuyển động / trong suốt.

### Prompt chính xác đã dùng

#### mix

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished 3D editorial still-life illustration, isolated on a truly transparent background. Premium satin plastic, subtly textured fabric, lilac, cobalt blue, butter yellow, peach and warm off-white. Sophisticated playful Gen Z art direction, realistic soft contact shadows immediately under objects, crisp silhouette, studio lighting. Square composition, full objects in frame with generous 10% transparent padding. No words, letters, numbers, logos, watermark, UI, border, collage or sprite sheet. Two separate low lilac and pale peach laundry baskets: a carefully folded white shirt in one, a folded cobalt shirt and small blue denim garment in the other. One blank care tag attached to each shirt. The two baskets are side by side with clear separation and a small butter-yellow sparkle between them. The scene clearly communicates separating clothes by color, refined editorial sculpture.

#### dose

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished 3D editorial still-life illustration, isolated on a truly transparent background. Premium satin plastic, subtly textured fabric, lilac, cobalt blue, butter yellow, peach and warm off-white. Sophisticated playful Gen Z art direction, realistic soft contact shadows immediately under objects, crisp silhouette, studio lighting. Square composition, full objects in frame with generous 10% transparent padding. No words, letters, numbers, logos, watermark, UI, border, collage or sprite sheet. An elegant unbranded cobalt blue liquid laundry detergent bottle with its cap removed, a small translucent lilac measuring cup beside it and one off-white folded towel. The measuring cup contains a small amount of pale blue liquid but has NO graduation marks, digits, or labels. One tiny butter-yellow drop-shaped glass sculpture. Precise, clean everyday product-care still life, not a chemistry laboratory.

#### care

Use case: stylized-concept. Asset type: production illustration for the Vietnamese young-adult mobile app Tôi Tự Lập, laundry section. Create ONE polished 3D editorial still-life illustration, isolated on a truly transparent background. Premium satin plastic, subtly textured fabric, lilac, cobalt blue, butter yellow, peach and warm off-white. Sophisticated playful Gen Z art direction, realistic soft contact shadows immediately under objects, crisp silhouette, studio lighting. Square composition, full objects in frame with generous 10% transparent padding. No words, letters, numbers, logos, watermark, UI, border, collage or sprite sheet. A compact cobalt clothes hanger holding a peach collared short-sleeve shirt, a folded lilac sports top and a folded off-white towel arranged at its base. A blank cream care tag visible on the shirt and a small butter-yellow star sticker sculpture. Carefully rendered textile details and seams. Wardrobe care editorial, chic restrained fashion styling.

## Kiểm tra và giới hạn

- 100 bài kiểm tra đã đạt: bộ 99 bài và một bài tích hợp mới xác minh phiếu / nhận đồ từng phần qua phiên đăng nhập mới, không lẫn giữa hai tài khoản. Hai bộ Laundry chạy 305 lần dựng controller/SSR và 211 thao tác; đây không phải kiểm tra trình duyệt.
- Logic kiểm tra hai món, đổi ml/nắp và chi phí; giá chưa biết khác giá 0; tính thập phân bằng đơn vị phần mười ml.
- Phiếu: nhập / xuất qua normalizer tài khoản; ngày hợp lệ; nhận thiếu, dư, tổng khớp sai loại; xác nhận tình trạng; giới hạn 20 và dữ liệu sai bị loại.
- Controller/SSR cho ba công cụ, tám nhóm, lưu / mở lại / nhận phần / hoàn tất / xoá phiếu, lỗi lưu và khôi phục, đổi tài khoản. Kiểm tra điều hướng cũ, header, Health, Shopping và tài khoản hiện có.
- CSS giới hạn trong Laundry và biên dịch Safari 16; kiểm tra chín tệp WebP có alpha, ba tệp mới dưới 300 KB. TypeScript và build trước xuất bản.
- Môi trường không có control-browser. Chưa kiểm tra layout, bàn phím, focus, vị trí cuộn và gesture trên Safari / iPhone thực tế. Các test DOM giả không chứng minh layout trình duyệt.

