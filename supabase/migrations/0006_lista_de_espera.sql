-- =====================================================================
-- OTC · Migração 0006: lista de espera dos estaduais.
--
-- Enquanto um estadual está "em preparação", o capitão pode colocar a
-- equipe na lista de espera dele. Quando a coordenação muda o estadual
-- para "inscrições abertas", a inscrição de cada equipe da lista é
-- enviada sozinha, na ordem de chegada (status "enviada": a coordenação
-- continua aprovando ou recusando).
--
-- Rode depois da 0005: Supabase > SQL Editor > cole tudo > Run.
-- =====================================================================

create table if not exists public.lista_espera (
  equipe_id    uuid not null references public.equipes (id) on delete cascade,
  temporada_id text not null references public.temporadas (id),
  estadual_id  uuid not null references public.estaduais (id) on delete cascade,
  criado_por   uuid references public.perfis (id) on delete set null,
  criado_em    timestamptz not null default now(),
  primary key (equipe_id, temporada_id)            -- uma lista por equipe por temporada
);
create index if not exists lista_espera_fila on public.lista_espera (estadual_id, criado_em);

alter table public.lista_espera enable row level security;
drop policy if exists "lista_espera: ver" on public.lista_espera;
create policy "lista_espera: ver" on public.lista_espera for select
  using (public.eh_membro(equipe_id) or public.eh_coordenacao());

-- Marca as inscrições que vieram da lista de espera
alter table public.inscricoes add column if not exists via_lista_espera boolean not null default false;

-- ---------------------------------------------------------------------
-- Entrar (ou trocar de estadual) na lista de espera
-- ---------------------------------------------------------------------
create or replace function public.entrar_lista_espera(p_equipe uuid, p_uf text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_est public.estaduais;
begin
  if not public.eh_capitao(p_equipe) then
    raise exception 'somente_capitao' using errcode = '42501';
  end if;

  select e.* into v_est from public.estaduais e
  join public.equipes q on q.temporada_id = e.temporada_id
  where q.id = p_equipe and e.uf = upper(p_uf) and e.tipo = 'estadual';
  if not found then
    raise exception 'estadual_inexistente' using errcode = 'P0002';
  end if;
  if v_est.status = 'inscricoes_abertas' then
    raise exception 'ja_aberto' using errcode = '22023';
  end if;
  if v_est.status <> 'em_preparacao' then
    raise exception 'lista_fechada' using errcode = '22023';
  end if;
  if exists (select 1 from public.inscricoes
             where equipe_id = p_equipe and etapa = 'estadual' and status in ('enviada', 'aprovada')) then
    raise exception 'inscricoes_uma_ativa' using errcode = '23505';
  end if;

  -- Trocar de estadual reinicia a posição na fila
  insert into public.lista_espera (equipe_id, temporada_id, estadual_id, criado_por)
  values (p_equipe, v_est.temporada_id, v_est.id, auth.uid())
  on conflict (equipe_id, temporada_id) do update
    set estadual_id = excluded.estadual_id, criado_por = excluded.criado_por, criado_em = now()
    where lista_espera.estadual_id is distinct from excluded.estadual_id;
end $$;

create or replace function public.sair_lista_espera(p_equipe uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_capitao(p_equipe) then
    raise exception 'somente_capitao' using errcode = '42501';
  end if;
  delete from public.lista_espera where equipe_id = p_equipe;
end $$;

-- Posição da equipe na fila (membros e coordenação podem ver)
create or replace function public.minha_lista_espera(p_equipe uuid)
returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'uf', e.uf, 'estadual', e.nome, 'criado_em', l.criado_em,
    'posicao', (select count(*) from public.lista_espera o
                 where o.estadual_id = l.estadual_id
                   and (o.criado_em, o.equipe_id) <= (l.criado_em, l.equipe_id)),
    'total', (select count(*) from public.lista_espera o where o.estadual_id = l.estadual_id)
  )
  from public.lista_espera l join public.estaduais e on e.id = l.estadual_id
  where l.equipe_id = p_equipe and (public.eh_membro(p_equipe) or public.eh_coordenacao())
$$;

-- ---------------------------------------------------------------------
-- Ao abrir as inscrições: envia sozinho a inscrição de quem está na fila
-- ---------------------------------------------------------------------
create or replace function public.processar_lista_espera() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'inscricoes_abertas' and old.status is distinct from 'inscricoes_abertas' and new.tipo = 'estadual' then
    insert into public.inscricoes (equipe_id, estadual_id, temporada_id, etapa, status, enviada_por, enviada_em, via_lista_espera)
    select l.equipe_id, new.id, new.temporada_id, 'estadual', 'enviada', l.criado_por,
           -- preserva a ordem de chegada da fila na lista de pendentes da coordenação
           now() + (row_number() over (order by l.criado_em, l.equipe_id)) * interval '1 millisecond',
           true
      from public.lista_espera l
     where l.estadual_id = new.id
       and not exists (select 1 from public.inscricoes i
                        where i.equipe_id = l.equipe_id and i.etapa = 'estadual'
                          and i.status in ('enviada', 'aprovada'))
     order by l.criado_em, l.equipe_id;

    delete from public.lista_espera where estadual_id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists estaduais_lista_espera on public.estaduais;
create trigger estaduais_lista_espera
  after update of status on public.estaduais
  for each row execute function public.processar_lista_espera();

-- Quem se inscreve direto em outro estadual sai da lista de espera
create or replace function public.limpar_lista_ao_inscrever() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.etapa = 'estadual' and new.status in ('enviada', 'aprovada') then
    delete from public.lista_espera where equipe_id = new.equipe_id;
  end if;
  return new;
end $$;

drop trigger if exists inscricoes_limpar_lista on public.inscricoes;
create trigger inscricoes_limpar_lista
  after insert on public.inscricoes
  for each row execute function public.limpar_lista_ao_inscrever();

-- Contagem por estadual para o painel da coordenação
create or replace function public.contagem_lista_espera()
returns table (uf text, total int)
language sql stable security definer set search_path = public as $$
  select e.uf::text, count(*)::int
    from public.lista_espera l join public.estaduais e on e.id = l.estadual_id
   where public.eh_coordenacao()
   group by e.uf
$$;

revoke all on function public.entrar_lista_espera(uuid, text) from public, anon;
revoke all on function public.sair_lista_espera(uuid)         from public, anon;
revoke all on function public.minha_lista_espera(uuid)        from public, anon;
revoke all on function public.contagem_lista_espera()         from public, anon;
grant execute on function public.entrar_lista_espera(uuid, text) to authenticated;
grant execute on function public.sair_lista_espera(uuid)         to authenticated;
grant execute on function public.minha_lista_espera(uuid)        to authenticated;
grant execute on function public.contagem_lista_espera()         to authenticated;
