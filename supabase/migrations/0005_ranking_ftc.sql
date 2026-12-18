-- =====================================================================
-- OTC · Migração 0005: ranking oficial da FTC (manual BIOBUZZ, 13.6.3).
--
-- Ranking das qualificatórias, na ordem:
--   1º RANKING SCORE (RS) = média de RANKING POINTS (vitória 3, empate 1,
--      + 1 por SWARM, POLLINATOR 1 e POLLINATOR 2)
--   2º média de pontos da aliança sem as faltas
--   3º média de TIPS
--   4º média de pontos no AUTO
--
-- Rode depois da 0004: Supabase > SQL Editor > cole tudo > Run.
-- =====================================================================

alter table public.partida_equipes
  add column if not exists rp          smallint check (rp between 0 and 10),
  add column if not exists penalidades int not null default 0 check (penalidades >= 0),
  add column if not exists tips        int not null default 0 check (tips >= 0),
  add column if not exists auto        int not null default 0 check (auto >= 0);

comment on column public.partida_equipes.pontos is 'Pontos da ALIANÇA na partida (iguais para as 2 equipes da aliança), com faltas';
comment on column public.partida_equipes.penalidades is 'Pontos de falta (MINOR/MAJOR FOULS) incluídos em pontos';
comment on column public.partida_equipes.rp is 'RANKING POINTS da partida. Se o simulador não enviar, calcula vitória/empate e POLLINATOR';

-- RP calculado quando não vem pronto: vitória 3 / empate 1 (comparando alianças)
-- + POLLINATOR 1 (4+ TIPS) + POLLINATOR 2 (7+ TIPS). SWARM só pelo simulador.
create or replace function public.calcular_rp(p_partida uuid) returns void
language sql security definer set search_path = public as $$
  with p as (select fase from public.partidas where id = p_partida),
  al as (
    select alianca, max(pontos) as pts from public.partida_equipes
     where partida_id = p_partida and alianca is not null group by alianca
  )
  update public.partida_equipes pe
     set rp = case when (select fase from p) <> 'qualificatoria' then 0 else
                (case when (select count(*) from al) = 2 and pe.alianca is not null then
                   case sign(pe.pontos - (select pts from al where al.alianca <> pe.alianca))
                     when 1 then 3 when 0 then 1 else 0 end
                 else 0 end)
                + (pe.tips >= 4)::int + (pe.tips >= 7)::int
              end
   where pe.partida_id = p_partida and pe.rp is null
$$;

-- registrar_partida: agora grava rp, penalidades, tips e auto (todos opcionais)
create or replace function public.registrar_partida(p_partida jsonb, p_chave text, p_hash text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_servico  boolean := public.eh_servico();
  v_existente public.partidas;
  v_est      public.estaduais;
  v_fase     public.fase_partida;
  v_numero   int;
  v_quando   timestamptz;
  v_equipes  jsonb := p_partida->'equipes';
  v_item     jsonb;
  v_id       uuid;
begin
  if not v_servico and not public.eh_coordenacao() then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;

  if p_chave is not null then
    select * into v_existente from public.partidas where chave_idempotencia = p_chave;
    if found then
      if v_existente.hash_corpo is distinct from p_hash then
        raise exception 'idempotency_conflito' using errcode = '23505';
      end if;
      return public.partida_json(v_existente.id) || jsonb_build_object('repetida', true);
    end if;
  end if;

  select * into v_est from public.estaduais
   where uf = upper(p_partida->>'estadual') and temporada_id = public.temporada_ativa();
  if not found then
    raise exception 'estadual_inexistente' using errcode = 'P0002';
  end if;
  if v_servico and v_est.status <> 'em_andamento' then
    raise exception 'estadual_fora_de_jogo' using errcode = '22023';
  end if;

  begin
    v_fase := (p_partida->>'fase')::public.fase_partida;
  exception when others then
    raise exception 'corpo_invalido: fase' using errcode = '22023';
  end;
  v_numero := nullif(p_partida->>'numero', '')::int;
  if v_numero is null or v_numero < 1 then
    raise exception 'corpo_invalido: numero' using errcode = '22023';
  end if;
  v_quando := coalesce(nullif(p_partida->>'jogada_em', '')::timestamptz, now());

  if jsonb_typeof(v_equipes) <> 'array' or jsonb_array_length(v_equipes) not between 1 and 4 then
    raise exception 'corpo_invalido: equipes' using errcode = '22023';
  end if;

  for v_item in select * from jsonb_array_elements(v_equipes) loop
    if not exists (
      select 1 from public.inscricoes
       where equipe_id = (v_item->>'equipe_id')::uuid and estadual_id = v_est.id and status = 'aprovada'
    ) then
      raise exception 'inscricao_nao_aprovada: %', v_item->>'equipe_id' using errcode = '42501';
    end if;
    if coalesce((v_item->>'pontos')::int, -1) < 0 then
      raise exception 'corpo_invalido: pontos' using errcode = '22023';
    end if;
  end loop;

  begin
    insert into public.partidas (estadual_id, fase, numero, jogada_em, fonte, chave_idempotencia, hash_corpo, corrigida_por, corrigida_em)
    values (v_est.id, v_fase, v_numero, v_quando,
            case when v_servico then 'simulador' else 'manual' end,
            p_chave, p_hash,
            case when v_servico then null else auth.uid() end,
            case when v_servico then null else now() end)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'partida_duplicada' using errcode = '23505';
  end;

  insert into public.partida_equipes (partida_id, equipe_id, alianca, pontos, detalhes, rp, penalidades, tips, auto)
  select v_id, (e->>'equipe_id')::uuid, nullif(e->>'alianca', ''), (e->>'pontos')::int,
         coalesce(e->'detalhes', '{}'::jsonb),
         nullif(e->>'rp', '')::smallint,
         coalesce(nullif(e->>'penalidades', '')::int, 0),
         coalesce(nullif(e->>'tips', '')::int, 0),
         coalesce(nullif(e->>'auto', '')::int, 0)
    from jsonb_array_elements(v_equipes) e;

  perform public.calcular_rp(v_id);
  return public.partida_json(v_id);
end $$;

-- Formato público da partida, agora com rp, penalidades, tips e auto
create or replace function public.partida_json(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'estadual', e.uf, 'fase', p.fase, 'numero', p.numero,
    'jogada_em', p.jogada_em, 'fonte', p.fonte,
    'equipes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'equipe_id', pe.equipe_id, 'equipe', q.nome, 'alianca', pe.alianca,
               'pontos', pe.pontos, 'rp', pe.rp, 'penalidades', pe.penalidades,
               'tips', pe.tips, 'auto', pe.auto, 'detalhes', pe.detalhes)
             order by pe.pontos desc)
        from public.partida_equipes pe join public.equipes q on q.id = pe.equipe_id
       where pe.partida_id = p.id), '[]'::jsonb)
  )
  from public.partidas p join public.estaduais e on e.id = p.estadual_id
  where p.id = p_id
$$;

-- Ranking oficial (tabela 13-1). Muda o formato de retorno, então recria a função.
drop function if exists public.ranking_estadual(text);
create function public.ranking_estadual(p_uf text)
returns table (posicao int, equipe_id uuid, equipe text, cidade text, partidas int,
               rs numeric, media numeric, tips numeric, auto numeric, melhor int)
language sql stable security definer set search_path = public as $$
  with est as (
    select id from public.estaduais where uf = upper(p_uf) and temporada_id = public.temporada_ativa()
  ),
  aprovadas as (
    select i.equipe_id from public.inscricoes i, est where i.estadual_id = est.id and i.status = 'aprovada'
  ),
  jogos as (
    select pe.equipe_id, pe.pontos, pe.penalidades, pe.tips, pe.auto, coalesce(pe.rp, 0) as rp
      from public.partida_equipes pe
      join public.partidas p on p.id = pe.partida_id
      join est on est.id = p.estadual_id
     where p.fase = 'qualificatoria'
  ),
  base as (
    select a.equipe_id, q.nome as equipe, q.cidade,
           count(j.pontos)::int                                  as partidas,
           coalesce(round(avg(j.rp), 2), 0)                      as rs,
           coalesce(round(avg(j.pontos - j.penalidades), 1), 0)  as media,
           coalesce(round(avg(j.tips), 2), 0)                    as tips,
           coalesce(round(avg(j.auto), 1), 0)                    as auto,
           coalesce(max(j.pontos), 0)::int                       as melhor
      from aprovadas a
      join public.equipes q on q.id = a.equipe_id
      left join jogos j on j.equipe_id = a.equipe_id
     group by a.equipe_id, q.nome, q.cidade
  )
  select (rank() over (order by rs desc, media desc, tips desc, auto desc))::int,
         equipe_id, equipe, cidade, partidas, rs, media, tips, auto, melhor
    from base
   order by 1, equipe
$$;
grant execute on function public.ranking_estadual(text) to anon, authenticated, service_role;

-- Correção pela coordenação: pontos e, se quiser, os RANKING POINTS
drop function if exists public.corrigir_pontos(uuid, uuid, int);
drop function if exists public.corrigir_pontos(uuid, uuid, int, int);
create function public.corrigir_pontos(p_partida uuid, p_equipe uuid, p_pontos int, p_rp int default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_coordenacao() then
    raise exception 'somente_coordenacao' using errcode = '42501';
  end if;
  if p_pontos < 0 or (p_rp is not null and p_rp not between 0 and 10) then
    raise exception 'corpo_invalido: pontos' using errcode = '22023';
  end if;
  update public.partida_equipes
     set pontos = p_pontos, rp = coalesce(p_rp, rp)
   where partida_id = p_partida and equipe_id = p_equipe;
  if not found then
    raise exception 'partida_inexistente' using errcode = 'P0002';
  end if;
  update public.partidas set corrigida_por = auth.uid(), corrigida_em = now() where id = p_partida;
end $$;

revoke all on function public.corrigir_pontos(uuid, uuid, int, int) from public, anon;
grant execute on function public.corrigir_pontos(uuid, uuid, int, int) to authenticated;
revoke all on function public.calcular_rp(uuid) from public, anon, authenticated;

-- Calcula o RP das partidas que já existiam antes desta migração
select public.calcular_rp(id) from public.partidas;
