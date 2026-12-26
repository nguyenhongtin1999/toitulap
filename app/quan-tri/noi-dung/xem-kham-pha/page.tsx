import type { Metadata } from "next";
import { ExplorePreview } from "../../../../components/explore-preview";

export const metadata: Metadata = {
  title: "Xem thử trang Khám phá · Tôi Tự Lập",
  robots: { index: false, follow: false },
};

export default function ExplorePreviewPage() {
  return <ExplorePreview />;
}
