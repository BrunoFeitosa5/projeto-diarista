import "server-only";
import nodemailer from "nodemailer";

// E-mail com os dados do lead do formulário "Agende em minutos" (Início), enviado pelo
// SMTP da Hostinger. A SENHA fica só na Vercel (variável SMTP_PASS): este repositório é
// público, então nunca coloque a senha aqui. Sem SMTP_PASS, o e-mail não sai e o
// formulário segue normalmente (WhatsApp + página de obrigado).
const SMTP = {
  host: (process.env.SMTP_HOST ?? "").trim() || "smtp.hostinger.com",
  port: Number(process.env.SMTP_PORT ?? "") || 465,
  user: (process.env.SMTP_USER ?? "").trim() || "enviar@agenciabrev.com",
  pass: process.env.SMTP_PASS ?? "",
  from: (process.env.SMTP_FROM ?? "").trim() || "enviar@agenciabrev.com",
};

// Para onde vão os leads. Para trocar, use LEAD_EMAIL na Vercel (novo deploy).
const DESTINO = (process.env.LEAD_EMAIL ?? "").trim() || "imperiodiaristamkt@gmail.com";

export type Lead = {
  codigo: string | null;
  nome: string;
  telefone: string;
  plano: string;
  data: string;
  horario: string;
  rua: string;
  numero: string;
  complemento: string;
  bairroCidade: string;
  cep: string;
  tipo: string;
  observacoes: string;
};

const escapar = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Nunca derruba o formulário: se o e-mail falhar, o pedido segue pelo WhatsApp normalmente
export async function enviarEmailLead(lead: Lead): Promise<void> {
  if (!SMTP.pass) {
    console.error("E-mail do lead não enviado: falta SMTP_PASS na Vercel.");
    return;
  }

  const vazio = "Não informado";
  const linhas: [string, string][] = [
    ["Pedido", lead.codigo ?? "Sem número (falha ao gerar)"],
    ["Nome", lead.nome],
    ["Telefone", lead.telefone],
    ["Plano", lead.plano || "Ainda não sabe"],
    ["Data desejada", lead.data || vazio],
    ["Horário de início", lead.horario || "A combinar"],
    ["Rua", lead.rua],
    ["Número", lead.numero],
    ["Complemento", lead.complemento || vazio],
    ["Bairro e cidade", lead.bairroCidade],
    ["CEP", lead.cep],
    ["Tipo de limpeza", lead.tipo || vazio],
    ["Observações", lead.observacoes || vazio],
  ];

  const texto = linhas.map(([rotulo, valor]) => `${rotulo}: ${valor}`).join("\n");
  const html = `<h2 style="font-family:Arial,sans-serif;color:#102a3a">Novo lead do site Império Diarista</h2>
<table style="font-family:Arial,sans-serif;border-collapse:collapse;font-size:14px">
${linhas
  .map(
    ([rotulo, valor]) =>
      `<tr><td style="padding:6px 12px;border:1px solid #e0e0e0;background:#fbf0f2;font-weight:bold">${escapar(rotulo)}</td><td style="padding:6px 12px;border:1px solid #e0e0e0">${escapar(valor)}</td></tr>`,
  )
  .join("\n")}
</table>`;

  try {
    const transporte = nodemailer.createTransport({
      host: SMTP.host,
      port: SMTP.port,
      secure: SMTP.port === 465,
      auth: { user: SMTP.user, pass: SMTP.pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transporte.sendMail({
      from: `"Site Império Diarista" <${SMTP.from}>`,
      to: DESTINO,
      subject: `Novo lead do site${lead.codigo ? ` - Pedido ${lead.codigo}` : ""} - ${lead.nome}`,
      text: texto,
      html,
    });
  } catch (erro) {
    console.error("E-mail do lead falhou:", erro instanceof Error ? erro.message : erro);
  }
}
