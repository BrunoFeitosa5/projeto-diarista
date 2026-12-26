"use client";

import { Star } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { enviarAvaliacao } from "@/actions/avaliacoes";
import { Button } from "@/components/ui/Button";
import { classeCampo, classeRotulo } from "@/components/ui/Campo";

export function FormAvaliacao() {
  const [aberto, setAberto] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [nota, setNota] = useState(0);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  // onSubmit (e não "action"): assim o texto digitado não se apaga quando dá erro
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    const dados = new FormData(e.currentTarget);
    iniciar(async () => {
      const resultado = await enviarAvaliacao(dados);
      if ("erro" in resultado) return setErro(resultado.erro);
      setEnviado(true);
    });
  }

  if (enviado) {
    return (
      <p role="status" className="mt-10 text-center font-medium">
        Obrigado! Sua avaliação será publicada após a aprovação.
      </p>
    );
  }

  if (!aberto) {
    return (
      <div className="mt-10 text-center">
        <Button type="button" variante="rosa-forte" onClick={() => setAberto(true)}>
          Deixar minha avaliação
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="mx-auto mt-10 flex max-w-xl flex-col gap-5">
      <fieldset>
        <legend className={classeRotulo}>Sua nota*</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer rounded p-1 text-rosa-forte has-focus-visible:outline-2">
              <input
                type="radio"
                name="nota"
                value={n}
                required
                checked={nota === n}
                onChange={() => setNota(n)}
                className="sr-only"
              />
              <Star className="size-8" fill={n <= nota ? "currentColor" : "none"} aria-hidden />
              <span className="sr-only">
                {n} {n === 1 ? "estrela" : "estrelas"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="avaliacao-nome" className={classeRotulo}>
          Seu nome*
        </label>
        <input
          id="avaliacao-nome"
          name="nome"
          autoComplete="name"
          required
          minLength={2}
          maxLength={60}
          className={classeCampo}
        />
      </div>
      <div>
        <label htmlFor="avaliacao-comentario" className={classeRotulo}>
          Comentário*
        </label>
        <textarea
          id="avaliacao-comentario"
          name="comentario"
          required
          minLength={10}
          maxLength={500}
          rows={4}
          placeholder="Conte como foi o atendimento"
          className={`${classeCampo} h-auto py-3`}
        />
      </div>
      <p className="text-pequeno text-texto-secundario">Seu nome e seu comentário serão publicados no site.</p>
      {/* Campo-isca contra robôs: fora da tela e sem foco; quem preenche é barrado no servidor */}
      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      {erro && (
        <p role="alert" className="text-pequeno text-rosa-forte">
          {erro}
        </p>
      )}
      <Button type="submit" variante="verde" className="self-start" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar avaliação"}
      </Button>
    </form>
  );
}
