import type { Metadata, Viewport } from "next";
import { AppViewportGuard } from "../components/app-viewport-guard";
import { launchImages } from "../lib/launch-theme";
import { LAUNCH_GUARD } from "../lib/launch-guard";
import "./fonts.css";
import "./globals.css";
import "./accounts.css";
import "./account-pages.css";
import "./control-center.css";
import "./screen-lock.css";
import "./avatar-frames.css";
import "./life-tools.css";
import "./everyday.css";
import "./workspace-redesign.css";
import "./quick-start.css";
import "./meal-os.css";
import "./wallet-os.css";
import "./papers-os.css";
import "./departure.css";
import "./wellbeing.css";
import "./health-os.css";
import "./transport-os.css";
import "./mood-os.css";
import "./clothing-os.css";
import "./house-os.css";
import "./desk-focus.css";
import "./kitchen-upgrade.css";
import "./home-utilities.css";
import "./paper-note.css";
import "./home-explore.css";
import "./explore-bags.css";
import "./explore-finds.css";
import "./explore-shelf.css";
import "./explore-widget.css";
import "./home-checklist.css";
import "./home-apps.css";
import "./home-wallpaper.css";
import "./community-groups.css";
import "./day-actions.css";
import "./relief.css";
import "./day-collage.css";
import "./task-templates.css";
import "./today-home.css";
import "./today-rhythm.css";
import "./day-activity.css";
import "./coach-workspace.css";
import "./app-foundations.css";
import "./app-viewport.css";
import "./system-back-gesture.css";
import "./onboarding.css";
import "./clothing-bold.css";
import "./clothing-find.css";
import "./clothing-now.css";
import "./clothing-snap.css";
import "./clothing-howto.css";
import "./clothing-help.css";
import "./clothing-tet.css";
import "./clothing-learn.css";
import "./clothing-weekly.css";
import "./clothing-trend.css";
import "./clothing-dresser.css";
import "./house-genz.css";
import "./house-cleaning.css";
import "./house-desk.css";
import "./desk-decor.css";
import "./wallet-genz.css";
import "./bento.css";
import "./wallet-bento.css";
import "./wallet-home-cards.css";
import "./wallet-budget.css";
import "./mood-genz.css";
import "./today-bold.css";
import "./records-genz.css";
import "./packing-genz.css";
import "./packing-colorfigure.css";
import "./writing-genz.css";
import "./pause-buy-genz.css";
import "./laundry-genz.css";
import "./laundry-atelier.css";
import "./laundry-machine.css";
import "./notes-genz.css";
import "./transport-genz.css";
import "./moving-genz.css";
import "./housing-upgrade.css";

import "./pet-genz.css";
import "./habits.css";
import "./habit-bento.css";
import "./progress-bento.css";
import "./life-items.css";
import "./people-bento.css";
import "./growth-bento.css";
import "./reflect-bento.css";
import "./bento-dock.css";
import "./roommate-bento.css";
import "./incident-detail.css";
import "./incident-aurora.css";
import "./incident-playbook.css";
import "./incident-life.css";
import "./incident-tickets.css";
import "./fixes-aurora.css";
import "./incident-search.css";
import "./incident-detail-refresh.css";
import "./incident-action-flow.css";
import "./incident-fx.css";
import "./health-aurora.css";
import "./health-paper-glass.css";
import "./health-home-cards.css";
import "./health-shortcuts-refresh.css";
import "./shopping-paper-glass.css";
import "./meal-discovery.css";
import "./task-hub.css";
import "./task-hub-library.css";
import "./collections.css";
import "./saved-library.css";
import "./profile-workspace.css";
import "./profile-social.css";
import "./profile-mobile.css";
import "./profile-navigation.css";
import "./profile-models.css";
import "./home-highlights.css";
import "./app-library.css";
import "./guide-notebook.css";
import "./guide-page.css";
import "./library-books.css";
import "./library-reader.css";
import './wellbeing-clarity.css';
import './privacy-information.css';
import './launch-screen.css';
import './community-safety.css';
import './motion-widgets.css';
import './motion-cards.css';
import './motion-expand.css';
import './motion-springs.css';
import './motion.css';

export const metadata: Metadata = {
  metadataBase: new URL("https://toi-tu-lap.nguyenhongtin1999.workers.dev"),
  title: "Tôi Tự Lập — Việc nhỏ, cứ để Cò Vàng lo",
  description:
    "Ứng dụng cho đời sống tự lập: sắp xếp công việc, quản lý chi tiêu, chuẩn bị hằng ngày và xử lý tình huống cùng Cò Vàng.",
  applicationName: "Tôi Tự Lập",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Tôi Tự Lập",
    startupImage: launchImages(),
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    title: "Tôi Tự Lập",
    description: "Hãy dành năng lượng cho những điều thật sự quan trọng. Việc nhỏ, cứ để Cò Vàng lo.",
    // Zalo, Messenger nhớ ảnh theo địa chỉ: đổi ảnh thì tăng số v ở đây và trong web-pages/index.html.
    images: [{ url: "/og.jpg?v=2", width: 1200, height: 630, alt: "Tôi Tự Lập và mascot Cò Vàng" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tôi Tự Lập",
    description: "Việc nhỏ, cứ để Cò Vàng lo.",
    images: ["/og.jpg?v=2"],
  },
  icons: {
    icon: [{ url: "/favicon-32.png", sizes: "32x32", type: "image/png" }, { url: "/favicon-96.png", sizes: "96x96", type: "image/png" }],
    shortcut: "/favicon-32.png",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#E2EAF8" },
    { media: "(prefers-color-scheme: dark)", color: "#080A10" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem("ttl-device-appearance")||localStorage.getItem("ttl-os-appearance")||"light";var d=m==="dark"||((m==="auto"||m==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.style.colorScheme=d?"dark":"light";document.documentElement.dataset.reduceMotion=localStorage.getItem("ttl-device-reduce-motion")||localStorage.getItem("ttl-os-reduce-motion")||"false";document.documentElement.dataset.textSize=localStorage.getItem("ttl-device-text-size")||"default";document.documentElement.dataset.launch=(d?"dark":"light")+(document.documentElement.dataset.reduceMotion==="true"?" calm":"");var t=document.createElement("meta");t.id="launch-tint";t.name="theme-color";t.content=d?"#0D1329":"#FFC71A";document.head.prepend(t)}catch(e){}`,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: LAUNCH_GUARD }} />
      </head>
      <body
        className="antialiased"
      >
        <AppViewportGuard />
        {children}
      </body>
    </html>
  );
}
