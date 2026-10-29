"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { botaoClasses } from "@/components/ui/Button";
import { googleAdsAtivo, gravarConsentimento, lerConsentimento } from "@/lib/google-ads";

// O link "Preferências de cookies" do rodapé avisa o banner por este evento
const EVENTO_PREFERENCIAS = "abrir-preferencias-cookies";

// Aviso de cookies (LGPD). Só existe quando o Google Ads está ligado. "Aceitar" e "Recusar"
// têm o mesmo destaque. Sem escolha, o consentimento continua negado (src/app/layout.tsx).
export function BannerCookies() {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const focarAoAbrir = useRef(false);

  useEffect(() => {
    if (!googleAdsAtivo) return;
    const abrir = () => {
      focarAoAbrir.current = true;
      setAberto(true);
    };
    window.addEventListener(EVENTO_PREFERENCIAS, abrir);
    // Primeira visita: ainda não há escolha guardada
    const primeira = lerConsentimento() === null ? setTimeout(() => setAberto(true), 0) : undefined;
    return () => {
      window.removeEventListener(EVENTO_PREFERENCIAS, abrir);
      clearTimeout(primeira);
    };
  }, []);

  // Reaberto pelo rodapé: leva o foco para o aviso (teclado e leitor de tela)
  useEffect(() => {
    if (aberto && focarAoAbrir.current) {
      focarAoAbrir.current = false;
      caixa.current?.focus();
    }
  }, [aberto]);

  function escolher(aceito: boolean) {
    gravarConsentimento(aceito);
    setAberto(false);
  }

  if (!aberto) return null;

  return (
    <div
      ref={caixa}
      tabIndex={-1}
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-[760px] flex-col gap-4 rounded-card border border-borda bg-superficie p-5 text-marinho shadow-lg outline-none md:flex-row md:items-center md:gap-6"
    >
      <p className="text-pequeno md:flex-1">
        Usamos cookies do Google para saber se os nossos anúncios levam a pedidos. Se você recusar,
        o site funciona igual. Saiba mais na{" "}
        <Link href="/privacidade" className="underline underline-offset-2 hover:text-rosa-forte">
          Política de Privacidade
        </Link>
        .
      </p>
      <div className="flex gap-3 max-md:*:flex-1">
        <button type="button" onClick={() => escolher(false)} className={botaoClasses("rosa")}>
          Recusar
        </button>
        <button type="button" onClick={() => escolher(true)} className={botaoClasses("rosa")}>
          Aceitar
        </button>
      </div>
    </div>
  );
}

// Link do rodapé que reabre o aviso para a pessoa mudar a escolha
export function BotaoPreferenciasCookies() {
  if (!googleAdsAtivo) return null;
  return (
    <>
      <span className="text-rosa-botao-hover"> - </span>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(EVENTO_PREFERENCIAS))}
        className="underline underline-offset-2 hover:text-rosa-forte"
      >
        Preferências de cookies
      </button>
    </>
  );
}
