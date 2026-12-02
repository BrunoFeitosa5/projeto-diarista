"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { linkWhatsApp } from "@/lib/whatsapp";

// Onde o formulário da Início deixa o pedido antes de vir para /obrigado. Fica só nesta aba
// (sessionStorage): nome e telefone nunca vão para o endereço da página.
export const CHAVE_PEDIDO = "pedido-agendar";

export type PedidoSalvo = { codigo: string | null; link: string };

// Segundos até o WhatsApp abrir sozinho. O botão faz o mesmo na hora.
const ESPERA = 5;

// Texto guardado pelo formulário. No servidor ainda não há memória da aba: undefined.
function lerSalvo(): string | null {
  try {
    return sessionStorage.getItem(CHAVE_PEDIDO);
  } catch {
    return null;
  }
}

function converter(valor: string | null | undefined): PedidoSalvo | null | undefined {
  if (valor === undefined) return undefined;
  try {
    const pedido = valor ? (JSON.parse(valor) as PedidoSalvo) : null;
    return pedido?.link?.startsWith("https://wa.me/") ? pedido : null;
  } catch {
    return null;
  }
}

const semAssinatura = () => () => {};

export function Obrigado() {
  // undefined = ainda lendo; null = abriu a página sem ter enviado o formulário
  const salvo = useSyncExternalStore(semAssinatura, lerSalvo, () => undefined);
  const pedido = useMemo(() => converter(salvo), [salvo]);
  const [restante, setRestante] = useState(ESPERA);

  // Contagem e abertura automática do WhatsApp, só para quem veio do formulário
  useEffect(() => {
    if (!pedido) return;
    if (restante <= 0) {
      // Abre uma vez só: quem voltar do WhatsApp não é mandado para lá de novo
      try {
        sessionStorage.removeItem(CHAVE_PEDIDO);
      } catch {}
      window.location.assign(pedido.link);
      return;
    }
    const t = setTimeout(() => setRestante((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [pedido, restante]);

  const link = pedido?.link ?? linkWhatsApp("Olá! Vim pelo site da Império Diarista.");

  return (
    <section className="bg-rosa-claro px-4 py-16 text-center md:py-24">
      <div className="mx-auto flex max-w-[700px] flex-col items-center" role="status">
        <span className="block h-[3px] w-12 bg-rosa-forte" />
        <p className="mt-4 text-pequeno tracking-[0.16em] text-rosa-forte">IMPÉRIO DIARISTA</p>
        <h1 className="mt-6 text-h1">
          <strong>Obrigado!</strong> Recebemos o seu pedido
        </h1>

        {pedido?.codigo && (
          <p className="mt-8 rounded-botao-lg bg-superficie px-6 py-4 text-h3">Pedido {pedido.codigo}</p>
        )}

        <p className="mt-8">
          {pedido
            ? "Agora é só enviar a mensagem no WhatsApp: por lá confirmamos o dia, o horário e a diarista para a sua casa."
            : "Fale com a gente no WhatsApp: confirmamos o dia, o horário e a diarista para a sua casa."}
        </p>

        <ButtonLink href={link} variante="verde" className="mt-8">
          Enviar no WhatsApp
        </ButtonLink>

        {pedido && restante > 0 && (
          <p className="mt-4 text-pequeno text-texto-secundario">
            Abrindo o WhatsApp em {restante} {restante === 1 ? "segundo" : "segundos"}…
          </p>
        )}

        <ButtonLink href="/" variante="rosa" className="mt-10">
          Voltar para o início
        </ButtonLink>
      </div>
    </section>
  );
}
