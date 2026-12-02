import Link from 'next/link';
import { Icon } from '@/components/icons';
import { ESTADOS_INTERNOS, URGENCIAS } from '@/lib/internosApi';
import { hora } from '@/lib/pedidosUi';
import type { ArtigoInterno, PedidoInterno } from '@/types/internos';

/** Visto verde = comprado · cruz vermelha = não vai ser comprado · círculo vazio = por tratar. */
function Check({ estado }: { estado: ArtigoInterno['estado'] }) {
  if (estado === 'purchased') {
    return <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white"><Icon name="check" className="h-4 w-4" /></span>;
  }
  if (estado === 'rejected') {
    return <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white"><Icon name="close" className="h-3.5 w-3.5" /></span>;
  }
  return <span className="h-6 w-6 rounded-full border-2 border-gray-300 bg-white" />;
}

/** Cartão de um pedido interno com cada artigo e o seu check. `mostrarQuem` para listas com pedidos de várias pessoas. */
export default function CartaoInterno({ p, mostrarQuem = false, extra, children }: {
  p: PedidoInterno;
  mostrarQuem?: boolean;
  /** Etiqueta ao lado do estado (ex.: dias pendente). */
  extra?: React.ReactNode;
  /** Conteúdo abaixo do cartão, fora da ligação (ex.: caixa de justificação). */
  children?: React.ReactNode;
}) {
  const { total, comprados, recusados } = p.resumo;
  const tratados = comprados + recusados;

  return (
    <article className={`rounded-xl border bg-white ${p.novo ? 'border-accent ring-1 ring-red-100' : 'border-[#e9ecef]'}`}>
      <Link href={`/pedidos-internos/${p.id}`} className="block rounded-xl p-4 active:bg-gray-50">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <b className="text-gray-900">Pedido nº {p.id}</b>
            {p.novo && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">Novidade</span>}
            <div className="text-xs text-gray-500">
              {mostrarQuem && p.pedido_por && <><b className="font-semibold text-gray-700">{p.pedido_por}</b> · </>}
              {hora(p.criado_em, true)} · <span className={URGENCIAS[p.urgencia]}>{p.urgencia}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {extra}
            <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${ESTADOS_INTERNOS[p.estado] ?? 'bg-gray-100'}`}>{p.estado}</span>
          </div>
        </div>

        <ul className="mt-3 divide-y divide-gray-100 rounded-lg border border-gray-100">
          {p.artigos.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2">
              <Check estado={a.estado} />
              <div className="min-w-0 flex-1">
                <p className={`break-words text-sm ${a.estado === 'rejected' ? 'text-gray-400 line-through' : a.estado === 'purchased' ? 'text-gray-900' : 'text-gray-700'}`}>
                  <b className="font-semibold">{a.quantidade}×</b> {a.nome}
                </p>
                {a.destino && <p className="truncate text-xs text-gray-400">{a.destino}</p>}
              </div>
              <span className={`shrink-0 text-xs font-medium ${a.estado === 'purchased' ? 'text-emerald-700' : a.estado === 'rejected' ? 'text-red-600' : 'text-gray-400'}`}>
                {a.estado === 'purchased' ? 'Comprado' : a.estado === 'rejected' ? 'Não comprado' : 'Por tratar'}
              </span>
            </li>
          ))}
        </ul>

        {total > 0 && (
          <div className="mt-2">
            <div className="flex h-1.5 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
              <div className="bg-emerald-500" style={{ width: `${(comprados / total) * 100}%` }} />
              <div className="bg-red-400" style={{ width: `${(recusados / total) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {comprados} de {total} comprados{recusados > 0 && ` · ${recusados} não vão ser comprados`}{tratados < total && ` · ${total - tratados} por tratar`}
            </p>
          </div>
        )}

        {p.ultima_mensagem && (
          <p className="mt-2 truncate rounded-lg bg-gray-50 px-3 py-1.5 text-sm text-gray-600"><b>{p.ultima_mensagem.quem}:</b> {p.ultima_mensagem.texto}</p>
        )}
      </Link>
      {children && <div className="border-t border-gray-100 px-4 pb-4 pt-3">{children}</div>}
    </article>
  );
}
