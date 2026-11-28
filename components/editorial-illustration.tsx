"use client";
import { useEffect, useState, type ReactNode } from "react";
import { getEditorialImage } from "../lib/editorial-client";
import { LAUNDRY_EDITORIAL_ID, type LaundryEditorialId } from "../lib/laundry-editorial";

export function EditorialIllustration({ imageId, fallback, cardId = LAUNDRY_EDITORIAL_ID }: { imageId: string | null; fallback: ReactNode; cardId?: LaundryEditorialId }) {
  const [image, setImage] = useState<{ id: string; url: string } | null>(null);
  useEffect(() => {
    if (!imageId) return;
    const controller = new AbortController();
    let url: string | undefined;
    void getEditorialImage(imageId, controller.signal, cardId).then(blob => {
      if (!blob || controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setImage({ id: imageId, url });
    }).catch(() => undefined);
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [imageId, cardId]);
  return image && image.id === imageId
    ? <img className="la-editorial-icon" src={image.url} alt="" decoding="async" onError={() => setImage(null)} />
    : fallback;
}
