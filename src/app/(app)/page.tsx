import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { lerPermissoes, paginaInicial } from '@/lib/permissoes';

export default async function Home() {
  redirect(paginaInicial(lerPermissoes((await cookies()).get('user')?.value)));
}
