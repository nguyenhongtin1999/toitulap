'use client';
import { useEffect, useState } from 'react';
import { TV_CMS_READ, parseTvCmsFeed, type TvCmsFeedChannel } from './tv-channel-cms';

/** Các kênh người quản trị đã đưa lên tivi (đọc một lần mỗi khi mở Xem nhanh). Không gửi gì về người dùng; lỗi mạng,
 * bản khách không có máy chủ hay dữ liệu không hợp lệ thì tivi chỉ có các kênh sẵn có. */
export function usePublishedTvChannels(): TvCmsFeedChannel[] {
  const [channels, setChannels] = useState<TvCmsFeedChannel[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(TV_CMS_READ, { cache: 'no-store', credentials: 'omit', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data) setChannels(parseTvCmsFeed(data)); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return channels;
}
