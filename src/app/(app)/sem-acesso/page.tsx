import Link from 'next/link';

export default function SemAcesso() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-lg font-bold text-gray-900">Não tem acesso a esta página</h1>
        <p className="mt-2 text-sm text-gray-600">Se precisa dela, peça a quem gere os utilizadores que lha atribua.</p>
        <Link href="/" className="mt-5 inline-flex h-12 items-center rounded-xl bg-gray-900 px-6 text-sm font-semibold text-white">Ir para a minha página</Link>
      </div>
    </div>
  );
}
