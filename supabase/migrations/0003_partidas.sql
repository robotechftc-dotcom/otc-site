-- =====================================================================
-- OTC · Migração 0003: registro de partidas (simulador e coordenação),
-- proteção contra envio duplicado e ranking por estadual.
--
-- Rode depois da 0002: Supabase > SQL Editor > cole tudo > Run.
-- =====================================================================

-- Quem está chamando: o servidor do simulador (chave secreta) ou a coordenação logada
create or replace function public.eh_servico() returns boolean
language sql stable as $$
  select coalesce(auth.role(), '') = 'service_role'
$$;

-- ---------------------------------------------------------------------
-- Registra uma partida inteira de uma vez (partida + equipes).
-- p_partida: { estadual, fase, numero, jogada_em?, equipes: [{ equipe_id, alianca?, pontos, detalhes? }] }
-- Repetir com a mesma chave e o mesmo corpo devolve a partida já salva (não duplica).
-- ---------------------------------------------------------------------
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

  -- Idempotência
  if p_chave is not null then
    select * into v_existente from public.partidas where chave_idempotencia = p_chave;
    if found then
      if v_existente.hash_corpo is distinct from p_hash then
        raise exception 'idempotency_conflito' using errcode = '23505';
      end if;
      return public.partida_json(v_existente.id) || jsonb_build_object('repetida', true);
    end if;
  end if;

  -- Validações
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

  -- Gravação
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

  insert into public.partida_equipes (partida_id, equipe_id, alianca, pontos, detalhes)
  select v_id, (e->>'equipe_id')::uuid, nullif(e->>'alianca', ''), (e->>'pontos')::int, coalesce(e->'detalhes', '{}'::jsonb)
    from jsonb_array_elements(v_equipes) e;

  return public.partida_json(v_id);
end $$;

-- Formato público de uma partida (usado pela API)
create or replace function public.partida_json(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'estadual', e.uf,
    'fase', p.fase,
    'numero', p.numero,
    'jogada_em', p.jogada_em,
    'fonte', p.fonte,
    'equipes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'equipe_id', pe.equipe_id, 'equipe', q.nome, 'alianca', pe.alianca,
               'pontos', pe.pontos, 'detalhes', pe.detalhes)
             order by pe.pontos desc)
        from public.partida_equipes pe join public.equipes q on q.id = pe.equipe_id
       where pe.partida_id = p.id), '[]'::jsonb)
  )
  from public.partidas p join public.estaduais e on e.id = p.estadual_id
  where p.id = p_id
$$;

-- ---------------------------------------------------------------------
-- Ranking provisório do estadual: média de pontos nas qualificatórias,
-- desempate pela melhor partida. Ajuste quando o regulamento sair.
-- ---------------------------------------------------------------------
create or replace function public.ranking_estadual(p_uf text)
returns table (posicao int, equipe_id uuid, equipe text, cidade text, partidas int, media numeric, melhor int)
language sql stable security definer set search_path = public as $$
  with est as (
    select id from public.estaduais where uf = upper(p_uf) and temporada_id = public.temporada_ativa()
  ),
  aprovadas as (
    select i.equipe_id from public.inscricoes i, est where i.estadual_id = est.id and i.status = 'aprovada'
  ),
  jogos as (
    select pe.equipe_id, pe.pontos
      from public.partida_equipes pe
      join public.partidas p on p.id = pe.partida_id
      join est on est.id = p.estadual_id
     where p.fase = 'qualificatoria'
  ),
  base as (
    select a.equipe_id, q.nome as equipe, q.cidade,
           count(j.pontos)::int as partidas,
           coalesce(round(avg(j.pontos), 1), 0) as media,
           coalesce(max(j.pontos), 0)::int as melhor
      from aprovadas a
      join public.equipes q on q.id = a.equipe_id
      left join jogos j on j.equipe_id = a.equipe_id
     group by a.equipe_id, q.nome, q.cidade
  )
  select (rank() over (order by media desc, melhor desc))::int, equipe_id, equipe, cidade, partidas, media, melhor
    from base
   order by 1, equipe
$$;

-- Coordenação corrige placar: registra quem e quando
create or replace function public.corrigir_pontos(p_partida uuid, p_equipe uuid, p_pontos int)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_coordenacao() then
    raise exception 'somente_coordenacao' using errcode = '42501';
  end if;
  if p_pontos < 0 then
    raise exception 'corpo_invalido: pontos' using errcode = '22023';
  end if;
  update public.partida_equipes set pontos = p_pontos where partida_id = p_partida and equipe_id = p_equipe;
  if not found then
    raise exception 'partida_inexistente' using errcode = 'P0002';
  end if;
  update public.partidas set corrigida_por = auth.uid(), corrigida_em = now() where id = p_partida;
end $$;

revoke all on function public.registrar_partida(jsonb, text, text) from public, anon;
revoke all on function public.corrigir_pontos(uuid, uuid, int)     from public, anon;
grant execute on function public.registrar_partida(jsonb, text, text) to authenticated, service_role;
grant execute on function public.corrigir_pontos(uuid, uuid, int)     to authenticated;
grant execute on function public.partida_json(uuid)                    to anon, authenticated, service_role;
grant execute on function public.ranking_estadual(text)                to anon, authenticated, service_role;
