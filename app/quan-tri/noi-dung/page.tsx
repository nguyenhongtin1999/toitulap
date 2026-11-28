import type { Metadata } from "next";
import { EditorialWorkspace } from "../../../components/editorial-workspace";
import "./editorial.css";

export const metadata: Metadata = {
  title: "Quản trị nội dung · Tôi Tự Lập",
  robots: { index: false, follow: false },
};

export default function EditorialPage() {
  return <EditorialWorkspace />;
}
