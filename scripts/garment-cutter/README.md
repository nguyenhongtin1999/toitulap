# Bộ tách nền món đồ (Mặc gì)

Chạy trọn trong máy người dùng, ở một luồng riêng. Trang chụp gọi qua `lib/garment-cutter.ts`; luồng riêng là `public/cutout/cutter-1.js`. Ảnh không được gửi đi đâu.

| Tệp trong `public/cutout` | Là gì | Tải khi nào |
| --- | --- | --- |
| `cutter-1.js` | luồng riêng, nhận thông điệp `open`, `cut`, `name`, `encode`, `grid` | mở trang chụp |
| `engine-simd-1.wasm`, `engine-1.wasm` | phần tính toán, dựng từ `engine.c` và `mask.c` | mở trang chụp, chọn bản hợp với máy |
| `mask-1.bin` | mạng tách nền U²-Net-p (Apache-2.0), trọng số làm tròn về 8 bit | mở trang chụp |
| `kind-1.bin` | bộ đoán loại đồ tự huấn luyện, 27 con số ra | mở trang chụp |
| `webp-1.wasm` | bộ nén WebP dựng từ libwebp 1.6.0 và `webp.c` | chỉ khi máy không tự nén được WebP (Safari) |

Đổi nội dung một tệp thì tăng số ở cuối tên, vì trình duyệt được phép giữ tệp cũ rất lâu.

## Dựng lại phần tính toán

```
clang --target=wasm32 -O3 -ffast-math -nostdlib -fno-builtin \
  -Wl,--no-entry -Wl,--strip-all -Wl,--initial-memory=1048576 \
  [-msimd128] -o public/cutout/engine[-simd]-1.wasm scripts/garment-cutter/engine.c
```

`webp.c` cần mã nguồn libwebp và wasi-libc: dịch `webp.c` cùng `src/enc`, `src/utils`, `sharpyuv` và các tệp `src/dsp` không gắn với một loại máy, cờ `-O2 -DNDEBUG -DWEBP_REDUCE_CSP -DWEBP_DISABLE_STATS -DWEBP_REDUCE_SIZE`.

## Dạng tệp mạng (`*.bin`)

1. 4 byte: độ dài phần tiêu đề.
2. Tiêu đề JSON: `steps`, `scales`, `weights`, `size` (cạnh ảnh vào), `tensors`, `spectrum`, `input`, `output`, `shape`, `maxIn`, `maxOut`, và `labels` với bộ đoán.
3. `steps` × 12 số nguyên 32 bit: danh sách phép tính (1 chập 3×3, 2 gộp, 6 trung bình, 7 nối dày…).
4. `scales` số thực 32 bit: tỉ lệ từng kênh và độ lệch.
5. `weights` byte: trọng số, lưu căn bậc hai có dấu rồi làm tròn về 8 bit, nên số nhỏ vẫn đủ mịn.

## Bộ đoán loại đồ

Mạng nhỏ (chập 3×3, 16 → 96 kênh, ảnh vào 128 × 128 đã tách nền) học từ đầu trên bộ ảnh CC0 “Clothing dataset” và vài trăm hình túi tự vẽ. 27 số ra: 16 loại, tay dài, jean, 5 kiểu giày, 4 hướng xoay. Với ảnh chưa từng thấy, loại đứng đầu đúng khoảng 87%, loại đúng nằm trong ba lựa chọn đầu khoảng 96%. Vì vậy trang chụp luôn để người dùng sửa bằng một chạm, và `lib/clothing-kinds.mjs` còn dựa thêm vào màu, tỉ lệ và ô đang mở.

## Kiểm thử

`node --test tests/garment-cutter.test.mjs` chạy đúng các tệp ở trên trong Node với một tấm ảnh tự vẽ: phần giữ lại phải khớp chiếc áo, nét tô tay phải có tác dụng, ảnh nén ra đúng WebP.
