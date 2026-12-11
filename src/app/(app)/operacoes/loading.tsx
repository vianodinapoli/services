import { CabecalhoEsq, Esqueleto, GrelhaCartoesEsq } from '@/components/esqueletos';

export default function Loading() {
  return (
    <Esqueleto>
      <CabecalhoEsq titulo="Operações de Descarga" sub="Operações em curso e planeadas: escolha o navio para registar camiões" />
      <GrelhaCartoesEsq n={3} />
    </Esqueleto>
  );
}
