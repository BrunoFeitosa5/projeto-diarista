// Google Ads (tag + conversões). Tudo fica desligado enquanto NEXT_PUBLIC_GOOGLE_ADS_ID
// estiver vazio. As variáveis NEXT_PUBLIC_* entram no build: mudar exige novo deploy.

// ID da conta, no formato AW-123456789
export const GOOGLE_ADS_ID = (process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? "").trim();

// Rótulo da ação de conversão "clique no WhatsApp"
export const GOOGLE_ADS_CONVERSION_LABEL = (process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL ?? "").trim();

// Onde o navegador guarda a escolha do visitante ("aceito" ou "recusado").
// A mesma chave é lida no script de src/app/layout.tsx, antes da página aparecer.
export const CHAVE_CONSENTIMENTO = "consentimento-cookies";

export const googleAdsAtivo = GOOGLE_ADS_ID !== "";

type Gtag = (...args: unknown[]) => void;

// O gtag é criado pelo script de src/app/layout.tsx (só existe com o Google Ads ligado)
function obterGtag(): Gtag | undefined {
  return (window as unknown as { gtag?: Gtag }).gtag;
}

// Conversão "clique no WhatsApp". Só no navegador. Roda `depois` quando o Google confirma o
// envio, ou em até 1 s se ele não responder (bloqueador de anúncios, rede lenta): a página
// troca para o WhatsApp logo em seguida e a pessoa nunca fica esperando por causa do Google.
// Sem as variáveis ou sem o gtag, só roda `depois`.
export function registrarConversao(depois?: () => void) {
  let concluido = false;
  const concluir = () => {
    if (concluido) return;
    concluido = true;
    depois?.();
  };

  const gtag = obterGtag();
  if (!googleAdsAtivo || !GOOGLE_ADS_CONVERSION_LABEL || !gtag) return concluir();

  setTimeout(concluir, 1000);
  try {
    gtag("event", "conversion", {
      send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_CONVERSION_LABEL}`,
      event_callback: concluir,
    });
  } catch {
    concluir();
  }
}

type Escolha = "aceito" | "recusado";

// null = a pessoa ainda não escolheu (ou o navegador não deixa guardar)
export function lerConsentimento(): Escolha | null {
  try {
    const valor = localStorage.getItem(CHAVE_CONSENTIMENTO);
    return valor === "aceito" || valor === "recusado" ? valor : null;
  } catch {
    return null;
  }
}

// Guarda a escolha e avisa o Google. O gtag é criado pelo script de src/app/layout.tsx.
export function gravarConsentimento(aceito: boolean) {
  try {
    localStorage.setItem(CHAVE_CONSENTIMENTO, aceito ? "aceito" : "recusado");
  } catch {
    // Sem armazenamento: vale só nesta visita
  }
  const gtag = obterGtag();
  const valor = aceito ? "granted" : "denied";
  gtag?.("consent", "update", {
    ad_storage: valor,
    ad_user_data: valor,
    ad_personalization: valor,
    analytics_storage: valor,
  });
}
