import type { Metadata } from "next";
import Script from "next/script";
import { Toaster } from "sonner";
import { buildSiteVerification, readSiteIntegrations } from "@/features/analytics/site-integrations";
import { siteOrigin } from "@/features/seo/article-seo";
import { JsonLd } from "@/features/seo/json-ld";
import { buildSiteStructuredData } from "@/features/seo/site-structured-data";
import { YaldaBanner } from "@/features/public/components/yalda-banner";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import "@/features/public/components/yalda-banner.css";

const siteIntegrations = readSiteIntegrations();

const title = "Iran Plaza | ایران پلازا";
const description = "مرجع معرفی و انتخاب بهترین کسب‌وکارهای ایران";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title,
  description,
  applicationName: "ایران پلازا",
  referrer: "origin-when-cross-origin",
  formatDetection: { address: false, email: false, telephone: false },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "ایران پلازا",
    url: "/",
    title,
    description,
  },
  twitter: { card: "summary", title, description },
  verification: buildSiteVerification(siteIntegrations),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className="h-full antialiased"
    >
      <head>
        <Script id="yektanet-analytics" strategy="beforeInteractive">
          {`!function (t, e, n) {
            t.yektanetAnalyticsObject = n;
            t[n] = t[n] || function () { t[n].q.push(arguments) };
            t[n].q = t[n].q || [];
            var a = new Date,
              r = a.getFullYear().toString() + "0" + a.getMonth() + "0" + a.getDate() + "0" + a.getHours(),
              c = e.getElementsByTagName("script")[0], s = e.createElement("script");
            s.id = "ua-script-G6gs1bvB";
            s.dataset.analyticsobject = n;
            s.async = 1;
            s.type = "text/javascript";
            s.src = "https://cdn.yektanet.ir/rg_woebegone/scripts_v3/G6gs1bvB/rg.complete.js?v=" + r;
            c.parentNode.insertBefore(s, c);
          }(window, document, "yektanet");`}
        </Script>
      </head>
      <body className="min-h-full flex flex-col">
        <JsonLd data={buildSiteStructuredData()} />
        <YaldaBanner />
        {children}
        <Toaster richColors position="top-center" dir="rtl" />
      </body>
    </html>
  );
}
