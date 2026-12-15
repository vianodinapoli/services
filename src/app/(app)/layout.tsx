import { cookies } from 'next/headers';
import ActualizarAcessos from '@/components/ActualizarAcessos';
import AvisoVisita from '@/components/AvisoVisita';
import { FaixaSemRede, GuardarPaginaActual } from '@/components/Offline';
import Sidebar from '@/components/LaravelSidebar';
import { lerPermissoes } from '@/lib/permissoes';

function lerUser(raw?: string): { name: string; role: string } {
  const fallback = { name: 'Utilizador', role: '' };
  if (!raw) return fallback;
  for (const v of [raw, (() => { try { return decodeURIComponent(raw); } catch { return raw; } })()]) {
    try {
      const u = JSON.parse(v);
      return { name: u.name ?? fallback.name, role: u.role ?? '' };
    } catch {}
  }
  return fallback;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const raw = (await cookies()).get('user')?.value;
  const user = lerUser(raw);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <ActualizarAcessos />
      <Sidebar user={user} permissoes={lerPermissoes(raw)} />
      <main className="min-w-0 flex-1">
        <FaixaSemRede />
        <GuardarPaginaActual />
        <AvisoVisita visita={user.role === 'visita'} />
        {children}
      </main>
    </div>
  );
}
