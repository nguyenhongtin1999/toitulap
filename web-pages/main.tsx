/// <reference types="vite/client" />
// Static web entry for GitHub Pages: the web app's own screen, guest mode, no Android wrapper.
import { createRoot } from "react-dom/client";
import { useSyncExternalStore } from "react";
import { installLocalApi } from "./local-api";
import { configureStoreEdition } from "../lib/store-edition-apply";
import { configureNativeEditorial } from "../lib/editorial-client";
import AppRoot from "../app/page";
import PrivacyPage from "../app/quyen-rieng-tu/page";
import DeletionPage from "../app/xoa-tai-khoan/page";
import TermsPage from "../app/dieu-khoan/page";
import { AppViewportGuard } from "../components/app-viewport-guard";
import "./app-styles";
import "./web.css";

// No server here: use the bundled content, as a build with no public feed does.
configureNativeEditorial(null);
installLocalApi();
// Xem trước bản Google Play trên trang thử: ?edition=play. Mặc định vẫn là bản đầy đủ.
if (new URLSearchParams(window.location.search).get("edition") === "play") configureStoreEdition("play");

// The site lives in a sub-folder, so root links ("/", "/quyen-rieng-tu") become in-page views.
const PAGES = ["quyen-rieng-tu", "xoa-tai-khoan", "dieu-khoan"] as const;
document.addEventListener(
  "click",
  (event) => {
    const link = (event.target as Element | null)?.closest?.("a[href]");
    const href = link?.getAttribute("href") || "";
    if (!href.startsWith("/") || href.startsWith("//")) return;
    event.preventDefault();
    const page = PAGES.find((name) => href === "/" + name || href.startsWith("/" + name + "?"));
    if (page) {
      window.location.hash = page;
      return;
    }
    // Home, or an account screen this guest build does not have: back to the app.
    history.pushState(null, "", window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  },
  true,
);

const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};
const readHash = () => window.location.hash.slice(1);

function WebApp() {
  const hash = useSyncExternalStore(subscribe, readHash);
  return (
    <>
      <AppViewportGuard />
      {hash === "quyen-rieng-tu" ? <PrivacyPage /> : hash === "xoa-tai-khoan" ? <DeletionPage /> : hash === "dieu-khoan" ? <TermsPage /> : <AppRoot />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<WebApp />);
