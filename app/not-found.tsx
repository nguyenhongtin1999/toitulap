import type { Metadata } from "next";
import Image from "next/image";
import "./not-found.css";

export const metadata: Metadata = { title: "Không thấy trang này | Tôi Tự Lập", robots: { index: false, follow: false } };

/** Địa chỉ gõ sai hoặc đường dẫn cũ. */
export default function NotFound() {
  return <main className="lost-page">
    <Image src="/onboarding/co-vang-welcome-v167.webp" alt="" width={1254} height={1254} sizes="220px" unoptimized priority />
    <h1>Cò Vàng không thấy trang này</h1>
    <p>Địa chỉ có thể bị gõ thiếu, hoặc trang đã được dời đi.</p>
    <a href="/">Về trang chính</a>
  </main>;
}
