import "server-only";

// E-mail com os dados do lead do formulário "Agende em minutos" (Início).
// Usa o FormSubmit (formsubmit.co): sem conta nem chave. No PRIMEIRO envio o FormSubmit
// manda um e-mail de ativação para o endereço abaixo; depois de clicar em "Activate Form",
// os leads passam a chegar. Para trocar o destino, use LEAD_EMAIL na Vercel (novo deploy).
const DESTINO = (process.env.LEAD_EMAIL ?? "").trim() || "imperiodiaristamkt@gmail.com";

// O FormSubmit confere de qual site veio o envio
const SITE_URL = "https://www.imperiodiaristaoficial.com.br";

export type Lead = {
  codigo: string | null;
  nome: string;
  telefone: string;
  plano: string;
  data: string;
  horario: string;
  bairroCidade: string;
  tipo: string;
  observacoes: string;
};

// Nunca derruba o formulário: se o e-mail falhar, o pedido segue pelo WhatsApp normalmente
export async function enviarEmailLead(lead: Lead): Promise<void> {
  const vazio = "Não informado";
  try {
    const resposta = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(DESTINO)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: SITE_URL,
        Referer: `${SITE_URL}/`,
      },
      body: JSON.stringify({
        _subject: `Novo lead do site${lead.codigo ? ` - Pedido ${lead.codigo}` : ""} - ${lead.nome}`,
        _template: "table",
        _captcha: "false",
        Pedido: lead.codigo ?? "Sem número (falha ao gerar)",
        Nome: lead.nome,
        Telefone: lead.telefone,
        Plano: lead.plano || "Ainda não sabe",
        "Data desejada": lead.data || vazio,
        "Horário de início": lead.horario || "A combinar",
        "Bairro e cidade": lead.bairroCidade,
        "Tipo de limpeza": lead.tipo || vazio,
        Observações: lead.observacoes || vazio,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!resposta.ok) console.error("E-mail do lead falhou:", resposta.status, await resposta.text());
  } catch (erro) {
    console.error("E-mail do lead falhou:", erro instanceof Error ? erro.message : erro);
  }
}
