"use client";

import { useEffect } from "react";
import { installAppViewportGuard } from "../lib/app-viewport.mjs";
import { endLaunchTint } from "../lib/launch-theme";

export function AppViewportGuard() {
  useEffect(() => installAppViewportGuard(document), []);
  // Trang không có màn hình khởi động (Quyền riêng tư, Điều khoản…) thì trả màu thanh trạng thái về ngay.
  useEffect(() => { if (!document.querySelector(".launch")) endLaunchTint(); }, []);
  return null;
}
