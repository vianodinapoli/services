import { CabecalhoEsq, Esqueleto, TicketEsq } from '@/components/esqueletos';

export default function Loading() {
  return (
    <Esqueleto>
      <CabecalhoEsq titulo="Ticket" voltar />
      <TicketEsq />
    </Esqueleto>
  );
}
