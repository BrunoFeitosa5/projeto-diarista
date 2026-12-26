# Avaliações com aprovação

## Objetivo
Quem entra no site pode dar uma nota e deixar um comentário. Nada aparece antes de a
dona aprovar.

## Caminhos considerados
1. **Aprovação antes de publicar (escolhido pelo usuário):** protege o site de ofensas,
   propaganda e avaliações falsas; a dona precisa entrar no painel.
2. Publicação na hora: sem trabalho para a dona, mas qualquer texto vai para o ar.
3. Botão do Google: simples, mas o comentário não fica no site.

## Como funciona
- **Início, seção "Avaliações"** (entre "Como funciona" e "Ficou com dúvidas?"): aparece
  sempre. Mostra as aprovadas, das mais novas para as mais antigas (até 9), e o botão
  "Deixar minha avaliação", que abre o formulário.
- **Formulário:** nota de 1 a 5 estrelas, nome (2 a 60 letras) e comentário (10 a 500
  letras), todos obrigatórios. Um aviso diz que o nome e o comentário serão publicados
  no site. Depois do envio: "Obrigado! Sua avaliação será publicada após a aprovação."
- **Painel `/admin/avaliacoes`:** pendentes primeiro, com "Aprovar" e "Excluir". As já
  publicadas também podem ser excluídas (com 2º clique).

## Banco e segurança
- Tabela `avaliacoes` (nome, nota, texto, aprovada, ip_hash, created_at).
- O visitante não grava na tabela e não vê as pendentes. O envio passa por uma Server Action e uma
  função só do servidor (`service_role`), com campo-isca contra robôs e limite de 3 por
  hora por IP, como nas solicitações.
- O site lê só nome, nota, texto e data das aprovadas. Aprovar e excluir: só a admin.
- A página Início continua estática e é atualizada quando a admin aprova ou exclui.

## Outras mudanças
- `src/config/avaliacoes.ts` (lista vazia) sai.
- Política de Privacidade cita a coleta de nome e comentário (`ATUALIZADA_EM`).
- Testes em `test:db` e `test:seguranca`.

## Fora do escopo
Foto, resposta da dona, aviso por e-mail e confirmação de que a pessoa foi cliente.

## Depende de você
A migração precisa ser rodada no SQL Editor do Supabase antes de publicar.
