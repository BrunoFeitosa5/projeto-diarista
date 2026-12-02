import { Obrigado } from "@/components/site/Obrigado";

// Página de obrigado do formulário "Agende em minutos" (Início). Fora do Google:
// só faz sentido para quem acabou de enviar o pedido.
export const metadata = {
  title: "Obrigado | Império Diarista",
  robots: { index: false, follow: false },
};

export default function ObrigadoPage() {
  return <Obrigado />;
}
