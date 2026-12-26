"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { criarClienteServico } from "@/lib/supabase/servico";

export type ResultadoAvaliacao = { erro: string } | { ok: true };

const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "").trim();

// Grava a avaliação como pendente. Ela só aparece no site depois que a admin aprova.
export async function enviarAvaliacao(formData: FormData): Promise<ResultadoAvaliacao> {
  // Campo-isca: invisível para gente; robôs costumam preencher
  if (texto(formData, "site")) return { erro: "Não foi possível continuar." };

  const nome = texto(formData, "nome");
  const nota = Number(texto(formData, "nota"));
  // O navegador manda a quebra de linha como \r\n, que contaria em dobro no limite de 500
  const comentario = texto(formData, "comentario").replace(/\r\n/g, "\n");

  if (!Number.isInteger(nota) || nota < 1 || nota > 5) return { erro: "Escolha uma nota de 1 a 5 estrelas." };
  if (nome.length < 2 || nome.length > 60) return { erro: "Informe o seu nome (até 60 letras)." };
  if (comentario.length < 10 || comentario.length > 500) return { erro: "Escreva um comentário de 10 a 500 letras." };

  // IP só vira um hash com segredo do servidor: serve para limitar abuso, não identifica ninguém
  const cabecalhos = await headers();
  const ip = (cabecalhos.get("x-forwarded-for")?.split(",")[0] ?? cabecalhos.get("x-real-ip") ?? "").trim();
  const ipHash = ip
    ? createHash("sha256").update(`${ip}|${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest("hex").slice(0, 32)
    : null;

  const { error } = await criarClienteServico().rpc("enviar_avaliacao", {
    p_nome: nome,
    p_nota: nota,
    p_texto: comentario,
    p_ip_hash: ipHash,
  });

  if (error?.code === "53400") return { erro: "Muitas avaliações em pouco tempo. Tente de novo mais tarde." };
  if (error) {
    console.error("enviar_avaliacao falhou:", error.message);
    return { erro: "Não foi possível enviar agora. Tente novamente em instantes." };
  }
  return { ok: true };
}
