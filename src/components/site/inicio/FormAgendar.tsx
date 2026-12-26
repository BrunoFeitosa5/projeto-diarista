"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { solicitarCodigo } from "@/actions/solicitacoes";
import { Button } from "@/components/ui/Button";
import { classeCampo, classeRotulo } from "@/components/ui/Campo";
import { ANTECEDENCIA_DIAS, HORARIOS, LIMITE_DIAS, dataDaquiA, formatarData } from "@/config/agendamento";
import { PLANOS, PLANO_IDS, formatarReais, type PlanoId } from "@/config/planos";
import { registrarConversao } from "@/lib/google-ads";
import { mascaraCep, mascaraTelefone } from "@/lib/mascaras";
import { linkWhatsApp } from "@/lib/whatsapp";
import { CHAVE_PEDIDO, type PedidoSalvo } from "@/components/site/Obrigado";
import { EVENTO_ESCOLHER_PLANO } from "./BotaoPlano";

const TIPOS = ["Limpeza comum", "Limpeza pesada (de R$ 230 a R$ 260)","Faxina pós-obra (a combinar)", "Passadoria"] as const;

// "Agende em minutos": o cliente preenche, cai na página /obrigado e de lá abre o WhatsApp
// com os dados escritos.
// No clique o servidor gera o número do pedido (IMP-000123), que vai no começo da
// mensagem e um e-mail com todos os dados vai para a Império (src/lib/email-lead.ts).
// Nome e telefone não são gravados no banco; a conversa continua pelo WhatsApp.
// CPF e Pix ficam de fora: a dona pede no atendimento.
export function FormAgendar() {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [plano, setPlano] = useState<PlanoId | "">("");
  const [data, setData] = useState("");
  const [horario, setHorario] = useState("");
  const [bairro, setBairro] = useState("");
  const [cep, setCep] = useState("");
  const [rua, setRua] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [buscaCep, setBuscaCep] = useState<"parado" | "buscando" | "nao-achou">("parado");
  const [tipo, setTipo] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  // Os cards de preço ("Agendar agora") avisam qual plano a pessoa escolheu
  useEffect(() => {
    const escolher = (e: Event) => {
      const id = (e as CustomEvent<PlanoId>).detail;
      if (PLANO_IDS.includes(id)) setPlano(id);
    };
    window.addEventListener(EVENTO_ESCOLHER_PLANO, escolher);
    return () => window.removeEventListener(EVENTO_ESCOLHER_PLANO, escolher);
  }, []);

  // Ao completar os 8 números, o ViaCEP (gratuito) preenche rua, bairro e cidade.
  // A pessoa ainda pode corrigir os campos. CEP e rua vão na mensagem do WhatsApp e no e-mail.
  async function mudarCep(valor: string) {
    const formatado = mascaraCep(valor);
    setCep(formatado);
    const numeros = formatado.replace(/\D/g, "");
    if (numeros.length !== 8) {
      setBuscaCep("parado");
      return;
    }
    setBuscaCep("buscando");
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${numeros}/json/`);
      const dados = await resposta.json();
      if (!resposta.ok || dados.erro) throw new Error("CEP não encontrado");
      const achado = [dados.bairro, dados.localidade].filter(Boolean).join(", ");
      if (achado) setBairro(achado);
      if (dados.logradouro) setRua(dados.logradouro);
      setBuscaCep("parado");
    } catch {
      setBuscaCep("nao-achou");
    }
  }

  function montarLink(codigo: string | null) {
    const linhas = [
      codigo && `Pedido ${codigo}`,
      "Olá! Vim pelo site e gostaria de agendar uma limpeza.",
      `Nome: ${nome.trim()}`,
      `Telefone: ${telefone}`,
      plano && `Plano: ${PLANOS[plano].horas}h (${formatarReais(PLANOS[plano].precoCliente)})`,
      data && `Data: ${formatarData(data)}`,
      horario && `Horário: ${horario}`,
      `Rua: ${rua.trim()}`,
      `Número: ${numero.trim()}`,
      complemento.trim() && `Complemento: ${complemento.trim()}`,
      `Bairro/cidade: ${bairro.trim()}`,
      `CEP: ${cep}`,
      tipo && `Tipo: ${tipo}`,
      observacoes.trim() && `Observações: ${observacoes.trim()}`,
    ].filter(Boolean);
    return linkWhatsApp(linhas.join("\n"));
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    // Nome e telefone vão ao servidor só para o e-mail do lead: não são gravados no banco
    const dados = new FormData(e.currentTarget);
    iniciar(async () => {
      const resultado = await solicitarCodigo(dados);
      if ("erro" in resultado) return setErro(resultado.erro);
      const pedido: PedidoSalvo = { codigo: resultado.codigo, link: montarLink(resultado.codigo) };
      // O pedido vai para /obrigado pela memória da aba (nome e telefone não entram no endereço).
      // Se o navegador não deixar guardar, a página de obrigado mostra um botão de WhatsApp comum.
      try {
        sessionStorage.setItem(CHAVE_PEDIDO, JSON.stringify(pedido));
      } catch {}
      // Carregamento completo (e não troca de rota): o GTM registra a visita a /obrigado.
      // A conversão sai antes; o Google não atrasa a troca de página por mais de 1 s.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      registrarConversao(() => window.location.assign("/obrigado"));
    });
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <div>
        <label htmlFor="agendar-nome" className={classeRotulo}>
          Nome*
        </label>
        <input
          id="agendar-nome"
          name="nome"
          autoComplete="name"
          required
          minLength={2}
          placeholder="Seu nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className={classeCampo}
        />
      </div>
      <div>
        <label htmlFor="agendar-telefone" className={classeRotulo}>
          Telefone*
        </label>
        <input
          id="agendar-telefone"
          name="telefone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required
          placeholder="(XX) XXXXX-XXXX"
          pattern="\(\d{2}\) \d{4,5}-\d{4}"
          title="Use o formato (11) 91234-5678"
          value={telefone}
          onChange={(e) => setTelefone(mascaraTelefone(e.target.value))}
          className={classeCampo}
        />
      </div>
      <div>
        <label htmlFor="agendar-plano" className={classeRotulo}>
          Plano
        </label>
        <select
          id="agendar-plano"
          name="plano"
          value={plano}
          onChange={(e) => setPlano(e.target.value as PlanoId | "")}
          className={classeCampo}
        >
          <option value="">Ainda não sei</option>
          {PLANO_IDS.map((id) => (
            <option key={id} value={id}>
              {PLANOS[id].horas}h — {formatarReais(PLANOS[id].precoCliente)}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="agendar-data" className={classeRotulo}>
            Data desejada
          </label>
          <input
            id="agendar-data"
            name="data"
            type="date"
            min={dataDaquiA(ANTECEDENCIA_DIAS)}
            max={dataDaquiA(LIMITE_DIAS)}
            value={data}
            onChange={(e) => setData(e.target.value)}
            className={classeCampo}
          />
        </div>
        <div>
          <label htmlFor="agendar-horario" className={classeRotulo}>
            Horário de início
          </label>
          <select
            id="agendar-horario"
            name="horario"
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
            className={classeCampo}
          >
            <option value="">A combinar</option>
            {HORARIOS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="agendar-bairro" className={classeRotulo}>
          Bairro e cidade*
        </label>
        <input
          id="agendar-bairro"
          name="bairro"
          autoComplete="address-level2"
          required
          minLength={3}
          placeholder="Ex.: Mooca, São Paulo"
          value={bairro}
          onChange={(e) => setBairro(e.target.value)}
          className={classeCampo}
        />
      </div>
      <div>
        <label htmlFor="agendar-cep" className={classeRotulo}>
          CEP*
        </label>
        <input
          id="agendar-cep"
          name="cep"
          required
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          pattern="\d{5}-?\d{3}"
          title="Use o formato 01234-567"
          value={cep}
          onChange={(e) => mudarCep(e.target.value)}
          className={classeCampo}
        />
        {buscaCep === "buscando" && <p className="mt-1 text-pequeno">Buscando o CEP…</p>}
        {buscaCep === "nao-achou" && (
          <p className="mt-1 text-pequeno">Não achamos esse CEP. Preencha a rua abaixo, e o bairro e a cidade acima.</p>
        )}
      </div>
      <div>
        <label htmlFor="agendar-rua" className={classeRotulo}>
          Rua*
        </label>
        <input
          id="agendar-rua"
          name="rua"
          autoComplete="address-line1"
          required
          minLength={3}
          maxLength={120}
          placeholder="Nome da rua"
          value={rua}
          onChange={(e) => setRua(e.target.value)}
          className={classeCampo}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="agendar-numero" className={classeRotulo}>
            Número*
          </label>
          <input
            id="agendar-numero"
            name="numero"
            required
            maxLength={10}
            placeholder="Ex.: 120 ou s/n"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            className={classeCampo}
          />
        </div>
        <div>
          <label htmlFor="agendar-complemento" className={classeRotulo}>
            Complemento
          </label>
          <input
            id="agendar-complemento"
            name="complemento"
            autoComplete="address-line2"
            maxLength={60}
            placeholder="Apto, bloco, casa…"
            value={complemento}
            onChange={(e) => setComplemento(e.target.value)}
            className={classeCampo}
          />
        </div>
      </div>
      <div>
        <label htmlFor="agendar-tipo" className={classeRotulo}>
          Tipo de limpeza
        </label>
        <select id="agendar-tipo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className={classeCampo}>
          <option value="">Escolha</option>
          {TIPOS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="agendar-obs" className={classeRotulo}>
          Observações
        </label>
        <textarea
          id="agendar-obs"
          name="observacoes"
          rows={3}
          maxLength={300}
          placeholder="Casa ou apartamento, animais, algo especial…"
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          className={`${classeCampo} h-auto py-3`}
        />
      </div>
      {/* Campo-isca contra robôs: fora da tela e sem foco; quem preenche é barrado no servidor */}
      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      {erro && (
        <p role="alert" className="text-pequeno text-rosa-forte">
          {erro}
        </p>
      )}
      <Button type="submit" variante="verde" className="self-start" disabled={enviando}>
        {enviando ? "Gerando seu pedido…" : "Contratar serviço"}
      </Button>
    </form>
  );
}
