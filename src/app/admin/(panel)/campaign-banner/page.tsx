import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { getAccessTokenCookie } from "@/lib/auth/cookies";
import { backendGet } from "@/lib/api/backend-get";
import { CampaignBannerForm } from "@/features/admin/components/campaign-banner-form";
import type { CampaignBanner } from "@/features/admin/types/campaign-banner";

export default async function CampaignBannerPage() {
  const [user, token] = await Promise.all([getCurrentUser(), getAccessTokenCookie()]);
  if (!token || (user?.userType !== "ADMIN" && user?.userType !== "SUPER_ADMIN")) redirect("/admin");
  const banner = await backendGet<CampaignBanner>("/api/admin/campaign-banner", token);
  return <div className="space-y-5"><header><h1 className="text-2xl font-black">بنر کمپینی سایت</h1><p className="mt-2 text-sm text-neutral-600">بنر تمام‌عرض بالاتر از هدر صفحات سایت نمایش داده می‌شود.</p></header><CampaignBannerForm initial={banner} /></div>;
}
