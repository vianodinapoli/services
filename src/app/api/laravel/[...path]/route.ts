import { NextRequest, NextResponse } from 'next/server';

const LARAVEL_URL = (
  process.env.LARAVEL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://127.0.0.1:8000/api'
).replace(/\/$/, '');

// Nome do cookie com o token. Se souberes o nome exato, define AUTH_COOKIE_NAME no .env.local
const COOKIE_NAMES = [
  process.env.AUTH_COOKIE_NAME,
  'token',
  'auth_token',
  'access_token',
  'fem_token',
  'session',
].filter(Boolean) as string[];

function getTokenFromCookies(req: NextRequest): string | undefined {
  for (const name of COOKIE_NAMES) {
    const raw = req.cookies.get(name)?.value;
    if (!raw) continue;

    let value = decodeURIComponent(raw);

    // Caso o cookie guarde JSON, ex.: {"token":"1|abc..."}
    if (value.startsWith('{')) {
      try {
        const parsed = JSON.parse(value);
        value = parsed.token || parsed.access_token || '';
      } catch {
        continue;
      }
    }

    if (value) return value;
  }
  return undefined;
}

async function proxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetPath = path.join('/');
  const search = req.nextUrl.search || '';
  const url = `${LARAVEL_URL}/${targetPath}${search}`;

  const headers = new Headers();
  headers.set('Accept', 'application/json');
  headers.set('X-Requested-With', 'XMLHttpRequest');

  // 1) Header Authorization enviado pelo browser; 2) senão, token vindo do cookie
  const authHeader = req.headers.get('authorization');
  const cookieToken = getTokenFromCookies(req);

  if (authHeader) {
    headers.set('Authorization', authHeader);
  } else if (cookieToken) {
    headers.set('Authorization', `Bearer ${cookieToken}`);
  }

  const cookieHeader = req.headers.get('cookie');
  if (cookieHeader) {
    headers.set('Cookie', cookieHeader);
  }

  const contentType = req.headers.get('content-type');
  if (contentType) {
    headers.set('Content-Type', contentType);
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    cache: 'no-store',
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    init.body = await req.text();
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    return NextResponse.json(
      { message: `Não foi possível contactar o Laravel em ${LARAVEL_URL}.` },
      { status: 502 }
    );
  }

  const text = await res.text();

  if (process.env.NODE_ENV !== 'production' && res.status === 401) {
    console.warn(
      `[proxy] 401 em ${req.method} ${url} | Authorization enviado: ${
        headers.has('Authorization') ? 'sim' : 'NÃO'
      } | cookies recebidos: ${req.cookies.getAll().map((c) => c.name).join(', ') || 'nenhum'}`
    );
  }

  return new NextResponse(text, {
    status: res.status,
    headers: {
      'Content-Type': res.headers.get('content-type') || 'application/json',
    },
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;