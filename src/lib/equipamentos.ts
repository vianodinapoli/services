import type { Equipamento, LeituraSaida, TipoEquipamento } from '@/types/fuel';

export const TIPOS_EQUIPAMENTO: { valor: TipoEquipamento; rotulo: string }[] = [
  { valor: 'camiao', rotulo: 'Camião' },
  { valor: 'viatura', rotulo: 'Viatura' },
  { valor: 'maquina', rotulo: 'Máquina' },
];

/** Igual à do Laravel: "AAB 006 TT" e "aab-006-tt" são o mesmo equipamento. */
export const chaveEquipamento = (v: string) =>
  v.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export const acharEquipamento = (lista: Equipamento[], matricula: string) => {
  const k = chaveEquipamento(matricula);
  return k ? lista.find((e) => e.chave === k) : undefined;
};

/** Máquinas lêem-se em horas; o resto em km. */
export const leituraDoTipo = (t: TipoEquipamento | ''): LeituraSaida => (t === 'maquina' ? 'horimetro' : 'km');
