'use client';

import { useSyncExternalStore } from 'react';
import { listar, ouvirOutrosSeparadores, type ItemFila } from '@/lib/offline';

/**
 * A fila offline partilhada por todos os componentes da página: uma só leitura do IndexedDB
 * por mudança, por muitas linhas que a mostrem.
 */
let itens: ItemFila[] = [];
const ouvintes = new Set<() => void>();
let ligado = false;

async function refrescar() {
  try {
    itens = await listar();
  } catch {
    return; // sem IndexedDB: fica como estava
  }
  ouvintes.forEach((f) => f());
}

function subscrever(f: () => void) {
  ouvintes.add(f);
  if (!ligado) {
    ligado = true;
    window.addEventListener('fila-mudou', refrescar);
    ouvirOutrosSeparadores(refrescar);
    void refrescar();
  }
  return () => {
    ouvintes.delete(f);
  };
}

const VAZIA: ItemFila[] = [];

export function useFila(): ItemFila[] {
  return useSyncExternalStore(subscrever, () => itens, () => VAZIA);
}

/** URLs das acções sobre um camião que podem ficar na fila. */
export const urlSaidaPorto = (id: number) => `/api/laravel/discharges/${id}/saiu-porto`;
export const urlEditar = (id: number) => `/api/laravel/discharges/${id}/editar`;
