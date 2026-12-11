import { CabecalhoEsq, Esqueleto, ResumoEsq } from '@/components/esqueletos';

export default function Loading() {
  return (
    <Esqueleto>
      <CabecalhoEsq voltar />
      <ResumoEsq />
    </Esqueleto>
  );
}
