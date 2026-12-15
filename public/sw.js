// Service worker do SGO - GRUPO FEM.
// - Os dados das descargas têm de ser sempre os mais recentes: as páginas vão sempre à rede primeiro.
//   A cópia guardada só é usada se a rede falhar ou o servidor responder com erro (ex.: Laravel em baixo).
// - Nunca toca em /api/. Os lançamentos pendentes vivem em IndexedDB (lib/offline.ts).
// - O handler de fetch também é exigido pelo Chrome para oferecer a instalação.
const V = 'fem-v4'; // mudar apaga as cópias guardadas pela versão anterior

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Janelas abertas a partir de uma cópia guardada (sem rede): id do cliente -> hora da cópia
const daCopia = new Map();

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.tipo === 'cachear') event.waitUntil(cachear(d.urls || []));
  if (d.tipo === 'limpar') event.waitUntil(caches.delete(V)); // chamar ao terminar sessão
  // A página pergunta se veio da rede ou de uma cópia guardada (para a faixa «Sem rede»)
  if (d.tipo === 'origem' && event.source) {
    event.source.postMessage({ tipo: 'origem', copia: daCopia.get(event.source.id) || null });
  }
});

// Guarda a página e os ficheiros de que ela precisa para funcionar (JS/CSS do Next),
// senão uma página guardada abriria sem botões a funcionar.
async function cachear(urls) {
  const c = await caches.open(V);
  for (const u of urls) {
    try {
      const r = await fetch(u, { credentials: 'same-origin' });
      if (!r.ok || r.redirected) continue;
      const html = await r.clone().text();
      if (temErro(html)) continue; // a central não respondeu: mantém a cópia boa que houver
      await c.put(u, r);
      const estaticos = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || []);
      for (const e of estaticos) {
        if (await c.match(e)) continue;
        try {
          const f = await fetch(e);
          if (f.ok && /immutable/i.test(f.headers.get('Cache-Control') || '')) await c.put(e, f);
        } catch { /* sem rede */ }
      }
    } catch { /* sem rede */ }
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Ficheiros com hash no nome (nunca mudam, o servidor diz "immutable"): cache primeiro.
  // Em desenvolvimento o mesmo nome muda de conteúdo: esses não se guardam, senão corre código antigo.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(caches.open(V).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok && /immutable/i.test(r.headers.get('Cache-Control') || '')) await c.put(req, r.clone());
      return r;
    }));
    return;
  }

  // Páginas: rede primeiro; se falhar ou o servidor responder erro, usa a última cópia.
  // A rede do porto (Starlink + antena) tem cortes de segundos: antes de desistir tenta mais duas vezes.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        try {
          const r = await fetch(req);
          // Servidor em baixo e a app mandou para o login: é uma falha, não uma página válida
          let falhou = r.redirected && new URL(r.url).searchParams.get('erro') === 'servidor';
          let resposta = r;
          if (r.ok && !falhou && (r.headers.get('content-type') || '').includes('text/html')) {
            // A página chega com 200 e o erro vem lá dentro (carregamento progressivo do Next):
            // é preciso lê-la toda para saber se a central respondeu.
            const html = await r.text();
            falhou = temErro(html);
            resposta = new Response(html, { status: r.status, statusText: r.statusText, headers: r.headers });
          }
          if (resposta.ok && !falhou) {
            if (!r.redirected) { const c = await caches.open(V); await c.put(req, resposta.clone()); }
            return resposta;
          }
          const copia = await copiaGuardada(req);
          if (copia && event.resultingClientId) daCopia.set(event.resultingClientId, copia.headers.get('date') || '');
          return copia || resposta;
        } catch {
          if (tentativa < 2) await esperar(tentativa === 0 ? 1500 : 3000);
        }
      }
      const copia = await copiaGuardada(req);
      if (copia) {
        if (event.resultingClientId) daCopia.set(event.resultingClientId, copia.headers.get('date') || '');
        return copia;
      }
      return paginaSemRede();
    })());
  }
});

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Erro de um componente do servidor dentro da página (ex.: a central não respondeu): o Next
// escreve-o no HTML como «N:E{"digest":"…"}». Uma página assim nunca se guarda nem se prefere à cópia.
const temErro = (html) => /:E\{\\"digest\\":/.test(html);

// A mesma página; se não houver, a mesma página com outros filtros (?data=…)
async function copiaGuardada(req) {
  return (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true }));
}

// Em vez de um texto seco: explica, tenta sozinha quando a rede voltar e deixa voltar atrás
function paginaSemRede() {
  const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Sem ligação</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;background:#f1f5f9;color:#0f172a}
.c{max-width:26rem;margin:1rem;padding:2rem;background:#fff;border-radius:1.5rem;box-shadow:0 10px 30px rgba(0,0,0,.08);text-align:center}
h1{font-size:1.35rem;margin:.5rem 0}p{color:#475569;line-height:1.5}
button,a{display:block;width:100%;box-sizing:border-box;margin-top:.75rem;padding:.9rem;border-radius:.9rem;font-size:1rem;font-weight:600;text-decoration:none;cursor:pointer}
button{border:0;background:#1e3a8a;color:#fff}a{border:1px solid #cbd5e1;color:#334155;background:#fff}</style></head>
<body><div class="c"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.4-2M13.7 10.3A10 10 0 0 1 19 12.5M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/></svg><h1>Sem ligação à internet</h1>
<p>A rede caiu e esta página ainda não estava guardada no tablet. Assim que a rede voltar, a página abre sozinha.</p>
<p id="e" style="font-size:.85rem">A tentar de novo…</p>
<button onclick="location.reload()">Tentar agora</button><a href="/">Ir para o início</a></div>
<script>addEventListener('online',()=>location.reload());setInterval(()=>{fetch(location.href,{method:'HEAD',cache:'no-store'}).then(r=>{if(r.ok)location.reload()}).catch(()=>{})},5000)</script>
</body></html>`;
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// ── Notificações dos pedidos de combustível ──
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { /* mensagem sem dados */ }
  // Tem de mostrar sempre alguma coisa: o navegador castiga avisos silenciosos
  event.waitUntil(self.registration.showNotification(d.titulo || 'Grupo FEM', {
    body: d.corpo || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: d.tag,
    renotify: !!d.tag,
    data: { url: d.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Só abre páginas desta app
  const alvo = new URL(event.notification.data?.url || '/', self.location.origin);
  const url = alvo.origin === self.location.origin ? alvo.href : self.location.origin;
  event.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const j of janelas) {
      try {
        await j.focus();
        if (j.navigate) { await j.navigate(url); return; }
        j.postMessage({ tipo: 'abrir', url });
        return;
      } catch { /* tenta a seguinte */ }
    }
    await self.clients.openWindow(url);
  })());
});
