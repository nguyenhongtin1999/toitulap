"use client";

import { useState, type ReactNode } from "react";

function Picture({ src, size, fallback }: { src: string; size: number; fallback?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return <img src={src} alt="" loading="lazy" decoding="async" width={size} height={size} onError={() => setFailed(true)}
    style={{ objectFit: "cover", borderRadius: 9, display: "block", flexShrink: 0, maxWidth: "100%" }}/>;
}

export function GuideEditorialPicture({ src, size = 36, fallback }: { src?: string; size?: number; fallback?: ReactNode }) {
  return src ? <Picture key={src} src={src} size={size} fallback={fallback}/> : fallback;
}
