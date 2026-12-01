import type { EstadoPedido } from '@/types/pedidos';

export const ESTADOS: Record<EstadoPedido, { rotulo: string; plural: string; cls: string }> = {
  pendente: { rotulo: 'Por aprovar', plural: 'Por aprovar', cls: 'bg-amber-100 text-amber-800' },
  aprovado: { rotulo: 'Aprovado', plural: 'Aprovados', cls: 'bg-blue-100 text-blue-800' },
  atendido: { rotulo: 'Atendido', plural: 'Atendidos', cls: 'bg-emerald-100 text-emerald-800' },
  recusado: { rotulo: 'Recusado', plural: 'Recusados', cls: 'bg-red-100 text-red-700' },
  cancelado: { rotulo: 'Cancelado', plural: 'Cancelados', cls: 'bg-gray-100 text-gray-600' },
};

export const litros = (n: number) => `${n.toLocaleString('pt-PT', { maximumFractionDigits: 2 })} L`;

export const hora = (iso: string | null, ano = false) =>
  iso
    ? new Date(iso).toLocaleString('pt-PT', {
        day: '2-digit', month: '2-digit', ...(ano ? { year: 'numeric' } : {}), hour: '2-digit', minute: '2-digit',
        timeZone: 'Africa/Maputo',
      })
    : '';

// Limpa o cookie antes do login: com ele, o /login voltava a mandar para aqui
// (o redireccionamento da rota não se segue: pelo IP da rede podia ir parar a "localhost")
export const sessaoExpirada = () =>
  fetch('/api/laravel/auth/expired', { redirect: 'manual' }).finally(() => window.location.assign('/login'));
