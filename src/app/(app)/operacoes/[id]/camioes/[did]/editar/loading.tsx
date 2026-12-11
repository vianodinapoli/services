import { CabecalhoEsq, Esqueleto, FormularioEsq } from '@/components/esqueletos';

export default function Loading() {
  return (
    <Esqueleto>
      <CabecalhoEsq titulo="Editar camião" voltar />
      <FormularioEsq campos={8} />
    </Esqueleto>
  );
}
