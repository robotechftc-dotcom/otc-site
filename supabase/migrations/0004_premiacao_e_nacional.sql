-- =====================================================================
-- OTC · Migração 0004: alianças campeã e finalista (2 equipes cada)
-- e etapa nacional, para onde vão campeã + finalista de cada estadual.
--
-- Rode depois da 0003: Supabase > SQL Editor > cole tudo > Run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Etapa nacional: uma "etapa" igual às estaduais, com sigla BR.
-- Assim ela reaproveita partidas, ranking, API e páginas de resultado.
-- ---------------------------------------------------------------------
alter table public.estaduais
  add column if not exists tipo text not null default 'estadual' check (tipo in ('estadual', 'nacional'));

insert into public.estaduais (temporada_id, uf, nome, status, tipo)
select id, 'BR', 'Nacional', 'em_preparacao', 'nacional' from public.temporadas where ativa
on conflict (temporada_id, uf) do nothing;

-- Os campos antigos de campeã/finalista (uma equipe só) saem: agora são alianças
alter table public.estaduais drop column if exists campea_equipe_id;
alter table public.estaduais drop column if exists finalista_equipe_id;

-- Inscrição passa a ter etapa: a equipe tem uma estadual e, se classificar, uma nacional
alter table public.inscricoes
  add column if not exists etapa text not null default 'estadual' check (etapa in ('estadual', 'nacional'));

drop index if exists public.inscricoes_uma_ativa;
create unique index inscricoes_uma_ativa on public.inscricoes (equipe_id, temporada_id, etapa)
  where status in ('enviada', 'aprovada');

-- ---------------------------------------------------------------------
-- Alianças premiadas (campeã e finalista), até 2 equipes cada
-- ---------------------------------------------------------------------
create table if not exists public.aliancas_premiadas (
  estadual_id  uuid not null references public.estaduais (id) on delete cascade,
  equipe_id    uuid not null references public.equipes (id) on delete cascade,
  colocacao    text not null check (colocacao in ('campea', 'finalista')),
  definida_por uuid references public.perfis (id) on delete set null,
  definida_em  timestamptz not null default now(),
  primary key (estadual_id, equipe_id)
);

alter table public.aliancas_premiadas enable row level security;
drop policy if exists "aliancas: leitura pública" on public.aliancas_premiadas;
create policy "aliancas: leitura pública" on public.aliancas_premiadas for select using (true);

-- ---------------------------------------------------------------------
-- A inscrição feita pela equipe só vale para estaduais
-- ---------------------------------------------------------------------
create or replace function public.enviar_inscricao(p_equipe uuid, p_uf text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_est public.estaduais;
  v_id  uuid;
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
  if v_est.status <> 'inscricoes_abertas' then
    raise exception 'inscricoes_fechadas' using errcode = '22023';
  end if;

  insert into public.inscricoes (equipe_id, estadual_id, temporada_id, enviada_por, etapa)
  values (p_equipe, v_est.id, v_est.temporada_id, auth.uid(), 'estadual')
  returning id into v_id;

  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- Classificação para o nacional = campeã + finalista de cada estadual.
-- Roda sozinha sempre que a coordenação define uma aliança.
-- ---------------------------------------------------------------------
create or replace function public.sincronizar_nacional()
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_temp     text := public.temporada_ativa();
  v_nacional uuid;
  v_novas    int;
begin
  select id into v_nacional from public.estaduais where temporada_id = v_temp and tipo = 'nacional';
  if v_nacional is null then
    return 0;
  end if;

  -- Entra quem está numa aliança premiada de algum estadual
  insert into public.inscricoes (equipe_id, estadual_id, temporada_id, etapa, status, motivo, decidida_em)
  select ap.equipe_id, v_nacional, v_temp, 'nacional', 'aprovada',
         'Classificada como ' || case ap.colocacao when 'campea' then 'campeã' else 'finalista' end || ' do estadual ' || e.uf,
         now()
    from public.aliancas_premiadas ap
    join public.estaduais e on e.id = ap.estadual_id
   where e.temporada_id = v_temp and e.tipo = 'estadual'
     and not exists (select 1 from public.inscricoes i
                      where i.equipe_id = ap.equipe_id and i.temporada_id = v_temp
                        and i.etapa = 'nacional' and i.status = 'aprovada');
  get diagnostics v_novas = row_count;

  -- Sai quem deixou de estar premiado (só se ainda não jogou no nacional)
  update public.inscricoes i
     set status = 'cancelada', motivo = 'Saiu da aliança premiada do estadual', decidida_em = now()
   where i.estadual_id = v_nacional and i.status = 'aprovada'
     and not exists (select 1 from public.aliancas_premiadas ap
                     join public.estaduais e on e.id = ap.estadual_id
                     where ap.equipe_id = i.equipe_id and e.temporada_id = v_temp and e.tipo = 'estadual')
     and not exists (select 1 from public.partida_equipes pe
                     join public.partidas p on p.id = pe.partida_id
                     where pe.equipe_id = i.equipe_id and p.estadual_id = v_nacional);

  return v_novas;
end $$;

-- A coordenação define a aliança campeã ou finalista (0 a 2 equipes; lista vazia limpa)
create or replace function public.definir_alianca(p_uf text, p_colocacao text, p_equipes uuid[])
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_est public.estaduais;
  v_qtd int := coalesce(array_length(p_equipes, 1), 0);
begin
  if not public.eh_coordenacao() then
    raise exception 'somente_coordenacao' using errcode = '42501';
  end if;
  if p_colocacao not in ('campea', 'finalista') then
    raise exception 'corpo_invalido: colocacao' using errcode = '22023';
  end if;
  if v_qtd > 2 then
    raise exception 'alianca_maximo_2' using errcode = '22023';
  end if;
  if v_qtd = 2 and p_equipes[1] = p_equipes[2] then
    raise exception 'alianca_repetida' using errcode = '22023';
  end if;

  select * into v_est from public.estaduais where uf = upper(p_uf) and temporada_id = public.temporada_ativa();
  if not found then
    raise exception 'estadual_inexistente' using errcode = 'P0002';
  end if;

  if exists (select 1 from unnest(p_equipes) as x(id)
             where not exists (select 1 from public.inscricoes i
                               where i.equipe_id = x.id and i.estadual_id = v_est.id and i.status = 'aprovada')) then
    raise exception 'inscricao_nao_aprovada' using errcode = '42501';
  end if;
  if exists (select 1 from public.aliancas_premiadas
             where estadual_id = v_est.id and colocacao <> p_colocacao and equipe_id = any (p_equipes)) then
    raise exception 'equipe_nas_duas_aliancas' using errcode = '22023';
  end if;

  delete from public.aliancas_premiadas where estadual_id = v_est.id and colocacao = p_colocacao;
  insert into public.aliancas_premiadas (estadual_id, equipe_id, colocacao, definida_por)
  select v_est.id, x.id, p_colocacao, auth.uid() from unnest(p_equipes) as x(id);

  if v_est.tipo = 'estadual' then
    perform public.sincronizar_nacional();
  end if;
end $$;

-- Números públicos: contam a equipe uma vez (só a inscrição estadual)
create or replace function public.estatisticas_publicas()
returns json
language sql stable security definer set search_path = public as $$
  with ativas as (
    select i.equipe_id from public.inscricoes i
    where i.temporada_id = public.temporada_ativa() and i.etapa = 'estadual' and i.status in ('enviada', 'aprovada')
  )
  select json_build_object(
    'equipes',  (select count(*) from ativas),
    'pessoas',  (select count(*) from public.membros_equipe m join ativas a using (equipe_id)),
    'cidades',  (select count(distinct (lower(e.cidade), e.uf)) from public.equipes e join ativas a on a.equipe_id = e.id where e.cidade is not null),
    'escolas',  (select count(distinct lower(e.escola)) from public.equipes e join ativas a on a.equipe_id = e.id where e.escola is not null),
    'estados_abertos', (select count(*) from public.estaduais
                        where temporada_id = public.temporada_ativa() and tipo = 'estadual' and status = 'inscricoes_abertas')
  )
$$;

revoke all on function public.definir_alianca(text, text, uuid[]) from public, anon;
revoke all on function public.sincronizar_nacional()              from public, anon, authenticated;
grant execute on function public.definir_alianca(text, text, uuid[]) to authenticated;
