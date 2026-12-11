'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon } from './icons';
import { desligar as desligarPush } from '@/lib/push';
import { APROVAR, CENTRAL_PEDIDOS, COMBUSTIVEL, DESCARGAS, INTERNOS, LISTA, PEDIR, PRESENCAS, pode } from '@/lib/permissoes';
import { meusInternos } from '@/lib/internosApi';

const GRUPOS = [
  {
    titulo: 'Descarga / Navio',
    itens: [
      { href: '/operacoes', label: 'Operações', icon: 'anchor' as const, match: ['/operacoes'], permissao: [DESCARGAS] },
      { href: '/operacoes/arquivadas', label: 'Operações arquivadas', icon: 'archive' as const, match: ['/operacoes/arquivadas'], permissao: [DESCARGAS], sub: true },
    ],
  },
  {
    titulo: 'Operações / Combustível',
    itens: [
      { href: '/combustivel', label: 'Combustíveis', icon: 'fuel' as const, match: ['/combustivel'], permissao: [COMBUSTIVEL] },
      // sub: aparece como extensão do item de cima; quem não o vê, tem-no como item normal
      { href: '/pedidos', label: 'Pedir combustível', icon: 'inbox' as const, match: ['/pedidos'], permissao: [PEDIR], sub: true, exacto: true },
      { href: '/pedidos/lista', label: 'Lista de pedidos', icon: 'list' as const, match: ['/pedidos/lista'], permissao: [PEDIR, LISTA, APROVAR], sub: true, porAprovar: true },
    ],
  },
  {
    titulo: 'Pedidos internos',
    itens: [
      { href: '/pedidos-internos', label: 'Os meus pedidos', icon: 'list' as const, match: ['/pedidos-internos'], permissao: [INTERNOS], novidades: true },
      { href: '/pedidos-internos/novo', label: 'Novo pedido', icon: 'plus' as const, match: ['/pedidos-internos/novo'], permissao: [INTERNOS], sub: true },
      { href: '/pedidos-internos/pendentes', label: 'Pendentes', icon: 'alert' as const, match: ['/pedidos-internos/pendentes'], permissao: [CENTRAL_PEDIDOS], sub: true },
    ],
  },
  {
    titulo: 'Presenças',
    itens: [{ href: '/presencas', label: 'Ler cartões de acesso', icon: 'qr' as const, match: ['/presencas'], permissao: [PRESENCAS] }],
  },
  {
    titulo: 'Módulo local',
    itens: [
      // { href: '/operations', label: 'Descargas de navio', icon: 'ship' as const, match: ['/operations', '/discharges'] },
      // { href: '/contentores', label: 'Contentores', icon: 'box' as const, match: ['/contentores'] },
    ],
  },
];

const foco =
  'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100';

const NOMES_CARGOS: Record<string, string> = { 'super-admin': 'Super Admin', gestor: 'Gestor', visita: 'Visita · só ver', utilizador: 'Utilizador' };

/** Só na primeira vez que a app carrega (abrir a app ou recarregar a página). */
let menuJaAbriu = false;

export default function Sidebar({ user, permissoes }: { user: { name: string; role: string }; permissoes: string[] | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [recolhida, setRecolhida] = useState(false);

  // Ao escolher uma página, o menu do telemóvel fecha e volta a "recolhido", se foi essa a escolha.
  const paginaInicial = useRef<string | null>(pathname);
  useEffect(() => {
    if (pathname === paginaInicial.current) return; // ainda na página onde a app abriu
    // "/" redirecciona logo para a página inicial de cada um: isso ainda é a abertura
    if (paginaInicial.current === '/') { paginaInicial.current = pathname; return; }
    paginaInicial.current = null;
    setAberto(false);
    try { setRecolhida(localStorage.getItem('sb-collapsed') === '1'); } catch {}
  }, [pathname]);
  // Telemóvel: ao abrir a app o menu não abre; o botão do menu pulsa e um balão diz que o menu está ali
  const [dica, setDica] = useState(false);
  useEffect(() => {
    if (menuJaAbriu) return;
    menuJaAbriu = true;
    if (!window.matchMedia('(max-width: 767px)').matches) return;
    try { if (sessionStorage.getItem('sb-dica')) return; sessionStorage.setItem('sb-dica', '1'); } catch {}
    // sem limpeza: o efeito só corre uma vez por carregamento (menuJaAbriu)
    setTimeout(() => setDica(true), 600);
    setTimeout(() => setDica(false), 6600);
  }, []);
  const abrirMenu = () => { setDica(false); setAberto(true); };

  // Pedidos por aprovar: só para quem os aprova
  const aprova = pode(permissoes, APROVAR);
  const [porAprovar, setPorAprovar] = useState(0);
  useEffect(() => {
    if (!aprova) { setPorAprovar(0); return; }
    const ver = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const r = await fetch('/api/laravel/fuel/pedidos/por-aprovar', { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (r.ok) setPorAprovar(Number((await r.json()).n) || 0);
      } catch { /* sem rede */ }
    };
    ver();
    const t = setInterval(ver, 15000);
    window.addEventListener('pedidos-mudaram', ver);
    return () => { clearInterval(t); window.removeEventListener('pedidos-mudaram', ver); };
  }, [aprova]);

  // Pedidos internos com novidades da central
  const internos = pode(permissoes, INTERNOS);
  const [novidades, setNovidades] = useState(0);
  useEffect(() => {
    if (!internos) { setNovidades(0); return; }
    const ver = () => {
      if (document.visibilityState === 'visible') meusInternos().then((r) => setNovidades(r.pedidos.filter((p) => p.novo).length)).catch(() => {});
    };
    ver();
    const t = setInterval(ver, 30000);
    return () => clearInterval(t);
  }, [internos, pathname]);

  const alternar = () => {
    const v = !recolhida;
    setRecolhida(v);
    try { localStorage.setItem('sb-collapsed', v ? '1' : '0'); } catch {}
  };

  async function sair() {
    // Quem sai deixa de receber notificações neste aparelho (no máximo 3 s, para não prender a saída)
    await Promise.race([desligarPush().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
    await fetch('/api/laravel/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <>
      {/* Barra superior (mobile) */}
      <div
        className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 text-slate-800 md:hidden"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)', height: 'calc(3.5rem + env(safe-area-inset-top, 0px))' }}
      >
        <div className="relative">
          <button
            onClick={abrirMenu}
            aria-label="Abrir menu"
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition active:scale-95 ${foco}
              ${dica ? 'sb-pulso border-accent bg-accent text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <Icon name="menu" />
          </button>
          <button
            type="button"
            role="status"
            onClick={abrirMenu}
            tabIndex={dica ? 0 : -1}
            aria-hidden={!dica}
            className={`absolute left-0 top-full z-30 mt-3 w-max max-w-[calc(100vw-2rem)] rounded-xl bg-slate-900 px-4 py-2.5 text-left shadow-xl transition duration-300
              before:absolute before:-top-1.5 before:left-[16px] before:h-3 before:w-3 before:rotate-45 before:rounded-[2px] before:bg-slate-900
              ${dica ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1 opacity-0'}`}
          >
            <span className="block text-sm font-bold text-white">O menu está aqui</span>
            <span className="block text-xs text-slate-300">Toque para ver todas as páginas</span>
          </button>
        </div>
        <img src="/nitro-logo.png" alt="Nitro S.A" className="h-8 w-8 object-contain" />
        <span className="font-display text-base font-bold tracking-tight text-slate-900">SGO - GRUPO FEM</span>
      </div>

      {aberto && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 md:hidden" onClick={() => setAberto(false)} aria-hidden="true" />
      )}

      <aside
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform
          md:sticky md:top-0 md:h-screen md:translate-x-0 md:transition-[width] ${recolhida ? 'md:w-20' : 'md:w-64'}
          ${aberto ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Cabeçalho com logo */}
        <div
          className={`flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-4 ${recolhida ? 'md:justify-center md:px-0' : ''}`}
        >
          <button
            type="button"
            onClick={() => recolhida && alternar()}
            title={recolhida ? 'Expandir menu' : 'Nitro S.A'}
            className={`shrink-0 rounded-lg ${foco}`}
          >
            <img src="/nitro-logo.png" alt="Nitro S.A" className="h-9 w-9 object-contain" />
          </button>

          <div className={`min-w-0 flex-1 ${recolhida ? 'md:hidden' : ''}`}>
            <div className="truncate font-display text-base font-bold leading-tight tracking-tight text-slate-900">
              SGO - GRUPO FEM
            </div>
            <div className="text-xs text-slate-500">Sistema de Gestão</div>
          </div>

          <button
            onClick={alternar}
            aria-label="Recolher menu"
            className={`hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700 ${foco} ${recolhida ? '' : 'md:flex'}`}
          >
            <Icon name="menu" className="h-4 w-4" />
          </button>
          <button
            onClick={() => setAberto(false)}
            aria-label="Fechar menu"
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-50 md:hidden ${foco}`}
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Navegação */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-2 pt-1" aria-label="Menu principal">
          {GRUPOS.map((g) => ({ ...g, itens: g.itens.filter((i) => pode(permissoes, ...i.permissao)) })).filter((g) => g.itens.length > 0).map((g) => (
            <div key={g.titulo}>
              <div
                className={`px-3 pb-1.5 pt-5 text-xs font-semibold text-slate-500 ${recolhida ? 'md:hidden' : ''}`}
              >
                {g.titulo}
              </div>
              {g.itens.map((i, n) => {
                const sub = 'sub' in i && i.sub && n > 0;
                const ativo = i.match.some((r) => pathname === r || (!('exacto' in i && i.exacto) && pathname.startsWith(r + '/')))
                  && !(i.href === '/pedidos-internos' && ['/pedidos-internos/novo', '/pedidos-internos/pendentes'].includes(pathname))
                  && !(i.href === '/operacoes' && (pathname === '/operacoes/arquivadas' || pathname.startsWith('/operacoes/arquivadas/')));
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    title={i.label}
                    aria-current={ativo ? 'page' : undefined}
                    className={`relative mb-1 flex items-center gap-3 overflow-hidden whitespace-nowrap rounded-xl px-3 transition-colors ${foco}
                      ${sub ? `min-h-11 text-sm ml-5 rounded-l-none border-l-2 border-slate-200 ${recolhida ? 'md:ml-0 md:rounded-xl md:border-0' : ''}` : 'min-h-12 text-[15px]'}
                      ${recolhida ? 'md:justify-center md:px-0' : ''}
                      ${ativo
                        ? 'bg-red-50 font-semibold text-accent before:absolute before:bottom-[20%] before:left-0 before:top-[20%] before:w-[3px] before:rounded-r before:bg-accent'
                        : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                  >
                    <Icon name={i.icon} className={`${sub ? 'h-4 w-4' : 'h-5 w-5'} shrink-0 ${ativo ? 'text-accent' : 'text-slate-400'}`} />
                    <span className={recolhida ? 'md:hidden' : ''}>{i.label}</span>
                    {'novidades' in i && i.novidades && novidades > 0 && (
                      <span aria-label={`${novidades} com novidades`} className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white ${recolhida ? 'md:absolute md:right-1 md:top-1' : 'ml-auto'}`}>{novidades}</span>
                    )}
                    {'porAprovar' in i && i.porAprovar && porAprovar > 0 && (
                      <span aria-label={`${porAprovar} por aprovar`} className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white ${recolhida ? 'md:absolute md:right-1 md:top-1' : 'ml-auto'}`}>{porAprovar}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Utilizador */}
        <div className="shrink-0 border-t border-slate-200 p-3">
          <div className={`flex items-center gap-3 px-3 py-2 ${recolhida ? 'md:justify-center md:px-0' : ''}`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-red-100 bg-red-50 font-display text-sm font-semibold text-accent">
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className={`min-w-0 flex-1 ${recolhida ? 'md:hidden' : ''}`}>
              <div className="truncate text-sm font-semibold text-slate-900">{user.name}</div>
              <div className="text-xs text-slate-500">{NOMES_CARGOS[user.role] ?? (user.role || 'Membro')}</div>
            </div>
          </div>
          <button
            onClick={sair}
            title="Terminar sessão"
            className={`mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-accent ${foco}`}
          >
            <Icon name="logout" className="h-4 w-4" />
            <span className={recolhida ? 'md:hidden' : ''}>Terminar sessão</span>
          </button>
        </div>
      </aside>
    </>
  );
}