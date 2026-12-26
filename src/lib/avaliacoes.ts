import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfigurado, supabaseEnv } from "@/lib/supabase/env";

export type Avaliacao = { id: string; nome: string; nota: number; texto: string; created_at: string };

// Só as aprovadas, com a chave pública e sem cookies (a Início continua estática).
// Se o banco falhar, a seção aparece sem comentários em vez de derrubar a página.
export async function lerAvaliacoesAprovadas(): Promise<Avaliacao[]> {
  if (!supabaseConfigurado()) return [];
  const { url, anonKey } = supabaseEnv();
  const { data, error } = await createClient(url, anonKey, { auth: { persistSession: false } })
    .from("avaliacoes")
    .select("id, nome, nota, texto, created_at")
    .eq("aprovada", true)
    .order("created_at", { ascending: false })
    .limit(9)
    .overrideTypes<Avaliacao[], { merge: false }>();
  if (error) console.error("leitura das avaliações falhou:", error.message);
  return data ?? [];
}
