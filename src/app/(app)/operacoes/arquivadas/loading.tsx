import { CabecalhoEsq, Esqueleto, GrelhaCartoesEsq } from '@/components/esqueletos';

export default function Loading() {
  return (
    <Esqueleto>
      <CabecalhoEsq titulo="Operações arquivadas" sub="Descargas terminadas: toque num navio para ver o resumo" voltar />
      <GrelhaCartoesEsq n={6} />
    </Esqueleto>
  );
}
