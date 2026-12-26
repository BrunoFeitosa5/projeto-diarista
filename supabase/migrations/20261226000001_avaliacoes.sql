-- =====================================================================
-- Avaliações de clientes, publicadas só depois que a admin aprova
--
-- O visitante não tem conta: o servidor grava a avaliação como pendente.
-- O site mostra só as aprovadas (sem o hash do IP).
-- =====================================================================

create table public.avaliacoes (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (char_length(nome) between 2 and 60),
  nota       smallint not null check (nota between 1 and 5),
  texto      text not null check (char_length(texto) between 10 and 500),
  aprovada   boolean not null default false,
  -- Hash do IP (calculado no servidor), só para limitar abuso; não identifica ninguém
  ip_hash    text,
  created_at timestamptz not null default now()
);

create index avaliacoes_ip_recente on public.avaliacoes (ip_hash, created_at);

alter table public.avaliacoes enable row level security;

create policy avaliacoes_aprovadas on public.avaliacoes
  for select to anon, authenticated
  using (aprovada);

create policy avaliacoes_admin_le on public.avaliacoes
  for select to authenticated
  using (public.eh_admin());

-- Ninguém escreve direto (só as funções abaixo); o ip_hash não é lido pelo app
revoke all on public.avaliacoes from anon, authenticated;
grant select (id, nome, nota, texto, aprovada, created_at) on public.avaliacoes to anon, authenticated;

-- Limite: 3 avaliações por hora por IP
create function public.enviar_avaliacao(
  p_nome    text,
  p_nota    int,
  p_texto   text,
  p_ip_hash text
)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if p_ip_hash is not null and (
    select count(*) from public.avaliacoes a
    where a.ip_hash = p_ip_hash and a.created_at > now() - interval '1 hour'
  ) >= 3 then
    raise exception 'Muitas avaliações. Tente de novo mais tarde.' using errcode = '53400';
  end if;

  insert into public.avaliacoes (nome, nota, texto, ip_hash)
  values (trim(p_nome), p_nota, trim(p_texto), p_ip_hash);
end;
$$;

revoke execute on function public.enviar_avaliacao(text, int, text, text) from public, anon, authenticated;
grant execute on function public.enviar_avaliacao(text, int, text, text) to service_role;

create function public.aprovar_avaliacao(p_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.eh_admin() then
    raise exception 'Só a admin aprova avaliações.' using errcode = '42501';
  end if;
  update public.avaliacoes set aprovada = true where id = p_id;
end;
$$;

create function public.excluir_avaliacao(p_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.eh_admin() then
    raise exception 'Só a admin exclui avaliações.' using errcode = '42501';
  end if;
  delete from public.avaliacoes where id = p_id;
end;
$$;

revoke execute on function public.aprovar_avaliacao(uuid) from public, anon;
revoke execute on function public.excluir_avaliacao(uuid) from public, anon;
grant execute on function public.aprovar_avaliacao(uuid) to authenticated;
grant execute on function public.excluir_avaliacao(uuid) to authenticated;
