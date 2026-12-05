import { NextRequest, NextResponse } from 'next/server';
import { getAccessTokenCookie } from '@/lib/auth/cookies';
import { refreshSession } from '@/lib/auth/refresh-session';
import { isSameOrigin } from '@/lib/auth/same-origin';
import { getBackendBaseUrl } from '@/lib/api/backend-url';
import { clientAddressFromHeaders, INTERNAL_CLIENT_IP_HEADER } from '@/lib/api/client-address';

const HOP_HEADERS = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade'];
const VISITOR_COOKIE = 'iranplaza_visitor';
const VISITOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function proxy(request: NextRequest, path: string[]) {
  const mutation = !['GET', 'HEAD'].includes(request.method);
  if (mutation && !isSameOrigin(request)) return NextResponse.json({ message: 'مبدأ درخواست معتبر نیست.' }, { status: 403 });
  if (!process.env.BACKEND_INTERNAL_URL) return NextResponse.json({ message: 'سرویس در دسترس نیست.' }, { status: 503 });
  if (path.some(segment => !segment || segment === '.' || segment === '..' || /[/\\]/.test(segment))) return NextResponse.json({ message: 'مسیر معتبر نیست.' }, { status: 400 });
  try {
    const targetUrl = getBackendBaseUrl(request.method) + '/api/' + path.map(encodeURIComponent).join('/') + request.nextUrl.search;
    const body = mutation ? await request.arrayBuffer() : undefined;
    if (body && body.byteLength > 25 * 1024 * 1024) return NextResponse.json({ message: 'حجم درخواست بیش از حد مجاز است.' }, { status: 413 });
    const trackingEvent = request.method === 'POST' && path.length === 2 && path[0] === 'tracking' && path[1] === 'events';
    const storedVisitorId = trackingEvent ? request.cookies.get(VISITOR_COOKIE)?.value : undefined;
    let visitorId = storedVisitorId && VISITOR_ID.test(storedVisitorId) ? storedVisitorId : undefined;
    if (trackingEvent && !visitorId && body && body.byteLength <= 4096) {
      try {
        const sessionId = JSON.parse(new TextDecoder().decode(body))?.sessionId;
        if (typeof sessionId === 'string' && VISITOR_ID.test(sessionId)) visitorId = sessionId;
      } catch { /* The backend validates the request body. */ }
    }
    if (trackingEvent && !visitorId) visitorId = crypto.randomUUID();
    const forward = (token?: string) => {
      const headers = new Headers(request.headers);
      const clientAddress = clientAddressFromHeaders(headers);
      for (const header of [...HOP_HEADERS, 'host', 'cookie', 'authorization', 'content-length', INTERNAL_CLIENT_IP_HEADER, 'x-iranplaza-visitor-id']) headers.delete(header);
      headers.set('accept-encoding', 'identity');
      if (clientAddress) headers.set(INTERNAL_CLIENT_IP_HEADER, clientAddress);
      if (trackingEvent && visitorId) headers.set('x-iranplaza-visitor-id', visitorId);
      if (token) headers.set('Authorization', 'Bearer ' + token);
      return fetch(targetUrl, { method: request.method, headers, body, cache: 'no-store', redirect: 'manual' });
    };
    let response = await forward(await getAccessTokenCookie());
    if (response.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed.success && !mutation) {
        await response.body?.cancel();
        response = await forward(refreshed.accessToken);
      } else if (!refreshed.success && refreshed.status === 503) {
        await response.body?.cancel();
        return NextResponse.json({ message: 'تمدید نشست موقتاً انجام نشد.' }, { status: 503 });
      }
    }
    const headers = new Headers(response.headers);
    for (const header of [...HOP_HEADERS, 'content-encoding', 'content-length', 'set-cookie']) headers.delete(header);
    headers.set('Cache-Control', 'private, no-store');
    headers.set('X-Content-Type-Options', 'nosniff');
    const proxied = new NextResponse(response.body, { status: response.status, headers });
    if (trackingEvent && visitorId && visitorId !== storedVisitorId && response.ok) {
      proxied.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
        path: '/api/backend/tracking', maxAge: 365 * 24 * 60 * 60,
      });
    }
    return proxied;
  } catch { return NextResponse.json({ message: 'ارتباط با سرور برقرار نشد.' }, { status: 502 }); }
}
type Params = { params: Promise<{ path: string[] }> };
export async function GET(request: NextRequest, { params }: Params) { return proxy(request, (await params).path); }
export async function POST(request: NextRequest, { params }: Params) { return proxy(request, (await params).path); }
export async function PATCH(request: NextRequest, { params }: Params) { return proxy(request, (await params).path); }
export async function PUT(request: NextRequest, { params }: Params) { return proxy(request, (await params).path); }
export async function DELETE(request: NextRequest, { params }: Params) { return proxy(request, (await params).path); }
