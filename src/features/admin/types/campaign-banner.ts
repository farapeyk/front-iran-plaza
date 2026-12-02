export type CampaignBanner =
  | { enabled: boolean; mode: 'HTML'; html: string; height: number; title: string }
  | { enabled: boolean; mode: 'IMAGE'; imageUrl: string; targetUrl: string; height: number; title: string };
