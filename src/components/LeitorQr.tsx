'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

/**
 * Câmara sempre ligada a procurar códigos QR (funciona no Safari do iPad, onde não há BarcodeDetector).
 * Chama onLer(texto) uma vez por cartão; o mesmo cartão só volta a contar passados `pausa` ms.
 */
export default function LeitorQr({
  onLer,
  parado = false,
  pausa = 4000,
}: {
  onLer: (texto: string) => void;
  parado?: boolean;
  pausa?: number;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const ultimo = useRef<{ t: string; em: number } | null>(null);
  const lerRef = useRef(onLer);
  const paradoRef = useRef(parado);
  const [frente, setFrente] = useState(false); // false = câmara de trás
  const [erro, setErro] = useState<string | null>(null);
  const [viu, setViu] = useState(false);

  lerRef.current = onLer;
  paradoRef.current = parado;

  const ligar = useCallback(async (usarFrente: boolean) => {
    setErro(null);
    const v = video.current;
    if (!v) return;
    (v.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
    if (!navigator.mediaDevices?.getUserMedia) {
      setErro('Este aparelho não deixa usar a câmara aqui. Abra a app pelo endereço seguro (https).');
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: usarFrente ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      v.srcObject = s;
      v.setAttribute('playsinline', 'true'); // iPad: não abre em ecrã inteiro
      await v.play();
    } catch {
      setErro('Sem acesso à câmara. Toque em «Permitir» quando o tablet perguntar, ou autorize a câmara nas definições do navegador.');
    }
  }, []);

  useEffect(() => {
    ligar(frente);
  }, [frente, ligar]);

  useEffect(() => {
    const v = video.current;
    return () => (v?.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
  }, []);

  // Procura um QR cerca de 6 vezes por segundo
  useEffect(() => {
    let vivo = true;
    let relogio: ReturnType<typeof setTimeout>;
    const passo = () => {
      if (!vivo) return;
      const v = video.current, c = tela.current;
      if (v && c && v.readyState >= 2 && !paradoRef.current) {
        const larg = 640;
        const alt = Math.round((v.videoHeight / v.videoWidth) * larg) || 360;
        c.width = larg;
        c.height = alt;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(v, 0, 0, larg, alt);
          const img = ctx.getImageData(0, 0, larg, alt);
          const qr = jsQR(img.data, larg, alt, { inversionAttempts: 'dontInvert' });
          if (qr?.data) {
            const agora = Date.now();
            const u = ultimo.current;
            if (!u || u.t !== qr.data || agora - u.em > pausa) {
              ultimo.current = { t: qr.data, em: agora };
              setViu(true);
              setTimeout(() => setViu(false), 600);
              lerRef.current(qr.data);
            }
          }
        }
      }
      relogio = setTimeout(passo, 160);
    };
    passo();
    return () => {
      vivo = false;
      clearTimeout(relogio);
    };
  }, [pausa]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-slate-900">
      <video ref={video} muted playsInline className={`h-full w-full object-cover ${frente ? '-scale-x-100' : ''}`} />
      <canvas ref={tela} className="hidden" />

      {/* Moldura onde pôr o cartão */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className={`aspect-square w-[55%] max-w-[340px] rounded-3xl border-4 transition-colors ${viu ? 'border-emerald-400' : 'border-white/70'}`} />
      </div>
      <p className="pointer-events-none absolute left-0 right-0 top-4 text-center text-sm font-semibold text-white drop-shadow">
        {parado ? 'Em pausa' : 'Mostre o código QR do cartão à câmara'}
      </p>

      <button
        type="button"
        onClick={() => setFrente((f) => !f)}
        className="absolute bottom-4 right-4 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-slate-800 shadow active:scale-95"
      >
        Trocar câmara
      </button>

      {erro && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/90 p-6 text-center text-white">
          <p className="max-w-sm text-base">{erro}</p>
          <button type="button" onClick={() => ligar(frente)} className="rounded-xl bg-white px-5 py-3 font-semibold text-slate-900">
            Tentar de novo
          </button>
        </div>
      )}
    </div>
  );
}
