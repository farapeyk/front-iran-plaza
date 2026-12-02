import { z, type ZodIssue } from 'zod';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const text = z.string().trim().min(1).max(10000);
const optionalText = z.string().max(10000).optional();
const empty = z.object({}).strict();
const reason = z.object({ reason: text.min(5).max(1000) }).strict();
const deleteUserReason = z.object({ reason: text.min(5).max(500) }).strict();
const updateAdminUser = z.object({
  phone: z.string().regex(/^09\d{9}$/),
  fullName: text.min(2).max(120),
  email: z.email().max(254).optional(),
  nationalCode: z.string().regex(/^\d{10}$/).optional(),
  userType: z.enum(['CUSTOMER', 'BUSINESS_OWNER', 'ADMIN', 'SUPER_ADMIN']),
}).strict();
const slug = z.string().trim().min(2).max(120).regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u);
const lucideIconName = z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const articleBlock = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),
  type: z.enum(['paragraph', 'heading', 'image', 'quote', 'callout', 'business-list', 'table']),
  text: z.string().trim().max(20000).optional(),
  richText: z.record(z.string(), z.unknown()).optional(),
  level: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
  imageId: id.optional(),
  imageAlt: z.string().trim().max(160).optional(),
  businessIds: z.array(id).max(30).optional(),
  listTitle: z.string().trim().max(160).optional(),
  table: z.object({
    headers: z.array(z.string().trim().max(120)).min(1).max(8),
    rows: z.array(z.object({
      cells: z.array(z.string().trim().max(500)).min(1).max(8),
      phone: z.string().trim().max(30).regex(/^[+\d\s()-]*$/).optional(),
    }).strict()).min(1).max(50),
    showContactColumn: z.boolean().optional(),
    contactLabel: z.string().trim().max(80).optional(),
  }).strict().optional(),
}).strict().superRefine((block, ctx) => {
  if (block.type === 'table' && block.table?.rows.some(row => row.cells.length !== block.table?.headers.length)) {
    ctx.addIssue({ code: 'custom', message: 'تعداد خانه‌های جدول باید با ستون‌ها یکسان باشد', path: ['table', 'rows'] });
  }
});
const articleFaq = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(10).max(3000),
  isActive: z.boolean().optional(),
}).strict();
const createArticle = z.object({
  byline: z.string().trim().max(120).nullable().optional(),
  title: z.string().trim().min(3).max(180),
  slug: slug.min(3),
  excerpt: z.string().trim().min(10).max(5000),
  tags: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  keyTakeaways: z.array(z.string().trim().min(1).max(240)).max(8).optional(),
  primaryKeyword: z.string().trim().max(120).optional(),
  schemaType: z.enum(['ARTICLE', 'LISTING']).optional(),
  isFeatured: z.boolean().optional(),
  featuredOrder: z.number().int().min(0).max(999).optional(),
  bodyBlocks: z.array(articleBlock).max(500),
  categoryId: id.optional(),
  coverImageId: id.optional(),
  coverImageAlt: z.string().trim().max(160).optional(),
  faqs: z.array(articleFaq).max(30).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(170).optional(),
  canonicalUrl: z.url().max(500).nullable().optional(),
  robotsIndex: z.boolean().optional(),
  robotsFollow: z.boolean().optional(),
  showBanners: z.boolean().optional(),
}).strict();
const updateArticle = createArticle.partial().extend({
  expectedRevision: z.number().int().min(1),
  changeNote: z.string().trim().max(500).optional(),
}).strict();
const createArticleCategory = z.object({
  name: text.max(100),
  slug,
  parentId: id.optional(),
  description: z.string().trim().max(500).optional(),
  sortOrder: z.number().int().min(0).optional(),
}).strict();
const updateArticleCategory = createArticleCategory.partial().extend({ isActive: z.boolean().optional() }).strict();
const articleReview = z.object({ note: z.string().trim().max(1000).optional() }).strict();
const articleBanner = z.object({
  title: z.string().trim().min(2).max(120),
  imageId: id,
  altText: z.string().trim().min(2).max(160),
  targetUrl: z.url().max(500).refine(value => /^https?:\/\//i.test(value), 'آدرس مقصد بنر باید با http یا https شروع شود'),
  placement: z.enum(['TOP', 'SIDEBAR']),
  displayMode: z.enum(['FULL', 'MATCH_FEATURED']).optional(),
  showOnAllArticles: z.boolean().optional(),
  articleIds: z.array(id).max(500).optional(),
  isActive: z.boolean().optional(),
  startsAt: z.iso.datetime({ offset: true }).nullable().optional(),
  endsAt: z.iso.datetime({ offset: true }).nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
}).strict();
const campaignUrl = z.string().max(2048).refine(value => {
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && !/[\u0000-\u001f]/.test(value)) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
});
const campaignBanner = z.discriminatedUnion('mode', [
  z.object({ enabled: z.boolean(), mode: z.literal('HTML'), title: z.string().trim().min(1).max(120), height: z.number().int().min(40).max(240), html: z.string().max(900000), css: z.string().max(100000).optional(), targetUrl: z.union([campaignUrl, z.literal('')]).optional() }).strict().refine(value => !value.enabled || !!value.html.trim()),
  z.object({ enabled: z.boolean(), mode: z.literal('IMAGE'), title: z.string().trim().min(1).max(120), height: z.number().int().min(40).max(240), imageUrl: z.union([campaignUrl, z.literal('')]), targetUrl: z.union([campaignUrl, z.literal('')]) }).strict().refine(value => !value.enabled || (!!value.imageUrl && !!value.targetUrl)),
]);
const createSuperAdmin = z.object({
  phone: z.string().regex(/^09\d{9}$/),
  fullName: text.min(2).max(120),
  password: z.string().min(12).max(72).refine(value => new TextEncoder().encode(value).length <= 72, 'رمز عبور نباید بیشتر از ۷۲ بایت باشد'),
}).strict();
const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable();
const weekday = z.enum(['SATURDAY', 'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']);
const timeInMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
const workingHour = z.object({
  id: id.optional(), businessId: id.optional(), weekday, isTwoShift: z.boolean(),
  openTime1: hour, closeTime1: hour, openTime2: hour, closeTime2: hour,
}).strict().refine(h => {
  const isClosed = !h.openTime1 && !h.closeTime1 && !h.openTime2 && !h.closeTime2;
  if (isClosed) return !h.isTwoShift;
  if (!h.openTime1 || !h.closeTime1 || h.openTime1 === h.closeTime1) return false;
  if (!h.isTwoShift) return !h.openTime2 && !h.closeTime2;
  if (!h.openTime2 || !h.closeTime2 || h.openTime2 === h.closeTime2) return false;

  const firstStart = timeInMinutes(h.openTime1);
  let firstEnd = timeInMinutes(h.closeTime1);
  let secondStart = timeInMinutes(h.openTime2);
  let secondEnd = timeInMinutes(h.closeTime2);
  if (firstEnd <= firstStart) firstEnd += 24 * 60;
  if (secondStart <= firstStart) secondStart += 24 * 60;
  while (secondEnd <= secondStart) secondEnd += 24 * 60;
  return firstEnd <= secondStart && secondEnd <= firstStart + 24 * 60;
}, 'ساعات کاری معتبر نیست.');

export const profilePatchSchema = z.object({
  name: text.max(150).optional(), description: z.string().max(500).optional(), aboutText: optionalText,
  phone: text.max(30).optional(), phone2: z.string().max(30).nullable().optional(), whatsapp: z.string().max(30).nullable().optional(),
  city: text.max(150).optional(), address: z.string().max(1000).optional(), neighborhood: z.string().max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(),
  logoId: id.nullable().optional(), introVideoId: id.nullable().optional(), categoryIds: z.array(id).min(1).max(20).optional(),
  socialMedia: z.object({ instagram: optionalText, telegram: optionalText, whatsapp: optionalText, website: optionalText }).strict().optional(),
}).strict().refine(value => Object.keys(value).length > 0, 'هیچ فیلدی برای ذخیره ارسال نشده است.');

const schemas: Record<string, z.ZodType> = {
  'PATCH admin/campaign-banner': campaignBanner,
  'POST businesses': z.object({ name: text.max(150), phone: text.max(30), city: text, categoryIds: z.array(id).min(1), description: z.string().max(500).optional(), address: text, businessType: z.enum(['SOLE_PROPRIETOR','COMPANY','BRANCH']) }).strict(),
  'PATCH businesses/id': profilePatchSchema,
  'POST businesses/id/documents': z.object({ type: z.enum(['NATIONAL_ID_FRONT','NATIONAL_ID_BACK','BUSINESS_LICENSE_PHOTO']), fileId: id, companyName: optionalText, licenseNumber: optionalText, unionCode: optionalText, issueDate: z.union([z.iso.date(), z.iso.datetime({ offset: true })]).optional() }).strict(),
  'POST businesses/id/onboarding/advance': z.object({ step: z.number().int().min(0).max(10) }).strict(),
  'POST businesses/id/gallery': z.object({ fileId: id, title: z.string().max(200).optional() }).strict(),
  'POST businesses/id/features': z.object({ label: text.max(100) }).strict(),
  'POST businesses/id/branches': z.object({ title: text.max(200), address: text.max(1000), latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(), phone: z.string().max(30).optional(), isPrimary: z.boolean().optional() }).strict(),
  'POST businesses/id/services': z.object({ name: text.max(200), description: optionalText, priceFrom: z.number().nonnegative().optional(), priceTo: z.number().nonnegative().optional(), durationMin: z.number().int().positive().optional() }).strict().refine(s => s.priceFrom === undefined || s.priceTo === undefined || s.priceFrom <= s.priceTo, 'بازه قیمت معتبر نیست.'),
  'POST businesses/id/product-categories': z.object({ name: text.max(100) }).strict(),
  'POST businesses/id/products': z.object({ name: text.max(200), productCategoryId: id.optional(), price: z.number().nonnegative(), description: optionalText, discountPercent: z.number().int().min(0).max(100).optional(), hasInstallment: z.boolean().optional(), imageId: id.optional() }).strict(),
  'PATCH businesses/id/installment-plan': z.object({ minDownPaymentPercent: z.number().int().min(0).max(100), monthlyInterestPercent: z.number().nonnegative(), repaymentPeriodsMonths: z.array(z.number().int().positive()).max(24), guaranteeNote: optionalText, isActive: z.boolean() }).strict(),
  'PATCH businesses/id/working-hours': z.object({ hours: z.array(workingHour).max(7).refine(hours => new Set(hours.map(h => h.weekday)).size === hours.length, 'روز تکراری است.') }).strict(),
  'POST businesses/id/reviews': z.object({ rating: z.number().int().min(1).max(5), comment: z.string().max(5000).optional() }).strict(),
  'POST reviews/id/replies': z.object({ comment: text.max(5000) }).strict(),
  'POST admin/categories': z.object({ name: text.max(150), parentId: id.optional(), icon: lucideIconName.optional() }).strict(),
  'POST admin/plans': z.object({ name: z.string().trim().min(2).max(120), tier: z.literal('VIP'), isTrial: z.literal(false).optional(), price: z.number().nonnegative(), durationDays: z.number().int().positive(), galleryLimit: z.number().int().nonnegative(), productLimit: z.number().int().nonnegative(), serviceLimit: z.number().int().nonnegative(), discountLimit: z.number().int().nonnegative(), priority: z.number().int().nonnegative().optional(), features: z.object({ map: z.boolean().optional(), introVideo: z.boolean().optional(), branches: z.boolean().optional(), workingHours: z.boolean().optional(), installments: z.boolean().optional(), socialMedia: z.boolean().optional(), customFeatures: z.boolean().optional(), analytics: z.boolean().optional() }).strict().optional() }).strict(),
  'PATCH admin/categories/id': z.object({ name: text.max(150).optional(), description: z.string().max(500).nullable().optional(), parentId: id.nullable().optional(), icon: lucideIconName.optional(), isActive: z.boolean().optional(), sortOrder: z.number().int().optional() }).strict(),
  'PATCH admin/reviews/id': z.object({ status: z.enum(['PENDING','APPROVED','REJECTED']) }).strict(),
  'PATCH admin/businesses/id/cip': z.object({ isCip: z.boolean() }).strict(),
  'PATCH admin/businesses/id/plan': z.object({ planId: id }).strict(),
  'POST admin/businesses': z.object({ ownerPhone: z.string().regex(/^09\d{9}$/), ownerFullName: z.string().max(200).optional(), ownerNationalCode: z.string().regex(/^\d{10}$/).optional(), name: text.min(2).max(150), phone: z.string().regex(/^(?:0|\+98|0098)[1-9]\d{9}$/), city: text.max(150), categoryIds: z.array(id).min(1).max(5), description: z.string().max(500).optional(), address: z.string().max(1000).optional(), businessType: z.enum(['SOLE_PROPRIETOR','COMPANY','BRANCH']).optional(), registrationType: z.enum(['IN_PERSON','TELEPHONE']) }).strict(),
  'POST admin/users/super-admin': createSuperAdmin,
  'PATCH admin/users/id': updateAdminUser,
  'DELETE admin/users/id': deleteUserReason,
  'PATCH users/me': z.object({ fullName: text.max(200).optional(), fatherName: optionalText, nationalCode: z.string().regex(/^\d{10}$/).optional(), email: z.union([z.email(), z.literal('')]).optional(), birthDate: z.iso.datetime().optional(), gender: z.enum(['MALE','FEMALE','OTHER']).optional(), province: text.optional(), city: text.optional() }).strict(),
  'POST articles/id/feedback': z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(2000).optional() }).strict(),
  'POST content/articles': createArticle,
  'PATCH content/articles/id': updateArticle,
  'POST content/articles/id/request-changes': z.object({ note: text.max(1000) }).strict(),
  'POST content/articles/id/approve': articleReview,
  'POST content/categories': createArticleCategory,
  'PATCH content/categories/id': updateArticleCategory,
  'PATCH content/feedback/id': z.object({ status: z.enum(['APPROVED', 'REJECTED']) }).strict(),
  'POST content/banners': articleBanner,
  'PATCH content/banners/id': articleBanner.partial(),
  'POST content/redirects': z.object({ source: text.min(1).max(500), target: text.min(1).max(500).nullable().optional(), statusCode: z.union([z.literal(301), z.literal(410)]).optional(), isActive: z.boolean().optional() }).strict(),
  'PATCH content/redirects/id': z.object({ source: text.min(1).max(500).optional(), target: text.min(1).max(500).nullable().optional(), statusCode: z.union([z.literal(301), z.literal(410)]).optional(), isActive: z.boolean().optional() }).strict(),
  'POST admin/content/authors': z.object({ phone: z.string().regex(/^09\d{9}$/), fullName: text.max(120), email: z.email().max(190).optional() }).strict(),
  'POST admin/content/authors/id/profile': z.object({ slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(80), displayName: text.min(2).max(120), bio: z.string().trim().max(500) }).strict(),
};
const noBody = new Set([
  'POST businesses/id/favorite','POST businesses/id/approve','POST admin/documents/id/approve',
  'PATCH admin/users/id/reinstate','PATCH admin/businesses/id/plan/downgrade','PATCH notifications/id/read','POST auth/logout',
  'POST content/articles/id/submit','POST content/articles/id/publish','POST content/articles/id/unpublish',
  'POST content/articles/id/archive','DELETE admin/content/authors/id',
  'DELETE content/articles/id','DELETE files/id',
  'DELETE content/banners/id',
]);
const withReason = new Set(['POST businesses/id/reject','POST businesses/id/suspend','POST admin/documents/id/reject','PATCH admin/users/id/suspend']);
const resourceRoots = new Set(['businesses','reviews','notifications','users','documents','categories','articles','feedback','authors','banners','redirects','files']);
const resourceCollections = new Set(['gallery','features','branches','services','products','product-categories']);

const validationFieldLabels: Record<string, string> = {
  title: 'عنوان',
  slug: 'اسلاگ',
  excerpt: 'خلاصه مقاله',
  tags: 'برچسب‌ها',
  keyTakeaways: 'خلاصه سریع',
  primaryKeyword: 'کلیدواژه کانونی',
  schemaType: 'نوع اسکیما',
  isFeatured: 'انتخاب سردبیر',
  featuredOrder: 'ترتیب نمایش',
  bodyBlocks: 'بدنه مقاله',
  categoryId: 'دسته‌بندی',
  coverImageId: 'تصویر شاخص',
  coverImageAlt: 'متن جایگزین تصویر شاخص',
  faqs: 'پرسش‌های متداول',
  seoTitle: 'عنوان سئو',
  seoDescription: 'توضیحات متای سئو',
  canonicalUrl: 'آدرس Canonical',
  expectedRevision: 'نسخه ویرایش مقاله',
  changeNote: 'یادداشت تغییرات',
  question: 'متن پرسش',
  answer: 'پاسخ پرسش',
  isActive: 'وضعیت قابل انتشار',
  text: 'متن',
  imageId: 'تصویر',
  imageAlt: 'متن جایگزین تصویر',
  businessIds: 'کسب‌وکارهای انتخاب‌شده',
  listTitle: 'عنوان فهرست',
  table: 'جدول',
  headers: 'عنوان ستون‌های جدول',
  rows: 'سطرهای جدول',
  cells: 'خانه‌های جدول',
  phone: 'شماره تماس',
  targetUrl: 'آدرس مقصد',
  name: 'نام',
  description: 'توضیحات',
  address: 'آدرس',
  city: 'شهر',
  email: 'ایمیل',
};

function persianNumber(value: number | bigint): string {
  return Number(value).toLocaleString('fa-IR', { useGrouping: false });
}

function validationFieldLabel(path: PropertyKey[], isArticleMutation: boolean): string {
  const root = String(path[0] ?? 'اطلاعات ارسالی');
  if (isArticleMutation && root === 'title') return 'عنوان مقاله';
  if (isArticleMutation && root === 'slug') return 'اسلاگ مقاله';
  if (root === 'bodyBlocks' && typeof path[1] === 'number') {
    const block = `بلوک شماره ${persianNumber(path[1] + 1)} از بدنه مقاله`;
    const detail = path[2] === undefined ? '' : validationFieldLabels[String(path[2])] ?? String(path[2]);
    return detail ? `${block}، ${detail}` : block;
  }
  if (root === 'faqs' && typeof path[1] === 'number') {
    const faq = `پرسش متداول شماره ${persianNumber(path[1] + 1)}`;
    const detail = path[2] === undefined ? '' : validationFieldLabels[String(path[2])] ?? String(path[2]);
    return detail ? `${faq}، ${detail}` : faq;
  }
  return validationFieldLabels[root] ?? `فیلد «${root}»`;
}

function validationRequirement(issue: ZodIssue): string {
  if (issue.code === 'too_small') {
    const amount = persianNumber(issue.minimum);
    const unit = issue.origin === 'string' ? ' کاراکتر' : issue.origin === 'array' ? ' مورد' : '';
    return issue.exact
      ? `دقیقاً ${amount}${unit} وارد کنید.`
      : `حداقل ${amount}${unit} وارد کنید.`;
  }
  if (issue.code === 'too_big') {
    const amount = persianNumber(issue.maximum);
    const unit = issue.origin === 'string' ? ' کاراکتر' : issue.origin === 'array' ? ' مورد' : '';
    return issue.exact
      ? `دقیقاً ${amount}${unit} وارد کنید.`
      : `حداکثر ${amount}${unit} مجاز است.`;
  }
  if (issue.code === 'invalid_format') {
    const field = String(issue.path.at(-1) ?? '');
    if (field === 'slug') return 'فقط حروف، عدد و خط تیره وارد کنید؛ فاصله و نشانه‌های دیگر مجاز نیست.';
    if (field === 'canonicalUrl' || field === 'targetUrl') return 'یک آدرس کامل و معتبر با http:// یا https:// وارد کنید.';
    if (issue.format === 'email') return 'یک ایمیل معتبر مانند name@example.com وارد کنید.';
    return 'فرمت مقدار واردشده معتبر نیست.';
  }
  if (issue.code === 'invalid_type') return 'مقدار این بخش از نوع درست نیست.';
  if (issue.code === 'invalid_value' || issue.code === 'invalid_union') return 'یکی از گزینه‌های مجاز را انتخاب کنید.';
  if (issue.code === 'unrecognized_keys') return 'اطلاعات ناشناخته در این بخش ارسال شده است.';
  if (issue.code === 'custom' && /[\u0600-\u06ff]/u.test(issue.message)) {
    return /[.!؟]$/u.test(issue.message) ? issue.message : `${issue.message}.`;
  }
  return 'مقدار واردشده معتبر نیست.';
}

function formatValidationIssues(issues: ZodIssue[], isArticleMutation: boolean): string {
  const messages = [...new Set(issues.map(issue =>
    `${validationFieldLabel(issue.path, isArticleMutation)}: ${validationRequirement(issue)}`,
  ))].slice(0, 8);
  if (messages.length === 1) return messages[0];
  return `موارد زیر را اصلاح کنید:\n${messages.map(message => `• ${message}`).join('\n')}`;
}

/** Validates the path before normalization and the payload against consumed DTO fields. */
export function validateMutation(path: string, method: string, body: unknown): string | null {
  if (!path.startsWith('/api/') || /[?#%\\]/.test(path)) return 'مسیر درخواست معتبر نیست.';
  const parts = path.slice(5).split('/');
  if (parts.some(part => !/^[A-Za-z0-9_-]{1,120}$/.test(part))) return 'شناسه یا مسیر درخواست معتبر نیست.';
  const normalized = parts.map((part, i) => {
    const previous = parts[i-1];
    if (previous && (resourceRoots.has(previous) || resourceCollections.has(previous)) &&
        !(i === 1 && part === 'me') && !(previous === 'businesses' && i === 1 && part === 'mine') &&
        !(previous === 'users' && i === 2 && part === 'super-admin')) return 'id';
    return part;
  }).join('/');
  const key = method + ' ' + normalized;
  let schema = schemas[key];
  if (withReason.has(key)) schema = reason;
  if (noBody.has(key)) schema = empty;
  if (method === 'DELETE' && /^(businesses\/id\/(gallery|features|branches|services|products|product-categories)\/id|admin\/(categories|reviews)\/id)$/.test(normalized)) schema = empty;
  if (!schema) return 'این عملیات پشتیبانی نمی‌شود.';
  const result = schema.safeParse(body ?? {});
  const isArticleMutation = key === 'POST content/articles' || key === 'PATCH content/articles/id';
  return result.success ? null : formatValidationIssues(result.error.issues, isArticleMutation);
}
