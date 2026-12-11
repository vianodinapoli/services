'use client';

import { CabecalhoEsq, Esqueleto, GenericoEsq } from '@/components/esqueletos';

/** Ao mudar de página: o menu fica e o conteúdo aparece em esqueleto, com o nome do que se tocou. */
export default function Loading() {
  const destino = typeof window === 'undefined' ? '' : (window as unknown as { __destino?: string }).__destino ?? '';
  return (
    <Esqueleto>
      <CabecalhoEsq titulo={destino || undefined} />
      <GenericoEsq />
    </Esqueleto>
  );
}
