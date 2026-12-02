import { DesignProvider } from '@/design/provider';
import { getDesignAccount } from '@/design/lib/get-design-account';
import { ConfiguredSiteAnalytics } from '@/features/analytics/configured-site-analytics';
import { backendGet } from '@/lib/api/backend-get';
import { CampaignBanner } from '@/features/public/components/campaign-banner';
import type { CampaignBanner as CampaignBannerData } from '@/features/admin/types/campaign-banner';

export default async function Layout({children}:{children:React.ReactNode}) {
  const { user, business } = await getDesignAccount();
  const banner = await backendGet<CampaignBannerData | { enabled: false }>('/api/settings/campaign-banner').catch(() => null);
  return <DesignProvider user={user} business={business}><CampaignBanner banner={banner} />{children}<ConfiguredSiteAnalytics /></DesignProvider>;
}
