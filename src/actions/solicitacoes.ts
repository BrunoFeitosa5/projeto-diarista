"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { ANTECEDENCIA_DIAS, dataDaquiA, formatarData, HORARIOS, LIMITE_DIAS } from "@/config/agendamento";
import { PLANOS, PLANO_IDS, formatarReais, type PlanoId } from "@/config/planos";
import { enviarEmailLead } from "@/lib/email-lead";
import { criarClienteServico } from "@/lib/supabase/servico";

const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "").trim();

const TIPOS = ["Limpeza comum", "Limpeza pesada (de R$ 230 a R$ 260)","Faxina pós-obra (a combinar)", "Passadoria"];

// codigo = null: não saiu o número (falha do servidor), mas o cliente ainda pode
// chamar a dona; a mensagem vai sem código e ela anota depois.
export type ResultadoSolicitacao = { codigo: string | null } | { erro: string };

// Gera o número do pedido (IMP-000123) no clique de "Contratar serviço".
// Não cria conta nem grava telefone, nome ou endereço no banco: só um registro simples
// (plano, data, horário, bairro e cidade) para histórico. Nome, telefone, endereço, CEP e observações
// vão apenas no e-mail do lead (src/lib/email-lead.ts), enviado depois da resposta.
export async function solicitarCodigo(formData: FormData): Promise<ResultadoSolicitacao> {
  // Campo-isca: invisível para gente; robôs costumam preencher
  if (texto(formData, "site")) return { erro: "Não foi possível continuar." };

  const plano = texto(formData, "plano");
  const data = texto(formData, "data");
  const horario = texto(formData, "horario");
  const bairroCidade = texto(formData, "bairro");
  const tipo = texto(formData, "tipo");
  const rua = texto(formData, "rua").slice(0, 120);
  const numero = texto(formData, "numero").slice(0, 10);
  const complemento = texto(formData, "complemento").slice(0, 60);
  const cep = texto(formData, "cep").replace(/\D/g, "");
  const nome = texto(formData, "nome").slice(0, 80);
  const telefone = texto(formData, "telefone").slice(0, 20);
  const observacoes = texto(formData, "observacoes").slice(0, 300);

  if (plano && !PLANO_IDS.includes(plano as PlanoId)) return { erro: "Escolha um dos planos da lista." };
  if (data && (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data < dataDaquiA(ANTECEDENCIA_DIAS) || data > dataDaquiA(LIMITE_DIAS))) {
    return { erro: `Escolha uma data a partir de amanhã e em até ${LIMITE_DIAS} dias.` };
  }
  if (horario && !(HORARIOS as readonly string[]).includes(horario)) return { erro: "Escolha um dos horários da lista." };
  if (tipo && !TIPOS.includes(tipo)) return { erro: "Escolha um dos tipos de limpeza da lista." };
  if (bairroCidade.length < 3 || bairroCidade.length > 120) return { erro: "Informe o bairro e a cidade." };
  if (cep.length !== 8) return { erro: "Informe o CEP com 8 números." };
  if (rua.length < 3) return { erro: "Informe o nome da rua." };
  if (!numero) return { erro: "Informe o número (ou s/n)." };
  if (nome.length < 2) return { erro: "Informe o seu nome." };
  if (!/^\(\d{2}\) \d{4,5}-\d{4}$/.test(telefone)) return { erro: "Informe o telefone no formato (11) 91234-5678." };

  // IP só vira um hash com segredo do servidor: serve para limitar abuso, não identifica ninguém
  const cabecalhos = await headers();
  const ip = (cabecalhos.get("x-forwarded-for")?.split(",")[0] ?? cabecalhos.get("x-real-ip") ?? "").trim();
  const ipHash = ip
    ? createHash("sha256").update(`${ip}|${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).digest("hex").slice(0, 32)
    : null;

  const { data: codigo, error } = await criarClienteServico().rpc("solicitar_codigo", {
    p_plano: plano || null,
    p_data: data || null,
    p_horario: horario || null,
    p_bairro_cidade: bairroCidade,
    p_tipo: tipo || null,
    p_ip_hash: ipHash,
  });

  // 53400 = limite por hora do banco (aí nem o e-mail sai)
  if (error?.code === "53400") return { erro: "Muitas solicitações em pouco tempo. Tente de novo mais tarde ou chame a gente no WhatsApp." };
  const codigoFinal = !error && typeof codigo === "string" ? codigo : null;
  if (!codigoFinal) console.error("solicitar_codigo falhou:", error?.message);

  // E-mail do lead depois da resposta: a pessoa vai para /obrigado sem esperar o envio
  after(() =>
    enviarEmailLead({
      codigo: codigoFinal,
      nome,
      telefone,
      plano: plano ? `${PLANOS[plano as PlanoId].horas}h (${formatarReais(PLANOS[plano as PlanoId].precoCliente)})` : "",
      data: data ? formatarData(data) : "",
      horario,
      rua,
      numero,
      complemento,
      bairroCidade,
      cep: cep.replace(/^(\d{5})/, "$1-"),
      tipo,
      observacoes,
    }),
  );

  return { codigo: codigoFinal };
}
