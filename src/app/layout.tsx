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

// Google Tag Manager. O ID pode ser trocado pela variável NEXT_PUBLIC_GTM_ID na Vercel.
const GTM_ID = (process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-P7SG3H9G").trim();

// Snippet oficial do GTM. Entra depois do Consent Mode para respeitar a escolha de cookies.
const scriptGtm = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`;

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
        {GTM_ID && <script dangerouslySetInnerHTML={{ __html: scriptGtm }} />}
      </head>
      <body className="min-h-full flex flex-col">
        {/* Google Tag Manager (noscript): para quem navega sem JavaScript */}
        {GTM_ID && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        {children}
      </body>
    </html>
  );
}
