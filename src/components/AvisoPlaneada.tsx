import { Icon } from './icons';

/** Aviso para operações planeadas: no tablet só se vêem, os camiões só entram depois de iniciada. */
export default function AvisoPlaneada({ data }: { data?: string | null }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
      <div className="flex items-center gap-2 font-semibold text-slate-800">
        <Icon name="ship" className="h-4 w-4 text-slate-500" />
        Operação planeada{data ? ` · chegada ${data}` : ''}
      </div>
      <p className="mt-1.5">
        A descarga ainda não foi iniciada. Para ver mais detalhes, consulte a central em{' '}
        <a href="https://femoperacoes.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">
          femoperacoes.com
        </a>
        . Os camiões podem ser registados aqui logo que a descarga for iniciada.
      </p>
    </div>
  );
}
