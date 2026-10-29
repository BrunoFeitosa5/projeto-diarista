"use client";

import { useEffect } from "react";
import { registrarConversao } from "@/lib/google-ads";

// Registra a conversão do Google Ads nos cliques em links marcados com
// data-conversao="whatsapp" (rodapé, FAQ e Serviços). Só entra na conta quem recebe a marca:
// link novo nunca conta sem querer. O envio do FormAgendar tem a própria conversão.
// Mesmo padrão do RolarParaAgendar: um único ouvinte no documento, na fase de captura.
export function RastrearWhatsApp() {
  useEffect(() => {
    function aoClicar(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-conversao="whatsapp"]') : null;
      if (!link) return;

      // Abre em outra aba (ou com tecla de atalho): a página fica, o evento tem tempo de sair
      const mesmaAba = link.target !== "_blank" && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
      if (!mesmaAba) return registrarConversao();

      // Mesma aba: segura a navegação até o Google receber o evento (no máximo 1 s)
      e.preventDefault();
      registrarConversao(() => window.location.assign(link.href));
    }

    document.addEventListener("click", aoClicar, true);
    return () => document.removeEventListener("click", aoClicar, true);
  }, []);

  return null;
}
