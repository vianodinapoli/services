'use client';

import { PageLoader } from '@/components/loaders';

/** Ao mudar de página: mostra o nome do que se tocou no menu (guardado pelo NavProgress). */
export default function Loading() {
  const destino = typeof window === 'undefined' ? '' : (window as unknown as { __destino?: string }).__destino ?? '';
  return <PageLoader text="A abrir" sub={destino || 'A carregar'} />;
}
