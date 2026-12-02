import type { Metadata } from "next";
import { Inter, Montserrat, Schibsted_Grotesk } from "next/font/google";
import { googleAdsAtivo } from "@/lib/google-ads";
import "./globals.css";

// Mesmas fontes e pesos usados no site original
const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400", "600", "700"],
});

export const metadata: Metadata = {
  // Endereço oficial (domínio próprio): links absolutos de metadados saem com ele
  metadataBase: new URL("https://www.imperiodiaristaoficial.com.br"),
  title: "Império Diarista",
  description:
    "Profissionais qualificadas, atendimento de confiança e limpeza impecável em São Paulo e Região Metropolitana.",
};

// Roda antes da página aparecer: quem escolheu o modo escuro não vê o claro piscando.
// A chave "tema" é a mesma de CHAVE_TEMA (src/components/site/BotaoTema.tsx).
const scriptTema = `try{if(localStorage.getItem("tema")==="escuro")document.documentElement.dataset.tema="escuro"}catch(e){}`;

// Consent Mode v2: tudo negado por padrão. Quem já aceitou antes volta com o consentimento
// liberado desde o início. A chave é a mesma de CHAVE_CONSENTIMENTO (src/lib/google-ads.ts).
// Só entra na página quando existe NEXT_PUBLIC_GOOGLE_ADS_ID.
const scriptConsentimento = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",wait_for_update:500});try{if(localStorage.getItem("consentimento-cookies")==="aceito")gtag("consent","update",{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"})}catch(e){}`;

// Google Tag Manager
const GTM_ID = "GTM-P7SG3H9G";

// Script do GTM (o mesmo enviado pelo Google). Entra depois do Consent Mode.
const scriptGtm = `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${schibsted.variable} ${inter.variable} ${montserrat.variable} h-full antialiased`}
      // O script do tema muda o data-tema antes do React carregar
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
        {googleAdsAtivo && <script dangerouslySetInnerHTML={{ __html: scriptConsentimento }} />}
        <script async src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} />
        <script dangerouslySetInnerHTML={{ __html: scriptGtm }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
