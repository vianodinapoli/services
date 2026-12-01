/** Notificações no telemóvel (Web Push). Só funciona em https e com o service worker da app publicada. */

export type EstadoPush = 'a-ver' | 'sem-suporte' | 'instalar-ios' | 'por-configurar' | 'bloqueado' | 'desligado' | 'ligado';

const BASE = '/api/laravel/push';

async function pedir<T>(caminho: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}/${caminho}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message ?? `Erro ${res.status} do servidor.`);
  return data as T;
}

const suportado = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const ehIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

const instalada = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

function chaveEmBytes(chave: string): Uint8Array<ArrayBuffer> {
  const b64 = (chave + '='.repeat((4 - (chave.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const bruto = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(bruto.length));
  for (let i = 0; i < bruto.length; i++) bytes[i] = bruto.charCodeAt(i);
  return bytes;
}

const mesmaChave = (s: PushSubscription, chave: Uint8Array) => {
  const k = s.options.applicationServerKey;
  if (!k) return true; // navegador que não a mostra: não se mexe
  const a = new Uint8Array(k);
  return a.length === chave.length && a.every((b, i) => b === chave[i]);
};

const guardar = (s: PushSubscription) => pedir('activar', { ...s.toJSON(), aparelho: navigator.userAgent });

/** Estado deste aparelho. Se já está ligado, confirma-o no servidor (pode ter mudado de pessoa ou de chave). */
export async function verEstado(): Promise<EstadoPush> {
  if (typeof window === 'undefined') return 'a-ver';
  if (!suportado()) return ehIos() && !instalada() ? 'instalar-ios' : 'sem-suporte';
  if (Notification.permission === 'denied') return 'bloqueado';

  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return 'sem-suporte'; // em desenvolvimento não há service worker

  const { chave } = await pedir<{ chave: string | null }>('chave');
  if (!chave) return 'por-configurar';

  const s = await reg.pushManager.getSubscription();
  if (!s || Notification.permission !== 'granted') return 'desligado';
  if (!mesmaChave(s, chaveEmBytes(chave))) {
    await s.unsubscribe();
    return 'desligado';
  }
  await guardar(s);
  return 'ligado';
}

/** Tem de ser chamado num toque do utilizador (o iPhone exige-o). */
export async function ligar(): Promise<EstadoPush> {
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') return permissao === 'denied' ? 'bloqueado' : 'desligado';

  const { chave } = await pedir<{ chave: string | null }>('chave');
  if (!chave) return 'por-configurar';

  const reg = await navigator.serviceWorker.ready;
  const bytes = chaveEmBytes(chave);
  let s = await reg.pushManager.getSubscription();
  if (s && !mesmaChave(s, bytes)) {
    await s.unsubscribe();
    s = null;
  }
  s ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  await guardar(s);
  return 'ligado';
}

export async function desligar(): Promise<void> {
  if (!suportado()) return;
  const s = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (!s) return;
  // Primeiro o aparelho: mesmo sem rede deixa de receber
  const { endpoint } = s;
  await s.unsubscribe();
  await pedir('desligar', { endpoint }).catch(() => {});
}

export const testar = () => pedir<{ message: string }>('teste', {});
