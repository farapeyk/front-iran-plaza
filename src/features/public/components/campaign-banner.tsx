import Image from "next/image";
import type { CampaignBanner as CampaignBannerData } from "@/features/admin/types/campaign-banner";

export function CampaignBanner({ banner }: { banner: CampaignBannerData | { enabled: false } | null }) {
  if (!banner?.enabled) return null;
  if (banner.mode === "HTML") {
    // srcDoc keeps the campaign's CSS and JavaScript in an isolated origin.
    const html = banner.html.replace(/<head([^>]*)>/i, '<head$1><base target="_top">');
    return <iframe title={banner.title} srcDoc={html} sandbox="allow-scripts allow-popups allow-top-navigation-by-user-activation" scrolling="no" className="block w-full border-0" style={{ height: banner.height }} />;
  }
  return <a href={banner.targetUrl} aria-label={banner.title} className="block w-full overflow-hidden" style={{ height: banner.height }}><Image unoptimized width={1920} height={banner.height} src={banner.imageUrl} alt={banner.title} className="h-full w-full object-cover" /></a>;
}
