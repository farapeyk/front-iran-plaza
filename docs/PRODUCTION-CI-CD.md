# CI/CD فرانت production

فایل `.github/workflows/production.yml` با هر push دارای تغییر runtime روی شاخه
`main` اجرا می‌شود. تغییرهای صرفاً Markdown و `docs/` workflow را فعال نمی‌کنند.
برای مصرف کمتر GitHub Actions، کل مسیر QA و deploy در یک job انجام می‌شود و
اجرای هم‌زمان نسخه‌ها با `concurrency` صف‌بندی می‌شود.

ترتیب QA عبارت است از نصب قفل‌شده pnpm، typecheck، lint بدون warning، تست‌های
Node و کنترل بازتولید client API. سپس runner همان `GITHUB_SHA` را داخل image رسمی
`node:24.18.0-alpine` با pnpm قفل‌شده فقط یک بار build می‌کند، HTTP fixture
production را روی همان خروجی اجرا می‌کند. پوشهٔ `node_modules` خروجی standalone
را در یک بستهٔ جدا با شناسهٔ محتوایی نگه می‌دارد و کد، static و public را در
archive runtime قرار می‌دهد. شناسه از خود خروجی گرفته می‌شود، چون مجموعهٔ
فایل‌های trace شده ممکن است حتی با lockfile ثابت و تغییر کد عوض شود.
بستهٔ deploy از
`git archive` همان SHA ساخته می‌شود و `deploy/ci/Dockerfile.offline` را همراه این runtime حمل می‌کند؛
بنابراین سرورهای production هیچ Corepack، pnpm install یا Next build اجرا نمی‌کنند و به npm registry
وابسته نیستند. `.env`، cache و dependencyهای build داخل بستهٔ سورس نیستند و اندازهٔ هر archive پیش از ارسال
با سقف ۵۱۲ MiB کنترل می‌شود.

انتشار ابتدا روی سرور ایران و بعد روی سرور خارج انجام می‌شود. آرشیو با بخش‌های
۴ MiB و SHA-256 هر بخش منتقل می‌شود. بستهٔ dependency فقط وقتی محتوای جدید داشته
باشد دوباره ارسال می‌شود. پس از اختلال شبکه، client با `upload-status`
از اولین بخش ناقص ادامه می‌دهد و تا ۱۰ گذر با فاصلهٔ افزایشی تلاش می‌کند.
پیش از اجرای workflow جدید، نسخهٔ تازهٔ `deploy/ci/iranplaza-deploy` از مخزن
بک‌اند باید روی هر دو سرور نصب شده باشد. هر سرور image
مستقل با tag شامل SHA کامل می‌سازد، کانتینر frontend را جایگزین می‌کند، منتظر
health check می‌ماند و صفحه اصلی را روی loopback درخواست می‌کند. در شکست rollout
همان ناحیه به image قبلی برمی‌گردد و ناحیه بعدی اجرا نمی‌شود.

workflow از کلید SSH محدودشده استفاده می‌کند، نه root password. secretهای لازم
`PROD_SSH_PRIVATE_KEY`، `PROD_SSH_KNOWN_HOSTS`، مقصد و پورت هر دو ناحیه‌اند.
کلید میزبان RSA سرور ایران با fingerprint اعلام‌شده در گزارش GitHub
`SHA256:WPJOZzUTGx+XKhYFii4YzFn4LY/9PydYGGPSVOGn+Fs` pin شده است. workflow کلید را
با `ssh-keyscan` می‌خواند، fingerprint را با pin مقایسه می‌کند و فقط در صورت تطبیق
ورودی قدیمی همان میزبان را جایگزین می‌کند؛ `StrictHostKeyChecking=yes` برای هر دو
سرور فعال می‌ماند. تغییر fingerprint نیازمند تأیید و به‌روزرسانی pin است.
جزئیات bootstrap، backup، rollback و فرمان status در سند
`docs/PRODUCTION-CI-CD.md` مخزن بک‌اند ثبت شده‌اند؛ اسکریپت‌های مرجع در
`deploy/ci/` همان مخزن هستند.

اجرای دستی از تب Actions برای recovery یا آزمون secretها ممکن است. اجرای موفق
pipeline تأیید build و smoke داخلی هر دو ناحیه است، نه آزمون SMS، پرداخت یا DNS
از همه شبکه‌های کاربران.

بازبینی محلی ۲۹ نوامبر ۲۰۲۶ شامل actionlint، بررسی نحوی Bash، typecheck،
lint، ۱۷۹ تست Node، `api:check`، build محلی Next و آزمون production HTTP بود؛
همه موفق شدند. آزمون انتقال چندبخشی helper در کانتینر Linux موفق شد. بسته‌بندی
Alpine و آپلود واقعی روی دو سرور هنوز اجرا نشده‌اند؛ برای فعال‌سازی، helper جدید
باید پیش از workflow روی هر دو میزبان نصب شود.

در رخداد ۲۵ اکتبر ۲۰۲۶، QA فرانت موفق بود اما rollout ایران هنگام دانلود
`pnpm-11.18.0.tgz` توسط Corepack با `UND_ERR_HEADERS_TIMEOUT` شکست خورد. بستهٔ standalone آفلاین
بالا دانلود package manager و dependency را از سرور حذف می‌کند؛ نصب و build سازگار با Alpine روی
GitHub Runner انجام می‌شود.
