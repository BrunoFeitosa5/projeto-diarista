import Link from "next/link";
import { aprovarAvaliacao, excluirAvaliacao } from "@/actions/admin";
import { BotaoAcaoAdmin } from "@/components/painel/admin/BotaoAcaoAdmin";
import { exigirPapel } from "@/lib/auth";

export const metadata = { title: "Avaliações | Administração | Império Diarista" };

type Linha = { id: string; nome: string; nota: number; texto: string; aprovada: boolean; created_at: string };

export default async function AvaliacoesAdminPage() {
  const { supabase } = await exigirPapel("admin");
  const { data, error } = await supabase
    .from("avaliacoes")
    .select("id, nome, nota, texto, aprovada, created_at")
    .order("created_at", { ascending: false })
    .overrideTypes<Linha[], { merge: false }>();

  const lista = data ?? [];
  const grupos = [
    { titulo: "Aguardando aprovação", vazio: "Nenhuma avaliação aguardando.", itens: lista.filter((a) => !a.aprovada) },
    { titulo: "Publicadas", vazio: "Nenhuma avaliação publicada ainda.", itens: lista.filter((a) => a.aprovada) },
  ];

  return (
    <section className="mx-auto max-w-site px-4 py-14 md:px-20 md:py-20">
      <Link href="/admin" className="text-pequeno text-rosa-forte underline underline-offset-2">
        ← Pedidos
      </Link>
      <h1 className="mt-6 text-h2">Avaliações</h1>
      <p className="mt-2 text-texto-secundario">A avaliação só aparece no site depois que você aprovar.</p>

      {error && <p className="mt-8 text-texto-secundario">Não foi possível carregar as avaliações agora.</p>}

      {!error &&
        grupos.map(({ titulo, vazio, itens }) => (
          <div key={titulo} className="mt-10">
            <h2 className="text-h4">
              {titulo} ({itens.length})
            </h2>
            {itens.length === 0 && <p className="mt-3 text-pequeno text-texto-secundario">{vazio}</p>}
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {itens.map((a) => (
                <li key={a.id} className="rounded-card bg-superficie p-6">
                  <p className="font-medium break-words">{a.nome}</p>
                  <p className="text-pequeno text-texto-secundario">
                    Nota {a.nota} de 5 ·{" "}
                    {new Date(a.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                  </p>
                  <p className="mt-3 text-pequeno break-words whitespace-pre-line">{a.texto}</p>
                  <div className="mt-5 flex flex-wrap items-start gap-3">
                    {!a.aprovada && (
                      <BotaoAcaoAdmin acao={aprovarAvaliacao.bind(null, a.id)} rotulo="Aprovar" variante="verde" />
                    )}
                    <BotaoAcaoAdmin
                      acao={excluirAvaliacao.bind(null, a.id)}
                      rotulo="Excluir"
                      confirmacao="Excluir esta avaliação? Não dá para desfazer."
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
    </section>
  );
}
