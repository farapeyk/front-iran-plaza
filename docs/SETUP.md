# راه‌اندازی و استقرار

تمام فرمان‌ها از ریشه `front-iran-plaza` اجرا می‌شوند. پروژه برای اجرا به بک‌اند سازگار و متغیرهای محیطی نیاز دارد.

فرانت طراحی، Orval، فونت‌های پیوست و پیش‌نمایش دیتابیس مستقل در [گزارش انتقال](DESIGN-TRANSFER.md) مستند شده‌اند. dev/build با Webpack است و SITE_URL باید origin واقعی مرورگر باشد.

## نصب و اجرای توسعه

تغییرات امنیتی نسخه‌های فعلی، CSS محلی shadcn و patch وابستگی در [گزارش اصلاحات](SECURITY-REMEDIATION.md) ثبت شده‌اند؛ نتایج تاریخی P1 تأیید تغییرات بعدی نیستند.

مرجع نصب فقط `pnpm-lock.yaml` با `pnpm@11.18.0` است. Node دقیق `24.18.0` در `.node-version` و بازه `>=24.18.0 <25` در manifest ثبت شده است. lockfile قدیمی npm در artifacts محلی آرشیو و از سورس فرانت حذف شد.

```powershell
pnpm install --frozen-lockfile
# فقط در صورت نداشتن فایل خصوصی موجود:
Copy-Item .env.example .env.local
pnpm dev
```

نمونه env فاقد کلید واقعی است؛ placeholder را در فایل خصوصی جایگزین کنید و فایل موجود را overwrite نکنید. توسعه با `next dev --turbopack -p 3001` روی `http://localhost:3001` اجرا می‌شود. `turbopack.root` در next.config.ts به ریشه همین برنامه محدود شده تا resolution در workspace و کپی ایزوله قابل تکرار باشد. نصب clean، build، typecheck، lint و تست‌ها در کپی ایزوله P1 موفق شدند؛ اتصال عملیاتی دیتابیس و بک‌اند هنوز پذیرفته نشده است.

## متغیرهای محیطی

اتصال اختیاری GA4، Microsoft Clarity، Yandex Webmaster و Baidu Webmaster در [راهنمای ابزارهای آمار و وبمستر](ANALYTICS-SEO-INTEGRATIONS.md) توضیح داده شده است. اسکریپت یکتانت با شناسه `G6gs1bvB` در layout اصلی سایت قرار دارد و برای همه مسیرها در head بارگذاری می‌شود؛ تنظیم محیطی جداگانه ندارد.

نام‌ها از مصرف مستقیم `process.env` در سورس استخراج شده‌اند. مقادیر زیر فقط نمونه‌اند؛ تنظیمات محیطی برای کنترل HTTP توسط Node بارگذاری شدند، ولی هیچ مقدار محرمانه‌ای وارد مستندات یا خروجی نشده است.

```dotenv
BACKEND_INTERNAL_URL=http://localhost:3000
JWT_ACCESS_SECRET=replace-with-the-backend-access-secret
# Optional: real production origin for canonical URLs and sitemap
SITE_URL=https://example.com
```

| نام | کاربرد و الزام |
| --- | --- |
| `BACKEND_INTERNAL_URL` | URL پایه قابل دسترس از سرور Next؛ مسیرهای actionها معمولاً خودشان `/api` را اضافه می‌کنند. پایه را بدون `/api` و ترجیحاً بدون `/` انتهایی تنظیم کنید. |
| `JWT_ACCESS_SECRET` | کلید بررسی امضای access token؛ باید با بک‌اند تطابق داشته باشد و فقط سمت سرور بماند. |
| `SITE_URL` | اختیاری؛ origin واقعی سایت برای metadataBase و sitemap، فقط سمت سرور. پیش از build تنظیم شود؛ robots و sitemap فعلاً ایستا تولید می‌شوند. |
| `NEXT_PUBLIC_MAP_TILE_URL` | اختیاری؛ قالب آدرس raster tile شامل `{z}/{x}/{y}` برای MapLibre. هنگام build ست می‌شود؛ اگر خالی باشد از OSM مستقیم استفاده می‌شود. هر کلید داخل URL در مرورگر قابل‌مشاهده خواهد بود. |
| `NODE_ENV` | در production باعث `secure: true` در کوکی‌ها می‌شود؛ محیط production باید HTTPS داشته باشد. |

هیچ‌کدام از دو مقدار اختصاصی بالا نباید با پیشوند `NEXT_PUBLIC_` منتشر شوند. `.gitignore` فایل‌های خصوصی `.env*` را نادیده می‌گیرد؛ `.env.example` قابل versioning است. برای راه‌اندازی، این نمونه را در فایل محیطی خصوصی خود وارد کنید و مقدار placeholder را با تنظیم معتبر جایگزین کنید.

## فرمان‌های پروژه

| فرمان | کاربرد |
| --- | --- |
| `npm run dev` | توسعه با Turbopack روی پورت ۳۰۰۱ |
| `npm run lint` | اجرای ESLint روی پروژه |
| `npx --no-install tsc --noEmit --incremental false` | بررسی TypeScript بدون تولید خروجی و cache افزایشی |
| `node --test tests/onboarding.test.cjs` | تست‌های اولیه onboarding؛ suite کامل با npm test اجرا می‌شود |
| `npm run build` | تولید build با Next.js |
| `npm run start -- -p 3001` | اجرای build روی پورت تعیین‌شده |

scriptهای `test` و `typecheck` اضافه شده‌اند: `npm test` و `npm run typecheck`. lint با `--max-warnings=0` اجرا می‌شود. `npm run start` به‌تنهایی پورت ۳۰۰۱ را در script مشخص نمی‌کند؛ پورت استقرار را صریح تعیین کنید.

`npm run test:production` پس از build، صفحه جزئیات مدیر را با Next production و بک‌اند fixture مستقل بررسی می‌کند؛ سرویس و حساب واقعی را تغییر نمی‌دهد.

## ملاحظات استقرار

### تصویر Docker production

`Dockerfile` توسعه با Node `24.18.0` و lockfile رسمی pnpm یک build چندمرحله‌ای می‌سازد. تنظیم `output: "standalone"` در `next.config.ts` باعث می‌شود مرحله نهایی فقط سرور لازم Next، فایل‌های static و `public` را داشته باشد و با کاربر غیر root اجرا شود. در CI production همین خروجی ابتدا داخل Alpine روی GitHub Runner ساخته می‌شود و `deploy/ci/Dockerfile.offline` بدون نصب dependency یا اجرای build آن را به image نهایی تبدیل می‌کند؛ این مسیر به دسترسی npm از سرور production وابسته نیست.

```bash
docker build --build-arg SITE_URL=https://review.example.com -t iran-plaza-web:review .
docker run --rm -p 127.0.0.1:3020:3000 \
  -e BACKEND_INTERNAL_URL=http://backend:3000 \
  -e SITE_URL=https://review.example.com \
  -e JWT_ACCESS_SECRET=replace-with-the-backend-access-secret \
  iran-plaza-web:review
```

`SITE_URL` هنگام build برای metadataهای قابل تولید در build و دوباره هنگام runtime برای مسیرهای پویا تنظیم می‌شود. `JWT_ACCESS_SECRET` و سایر secretها نباید build argument باشند یا داخل image قرار گیرند. در استقرار بازبینی، compose مرجع و کنترل‌های Basic Auth/noindex در مخزن بک‌اند و سند `docs/REVIEW-DEPLOYMENT.md` آن نگهداری می‌شوند.

۱. بک‌اند باید endpointها و فیلدهای مورد انتظار، به‌ویژه `onboardingStep` و endpoint پیشرفت، را فراهم کند.
۲. dependencyها را با lockfile انتخاب‌شده نصب و QA تغییرات runtime را اجرا کنید.
۳. متغیرهای محیطی خصوصی را در محیط build/runtime لازم در دسترس قرار دهید.
۴. `npm run build` و سپس `npm run start -- -p 3001` را با مدیر سرویس زیرساخت اجرا کنید.
۵. دسترسی داخلی به بک‌اند، HTTPS، refresh نشست، فایل‌ها و نقشه را با حساب آزمایشی بررسی کنید.

تنظیم `serverActions.bodySizeLimit` در `next.config.ts` برابر `25mb` است. برخی آپلودها در UI سقف ۲۰ مگابایت دارند؛ سقف reverse proxy، بک‌اند و storage نیز باید هماهنگ باشد. `allowedDevOrigins` شامل یک IP ثابت توسعه است؛ آن را برای محیط واقعی بررسی کنید. در `pnpm-workspace.yaml` تنظیمات build dependencyها وجود دارد و تعارض فهرست ignored با مجوز build برطرف شده است.

## عیب‌یابی

| علامت | بررسی پیشنهادی |
| --- | --- |
| رفتن مکرر به login | تطابق کلید JWT، انقضای توکن، HTTPS و مهاجرت refresh cookie قدیمی به Path جدید `/` |
| دسته‌بندی خالی | پاسخ `/api/categories`؛ UI بعضی خطاها را به فهرست خالی تبدیل می‌کند |
| خطای پیشرفت مرحله | POST silent-refresh، سپس POST onboarding و بازه صحیح `onboardingStep` |
| تصاویر یا مدارک نمایش داده نمی‌شوند | پاسخ واقعی `/api/backend/files/{id}` و مجوز فایل در بک‌اند |
| اعلان‌ها خالی‌اند | مسیر یکدست `/api/notifications`؛ هر دو شکل در controller محلی پشتیبانی می‌شوند |
| route پیدا نمی‌شود | [جدول مسیرها](ROUTES.md)؛ لینک منو لزوماً صفحه پیاده‌سازی‌شده ندارد |
