"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { authedFetch } from "@/features/business/actions/authed-fetch";
import type { CampaignBanner } from "@/features/admin/types/campaign-banner";

export async function saveCampaignBannerAction(banner: CampaignBanner) {
  const user = await getCurrentUser();
  if (user?.userType !== "ADMIN" && user?.userType !== "SUPER_ADMIN") {
    return { success: false as const, message: "دسترسی مدیریت بنر ندارید." };
  }
  const result = await authedFetch<CampaignBanner>("/api/admin/campaign-banner", "PATCH", banner);
  if (result.success) {
    revalidatePath("/admin/campaign-banner");
    revalidatePath("/", "layout");
  }
  return result;
}
