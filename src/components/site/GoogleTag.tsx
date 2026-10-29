import Script from "next/script";
import { GOOGLE_ADS_ID, googleAdsAtivo } from "@/lib/google-ads";

// Carrega o gtag.js do Google nas páginas públicas. O consentimento já foi definido como
// "negado" pelo script do src/app/layout.tsx, que roda antes deste.
export function GoogleTag() {
  if (!googleAdsAtivo) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ADS_ID)}`} />
      <Script id="google-ads-config">
        {`gtag("js",new Date());gtag("config",${JSON.stringify(GOOGLE_ADS_ID)});`}
      </Script>
    </>
  );
}
