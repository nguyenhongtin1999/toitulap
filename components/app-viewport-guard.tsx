"use client";

import { useEffect } from "react";
import { installAppViewportGuard } from "../lib/app-viewport.mjs";

export function AppViewportGuard() {
  useEffect(() => installAppViewportGuard(document), []);
  return null;
}
