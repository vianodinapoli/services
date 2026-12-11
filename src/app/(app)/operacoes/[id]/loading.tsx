import { CabecalhoEsq, Esqueleto, OperacaoEsq } from '@/components/esqueletos';

export default function Loading() {
  return (
    <Esqueleto>
      <CabecalhoEsq voltar />
      <OperacaoEsq />
    </Esqueleto>
  );
}
