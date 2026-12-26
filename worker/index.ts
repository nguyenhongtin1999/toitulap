import { handleAccountRequest, type AccountEnv } from "../server/account-service";
import { nativePreflight, withNativeCors } from "../server/native-cors";
import { handleWidgetsRequest } from "../server/widgets-data";
import { handleLifeRequest, LIFE_API } from "../server/life-store";
import { handleCommunityRequest } from "../server/community-service";
import { handleChecklistAiRequest, type ChecklistAiEnv } from "../server/checklist-ai";
import { handleEditorialRequest, type EditorialEnv } from "../server/editorial-service";
import { LAUNDRY_WEB_EDITORIAL_PATH } from "../lib/laundry-editorial";
import { editorialFeedArea, matchEditorialRoute } from "../lib/editorial-directory";
import { EDITORIAL_OVERVIEW_PATH } from "../lib/editorial-overview";
import { handleEditorialOverview } from "../server/editorial-overview";
import {CMS_ADMIN,CMS_READ,CMS_CARD_ADMIN} from "../lib/guide-cms";
import {handleGuideCmsRequest} from "../server/guide-cms-service";
import {handleCmsCardDelivery} from "../server/cms-card-delivery";
import {TV_CMS_ADMIN,TV_CMS_READ} from "../lib/tv-channel-cms";
import {handleTvChannelCms} from "../server/tv-channel-cms";
import {EXPLORE_DESIGN_ADMIN,EXPLORE_DESIGN_READ} from "../lib/explore-design";
import {handleExploreDesign} from "../server/explore-design";
import { EDITORIAL_CATALOG_PATH } from "../lib/editorial-catalog";
import { accountsThatExist, runMediaBackup, workersMd5, type MediaBucket } from "../server/media-backup";
/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env extends AccountEnv, ChecklistAiEnv, EditorialEnv {
  ASSETS: Fetcher;
  DB: D1Database;
  MEDIA_BACKUP?: MediaBucket;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === EDITORIAL_OVERVIEW_PATH) return handleEditorialOverview(request, env);
    if(url.pathname.startsWith(CMS_ADMIN+"/")||url.pathname.startsWith(CMS_READ+"/"))return handleGuideCmsRequest(request,env);
    if(url.pathname.startsWith(CMS_CARD_ADMIN+"/"))return handleCmsCardDelivery(request,env);
    if(url.pathname===TV_CMS_ADMIN||url.pathname.startsWith(TV_CMS_ADMIN+"/")||url.pathname===TV_CMS_READ)return handleTvChannelCms(request,env);
    if(url.pathname===EXPLORE_DESIGN_ADMIN||url.pathname===EXPLORE_DESIGN_READ)return handleExploreDesign(request,env);
    if (url.pathname === EDITORIAL_CATALOG_PATH || url.pathname === LAUNDRY_WEB_EDITORIAL_PATH || editorialFeedArea(url.pathname) || matchEditorialRoute(url.pathname)) return handleEditorialRequest(request, env);
    const preflight = nativePreflight(request, LIFE_API); if (preflight) return preflight;
    if (url.pathname.startsWith("/api/widgets/")) return withNativeCors(request, await handleWidgetsRequest(request), LIFE_API);
    if (url.pathname.startsWith("/api/assistant/checklist/")) return withNativeCors(request, await handleChecklistAiRequest(request, env), LIFE_API);
    if (url.pathname.startsWith("/api/community/")) return withNativeCors(request, await handleCommunityRequest(request, env), LIFE_API);
    if (url.pathname.startsWith(LIFE_API)) return withNativeCors(request, await handleLifeRequest(request, env), LIFE_API);
    if (url.pathname.startsWith("/api/account/")) return withNativeCors(request, await handleAccountRequest(request, env), LIFE_API);

    // Trang đọc nhẹ của Khám phá là tệp tĩnh (scripts/build-explore-pages.mjs), nên tới được đây là tên gõ sai hoặc món đã gỡ: đưa về trang liệt kê.
    if (/^\/kham-pha\/./.test(url.pathname)) return Response.redirect(new URL("/kham-pha/", url).href, 302);

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return handler.fetch(request, env, ctx);
  },
  // Mỗi giờ: chép ảnh mới/đổi từ R2 chính sang bucket sao lưu (không ghi vào bucket chính).
  async scheduled(_controller: unknown, env: Env, ctx: ExecutionContext): Promise<void> {
    if (!env.BUCKET || !env.MEDIA_BACKUP) return;
    const db = env.DB;
    ctx.waitUntil(runMediaBackup(env.BUCKET as unknown as MediaBucket, env.MEDIA_BACKUP, {
      accountsThatExist: db ? (ids) => accountsThatExist(db, ids) : undefined,
      md5: workersMd5,
    }).then((state) => console.log(`Media backup: copied ${state.lastRun?.copied ?? 0}, purged ${state.lastRun?.purged ?? 0}, failed ${state.lastRun?.failed ?? 0}`))
      .catch(() => console.error("Media backup failed")));
  },
};

export default worker;
