"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { saveCampaignBannerAction } from "../actions/campaign-banner.action";
import type { CampaignBanner } from "../types/campaign-banner";
import { uploadFileAction } from "@/features/business/actions/upload-file.action";

export function CampaignBannerForm({ initial }: { initial: CampaignBanner }) {
  const [banner, setBanner] = useState<CampaignBanner>(initial);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const field = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm";

  return <form className="space-y-5 rounded-xl border bg-white p-5" onSubmit={event => {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveCampaignBannerAction(banner);
      setMessage(result.success ? "بنر ذخیره شد." : result.message);
    });
  }}>
    <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={banner.enabled} onChange={event => setBanner({ ...banner, enabled: event.target.checked })} />نمایش بنر در سایت</label>
    <fieldset className="flex gap-5"><legend className="mb-2 font-semibold">نوع بنر</legend>
      <label className="flex gap-2"><input type="radio" checked={banner.mode === "HTML"} onChange={() => setBanner({ enabled: banner.enabled, mode: "HTML", html: "", css: "", targetUrl: "", height: banner.height, title: banner.title })} />HTML و CSS</label>
      <label className="flex gap-2"><input type="radio" checked={banner.mode === "IMAGE"} onChange={() => setBanner({ enabled: banner.enabled, mode: "IMAGE", imageUrl: "", targetUrl: "", height: banner.height, title: banner.title })} />تصویر لینک‌دار</label>
    </fieldset>
    <label className="block space-y-2"><span className="font-semibold">عنوان دسترس‌پذیر بنر</span><input className={field} maxLength={120} required value={banner.title} onChange={event => setBanner({ ...banner, title: event.target.value })} /></label>
    <label className="block space-y-2"><span className="font-semibold">ارتفاع بنر (پیکسل)</span><input className={field} type="number" min={40} max={240} required value={banner.height} onChange={event => setBanner({ ...banner, height: Number(event.target.value) })} /></label>
    {banner.mode === "HTML" ? <div className="space-y-3">
      <label className="block space-y-2"><span className="font-semibold">انتخاب فایل HTML</span><input className={field} type="file" accept=".html,text/html" onChange={async event => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 900000) { setMessage("فایل HTML بیش از حد بزرگ است."); return; } const html = await file.text(); setBanner(previous => previous.mode === "HTML" ? { ...previous, html } : previous); }} /></label>
      <label className="block space-y-2"><span className="font-semibold">کد HTML</span><textarea className={`${field} min-h-48 font-mono`} dir="ltr" value={banner.html} onChange={event => setBanner({ ...banner, html: event.target.value })} /></label>
      <label className="block space-y-2"><span className="font-semibold">کد CSS (اختیاری)</span><textarea className={`${field} min-h-36 font-mono`} dir="ltr" maxLength={100000} value={banner.css ?? ""} onChange={event => setBanner({ ...banner, css: event.target.value })} /></label>
      <label className="block space-y-2"><span className="font-semibold">لینک مقصد کل بنر (اختیاری)</span><input className={field} dir="ltr" maxLength={2048} placeholder="https://… یا /campaign" value={banner.targetUrl ?? ""} onChange={event => setBanner({ ...banner, targetUrl: event.target.value })} /></label>
      <p className="text-sm text-neutral-500">فایل نمونهٔ یلدا را می‌توانید همین‌جا بارگذاری کنید. لینک‌های درون HTML با کلیک کاربر باز می‌شوند.</p>
    </div> : <div className="space-y-4">
      <label className="block space-y-2"><span className="font-semibold">آپلود تصویر بنر</span><input className={field} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={async event => { const file = event.target.files?.[0]; if (!file) return; setUploading(true); const data = new FormData(); data.set("file", file); const result = await uploadFileAction(data); setUploading(false); if (result.success) { setBanner(previous => previous.mode === "IMAGE" ? { ...previous, imageUrl: `/api/backend/files/${encodeURIComponent(result.fileId)}` } : previous); setMessage("تصویر آپلود شد."); } else setMessage(result.message); }} /></label>
      <label className="block space-y-2"><span className="font-semibold">آدرس تصویر</span><input className={field} dir="ltr" placeholder="https://…/banner.webp" value={banner.imageUrl} onChange={event => setBanner({ ...banner, imageUrl: event.target.value })} /></label>
      {banner.imageUrl ? <Image unoptimized width={1200} height={banner.height} src={banner.imageUrl} alt="پیش‌نمایش بنر" className="max-h-40 w-full rounded border object-contain" /> : null}
      <label className="block space-y-2"><span className="font-semibold">لینک مقصد</span><input className={field} dir="ltr" placeholder="https://…" value={banner.targetUrl} onChange={event => setBanner({ ...banner, targetUrl: event.target.value })} /></label>
    </div>}
    <button className="rounded-lg bg-emerald-950 px-5 py-2 text-white disabled:opacity-50" disabled={pending}>{pending ? "در حال ذخیره…" : "ذخیره بنر"}</button>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>;
}
