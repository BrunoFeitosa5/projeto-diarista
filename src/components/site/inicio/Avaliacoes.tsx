import { Star } from "lucide-react";
import { lerAvaliacoesAprovadas } from "@/lib/avaliacoes";
import { FormAvaliacao } from "./FormAvaliacao";

const mesEAno = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", month: "long", year: "numeric" });

export async function Avaliacoes() {
  const avaliacoes = await lerAvaliacoesAprovadas();

  return (
    <section id="avaliacoes" className="scroll-mt-24 bg-rosa-claro px-4 py-16 md:py-24">
      <div className="mx-auto max-w-site md:px-20">
        <h2 className="text-center text-h2">{avaliacoes.length ? "O que nossos clientes dizem" : "Avaliações"}</h2>
        {avaliacoes.length > 0 && (
          <ul className="mt-12 grid gap-4 md:grid-cols-3 md:gap-6">
            {avaliacoes.map(({ id, nome, created_at, texto, nota }) => (
              <li key={id} className="rounded-card bg-superficie px-6 pt-6 pb-8 shadow-lg">
                <p className="flex gap-1 text-rosa-forte" role="img" aria-label={`Nota ${nota} de 5`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className="size-5" fill={i < nota ? "currentColor" : "none"} aria-hidden />
                  ))}
                </p>
                <p className="mt-4 text-pequeno break-words whitespace-pre-line">{texto}</p>
                <p className="mt-4 font-medium break-words">{nome}</p>
                <p className="text-pequeno text-texto-secundario">{mesEAno(created_at)}</p>
              </li>
            ))}
          </ul>
        )}
        <FormAvaliacao />
      </div>
    </section>
  );
}
