import Image from "next/image";
import type { CampaignBanner as CampaignBannerData } from "@/features/admin/types/campaign-banner";

export function CampaignBanner({ banner }: { banner: CampaignBannerData | { enabled: false } | null }) {
  if (!banner?.enabled) return null;
  if (banner.mode === "HTML") {
    // srcDoc keeps the campaign's CSS and JavaScript in an isolated origin.
    const styles = banner.css ? `<style>${banner.css}</style>` : "";
    const html = /<head([^>]*)>/i.test(banner.html) && /<\/head>/i.test(banner.html)
      ? banner.html.replace(/<head([^>]*)>/i, '<head$1><base target="_top">').replace(/<\/head>/i, `${styles}</head>`)
      : `<base target="_top">${styles}${banner.html}`;
    return <div className="relative w-full" style={{ height: banner.height }}><iframe title={banner.title} srcDoc={html} sandbox="allow-scripts allow-popups allow-top-navigation-by-user-activation" scrolling="no" className="block h-full w-full border-0" />{banner.targetUrl ? <a href={banner.targetUrl} aria-label={banner.title} className="absolute inset-0 z-10" /> : null}</div>;
  }
  return <a href={banner.targetUrl} aria-label={banner.title} className="block w-full overflow-hidden" style={{ height: banner.height }}><Image unoptimized width={1920} height={banner.height} src={banner.imageUrl} alt={banner.title} className="h-full w-full object-cover" /></a>;
}
