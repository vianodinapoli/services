import Script from 'next/script';

/**
 * Ecrã de abertura da app instalada: só o logo, com uma animação curta, enquanto a app carrega.
 * Vem no HTML do servidor (aparece antes do JavaScript) e só se vê com a app instalada
 * (display-mode: standalone). Esconde-se quando a página acaba de carregar, no mínimo após ~1 s.
 */
const css = `
#splash{position:fixed;inset:0;z-index:2147483000;display:none;flex-direction:column;align-items:center;justify-content:center;gap:28px;background:#fff;transition:opacity .35s ease,visibility .35s ease}
@media (display-mode: standalone){#splash{display:flex}}
html.ios-standalone #splash{display:flex}
#splash.sair{opacity:0;visibility:hidden;pointer-events:none}
#splash img{width:min(52vw,220px);height:auto;animation:splash-entrar .6s cubic-bezier(.2,.7,.2,1) both,splash-pulsar 1.6s ease-in-out .6s infinite}
#splash .barra{width:min(36vw,140px);height:3px;border-radius:3px;background:#f3c9c9;overflow:hidden;opacity:0;animation:splash-aparecer .3s ease .45s forwards}
#splash .barra::after{content:"";display:block;width:40%;height:100%;border-radius:3px;background:#C8281E;animation:splash-correr 1.1s ease-in-out infinite}
@keyframes splash-entrar{from{opacity:0;transform:scale(.86)}to{opacity:1;transform:none}}
@keyframes splash-pulsar{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@keyframes splash-aparecer{to{opacity:1}}
@keyframes splash-correr{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}
@media (prefers-reduced-motion: reduce){#splash img,#splash .barra::after{animation:none}#splash .barra{opacity:1;animation:none}}
`;

const js = `(function(){
function iniciar(){
var s=document.getElementById('splash');if(!s)return;
if(navigator.standalone)document.documentElement.classList.add('ios-standalone');
var t0=Date.now(),feito=false;
function sair(){if(feito)return;feito=true;setTimeout(function(){s.classList.add('sair')},Math.max(0,1100-(Date.now()-t0)))}
if(document.readyState==='complete')sair();else addEventListener('load',sair);
setTimeout(sair,4000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();`;

export default function Splash() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div id="splash" role="status" aria-label="A abrir" suppressHydrationWarning>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/nitro-logo.png" alt="FEM" />
        <div className="barra" />
      </div>
      <Script id="splash-js" strategy="beforeInteractive">{js}</Script>
    </>
  );
}
